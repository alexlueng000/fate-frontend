'use client';

import Script from 'next/script';
import { useEffect, useRef, useState } from 'react';
import { api } from '@/app/lib/api';
import { locale, t } from '@/app/lib/i18n';
import styles from './auth.module.css';

export type GoogleProof = { credential: string; nonce: string };
type Config = { client_id: string; nonce: string };
type Identity = {
  initialize: (options: Config & { callback: (result: { credential: string }) => void }) => void;
  renderButton: (element: HTMLElement, options: Record<string, string | number>) => void;
};

export default function GoogleLogin({ onProof }: { onProof: (proof: GoogleProof) => void }) {
  const button = useRef<HTMLDivElement>(null);
  const callback = useRef(onProof);
  const [config, setConfig] = useState<Config>();
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => { callback.current = onProof; }, [onProof]);
  useEffect(() => {
    const controller = new AbortController();
    fetch(api('/auth/web/google/config'), { cache: 'no-store', signal: controller.signal })
      .then(async response => {
        if (!response.ok) throw new Error();
        const data = await response.json();
        if (data.client_id && !controller.signal.aborted) setConfig(data);
      })
      .catch(() => { if (!controller.signal.aborted) setFailed(true); });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    const element = button.current;
    if (!config || !ready || !element) return;
    const id = (window as Window & { google?: { accounts: { id: Identity } } }).google?.accounts.id;
    if (!id) { setFailed(true); return; }
    let active = true;
    id.initialize({ ...config, callback: ({ credential }) => {
      if (active) callback.current({ credential, nonce: config.nonce });
    } });
    id.renderButton(element, { type: 'standard', text: 'continue_with', size: 'large',
      locale: locale === 'zh-Hant' ? 'zh_TW' : 'zh_CN', width: Math.min(element.clientWidth, 400) });
    return () => { active = false; element.replaceChildren(); };
  }, [config, ready]);

  if (failed) return <p className={styles.note} role="status">{t('google_unavailable')}</p>;
  if (!config) return null;
  return <>
    <Script src="https://accounts.google.com/gsi/client" onReady={() => setReady(true)}
      onError={() => setFailed(true)} />
    <div ref={button} className="flex min-h-11 justify-center" />
    <p className={styles.note + ' text-center'}>{t('auth_or')}</p>
  </>;
}
