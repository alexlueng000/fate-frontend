import { t as localizedText } from '@/app/lib/i18n';
export type Msg = {
  role: 'user' | 'assistant';
  content: string;
  streaming?: boolean; // 新增（可选）
  meta?: {
    kind?: string;  // 改为可选
    messageId?: number;  // 关联后端消息ID，用于评价功能
  };
  userRating?: {  // 当前用户的评价状态
    ratingType: 'up' | 'down';
    reason?: string;
  };
  simplify?: {
    status: 'idle' | 'loading' | 'done' | 'error';
    content: string;
    expanded: boolean;
    error?: string;
  };
  suggestedQuestions?: string[]; // 推荐问题
};
export type FourPillars = { year: string[]; month: string[]; day: string[]; hour: string[] };
export type DayunItem = { age: number; start_year: number; pillar: string[] };
export type TimeCorrectionInfo = {
  solar_date?: string;
  birth_context?: {
    leap_month?: boolean;
    equation_seconds?: number;
    label: string; timezone: string; longitude: number; local_time: string;
    offset_seconds: number; dst_seconds: number; correction_seconds: number;
  };
  time_correction_method?: string;
  warnings?: string[];
  calculation_version?: string;
};
export type Paipan = TimeCorrectionInfo & { four_pillars: FourPillars; dayun: DayunItem[] };
export type Wuxing = '木' | '火' | '土' | '金' | '水';

export const QUICK_BUTTONS: Array<{ label: string; prompt: string }> = [
  { label: localizedText('ui_875b2e03ff3511'), prompt: '请基于当前命盘，用白话总结我的三个优势、两个容易卡住的地方，并给出可以自我验证的问题。不要使用确定性断言。' },
  { label: localizedText('ui_f1eb5886421b6b'), prompt: '请基于当前命盘分析我更适合的工作方式和职业方向。先给结论，再说明依据，并引导我补充当前行业、经验和选择难点。' },
  { label: localizedText('ui_39463e7bd4473a'), prompt: '请基于当前命盘指出我最近最值得关注的一个主题，用传统文化参考的方式表达，并说明这只是观察视角，不替我做决定。' },
  { label: localizedText('ui_6e6e369cbfff0a'), prompt: '请把当前命盘中的专业术语翻译成通俗语言，先解释“这与我有什么关系”，再补充必要的术语依据。' },
  { label: localizedText('ui_79099e6d899e9f'), prompt: '请把当前命盘分析转成一个温和、可执行的行动建议清单，包含本周可以做的一件小事和需要避免的一个误区。' },
];

