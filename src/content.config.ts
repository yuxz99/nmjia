// 内容结构：每种模板的必填字段都在这里定义。
// AI 或编辑新增文件时漏填必填项，`npm run build` 会报错，网站不会发布。
import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const city = z.enum(['Albuquerque', 'Santa Fe', 'Las Cruces', 'Los Alamos', '全州', '其他']);
const status = z.enum(['已核实', '需再核实']);
const link = z.object({ label: z.string(), url: z.url() });

// 1. 活动模板
const events = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/events' }),
  schema: z
    .object({
      title: z.string(),
      date: z.coerce.date().optional(), // 活动日期；未公布时留空并设 dateTBD: true
      dateTBD: z.boolean().default(false),
      time: z.string().optional(), // 例如 "下午 1:00–2:30"
      city,
      venue: z.string(),
      address: z.string().optional(),
      price: z.string().optional(), // 例如 "免费"、"$34–$99"
      link: z.url(), // 主办方或售票页面，必填
      source: z.string(), // 信息来源名称
      verified: z.coerce.date(), // 最后核实日期，必填
      status,
    })
    .refine((e) => e.date || e.dateTBD, { message: '活动要么填 date，要么设 dateTBD: true' }),
});

// 2. 文章模板：生活指南、旅游打卡、教育、社区纪事共用
const articles = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/articles' }),
  schema: z.object({
    title: z.string(),
    section: z.enum(['guides', 'travel', 'education', 'community']),
    label: z.string(), // 卡片上的小标签，例如 "驾照 · MVD"
    summary: z.string(),
    city: city.optional(),
    place: z.string().optional(), // 显示在卡片上的地点，例如 "Alamogordo 附近"；填了就代替 city
    tip: z.string().optional(), // 打卡点或提醒，显示在卡片上
    hero: z.string().optional(), // 旅游卡片的配色，例如 "p-balloon"
    // 配图：第一张作为正文顶部大图，其余排在正文下方的图组里
    images: z
      .array(z.object({ src: z.string(), alt: z.string(), caption: z.string().optional() }))
      .optional(),
    order: z.number().default(100),
    links: z.array(link).min(1), // 官方链接，至少一个
    verified: z.coerce.date(),
  }),
});

// 3. 新闻周报模板：每期一个文件，包含若干条摘要
const news = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/news' }),
  schema: z.object({
    title: z.string(), // 例如 "2026 年 12 月第 2 周"
    date: z.coerce.date(),
    items: z
      .array(
        z.object({
          title: z.string(), // 中文标题
          summary: z.string(), // 两三句中文摘要，不转载全文
          source: z.string(),
          published: z.string().optional(),
          url: z.url(), // 原文链接，必填
        }),
      )
      .min(1),
  }),
});

// 4. 目录模板：商家、学校、学生会、社团
const directory = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/directory' }),
  schema: z
    .object({
      name: z.string(),
      // 前六类进 /directory/，后面几类进 /services/。
      // 加新类别时记得同步改那两个页面的分组，否则条目会写进来却哪儿都不显示。
      category: z.enum([
        '超市', '餐馆', '中文学校', '国际学生服务', '学生会', '社团',
        '法律援助', '报税会计', '地产经纪', '保险', '生活服务',
      ]),
      city,
      address: z.string().optional(),
      phone: z.string().optional(),
      email: z.string().optional(),
      // 营业时间只在能从官方来源抄到时才填，否则留空——
      // 宁可不写，也不要写一个从聚合站抄来的、可能是错的时间。
      hours: z.string().optional(),
      website: z.url().optional(),
      note: z.string().optional(),
      // 下面四项只有要做独立页面的条目才填。正文（--- 之后）写了东西，
      // 构建时就会生成 /directory/<id>/，目录表格里的店名自动改指向那一页。
      // 只填前面那些字段、正文留空的条目，跟以前一样只是表格里的一行。
      summary: z.string().optional(), // 一句话，用在页头和分享摘要
      // 招牌菜中英对照。菜单上印的是英文，这一栏是这些页面最有用的东西：
      // en 必须照抄菜单原文，不要自己翻译回去。
      dishes: z
        .array(z.object({ zh: z.string(), en: z.string(), note: z.string().optional() }))
        .optional(),
      images: z
        .array(z.object({ src: z.string(), alt: z.string(), caption: z.string().optional() }))
        .optional(),
      links: z.array(link).optional(), // 官网之外的来源，例如菜单 PDF、订餐页
      verified: z.coerce.date(),
      status,
    })
    .refine((d) => d.website || d.address, { message: '至少要有官网或地址（地址会自动链接到地图）' }),
});

export const collections = { events, articles, news, directory };
