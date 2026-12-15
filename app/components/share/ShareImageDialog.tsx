'use client';
import { displayLabel } from '@/app/lib/i18n/display';

import { SITE_HOST } from '@/app/lib/site';
import { formatMessage, t as localizedText } from '@/app/lib/i18n';

import { Button as UiButton, ChoiceInput as UiChoiceInput, Modal as UiModal } from '@/app/components/ui';


import { useEffect, useState } from 'react';
import { Download, EyeOff, ImageDown, Loader2, X } from 'lucide-react';
import {
  buildShareSvgDataUrl,
  downloadSharePng,
  renderSharePngDataUrl,
} from './share-utils';
import {
  DEFAULT_SHARE_PRIVACY,
  type ShareImageSource,
  type SharePrivacy,
} from './types';

type ShareImageDialogProps = {
  open: boolean;
  source: ShareImageSource;
  onClose: () => void;
};

const privacyOptions: Array<{
  key: keyof SharePrivacy;
  label: string;
  appliesTo: Array<ShareImageSource['kind']>;
}> = [
  { key: 'hideName', label: localizedText('ui_0141fcb3f0ef6e'), appliesTo: ['bazi'] },
  { key: 'hideBirthTime', label: localizedText('ui_353ab957a92bff'), appliesTo: ['bazi'] },
  { key: 'hideLocation', label: localizedText('ui_1dddbb4637176b'), appliesTo: ['bazi', 'liuyao'] },
  { key: 'hideQuestion', label: localizedText('ui_c6e58ee9a8a0bf'), appliesTo: ['bazi'] },
];

