'use client';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import Link from 'next/link';
import {
  ChevronRight,
  X,
  Compass,
  BookOpen,
  History,
  Settings2,
  ArrowRight,
} from 'lucide-react';
import { api, authHeaders, getJSON, getMyQuotas } from '@/app/lib/api';
import {
  historyApi,
  hasDisplayableConversationContent,
} from '@/app/lib/history/api';
import {
  conversationHref,
  displayTitle,
} from '@/app/dashboard/components/helpers';

const titles = {
  chart: '我的命盘',
  history: '对话记录',
  reports: '我的报告',
  account: '我的账户',
};
export type View = keyof typeof titles;

type Chart = {
  four_pillars?: Record<string, string[] | { stem: string; branch: string }>;
};
type Profile = {
  display_info: string;
  bazi_chart?: Chart & { mingpan?: Chart };
};
type Report = {
  order_id: number;
  name: string;
  conversation_id: number;
  status: string;
};

export function Modal({
  title,
  close,
  children,
}: {
  title: string;
  close: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current!;
    el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog
      ref={ref}
      className="yf-modal"
      aria-label={title}
      onCancel={close}
      onClick={(event) => {
        if ((event.target as Element).closest('a')) close();
        if (event.target === ref.current) {
          const rect = ref.current.getBoundingClientRect();
          if (
            event.clientX < rect.left ||
            event.clientX > rect.right ||
            event.clientY < rect.top ||
            event.clientY > rect.bottom
          )
            close();
        }
      }}
    >
      <div className="yf-modal-head">
        <h2>{title}</h2>
        <button aria-label="关闭" onClick={close}>
          <X />
        </button>
      </div>
      {children}
    </dialog>
  );
}

async function loadView(view: View) {
  const options = { headers: authHeaders() };
  if (view === 'chart') {
    const profile = await getJSON<Profile | null>(api('/profile/me'), options);
    if (!profile)
      return (
        <Link href="/profile/edit" className="line">
          填写出生资料
          <ChevronRight />
        </Link>
      );
    const chart = profile.bazi_chart;
    const pillars = (chart?.mingpan ?? chart)?.four_pillars;
    return (
      <>
        <p className="muted">{profile.display_info}</p>
        {pillars && (
          <div className="yf-pillars">
            {['year', 'month', 'day', 'hour'].map((key, i) => {
              const value = pillars[key];
              const [stem, branch] = Array.isArray(value)
                ? value
                : [value?.stem, value?.branch];
              return (
                <div key={key}>
                  <small>{'年月日时'[i]}柱</small>
                  <div>{stem || '—'}</div>
                  <div>{branch || '—'}</div>
                </div>
              );
            })}
          </div>
        )}
        <Link className="line" href="/profile/edit">
          <Settings2 />
          修改出生资料
          <ChevronRight />
        </Link>
      </>
    );
  }
  if (view === 'history') {
    const groups = await Promise.all(
      (['bazi', 'liuyao'] as const).map(async (type) =>
        (await historyApi.list(type, 0, 10)).items
          .filter(hasDisplayableConversationContent)
          .map((item) => ({ item, type })),
      ),
    );
    const rows = groups
      .flat()
      .sort(
        (a, b) => Date.parse(b.item.updated_at) - Date.parse(a.item.updated_at),
      )
      .slice(0, 10);
    return rows.length ? (
      rows.map(({ item, type }) => (
        <Link
          key={type + item.id}
          className="line"
          href={conversationHref(item, type)}
        >
          <History />
          <strong>{displayTitle(item, type)}</strong>
          <span>{type === 'bazi' ? '八字' : '六爻'}</span>
          <ChevronRight />
        </Link>
      ))
    ) : (
      <p className="muted">还没有对话。</p>
    );
  }
  if (view === 'reports') {
    const reports = await getJSON<Report[]>(
      api('/consultations/reports/my/list'),
      options,
    );
    return (
      <>
        {reports.map((r) => (
          <Link
            key={r.order_id}
            className="line"
            href={'/reading/' + r.conversation_id + '?report=' + r.order_id}
          >
            <BookOpen />
            <strong>{r.name}</strong>
            <span>{r.status === 'READY' ? '回看' : '查看进度'}</span>
            <ChevronRight />
          </Link>
        ))}
        {!reports.length && <p className="muted">还没有专项报告。</p>}
        <Link href="/pricing#reportsList" className="line">
          挑选专项报告
          <ChevronRight />
        </Link>
      </>
    );
  }
  const quotas = await getMyQuotas();
  const quota = quotas.daily?.bazi_chat;
  return (
    <>
      {quota && (
        <p className="muted">
          {quota.is_unlimited
            ? '今日不限次数'
            : '今日还可免费提问 ' + quota.remaining + ' 次，次日零点恢复。'}
        </p>
      )}
      <Link href="/profile/view" className="line">
        <Compass />
        我的命盘
        <ChevronRight />
      </Link>
      <Link href="/report" className="line">
        <BookOpen />
        我的报告
        <ChevronRight />
      </Link>
      <Link href="/membership" className="line">
        我的权益与订单
        <ChevronRight />
      </Link>
    </>
  );
}

export default function QuickView({
  view,
  close,
}: {
  view: View;
  close: () => void;
}) {
  const [body, setBody] = useState<ReactNode>(null);
  useEffect(() => {
    let alive = true;
    loadView(view)
      .then((result) => {
        if (alive) setBody(result);
      })
      .catch(() => {
        if (alive)
          setBody(<p role="alert">暂时无法读取，请到完整页面重试。</p>);
      });
    return () => {
      alive = false;
    };
  }, [view]);
  const [url, label] = {
    chart: ['/profile/view', '查看完整命盘'],
    reports: ['/report', '查看个人报告'],
    history: ['/history', '管理全部记录'],
    account: ['/account', '账户设置'],
  }[view];
  return (
    <Modal title={titles[view]} close={close}>
      {body ?? <p role="status">正在读取…</p>}
      <Link className="primary" href={url}>
        {label}
        <ArrowRight />
      </Link>
    </Modal>
  );
}
