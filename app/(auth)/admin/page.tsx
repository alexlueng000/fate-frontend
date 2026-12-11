'use client';
import { displayLabel } from '@/app/lib/i18n/display';

import { t as localizedText } from '@/app/lib/i18n';


import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  Settings,
  MessageSquare,
  Zap,
  BookOpen,
  Ticket,
  ArrowLeft,
  Shield,
  BarChart3,
  MessageCircle,
  ThumbsDown,
  FileText,
  Sparkles,
  ReceiptText,
  BadgeDollarSign,
  type LucideIcon,
} from 'lucide-react';

type Tone = 'primary' | 'gold' | 'mist';

interface MenuItem {
  href: string;
  icon: LucideIcon;
  title: string;
  description: string;
  tone: Tone;
}

interface MenuSection {
  title: string;
  description: string;
  items: MenuItem[];
}

const SECTIONS: MenuSection[] = [
  {
    title: localizedText('ui_4f0edd2e49bf38'),
    description: localizedText('ui_807a3f0d7b20f3'),
    items: [
      {
        href: '/admin/dashboard',
        icon: BarChart3,
        title: localizedText('ui_91aaf184cfc17f'),
        description: localizedText('ui_8c1c89d67d1ad0'),
        tone: 'mist',
      },
      {
        href: '/admin/ratings',
        icon: ThumbsDown,
        title: localizedText('ui_cae1e936e427ae'),
        description: localizedText('ui_1fdaeed19e2077'),
        tone: 'primary',
      },
      {
        href: '/admin/feedbacks',
        icon: MessageCircle,
        title: localizedText('ui_cdf39463b5c9b2'),
        description: localizedText('ui_e86b388526e9e3'),
        tone: 'mist',
      },
      {
        href: '/admin/orders',
        icon: ReceiptText,
        title: localizedText('ui_4e24b71b043d15'),
        description: localizedText('ui_d6238c1f1e7c5d'),
        tone: 'gold',
      },
      {
        href: '/admin/products',
        icon: BadgeDollarSign,
        title: localizedText('ui_463d570c15bd06'),
        description: localizedText('ui_e941202d3ea45a'),
        tone: 'primary',
      },
    ],
  },
  {
    title: localizedText('ui_7639a34e64205f'),
    description: localizedText('ui_1329a0f095e0cf'),
    items: [
      {
        href: '/admin/invitation-codes',
        icon: Ticket,
        title: localizedText('ui_34f0c3ec3c891e'),
        description: localizedText('ui_ff46d44a52172f'),
        tone: 'gold',
      },
      {
        href: '/admin/sensitive-words',
        icon: Shield,
        title: localizedText('ui_d0a9c0a0ebbee8'),
        description: localizedText('ui_88ba44fe078d72'),
        tone: 'primary',
      },
    ],
  },
  {
    title: localizedText('ui_4336ed2f9fad2a'),
    description: localizedText('ui_85f145c496e412'),
    items: [
      {
        href: '/admin/config/system_prompt',
        icon: MessageSquare,
        title: localizedText('ui_8e13725bd4559f'),
        description: localizedText('ui_dc80ca1e38c78d'),
        tone: 'primary',
      },
      {
        href: '/admin/config/bazi_intro',
        icon: MessageSquare,
        title: localizedText('ui_794d1d2dda6ad7'),
        description: localizedText('ui_64c1ed7ae9559c'),
        tone: 'primary',
      },
      {
        href: '/admin/config/report_system_prompt',
        icon: FileText,
        title: localizedText('ui_d1d88160830201'),
        description: localizedText('ui_c8939333535874'),
        tone: 'primary',
      },
      {
        href: '/admin/config/liuyao_system_prompt',
        icon: Sparkles,
        title: localizedText('ui_6b12a6f04f249d'),
        description: localizedText('ui_5700fba0e21e6e'),
        tone: 'gold',
      },
      {
        href: '/admin/config/quick_buttons',
        icon: Zap,
        title: localizedText('ui_5378ed6347d1e4'),
        description: localizedText('ui_635acbc7e7b1c9'),
        tone: 'gold',
      },
      {
        href: '/admin/config/liuyao_quick_buttons',
        icon: Zap,
        title: localizedText('ui_ac1510bda8318a'),
        description: localizedText('ui_45307b82aedc3f'),
        tone: 'gold',
      },
      {
        href: '/admin/config/knowledge_base',
        icon: BookOpen,
        title: localizedText('ui_38e699de6a59c0'),
        description: localizedText('ui_630b330e264ae1'),
        tone: 'mist',
      },
    ],
  },
];

