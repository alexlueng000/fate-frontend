import type { BirthOptions } from '@/app/components/BirthCity';

export type StandaloneChart = {
  digest: string;
  inputs: BirthOptions & {
    gender: '男' | '女';
    calendar: 'gregorian' | 'lunar';
    birth_date: string;
    birth_time: string;
    birthplace: string;
  };
};

const key = (id: string) => 'paipan:preview:' + id;

// Only a tab-local reference goes in the URL, including during login redirects.
export function savePreview(chart: StandaloneChart) {
  const id = crypto.randomUUID();
  sessionStorage.setItem(key(id), JSON.stringify(chart));
  return '/chat?preview=' + id;
}

export function readPreview(id: string): StandaloneChart | null {
  try {
    const chart = JSON.parse(sessionStorage.getItem(key(id)) || 'null');
    return chart?.inputs && /^[a-f0-9]{64}$/.test(chart.digest) ? chart : null;
  } catch {
    return null;
  }
}

export function forgetPreview(id: string) {
  sessionStorage.removeItem(key(id));
}
