export const SITE = {
  name: '新墨之家',
  domain: 'nmjia.org',
  email: 'nmjia99@gmail.com',
  description: '新墨西哥州华人中文信息平台：本地活动、新闻摘要、生活指南、教育、商家目录、旅游打卡。',
  // Cloudflare Web Analytics 的 beacon token。留空 = 全站不加载任何统计脚本，
  // 隐私政策也会自动写回「不做访客追踪」。填上才开始统计。
  // 这个 token 本来就要出现在每个页面的 HTML 里，是公开值，不是密钥。
  analytics: '36e8aa5a1fb0468d8d70f7fcff471a06',
};

export const NAV = [
  { href: '/events/', label: '本地活动' },
  { href: '/news/', label: '新闻摘要' },
  { href: '/community/', label: '社区纪事' },
  { href: '/guides/', label: '生活指南' },
  { href: '/education/', label: '教育' },
  { href: '/directory/', label: '商家目录' },
  { href: '/services/', label: '华人服务' },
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
  ({ Albuquerque: 'abq', 'Santa Fe': 'sf', 'Las Cruces': 'lc', 'Los Alamos': 'la' } as Record<string, string>)[
    c ?? ''
  ] ?? 'other';

// 今天（构建时）之前的活动自动下架；日期待定的活动保留
export const isUpcoming = (e: { date?: Date; dateTBD: boolean }) => {
  if (e.dateTBD || !e.date) return true;
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);
  return e.date >= today;
};
