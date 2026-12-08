'use client';

import { useEffect, useRef } from 'react';

/** Fit the chat shell to the visible viewport, including mobile software keyboards. */
export function useChatViewport(enabled: boolean) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const shell = ref.current;
    if (!enabled || !shell) return;
    const viewport = window.visualViewport;
    const media = window.matchMedia('(max-width: 767px)');
    let frame = 0;
    let fullHeight = window.innerHeight;
    const update = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        if (!media.matches) {
          shell.style.removeProperty('--chat-viewport-height');
          shell.style.removeProperty('--chat-viewport-top');
          delete shell.dataset.keyboardOpen;
          return;
        }
        const height = viewport?.height ?? window.innerHeight;
        const active = document.activeElement;
        const editing = active instanceof HTMLTextAreaElement || active instanceof HTMLInputElement;
        if (!editing) fullHeight = window.innerHeight;
        const keyboardOpen = editing && Math.max(fullHeight, window.innerHeight) - height > 120;
        shell.style.setProperty('--chat-viewport-height', `${height}px`);
        shell.style.setProperty('--chat-viewport-top', `${viewport?.offsetTop ?? 0}px`);
        shell.dataset.keyboardOpen = String(keyboardOpen);
      });
    };
    update();
    viewport?.addEventListener('resize', update);
    viewport?.addEventListener('scroll', update);
    window.addEventListener('resize', update);
    document.addEventListener('focusin', update);
    document.addEventListener('focusout', update);
    return () => {
      cancelAnimationFrame(frame);
      viewport?.removeEventListener('resize', update);
      viewport?.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
      document.removeEventListener('focusin', update);
      document.removeEventListener('focusout', update);
      shell.style.removeProperty('--chat-viewport-height');
      shell.style.removeProperty('--chat-viewport-top');
      delete shell.dataset.keyboardOpen;
    };
  }, [enabled]);
  return ref;
}
