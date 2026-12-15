// One-use handoff across client navigation. Never put report text in URLs or persistent storage.
export type ReadingDraft = { title: string; content: string; text: string };
let pending: { key: string; draft: ReadingDraft; expires: number } | undefined;

export function stageReadingDraft(draft: ReadingDraft) {
  const key = crypto.randomUUID();
  pending = { key, draft, expires: Date.now() + 60000 };
  return '/panel?reading=' + key;
}

export function takeReadingDraft(key: string | null) {
  if (!pending || pending.key !== key) return null;
  const { draft, expires } = pending;
  pending = undefined;
  return Date.now() < expires ? draft : null;
}
