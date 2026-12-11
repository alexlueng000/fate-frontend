'use client';
import { displayLabel } from '@/app/lib/i18n/display';

import { t as localizedText } from '@/app/lib/i18n';

import { Button as UiButton, Card as UiCard, ChoiceInput as UiChoiceInput, Input as UiInput, Modal as UiModal, Select as UiSelect } from '@/app/components/ui';


import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { api, postJSON, putJSON } from '@/app/lib/api';
import {
  ArrowLeft,
  Plus,
  X,
  Loader2,
  Shield,
  RefreshCw,
  ToggleLeft,
  ToggleRight,
  Trash2,
  Edit3,
  Search,
  Eraser,
} from 'lucide-react';

type SensitiveWord = {
  id: number;
  word: string;
  replacement: string;
  category: string;
  is_regex: boolean;
  priority: number;
  status: number;
  note: string | null;
  created_at: string;
  updated_at: string;
};

type ListResponse = {
  items: SensitiveWord[];
  total: number;
  limit: number;
  offset: number;
};

const CATEGORIES = [
  { value: 'general', label: localizedText('ui_835b700e028c9b') },
  { value: '术语', label: localizedText('ui_0372671e56ac80') },
  { value: '迷信', label: localizedText('ui_2afb1ef5781cd4') },
  { value: '确定性', label: localizedText('ui_528f428a529358') },
  { value: '冲突', label: localizedText('ui_45fb956103636e') },
  { value: '功利', label: localizedText('ui_5e01e7601c064a') },
];

