'use client';
import { displayLabel } from '@/app/lib/i18n/display';

import { t as localizedText } from '@/app/lib/i18n';


import { Button, Modal } from './ui';
export default function PaymentErrorDialog({ message, onClose }: { message: string; onClose: () => void }) {
  return <Modal open onClose={onClose} title={localizedText('ui_11b6483293978c')}>
    <p role="alert" className="whitespace-pre-wrap break-words text-sm leading-7 text-[var(--color-text-secondary)]">{displayLabel(message)}</p>
    <Button onClick={onClose} className="mt-6 w-full">{localizedText('ui_348f1cf1243e74')}</Button>
  </Modal>;
}