export function ShareImageDialog({ open, source, onClose }: ShareImageDialogProps) {
  const [privacy, setPrivacy] = useState<SharePrivacy>(DEFAULT_SHARE_PRIVACY);
  const [pngDataUrl, setPngDataUrl] = useState('');
  const [generating, setGenerating] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [preferLongPress, setPreferLongPress] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const isWechat = /MicroMessenger/i.test(navigator.userAgent);
    const isTouchDevice = window.matchMedia('(pointer: coarse)').matches;
    setPreferLongPress(isWechat || isTouchDevice);
  }, []);

  useEffect(() => {
    if (!open) return;
    let alive = true;
    setGenerating(true);
    setPngDataUrl('');
    setError('');
    buildShareSvgDataUrl(source, privacy)
      .then(renderSharePngDataUrl)
      .then((url) => {
        if (alive) setPngDataUrl(url);
      })
      .catch((err: unknown) => {
        if (alive) setError(err instanceof Error ? err.message : localizedText('ui_d8b41d8c982a74'));
      })
      .finally(() => {
        if (alive) setGenerating(false);
      });
    return () => { alive = false; };
  }, [open, privacy, source]);

  if (!open) return null;

  const title = source.kind === 'bazi' ? localizedText('ui_edcbd959e5590b') : localizedText('ui_4a9dd56f874d42');
  const filename = `${source.kind === 'bazi' ? 'bazi' : 'liuyao'}-fateinsight-${Date.now()}.png`;

  const handleDownload = async () => {
    if (!pngDataUrl) return;
    setDownloading(true);
    setError('');
    try {
      downloadSharePng(pngDataUrl, filename);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : localizedText('ui_0344db0fe5ea1b'));
    } finally {
      setDownloading(false);
    }
  };

  return (
    <UiModal open bare onClose={onClose} title={localizedText('ui_86337d7e12c766')} size="wide">
      <div className="max-h-[92vh] w-full max-w-5xl overflow-hidden rounded-[4px] border border-[color:var(--color-border)] bg-[color:var(--color-bg-elevated)] shadow-[var(--shadow-lg)]">
        <div className="flex items-center justify-between gap-3 border-b border-[color:var(--color-border)] px-5 py-4">
          <div>
            <h2 className="font-serif text-lg text-[color:var(--color-text-primary)]">{displayLabel(title)}</h2>
            <p className="mt-1 text-xs text-[color:var(--color-text-secondary)]">
              {formatMessage('ui_90d929f4b57cba', { domain: SITE_HOST })}</p>
          </div>
          <UiButton variant="icon"
            type="button"
            onClick={onClose}
            aria-label={localizedText('ui_3fd47edce45b36')}
            className="inline-flex min-h-10 min-w-10 items-center justify-center rounded-[3px] text-[color:var(--color-text-secondary)] transition hover:bg-[color:var(--color-bg-hover)] hover:text-[color:var(--color-text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--color-primary)]/30"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </UiButton>
        </div>

        <div className="grid max-h-[calc(92vh-78px)] grid-cols-1 overflow-y-auto md:grid-cols-[280px_1fr]">
          <aside className="border-b border-[color:var(--color-border)] p-5 md:border-b-0 md:border-r">
            <div className="mb-5 flex items-center gap-2 text-sm font-medium text-[color:var(--color-text-primary)]">
              <EyeOff className="h-4 w-4 text-[color:var(--color-primary)]" aria-hidden="true" />
              {localizedText('ui_f42a0719f1548f')}</div>
            <div className="space-y-3">
              {privacyOptions
                .filter((item) => item.appliesTo.includes(source.kind))
                .map((item) => (
                  <label
                    key={item.key}
                    className="flex min-h-11 cursor-pointer items-center justify-between gap-3 border border-[color:var(--color-border)] bg-[color:var(--color-bg)] px-3 py-2 text-sm text-[color:var(--color-text-body)]"
                  >
                    <span>{displayLabel(item.label)}</span>
                    <UiChoiceInput
                      type="checkbox"
                      checked={privacy[item.key]}
                      onChange={(event) =>
                        setPrivacy((prev) => ({ ...prev, [item.key]: event.target.checked }))
                      }
                      className="h-4 w-4 accent-[color:var(--color-primary)]"
                    />
                  </label>
                ))}
            </div>

            {error && (
              <div className="mt-4 border border-[color:var(--color-primary)]/30 bg-[color:var(--color-primary)]/[0.06] px-3 py-2 text-xs leading-5 text-[color:var(--color-primary)]">
                {displayLabel(error)}
              </div>
            )}

            {preferLongPress ? (
              <div className="mt-5 border border-[color:var(--color-primary)]/20 bg-[color:var(--color-primary)]/[0.05] px-3 py-3 text-center text-sm leading-6 text-[color:var(--color-text-body)]">
                {localizedText('ui_83f0da142e00df')}</div>
            ) : (
              <UiButton variant="primary"
                type="button"
                onClick={handleDownload}
                disabled={!pngDataUrl || generating || downloading}
                className="btn btn-primary mt-5 w-full"
              >
                {downloading ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Download className="h-4 w-4" aria-hidden="true" />
                )}
                {localizedText('ui_0f34f762bdf67f')}</UiButton>
            )}
          </aside>

          <div className="bg-[color:var(--color-bg)] p-4 md:p-6">
            <div className="mx-auto flex min-h-[520px] max-w-[450px] items-center justify-center">
              {generating ? (
                <div className="flex items-center gap-2 text-sm text-[color:var(--color-text-secondary)]">
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  {localizedText('ui_68233613c1ea51')}</div>
              ) : pngDataUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={pngDataUrl}
                  alt={localizedText('ui_d4853d48d2484b')}
                  draggable={false}
                  className="h-auto w-full select-none border border-[color:var(--color-border)] bg-[color:var(--color-bg-elevated)] shadow-[var(--shadow-md)] [-webkit-touch-callout:default]"
                />
              ) : (
                <div className="flex items-center gap-2 text-sm text-[color:var(--color-text-secondary)]">
                  <ImageDown className="h-4 w-4" aria-hidden="true" />
                  {localizedText('ui_b8a535c64b2464')}</div>
              )}
            </div>
          </div>
        </div>
      </div>
    </UiModal>
  );
}