/** 轻量 Markdown 归一化 */
// 处理由模型产生的"连在一行的 ###/#### 标题、尾部多余 #、缺空行、列表粘连"等问题
export function normalizeMarkdown(md: string): string {
  if (!md) return "";
  md = md.replace(/\r\n?/g, "\n").replace(/\u00A0|\u3000/g, " ");

  // 统一全角井号为半角
  md = md.replace(/［/g, "[").replace(/］/g, "]").replace(/＃/g, "#");

  const parts = md.split(/(```[\s\S]*?```)/g);
  const cjkOrWord = "[\\u4e00-\\u9fa5A-Za-z0-9]";

  const fixed = parts.map((seg) => {
    if (/^```/.test(seg)) return seg;

    let s = seg;

    // ===== 保留所有 markdown 格式（粗体、斜体等）=====
    // 不再移除 **粗体**、__粗体__、*斜体*、_斜体_ 等格式

    // —— 标题规范化 —— //
    // 0) 只处理特定的已知标题后紧跟内容的情况（无论有无空格）
    const knownTitles = [
      '八字命盘总览', '性格亮点与潜能', '能量平衡与适合方向',
      '能量调候与注意事项', '能量辅助建议', '总体运势',
      '事业发展', '财运分析', '感情婚姻', '健康提示'
    ];
    for (const title of knownTitles) {
      const re = new RegExp(`^(#{3,4}\\s+${title})\\s*(?=[\\u4e00-\\u9fff])`, 'gm');
      s = s.replace(re, '$1\n\n');
    }
    // 通用处理：标题后有空格再跟中文内容的情况
    s = s.replace(/^(#{3,4}\s+[\u4e00-\u9fff\w]{2,15})\s+(?=[\u4e00-\u9fff])/gm, "$1\n\n");

    // A) 去除标题行前导空格：  "   ### 标题" -> "### 标题"
    s = s.replace(/^[ \t]+(#{1,6})(?=\s|\S)/gm, "$1");

    // B) 把 5 级及以上压为 4 级；1–2 级提升为 3 级（行首，不管是否有空格）
    // 注意：使用 \s 而不是 [ \t]*，确保 # 后面必须有空格，避免匹配到 "### ###" 这样的内容
    s = s.replace(/^(#{5,})\s/gm, "#### ");
    s = s.replace(/^(#{1,2})\s/gm, "### ");

    // C) 标题后缺空格：####标题 -> #### 标题
    s = s.replace(/^(#{3,4})([^\s#])/gm, "$1 $2");

    // D) 行尾多余 #：### 标题#### -> ### 标题
    s = s.replace(/^(#{3,4})\s*([^#\n]+?)\s*#+\s*$/gm, "$1 $2");

    // E) 段内硬插标题（中文紧贴/英文有空格都处理）：……####一、/…… #### Title
    s = s.replace(new RegExp(`([^\\n])\\s*(#{3,4})(?=${cjkOrWord})`, "g"), "$1\n\n$2 ");
    s = s.replace(/([^\n])\s+(#{3,4})\s+(?=\S)/g, "$1\n\n$2 ");

    // F) 标题上下强制空一行：允许标题前有空格也能命中
    s = s.replace(/([^\n])\n[ \t]*(#{3,4}\s)/g, "$1\n\n$2");
    s = s.replace(/(^|\n)[ \t]*(#{3,4}\s[^\n]+)(?!\n{2,})\n(?!\n)/g, "$1$2\n\n");
    s = s.replace(/(^|\n)[ \t]*(#{3,4}\s[^\n]+)\n(?!\n)/g, "$1$2\n\n");

    // —— 列表容错 —— //
    // 句中起列表：……文本 - 要点 / ……文本 1. 要点
    s = s.replace(/([^\n])\s+(- |\d+\.\s)/g, "$1\n\n$2");
    // 标题后紧贴列表
    s = s.replace(/(#{3,4}\s[^\n]+)\n(- |\d+\.\s)/g, "$1\n\n$2");
    // 段落中数字开头（如 "1.  **xxx**"）转为列表项
    s = s.replace(/([^\n])\s+(\d+\.\s+\*\*[^*]+\*\*)/g, "$1\n\n$2");
    s = s.replace(/^[^\n#].*?(\d+\.\s+\*\*[^*]+\*\*)/gm, "\n\n$1");
    // 处理行内粗体列表项：**1. xxx** -> 1. **xxx**
    s = s.replace(/^\*\*(\d+\.\s+[^*]+)\*\*/gm, "$1");
    // 去掉行首多余缩进
    s = s.replace(/^[ \t]+(- |\d+\.\s)/gm, "$1");

    // 移除水平分隔符（---、***、___）
    s = s.replace(/^\s*[-_*]{3,}\s*$/gm, "");

    // 压缩空行
    s = s.replace(/\n{3,}/g, "\n\n");

    return s.trim();
  });

  return fixed.join("").trim() + "\n";
}


/** 从 URL 读取排盘参数（用于首次进入时计算命盘） */
export function readPaipanParamsFromURL(): Record<string, string> | null {
  if (typeof window === 'undefined') return null;
  const sp = new URLSearchParams(window.location.search);
  const gender = sp.get('gender') || '';
  const calendar = sp.get('calendar') || 'gregorian';
  const birth_date = sp.get('birth_date') || '';
  const birth_time = sp.get('birth_time') || '12:00';
  const birthplace = sp.get('birthplace') || '';
  // const use_true_solar = sp.get('use_true_solar') || true;
  if (!birth_date) return null;
  return { gender, calendar, birth_date, birth_time, birthplace };
}
