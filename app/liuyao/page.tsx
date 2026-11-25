'use client';
import { useConversationText } from '../../i18n/useConversationText';
import { Button as UiButton, Input as UiInput, Textarea as UiTextarea } from '@/app/components/ui';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ImageDown, LogIn, Send } from 'lucide-react';
import { getAuthToken, useUser } from '@/app/lib/auth';
import { liuyaoApi, PaipanRequest, HexagramDetail } from '@/app/lib/liuyao/api';
import { historyApi } from '@/app/lib/history/api';
import { getHexagramByName } from '@/app/lib/hexagram';
import { LIUYAO_ACTIVE_CONV_KEY, LIUYAO_QUICK_BUTTONS, } from '@/app/lib/liuyao/constants';
import { api } from '@/app/lib/api';
import MarkdownView from '@/app/components/Markdown';
import { MessageList } from '@/app/components/chat/MessageList';
import { InputArea } from '@/app/components/chat/InputArea';
import { QuickActions } from '@/app/components/chat/QuickActions';
import { ReadingLink } from '@/app/components/consultation/ReadingLink';
import { Msg, normalizeMarkdown } from '@/app/lib/chat/types';
import { parseSuggestedQuestions, restoreStoredMessage } from '@/app/lib/chat/parser';
import { saveConversation } from '@/app/lib/chat/storage';
import { QuotaExhaustedError } from '@/app/lib/chat/sse';
import { readPendingQuestion, savePendingQuestion, hasSavedReply, questionFromRemote, type PendingQuestion } from '@/app/lib/liuyao/recovery';
import { newTurnKey, savedTurnStatus } from '@/app/lib/chat/turns';
import { useTurnDiscovery } from '@/app/lib/chat/useTurnDiscovery';
import { QuotaChip } from '@/app/components/QuotaChip';
import QuotaExhaustedDialog from '@/app/components/QuotaExhaustedDialog';
import { loadCareerTaskContext, type CareerTaskContext, } from '@/app/lib/tasks/career';
import { loadRelationshipTaskContext, type RelationshipTaskContext, } from '@/app/lib/tasks/relationship';
import { ShareImageDialog } from '@/app/components/share/ShareImageDialog';
import { getGuestSessionId } from '@/app/lib/guestSession';
import { trackEvent } from '@/app/lib/analytics/track';
type LiuyaoTaskContext = CareerTaskContext | RelationshipTaskContext;
const QUESTION_SCENARIOS = [
    {
        id: 'relationship',
        label: '感情关系',
        placeholder: '例如：我是否应该主动联系对方？',
        question: '我和对方的感情关系接下来会怎样发展？我现在是否适合主动联系对方？',
    },
    {
        id: 'career',
        label: '工作事业',
        placeholder: '例如：我是否应该接受这个工作机会？',
        question: '我目前这份工作或新的工作机会，接下来是否值得继续投入？',
    },
    {
        id: 'business',
        label: '合作客户',
        placeholder: '例如：这个客户近期是否有机会成交？',
        question: '这个合作或客户近期是否有推进和成交的机会？我需要注意什么？',
    },
    {
        id: 'wealth',
        label: '财运决策',
        placeholder: '例如：这个投资项目是否值得参与？',
        question: '这个投资或财务决策现在是否值得参与？风险和机会分别在哪里？',
    },
    {
        id: 'exam',
        label: '考试申请',
        placeholder: '例如：我这次考试能否顺利通过？',
        question: '我这次考试、申请或评审能否顺利通过？接下来应该注意什么？',
    },
    {
        id: 'travel',
        label: '出行搬迁',
        placeholder: '例如：我是否应该接受外地的工作机会？',
        question: '我近期是否适合出行、搬迁或接受外地机会？过程是否顺利？',
    },
];
const NUMBER_MEANINGS = [
    { name: '天', hint: '事情的起因与时机' },
    { name: '地', hint: '当下的环境与条件' },
    { name: '人', hint: '你的选择与行动' },
];
function CastingCeremony({ question, numbers }: {
    question: string;
    numbers: string[];
}) {
    const copy = useConversationText();
    return (<div className="max-w-2xl mx-auto bg-[color:var(--color-bg-elevated)] border border-[color:var(--color-border)] rounded-[24px] px-6 py-12 md:px-12 md:py-16 shadow-[var(--shadow-md)] text-center animate-fade-in" role="status" aria-live="polite" aria-label={copy("正在起卦")}>
      <p className="text-[11px] tracking-[0.3em] text-[color:var(--color-text-muted)]">{copy("静心 \u00B7 起卦")}</p>
      <h2 className="mt-4 font-serif text-xl md:text-2xl text-[color:var(--color-text-primary)]">{copy("卦象正在显现")}</h2>
      <p className="mx-auto mt-3 max-w-md text-[13px] leading-6 text-[color:var(--color-text-secondary)] line-clamp-2">
        {question}
      </p>

      <div className="mt-10 flex items-start justify-center gap-5 md:gap-8" aria-hidden="true">
        {numbers.map((number, index) => (<div key={`${number}-${index}`} className="flex flex-col items-center gap-3">
            <div className="flex h-16 w-16 items-center justify-center rounded-full border border-[color:var(--color-primary)]/45 bg-[color:var(--color-bg-alt)] font-serif text-xl text-[color:var(--color-primary)] shadow-[0_0_0_5px_var(--color-primary-glow)] animate-scale-in" style={{ animationDelay: `${index * 650}ms` }}>
              {number}
            </div>
            <span className="text-[11px] tracking-[0.24em] text-[color:var(--color-text-muted)]">
              {NUMBER_MEANINGS[index]?.name}
            </span>
          </div>))}
      </div>

      <div className="mx-auto mt-10 h-px w-32 overflow-hidden bg-[color:var(--color-border)]">
        <div className="h-full w-full origin-left animate-[scaleIn_3.8s_ease-out_both] bg-[color:var(--color-primary)]"/>
      </div>
      <p className="mt-4 text-[12px] text-[color:var(--color-text-muted)]">{copy("正在结合起卦时间与天地人三才排定六爻")}</p>
    </div>);
}
// Detail row — uniform, no rainbow, no decorative glyphs
function DetailRow({ label, value, sub }: {
    label: string;
    value: string;
    sub?: string;
}) {
    return (<div className="grid grid-cols-[5rem_minmax(0,1fr)] gap-3 border-b border-[color:var(--color-border)]/60 py-3.5 last:border-b-0 md:grid-cols-[5.5rem_minmax(0,1fr)]">
      <span className="pt-0.5 text-[11px] font-medium tracking-[0.18em] text-[color:var(--color-text-muted)]">
        {label}
      </span>
      <div className="min-w-0">
        <div className="break-words text-[14px] leading-6 text-[color:var(--color-text-primary)] md:text-[15px]" title={value}>
          {value}
        </div>
        {sub && (<div className="mt-1 break-words text-[12px] leading-5 text-[color:var(--color-text-secondary)]" title={sub}>
            {sub}
          </div>)}
      </div>
    </div>);
}
export default function LiuyaoPage() {
    const copy = useConversationText();
    const router = useRouter();
    const { user } = useUser();
    const isLoggedIn = Boolean(user) || Boolean(getAuthToken());
    const [restoringFromHistory, setRestoringFromHistory] = useState(false);
    const [method, setMethod] = useState<'number' | 'coin' | 'time'>('number');
    const [question, setQuestion] = useState('');
    const [selectedScenario, setSelectedScenario] = useState<string | null>(null);
    const [numbers, setNumbers] = useState<string[]>(['', '', '']);
    const [loading, setLoading] = useState(false);
    const [castingResult, setCastingResult] = useState<{
        question: string;
        numbers: string[];
    } | null>(null);
    const [result, setResult] = useState<HexagramDetail | null>(null);
    const [shareDialogOpen, setShareDialogOpen] = useState(false);
    // inline error replaces alert()
    const [formError, setFormError] = useState<string | null>(null);
    // AI conversation state
    const [conversationId, setConversationId] = useState<string | null>(null);
    const [msgs, setMsgs] = useState<Msg[]>([]);
    const [input, setInput] = useState('');
    const [sending, setSending] = useState(false);
    const [booting, setBooting] = useState(false);
    const [chatError, setChatError] = useState<string | null>(null);
    const [recoveryNotice, setRecoveryNotice] = useState<string | null>(null);
    const [pendingQuestion, setPendingQuestion] = useState<PendingQuestion | null>(null);
    const [reloadingChat, setReloadingChat] = useState(false);
    const [openingRecovery, setOpeningRecovery] = useState<'checking' | 'pending' | 'unknown' | 'retryable' | null>(null);
    const turnDiscovery = useTurnDiscovery(user?.id, booting ? null : conversationId, 'liuyao');
    const blockedByRequest = turnDiscovery.checking || !!turnDiscovery.error || turnDiscovery.remote?.state === 'pending';
    const visibleChatError = turnDiscovery.error || chatError;
    const chatScrollRef = useRef<HTMLDivElement | null>(null);
    const regenerationLockRef = useRef(false);
    const actionAbortRef = useRef<AbortController | null>(null);
    useEffect(() => () => actionAbortRef.current?.abort(), []);
    const [liuyaoQuickButtons, setLiuyaoQuickButtons] = useState<Array<{
        label: string;
        prompt: string;
    }>>(LIUYAO_QUICK_BUTTONS);
    const [quotaRefreshKey, setQuotaRefreshKey] = useState(0);
    const refreshLiuyaoQuota = async () => setQuotaRefreshKey((k) => k + 1);
    const [quotaDialogOpen, setQuotaDialogOpen] = useState(false);
    const [quotaDialogMessage, setQuotaDialogMessage] = useState('');
    const [taskContext, setTaskContext] = useState<LiuyaoTaskContext | null>(null);
    const [autoStartAfterPaipan, setAutoStartAfterPaipan] = useState(false);
    const liuyaoEventPayload = (extra: Record<string, string | number | boolean | null | undefined> = {}) => ({
        funnel: 'liuyao',
        logged_in: isLoggedIn,
        method,
        scenario: selectedScenario,
        task: taskContext?.taskType ?? null,
        ...extra,
    });
    useEffect(() => {
        const params = new URLSearchParams(window.location.search);
        const questionParam = params.get('question');
        const scenarioParam = params.get('scenario');
        const taskParam = params.get('task');
        const modeParam = params.get('mode');
        if (questionParam)
            setQuestion(questionParam);
        if (scenarioParam && QUESTION_SCENARIOS.some((item) => item.id === scenarioParam)) {
            setSelectedScenario(scenarioParam);
        }
        if (taskParam === 'career') {
            setTaskContext(loadCareerTaskContext());
            if (modeParam === 'liuyao')
                setAutoStartAfterPaipan(true);
        }
        else if (taskParam === 'relationship') {
            setTaskContext(loadRelationshipTaskContext());
            if (modeParam === 'liuyao')
                setAutoStartAfterPaipan(true);
        }
        trackEvent('liuyao_landing', {
            payload: {
                logged_in: isLoggedIn,
                has_prefilled_question: Boolean(questionParam),
                scenario: scenarioParam,
                task: taskParam,
                mode: modeParam,
            },
        });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);
    const handleLiuyaoQuotaExhausted = (e: QuotaExhaustedError, assistantIdx: number) => {
        // 移除正在 streaming 的助手消息
        setMsgs((prev) => {
            if (assistantIdx >= 0 && assistantIdx < prev.length) {
                const next = [...prev];
                next.splice(assistantIdx, 1);
                return next;
            }
            return prev;
        });
        // 显示弹窗
        setQuotaDialogMessage(e.detail);
        setQuotaDialogOpen(true);
        trackEvent('liuyao_paywall_shown', {
            payload: liuyaoEventPayload({
                reason: 'quota_exhausted',
            }),
        });
        void refreshLiuyaoQuota();
    };
    function readConvId(meta: unknown): string {
        if (typeof meta !== 'object' || meta === null)
            return '';
        const v = (meta as Record<string, unknown>)['conversation_id'];
        return typeof v === 'string' ? v : '';
    }
    function readGuestHexagram(meta: unknown): HexagramDetail | null {
        if (typeof meta !== 'object' || meta === null)
            return null;
        const value = (meta as Record<string, unknown>)['hexagram'];
        if (typeof value !== 'object' || value === null)
            return null;
        const hexagram = value as Partial<HexagramDetail>;
        return typeof hexagram.hexagram_id === 'string' ? (hexagram as HexagramDetail) : null;
    }
    useEffect(() => {
        (async () => {
            try {
                const resp = await fetch(api('/admin/config?key=liuyao_quick_buttons'), {
                    credentials: 'include',
                    cache: 'no-store',
                });
                if (!resp.ok)
                    return;
                const data = await resp.json();
                const raw = data?.value_json;
                const parsed = typeof raw === 'string' ? (JSON.parse(raw) as {
                    items?: unknown;
                }) : raw;
                const items = Array.isArray(parsed?.items) ? parsed.items : [];
                const filtered = (items as Array<{
                    label?: unknown;
                    prompt?: unknown;
                    order?: unknown;
                    active?: unknown;
                }>)
                    .filter((it) => it?.active !== false && typeof it?.label === 'string' && typeof it?.prompt === 'string')
                    .sort((a, b) => ((a?.order as number) ?? 0) - ((b?.order as number) ?? 0))
                    .map((it) => ({ label: it.label as string, prompt: it.prompt as string }));
                if (filtered.length > 0)
                    setLiuyaoQuickButtons(filtered);
            }
            catch { /* keep defaults */ }
        })();
    }, []);
    useEffect(() => {
        chatScrollRef.current?.scrollTo({
            top: chatScrollRef.current.scrollHeight,
            behavior: 'smooth',
        });
    }, [msgs, sending, booting]);
    useEffect(() => {
        const query = new URLSearchParams(window.location.search);
        const urlConvId = query.get('conv_id');
        const urlHexagramId = query.get('hexagram_id');
        if (!urlConvId && !urlHexagramId)
            return;
        let alive = true;
        (async () => {
            setRestoringFromHistory(true);
            try {
                if (!urlConvId && urlHexagramId) {
                    const hexagram = await liuyaoApi.getHexagram(urlHexagramId);
                    if (!alive)
                        return;
                    if (hexagram.hexagram_id !== urlHexagramId)
                        throw new Error('卦象记录不一致，请从解读记录重新打开。');
                    setResult(hexagram);
                    return;
                }
                const detail = await historyApi.detail(Number(urlConvId));
                if (!alive)
                    return;
                if (detail.type !== 'liuyao') {
                    router.replace(`/chat?conv_id=${detail.id}`);
                    return;
                }
                if (!detail.hexagram)
                    throw new Error('卦象数据缺失');
                setResult(detail.hexagram as HexagramDetail);
                setTaskContext(detail.task_context ?? null);
                setInput((new URLSearchParams(window.location.search).get('question') || '').slice(0, 4000));
                const cid = `liuyao_conv_${detail.id}`;
                const filtered = detail.messages.filter((m, idx) => {
                    if (idx === 0 && m.role === 'user' && m.content.startsWith('请基于以下卦象做第一次解读')) {
                        return false;
                    }
                    return m.role === 'user' || m.role === 'assistant';
                });
                const restoredMsgs: Msg[] = filtered.map(restoreStoredMessage);
                setConversationId(restoredMsgs.some(message => message.role === 'assistant' && message.content.trim()) ? cid : null);
                setMsgs(restoredMsgs);
                try {
                    saveConversation(cid, restoredMsgs, { setActive: false });
                    if (detail.hexagram?.hexagram_id) {
                        localStorage.setItem(LIUYAO_ACTIVE_CONV_KEY(detail.hexagram.hexagram_id), cid);
                    }
                }
                catch { }
            }
            catch (e: unknown) {
                const msg = e instanceof Error ? e.message : '加载历史会话失败';
                setFormError(msg);
            }
            finally {
                if (alive)
                    setRestoringFromHistory(false);
            }
        })();
        return () => { alive = false; };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);
    const loadOpening = useCallback(async (hexagram: HexagramDetail, current: () => boolean = () => true) => {
        setOpeningRecovery('checking');
        try {
            const status = await liuyaoApi.openingStatus(hexagram.hexagram_id);
            if (!current())
                return;
            if (status.conversation_id && status.state !== 'succeeded') {
                const id = Number(status.conversation_id.replace(/^(liuyao_conv_|conv_)/, ''));
                if (!Number.isSafeInteger(id) || id <= 0)
                    throw new Error('首次解读会话编号不完整。');
                const detail = await historyApi.detail(id);
                if (!current())
                    return;
                if (detail.type !== 'liuyao' || detail.hexagram?.hexagram_id !== hexagram.hexagram_id)
                    throw new Error('保存记录与当前卦象不一致。');
                setTaskContext(detail.task_context ?? null);
            }
            if (status.state === 'succeeded') {
                const id = Number(status.conversation_id!.replace(/^(liuyao_conv_|conv_)/, ''));
                if (!Number.isSafeInteger(id) || id <= 0)
                    throw new Error('首次解读会话编号不完整，请从解读记录重新打开。');
                const detail = await historyApi.detail(id);
                if (!current())
                    return;
                if (detail.type !== 'liuyao' || detail.hexagram?.hexagram_id !== hexagram.hexagram_id)
                    throw new Error('保存记录与当前卦象不一致。');
                const restored = detail.messages.filter((message, index) => (message.role === 'user' || message.role === 'assistant')
                    && !(index === 0 && message.role === 'user' && message.content.startsWith('请基于以下卦象做第一次解读'))).map(restoreStoredMessage);
                if (!restored.some(message => message.role === 'assistant' && message.meta?.messageId === status.message_id)) {
                    throw new Error('首次解读已保存，但记录尚未包含该回复，请稍后重新加载。');
                }
                const cid = `liuyao_conv_${id}`;
                setMsgs(restored);
                setConversationId(cid);
                setTaskContext(detail.task_context ?? null);
                saveConversation(cid, restored, { setActive: false });
                setOpeningRecovery(null);
                setChatError(null);
                setRecoveryNotice('已读取到首次解读的保存结果，无需再次生成。');
            }
            else if (status.state === 'pending') {
                setOpeningRecovery('pending');
                setChatError('同一卦象的首次解读仍在生成。可以稍后重新加载保存结果，无需再次发送。');
            }
            else {
                setOpeningRecovery(status.state === 'retryable' ? 'retryable' : null);
                setChatError(null);
                setRecoveryNotice(status.state === 'retryable' ? '已确认首次解读尚未完成，可以手动重试；原卦象和背景会保留。' : null);
            }
        }
        catch (error) {
            if (!current())
                return;
            setOpeningRecovery('unknown');
            setChatError(error instanceof Error ? error.message : '暂时无法查询首次解读，请稍后重新加载。');
        }
    }, []);
    useEffect(() => {
        if (restoringFromHistory || conversationId || booting || !isLoggedIn || !result?.hexagram_id)
            return;
        let alive = true;
        // An owned server read replaces unverified global browser caches and also
        // finds a first generation started from another tab/device.
        void loadOpening(result, () => alive);
        return () => { alive = false; };
    }, [result, restoringFromHistory, conversationId, booting, isLoggedIn, user?.id, loadOpening]);
    useEffect(() => {
        if (conversationId)
            saveConversation(conversationId, msgs, { setActive: false });
    }, [conversationId, msgs]);
    useEffect(() => {
        if (!conversationId || booting || sending)
            return;
        const draft = readPendingQuestion(user?.id, conversationId);
        if (!draft)
            return;
        if (!draft.requestKey && hasSavedReply(msgs, draft)) {
            savePendingQuestion(user?.id, conversationId, null);
            setPendingQuestion(null);
            setInput(draft.prompt === (draft.submittedPrompt ?? draft.prompt) ? '' : draft.prompt);
            setChatError(null);
            setRecoveryNotice('已读取到这次问题的保存结果，无需重复发送。');
        }
        else {
            setPendingQuestion(draft);
            setInput(draft.prompt);
            if (!draft.retryable)
                setChatError('上次回复的保存状态尚未确认，问题草稿已保留。');
        }
    }, [conversationId, user?.id, booting, sending, msgs]);
    useEffect(() => {
        const remote = turnDiscovery.remote;
        if (!remote || !conversationId || !user?.id)
            return;
        const local = readPendingQuestion(user.id, conversationId);
        if (local) {
            if (remote.state === 'pending') {
                setChatError(remote.request_key !== local.requestKey ? '另一个页面的问题仍在生成。当前草稿已保留，请先检查保存结果。'
                    : '这个问题仍在生成，请稍后重新加载。原解读与草稿已保留。');
            }
            return;
        }
        const saved = questionFromRemote(remote);
        if (saved) {
            const adopted = { ...saved, prompt: input || saved.prompt };
            savePendingQuestion(user.id, conversationId, adopted);
            setPendingQuestion(adopted);
            setInput(adopted.prompt);
            if (remote.state === 'pending')
                setChatError('另一个页面的问题仍在生成，原问题草稿已恢复。请先检查保存结果。');
            else {
                setChatError(null);
                setRecoveryNotice('已恢复尚未完成的问题，可以核对后手动重试。');
            }
        }
        else if (remote.state === 'pending') {
            setChatError('另一个页面的问题仍在生成，请稍后重新加载保存记录。');
        }
        else {
            setRecoveryNotice('旧请求没有保存原问题草稿，可查看已有记录后自行填写新问题。');
        }
    }, [turnDiscovery.remote, conversationId, user?.id, input]);
    const reloadSavedConversation = async () => {
        if (!conversationId || !result || reloadingChat || regenerationLockRef.current)
            return;
        const id = Number(conversationId.replace(/^(liuyao_conv_|conv_)/, ''));
        if (!Number.isSafeInteger(id) || id <= 0)
            return;
        setReloadingChat(true);
        try {
            const remote = await turnDiscovery.refresh();
            let draft = pendingQuestion || readPendingQuestion(user?.id, conversationId);
            if (remote?.state === 'pending' && (!draft || remote.request_key !== draft.requestKey)) {
                setChatError('另一个页面的问题仍在生成，请稍后重新加载。当前草稿已保留。');
                return;
            }
            if (!draft && remote)
                draft = questionFromRemote(remote);
            const status = draft?.requestKey ? await savedTurnStatus(draft.requestKey) : null;
            if (status?.conversation_id && status.conversation_id !== conversationId)
                throw new Error('请求与当前会话不一致，请返回解读记录重新打开。');
            if (status?.state === 'pending') {
                setChatError('这个问题仍在生成，请稍后重新加载。原解读与草稿已保留。');
                return;
            }
            const detail = await historyApi.detail(id);
            if (detail.type !== 'liuyao' || detail.hexagram?.hexagram_id !== result.hexagram_id)
                throw new Error('记录与当前卦象不一致，请返回解读记录重新打开。');
            const restored = detail.messages.filter((message, index) => !(index === 0 && message.role === 'user'
                && message.content.startsWith('请基于以下卦象做第一次解读'))).map(restoreStoredMessage);
            setMsgs(restored);
            setTaskContext(detail.task_context ?? null);
            saveConversation(conversationId, restored, { setActive: false });
            if (status?.state === 'succeeded' && !restored.some(message => message.role === 'assistant' && message.meta?.messageId === status.message_id)) {
                throw new Error('请求已保存，但当前记录尚未包含该回复，请稍后重新加载。');
            }
            if (!restored.some(message => message.role === 'assistant' && message.content.trim())) {
                setChatError('还未读取到已保存的完整解读，请稍后再次重新加载。');
                return;
            }
            if (draft && ((status?.state === 'succeeded' && restored.some(message => message.role === 'assistant' && message.meta?.messageId === status.message_id))
                || (!draft.requestKey && hasSavedReply(restored, draft)))) {
                savePendingQuestion(user?.id, conversationId, null);
                setPendingQuestion(null);
                setInput(draft.prompt === (draft.submittedPrompt ?? draft.prompt) ? '' : draft.prompt);
                setRecoveryNotice('已读取到这次问题的保存结果，无需重复发送。');
            }
            else {
                const retry = draft?.requestKey ? { ...draft, retryable: true } : null;
                savePendingQuestion(user?.id, conversationId, retry);
                setPendingQuestion(retry);
                if (draft)
                    setInput(draft.prompt);
                setRecoveryNotice(draft ? '已更新保存记录，问题草稿已保留，请核对后继续。'
                    : remote?.state === 'retryable' && !questionFromRemote(remote)
                        ? '旧请求没有保存原问题草稿，可查看已有记录后自行填写新问题。' : '已更新保存记录。');
            }
            setChatError(null);
            void refreshLiuyaoQuota();
        }
        catch (error) {
            setChatError(error instanceof Error ? error.message : '暂时无法重新加载，原解读与草稿已保留。');
        }
        finally {
            setReloadingChat(false);
        }
    };
    const canSend = useMemo(() => !!conversationId && !!input.trim() && !sending && !booting && !reloadingChat && !visibleChatError && !blockedByRequest, [conversationId, input, sending, booting, reloadingChat, visibleChatError, blockedByRequest]);
    const shareSource = useMemo(() => result ? ({ kind: 'liuyao' as const, hexagram: result, messages: msgs }) : null, [msgs, result]);
    const currentPlaceholder = selectedScenario
        ? QUESTION_SCENARIOS.find((s) => s.id === selectedScenario)?.placeholder
        : copy("例如：我是否应该接受这个工作机会？");
    const handleScenarioClick = (scenarioId: string) => {
        const scenario = QUESTION_SCENARIOS.find((item) => item.id === scenarioId);
        if (!scenario)
            return;
        setSelectedScenario(scenarioId);
        setQuestion(copy(scenario.question));
        setFormError(null);
        trackEvent('liuyao_scenario_select', {
            payload: {
                logged_in: isLoggedIn,
                scenario: scenarioId,
            },
        });
    };
    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setFormError(null);
        const submitMethod = isLoggedIn ? method : 'time';
        if (!question.trim()) {
            setFormError(copy("请输入问事内容"));
            return;
        }
        if (submitMethod === 'number') {
            const nums = numbers.map((n) => parseInt(n));
            if (nums.some((n) => isNaN(n) || n <= 0)) {
                setFormError(copy("请输入三个有效的正整数"));
                return;
            }
        }
        setLoading(true);
        try {
            const data: PaipanRequest = {
                question: question.trim(),
                method: submitMethod,
                gender: 'unknown',
                numbers: submitMethod === 'number' ? numbers.map((n) => parseInt(n)) : undefined,
            };
            trackEvent('liuyao_start', {
                payload: liuyaoEventPayload({ method: submitMethod }),
            });
            trackEvent('question_submit', {
                payload: liuyaoEventPayload({
                    method: submitMethod,
                    question_length: data.question.length,
                }),
            });
            trackEvent('liuyao_question_submit', {
                payload: {
                    method: submitMethod,
                    scenario: selectedScenario,
                    logged_in: isLoggedIn,
                },
            });
            if (!isLoggedIn) {
                const hexagram = await liuyaoApi.guestPaipan({ ...data, guest_session_id: getGuestSessionId() });
                setCastingResult({
                    question: question.trim(),
                    numbers: ['一', '念', '成'],
                });
                const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
                await new Promise((resolve) => window.setTimeout(resolve, reduceMotion ? 500 : 4200));
                setResult(hexagram);
                setCastingResult(null);
                setConversationId(null);
                setMsgs([]);
                setChatError(null);
                setInput('');
                trackEvent('liuyao_hexagram_created', {
                    payload: { hexagram_id: hexagram.hexagram_id, guest: true },
                });
                trackEvent('hexagram_generated', {
                    payload: liuyaoEventPayload({
                        hexagram_id: hexagram.hexagram_id,
                        guest: true,
                        main_gua: hexagram.main_gua,
                        change_gua: hexagram.change_gua,
                    }),
                });
                trackEvent('liuyao_result_view', {
                    payload: { hexagram_id: hexagram.hexagram_id, guest: true },
                });
                trackEvent('liuyao_report_view', {
                    payload: liuyaoEventPayload({
                        hexagram_id: hexagram.hexagram_id,
                        guest: true,
                        main_gua: hexagram.main_gua,
                        change_gua: hexagram.change_gua,
                    }),
                });
                return;
            }
            const hexagram = await liuyaoApi.paipan(data);
            setCastingResult({
                question: question.trim(),
                numbers: method === 'number' ? numbers : ['一', '念', '成'],
            });
            const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
            await new Promise((resolve) => window.setTimeout(resolve, reduceMotion ? 500 : 4200));
            setResult(hexagram);
            // Persist the owned hexagram's URL before starting AI. Reload can locate
            // its durable request even when the stream never delivered a chat ID.
            const recoveryUrl = new URL(window.location.href);
            recoveryUrl.searchParams.delete('conv_id');
            recoveryUrl.searchParams.delete('question');
            recoveryUrl.searchParams.set('hexagram_id', hexagram.hexagram_id);
            window.history.replaceState(null, '', recoveryUrl);
            setCastingResult(null);
            trackEvent('liuyao_hexagram_created', {
                payload: { hexagram_id: hexagram.hexagram_id, guest: false },
            });
            trackEvent('hexagram_generated', {
                payload: liuyaoEventPayload({
                    hexagram_id: hexagram.hexagram_id,
                    guest: false,
                    main_gua: hexagram.main_gua,
                    change_gua: hexagram.change_gua,
                }),
            });
            trackEvent('liuyao_report_view', {
                payload: liuyaoEventPayload({
                    hexagram_id: hexagram.hexagram_id,
                    guest: false,
                    main_gua: hexagram.main_gua,
                    change_gua: hexagram.change_gua,
                }),
            });
            setConversationId(null);
            setMsgs([]);
            setChatError(null);
            setPendingQuestion(null);
            setOpeningRecovery(null);
            setInput('');
            if (autoStartAfterPaipan) {
                setLoading(false);
                await handleStartChat(hexagram);
            }
        }
        catch (error: unknown) {
            const msg = error instanceof Error ? error.message : copy("排盘失败，请重试");
            console.error('排盘失败:', error);
            setFormError(msg);
            setCastingResult(null);
            if (!isLoggedIn) {
                setResult(null);
            }
            setMsgs([]);
        }
        finally {
            setLoading(false);
            setBooting(false);
        }
    };
    const finalizeAssistant = (idx: number, contentOverride?: string) => {
        const rawContent = contentOverride ?? msgs[idx]?.content ?? '';
        const { questions, cleanedContent } = parseSuggestedQuestions(rawContent);
        const normalized = normalizeMarkdown(cleanedContent);
        const finalText = normalized.trim();
        setMsgs((prev) => {
            if (idx < 0 || idx >= prev.length)
                return prev;
            const next = [...prev];
            if (!finalText) {
                next.splice(idx, 1);
                return next;
            }
            next[idx] = { ...next[idx], content: normalized, streaming: false, suggestedQuestions: questions };
            return next;
        });
        return finalText;
    };
    const payloadFromHexagram = (hexagram: HexagramDetail): PaipanRequest => ({
        question: hexagram.question,
        method: (['number', 'coin', 'time'].includes(hexagram.method) ? hexagram.method : 'time') as PaipanRequest['method'],
        gender: hexagram.gender || 'unknown',
        numbers: hexagram.numbers?.numbers,
        timestamp: hexagram.timestamp,
        location: hexagram.location,
        solar_time: hexagram.solar_time,
    });
    const handleStartChat = async (targetHexagram: HexagramDetail | null = result) => {
        if (!targetHexagram?.hexagram_id || regenerationLockRef.current)
            return;
        if (isLoggedIn && targetHexagram.hexagram_id === result?.hexagram_id && openingRecovery
            && openingRecovery !== 'retryable')
            return;
        regenerationLockRef.current = true;
        const controller = new AbortController();
        actionAbortRef.current = controller;
        setBooting(true);
        setChatError(null);
        setRecoveryNotice(null);
        setFormError(null);
        trackEvent('liuyao_ai_start', {
            payload: liuyaoEventPayload({
                hexagram_id: targetHexagram.hexagram_id,
                guest: false,
            }),
        });
        const assistantIdx = 0;
        let streamedText = '';
        setMsgs([{ role: 'assistant', content: '', streaming: true }]);
        try {
            if (!isLoggedIn) {
                let guestHexagram: HexagramDetail | null = null;
                await liuyaoApi.guestStart({ ...payloadFromHexagram(targetHexagram), guest_session_id: getGuestSessionId() }, (delta) => {
                    streamedText = delta;
                    setMsgs((prev) => {
                        const next = [...prev];
                        if (assistantIdx >= 0 && assistantIdx < next.length) {
                            next[assistantIdx] = { ...next[assistantIdx], content: delta };
                        }
                        return next;
                    });
                }, (meta) => {
                    const hexagram = readGuestHexagram(meta);
                    if (hexagram) {
                        guestHexagram = hexagram;
                        setResult(hexagram);
                    }
                }, controller.signal);
                const completedGuestHexagram = guestHexagram || targetHexagram;
                const finalText = finalizeAssistant(assistantIdx, streamedText);
                if (!finalText) {
                    setChatError('这次解卦没有成功生成内容，你的免费试用次数不会重复扣除。');
                    return;
                }
                trackEvent('liuyao_ai_generated', {
                    payload: liuyaoEventPayload({
                        hexagram_id: completedGuestHexagram.hexagram_id,
                        guest: true,
                        text_length: finalText.length,
                    }),
                });
                return;
            }
            await liuyaoApi.startChat(targetHexagram.hexagram_id, (delta) => {
                streamedText = delta;
                setMsgs((prev) => {
                    const next = [...prev];
                    if (assistantIdx >= 0 && assistantIdx < next.length) {
                        next[assistantIdx] = { ...next[assistantIdx], content: delta };
                    }
                    return next;
                });
            }, (meta) => {
                const cid = readConvId(meta);
                if (cid && targetHexagram.hexagram_id) {
                    setConversationId(cid);
                    try {
                        localStorage.setItem(LIUYAO_ACTIVE_CONV_KEY(targetHexagram.hexagram_id), cid);
                    }
                    catch { }
                }
                const messageId = typeof meta === 'object' && meta !== null ? (meta as {
                    message_id?: number;
                }).message_id : undefined;
                if (messageId)
                    setMsgs(previous => previous.map((message, index) => index === assistantIdx
                        ? { ...message, meta: { ...message.meta, messageId } } : message));
            }, taskContext, controller.signal);
            const finalText = finalizeAssistant(assistantIdx, streamedText);
            if (!finalText) {
                setConversationId(null);
                setChatError('这次解卦没有成功生成内容，未扣除次数。');
                return;
            }
            trackEvent('liuyao_ai_generated', {
                payload: liuyaoEventPayload({
                    hexagram_id: targetHexagram.hexagram_id,
                    guest: false,
                    text_length: finalText.length,
                }),
            });
            void refreshLiuyaoQuota();
            setOpeningRecovery(null);
        }
        catch (error: unknown) {
            if (error instanceof QuotaExhaustedError) {
                handleLiuyaoQuotaExhausted(error, assistantIdx);
                setConversationId(null);
            }
            else {
                const msg = error instanceof Error ? error.message : copy("开启对话失败，请重试");
                console.error('开启对话失败:', error);
                setChatError(msg);
                setMsgs([]);
                // Resolve by owned hexagram, even if the stream dropped before its CID
                // arrived. Explicit errors also read the state before manual retry.
                setConversationId(null);
                if (isLoggedIn)
                    setOpeningRecovery('unknown');
            }
        }
        finally {
            regenerationLockRef.current = false;
            actionAbortRef.current = null;
            setBooting(false);
        }
    };
    const sendStream = async (runner: (onDelta: (text: string) => void, onMeta: (meta: unknown) => void, requestKey: string) => Promise<void>, userContent?: string, attemptedPrompt = userContent, quickLabel?: string) => {
        const prior = conversationId ? readPendingQuestion(user?.id, conversationId) : null;
        const reuse = prior?.retryable && prior.submittedPrompt === attemptedPrompt && prior.display === userContent && prior.quickLabel === quickLabel;
        const requestKey = reuse && prior.requestKey ? prior.requestKey : newTurnKey();
        const draft: PendingQuestion = { prompt: attemptedPrompt || '', submittedPrompt: attemptedPrompt, display: userContent || attemptedPrompt || '',
            baselineMessageId: Math.max(0, ...msgs.map(message => message.meta?.messageId ?? 0)), requestKey, quickLabel };
        if (conversationId)
            savePendingQuestion(user?.id, conversationId, draft);
        setPendingQuestion(draft);
        const assistantIdx = msgs.length + (userContent ? 1 : 0);
        let streamedText = '';
        setChatError(null);
        setRecoveryNotice(null);
        setMsgs((prev) => {
            const next: Msg[] = [...prev];
            if (userContent) {
                next.push({ role: 'user', content: userContent });
            }
            next.push({ role: 'assistant', content: '', streaming: true });
            return next;
        });
        try {
            await runner((delta) => {
                streamedText = delta;
                setMsgs((prev) => {
                    if (assistantIdx < 0 || assistantIdx >= prev.length)
                        return prev;
                    const next = [...prev];
                    next[assistantIdx] = { ...next[assistantIdx], content: delta };
                    return next;
                });
            }, (meta) => {
                const messageId = typeof meta === 'object' && meta !== null ? (meta as {
                    message_id?: number;
                }).message_id : undefined;
                if (messageId)
                    setMsgs(previous => previous.map((message, index) => index === assistantIdx
                        ? { ...message, meta: { ...message.meta, messageId } } : message));
            }, requestKey);
            const finalText = finalizeAssistant(assistantIdx, streamedText);
            if (!finalText) {
                setChatError('这次回复没有成功生成内容，未扣除次数。');
            }
            if (conversationId)
                savePendingQuestion(user?.id, conversationId, null);
            setPendingQuestion(null);
            turnDiscovery.clear();
        }
        catch (error: unknown) {
            if (error instanceof QuotaExhaustedError) {
                handleLiuyaoQuotaExhausted(error, -1);
                setMsgs(previous => {
                    const next = [...previous];
                    next.splice(userContent ? assistantIdx - 1 : assistantIdx, userContent ? 2 : 1);
                    return next;
                });
                if (attemptedPrompt)
                    setInput(attemptedPrompt);
                return;
            }
            console.error('对话失败:', error);
            setMsgs((prev) => {
                if (assistantIdx < 0 || assistantIdx >= prev.length)
                    return prev;
                const next = [...prev];
                next.splice(userContent ? assistantIdx - 1 : assistantIdx, userContent ? 2 : 1);
                return next;
            });
            if (attemptedPrompt && conversationId) {
                setPendingQuestion(draft);
                savePendingQuestion(user?.id, conversationId, draft);
                setInput(attemptedPrompt);
            }
            setChatError('这次回复未能确认完成。请先重新加载保存记录，问题草稿已保留。');
        }
    };
    const send = async () => {
        if (!conversationId || !result?.hexagram_id || regenerationLockRef.current || visibleChatError || blockedByRequest)
            return;
        const content = input.trim();
        if (!content)
            return;
        regenerationLockRef.current = true;
        actionAbortRef.current = new AbortController();
        setInput('');
        setSending(true);
        trackEvent('liuyao_followup', {
            payload: liuyaoEventPayload({
                hexagram_id: result.hexagram_id,
                conversation_id: conversationId,
                followup_type: 'manual',
                question_length: content.length,
            }),
        });
        try {
            const prior = readPendingQuestion(user?.id, conversationId);
            const retryQuick = prior?.retryable && prior.submittedPrompt === content && prior.quickLabel ? prior : null;
            await sendStream((onDelta, onMeta, requestKey) => retryQuick
                ? liuyaoApi.quickChat(result.hexagram_id, conversationId, retryQuick.quickLabel!, content, onDelta, onMeta, actionAbortRef.current?.signal, requestKey)
                : liuyaoApi.sendChat(result.hexagram_id, conversationId, content, onDelta, onMeta, actionAbortRef.current?.signal, requestKey), retryQuick?.display || content, content, retryQuick?.quickLabel);
            void refreshLiuyaoQuota();
        }
        finally {
            regenerationLockRef.current = false;
            actionAbortRef.current = null;
            setSending(false);
        }
    };
    const sendQuick = async (label: string, prompt: string) => {
        if (!conversationId || !result?.hexagram_id || regenerationLockRef.current || visibleChatError || blockedByRequest)
            return;
        regenerationLockRef.current = true;
        actionAbortRef.current = new AbortController();
        setSending(true);
        trackEvent('liuyao_followup', {
            payload: liuyaoEventPayload({
                hexagram_id: result.hexagram_id,
                conversation_id: conversationId,
                followup_type: 'quick',
                label,
            }),
        });
        try {
            await sendStream((onDelta, onMeta, requestKey) => liuyaoApi.quickChat(result.hexagram_id, conversationId, label, prompt, onDelta, onMeta, actionAbortRef.current?.signal, requestKey), label, prompt, label);
            void refreshLiuyaoQuota();
        }
        finally {
            regenerationLockRef.current = false;
            actionAbortRef.current = null;
            setSending(false);
        }
    };
    const handleQuestionClick = async (q: string) => {
        if (!conversationId || sending || !result?.hexagram_id || regenerationLockRef.current || visibleChatError || blockedByRequest)
            return;
        regenerationLockRef.current = true;
        actionAbortRef.current = new AbortController();
        setSending(true);
        trackEvent('liuyao_followup', {
            payload: liuyaoEventPayload({
                hexagram_id: result.hexagram_id,
                conversation_id: conversationId,
                followup_type: 'suggested_question',
                question_length: q.length,
            }),
        });
        try {
            await sendStream((onDelta, onMeta, requestKey) => liuyaoApi.sendChat(result.hexagram_id, conversationId, q, onDelta, onMeta, actionAbortRef.current?.signal, requestKey), q);
            void refreshLiuyaoQuota();
        }
        finally {
            regenerationLockRef.current = false;
            actionAbortRef.current = null;
            setSending(false);
        }
    };
    const onInputKeyDown = (ev: React.KeyboardEvent<HTMLTextAreaElement>) => {
        if (ev.key === 'Enter' && !ev.shiftKey) {
            ev.preventDefault();
            if (canSend)
                void send();
        }
    };
    const regenerate = async () => {
        if (!conversationId || !result?.hexagram_id || sending || regenerationLockRef.current || blockedByRequest)
            return;
        regenerationLockRef.current = true;
        actionAbortRef.current = new AbortController();
        setSending(true);
        setChatError(null);
        trackEvent('liuyao_followup', {
            payload: liuyaoEventPayload({
                hexagram_id: result.hexagram_id,
                conversation_id: conversationId,
                followup_type: 'regenerate',
            }),
        });
        try {
            const last = [...msgs].reverse().find(message => message.role === 'assistant');
            const data = await liuyaoApi.regenerateChat(result.hexagram_id, conversationId, last?.meta?.messageId, actionAbortRef.current.signal);
            const newReply = normalizeMarkdown(data.reply || '');
            if (!newReply.trim()) {
                setChatError('这次重新解卦没有成功生成内容，未扣除次数。');
                return;
            }
            setMsgs((prev) => {
                return [...prev, { role: 'assistant', content: newReply,
                        meta: { kind: 'regenerated', messageId: data.message_id } }];
            });
            void refreshLiuyaoQuota();
        }
        catch (e: unknown) {
            const msg = e instanceof Error ? e.message : copy("重新生成失败");
            setChatError(msg);
        }
        finally {
            regenerationLockRef.current = false;
            actionAbortRef.current = null;
            setSending(false);
        }
    };
    // Yao line render — flat token colors, no gradient, no glow, no clip-path arrowhead
    const renderYaoLine = (line: {
        is_yang?: boolean;
        is_dong?: boolean;
        liuqin?: string;
        liushou?: string;
        dizhi?: string;
        wuxing?: string;
    } | undefined, index: number, isChangeGua = false) => {
        if (!line)
            return null;
        const isYang = line.is_yang;
        const isDong = line.is_dong && !isChangeGua;
        const lineColor = isDong
            ? 'bg-[color:var(--color-primary)]'
            : isChangeGua
                ? 'bg-[color:var(--color-text-secondary)]'
                : 'bg-[color:var(--color-text-primary)]';
        return (<div key={index} className="flex items-center gap-3 py-2.5">
        <div className="flex items-center gap-2 w-16 md:w-20 justify-end">
          <span className="text-[11px] tracking-wider text-[color:var(--color-text-secondary)] font-medium">
            {line.liuqin || ''}
          </span>
          <span className="text-[11px] tracking-wider text-[color:var(--color-text-muted)]">
            {line.liushou || ''}
          </span>
        </div>

        <div className="flex-1 flex items-center">
          {isYang ? (<div className={`h-[3px] flex-1 ${lineColor}`}/>) : (<div className="flex-1 flex gap-2">
              <div className={`h-[3px] flex-1 ${lineColor}`}/>
              <div className={`h-[3px] flex-1 ${lineColor}`}/>
            </div>)}
        </div>

        <div className="flex items-center gap-2 w-14 md:w-16">
          <span className="text-[11px] tracking-wider text-[color:var(--color-text-muted)]">
            {line.dizhi || ''}
          </span>
          <span className="text-[11px] tracking-wider text-[color:var(--color-text-secondary)] font-medium">
            {line.wuxing || ''}
          </span>
        </div>
      </div>);
    };
    // toggle button style — uniform, with aria-pressed and focus-visible ring
    const toggleClass = (active: boolean, extra = '') => `min-h-[44px] px-4 py-2 text-sm tracking-[0.16em] border rounded-2xl transition-colors duration-200 outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--color-primary)]/24 ${active
        ? 'border-[color:var(--color-primary)] bg-[color:var(--color-primary)] text-[color:var(--color-text-inverse)]'
        : 'border-[color:var(--color-border)] bg-[color:var(--color-bg-elevated)] text-[color:var(--color-text-secondary)] hover:border-[color:var(--color-border-strong)] hover:text-[color:var(--color-text-primary)]'} ${extra}`;
    return (<div className="reading-workspace liuyao-workspace min-h-full bg-[color:var(--color-bg)]">
      <div className="relative max-w-5xl mx-auto px-4 py-8 md:px-8 md:py-10">
        {/* Quota chip */}
        {isLoggedIn && (<div className="flex justify-end mb-6">
          <QuotaChip type="liuyao_chat" refreshKey={quotaRefreshKey}/>
        </div>)}

        {/* Header — quiet, one ornament line, no orbs/noise */}
        <header className="liuyao-heading mb-8">
          <h1 className="font-serif text-[1.4rem] md:text-[2.25rem] leading-[1.25] tracking-[0.01em] text-[color:var(--color-text-primary)] font-medium">{copy("六爻问事")}</h1>
          <div className="mt-3 mx-auto h-px w-12 bg-[color:var(--color-primary)]/40"/>
          <p className="mt-4 text-[13px] text-[color:var(--color-text-secondary)] tracking-[0.2em]">{copy("一事一卦 \u00B7 看趋势 \u00B7 看风险 \u00B7 看下一步")}</p>
        </header>

        {/* Inline form error — accessible */}
        {formError && (<div role="alert" aria-live="polite" className="mb-6 px-4 py-3 rounded-2xl border border-[color:var(--color-primary)]/30 bg-[color:var(--color-primary)]/[0.06] text-[14px] text-[color:var(--color-primary)] flex items-start justify-between gap-3">
            <span>{formError}</span>
            <UiButton variant="plain" type="button" onClick={() => setFormError(null)} className="shrink-0 text-[color:var(--color-primary)]/70 hover:text-[color:var(--color-primary)] outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--color-primary)]/24 rounded-2xl px-1" aria-label={copy("关闭提示")}>
              ×
            </UiButton>
          </div>)}

        {castingResult ? (<CastingCeremony question={castingResult.question} numbers={castingResult.numbers}/>) : !result ? (!isLoggedIn ? (<div className="mx-auto max-w-4xl">
            <section className="grid grid-cols-1 gap-8 md:grid-cols-[minmax(0,1fr)_360px] md:items-start">
              <div className="pt-1 md:pt-8">
                <p className="text-[12px] tracking-[0.24em] uppercase text-[color:var(--color-text-muted)]">{copy("六爻轻问")}</p>
                <h2 className="mt-4 font-serif text-[1.75rem] md:text-[2.5rem] leading-[1.25] tracking-[0.01em] text-[color:var(--color-text-primary)] font-medium">{copy("先问一件具体的事。")}</h2>
                <p className="mt-5 max-w-[34rem] text-[16px] leading-[1.8] text-[color:var(--color-text-body)]">{copy("不需要先理解六十四卦。把眼下最需要判断的那件事写清楚，系统会先用当前时间起卦，再由你决定是否开始 AI 解读。")}</p>
                <div className="mt-7 grid grid-cols-1 gap-3 sm:grid-cols-3">
                  {[
                { title: copy("一事一问"), desc: copy("只处理一个明确问题") },
                { title: copy("先看趋势"), desc: copy("判断阻力、机会与变化") },
                { title: copy("再谈行动"), desc: copy("给出下一步提醒") },
            ].map((item) => (<div key={item.title} className="border border-[color:var(--color-border)] bg-[color:var(--color-bg-elevated)] px-4 py-4 rounded-[24px]">
                      <h3 className="font-serif text-[15px] font-medium tracking-wide text-[color:var(--color-text-primary)]">
                        {item.title}
                      </h3>
                      <p className="mt-1 text-[12px] leading-5 text-[color:var(--color-text-secondary)]">
                        {item.desc}
                      </p>
                    </div>))}
                </div>
              </div>

              <form onSubmit={handleSubmit} className="border border-[color:var(--color-border)] bg-[color:var(--color-bg-elevated)] rounded-[24px] p-5 md:p-6 shadow-[var(--shadow-md)]">
                <div>
                  <label htmlFor="liuyao-question" className="block text-[13px] tracking-[0.08em] text-[color:var(--color-text-body)] font-semibold mb-2">{copy("所问之事")}</label>
                  <UiTextarea id="liuyao-question" value={question} onChange={(e) => setQuestion(e.target.value)} placeholder={currentPlaceholder ? copy(currentPlaceholder) : undefined} className="w-full h-32 p-3 bg-[color:var(--color-bg)] border border-[color:var(--color-border)] rounded-2xl resize-none outline-none transition-[border-color,box-shadow] duration-200 focus:border-[color:var(--color-primary)] focus:shadow-[0_0_0_3px_var(--color-primary-glow)] text-[16px] leading-relaxed text-[color:var(--color-text-primary)] placeholder:text-[color:var(--color-text-hint)]"/>
                </div>

                <div className="mt-5">
                  <p className="block text-[13px] tracking-[0.08em] text-[color:var(--color-text-body)] font-semibold mb-3">{copy("常见问题")}</p>
                  <div className="flex flex-wrap gap-2">
                    {QUESTION_SCENARIOS.slice(0, 4).map((scenario) => (<UiButton variant="plain" key={scenario.id} type="button" aria-pressed={selectedScenario === scenario.id} onClick={() => handleScenarioClick(scenario.id)} className={toggleClass(selectedScenario === scenario.id, '!tracking-wider')}>
                        {copy(scenario.label)}
                      </UiButton>))}
                  </div>
                </div>

                <UiButton variant="primary" type="submit" disabled={loading || booting} className="btn btn-primary mt-6 w-full tracking-[0.18em]">
                  <Send className="h-4 w-4" aria-hidden="true"/>
                  {loading || booting ? copy("起卦中…") : copy("免费起卦一次")}
                </UiButton>

                <a href={`/login?redirect=${encodeURIComponent('/liuyao')}`} className="btn btn-secondary mt-3 w-full" onClick={() => {
                trackEvent('liuyao_guest_login_click', {
                    payload: liuyaoEventPayload({ target: '/login' }),
                });
            }}>
                  <LogIn className="h-4 w-4" aria-hidden="true"/>{copy("登录使用完整工具")}</a>

                <p className="mt-4 text-center text-[12px] leading-5 text-[color:var(--color-text-muted)]">{copy("免登录可先起卦，并获得一次 AI 解卦；保存结果、继续追问和数字起卦需登录。")}</p>
              </form>
            </section>
          </div>) : (
        /* === Form === */
        <div className="liuyao-entry max-w-3xl mx-auto">
            <div className="bg-[color:var(--color-bg-elevated)] border border-[color:var(--color-border)] rounded-[24px] p-6 md:p-9 shadow-[var(--shadow-md)]">
              <p className="text-[14px] text-[color:var(--color-text-secondary)] mb-7 leading-relaxed">{copy("静心想一件你最想确认的事，然后开始起卦。")}</p>

              <form onSubmit={handleSubmit} className="liuyao-form space-y-7">
                {/* Question */}
                <div>
                  <label htmlFor="liuyao-question" className="block text-[13px] tracking-[0.08em] text-[color:var(--color-text-body)] font-semibold mb-2">{copy("所问之事")}</label>
                  <p className="text-[12px] text-[color:var(--color-text-muted)] mb-3">{copy("请只问一件具体的事，问题越明确，解读越准确。")}</p>
                  <UiTextarea id="liuyao-question" value={question} onChange={(e) => setQuestion(e.target.value)} placeholder={currentPlaceholder ? copy(currentPlaceholder) : undefined} className="w-full h-24 p-3 bg-[color:var(--color-bg-elevated)] border border-[color:var(--color-border)] rounded-2xl resize-none outline-none transition-[border-color,box-shadow] duration-200 focus:border-[color:var(--color-primary)] focus:shadow-[0_0_0_3px_var(--color-primary-glow)] text-[15px] leading-relaxed text-[color:var(--color-text-primary)] placeholder:text-[color:var(--color-text-hint)]"/>
                </div>

                {/* Scenario chips */}
                <fieldset>
                  <legend className="block text-[13px] tracking-[0.08em] text-[color:var(--color-text-body)] font-semibold mb-3">{copy("常见问题")}</legend>
                  <p className="-mt-1 mb-3 text-[12px] leading-5 text-[color:var(--color-text-muted)]">{copy("点选后会自动填入所问之事，你也可以继续修改得更贴近自己的情况。")}</p>
                  <div className="flex flex-wrap gap-2">
                    {QUESTION_SCENARIOS.map((scenario) => (<UiButton variant="plain" key={scenario.id} type="button" aria-pressed={selectedScenario === scenario.id} onClick={() => handleScenarioClick(scenario.id)} className={toggleClass(selectedScenario === scenario.id, '!tracking-wider')}>
                        {copy(scenario.label)}
                      </UiButton>))}
                  </div>
                </fieldset>

                {/* Method */}
                <fieldset>
                  <legend className="block text-[13px] tracking-[0.08em] text-[color:var(--color-text-body)] font-semibold mb-3">{copy("起卦方式")}</legend>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    {[
                { id: 'number' as const, name: copy("数字起卦"), hint: copy("凭第一感觉输入三个数字"), recommended: true },
                { id: 'time' as const, name: copy("一键起卦"), hint: copy("根据当前时间自动起卦") },
                { id: 'coin' as const, name: copy("铜钱起卦"), hint: copy("模拟传统铜钱起卦") },
            ].map((m) => {
                const active = method === m.id;
                return (<UiButton variant="plain" key={m.id} type="button" aria-pressed={active} onClick={() => setMethod(m.id)} className={`relative p-4 text-left border rounded-2xl transition-colors duration-200 outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--color-primary)]/24 min-h-[88px] ${active
                        ? 'border-[color:var(--color-primary)] bg-[color:var(--color-primary)] text-[color:var(--color-text-inverse)]'
                        : 'border-[color:var(--color-border)] bg-[color:var(--color-bg-elevated)] text-[color:var(--color-text-secondary)] hover:border-[color:var(--color-border-strong)] hover:text-[color:var(--color-text-primary)]'}`}>
                          <div className="flex items-center justify-between mb-1.5">
                            <span className="text-[14px] font-medium tracking-wide">{m.name}</span>
                            {m.recommended && active && (<span className="text-[10px] tracking-[0.2em] uppercase px-1.5 py-0.5 bg-[color:var(--color-text-inverse)]/15 rounded-lg">{copy("推荐")}</span>)}
                          </div>
                          <p className={`text-[12px] leading-relaxed ${active ? 'text-[color:var(--color-text-inverse)]/75' : 'text-[color:var(--color-text-muted)]'}`}>
                            {m.hint}
                          </p>
                        </UiButton>);
            })}
                  </div>
                </fieldset>

                {/* Numbers */}
                {method === 'number' && (<div className="bg-[color:var(--color-bg-alt)] p-5 rounded-2xl border border-[color:var(--color-border)]">
                    <div className="mb-4">
                      <p className="text-[13px] tracking-[0.08em] text-[color:var(--color-text-body)] font-semibold">{copy("凭第一感觉，写下三个正整数")}</p>
                      <p className="mt-2 text-[12px] leading-5 text-[color:var(--color-text-muted)]">{copy("不需要计算吉凶，也没有标准答案。短暂闭眼，想到什么就填什么。")}</p>
                    </div>
                    <div className="grid grid-cols-3 gap-3">
                      {numbers.map((num, index) => (<label key={index} className="text-center">
                          <span className="mb-2 block font-serif text-[15px] text-[color:var(--color-primary)]">
                            {NUMBER_MEANINGS[index].name}
                          </span>
                          <UiInput type="number" value={num} onChange={(e) => {
                        const newNumbers = [...numbers];
                        newNumbers[index] = e.target.value;
                        setNumbers(newNumbers);
                        if (e.target.value && index < 2) {
                            const nextInput = e.currentTarget.closest('.grid')?.querySelectorAll('input')[index + 1];
                            nextInput?.focus();
                        }
                    }} onKeyDown={(e) => {
                        if (e.key === 'Backspace' && !numbers[index] && index > 0) {
                            const prev = e.currentTarget.closest('.grid')?.querySelectorAll('input')[index - 1];
                            prev?.focus();
                        }
                    }} aria-label={`${NUMBER_MEANINGS[index].name}：${copy(NUMBER_MEANINGS[index].hint)}`} placeholder={copy("正整数")} className="w-full p-2.5 min-h-[48px] bg-[color:var(--color-bg-elevated)] border border-[color:var(--color-primary)]/35 rounded-2xl outline-none transition-[border-color,box-shadow] duration-200 focus:border-[color:var(--color-primary)] focus:shadow-[0_0_0_4px_var(--color-primary-glow)] text-center text-[18px] font-medium text-[color:var(--color-text-primary)] placeholder:text-[color:var(--color-text-hint)] placeholder:text-[12px]" min="1"/>
                          <span className="mt-2 block text-[10px] leading-4 text-[color:var(--color-text-muted)]">
                            {copy(NUMBER_MEANINGS[index].hint)}
                          </span>
                        </label>))}
                    </div>
                  </div>)}

                {/* Submit */}
                <div className="flex justify-center pt-2">
                  <UiButton variant="primary" type="submit" disabled={loading || booting} className="btn btn-primary tracking-[0.24em]">
                    {loading || booting
                ? copy("起卦中…") : isLoggedIn
                ? copy("立即解卦") : copy("免费起卦一次")}
                  </UiButton>
                </div>
                <p className="-mt-3 text-center text-[12px] leading-5 text-[color:var(--color-text-muted)]">
                  {isLoggedIn
                ? copy("内容仅供娱乐参考，请理性看待。") : copy("免登录可先起卦，并获得一次 AI 解卦，继续追问需要登录。")}
                </p>
              </form>
            </div>
          </div>)) : (
        /* === Hexagram Result === */
        <div className="relative">
            <div className="overflow-hidden rounded-[24px] border border-[color:var(--color-border)] bg-[color:var(--color-bg-elevated)] shadow-[var(--shadow-md)]">
              {/* Question + meta */}
              <div className="relative border-b border-[color:var(--color-border)] px-5 pb-7 pt-8 md:px-10 md:pb-9 md:pt-10">
                <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-[color:var(--color-primary)]/45"/>
                <div className="mb-8 text-center md:mb-10">
                  <p className="mb-3 inline-flex items-center gap-2 text-[10px] font-medium tracking-[0.3em] text-[color:var(--color-primary)]">
                    <span className="h-px w-5 bg-[color:var(--color-primary)]/45"/>{copy("所问之事")}<span className="h-px w-5 bg-[color:var(--color-primary)]/45"/>
                  </p>
                  <h2 className="mx-auto max-w-3xl font-serif text-[1.4rem] font-medium leading-[1.45] text-[color:var(--color-text-primary)] md:text-[2rem]">
                    {result.question}
                  </h2>
                  <p className="mt-4 text-[12px] tracking-[0.08em] text-[color:var(--color-text-muted)]">
                    {new Date(result.timestamp).toLocaleString('zh-CN', {
                year: 'numeric', month: 'long', day: 'numeric',
                hour: '2-digit', minute: '2-digit',
            })}
                  </p>
                </div>

                {/* Uniform detail rows — no rainbow, no glyphs */}
                <div className="grid grid-cols-1 gap-3 md:grid-cols-2 md:gap-4">
                  <div className="rounded-[24px] border border-[color:var(--color-border)] bg-[color:var(--color-bg)] px-4 md:px-5">
                    <DetailRow label={copy("排法")} value={result.method === 'time' ? copy("时间") : result.method === 'number' ? copy("数字") : copy("铜钱")} sub={result.method === 'number' && result.numbers?.numbers
                ? `数字：${result.numbers.numbers.join('、')}`
                : undefined}/>
                    {result.ganzhi && (<DetailRow label={copy("干支")} value={`${result.ganzhi.year} ${result.ganzhi.month} ${result.ganzhi.day} ${result.ganzhi.hour}`}/>)}
                    {result.solar_time && (<DetailRow label={copy("真太阳时")} value={new Date(result.timestamp).toLocaleString('zh-CN', {
                    year: 'numeric', month: '2-digit', day: '2-digit',
                    hour: '2-digit', minute: '2-digit', second: '2-digit',
                })}/>)}
                  </div>
                  <div className="rounded-[24px] border border-[color:var(--color-border)] bg-[color:var(--color-bg)] px-4 md:px-5">
                    {result.lunar_date && <DetailRow label={copy("农历")} value={result.lunar_date}/>}
                    {(result.jiqi?.current || result.jieqi?.current) && (<DetailRow label={copy("节气")} value={result.jiqi?.current || result.jieqi?.current || ''} sub={(result.jiqi?.next_time || result.jieqi?.next_time)
                    ? `下一节气：${result.jiqi?.next_time || result.jieqi?.next_time}`
                    : undefined}/>)}
                    {result.shensha && <DetailRow label={copy("神煞")} value={result.shensha}/>}
                    {result.gua_gong && <DetailRow label={copy("卦宫")} value={result.gua_gong}/>}
                    {result.gua_shen && <DetailRow label={copy("卦身")} value={result.gua_shen}/>}
                    {result.dong_yao && (<DetailRow label={copy("动爻")} value={`第 ${result.dong_yao} 爻`}/>)}
                  </div>
                </div>
              </div>

              {/* Hexagrams */}
              <div className="px-4 py-9 md:px-10 md:py-12">
                <div className="mb-9 text-center">
                  <p className="text-[10px] font-medium tracking-[0.3em] text-[color:var(--color-text-muted)]">{copy("卦象结构")}</p>
                  <p className="mt-2 text-[12px] text-[color:var(--color-text-secondary)]">{copy("本卦为事情当下，变卦为动爻变化后的趋势")}</p>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-10 md:gap-12 relative">
                  {/* Main gua */}
                  <div>
                    <div className="mb-7 text-center">
                      <p className="mb-3 text-[10px] font-medium tracking-[0.28em] text-[color:var(--color-primary)]">{copy("本卦 \u00B7 当下")}</p>
                      <h3 className="font-serif text-[1.875rem] md:text-[2.25rem] leading-[1.2] tracking-wider text-[color:var(--color-text-primary)] font-medium">
                        {result.main_gua}
                      </h3>
                      <div className="mt-2 mx-auto h-px w-12 bg-[color:var(--color-border-strong)]"/>
                      <div className="mt-3 flex flex-col items-center gap-1">
                        {result.main_gua && (() => {
                const hexInfo = getHexagramByName(result.main_gua);
                return hexInfo ? (<p className="text-[12px] text-[color:var(--color-text-secondary)]">
                              第 {hexInfo.number} 卦
                            </p>) : null;
            })()}
                      </div>
                    </div>

                    {result.lines?.lines && Array.isArray(result.lines.lines) && (<>
                        <div className="rounded-[24px] border border-[color:var(--color-border)] bg-[color:var(--color-bg)] p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.35)] md:p-7">
                          <div>
                            {[...result.lines.lines].reverse().map((line, index) => renderYaoLine(line, result.lines!.lines.length - 1 - index, false))}
                          </div>
                        </div>

                        {/* Shi / Ying — quiet chips, no color saturation */}
                        <div className="mt-4 flex flex-wrap justify-center gap-x-5 gap-y-2 text-[12px]">
                          <span className="flex items-center gap-2 text-[color:var(--color-text-secondary)]">
                            <span className="w-1 h-1 rounded-full bg-[color:var(--color-primary)]"/>
                            世爻：第 {result.shi_yao} 爻
                          </span>
                          <span className="flex items-center gap-2 text-[color:var(--color-text-secondary)]">
                            <span className="w-1 h-1 rounded-full bg-[color:var(--color-text-muted)]"/>
                            应爻：第 {result.ying_yao} 爻
                          </span>
                        </div>
                      </>)}
                  </div>

                  {/* Change gua or placeholder */}
                  {result.change_gua &&
                result.lines?.lines && Array.isArray(result.lines.lines) &&
                result.change_lines?.lines && Array.isArray(result.change_lines.lines) ? (<div className="relative">
                      {/* Desktop center connector — single 1px line + 变 label */}
                      <div className="hidden md:flex absolute left-0 top-1/2 -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-1.5 z-10">
                        <div className="h-12 w-px bg-[color:var(--color-border-strong)]"/>
                        <span className="font-serif text-[12px] text-[color:var(--color-primary)] px-1.5 bg-[color:var(--color-bg-elevated)]">{copy("变")}</span>
                        <div className="h-12 w-px bg-[color:var(--color-border-strong)]"/>
                      </div>

                      <div className="mb-7 text-center">
                        <p className="mb-3 text-[10px] font-medium tracking-[0.28em] text-[color:var(--color-primary)]">{copy("变卦 \u00B7 趋势")}</p>
                        <h3 className="font-serif text-[1.875rem] md:text-[2.25rem] leading-[1.2] tracking-wider text-[color:var(--color-text-primary)] font-medium">
                          {result.change_gua}
                        </h3>
                        <div className="mt-2 mx-auto h-px w-12 bg-[color:var(--color-border-strong)]"/>
                        <div className="mt-3 flex flex-col items-center gap-1">
                          {(() => {
                    const hexInfo = getHexagramByName(result.change_gua);
                    return hexInfo ? (<p className="text-[12px] text-[color:var(--color-text-secondary)]">
                                第 {hexInfo.number} 卦
                              </p>) : null;
                })()}
                        </div>
                      </div>

                      <div className="rounded-[24px] border border-[color:var(--color-primary)]/20 bg-[color:var(--color-bg-alt)] p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.35)] md:p-7">
                        <div>
                          {[...result.change_lines.lines].reverse().map((changeLine, index) => {
                    const originalIndex = result.change_lines!.lines.length - 1 - index;
                    return renderYaoLine(changeLine, originalIndex, true);
                })}
                        </div>
                      </div>

                      <p className="mt-4 text-center text-[12px] text-[color:var(--color-text-muted)]">{copy("动爻变化后的卦象")}</p>
                    </div>) : (<div className="flex items-center justify-center py-16">
                      <p className="text-[13px] text-[color:var(--color-text-muted)]">{copy("此卦无动爻，无变卦")}</p>
                    </div>)}
                </div>
              </div>

              {/* Footer actions */}
              <div className="px-6 md:px-9 py-6 border-t border-[color:var(--color-border)] flex flex-wrap justify-center gap-3">
                <UiButton variant="primary" type="button" onClick={() => setShareDialogOpen(true)} className="btn btn-primary">
                  <ImageDown className="h-4 w-4" aria-hidden="true"/>{copy("保存分享图")}</UiButton>
                <UiButton variant="secondary" type="button" onClick={() => {
                setResult(null);
                setConversationId(null);
                setMsgs([]);
                setChatError(null);
                setRecoveryNotice(null);
                setPendingQuestion(null);
                setOpeningRecovery(null);
                setInput('');
                const newUrl = new URL(window.location.href);
                newUrl.searchParams.delete('conv_id');
                newUrl.searchParams.delete('hexagram_id');
                newUrl.searchParams.delete('question');
                window.history.replaceState(null, '', newUrl);
            }} disabled={booting || sending || reloadingChat || openingRecovery === 'checking' || openingRecovery === 'pending'} className="btn btn-secondary">{copy("重新起卦")}</UiButton>
              </div>
            </div>

            {/* AI interpretation */}
            <div id="interpretation-result" className="mt-8 bg-[color:var(--color-bg-elevated)] border border-[color:var(--color-border)] rounded-[24px] shadow-[var(--shadow-md)] overflow-hidden">
              <div className="px-6 md:px-9 py-9">
                <div className="mb-6 text-center">
                  <h3 className="font-serif text-[1.125rem] md:text-[1.375rem] tracking-wide text-[color:var(--color-text-primary)] font-medium">{copy("AI 解卦")}</h3>
                  <div className="mt-2 mx-auto h-px w-10 bg-[color:var(--color-primary)]/40"/>
                </div>

                {visibleChatError && <div role="alert" className="mb-5 rounded-[24px] border border-[color:var(--color-primary)]/30 bg-[color:var(--color-primary)]/[0.04] px-6 py-6 text-center">
                  <p className="text-[15px] font-medium text-[color:var(--color-text-primary)]">{copy("这次回复未能确认完成")}</p>
                  <p className="mx-auto mt-2 max-w-md text-[13px] leading-6 text-[color:var(--color-text-secondary)]">{visibleChatError}</p>
                  <p className="mt-2 text-xs text-[color:var(--color-text-muted)]">{copy("成功保存的回复才计次。网络中断时，先检查保存结果再继续。")}</p>
                  {conversationId && <UiButton variant="secondary" type="button" onClick={() => void reloadSavedConversation()} disabled={booting || sending || reloadingChat} className="btn btn-secondary mt-4">{reloadingChat ? copy("正在重新加载…") : copy("重新加载对话")}</UiButton>}
                  {!conversationId && isLoggedIn && openingRecovery && <UiButton variant="secondary" type="button" onClick={() => void loadOpening(result)} disabled={booting || openingRecovery === 'checking'} className="btn btn-secondary mt-4">
                    {openingRecovery === 'checking' ? copy("正在检查保存结果…") : copy("重新加载首次解读")}</UiButton>}
                </div>}
                {recoveryNotice && <p role="status" className="mb-4 text-sm text-[color:var(--color-text-secondary)]">{recoveryNotice}</p>}
                {booting && <UiButton variant="plain" type="button" className="reading-pill mb-4" onClick={() => actionAbortRef.current?.abort()}>{copy("停止生成")}</UiButton>}
                {!conversationId && msgs.length === 0 ? (<div className="text-center py-10">
                    <p className="text-[14px] text-[color:var(--color-text-secondary)] mb-1">{copy("卦象已成，点击下方按钮开始解读。")}</p>
                    <p className="text-[12px] text-[color:var(--color-text-muted)] mb-7">{copy("AI 将结合卦象、动爻与问题深度分析，并支持追问。")}</p>
                    <UiButton variant="primary" type="button" onClick={() => void handleStartChat()} disabled={booting || (isLoggedIn && !!openingRecovery && openingRecovery !== 'retryable')} className="btn btn-primary">
                      {booting ? copy("启动中…") : openingRecovery === 'checking' ? copy("检查保存结果…") : openingRecovery === 'pending'
                    ? copy("解读正在生成…") : openingRecovery === 'unknown' ? copy("先检查保存结果") : openingRecovery === 'retryable' ? copy("重试 AI 解卦") : copy("开始 AI 解卦")}
                    </UiButton>
                  </div>) : (<div className="space-y-4">
                    {(() => {
                    const last = msgs[msgs.length - 1];
                    const initialLoading = booting &&
                        (msgs.length === 0 ||
                            (last?.role === 'assistant' && last?.streaming && !last?.content));
                    if (initialLoading) {
                        return (<div className="rounded-[24px] border border-[color:var(--color-border)] bg-[color:var(--color-bg)] px-6 py-12 text-center">
                            <div className="w-8 h-8 mx-auto mb-4 rounded-full border-2 border-[color:var(--color-border-strong)] border-t-[color:var(--color-primary)] animate-spin" style={{ animationDuration: '900ms' }} aria-label={copy("AI 正在解读卦象")} role="status"/>
                            <p className="text-[14px] text-[color:var(--color-text-secondary)] mb-1">{copy("AI 正在解读卦象…")}</p>
                            <p className="text-[12px] text-[color:var(--color-text-muted)]">{copy("完成后会保存到解读记录。")}</p>
                            <p className="mt-1 text-[12px] text-[color:var(--color-text-muted)]">{copy("正在分析卦象结构、动爻变化与问题关联。")}</p>
                          </div>);
                    }
                    return (<MessageList conversationId={conversationId} scrollRef={chatScrollRef} messages={msgs} Markdown={MarkdownView} onQuestionClick={handleQuestionClick} onRegenerate={regenerate} loading={sending || booting || reloadingChat || !!visibleChatError || blockedByRequest} containerClassName="rounded-[24px] border border-[color:var(--color-border)] bg-[color:var(--color-bg)] max-h-[640px]"/>);
                })()}
                    {isLoggedIn && <ReadingLink conversationId={conversationId}/>}
                    {isLoggedIn && (<QuickActions disabled={sending || booting || !conversationId || !!visibleChatError || blockedByRequest} buttons={liuyaoQuickButtons} onClick={sendQuick}/>)}
                    {isLoggedIn ? (<InputArea value={input} onChange={value => {
                        setInput(value);
                        if (pendingQuestion && conversationId) {
                            const edited = { ...pendingQuestion, submittedPrompt: pendingQuestion.submittedPrompt ?? pendingQuestion.prompt, prompt: value };
                            setPendingQuestion(edited);
                            savePendingQuestion(user?.id, conversationId, edited);
                        }
                    }} onKeyDown={onInputKeyDown} canSend={canSend} sending={sending} disabled={booting || !conversationId || reloadingChat || turnDiscovery.checking} onSend={send} onRegenerate={regenerate} showRegenerate={false} onStop={() => actionAbortRef.current?.abort()} placeholder={copy("基于此卦继续追问，例如：现在主动联系合适吗？")}/>) : (<div className="rounded-[24px] border border-[color:var(--color-border)] bg-[color:var(--color-bg)] px-5 py-5 text-center">
                        <p className="text-[14px] font-medium text-[color:var(--color-text-primary)]">{copy("想继续追问这件事？")}</p>
                        <p className="mx-auto mt-2 max-w-md text-[13px] leading-6 text-[color:var(--color-text-secondary)]">{copy("登录后可以保存这次结果，并继续围绕此卦追问细节。")}</p>
                        <a href={`/login?redirect=${encodeURIComponent('/liuyao')}`} className="btn btn-primary mt-5" onClick={() => {
                        trackEvent('liuyao_guest_continue_login_click', {
                            payload: liuyaoEventPayload({
                                hexagram_id: result?.hexagram_id,
                            }),
                        });
                    }}>{copy("登录后继续追问")}</a>
                      </div>)}
                  </div>)}
              </div>
            </div>
          </div>)}

        {/* Value cards — quiet, no emoji, no glassmorphism */}
        {!result && !castingResult && isLoggedIn && (<div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-12 max-w-3xl mx-auto">
            {[
                { title: copy("一事一问"), desc: copy("六爻适合判断具体事情，不建议一次问多个问题。") },
                { title: copy("看清趋势"), desc: copy("不只判断吉凶，还会分析阻力、机会与变化方向。") },
                { title: copy("给出建议"), desc: copy("根据卦象生成下一步行动建议，帮助你做决策。") },
            ].map((item) => (<div key={item.title} className="bg-[color:var(--color-bg-elevated)] border border-[color:var(--color-border)] rounded-[24px] p-5">
                <h3 className="font-serif text-[15px] text-[color:var(--color-text-primary)] mb-2 tracking-wide font-medium">
                  {item.title}
                </h3>
                <p className="text-[13px] text-[color:var(--color-text-secondary)] leading-relaxed">
                  {item.desc}
                </p>
              </div>))}
          </div>)}
      </div>

      <QuotaExhaustedDialog open={quotaDialogOpen} onClose={() => setQuotaDialogOpen(false)} title={copy("六爻次数已用完")} message={quotaDialogMessage} pricingHref="/pricing?source=liuyao_paywall" onPricingClick={() => {
            trackEvent('liuyao_paywall_click', {
                payload: liuyaoEventPayload({
                    target: '/pricing',
                }),
            });
        }}/>

      {shareSource && (<ShareImageDialog open={shareDialogOpen} source={shareSource} onClose={() => setShareDialogOpen(false)}/>)}
    </div>);
}
