import { NextRequest, NextResponse } from 'next/server';
import { LOCAL_PREVIEW, previewUser } from '@/app/lib/local-preview/config';
import { previewChart, previewConversations, previewOverview, previewProfile, previewReply, previewReport } from '@/app/lib/local-preview/fixtures';
import { QUICK_BUTTONS } from '@/app/lib/chat/types';

export const dynamic = 'force-dynamic';

const json = (data: unknown, status = 200) => NextResponse.json(data, {
  status, headers: { 'Cache-Control': 'no-store', 'X-Local-Preview': '1' },
});

async function handle(request: NextRequest, context: { params: Promise<{ path?: string[] }> }) {
  // No proxy fallback: even unsupported requests remain local.
  if (!LOCAL_PREVIEW) return NextResponse.json({ detail: 'Not found' }, { status: 404 });
  const path = '/' + ((await context.params).path ?? []).join('/');
  const method = request.method;
  // Fixed, non-persistent local preview. No birth data or question is stored on the server.
  if (method === 'POST' && path === '/guest/analysis/start') {
    return json({ public_id: 'local-example', status: 'succeeded' });
  }
  if (method === 'GET' && path === '/guest/analysis/local-example') {
    return json({ ...previewUser.profile_brief, public_id: 'local-example', calendar_type: 'solar',
      status: 'succeeded', bazi_result: { mingpan: previewChart },
      analysis_result: { overview: '本地示例命盘，未使用填写的出生信息。', personality: '这是一段固定示例，仅供检查排版和追问流程。',
        answer: '这是本地演示回复，未调用 AI。可以先把面前的选择写下来，列出已知条件和仍需确认的信息。' } });
  }
  if (method === 'POST' && path === '/guest/analysis/local-example/bind') return json({ ok: true, demo: true });
  if (method === 'POST' && path === '/chat/init/reading') return json({ conversation_id: 'bazi_conv_99001' });
  if (method === 'GET' && path === '/conversations/99001') return json({ id: 99001, type: 'bazi', profile: previewProfile, messages: [] });
  if (method === 'GET' && path === '/chat/conversations/bazi_conv_99001/request') return json({ conversation_id: 'bazi_conv_99001', state: 'idle' });
  // Fixed archived first report for the isolated UI preview. This is not a
  // generated/saved result and the production guard above is mandatory.
  const previewOpening = { state: 'succeeded', conversation_id: 'bazi_conv_9000', message_id: 2,
    source_hash: 'd'.repeat(64), reply: previewReport, paipan: previewChart, task_context: null, demo: true };
  if ((method === 'POST' && path === '/chat/start/status') || (method === 'GET' && path === '/chat/conversations/bazi_conv_9000/opening')) return json(previewOpening);
  // Preview-only overrides belong to one browser and never reach the live catalog.
  if (path === '/consultations/entry/options') return json({ profile: {...previewUser.profile_brief, calendar_type: 'solar'}, records: [] });
  const priceEdit = path.match(/^\/admin\/products\/(\d+)\/price$/);
  if (path === '/consultations/offer' || path === '/admin/products' || priceEdit) {
    const validPrice = (amount: number) => Number.isInteger(amount) && amount >= 1 && amount <= 100_000_000;
    const offers = [
      { code: 'READING_24H_V1', name: '单问题深度解读', price_cents: 990, description: '结合原问题和背景，对比多个选择、风险与行动方案。', reply_limit: 6 },
      { code: 'REPORT_CAREER_V1', name: '事业专项报告', price_cents: 1690, description: '职业方向、发展阶段与不同选择的利弊。', reply_limit: 0 },
      { code: 'REPORT_LOVE_V1', name: '感情专项报告', price_cents: 1690, description: '梳理关系中的需求、相处特点与沟通方式。', reply_limit: 0 },
      { code: 'REPORT_PAIR_V1', name: '双人合盘', price_cents: 1990, description: '对照两份命盘，分析互动与相处。需另一条八字记录及对方授权。', reply_limit: 0 },
      { code: 'REPORT_YEAR_2027', name: '2027 年度报告', price_cents: 2990, description: '全年趋势、逐月分析与各阶段行动建议。', reply_limit: 0 },
      { code: 'REPORT_BOOK_V1', name: '个人完整命书', price_cents: 3990, description: '从四柱、大运与流年，综合解读性格、事业和关系。', reply_limit: 0 },
    ].map((item, index) => {
      const id = index + 2;
      const price = Number(request.cookies.get('demo_price_' + id)?.value);
      return { ...item, requires_partner: item.code === 'REPORT_PAIR_V1', id, product_id: id, enabled: false, active: true, channels: [],
        price_cents: validPrice(price) ? price : item.price_cents,
        kind: item.reply_limit ? 'consultation' : 'report', duration_hours: item.reply_limit ? 24 : 0 };
    });
    if (priceEdit && method === 'PATCH') {
      const product = offers.find(row => row.id === Number(priceEdit[1]));
      const price = (await request.json()).price_cents;
      if (!product || !validPrice(price)) return json({ detail: '商品或价格无效' }, 422);
      const response = json({ ...product, price_cents: price });
      response.cookies.set('demo_price_' + product.id, String(price), { httpOnly: true, sameSite: 'strict', path: '/' });
      return response;
    }
    if (method === 'GET') return json(path === '/admin/products' ? offers : { ...offers[0], offers });
  }
  if (method === 'GET') {
    const turn = path.match(/^\/chat\/conversations\/((?:bazi_conv_|liuyao_conv_|conv_)?\d+)\/request$/);
    if (turn) return json({ state: 'idle', conversation_id: turn[1], demo: true });
    if (/^\/consultations\/\d+$/.test(path)) return json({conversation_id:Number(path.split('/').pop()), passes:[], reports:[], source:'演示记录'});
    if (path === '/consultations/passes/my') return json([]);
    if (path === '/consultations/reports/my/list') return json([]);
    if (path === '/consultations/features') return json({ enabled: false });
    if (path === '/membership/me') return json({ active: false, membership: null, video_access: false });
    if (path === '/orders/my') return json([]);
    if (path === '/me') return json(previewUser);
    if (path === '/profile/me') return json(previewProfile);
    if (path === '/config/liuyao_quick_buttons') return json([]);
    if (path === '/config/quick_buttons') return json(QUICK_BUTTONS);
    if (path === '/config/bazi_intro') return json({ content: '已载入演示命盘。你想先了解自己，还是讨论最近的一件具体事情？发送后将看到固定演示回复。' });
    if (path === '/bazi/today_reminder') return json({ lunar_display: '本地示例', theme: '先整理，再行动', title: '给重要的事情留一点空间', suitable_actions: ['梳理计划', '补充资料', '耐心沟通'], caution_actions: ['冲动承诺', '一次定死'], reminder: '先理清条件，再做选择。', closing_sentence: '把今天最重要的一件事写下来，从小处开始。', basis: '固定演示文案，未运行每日计算' });
    if (path.startsWith('/quota/me')) {
      const quota = (quota_type: string) => ({ quota_type, total: 50, used: 8, remaining: 42, is_unlimited: false });
      const dailyItem = (quota_type: string, total: number) => ({ quota_type, total, remaining: total, used: 0, is_unlimited: false, reserved: 0, source: 'daily' });
      const daily = { bazi_chat: dailyItem('bazi_chat', 10), liuyao_opening: dailyItem('liuyao_opening', 1), liuyao_followup: dailyItem('liuyao_followup', 3) };
      const legacy = { chat: quota('chat'), liuyao_chat: quota('liuyao_chat') };
      const chat = { ...daily.bazi_chat, quota_type: 'chat' };
      const resets_at = new Date(Math.ceil((Date.now() + 28800000) / 86400000) * 86400000 - 28800000).toISOString();
      return json(path.endsWith('/all') ? { chat, liuyao_chat: { ...daily.liuyao_followup, quota_type: 'liuyao_chat' }, daily, legacy, resets_at } : chat);
    }
    if (path === '/conversations') {
      const q = request.nextUrl.searchParams;
      const matching = q.get('type') === 'liuyao' ? [] : previewConversations.filter(item => item.title.includes(q.get('q') || ''));
      const offset = Math.max(0, Number(q.get('offset')) || 0);
      const limit = Math.max(1, Number(q.get('limit')) || 20);
      return json({ items: matching.slice(offset, offset + limit), total: matching.length, has_more: offset + limit < matching.length });
    }
    if (path === '/conversations/9000') return json({ id: 9000, type: 'bazi', title: '个人报告（固定演示）', profile: previewProfile,
      messages: [{ id: 1, role: 'user', content: '我的命盘信息如下：固定演示', created_at: '2026-09-17T02:30:00Z' },
        { id: 2, role: 'assistant', content: previewReport, created_at: '2026-09-17T02:30:00Z' }] });
    if (path === '/conversations/9000/report') return json({ conversation_id: 9000, source_message_id: 2, type: 'bazi', kind: 'personal',
      title: '个人报告（固定演示）', question: null, facts: {}, generated_at: '2026-09-17T02:30:00Z', content: previewReport,
      sections: previewReport.split(/^### /m).filter(Boolean).map(section => { const [title, ...body] = section.split('\n'); return { title: title.trim(), body: body.join('\n').trim() }; }),
      profile: previewProfile, profile_changed: false, task_context: null, demo: true });
    const match = path.match(/^\/conversations\/(\d+)(\/digest)?$/);
    if (match) {
      const item = previewConversations.find(row => row.id === Number(match[1]));
      if (!item) return json({ detail: '没有这条演示记录' }, 404);
      if (match[2]) return json({ title: item.title, custom_title: null, question: item.last_user_message, summary: item.last_assistant_preview, topic: '事业', status: 'ready', generated_at: item.updated_at, source_message_id: 2, stale: false });
      return json({ ...item, type: 'bazi', profile: previewProfile, profile_changed: false, messages: [
        { id: 1, role: 'user', content: item.last_user_message, created_at: item.created_at },
        { id: 2, role: 'assistant', content: `### 思路整理\n\n${item.last_assistant_preview}\n\n${previewReply}`, created_at: item.updated_at },
      ] });
    }
    if (path === '/admin/stats/overview') return json(previewOverview);
    if (path.endsWith('/trend') && path.startsWith('/admin/stats/')) {
      const length = request.nextUrl.searchParams.get('period') === '7d' ? 7 : 30;
      return json({ data: Array.from({ length }, (_, i) => ({ date: new Date(Date.UTC(2026, 8, 17 - length + 1 + i)).toISOString().slice(0, 10), count: [2, 4, 1, 0, 3, 5, 3][i % 7] })) });
    }
    if (path === '/admin/stats/users/source') return json({ data: [{ source: 'web', label: '网站演示', count: 90 }, { source: 'email', label: '邮箱演示', count: 30 }] });
  }
  if (method === 'POST') {
    if (path === '/events/track') return json({ ok: true, demo: true });
    if (path === '/bazi/calc_paipan') return json({ mingpan: previewChart, demo: true, time_correction_note: '固定演示命盘，未根据输入重新计算' });
    if (path === '/chat/init') return json({ conversation_id: 'local-preview-chat' });
    if (['/chat', '/chat/start', '/chat/simplify', '/chat/regenerate'].includes(path)) {
      const previewId = (await request.json().catch(() => null))?.conversation_id === 'bazi_conv_99001' ? 'bazi_conv_99001' : 'local-preview-chat';
      if (!request.headers.get('accept')?.includes('text/event-stream')) return json({ conversation_id: 'local-preview-chat', reply: previewReply });
      const encoder = new TextEncoder();
      const chunks = previewReply.match(/[\s\S]{1,18}/g) ?? [];
      let position = -1;
      const stream = new ReadableStream({
        async pull(controller) {
          if (request.signal.aborted) { controller.close(); return; }
          if (position === -1) {
            controller.enqueue(encoder.encode('event: meta\ndata: {"conversation_id":"' + previewId + '","demo":true}\n\n'));
            position = 0;
          } else if (position < chunks.length) {
            await new Promise(resolve => setTimeout(resolve, 45));
            controller.enqueue(encoder.encode(`data: ${JSON.stringify({ delta: chunks[position++] })}\n\n`));
          } else {
            controller.enqueue(encoder.encode('data: [DONE]\n\n'));
            controller.close();
          }
        },
      });
      return new Response(stream, { headers: { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store', 'X-Local-Preview': '1' } });
    }
  }
  return json({ detail: '本地演示暂不支持此操作；未连接真实服务，也未保存任何修改。' }, 501);
}

export { handle as GET, handle as POST, handle as PUT, handle as PATCH, handle as DELETE };
