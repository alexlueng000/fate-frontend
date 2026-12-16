import { ChevronDown } from 'lucide-react';
import type { ReactNode } from 'react';
import styles from './ReadingResult.module.css';

export function readingText(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

/** Use an actual sentence from the overview instead of inventing a personal claim. */
export function overviewSentence(value: unknown): string {
  const overview = readingText(value).replace(/^#{1,6}\s+/gm, '').replace(/\*\*/g, '');
  const first = overview.match(/^[^。！？\n]+[。！？]?/)?.[0]?.trim();
  return first && first.length <= 100 ? first : '先从这份解读，慢慢认识自己。';
}

export function ReadingParagraphs({ content }: { content: string }) {
  const paragraphs = content.split(/\n+/).filter(part => part.trim()).flatMap(part => {
    if (part.length <= 180) return [part];
    const sentences = part.split(/(?<=[。！？])/).filter(Boolean);
    const groups: string[] = [];
    for (let index = 0; index < sentences.length; index += 2) groups.push(sentences.slice(index, index + 2).join(''));
    return groups;
  });
  return <div className={styles.prose}>{paragraphs.map((paragraph, index) => <p key={index}>{paragraph}</p>)}</div>;
}

export function ReadingSection({ title, content, defaultOpen = false, children, onDiscuss, busy }: {
  title: string; content: string; defaultOpen?: boolean; children?: ReactNode;
  onDiscuss: () => void; busy: boolean;
}) {
  return <details className={styles.section} open={defaultOpen}>
    <summary><h2>{title}</h2><span className={styles.toggle}><span className={styles.expand}>展开</span><span className={styles.collapse}>收起</span><ChevronDown size={18} aria-hidden /></span></summary>
    <div className={styles.sectionBody}>
      {content ? <ReadingParagraphs content={content} /> : <p className={styles.muted}>这一部分暂时还没有内容，可以先看看其他提醒。</p>}
      {children}
      {content && <button type="button" className={styles.discuss} onClick={onDiscuss} disabled={busy} aria-label={`想就${title}聊聊`}>想就这部分聊聊 <span aria-hidden>→</span></button>}
    </div>
  </details>;
}
