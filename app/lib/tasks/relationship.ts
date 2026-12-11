import { t as localizedText, formatMessage as localizedFormat } from '@/app/lib/i18n';
export type RelationshipTaskMode = 'bazi' | 'liuyao';

export type RelationshipTaskDraft = {
  mode: RelationshipTaskMode;
  topic: string;
  currentSituation: string;
  timeframe: string;
  options: string;
};

export type RelationshipTaskContext = {
  taskType: 'relationship';
  mode: RelationshipTaskMode;
  title: string;
  summary: string;
  nextAction: string;
  followUpHint: string;
  href: string;
  updatedAt: string;
  lastProgress?: string;
  lastProgressAt?: string;
  reviewDueAt?: string;
  progressNotes?: RelationshipTaskProgress[];
};

export type RelationshipTaskProgress = {
  content: string;
  createdAt: string;
};

const RELATIONSHIP_TASK_KEY = 'task:relationship:latest';
const RELATIONSHIP_PENDING_BAZI_PROMPT_KEY = 'task:relationship:pending_bazi_prompt';

function clean(value: string) {
  return value.trim().replace(/\s+/g, ' ');
}

function withFallback(value: string, fallback: string) {
  const cleaned = clean(value);
  return cleaned.length > 0 ? cleaned : fallback;
}

export function buildRelationshipBaziPrompt(draft: RelationshipTaskDraft) {
  const topic = withFallback(draft.topic, localizedText('ui_ec9d8ec784a9d4'));
  const currentSituation = withFallback(draft.currentSituation, localizedText('ui_d971f82da623dd'));
  const timeframe = withFallback(draft.timeframe, localizedText('ui_ebdebf14d93015'));
  const options = withFallback(draft.options, localizedText('ui_0b2f11e5b8f001'));

  return [
    localizedText('ui_0fa5c5720177f4'),
    '',
    localizedFormat('ui_487eb6e1b3cf39', { value0: topic }),
    localizedFormat('ui_7a03dde62481d8', { value0: currentSituation }),
    localizedFormat('ui_8515b010041789', { value0: options }),
    localizedFormat('ui_495d8390843bf1', { value0: timeframe }),
    '',
    localizedText('ui_7ac5cd41ef4a55'),
    localizedText('ui_6ae8aa7a5e48eb'),
    localizedText('ui_792d35b56d325f'),
    localizedText('ui_2ec9f5694b4dc5'),
    localizedText('ui_9d85f9663ea6e4'),
    localizedText('ui_a2043c8335805b'),
  ].join('\n');
}

export function buildRelationshipLiuyaoQuestion(draft: RelationshipTaskDraft) {
  const topic = withFallback(draft.topic, localizedText('ui_8abb852fbd3d2b'));
  const currentSituation = withFallback(draft.currentSituation, localizedText('ui_d971f82da623dd'));
  const timeframe = withFallback(draft.timeframe, localizedText('ui_73b90324bcab9f'));
  const options = withFallback(draft.options, localizedText('ui_3f1d557d1ee3a2'));

  return [
    `${topic}。`,
    localizedFormat('ui_f2d66a5f6ae00c', { value0: options }),
    localizedFormat('ui_d4d168de87cf50', { value0: currentSituation }),
    localizedFormat('ui_0b00d936d6cedd', { value0: timeframe }),
    localizedText('ui_2e2af5fd8915ad'),
  ].join('');
}

export function buildRelationshipTaskHref(draft: RelationshipTaskDraft) {
  if (draft.mode === 'bazi') {
    return '/panel?task=relationship&mode=bazi&auto=1';
  }

  const question = buildRelationshipLiuyaoQuestion(draft);
  return `/liuyao?task=relationship&mode=liuyao&scenario=relationship&question=${encodeURIComponent(question)}`;
}

export function createRelationshipTaskContext(draft: RelationshipTaskDraft): RelationshipTaskContext {
  const topic = withFallback(draft.topic, localizedText('ui_ca1a90e6ada251'));
  const modeLabel = draft.mode === 'bazi' ? localizedText('ui_62bd1b10fe64f9') : localizedText('ui_37b4cc39e3eb5b');

  return {
    taskType: 'relationship',
    mode: draft.mode,
    title: `${modeLabel}：${topic}`,
    summary: draft.mode === 'bazi'
      ? localizedText('ui_89f05f9eb165cd')
      : localizedText('ui_633b3302839ba4'),
    nextAction: draft.mode === 'bazi'
      ? localizedText('ui_f13830fae7d415')
      : localizedText('ui_95ec37e78c5c35'),
    followUpHint: draft.mode === 'bazi'
      ? localizedText('ui_ec099a3d9f6652')
      : localizedText('ui_9070597fa5bf5d'),
    href: buildRelationshipTaskHref(draft),
    updatedAt: new Date().toISOString(),
  };
}

export function saveRelationshipTaskContext(context: RelationshipTaskContext) {
  try {
    localStorage.setItem(RELATIONSHIP_TASK_KEY, JSON.stringify(context));
  } catch {}
}

export function recordRelationshipTaskProgress(
  context: RelationshipTaskContext,
  content: string,
): RelationshipTaskContext {
  const cleaned = clean(content);
  if (!cleaned) return context;

  const now = new Date().toISOString();
  const progress: RelationshipTaskProgress = {
    content: cleaned,
    createdAt: now,
  };
  const next: RelationshipTaskContext = {
    ...context,
    lastProgress: cleaned,
    lastProgressAt: now,
    progressNotes: [progress, ...(context.progressNotes ?? [])].slice(0, 5),
    updatedAt: now,
  };
  saveRelationshipTaskContext(next);
  return next;
}

export function scheduleRelationshipTaskReview(
  context: RelationshipTaskContext,
  days = 3,
): RelationshipTaskContext {
  const due = new Date();
  due.setDate(due.getDate() + days);
  const next: RelationshipTaskContext = {
    ...context,
    reviewDueAt: due.toISOString(),
    updatedAt: new Date().toISOString(),
  };
  saveRelationshipTaskContext(next);
  return next;
}

export function savePendingRelationshipBaziPrompt(prompt: string) {
  try {
    sessionStorage.setItem(RELATIONSHIP_PENDING_BAZI_PROMPT_KEY, prompt);
  } catch {}
}

export function takePendingRelationshipBaziPrompt(): string | null {
  try {
    const prompt = sessionStorage.getItem(RELATIONSHIP_PENDING_BAZI_PROMPT_KEY);
    sessionStorage.removeItem(RELATIONSHIP_PENDING_BAZI_PROMPT_KEY);
    return prompt && prompt.trim().length > 0 ? prompt : null;
  } catch {
    return null;
  }
}

export function loadRelationshipTaskContext(): RelationshipTaskContext | null {
  try {
    const raw = localStorage.getItem(RELATIONSHIP_TASK_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<RelationshipTaskContext>;
    if (
      parsed.taskType !== 'relationship' ||
      (parsed.mode !== 'bazi' && parsed.mode !== 'liuyao') ||
      typeof parsed.title !== 'string' ||
      typeof parsed.href !== 'string'
    ) {
      return null;
    }
    return parsed as RelationshipTaskContext;
  } catch {
    return null;
  }
}
