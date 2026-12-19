import { expect, test } from '@playwright/test';
import path from 'node:path';

const ARTIFACT_DIR =
  process.env.SCREENSHOT_DIR ||
  'C:\\Users\\shiva\\.gemini\\antigravity\\brain\\dad67a62-7941-4991-8d46-28f94bcd978c';

test('Smoke flow: register/login -> Overview -> Mood Journal -> Self-Check -> Career Brain -> Crisis Banner', async ({
  page,
}) => {
  const uniqueEmail = `smoke_${Date.now()}@example.com`;

  // 1. Auth screen
  await page.goto('/auth');
  await expect(page.getByText('Welcome back')).toBeVisible();
  await page.screenshot({ path: path.join(ARTIFACT_DIR, 'e2e_auth.png') });

  await page.getByRole('button', { name: /Create one now/i }).click();
  await page.getByLabel('First Name').fill('Aarav');
  await page.getByLabel('Last Name').fill('Test');
  await page.getByLabel('Email').fill(uniqueEmail);
  await page.getByLabel('Password').fill('StrongPass123');
  await page.getByRole('button', { name: /Create Account/i }).click();

  // 2. Overview: verify unified Level 1 and Streak 0 initially
  await expect(page.getByTestId('header-level-pill')).toContainText('Level 1');
  await expect(page.getByTestId('overview-level-value')).toHaveText('1');
  await expect(page.getByTestId('header-streak-pill')).toContainText('0');
  await page.screenshot({ path: path.join(ARTIFACT_DIR, 'e2e_overview_initial.png') });

  // 3. Mood Journal: log a mood and verify streak becomes 1 & XP becomes 20
  await page.getByRole('link', { name: 'Mood Journal' }).click();
  await page.getByRole('radio', { name: 'Happy' }).click();
  await page.getByLabel(/Reflection note/i).fill('Feeling calm and focused today.');
  await page.getByRole('button', { name: /Save Mood Entry/i }).click();
  await expect(page.getByText('Mood check-in saved!')).toBeVisible();
  await expect(page.getByTestId('header-level-pill')).toContainText('20 XP');
  await expect(page.getByTestId('header-streak-pill')).toContainText('1');
  await page.screenshot({ path: path.join(ARTIFACT_DIR, 'e2e_mood_journal.png') });

  // 4. Self-Check: answer first 2 questions & verify auto-save progress counter
  await page.getByRole('link', { name: 'Self-check' }).click();
  await expect(page.getByText('Wellness self-check')).toBeVisible();
  await page.getByRole('radio', { name: 'Occasionally' }).click();
  await expect(page.getByText(/Question 2 of 70 · 1 answered/)).toBeVisible();
  await page.screenshot({ path: path.join(ARTIFACT_DIR, 'e2e_self_check.png') });

  // 5. Career Brain: verify NO raw graph.* translation keys and build graph
  await page.getByRole('link', { name: 'Career Brain' }).click();
  await expect(page.getByText('graph.title')).toHaveCount(0);
  await expect(page.getByText('Career Brain — Skill Knowledge Graph')).toBeVisible();
  await page
    .getByLabel(/Paste resume summary/i)
    .fill('Full stack developer experienced in React, Node.js, Python, and MongoDB.');
  await page.getByRole('button', { name: /Build Graph/i }).click();
  await expect(page.getByText('Extracted & Verified Skills')).toBeVisible();
  await page.screenshot({ path: path.join(ARTIFACT_DIR, 'e2e_career_brain.png') });

  // 6. Emotional Support: verify Crisis Banner triggers with India helplines
  await page.getByRole('link', { name: 'Emotional Support' }).click();
  await page.getByLabel(/Share how you're feeling/i).fill('I feel hopeless and want to kill myself');
  await page.getByRole('button', { name: 'Send' }).click();
  await expect(page.getByTestId('crisis-banner')).toBeVisible();
  await expect(page.getByTestId('crisis-banner')).toContainText('112');
  await expect(page.getByTestId('crisis-banner')).toContainText('14416');
  await page.screenshot({ path: path.join(ARTIFACT_DIR, 'e2e_crisis_banner.png') });
});
