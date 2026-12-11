'use client';
import { displayLabel } from '@/app/lib/i18n/display';

import { t as localizedText } from '@/app/lib/i18n';


import { AlertTriangle } from 'lucide-react';
import { Button, Modal } from './ui';

type ConfirmDialogProps = {
  open: boolean; title: string; message: string;
  confirmLabel?: string; cancelLabel?: string; busy?: boolean;
  onConfirm: () => void; onClose: () => void;
};
export default function ConfirmDialog({ open, title, message, confirmLabel = '确认', cancelLabel = '取消', busy = false, onConfirm, onClose }: ConfirmDialogProps) {
  return <Modal open={open} onClose={onClose} title={displayLabel(title)} dismissible={!busy}>
    <div className="flex items-start gap-3">
      <AlertTriangle className="mt-1 h-5 w-5 shrink-0 text-[var(--color-primary)]" aria-hidden />
      <p className="whitespace-pre-line text-sm leading-6 text-[var(--color-text-secondary)]">{displayLabel(message)}</p>
    </div>
    <div className="mt-6 flex justify-end gap-3">
      <Button variant="ghost" onClick={onClose} disabled={busy} autoFocus>{displayLabel(cancelLabel)}</Button>
      <Button variant="danger" onClick={onConfirm} loading={busy}>{displayLabel(busy ? localizedText('ui_d3d21191f32e79') : confirmLabel)}</Button>
    </div>
  </Modal>;
}
