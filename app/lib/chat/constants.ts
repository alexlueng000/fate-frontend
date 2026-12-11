import { t as localizedText, formatMessage as localizedFormat } from '@/app/lib/i18n';
export const SYSTEM_INTRO =
  localizedText('ui_8d9bcf11c3e3e5') +
  localizedText('ui_c5d1e057858794') +
  localizedText('ui_a27d36c7744a75') +
  localizedText('ui_03ec375d34e0db');


export type Msg = {
    role: 'user' | 'assistant';
    content: string;
    meta?: { kind?: 'intro' }; // ✅ 新增，可选
};