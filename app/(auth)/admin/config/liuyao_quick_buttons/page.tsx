'use client';
import { displayLabel } from '@/app/lib/i18n/display';

import { t as localizedText } from '@/app/lib/i18n';

import { Button as UiButton, Card as UiCard, Input as UiInput, Modal as UiModal, Textarea as UiTextarea } from '@/app/components/ui';


import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { api, postJSON } from '@/app/lib/api';
import {
  ArrowLeft,
  Plus,
  X,
  Loader2,
  Zap,
  RefreshCw,
  GripVertical,
  ToggleLeft,
  ToggleRight,
  Trash2,
  Edit3,
  Save,
} from 'lucide-react';

type QuickButton = {
  label: string;
  prompt: string;
  order: number;
  active: boolean;
};

type ConfigData = {
  key: string;
  version: number;
  value_json: {
    items: QuickButton[];
  };
  updated_at?: string;
};

export default function LiuyaoQuickButtonsPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [buttons, setButtons] = useState<QuickButton[]>([]);
  const [version, setVersion] = useState(0);
  const [err, setErr] = useState<string | null>(null);
  const [hasChanges, setHasChanges] = useState(false);

  // 编辑状态
  const [showForm, setShowForm] = useState(false);
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [formData, setFormData] = useState({ label: '', prompt: '' });

  const getToken = useCallback(() => {
    return localStorage.getItem('auth_token');
  }, []);

  // 加载配置
  const loadConfig = useCallback(async () => {
    setLoading(true);
    setErr(null);
    try {
      const token = getToken();
      const resp = await fetch(api('/admin/config?key=liuyao_quick_buttons'), {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!resp.ok) {
        if (resp.status === 404) {
          // 配置不存在，使用默认值
          setButtons([]);
          setVersion(0);
          return;
        }
        throw new Error(localizedText('ui_d1d044826a45ef'));
      }
      const data: ConfigData = await resp.json();
      setButtons(data.value_json?.items || []);
      setVersion(data.version);
      setHasChanges(false);
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, [getToken]);

  useEffect(() => {
    try {
      const raw = sessionStorage.getItem('me');
      if (!raw) {
        router.push('/login?redirect=/admin/config/liuyao_quick_buttons');
        return;
      }
      const user = JSON.parse(raw);
      if (!user || !user.is_admin) {
        router.push('/login?redirect=/admin/config/liuyao_quick_buttons');
        return;
      }
    } catch {
      router.push('/login?redirect=/admin/config/liuyao_quick_buttons');
      return;
    }
    loadConfig();
  }, [router, loadConfig]);

  // 保存配置
  async function saveConfig() {
    setSaving(true);
    setErr(null);
    try {
      const token = getToken();
      await postJSON(api('/admin/config/save'), {
        key: 'liuyao_quick_buttons',
        value_json: { items: buttons },
        comment: '更新六爻快捷按钮配置',
      }, { headers: { Authorization: `Bearer ${token}` } });
      setHasChanges(false);
      await loadConfig();
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setSaving(false);
    }
  }

  // 打开添加表单
  function openAddForm() {
    setEditingIndex(null);
    setFormData({ label: '', prompt: '' });
    setShowForm(true);
  }

  // 打开编辑表单
  function openEditForm(index: number) {
    const btn = buttons[index];
    setEditingIndex(index);
    setFormData({ label: btn.label, prompt: btn.prompt });
    setShowForm(true);
  }

  // 保存按钮
  function handleSaveButton() {
    if (!formData.label.trim() || !formData.prompt.trim()) {
      setErr('标签和提示词不能为空');
      return;
    }

    const newButtons = [...buttons];
    if (editingIndex !== null) {
      newButtons[editingIndex] = {
        ...newButtons[editingIndex],
        label: formData.label,
        prompt: formData.prompt,
      };
    } else {
      newButtons.push({
        label: formData.label,
        prompt: formData.prompt,
        order: newButtons.length,
        active: true,
      });
    }
    setButtons(newButtons);
    setHasChanges(true);
    setShowForm(false);
  }

  // 切换启用状态
  function toggleActive(index: number) {
    const newButtons = [...buttons];
    newButtons[index] = { ...newButtons[index], active: !newButtons[index].active };
    setButtons(newButtons);
    setHasChanges(true);
  }

  // 删除按钮
  function deleteButton(index: number) {
    if (!confirm(localizedText('ui_f912a0ed1d70b2'))) return;
    const newButtons = buttons.filter((_, i) => i !== index);
    // 重新排序
    newButtons.forEach((btn, i) => { btn.order = i; });
    setButtons(newButtons);
    setHasChanges(true);
  }

  // 移动按钮
  function moveButton(index: number, direction: 'up' | 'down') {
    if (direction === 'up' && index === 0) return;
    if (direction === 'down' && index === buttons.length - 1) return;

    const newButtons = [...buttons];
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    [newButtons[index], newButtons[targetIndex]] = [newButtons[targetIndex], newButtons[index]];
    // 重新排序
    newButtons.forEach((btn, i) => { btn.order = i; });
    setButtons(newButtons);
    setHasChanges(true);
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
      <div className="max-w-4xl mx-auto">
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
            <div className="w-12 h-12 rounded-xl bg-[var(--color-gold)] flex items-center justify-center">
              <Zap className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-[var(--color-text-primary)]" style={{ fontFamily: 'var(--font-display)' }}>
                {localizedText('ui_7edef10909dc7a')}</h1>
              <p className="text-sm text-[var(--color-text-muted)]">
                {localizedText('ui_b29f3c6e531626')}{version} · {buttons.length} {localizedText('ui_bd5d6e6ebe2dc4')}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <UiButton variant="secondary" onClick={() => loadConfig()} className="btn btn-secondary p-2" title={localizedText('ui_aee88743413144')}>
              <RefreshCw className="w-5 h-5" />
            </UiButton>
            <UiButton variant="secondary" onClick={openAddForm} className="btn btn-secondary">
              <Plus className="w-5 h-5" />
              {localizedText('ui_adfb5a7a68e900')}</UiButton>
            <UiButton variant="primary"
              onClick={saveConfig}
              disabled={saving || !hasChanges}
              className="btn btn-primary"
            >
              {saving ? <Loader2 className="w-5 h-5 animate-spin" /> : <Save className="w-5 h-5" />}
              {localizedText('ui_a3030bf8f16dc6')}</UiButton>
          </div>
        </div>

        {/* Error */}
        {err && (
          <div className="mb-4 rounded-xl border border-[var(--color-primary)]/30 bg-[var(--color-primary)]/10 px-4 py-3 text-sm text-[var(--color-primary)]">
            {displayLabel(err)}
          </div>
        )}

        {/* Unsaved Changes Warning */}
        {hasChanges && (
          <div className="mb-4 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-600">
            {localizedText('ui_f31019cf6edc8c')}</div>
        )}

        {/* Form Modal */}
        {showForm && (
          <UiModal open bare onClose={() => setShowForm(false)} title={localizedText('ui_bb8e97f24c4ee9')} size="md">
            <UiCard className="card p-6 w-full max-w-md animate-scale-in">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-semibold text-[var(--color-text-primary)]">
                  {displayLabel(editingIndex !== null ? localizedText('ui_9fc1cee728ad26') : localizedText('ui_adfb5a7a68e900'))}
                </h2>
                <UiButton variant="plain" onClick={() => setShowForm(false)} className="text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)]">
                  <X className="w-5 h-5" />
                </UiButton>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-xs text-[var(--color-text-secondary)] mb-1.5">{localizedText('ui_35b920b1ff76ae')}</label>
                  <UiInput
                    className="input"
                    value={formData.label}
                    onChange={(e) => setFormData({ ...formData, label: e.target.value })}
                    placeholder={localizedText('ui_5193bc0f330b65')}
                  />
                </div>

                <div>
                  <label className="block text-xs text-[var(--color-text-secondary)] mb-1.5">{localizedText('ui_dce6894de80547')}</label>
                  <UiTextarea
                    className="input min-h-[120px]"
                    value={formData.prompt}
                    onChange={(e) => setFormData({ ...formData, prompt: e.target.value })}
                    placeholder={localizedText('ui_e4ee5ddd7a9790')}
                  />
                </div>
              </div>

              <div className="flex gap-3 mt-6">
                <UiButton variant="secondary" onClick={() => setShowForm(false)} className="flex-1 btn btn-secondary">
                  {localizedText('ui_2cd0f3be8738a8')}</UiButton>
                <UiButton variant="primary" onClick={handleSaveButton} className="flex-1 btn btn-primary">
                  {localizedText('ui_fac2a67ad87807')}</UiButton>
              </div>
            </UiCard>
          </UiModal>
        )}

        {/* Buttons List */}
        <UiCard className="card overflow-hidden">
          {buttons.length === 0 ? (
            <div className="py-12 text-center text-[var(--color-text-muted)]">
              {localizedText('ui_113a86e8a89f1c')}</div>
          ) : (
            <div className="divide-y divide-[var(--color-border)]">
              {buttons.map((btn, index) => (
                <div
                  key={index}
                  className={`p-4 flex items-start gap-4 ${!btn.active ? 'opacity-50' : ''}`}
                >
                  <div className="flex flex-col gap-1">
                    <UiButton variant="plain"
                      onClick={() => moveButton(index, 'up')}
                      disabled={index === 0}
                      className="p-1 text-[var(--color-text-hint)] hover:text-[var(--color-text-primary)] disabled:opacity-30"
                    >
                      <GripVertical className="w-4 h-4" />
                    </UiButton>
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-medium text-[var(--color-text-primary)]">{displayLabel(btn.label)}</span>
                      {!btn.active && (
                        <span className="px-2 py-0.5 text-xs rounded-full bg-yellow-500/20 text-yellow-600">{localizedText('ui_bc5a87a757a557')}</span>
                      )}
                    </div>
                    <p className="text-sm text-[var(--color-text-muted)] line-clamp-2">{displayLabel(btn.prompt)}</p>
                  </div>

                  <div className="flex items-center gap-1">
                    <UiButton variant="plain"
                      onClick={() => openEditForm(index)}
                      className="p-1.5 rounded-lg text-[var(--color-text-hint)] hover:text-[var(--color-gold)] hover:bg-[var(--color-bg-elevated)] transition-colors"
                      title={localizedText('ui_051836569928a9')}
                    >
                      <Edit3 className="w-4 h-4" />
                    </UiButton>
                    <UiButton variant="plain"
                      onClick={() => toggleActive(index)}
                      className="p-1.5 rounded-lg text-[var(--color-text-hint)] hover:text-[var(--color-gold)] hover:bg-[var(--color-bg-elevated)] transition-colors"
                      title={displayLabel(btn.active ? localizedText('ui_7df5c456c765e4') : localizedText('ui_f4f0ead1116b5b'))}
                    >
                      {btn.active ? <ToggleRight className="w-4 h-4" /> : <ToggleLeft className="w-4 h-4" />}
                    </UiButton>
                    <UiButton variant="plain"
                      onClick={() => deleteButton(index)}
                      className="p-1.5 rounded-lg text-[var(--color-text-hint)] hover:text-[var(--color-primary)] hover:bg-[var(--color-bg-elevated)] transition-colors"
                      title={localizedText('ui_2f9daa828907b9')}
                    >
                      <Trash2 className="w-4 h-4" />
                    </UiButton>
                  </div>
                </div>
              ))}
            </div>
          )}
        </UiCard>
      </div>
    </main>
  );
}
