'use client';
import { displayLabel } from '@/app/lib/i18n/display';

import { t as localizedText } from '@/app/lib/i18n';


import { useRouter } from 'next/navigation';
import { Button, Modal } from './ui';
interface QuotaExhaustedDialogProps {
  open: boolean; onClose: () => void; title: string; message: string;
  pricingHref?: string; onPricingClick?: () => void;
}
export default function QuotaExhaustedDialog({ open, onClose, title, message, pricingHref = '/pricing', onPricingClick }: QuotaExhaustedDialogProps) {
  const router = useRouter();
  const handleGoToPricing = () => { onPricingClick?.(); onClose(); router.push(pricingHref); };
  return <Modal open={open} onClose={onClose} title={displayLabel(title)}>
    <p className="text-sm leading-7 text-[var(--color-text-secondary)]">{displayLabel(message)}</p>
    <div className="mt-6 flex flex-wrap justify-end gap-3">
      <Button variant="ghost" onClick={onClose}>{localizedText('ui_3fd47edce45b36')}</Button>
      <Button onClick={handleGoToPricing}>{localizedText('ui_5d3f811b4cd157')}</Button>
    </div>
  </Modal>;
}
