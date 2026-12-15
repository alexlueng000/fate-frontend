'use client';
import { displayLabel } from '@/app/lib/i18n/display';

import { t as localizedText } from '@/app/lib/i18n';

import { Button as UiButton } from '@/app/components/ui';


import Link from 'next/link';
import { ArrowLeft, ArrowUpRight, ChevronRight, FileText, History, Loader2, LogOut, MessageSquare, Settings } from 'lucide-react';
import type { User } from '@/app/lib/auth';
import { CloseAccount, UsernameEditor } from './AccountSettings';
import styles from './account.module.css';

export type AccountQuota = {
  total: number;
  used: number;
  remaining: number;
  is_unlimited: boolean;
};

type Props = {
  user: User;
  quota: AccountQuota | null;
  quotaLoading: boolean;
  quotaError: string;
  loggingOut: boolean;
  logoutError: string;
  onRetry: () => void;
  onLogout: () => void;
};

const actions = [
  { href: '/profile/edit', title: localizedText('ui_411412b2342084'), description: localizedText('ui_503a6f661f6cd5'), icon: FileText },
  { href: '/history', title: localizedText('ui_1bab1fbf3bb322'), description: localizedText('ui_5d4049962f56b1'), icon: History },
  { href: '/feedback', title: localizedText('ui_2745ccb884fcf6'), description: localizedText('ui_1246e2b857a8fc'), icon: MessageSquare },
];

