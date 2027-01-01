This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

## 本地演示（无需数据库或后端）

```bash
npm run dev:demo
```

打开 http://127.0.0.1:3010/dashboard 。自动使用演示账号，可通过页面上方的演示导航查看首页、命盘报告、历史对话、咨询和统计看板。

- 使用当前页面组件和固定模拟数据，不调用真实后端或模型；命盘不是按示例生日计算的结果。
- 发送咨询会显示固定流式回复；历史列表支持搜索与查看。六爻历史为空，编辑、删除、支付等未模拟操作返回明确错误，不会转发线上。
- 仅在 `NODE_ENV=development` 且 `NEXT_PUBLIC_LOCAL_PREVIEW=1` 时启用；生产构建不会启用演示认证或模拟 API。
- 使用独立端口 3010、构建目录 `.next-demo`，不需要修改 `.env.local`，不会写入或替换真实登录 token。
- 停止服务后运行 `npm run dev` 即恢复普通开发模式。聊天页面可能保留该演示端口下的浏览器缓存。
- 本模式用于页面与交互预览，不能替代排盘算法、数据库、真实登录和支付验收。

### 支付演示

在开发环境打开 `/pricing`，点击「确认订单」→「进入支付演示（不扣款）」，选择微信支付或支付宝，点击「模拟支付」。关闭弹窗后演示状态会清空。演示仅改变页面显示，不调用支付接口、不生成订单、不发放权益。

生产构建默认关闭演示。如需在 Stage 展示，在前端构建前设置 `NEXT_PUBLIC_PAYMENT_DEMO=1`，重新构建并重启前端。开启后，所有访问者都能在未配置支付渠道的商品上看到演示入口，管理员免费体验流程除外。移除该变量后重新构建即可关闭。

### 专项报告自动生成

- Stage 管理员在「服务与价格」选择专项报告的「管理员免费体验」，确认资料并选择模拟微信或支付宝，点击「模拟支付并生成报告」。该入口独立于 `NEXT_PUBLIC_PAYMENT_DEMO`，需要后端开启 `APP_ENV=stage`、`CONSULTATION_ENABLED=true`、`READING_ADMIN_TRIALS=true`，数据库名为 `fate_stage`。后端只记录零元 PREVIEW 体验订单。真实 AI 调用会产生模型费用。
- 正式支付由后端确认到账，随后自动生成报告。浏览器回跳和刷新只查询状态。合盘须在付款前确认第二份命盘和授权，未提供授权的旧订单需手动补齐资料。
- 部署时先更新并重启 FastAPI，再构建并发布前端。后端需已初始化报告商品和提示词，配置可用的 `DEEPSEEK_API_KEY`。后台任务随 FastAPI 启动，复用现有报告表。用户可关闭页面，之后在「我的权益 → 我的报告」查看。生成失败可用原订单重试，无需再次支付。
