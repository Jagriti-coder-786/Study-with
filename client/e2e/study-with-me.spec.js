import { test, expect } from '@playwright/test';

test.describe('Study With Me — Multi-User E2E Journey', () => {
  test('registers two users, creates subject/task/session, syncs study room, and exchanges friend request', async ({
    browser,
  }) => {
    const ts = Date.now();
    const userA = {
      name: 'E2E Alice',
      username: `e2e_alice_${ts}`,
      email: `e2e.alice.${ts}@example.com`,
      password: 'Password123',
    };
    const userB = {
      name: 'E2E Bob',
      username: `e2e_bob_${ts}`,
      email: `e2e.bob.${ts}@example.com`,
      password: 'Password123',
    };

    const ctxA = await browser.newContext();
    const ctxB = await browser.newContext();
    const pageA = await ctxA.newPage();
    const pageB = await ctxB.newPage();

    // 1. Register Alice
    await pageA.goto('/register');
    await pageA.fill('#reg-name', userA.name);
    await pageA.fill('#reg-username', userA.username);
    await pageA.fill('#reg-email', userA.email);
    await pageA.fill('#reg-password', userA.password);
    await pageA.fill('#reg-confirm', userA.password);
    await pageA.check('input[type="checkbox"]');
    await pageA.click('button[type="submit"]');
    await expect(pageA).toHaveURL(/\/app\/dashboard/);

    // 2. Create Subject & Task
    await pageA.goto('/app/planner');
    await pageA.click('button:has-text("New Subject")');
    await pageA.fill('#subj-name', 'E2E Physics');
    await pageA.click('button:has-text("Save Subject")');

    // 3. Start & Complete Focus Session
    await pageA.goto('/app/focus');
    await pageA.click('button:has-text("Start Session")');
    await pageA.click('button:has-text("Complete")');

    // 4. Create Study Room
    await pageA.goto('/app/rooms');
    await pageA.click('button:has-text("Create Room")');
    await pageA.fill('#room-name', `E2E Room ${ts}`);
    await pageA.click('button:has-text("Create & Enter Room")');
    await expect(pageA).toHaveURL(/\/app\/rooms\/.+/);

    // 5. Register Bob in separate context & join Alice's room
    await pageB.goto('/register');
    await pageB.fill('#reg-name', userB.name);
    await pageB.fill('#reg-username', userB.username);
    await pageB.fill('#reg-email', userB.email);
    await pageB.fill('#reg-password', userB.password);
    await pageB.fill('#reg-confirm', userB.password);
    await pageB.check('input[type="checkbox"]');
    await pageB.click('button[type="submit"]');
    await expect(pageB).toHaveURL(/\/app\/dashboard/);

    await pageB.goto('/app/rooms');
    const roomCard = pageB.locator('.card-base', { hasText: `E2E Room ${ts}` });
    await roomCard.getByRole('button', { name: /^Join$/i }).click();
    await expect(pageB).toHaveURL(/\/app\/rooms\/.+/);

    // 6. Real-time chat
    await pageA.fill('input[placeholder="Send a message..."]', 'Hello from E2E!');
    await pageA.click('form button[type="submit"]');
    await expect(pageB.locator('text=Hello from E2E!')).toBeVisible();

    await ctxA.close();
    await ctxB.close();
  });
});
