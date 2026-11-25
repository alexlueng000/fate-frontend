'use client';
import { useTranslations } from 'next-intl';
import { languageHeaders } from '../../i18n/config';
import { Button as UiButton, Input as UiInput, Select as UiSelect } from '@/app/components/ui';


import TimeCorrectionNotice from '@/app/components/chat/TimeCorrectionNotice';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { calculateDetailedPaipan } from '@/app/lib/bazi/calculator';
import { getWuxing, colorClasses, type Wuxing } from '@/app/components/WuXing';

type Gender = '男' | '女';
type Calendar = 'gregorian' | 'lunar';

type FourPillars = { year: string[]; month: string[]; day: string[]; hour: string[] };
type DayunItem = { age: number; start_year: number; pillar: string[] };
type Mingpan = import('@/app/lib/chat/types').TimeCorrectionInfo & { four_pillars: FourPillars; dayun: DayunItem[] };

const API_BASE = process.env.NEXT_PUBLIC_API_BASE;

export default function Page() {
  const t = useTranslations('Paipan');
  const router = useRouter();

  // 表单
  const [gender, setGender] = useState<Gender>('男');
  const [calendar, setCalendar] = useState<Calendar>('gregorian');
  const [birthDate, setBirthDate] = useState('');
  const [birthTime, setBirthTime] = useState('');
  const [birthplace, setBirthplace] = useState('');

  // 状态
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [birthdayAdjusted, setBirthdayAdjusted] = useState<string | null>(null);
  const [mingpan, setMingpan] = useState<Mingpan | null>(null);

  // 提交到后端进行排盘
  const onSubmit = async () => {
    setError(null);
    setLoading(true);
    try {
      // ✅ 如果配置了 NEXT_PUBLIC_API_BASE，就用它直连后端；
      // ✅ 否则默认走同域反代的 /api 前缀（Nginx -> 127.0.0.1:8000）
      const endpoint = API_BASE
        ? `${API_BASE}/bazi/calc_paipan`
        : `/api/bazi/calc_paipan`;

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...languageHeaders() },
        body: JSON.stringify({
          gender,
          calendar,
          birth_date: birthDate,
          birth_time: birthTime,
          birthplace,
          use_true_solar: true,
        }),
      });
      if (!res.ok) {
        const t = await res.text();
        throw new Error(t || `HTTP ${res.status}`);
      }
      const data = await res.json();
      if (data.error) throw new Error(String(data.error));
      setBirthdayAdjusted(data.birthday_adjusted || null);
      setMingpan(data.mingpan || null);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  };

  // 跳到 /chat：只存命盘，立刻跳转。/chat 页面会显示“正在解读中…”并调用 /chat/start
  const goChat = () => {
    if (!mingpan) {
      alert(t('missing'));
      return;
    }
    try {
      sessionStorage.setItem('paipan', JSON.stringify(mingpan));
      // 清掉旧的会话（可选，避免串会话）
      sessionStorage.removeItem('conversation_id');
      sessionStorage.removeItem('bootstrap_reply');
      router.push('/chat');
    } catch (e: unknown) {
      alert(e instanceof Error ? e.message : String(e));
    }
  };

  // 计算五行分布
  const calculateWuxingDistribution = () => {
    if (!mingpan) return null;
    const counts: Record<Wuxing, number> = { 木: 0, 火: 0, 土: 0, 金: 0, 水: 0 };
    const allChars = [
      ...mingpan.four_pillars.year,
      ...mingpan.four_pillars.month,
      ...mingpan.four_pillars.day,
      ...mingpan.four_pillars.hour,
    ];
    allChars.forEach(char => {
      const wx = getWuxing(char);
      if (wx) counts[wx]++;
    });
    const total = Object.values(counts).reduce((a, b) => a + b, 0);
    return Object.entries(counts).map(([name, count]) => ({
      name: name as Wuxing,
      count,
      percent: total > 0 ? Math.round((count / total) * 100) : 0,
    }));
  };

  const wuxingData = calculateWuxingDistribution();
  const detailedPaipan = mingpan ? calculateDetailedPaipan(mingpan) : null;

  return (
    <main className="reading-workspace min-h-full px-4 py-8 sm:p-10">
      <div className="mx-auto w-full max-w-5xl space-y-6">

        {/* ===== 信息输入表单 ===== */}
        <div className="ink-card rounded-3xl bg-[var(--color-bg-elevated)] p-6 shadow border border-[var(--color-border)]">
          <h2 className="text-lg font-semibold text-stone-800">{t('basics')}</h2>
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="text-sm text-stone-600">{t('gender')}</label>
              <UiSelect
                value={gender}
                onChange={(e) => setGender(e.target.value as Gender)}
                className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2 text-sm
                          text-[var(--color-text-primary)] bg-[var(--color-bg-elevated)] placeholder-stone-500"
              >
                <option value="男">{t('male')}</option>
                <option value="女">{t('female')}</option>
              </UiSelect>
            </div>

            <div>
              <label className="text-sm text-stone-600">{t('calendar')}</label>
              <UiSelect
                value={calendar}
                onChange={(e) => setCalendar(e.target.value as Calendar)}
                className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2 text-sm
                          text-[var(--color-text-primary)] bg-[var(--color-bg-elevated)] placeholder-stone-500"
              >
                <option value="gregorian">{t('solar')}</option>
                <option value="lunar">{t('lunar')}</option>
              </UiSelect>
            </div>

            <div>
              <label className="text-sm text-stone-600">{t('birthDate')}</label>
              <UiInput
                type="date"
                value={birthDate}
                onChange={(e) => setBirthDate(e.target.value)}
                className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2 text-sm
                          text-[var(--color-text-primary)] bg-[var(--color-bg-elevated)] placeholder-stone-500"
              />
            </div>

            <div>
              <label className="text-sm text-stone-600">{t('birthTime')}</label>
              <UiInput
                type="time"
                value={birthTime}
                onChange={(e) => setBirthTime(e.target.value)}
                className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2 text-sm
                          text-[var(--color-text-primary)] bg-[var(--color-bg-elevated)] placeholder-stone-500"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="text-sm text-stone-600">{t('birthplace')}</label>
              <UiInput
                type="text"
                value={birthplace}
                onChange={(e) => setBirthplace(e.target.value)}
                placeholder={t('placeholder')}
                className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2 text-sm
                          text-[var(--color-text-primary)] bg-[var(--color-bg-elevated)] placeholder-stone-500"
              />
            </div>
          </div>
          <div className="mt-6 flex justify-start">
            <UiButton variant="plain"
              onClick={onSubmit}
              disabled={loading || !birthDate || !birthTime || !birthplace}
              className="rounded-xl bg-rose-600 px-5 py-2 text-sm font-medium text-white
                        shadow hover:bg-rose-700 disabled:bg-rose-300 disabled:cursor-not-allowed"
            >
              {loading ? t('calculating') : t('calculate')}
            </UiButton>
          </div>
        </div>


        {error && <p role="alert" className="text-sm text-red-700">{error}</p>}

        {/* ===== 命理分析报告标题 ===== */}
        {mingpan && (
          <div className="text-center space-y-3">
            <h1 className="text-3xl font-bold text-stone-800">{t('report')}</h1>
            <div className="text-sm text-stone-600">
              {gender} | {birthDate} {birthTime} | {birthplace}
            </div>
            {birthdayAdjusted && <p className="text-sm text-stone-600">{t('adjusted', { time: birthdayAdjusted })}</p>}
            <div className="h-px w-24 mx-auto bg-gradient-to-r from-transparent via-stone-400 to-transparent" />
          </div>
        )}

        <TimeCorrectionNotice info={mingpan} />

        {/* ===== 四柱命盘卡片 ===== */}
        <div className="ink-card rounded-3xl bg-[var(--color-bg-elevated)] shadow-[var(--shadow-sm)] border border-[var(--color-border)]">
          <div className="flex items-center justify-between px-6 py-5 border-b border-stone-100">
            <h2 className="text-lg font-semibold text-[var(--color-primary)]">{t('detail')}</h2>
            <UiButton variant="plain"
              type="button"
              onClick={goChat}
              disabled={!mingpan}
              className="rounded-full bg-[var(--color-primary)] px-4 py-2 text-sm font-medium text-white hover:bg-[#8c2b2b] disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              title={!mingpan ? t('calculateFirst') : t('openChat')}
            >
              {t('consult')}
            </UiButton>
          </div>

          <div className="px-6 py-6">
            {mingpan && detailedPaipan ? (
              // 详细视图 - 详细排盘表
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-stone-200 bg-stone-50">
                      <th className="px-4 py-3 text-left text-xs font-semibold text-stone-600">{t('item')}</th>
                      <th className="px-4 py-3 text-center text-xs font-semibold text-stone-600">{t('year')}</th>
                      <th className="px-4 py-3 text-center text-xs font-semibold text-stone-600">{t('month')}</th>
                      <th className="px-4 py-3 text-center text-xs font-semibold text-amber-700 bg-amber-50">{t('day')}</th>
                      <th className="px-4 py-3 text-center text-xs font-semibold text-stone-600">{t('hour')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {/* 天干 */}
                    <tr className="border-b border-stone-100">
                      <td className="px-4 py-3 text-xs font-medium text-stone-700">{t('stems')}</td>
                      {[
                        detailedPaipan.four_pillars.year[0],
                        detailedPaipan.four_pillars.month[0],
                        detailedPaipan.four_pillars.day[0],
                        detailedPaipan.four_pillars.hour[0],
                      ].map((gan, idx) => {
                        const wx = getWuxing(gan);
                        return (
                          <td key={idx} className={`px-4 py-3 text-center ${idx === 2 ? 'bg-amber-50/30' : ''}`}>
                            <span className={`text-xl font-serif font-bold ${wx ? colorClasses(wx, 'text') : 'text-stone-800'}`}>
                              {gan}
                            </span>
                          </td>
                        );
                      })}
                    </tr>

                    {/* 地支 */}
                    <tr className="border-b border-stone-100">
                      <td className="px-4 py-3 text-xs font-medium text-stone-700">{t('branches')}</td>
                      {[
                        detailedPaipan.four_pillars.year[1],
                        detailedPaipan.four_pillars.month[1],
                        detailedPaipan.four_pillars.day[1],
                        detailedPaipan.four_pillars.hour[1],
                      ].map((zhi, idx) => {
                        const wx = getWuxing(zhi);
                        return (
                          <td key={idx} className={`px-4 py-3 text-center ${idx === 2 ? 'bg-amber-50/30' : ''}`}>
                            <span className={`text-xl font-serif font-bold ${wx ? colorClasses(wx, 'text') : 'text-stone-800'}`}>
                              {zhi}
                            </span>
                          </td>
                        );
                      })}
                    </tr>

                    {/* 藏干 */}
                    <tr className="border-b border-stone-100">
                      <td className="px-4 py-3 text-xs font-medium text-stone-700">{t('hidden')}</td>
                      {[
                        detailedPaipan.cang_gan.year,
                        detailedPaipan.cang_gan.month,
                        detailedPaipan.cang_gan.day,
                        detailedPaipan.cang_gan.hour,
                      ].map((cangGanList, idx) => (
                        <td key={idx} className={`px-4 py-3 text-center text-xs ${idx === 2 ? 'bg-amber-50/30' : ''}`}>
                          {cangGanList.map((gan, i) => {
                            const wx = getWuxing(gan);
                            return (
                              <span key={i} className={`font-serif ${wx ? colorClasses(wx, 'text') : 'text-stone-800'}`}>
                                {gan}
                                {wx && `(${wx})`}
                                {i < cangGanList.length - 1 ? ' ' : ''}
                              </span>
                            );
                          })}
                        </td>
                      ))}
                    </tr>

                    {/* 十神（天干）*/}
                    <tr className="border-b border-stone-100">
                      <td className="px-4 py-3 text-xs font-medium text-stone-700">{t('stemGods')}</td>
                      <td className="px-4 py-3 text-center text-xs text-stone-800">{detailedPaipan.shi_shen_gan.year}</td>
                      <td className="px-4 py-3 text-center text-xs text-stone-800">{detailedPaipan.shi_shen_gan.month}</td>
                      <td className="px-4 py-3 text-center text-xs text-stone-800 bg-amber-50/30">{detailedPaipan.shi_shen_gan.day}</td>
                      <td className="px-4 py-3 text-center text-xs text-stone-800">{detailedPaipan.shi_shen_gan.hour}</td>
                    </tr>

                    {/* 十神（地支）*/}
                    <tr className="border-b border-stone-100">
                      <td className="px-4 py-3 text-xs font-medium text-stone-700">{t('branchGods')}</td>
                      <td className="px-4 py-3 text-center text-xs text-stone-800">{detailedPaipan.shi_shen_zhi.year}</td>
                      <td className="px-4 py-3 text-center text-xs text-stone-800">{detailedPaipan.shi_shen_zhi.month}</td>
                      <td className="px-4 py-3 text-center text-xs text-stone-800 bg-amber-50/30">{detailedPaipan.shi_shen_zhi.day}</td>
                      <td className="px-4 py-3 text-center text-xs text-stone-800">{detailedPaipan.shi_shen_zhi.hour}</td>
                    </tr>

                    {/* 十二长生 */}
                    <tr className="border-b border-stone-100">
                      <td className="px-4 py-3 text-xs font-medium text-stone-700">{t('stages')}</td>
                      <td className="px-4 py-3 text-center text-xs text-stone-800">{detailedPaipan.chang_sheng.year}</td>
                      <td className="px-4 py-3 text-center text-xs text-stone-800">{detailedPaipan.chang_sheng.month}</td>
                      <td className="px-4 py-3 text-center text-xs text-stone-800 bg-amber-50/30">{detailedPaipan.chang_sheng.day}</td>
                      <td className="px-4 py-3 text-center text-xs text-stone-800">{detailedPaipan.chang_sheng.hour}</td>
                    </tr>

                    {/* 纳音 */}
                    <tr className="border-b border-stone-100">
                      <td className="px-4 py-3 text-xs font-medium text-stone-700">{t('nayin')}</td>
                      <td className="px-4 py-3 text-center text-xs text-stone-800">{detailedPaipan.na_yin.year}</td>
                      <td className="px-4 py-3 text-center text-xs text-stone-800">{detailedPaipan.na_yin.month}</td>
                      <td className="px-4 py-3 text-center text-xs text-stone-800 bg-amber-50/30">{detailedPaipan.na_yin.day}</td>
                      <td className="px-4 py-3 text-center text-xs text-stone-800">{detailedPaipan.na_yin.hour}</td>
                    </tr>

                    {/* 空亡 */}
                    <tr>
                      <td className="px-4 py-3 text-xs font-medium text-stone-700">{t('void')}</td>
                      <td colSpan={4} className="px-4 py-3 text-center text-xs text-stone-800">
                        {detailedPaipan.xun_kong || t('none')}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="text-center py-8 text-stone-500">{t('empty')}</div>
            )}
          </div>
        </div>

        {/* ===== 五行平衡 ===== */}
        {wuxingData && (
          <div className="ink-card rounded-3xl bg-[var(--color-bg-elevated)] shadow-[var(--shadow-sm)] border border-[var(--color-border)] p-6">
            <h2 className="text-lg font-semibold text-[var(--color-primary)] mb-4">{t('balance')}</h2>
            <div className="space-y-3">
              {wuxingData.map(({ name, percent }) => (
                <div key={name} className="space-y-1">
                  <div className="flex items-center justify-between text-sm">
                    <span className={`font-semibold ${colorClasses(name, 'text')}`}>{name}</span>
                    <span className="text-stone-600">{percent}%</span>
                  </div>
                  <div className="h-3 w-full bg-stone-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full transition-all duration-500 ${colorClasses(name, 'text').replace('text-', 'bg-')}`}
                      style={{ width: `${percent}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
            <p className="text-xs text-stone-500 mt-4">{t('distribution')}</p>
          </div>
        )}
        {/* ===== 大运 ===== */}
        {mingpan && (
          <div className="ink-card rounded-3xl bg-[var(--color-bg-elevated)] shadow-[var(--shadow-sm)] border border-[var(--color-border)] p-6">
            <h2 className="text-lg font-semibold text-[var(--color-primary)] mb-4">{t('luck')}</h2>
            <div className="flex flex-wrap gap-3">
              {mingpan.dayun.slice(0, 10).map((d, i) => {
                const ganWuxing = getWuxing(d.pillar[0]);
                const zhiWuxing = getWuxing(d.pillar[1]);
                return (
                  <div
                    key={i}
                    className="flex flex-col items-center gap-2 rounded-2xl bg-stone-50 border border-stone-200 px-4 py-3 min-w-[90px]"
                  >
                    <div className="flex items-center gap-1">
                      <span className={`text-xl font-serif font-bold ${ganWuxing ? colorClasses(ganWuxing, 'text') : 'text-stone-800'}`}>
                        {d.pillar[0]}
                      </span>
                      <span className={`text-xl font-serif font-bold ${zhiWuxing ? colorClasses(zhiWuxing, 'text') : 'text-stone-800'}`}>
                        {d.pillar[1]}
                      </span>
                    </div>
                    <div className="text-xs text-stone-500 font-sans">{t('age', { age: d.age })}</div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

      </div>
    </main>
  );
}