export default function AccountOverview({ user, quota, quotaLoading, quotaError, loggingOut, logoutError, onRetry, onLogout }: Props) {
  const name = user.nickname || user.username || localizedText('ui_6c2eb6ceec1df4');
  const remaining = Math.max(0, quota?.remaining ?? 0);
  const lowQuota = quota && !quota.is_unlimited && remaining <= 3;

  return (
    <div className={styles.content}>
      <header className={styles.heading}>
        <h1>{localizedText('ui_6c2eb6ceec1df4')}</h1>
        <p>{localizedText('ui_3dc4bec0e6d5a0')}</p>
      </header>

      <section className={styles.overview} aria-label={localizedText('ui_522190d876d773')}>
        <div className={styles.profile}>
          <div className={styles.identity}>
            <span className={styles.avatar} aria-hidden="true">{Array.from(name)[0].toUpperCase()}</span>
            <div className={styles.identityText}>
              <h2>{name}</h2>
              <p className={styles.role}>{displayLabel(user.is_admin ? localizedText('ui_aea56d3951f2f4') : localizedText('ui_38a396a53c7277'))}</p>
            </div>
          </div>
          <UsernameEditor key={user.id} user={user} />
          <dl className={styles.details}>
            <div>
              <dt>{localizedText('auth_email')}</dt>
              <dd>{user.email || <span className={styles.secondary}>{localizedText('ui_a623287aeaefb3')}</span>}</dd>
            </div>
          </dl>
        </div>

        <div className={styles.quota} aria-busy={quotaLoading}>
          <h2 className={styles.sectionTitle}>{localizedText('ui_b1081ea6eff8b1')}</h2>
          <div className={styles.quotaBody} aria-live="polite">
            {quotaLoading ? (
              <div role="status" className={styles.quotaPlaceholder}>
                <span className={styles.skeleton} aria-hidden="true" />
                <span className={styles.secondary}>{localizedText('ui_2d5421b34478fc')}</span>
              </div>
            ) : quotaError || !quota ? (
              <div className={styles.quotaPlaceholder}>
                <p className={styles.secondary}>{displayLabel(quotaError || localizedText('ui_130949d015ff6c'))}</p>
                <UiButton variant="plain" type="button" className={styles.textButton} onClick={onRetry}>{localizedText('ui_7bdd5ce1e298a9')}</UiButton>
              </div>
            ) : quota.is_unlimited ? (
              <>
                <p className={styles.balance}>{localizedText('ui_e06b63bd4fe302')}</p>
                <p className={styles.quotaDetail}>{localizedText('ui_532fec0caf28c4')}</p>
              </>
            ) : (
              <>
                <p className={`${styles.balance} ${lowQuota ? styles.lowQuota : ''}`}>
                  <span className={styles.balanceLabel}>{localizedText('ui_d6822b04178d69')}</span>
                  <strong>{displayLabel(remaining.toLocaleString('zh-CN'))}</strong>
                  <span className={styles.balanceLabel}>{localizedText('ui_172fb7e67b9b09')}</span>
                </p>
                {quota.total > 0 && <progress className={styles.meter} aria-label={localizedText('ui_b1081ea6eff8b1')}
                  value={Math.max(0, Math.min(remaining, quota.total))} max={quota.total} />}
                <p className={styles.quotaDetail}>{localizedText('ui_2428420e407fe2')}{displayLabel(quota.total.toLocaleString('zh-CN'))} {localizedText('ui_f81526efce1907')}<span aria-hidden="true"> · </span>{localizedText('ui_c97be8ceefbffc')}{displayLabel(quota.used.toLocaleString('zh-CN'))} {localizedText('ui_f81526efce1907')}</p>
              </>
            )}
          </div>
          <div className={styles.quotaFooter}>
            <Link href="/membership" className={styles.purchase}>
              {displayLabel(quota?.is_unlimited ? localizedText('ui_f31f3b660dbce4') : localizedText('ui_f9c01d1df243a8'))}<ArrowUpRight size={16} aria-hidden="true" />
            </Link>
            {lowQuota && !quotaLoading && !quotaError && <span className={styles.quotaHint}>{displayLabel(remaining === 0 ? localizedText('ui_38712a568d113b') : localizedText('ui_f568fea9319715'))}</span>}
          </div>
        </div>
      </section>

      <section className={styles.actions} aria-labelledby="account-actions-title">
        <h2 id="account-actions-title" className={styles.sectionTitle}>{localizedText('ui_88c4627019bc73')}</h2>
        <div className={styles.actionList}>
          {actions.map(({ href, title, description, icon: Icon }) => (
            <Link href={href} className={styles.action} key={href}>
              <Icon className={styles.actionIcon} size={21} strokeWidth={1.6} aria-hidden="true" />
              <span className={styles.actionCopy}><span className={styles.actionTitle}>{displayLabel(title)}</span><span className={styles.actionDescription}>{displayLabel(description)}</span></span>
              <ChevronRight className={styles.chevron} size={18} aria-hidden="true" />
            </Link>
          ))}
          {user.is_admin && (
            <Link href="/admin" className={styles.action}>
              <Settings className={styles.actionIcon} size={21} strokeWidth={1.6} aria-hidden="true" />
              <span className={styles.actionCopy}><span className={styles.actionTitle}>{localizedText('ui_87354adb1c31e4')}</span><span className={styles.actionDescription}>{localizedText('ui_4f689523738e64')}</span></span>
              <ChevronRight className={styles.chevron} size={18} aria-hidden="true" />
            </Link>
          )}
        </div>
      </section>

      <footer className={styles.accountFooter}>
        <Link href="/" className={styles.back}><ArrowLeft size={16} aria-hidden="true" />{localizedText('ui_d66f4359dae371')}</Link>
        <UiButton variant="plain" type="button" className={styles.logout} onClick={onLogout} disabled={loggingOut}>
          {loggingOut ? <Loader2 size={16} className={styles.spinner} aria-hidden="true" /> : <LogOut size={16} aria-hidden="true" />}
          {displayLabel(loggingOut ? localizedText('ui_0ae60dd37b14e7') : localizedText('ui_3ab8cc15939f3b'))}
        </UiButton>
        {logoutError && <p className={styles.logoutError} role="alert">{displayLabel(logoutError)}</p>}
      </footer>
      <CloseAccount key={user.id} user={user} />
    </div>
  );
}
