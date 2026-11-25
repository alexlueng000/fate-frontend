const { chromium } = require('@playwright/test');
(async () => {
  const browser = await chromium.launch({channel:'chrome', headless:true});
  try {
    const page = await browser.newPage({viewport:{width:1440,height:1000}});
    await page.addInitScript(() => localStorage.setItem('disclaimer:accepted', 'true'));
    const base = process.env.PREVIEW_URL || 'http://127.0.0.1:3019/';
    const setLocale = async value => {
      await page.context().addCookies([{name:'fate_locale', value, url:base}]);
      await page.goto(base, {waitUntil:'networkidle'});
    };
    await setLocale('zh-TW');
    await page.getByRole('heading', {name:'先看你想了解什麼。'}).waitFor();
    await page.getByRole('heading', {name:'四柱之間，看見關聯。'}).waitFor();
    await page.getByRole('button', {name:'六爻卦象',exact:true}).click();
    await page.getByRole('heading', {name:'一件具體的事，逐層看清。'}).waitFor();
    await setLocale('zh-CN');
    await page.getByRole('heading', {name:'先看你想了解什么。'}).waitFor();
    await page.getByRole('button', {name:'六爻卦象',exact:true}).click();
    await page.getByRole('heading', {name:'一件具体的事，逐层看清。'}).waitFor();
    await setLocale('zh-TW');
    await page.reload({waitUntil:'networkidle'});
    await page.getByRole('heading', {name:'先看你想了解什麼。'}).waitFor();
    if (await page.locator('header select').count()) throw new Error('Overseas language selector must be hidden');
    if (await page.locator('footer').innerText().then(text => /ICP备|copyright reserved/.test(text))) throw new Error('Overseas company footer must be hidden');
    console.log('PASS: homepage locale cookies, preview tabs, persistence and overseas hidden controls');
  } finally { await browser.close(); }
})().catch(error => {console.error(error); process.exitCode=1;});
