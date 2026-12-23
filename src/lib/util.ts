export const SITE = {
  name: '新墨之家',
  domain: 'nmjia.org',
  email: 'nmjia99@gmail.com',
  description: '新墨西哥州华人中文信息平台：本地活动、新闻摘要、生活指南、教育、商家目录、旅游打卡。',
  // 换成 Tally 或 Formspree 的表单地址
  submitForm: 'https://tally.so',
  // 换成 Buttondown 的订阅地址
  newsletter: 'https://buttondown.com',
};

export const NAV = [
  { href: '/events/', label: '本地活动' },
  { href: '/news/', label: '新闻摘要' },
  { href: '/guides/', label: '生活指南' },
  { href: '/education/', label: '教育' },
  { href: '/directory/', label: '商家目录' },
  { href: '/travel/', label: '旅游打卡' },
  { href: '/about/', label: '关于·投稿' },
];

const fmt = new Intl.DateTimeFormat('zh-CN', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' });
export const cnDate = (d: Date) => fmt.format(d);
export const month = (d: Date) => `${d.getUTCMonth() + 1}月`;
export const day = (d: Date) => String(d.getUTCDate());

export const mapsUrl = (q: string) =>
  'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(q);

export const cityKey = (c?: string) =>
  ({ Albuquerque: 'abq', 'Santa Fe': 'sf', 'Las Cruces': 'lc' } as Record<string, string>)[c ?? ''] ?? 'other';

// 今天（构建时）之前的活动自动下架；日期待定的活动保留
export const isUpcoming = (e: { date?: Date; dateTBD: boolean }) => {
  if (e.dateTBD || !e.date) return true;
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);
  return e.date >= today;
};
