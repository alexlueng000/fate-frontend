import { test, expect } from '@playwright/test';

const titles = ['个人画像', '性格特点', '做事方式', '人际与感情', '行动建议', '三年关键节点', '免责声明'];
const report = titles.map(title => `### ${title}\n\n原报告内容：${title}。`).join('\n\n');
const profile = { id: 90001, ai_report: report, report_conversation_id: 9001, gender: 'male',
  bazi_chart: { mingpan: { four_pillars: { year: ['甲', '子'], month: ['丙', '寅'], day: ['戊', '辰'], hour: ['庚', '午'] }, dayun: [] } } };

test.beforeEach(async ({ page }) => {
  await page.route('**/api/profile/me', route => route.fulfill({ json: profile }));
});

test('chapter navigation stays read-only and services use current prices', async ({ page }) => {
  const deep = { code: 'READING_24H_V1', price_cents: 1230, duration_hours: 24, reply_limit: 6, channels: [] };
  await page.route('**/api/consultations/offer', route => route.fulfill({ json: {
    ...deep, offers: [deep, { code: 'READING_QUICK_V1', price_cents: 480 },
      { code: 'REPORT_BOOK_V1', kind: 'report', price_cents: 2980 }, { code: 'REPORT_CAREER_V1', kind: 'report', price_cents: 1680 }],
  } }));
  await page.goto('/report');
  await page.getByText('全部收起', { exact: true }).click();
  await page.getByRole('navigation', { name: '报告章节目录' }).getByText(/性格特点/).click();
  await expect(page.getByText('原报告内容：性格特点。')).toBeVisible();
  await expect(page.getByText(/自己写问题|针对这一节提问|发送追问|继续讨论报告/)).toHaveCount(0);
  await expect(page.getByText(/一事一问|¥4.80/)).toHaveCount(0);
  await expect(page.getByText('¥12.30')).toBeVisible();
  await expect(page.getByText('¥16.80 起')).toBeVisible();
  await page.getByRole('link', { name: '查看专业解读和专项报告' }).click();
  await expect(page).toHaveURL(/\/pricing$/);
});

test('price lookup failure keeps the report and service link available', async ({ page }) => {
  await page.route('**/api/consultations/offer', route => route.fulfill({ status: 503, json: {} }));
  const response = page.waitForResponse('**/api/consultations/offer');
  await page.goto('/report');
  await response;
  await expect(page.getByText('原报告内容：个人画像。')).toBeVisible();
  const services = page.getByRole('region', { name: '想进一步了解自己？' });
  await expect(services.getByRole('link')).toHaveAttribute('href', '/pricing');
  await expect(services).not.toContainText('¥');
});
