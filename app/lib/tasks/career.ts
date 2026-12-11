import { t as localizedText, formatMessage as localizedFormat } from '@/app/lib/i18n';
export type CareerTaskMode = 'bazi' | 'liuyao';

export type CareerTaskDraft = {
  mode: CareerTaskMode;
  topic: string;
  currentSituation: string;
  timeframe: string;
  options: string;
};

export type CareerTaskContext = {
  taskType: 'career';
  mode: CareerTaskMode;
  title: string;
  summary: string;
  nextAction: string;
  followUpHint: string;
  href: string;
  updatedAt: string;
  lastProgress?: string;
  lastProgressAt?: string;
  reviewDueAt?: string;
  progressNotes?: CareerTaskProgress[];
  /** Explicit user inputs only; never derived from an assistant summary. */
  facts?: Pick<CareerTaskDraft, 'topic' | 'currentSituation' | 'options' | 'timeframe'>;
};

export type CareerTaskProgress = {
  content: string;
  createdAt: string;
};

const CAREER_TASK_KEY = 'task:career:latest';
const CAREER_PENDING_BAZI_PROMPT_KEY = 'task:career:pending_bazi_prompt';

function clean(value: string) {
  return value.trim().replace(/\s+/g, ' ');
}

function withFallback(value: string, fallback: string) {
  const cleaned = clean(value);
  return cleaned.length > 0 ? cleaned : fallback;
}

export function buildCareerBaziPrompt(draft: CareerTaskDraft) {
  const topic = withFallback(draft.topic, localizedText('ui_052452a8c48aaa'));
  const currentSituation = withFallback(draft.currentSituation, localizedText('ui_d971f82da623dd'));
  const timeframe = withFallback(draft.timeframe, localizedText('ui_d55af816f94c56'));
  const options = withFallback(draft.options, localizedText('ui_3e59bc58c71526'));

  return [
    localizedText('ui_13681fd3e15383'),
    '',
    localizedFormat('ui_487eb6e1b3cf39', { value0: topic }),
    localizedFormat('ui_7a03dde62481d8', { value0: currentSituation }),
    localizedFormat('ui_d3d2cf263ad7b1', { value0: options }),
    localizedFormat('ui_495d8390843bf1', { value0: timeframe }),
    '',
    localizedText('ui_b514b9e2f8df5f'),
    localizedText('ui_db866b7f1241d7'),
    localizedText('ui_80d606c48a5656'),
    localizedText('ui_0d43954de5670e'),
    localizedText('ui_58bbfb2cdeeac2'),
  ].join('\n');
}

export function buildCareerLiuyaoQuestion(draft: CareerTaskDraft) {
  const topic = withFallback(draft.topic, localizedText('ui_ce6575245eb909'));
  const currentSituation = withFallback(draft.currentSituation, localizedText('ui_d971f82da623dd'));
  const timeframe = withFallback(draft.timeframe, localizedText('ui_73b90324bcab9f'));
  const options = withFallback(draft.options, localizedText('ui_0d1d867da357d5'));

  return [
    `${topic}。`,
    localizedFormat('ui_9797f87a7304d9', { value0: options }),
    localizedFormat('ui_d4d168de87cf50', { value0: currentSituation }),
    localizedFormat('ui_0b00d936d6cedd', { value0: timeframe }),
    localizedText('ui_71b78561d84349'),
  ].join('');
}

export function buildCareerTaskHref(draft: CareerTaskDraft) {
  if (draft.mode === 'bazi') {
    return '/panel?task=career&mode=bazi&auto=1';
  }

  const question = buildCareerLiuyaoQuestion(draft);
  return `/liuyao?task=career&mode=liuyao&scenario=career&question=${encodeURIComponent(question)}`;
}

export function createCareerTaskContext(draft: CareerTaskDraft): CareerTaskContext {
  const topic = withFallback(draft.topic, localizedText('ui_8b0c4ba2b84beb'));
  const modeLabel = draft.mode === 'bazi' ? localizedText('ui_e8f8adb7fd848f') : localizedText('ui_556ab2e42e590d');

  return {
    taskType: 'career',
    mode: draft.mode,
    title: `${modeLabel}：${topic}`,
    summary: draft.mode === 'bazi'
      ? localizedText('ui_16964eac213563')
      : localizedText('ui_8a958c9fc759ec'),
    nextAction: draft.mode === 'bazi'
      ? localizedText('ui_ac7c9e3c535c47')
      : localizedText('ui_00e54128498304'),
    followUpHint: draft.mode === 'bazi'
      ? localizedText('ui_b4b6e76de46113')
      : localizedText('ui_0f65df5447daac'),
    href: buildCareerTaskHref(draft),
    updatedAt: new Date().toISOString(),
    facts: { topic: clean(draft.topic), currentSituation: clean(draft.currentSituation), options: clean(draft.options), timeframe: clean(draft.timeframe) },
  };
}

export function saveCareerTaskContext(context: CareerTaskContext) {
  try {
    localStorage.setItem(CAREER_TASK_KEY, JSON.stringify(context));
  } catch {}
}

export function recordCareerTaskProgress(context: CareerTaskContext, content: string): CareerTaskContext {
  const cleaned = clean(content);
  if (!cleaned) return context;

  const now = new Date().toISOString();
  const progress: CareerTaskProgress = {
    content: cleaned,
    createdAt: now,
  };
  const next: CareerTaskContext = {
    ...context,
    lastProgress: cleaned,
    lastProgressAt: now,
    progressNotes: [progress, ...(context.progressNotes ?? [])].slice(0, 5),
    updatedAt: now,
  };
  saveCareerTaskContext(next);
  return next;
}

export function scheduleCareerTaskReview(context: CareerTaskContext, days = 3): CareerTaskContext {
  const due = new Date();
  due.setDate(due.getDate() + days);
  const next: CareerTaskContext = {
    ...context,
    reviewDueAt: due.toISOString(),
    updatedAt: new Date().toISOString(),
  };
  saveCareerTaskContext(next);
  return next;
}

export function savePendingCareerBaziPrompt(prompt: string) {
  try {
    sessionStorage.setItem(CAREER_PENDING_BAZI_PROMPT_KEY, prompt);
  } catch {}
}

export function clearPendingCareerBaziPrompt() {
  try { sessionStorage.removeItem(CAREER_PENDING_BAZI_PROMPT_KEY); } catch {}
}

export function takePendingCareerBaziPrompt(): string | null {
  try {
    const prompt = sessionStorage.getItem(CAREER_PENDING_BAZI_PROMPT_KEY);
    return prompt && prompt.trim().length > 0 ? prompt : null;
  } catch {
    return null;
  }
}

export function loadCareerTaskContext(): CareerTaskContext | null {
  try {
    const raw = localStorage.getItem(CAREER_TASK_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<CareerTaskContext>;
    if (
      parsed.taskType !== 'career' ||
      (parsed.mode !== 'bazi' && parsed.mode !== 'liuyao') ||
      typeof parsed.title !== 'string' ||
      typeof parsed.href !== 'string'
    ) {
      return null;
    }
    return parsed as CareerTaskContext;
  } catch {
    return null;
  }
}