export default function SensitiveWordsPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [words, setWords] = useState<SensitiveWord[]>([]);
  const [total, setTotal] = useState(0);
  const [statusFilter, setStatusFilter] = useState<number | null>(null);
  const [categoryFilter, setCategoryFilter] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  // 表单状态
  const [showForm, setShowForm] = useState(false);
  const [editingWord, setEditingWord] = useState<SensitiveWord | null>(null);
  const [formData, setFormData] = useState({
    word: '',
    replacement: '',
    category: 'general',
    is_regex: false,
    priority: 0,
    note: '',
  });
  const [saving, setSaving] = useState(false);

  // 操作状态
  const [operating, setOperating] = useState<number | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const getToken = useCallback(() => {
    return localStorage.getItem('auth_token');
  }, []);

  // 加载敏感词列表
  const loadWords = useCallback(async () => {
    setLoading(true);
    setErr(null);
    try {
      const token = getToken();
      const params = new URLSearchParams();
      if (statusFilter !== null) params.set('status', String(statusFilter));
      if (categoryFilter) params.set('category', categoryFilter);
      if (searchQuery) params.set('search', searchQuery);
      params.set('limit', '200');

      const resp = await fetch(api(`/admin/sensitive-words?${params}`), {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!resp.ok) throw new Error(localizedText('ui_d1d044826a45ef'));
      const data: ListResponse = await resp.json();
      setWords(data.items);
      setTotal(data.total);
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, [statusFilter, categoryFilter, searchQuery, getToken]);

  useEffect(() => {
    try {
      const raw = sessionStorage.getItem('me');
      if (!raw) {
        router.push('/login?redirect=/admin/sensitive-words');
        return;
      }
      const user = JSON.parse(raw);
      if (!user || !user.is_admin) {
        router.push('/login?redirect=/admin/sensitive-words');
        return;
      }
    } catch {
      router.push('/login?redirect=/admin/sensitive-words');
      return;
    }
    loadWords();
  }, [router, loadWords]);

  // 打开创建表单
  function openCreateForm() {
    setEditingWord(null);
    setFormData({
      word: '',
      replacement: '',
      category: 'general',
      is_regex: false,
      priority: 0,
      note: '',
    });
    setShowForm(true);
  }

  // 打开编辑表单
  function openEditForm(word: SensitiveWord) {
    setEditingWord(word);
    setFormData({
      word: word.word,
      replacement: word.replacement,
      category: word.category,
      is_regex: word.is_regex,
      priority: word.priority,
      note: word.note || '',
    });
    setShowForm(true);
  }

  // 保存敏感词
  async function handleSave() {
    if (!formData.word.trim() || !formData.replacement.trim()) {
      setErr('敏感词和替换词不能为空');
      return;
    }
    setSaving(true);
    setErr(null);
    try {
      const token = getToken();
      if (editingWord) {
        await putJSON(api(`/admin/sensitive-words/${editingWord.id}`), formData, {
          headers: { Authorization: `Bearer ${token}` },
        });
      } else {
        await postJSON(api('/admin/sensitive-words'), formData, {
          headers: { Authorization: `Bearer ${token}` },
        });
      }
      setShowForm(false);
      loadWords();
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setSaving(false);
    }
  }

  // 切换状态
  async function toggleStatus(id: number, currentStatus: number) {
    setOperating(id);
    try {
      const token = getToken();
      const action = currentStatus === 1 ? 'disable' : 'enable';
      const resp = await fetch(api(`/admin/sensitive-words/${id}/${action}`), {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!resp.ok) throw new Error(localizedText('ui_0c3b4cf7aa259e'));
      loadWords();
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setOperating(null);
    }
  }

  // 删除敏感词
  async function deleteWord(id: number) {
    if (!confirm(localizedText('ui_4ef46d865fbae7'))) return;
    setOperating(id);
    try {
      const token = getToken();
      const resp = await fetch(api(`/admin/sensitive-words/${id}`), {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!resp.ok) throw new Error(localizedText('ui_c228558cf257fc'));
      loadWords();
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setOperating(null);
    }
  }

  // 清除缓存
  async function clearCache() {
    try {
      const token = getToken();
      const resp = await fetch(api('/admin/sensitive-words/clear-cache'), {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!resp.ok) throw new Error(localizedText('ui_2c87c7a36a1346'));
      alert(localizedText('ui_7eb9475bcc6b11'));
    } catch (e) {
      setErr((e as Error).message);
    }
  }

  // 状态标签
  function StatusBadge({ status }: { status: number }) {
    if (status === 1) return <span className="px-2 py-0.5 text-xs rounded-full bg-green-500/20 text-green-400">{localizedText('ui_f4f0ead1116b5b')}</span>;
    return <span className="px-2 py-0.5 text-xs rounded-full bg-yellow-500/20 text-yellow-400">{localizedText('ui_7df5c456c765e4')}</span>;
  }

  // 加载中
  if (loading) {
    return (
      <main className="min-h-screen flex items-center justify-center">
        <div className="w-8 h-8 rounded-full border-2 border-[var(--color-gold)] border-t-transparent animate-spin" />
      </main>
    );
  }

  return (
    <main className="min-h-full pt-8 pb-8 px-4">
      <div className="max-w-6xl mx-auto">
        {/* Back Link */}
        <Link
          href="/admin"
          className="inline-flex items-center gap-2 text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)] transition-colors mb-6"
        >
          <ArrowLeft className="w-4 h-4" />
          {localizedText('ui_cc11b6991e2855')}</Link>

        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-amber-500 flex items-center justify-center">
              <Shield className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-[var(--color-text-primary)]" style={{ fontFamily: 'var(--font-display)' }}>
                {localizedText('ui_d0a9c0a0ebbee8')}</h1>
              <p className="text-sm text-[var(--color-text-muted)]">{localizedText('ui_2428420e407fe2')}{total} {localizedText('ui_02268f0134a291')}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <UiButton variant="secondary" onClick={clearCache} className="btn btn-secondary p-2" title={localizedText('ui_9a816c6580eff8')}>
              <Eraser className="w-5 h-5" />
            </UiButton>
            <UiButton variant="secondary" onClick={() => loadWords()} className="btn btn-secondary p-2" title={localizedText('ui_aee88743413144')}>
              <RefreshCw className="w-5 h-5" />
            </UiButton>
            <UiButton variant="primary" onClick={openCreateForm} className="btn btn-primary">
              <Plus className="w-5 h-5" />
              {localizedText('ui_19e96eff611f49')}</UiButton>
          </div>
        </div>

        {/* Error */}
        {err && (
          <div className="mb-4 rounded-xl border border-[var(--color-primary)]/30 bg-[var(--color-primary)]/10 px-4 py-3 text-sm text-[var(--color-primary)]">
            {displayLabel(err)}
          </div>
        )}

        {/* Form Modal */}
        {showForm && (
          <UiModal open bare onClose={() => setShowForm(false)} title={localizedText('ui_f5ac079cb4091d')} size="md">
            <UiCard className="card p-6 w-full max-w-md animate-scale-in">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-semibold text-[var(--color-text-primary)]">
                  {displayLabel(editingWord ? localizedText('ui_f5ac079cb4091d') : localizedText('ui_19e96eff611f49'))}
                </h2>
                <UiButton variant="plain" onClick={() => setShowForm(false)} className="text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)]">
                  <X className="w-5 h-5" />
                </UiButton>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-xs text-[var(--color-text-secondary)] mb-1.5">{localizedText('ui_53b309a50f602e')}</label>
                  <UiInput
                    className="input"
                    value={formData.word}
                    onChange={(e) => setFormData({ ...formData, word: e.target.value })}
                    placeholder={localizedText('ui_2000ef9aff340f')}
                  />
                </div>

                <div>
                  <label className="block text-xs text-[var(--color-text-secondary)] mb-1.5">{localizedText('ui_14d89dd4cae37f')}</label>
                  <UiInput
                    className="input"
                    value={formData.replacement}
                    onChange={(e) => setFormData({ ...formData, replacement: e.target.value })}
                    placeholder={localizedText('ui_0e1d94efb12c45')}
                  />
                </div>

                <div>
                  <label className="block text-xs text-[var(--color-text-secondary)] mb-1.5">{localizedText('ui_515559957fd3ac')}</label>
                  <UiSelect
                    className="input"
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                  >
                    {CATEGORIES.map((cat) => (
                      <option key={cat.value} value={cat.value}>{displayLabel(cat.label)}</option>
                    ))}
                  </UiSelect>
                </div>

                <div>
                  <label className="block text-xs text-[var(--color-text-secondary)] mb-1.5">{localizedText('ui_565d64601d4d17')}</label>
                  <UiInput
                    type="number"
                    className="input"
                    value={formData.priority}
                    onChange={(e) => setFormData({ ...formData, priority: parseInt(e.target.value) || 0 })}
                    min={0}
                  />
                  <p className="text-xs text-[var(--color-text-hint)] mt-1">{localizedText('ui_bb649912d221dc')}</p>
                </div>

                <div className="flex items-center gap-2">
                  <UiChoiceInput
                    type="checkbox"
                    id="is_regex"
                    checked={formData.is_regex}
                    onChange={(e) => setFormData({ ...formData, is_regex: e.target.checked })}
                    className="w-4 h-4"
                  />
                  <label htmlFor="is_regex" className="text-sm text-[var(--color-text-secondary)]">{localizedText('ui_7b1e7037f86f8c')}</label>
                </div>

                <div>
                  <label className="block text-xs text-[var(--color-text-secondary)] mb-1.5">{localizedText('ui_daede9881787ab')}</label>
                  <UiInput
                    className="input"
                    value={formData.note}
                    onChange={(e) => setFormData({ ...formData, note: e.target.value })}
                    placeholder={localizedText('ui_4050a88a6eadbb')}
                  />
                </div>
              </div>

              <div className="flex gap-3 mt-6">
                <UiButton variant="secondary" onClick={() => setShowForm(false)} className="flex-1 btn btn-secondary">
                  {localizedText('ui_2cd0f3be8738a8')}</UiButton>
                <UiButton variant="primary" onClick={handleSave} disabled={saving} className="flex-1 btn btn-primary">
                  {saving ? <Loader2 className="w-5 h-5 animate-spin" /> : localizedText('ui_a3030bf8f16dc6')}
                </UiButton>
              </div>
            </UiCard>
          </UiModal>
        )}

        {/* Filters */}
        <div className="flex flex-wrap gap-2 mb-4">
          {/* Status Filter */}
          <div className="flex gap-1">
            <UiButton variant="plain"
              onClick={() => setStatusFilter(null)}
              className={`px-3 py-1.5 rounded-lg text-sm transition-colors ${statusFilter === null ? 'bg-[var(--color-gold)] text-white' : 'bg-[var(--color-bg-elevated)] text-[var(--color-text-secondary)] hover:bg-[var(--color-bg-elevated)]/80'}`}
            >
              {localizedText('ui_5c55a67935af8f')}</UiButton>
            <UiButton variant="plain"
              onClick={() => setStatusFilter(1)}
              className={`px-3 py-1.5 rounded-lg text-sm transition-colors ${statusFilter === 1 ? 'bg-green-500 text-white' : 'bg-[var(--color-bg-elevated)] text-[var(--color-text-secondary)] hover:bg-[var(--color-bg-elevated)]/80'}`}
            >
              {localizedText('ui_f4f0ead1116b5b')}</UiButton>
            <UiButton variant="plain"
              onClick={() => setStatusFilter(0)}
              className={`px-3 py-1.5 rounded-lg text-sm transition-colors ${statusFilter === 0 ? 'bg-yellow-500 text-white' : 'bg-[var(--color-bg-elevated)] text-[var(--color-text-secondary)] hover:bg-[var(--color-bg-elevated)]/80'}`}
            >
              {localizedText('ui_7df5c456c765e4')}</UiButton>
          </div>

          {/* Category Filter */}
          <UiSelect
            value={categoryFilter || ''}
            onChange={(e) => setCategoryFilter(e.target.value || null)}
            className="px-3 py-1.5 rounded-lg text-sm bg-[var(--color-bg-elevated)] text-[var(--color-text-secondary)] border-none"
          >
            <option value="">{localizedText('ui_a1054434857f0a')}</option>
            {CATEGORIES.map((cat) => (
              <option key={cat.value} value={cat.value}>{displayLabel(cat.label)}</option>
            ))}
          </UiSelect>

          {/* Search */}
          <div className="flex-1 min-w-[200px] relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--color-text-hint)]" />
            <UiInput
              type="text"
              placeholder={localizedText('ui_4ea317831b1aad')}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 rounded-lg text-sm bg-[var(--color-bg-elevated)] text-[var(--color-text-primary)] border-none"
            />
          </div>
        </div>

        {/* Words List */}
        <UiCard className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-[var(--color-border)]">
                  <th className="text-left py-3 px-4 text-xs font-medium text-[var(--color-text-muted)]">{localizedText('ui_30083b23a54cb3')}</th>
                  <th className="text-left py-3 px-4 text-xs font-medium text-[var(--color-text-muted)]">{localizedText('ui_0be6a33644a67b')}</th>
                  <th className="text-left py-3 px-4 text-xs font-medium text-[var(--color-text-muted)]">{localizedText('ui_515559957fd3ac')}</th>
                  <th className="text-left py-3 px-4 text-xs font-medium text-[var(--color-text-muted)]">{localizedText('ui_565d64601d4d17')}</th>
                  <th className="text-left py-3 px-4 text-xs font-medium text-[var(--color-text-muted)]">{localizedText('ui_6320b4a8722a85')}</th>
                  <th className="text-right py-3 px-4 text-xs font-medium text-[var(--color-text-muted)]">{localizedText('ui_ed31fbb483ee1b')}</th>
                </tr>
              </thead>
              <tbody>
                {words.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-[var(--color-text-muted)]">
                      {localizedText('ui_38d13e4c5e0b70')}</td>
                  </tr>
                ) : (
                  words.map((word) => (
                    <tr key={word.id} className="border-b border-[var(--color-border)] last:border-b-0 hover:bg-[var(--color-bg-elevated)]/50">
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2">
                          <span className="text-sm text-[var(--color-text-primary)]">{displayLabel(word.word)}</span>
                          {word.is_regex && (
                            <span className="px-1.5 py-0.5 text-xs rounded bg-purple-500/20 text-purple-400">{localizedText('ui_75b304aa942099')}</span>
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <span className="text-sm text-[var(--color-text-secondary)]">{displayLabel(word.replacement)}</span>
                      </td>
                      <td className="py-3 px-4">
                        <span className="text-xs text-[var(--color-text-muted)]">
                          {displayLabel(CATEGORIES.find(c => c.value === word.category)?.label || word.category)}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <span className="text-sm text-[var(--color-text-muted)]">{word.priority}</span>
                      </td>
                      <td className="py-3 px-4">
                        <StatusBadge status={word.status} />
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center justify-end gap-1">
                          {operating === word.id ? (
                            <Loader2 className="w-4 h-4 animate-spin text-[var(--color-text-hint)]" />
                          ) : (
                            <>
                              <UiButton variant="plain"
                                onClick={() => openEditForm(word)}
                                className="p-1.5 rounded-lg text-[var(--color-text-hint)] hover:text-[var(--color-gold)] hover:bg-[var(--color-bg-elevated)] transition-colors"
                                title={localizedText('ui_051836569928a9')}
                              >
                                <Edit3 className="w-4 h-4" />
                              </UiButton>
                              <UiButton variant="plain"
                                onClick={() => toggleStatus(word.id, word.status)}
                                className="p-1.5 rounded-lg text-[var(--color-text-hint)] hover:text-[var(--color-gold)] hover:bg-[var(--color-bg-elevated)] transition-colors"
                                title={displayLabel(word.status === 1 ? localizedText('ui_7df5c456c765e4') : localizedText('ui_f4f0ead1116b5b'))}
                              >
                                {word.status === 1 ? <ToggleRight className="w-4 h-4" /> : <ToggleLeft className="w-4 h-4" />}
                              </UiButton>
                              <UiButton variant="plain"
                                onClick={() => deleteWord(word.id)}
                                className="p-1.5 rounded-lg text-[var(--color-text-hint)] hover:text-[var(--color-primary)] hover:bg-[var(--color-bg-elevated)] transition-colors"
                                title={localizedText('ui_2f9daa828907b9')}
                              >
                                <Trash2 className="w-4 h-4" />
                              </UiButton>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </UiCard>
      </div>
    </main>
  );
}
