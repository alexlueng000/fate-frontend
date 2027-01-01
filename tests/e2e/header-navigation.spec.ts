import { test, expect } from '@playwright/test';

test('public and account navigation follow the viewport', async ({ page }, info) => {
  await page.goto('/faq');
  const pages = page.locator('.sitebar > nav');
  if (info.project.name === 'desktop') {
    await expect(pages.getByRole('link', { name: '官网首页' })).toBeVisible();
    await expect(pages.getByRole('link', { name: '服务与价格' })).toBeVisible();
  } else {
    await expect(pages).toBeHidden();
  }
  await page.getByRole('button', { name: '打开菜单' }).click();
  const navigation = page.getByRole('navigation', { name: '移动端导航' });
  await expect(navigation.getByRole('link', { name: '八字对话', exact: true })).toBeVisible();
  await page.getByRole('button', { name: '关闭', exact: true }).click();
  await expect(navigation).toBeHidden();
});
