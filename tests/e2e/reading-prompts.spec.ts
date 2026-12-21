import { test, expect } from '@playwright/test';

test('admin reviews, edits, previews and restores a single paid service', async ({page}) => {
  const recommended = {content:'推荐短答',followup:'答复追问',guidance:'谨慎解释',keywords:'月令',edition:2};
  const versions = [{...recommended,content:'原始短答'}];
  page.on('dialog', dialog => dialog.accept());
  await page.route('**/api/admin/reading-prompts/**', async route => {
    const req = route.request();
    const url = new URL(req.url());
    if (url.pathname.endsWith('/preview')) {
      expect(url.searchParams.get('kind')).toBe('liuyao');
      expect(url.searchParams.get('keywords')).toBe('用神');
      return route.fulfill({json:{passages:['[资料1] 六爻摘录']}});
    }
    if (req.method() === 'POST') {
      if (url.pathname.endsWith('/restore/1')) versions.push(versions[0]);
      else {
        const data = req.postDataJSON();
        expect(data.expected_version).toBe(versions.length);
        expect(data.content).toBe('自定义短答');
        versions.push(data);
      }
      return route.fulfill({json:{version:versions.length}});
    }
    return route.fulfill({json:{version:versions.length,current:versions.at(-1),recommended,
      revisions:versions.map((_,i)=>({version:i+1,created_at:'2026-12-20T01:00:00',editor_id:1}))}});
  });
  await page.goto('/admin/config/readings');
  await expect(page.getByLabel('选择服务').locator('option')).toHaveCount(7);
  const prompt = page.getByLabel('首次回答提示词');
  await expect(prompt).toHaveValue('原始短答');
  await page.getByText('载入推荐模板').click();
  await expect(prompt).toHaveValue('推荐短答');
  await prompt.fill('自定义短答');
  await page.getByLabel('知识库检索关键词').fill('用神');
  await page.getByText('预览六爻资料').click();
  await expect(page.getByText(/六爻摘录/)).toBeVisible();
  await page.getByText('保存并发布').click();
  await expect(page.getByText('已发布 v2')).toBeVisible();
  await page.getByRole('button',{name:'恢复 v1'}).click();
  await expect(page.getByText('已发布 v3')).toBeVisible();
  await expect(prompt).toHaveValue('原始短答');
  await page.getByLabel('选择服务').selectOption('REPORT_PAIR_V1');
  await expect(page.getByLabel('报告写作提示词')).toBeVisible();
  await expect(page.getByText('预览六爻资料')).toHaveCount(0);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});

test('personalized report includes optional focus only on explicit generation', async ({page}) => {
  const sent:string[] = [];
  await page.route('**/api/consultations/reports/my/list', r=>r.fulfill({json:[
    {order_id:66, name:'事业专项报告', status:'NEW',conversation_id:9001},
  ]}));
  await page.route('**/api/consultations/reports/66', r=>{
    if(r.request().method()==='POST') sent.push(r.request().postDataJSON().focus);
    return r.fulfill({json:{status:sent.length?'RUNNING':'NEW',personalized:true}});
  });
  await page.goto('/membership');
  await page.getByRole('button',{name:/事业专项报告/}).click();
  await page.getByLabel(/最想了解的事/).fill('我更重视成长空间');
  expect(sent).toEqual([]);
  await page.getByRole('button',{name:'生成报告'}).click();
  await expect(page.getByText(/正在生成，可以离开/)).toBeVisible();
  expect(sent).toEqual(['我更重视成长空间']);
});
