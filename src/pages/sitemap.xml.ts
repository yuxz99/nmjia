// 构建时生成 sitemap.xml。
// 没用 @astrojs/sitemap，因为 CI 跑 npm ci，加依赖就得同步改 package-lock.json。
// 这里零依赖，新增内容文件会自动进 sitemap，不用手动维护。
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
  add('/directory/', newest(directory.map((d) => d.data.verified)));

  for (const section of ['guides', 'travel', 'education']) {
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
