import * as OpenCC from 'opencc-js';
import { locale } from './index';

const convert = OpenCC.Converter({ from: 'cn', to: 'twp' });

// Apply only at display boundaries, never to API keys, enums or stored records.
export function displayText(text: string): string {
  if (locale === 'zh-Hans' || !/[\u3400-\u9fff]/.test(text)) return text;
  const protectedText = text.replace(/丑(?![陋恶惡态態闻聞化])/g, '\uE000');
  return convert(protectedText).replaceAll('\uE000', '丑')
    .replace(/(天|藏|明|日|月|年|時)幹/g, '$1干')
    .replaceAll('登錄', '登入').replaceAll('用戶', '使用者')
    .replaceAll('賬戶', '帳戶').replaceAll('套餐', '方案').replaceAll('加載', '載入');
}

export function displayLabel<T extends string | number | boolean | null | undefined>(text: T): T {
  return (typeof text === 'string' ? displayText(text) : text) as T;
}

type TextTree = { type: string; value?: string; tagName?: string; children?: TextTree[] };

// Translate rendered text nodes, preserving link URLs, attributes and code blocks.
export function rehypeTraditionalText() {
  return (tree: TextTree) => {
    function visit(node: TextTree) {
      if (['code', 'pre', 'script', 'style'].includes(node.tagName || '')) return;
      if (node.type === 'text' && typeof node.value === 'string') node.value = displayText(node.value);
      node.children?.forEach(visit);
    }
    visit(tree);
  };
}
