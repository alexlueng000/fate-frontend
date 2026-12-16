'use client';

import { useRouter } from 'next/navigation';
import { Button, Modal } from './ui';
import styles from './commerce.module.css';
interface QuotaExhaustedDialogProps {
  open: boolean; onClose: () => void; title: string; message: string;
  pricingHref?: string; onPricingClick?: () => void;
}
export default function QuotaExhaustedDialog({ open, onClose, title, message, pricingHref = '/pricing', onPricingClick }: QuotaExhaustedDialogProps) {
  const router = useRouter();
  const handleGoToPricing = () => { onPricingClick?.(); onClose(); router.push(pricingHref); };
  return <Modal open={open} onClose={onClose} title={title} className={styles.dialog}>
    <p className="text-sm leading-7 text-[var(--color-text-secondary)]">{message}</p>
    <p className={styles.notice}>八字对话和六爻解卦分别计次。你可以查看套餐，或按需补充次数。</p>
    <div className="mt-3 flex flex-wrap justify-end gap-3">
      <Button variant="ghost" onClick={onClose}>稍后再说</Button>
      <Button onClick={handleGoToPricing}>查看套餐</Button>
    </div>
  </Modal>;
}
