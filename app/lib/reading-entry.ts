// One short-lived handoff per tab. Keep birth details and questions out of URLs.
import type { PayChannel } from './reading-offer';
export type Entry = { channel?: PayChannel; entryId?: string; background?: string; focus?: string; code: string; question: string; partner: number | null };
const key = 'reading.entry';

export function saveEntry(owner: number, cid: number, entry: Entry) {
  try {
    sessionStorage.setItem(key, JSON.stringify({ ...entry, owner, cid, expires: Date.now()+30*60_000 }));
  } catch { /* The destination can also accept manual input. */ }
}

export function readEntry(owner: number | undefined, cid: number): Entry | undefined {
  try {
    const data = JSON.parse(sessionStorage.getItem(key) || 'null');
    if (owner && data?.owner === owner && data.cid === cid && data.expires > Date.now()) return data;
  } catch { /* No draft. */ }
}

export function clearEntry(owner?: number, cid?: number) {
  try {
    if (!owner || (cid && readEntry(owner, cid))) sessionStorage.removeItem(key);
  } catch { /* Storage unavailable. */ }
}
