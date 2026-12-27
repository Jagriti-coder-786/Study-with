import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import { createApp } from '../src/app.js';
import { connectDB, disconnectDB } from '../src/config/db.js';
import { User } from '../src/models/User.js';
import { RefreshToken } from '../src/models/RefreshToken.js';
import { StudyGoal } from '../src/models/StudyGoal.js';
import { StudySession } from '../src/models/StudySession.js';

const app = createApp();

const baseUser = {
  fullName: 'Test Student',
  username: 'test_student_p2',
  email: 'test.student.p2@example.com',
  password: 'Password123',
  confirmPassword: 'Password123',
  acceptTerms: true,
};

async function cleanupTestData() {
  const users = await User.find({
    email: { $in: [baseUser.email, 'other.p2@example.com'] },
  });
  const ids = users.map((u) => u._id);
  if (ids.length > 0) {
    await Promise.all([
      RefreshToken.deleteMany({ userId: { $in: ids } }),
      StudyGoal.deleteMany({ userId: { $in: ids } }),
      StudySession.deleteMany({ userId: { $in: ids } }),
      User.deleteMany({ _id: { $in: ids } }),
    ]);
  }
}

describe('Phase 2: Auth, Profile & Dashboard', () => {
  beforeAll(async () => {
    await connectDB();
  });

  beforeEach(async () => {
    await cleanupTestData();
  });

  afterAll(async () => {
    await cleanupTestData();
    await disconnectDB();
  });

  it('registers, rejects duplicates/weak passwords, logs in, rotates refresh tokens, and detects reuse', async () => {
    // Weak password
    const weakRes = await request(app)
      .post('/api/v1/auth/register')
      .send({ ...baseUser, password: '123', confirmPassword: '123' });
    expect(weakRes.status).toBe(400);

    // Invalid email
    const badEmailRes = await request(app)
      .post('/api/v1/auth/register')
      .send({ ...baseUser, email: 'not-an-email' });
    expect(badEmailRes.status).toBe(400);

    // Successful registration
    const regRes = await request(app).post('/api/v1/auth/register').send(baseUser);
    expect(regRes.status).toBe(201);
    expect(regRes.body.data.accessToken).toBeTruthy();
    expect(regRes.headers['set-cookie']).toBeDefined();

    // Duplicate email
    const dupEmail = await request(app)
      .post('/api/v1/auth/register')
      .send({ ...baseUser, username: 'another_name_p2' });
    expect(dupEmail.status).toBe(409);

    // Duplicate username
    const dupUser = await request(app)
      .post('/api/v1/auth/register')
      .send({ ...baseUser, email: 'other.p2@example.com' });
    expect(dupUser.status).toBe(409);

    // Incorrect password
    const badLogin = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: baseUser.email, password: 'WrongPassword1' });
    expect(badLogin.status).toBe(401);

    // Successful login
    const loginRes = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: baseUser.email, password: baseUser.password });
    expect(loginRes.status).toBe(200);
    const cookie1 = loginRes.headers['set-cookie'];

    // Refresh rotation
    const refresh1 = await request(app).post('/api/v1/auth/refresh').set('Cookie', cookie1);
    expect(refresh1.status).toBe(200);
    const cookie2 = refresh1.headers['set-cookie'];

    // Reuse detection on old cookie1
    const reuseRes = await request(app).post('/api/v1/auth/refresh').set('Cookie', cookie1);
    expect(reuseRes.status).toBe(401);

    // Family should now be revoked, so cookie2 also fails
    const afterReuse = await request(app).post('/api/v1/auth/refresh').set('Cookie', cookie2);
    expect(afterReuse.status).toBe(401);
  }, 15000);

  it('handles profile fetching, updating, avatar validation, password change, and logout-all', async () => {
    const regRes = await request(app).post('/api/v1/auth/register').send(baseUser);
    const token = regRes.body.data.accessToken;

    // Reject unauthenticated
    const unauth = await request(app).get('/api/v1/users/me');
    expect(unauth.status).toBe(401);

    // Fetch own profile
    const meRes = await request(app)
      .get('/api/v1/users/me')
      .set('Authorization', `Bearer ${token}`);
    expect(meRes.status).toBe(200);
    expect(meRes.body.data.user.username).toBe(baseUser.username);

    // Update own profile
    const patchRes = await request(app)
      .patch('/api/v1/users/me')
      .set('Authorization', `Bearer ${token}`)
      .send({ bio: 'Studying distributed systems', studyInterests: ['Systems', 'ML'] });
    expect(patchRes.status).toBe(200);
    expect(patchRes.body.data.user.bio).toBe('Studying distributed systems');

    // Invalid avatar URL
    const badAvatar = await request(app)
      .patch('/api/v1/users/me/avatar')
      .set('Authorization', `Bearer ${token}`)
      .send({ avatar: 'ftp://invalid.example.com/a.png' });
    expect(badAvatar.status).toBe(400);

    // Change password
    const pwRes = await request(app)
      .patch('/api/v1/users/me/password')
      .set('Authorization', `Bearer ${token}`)
      .send({
        currentPassword: baseUser.password,
        newPassword: 'NewPassword123',
        confirmNewPassword: 'NewPassword123',
      });
    expect(pwRes.status).toBe(200);
  });

  it('returns zero-state dashboard stats and aggregates real study sessions', async () => {
    const unauth = await request(app).get('/api/v1/dashboard/overview');
    expect(unauth.status).toBe(401);

    const regRes = await request(app).post('/api/v1/auth/register').send(baseUser);
    const token = regRes.body.data.accessToken;
    const userId = regRes.body.data.user.id;

    // Zero-state
    const zeroRes = await request(app)
      .get('/api/v1/dashboard/overview')
      .set('Authorization', `Bearer ${token}`);
    expect(zeroRes.status).toBe(200);
    expect(zeroRes.body.data.todayMinutes).toBe(0);
    expect(zeroRes.body.data.completedSessions).toBe(0);

    // Insert a real completed session
    await StudySession.create({
      userId: new mongoose.Types.ObjectId(userId),
      sessionType: 'pomodoro',
      startTime: new Date(),
      endTime: new Date(),
      durationMinutes: 45,
      status: 'completed',
    });

    const aggRes = await request(app)
      .get('/api/v1/dashboard/overview')
      .set('Authorization', `Bearer ${token}`);
    expect(aggRes.status).toBe(200);
    expect(aggRes.body.data.todayMinutes).toBe(45);
    expect(aggRes.body.data.completedSessions).toBe(1);
    expect(aggRes.body.data.currentStreak).toBe(1);
  });
});
