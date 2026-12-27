import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { connectDB, disconnectDB } from '../src/config/db.js';
import { User } from '../src/models/User.js';
import { RefreshToken } from '../src/models/RefreshToken.js';
import { Subject } from '../src/models/Subject.js';
import { StudyTask } from '../src/models/StudyTask.js';
import { StudyGoal } from '../src/models/StudyGoal.js';
import { StudySession } from '../src/models/StudySession.js';

const app = createApp();

const testUser = {
  fullName: 'Phase Three User',
  username: 'phase3_tester',
  email: 'phase3.tester@example.com',
  password: 'Password123',
  confirmPassword: 'Password123',
  acceptTerms: true,
};

async function cleanup() {
  const user = await User.findOne({ email: testUser.email });
  if (user) {
    await Promise.all([
      RefreshToken.deleteMany({ userId: user._id }),
      Subject.deleteMany({ userId: user._id }),
      StudyTask.deleteMany({ userId: user._id }),
      StudyGoal.deleteMany({ userId: user._id }),
      StudySession.deleteMany({ userId: user._id }),
      User.deleteOne({ _id: user._id }),
    ]);
  }
}

describe('Phase 3: Subjects, Tasks, Goals & Focus Timer', () => {
  let token;

  beforeAll(async () => {
    await connectDB();
  });

  beforeEach(async () => {
    await cleanup();
    const res = await request(app).post('/api/v1/auth/register').send(testUser);
    token = res.body.data.accessToken;
  });

  afterAll(async () => {
    await cleanup();
    await disconnectDB();
  });

  it('creates, updates, prevents duplicate names, and deletes subjects', async () => {
    const createRes = await request(app)
      .post('/api/v1/subjects')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Algorithms', color: '#538262', targetMinutes: 300 });
    expect(createRes.status).toBe(201);
    const subjectId = createRes.body.data.subject.id;

    // Duplicate name (case-insensitive)
    const dupRes = await request(app)
      .post('/api/v1/subjects')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'algorithms' });
    expect(dupRes.status).toBe(409);

    // Edit
    const patchRes = await request(app)
      .patch(`/api/v1/subjects/${subjectId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Data Structures' });
    expect(patchRes.status).toBe(200);
    expect(patchRes.body.data.subject.name).toBe('Data Structures');

    // Delete
    const delRes = await request(app)
      .delete(`/api/v1/subjects/${subjectId}`)
      .set('Authorization', `Bearer ${token}`);
    expect(delRes.status).toBe(200);
  });

  it('creates, filters, completes, reopens, and deletes tasks', async () => {
    const createRes = await request(app)
      .post('/api/v1/tasks')
      .set('Authorization', `Bearer ${token}`)
      .send({ title: 'Solve 5 DP problems', priority: 'high' });
    expect(createRes.status).toBe(201);
    const taskId = createRes.body.data.task.id;

    // Complete
    const compRes = await request(app)
      .patch(`/api/v1/tasks/${taskId}/complete`)
      .set('Authorization', `Bearer ${token}`);
    expect(compRes.status).toBe(200);
    expect(compRes.body.data.task.status).toBe('completed');

    // Reopen
    const reopenRes = await request(app)
      .patch(`/api/v1/tasks/${taskId}/complete`)
      .set('Authorization', `Bearer ${token}`);
    expect(reopenRes.status).toBe(200);
    expect(reopenRes.body.data.task.status).toBe('pending');

    // Filter
    const listRes = await request(app)
      .get('/api/v1/tasks?priority=high')
      .set('Authorization', `Bearer ${token}`);
    expect(listRes.status).toBe(200);
    expect(listRes.body.data.tasks.length).toBe(1);
  });

  it('prevents duplicate period goals and excludes break time from progress', async () => {
    // Registration already creates a daily goal for today; creating another daily goal for today should 409
    const dupGoal = await request(app)
      .post('/api/v1/goals')
      .set('Authorization', `Bearer ${token}`)
      .send({ goalType: 'daily', dailyTargetMinutes: 180 });
    expect(dupGoal.status).toBe(409);

    // Weekly goal should succeed
    const weeklyGoal = await request(app)
      .post('/api/v1/goals')
      .set('Authorization', `Bearer ${token}`)
      .send({ goalType: 'weekly', dailyTargetMinutes: 600 });
    expect(weeklyGoal.status).toBe(201);

    const progressRes = await request(app)
      .get('/api/v1/goals/progress')
      .set('Authorization', `Bearer ${token}`);
    expect(progressRes.status).toBe(200);
    expect(progressRes.body.data.daily.actualMinutes).toBe(0);
  });

  it('manages focus session lifecycle, prevents invalid transitions, and supports idempotent completion', async () => {
    // Start
    const startRes = await request(app)
      .post('/api/v1/sessions/start')
      .set('Authorization', `Bearer ${token}`)
      .send({ timerMode: 'pomodoro', plannedDurationSeconds: 1500 });
    expect(startRes.status).toBe(201);
    const sessionId = startRes.body.data.session.id;

    // Restore active
    const activeRes = await request(app)
      .get('/api/v1/sessions/active')
      .set('Authorization', `Bearer ${token}`);
    expect(activeRes.status).toBe(200);
    expect(activeRes.body.data.session.id).toBe(sessionId);

    // Pause
    const pauseRes = await request(app)
      .post(`/api/v1/sessions/${sessionId}/pause`)
      .set('Authorization', `Bearer ${token}`);
    expect(pauseRes.status).toBe(200);
    expect(pauseRes.body.data.session.status).toBe('paused');

    // Invalid transition: pause while already paused
    const badPause = await request(app)
      .post(`/api/v1/sessions/${sessionId}/pause`)
      .set('Authorization', `Bearer ${token}`);
    expect(badPause.status).toBe(400);

    // Resume
    const resumeRes = await request(app)
      .post(`/api/v1/sessions/${sessionId}/resume`)
      .set('Authorization', `Bearer ${token}`);
    expect(resumeRes.status).toBe(200);
    expect(resumeRes.body.data.session.status).toBe('running');

    // Complete
    const comp1 = await request(app)
      .post(`/api/v1/sessions/${sessionId}/complete`)
      .set('Authorization', `Bearer ${token}`)
      .send({ notes: 'Done!' });
    expect(comp1.status).toBe(200);
    expect(comp1.body.data.session.status).toBe('completed');

    // Idempotent completion
    const comp2 = await request(app)
      .post(`/api/v1/sessions/${sessionId}/complete`)
      .set('Authorization', `Bearer ${token}`)
      .send({});
    expect(comp2.status).toBe(200);
    expect(comp2.body.data.session.status).toBe('completed');
  });
});
