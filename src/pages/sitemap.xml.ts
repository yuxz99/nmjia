// 构建时生成 sitemap.xml。
// 没用 @astrojs/sitemap，因为 CI 跑 npm ci，加依赖就得同步改 package-lock.json。
// 这里零依赖：新增内容文件、以及新增的文章版块，都会自动进 sitemap。
// 版块列表一定要从文章里推导，不能写死——写死过一次，加「社区纪事」时
// 两个新页面就没进 sitemap，而且构建照样通过，不会报错提醒。
import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';

const ymd = (d: Date) => d.toISOString().slice(0, 10);
const newest = (dates: Date[]) =>
  dates.length ? new Date(Math.max(...dates.map((d) => d.getTime()))) : undefined;

export const GET: APIRoute = async ({ site }) => {
  const [articles, events, news, directory] = await Promise.all([
    getCollection('articles'),
    getCollection('events'),
    getCollection('news'),
    getCollection('directory'),
  ]);

  const bySection = (s: string) => articles.filter((a) => a.data.section === s);

  // 路径一律带尾斜杠，跟各页 <link rel="canonical"> 完全一致
  const pages: { path: string; lastmod?: Date }[] = [];
  const add = (path: string, lastmod?: Date) => pages.push({ path, lastmod });

  const all = [
    ...articles.map((a) => a.data.verified),
    ...events.map((e) => e.data.verified),
    ...news.map((n) => n.data.date),
    ...directory.map((d) => d.data.verified),
  ];

  add('/', newest(all));
  add('/about/');
  add('/privacy/');
  add('/en/'); // 全站唯一的英文页
  add('/directory/', newest(directory.map((d) => d.data.verified)));
  add('/services/', newest(directory.map((d) => d.data.verified)));
  // 正文非空的商家有独立页，跟 pages/directory/[id].astro 的条件保持一致
  for (const d of directory.filter((e) => (e.body ?? '').trim().length > 0)) {
    add(`/directory/${d.id}/`, d.data.verified);
  }

  // 文章实际用到哪些版块，就收哪些。排序只为输出稳定，免得每次构建顺序乱跳。
  const sections = [...new Set(articles.map((a) => a.data.section))].sort();
  for (const section of sections) {
    const list = bySection(section);
    add(`/${section}/`, newest(list.map((a) => a.data.verified)));
    for (const a of list) add(`/${section}/${a.id}/`, a.data.verified);
  }

  add('/events/', newest(events.map((e) => e.data.verified)));
  for (const e of events) add(`/events/${e.id}/`, e.data.verified);

  add('/news/', newest(news.map((n) => n.data.date)));
  for (const n of news) add(`/news/${n.id}/`, n.data.date);

  const body = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...pages.map(({ path, lastmod }) => {
      const loc = new URL(path, site).href;
      return lastmod
        ? `  <url><loc>${loc}</loc><lastmod>${ymd(lastmod)}</lastmod></url>`
        : `  <url><loc>${loc}</loc></url>`;
    }),
    '</urlset>',
    '',
  ].join('\n');

  return new Response(body, {
    headers: { 'Content-Type': 'application/xml; charset=utf-8' },
  });
};
