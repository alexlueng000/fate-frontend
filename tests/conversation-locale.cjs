const {chromium, expect}=require('@playwright/test');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true});
 try{
  const page=await browser.newPage();
  await page.addInitScript(()=>localStorage.setItem('disclaimer:accepted','true'));
  const base=process.env.PREVIEW_URL||'http://127.0.0.1:3019';
  await page.route('http://127.0.0.1:8000/**',route=>route.fulfill({status:401,contentType:'application/json',body:'{}'}));
  await page.goto(base+'/liuyao');
  await expect(page.getByRole('heading',{name:'先問一件具體的事。'})).toBeVisible();
  await page.getByRole('button',{name:'感情關係',exact:true}).click();
  await expect(page.locator('#liuyao-question')).toHaveValue('我和對方的感情關係接下來會如何發展？我現在是否適合主動聯絡對方？');
  await expect(page.locator('#liuyao-question')).toHaveAttribute('placeholder','例如：我是否應該主動聯絡對方？');
  await page.locator('#liuyao-question').fill('');
  await page.getByRole('button',{name:'免費起卦一次',exact:true}).click();
  await expect(page.getByText('請輸入所問之事', {exact:true})).toBeVisible();
  await page.addInitScript(()=>{
    localStorage.setItem('auth_token','local-ui-test');
    sessionStorage.setItem('me',JSON.stringify({id:99,username:'test',email:'test@example.com'}));
  });
  await page.unroute('http://127.0.0.1:8000/**');
  await page.route('http://127.0.0.1:8000/**',route=>{
    const path=new URL(route.request().url()).pathname;
    let result={};
    if(path.endsWith('/me')) result={id:99,username:'test',gender:'male',birth_date:'1990-01-01',birth_time:'12:00',birth_location:'测试'};
    if(path.endsWith('/chat/init')) result={conversation_id:'bazi_conv_99'};
    if(path.endsWith('/quick_buttons')) result=[];
    if(path.endsWith('/bazi_intro')) result={content:'測試開場'};
    return route.fulfill({status:200,contentType:'application/json',body:JSON.stringify(result)});
  });
  await page.goto(base+'/panel');
  await expect(page.getByText('給自己一點思考的空間')).toBeVisible();
  await expect(page.getByRole('button',{name:'看我的優勢和不足',exact:true})).toBeVisible();
  await expect(page.getByRole('textbox',{name:'對話輸入框'})).toHaveAttribute('placeholder','繼續聊目前的問題，或換個話題：感情、財運、人際…');
  console.log('PASS: liuyao guest scenarios/validation and mocked bazi conversation UI; no real AI or quota calls');
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