const TONE_STYLES: Record<Tone, { bg: string; icon: string }> = {
  primary: {
    bg: 'bg-[var(--color-primary)]/10',
    icon: 'text-[var(--color-primary)]',
  },
  gold: {
    bg: 'bg-[var(--color-gold)]/15',
    icon: 'text-[var(--color-gold-dark)]',
  },
  mist: {
    bg: 'bg-[var(--color-mist-light)]',
    icon: 'text-[var(--color-mist-deep)]',
  },
};

export default function AdminPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [me, setMe] = useState<{ username?: string; is_admin?: boolean } | null>(null);

  useEffect(() => {
    try {
      const raw = sessionStorage.getItem('me');
      if (!raw) {
        router.push('/login?redirect=/admin');
        return;
      }
      const user = JSON.parse(raw);
      if (!user || !user.is_admin) {
        router.push('/login?redirect=/admin');
        return;
      }
      setMe(user);
    } catch {
      router.push('/login?redirect=/admin');
      return;
    } finally {
      setLoading(false);
    }
  }, [router]);

  if (loading) {
    return (
      <main className="min-h-screen flex items-center justify-center">
        <div className="w-8 h-8 rounded-full border-2 border-[var(--color-gold)] border-t-transparent animate-spin" />
      </main>
    );
  }

  return (
    <main className="min-h-full pt-8 pb-12 px-4">
      <div className="max-w-4xl mx-auto">
        {/* Back Link */}
        <Link
          href="/account"
          className="inline-flex items-center gap-2 text-sm text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)] transition-colors mb-6"
        >
          <ArrowLeft className="w-4 h-4" />
          {localizedText('ui_0184cd27ed728f')}</Link>

        {/* Header */}
        <div className="flex items-center gap-4 mb-10">
          <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-[var(--color-primary)] to-[var(--color-gold)] flex items-center justify-center shadow-sm shrink-0">
            <Settings className="w-6 h-6 text-white" />
          </div>
          <div className="min-w-0">
            <h1
              className="text-2xl font-bold text-[var(--color-text-primary)] leading-tight"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {localizedText('ui_87354adb1c31e4')}</h1>
            <p className="text-sm text-[var(--color-text-muted)] mt-0.5">
              {localizedText('ui_fb61509c37d561')}{me?.username}{localizedText('ui_d52b0c376c78b9')}</p>
          </div>
        </div>

        {/* Sections */}
        <div className="space-y-9">
          {SECTIONS.map((section) => (
            <section key={section.title}>
              <div className="flex items-baseline gap-3 mb-3">
                <div className="w-1 h-4 rounded-full bg-[var(--color-primary)]" />
                <h2
                  className="text-base font-semibold text-[var(--color-text-primary)] tracking-wide"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  {displayLabel(section.title)}
                </h2>
                <span className="text-xs text-[var(--color-text-hint)]">
                  {displayLabel(section.description)}
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {section.items.map((item) => {
                  const Icon = item.icon;
                  const tone = TONE_STYLES[item.tone];
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className="group card card-hover p-4 flex items-center gap-3.5"
                    >
                      <div
                        className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 transition-transform group-hover:scale-105 ${tone.bg}`}
                      >
                        <Icon className={`w-5 h-5 ${tone.icon}`} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <h3 className="text-sm font-semibold text-[var(--color-text-primary)] leading-tight">
                          {displayLabel(item.title)}
                        </h3>
                        <p className="text-xs text-[var(--color-text-muted)] mt-1 leading-snug line-clamp-1">
                          {displayLabel(item.description)}
                        </p>
                      </div>
                    </Link>
                  );
                })}
              </div>
            </section>
          ))}
        </div>

        {/* Footer */}
        <div className="mt-12 text-center">
          <p className="text-xs text-[var(--color-text-hint)]">
            {localizedText('ui_2541fc63ddd464')}</p>
        </div>
      </div>
    </main>
  );
}
