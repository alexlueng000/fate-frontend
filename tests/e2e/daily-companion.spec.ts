import { test, expect } from '@playwright/test';

test('daily context survives navigation and reload without sending a message', async ({ page }, info) => {
  let sends = 0;
  await page.route('**/api/chat', route => {
    sends++;
    return route.abort();
  });
  const theme = '给重要的事留一点空间';
  const reminder = '先选出今天最想完成的一件事。';
  const question = `今天的主题：${theme}。\n今日提醒：${reminder}\n我今天准备和同事谈谈。`;
  const params = new URLSearchParams({ q: question, daily_theme: theme, daily_reminder: reminder });
  await page.goto(`/panel?${params}`);
  const quote = page.locator('.companion-context');
  const input = page.getByRole('textbox', { name: '对话输入框' });
  await expect(quote).toContainText(theme);
  await quote.locator('summary').click();
  await expect(quote.locator('p')).toHaveText(reminder);
  await expect(input).toHaveValue(question);
  await expect(input).toBeEnabled();
  await expect(input).toBeInViewport();
  await expect(page.getByRole('button', { name: '发送', exact: true })).toBeInViewport();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  if (info.project.name === 'mobile') {
    await expect(page.getByRole('navigation', { name: '主导航', exact: true })).toBeHidden();
    await input.press('End');
    await input.press('Enter');
    expect(sends).toBe(0);
    // Resize emulates a reduced viewport, not an actual device keyboard.
    await page.setViewportSize({ width: 390, height: 480 });
    await expect(input).toBeInViewport();
    await expect(page.getByRole('button', { name: '发送', exact: true })).toBeInViewport();
  }
  await page.reload();
  await expect(quote).toContainText(theme);
  await expect(input).toHaveValue(question);
  expect(sends).toBe(0);
});

test('older homepage links still expose their daily theme', async ({ page }) => {
  const q = '今天的主题：先整理，再行动。\n今日提醒：把手头的事情写下来。';
  await page.goto(`/panel?${new URLSearchParams({ q })}`);
  await expect(page.locator('.companion-context')).toContainText('先整理，再行动');
});
