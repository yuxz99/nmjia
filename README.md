# 新墨之家 nmjia.org

新墨西哥州华人中文信息平台。用 [Astro](https://astro.build) 生成静态网站，放在 GitHub，由 DigitalOcean App Platform 自动部署。

## 快速开始

```bash
npm install        # 第一次装依赖
npm run dev        # 本地预览：打开 http://localhost:4321
npm run build      # 生成网站到 dist/，内容有错会在这一步报错
```

## 部署到 DigitalOcean

1. 在 GitHub 新建仓库 `nmjia`，把这个文件夹推上去。
2. DigitalOcean → Apps → Create App → 选 GitHub 仓库 `nmjia`。构建命令填 `npm ci && npm run build`，输出目录填 `dist`。
3. 在 App 的 Settings → Domains 里添加 `nmjia.org`，按提示改域名的 DNS。
4. 以后每次把改动合并到 `main` 分支，网站会自动重新发布。

## 网站结构：5 种模板

| 模板 | 内容放在 | 用于 | 页面 |
| --- | --- | --- | --- |
| 活动 | `src/content/events/` | 本地活动 | `/events/` |
| 文章 | `src/content/articles/` | 生活指南、旅游打卡、教育（用 `section` 区分） | `/guides/` `/travel/` `/education/` |
| 新闻周报 | `src/content/news/` | 本地新闻摘要，每周一期 | `/news/` |
| 目录 | `src/content/directory/` | 商家、中文学校、学生会、社团 | `/directory/` `/education/` |
| 单页 | `src/pages/about.astro` 等 | 关于·投稿、隐私政策 | `/about/` `/privacy/` |

每种模板的必填字段写在 `src/content.config.ts`。**漏填必填字段（比如活动的链接、核实日期），`npm run build` 会失败，网站不会发布。** 这是给 AI 写内容加的一道自动把关。

站名、域名、联系邮箱在 `src/lib/util.ts` 的 `SITE` 里。

## 怎么加内容（给人看，也给 AI 看）

每条内容是一个 `.md` 文件。文件名就是网址，用英文小写和连字符，例如 `mid-autumn-2027.md` → `/events/mid-autumn-2027/`。

### 加一个活动

`src/content/events/mid-autumn-2027.md`：

```markdown
---
title: "中秋晚会"
date: 2027-09-15          # 日期未公布就删掉这行，改写 dateTBD: true
time: "晚上 6:00–9:00"
city: "Albuquerque"        # Albuquerque / Santa Fe / Las Cruces / 全州 / 其他
venue: "活动地点名称"
address: "街道地址"          # 选填，会自动链接到地图
price: "免费"               # 选填
link: "https://主办方网页"   # 必填
source: "主办方名称"
verified: 2027-08-20       # 最后核实日期，必填
status: "已核实"            # 已核实 / 需再核实
---

两三段中文介绍。
```

过了日期的活动会在下次构建时自动从列表下架。

### 加一篇生活指南、景点或教育文章

`src/content/articles/文件名.md`，`section` 填 `guides`、`travel` 或 `education`，`links` 至少一个官方链接。可以参考已有的 `drivers-license.md` 和 `balloon-fiesta.md`。

### 发一期新闻周报

`src/content/news/2026-12-week3.md`，`items` 里每条要有中文标题、两三句摘要、来源和原文链接 `url`。只写摘要，不转载全文。

### 加一个商家或学校

`src/content/directory/文件名.md`，`category` 选 超市 / 餐馆 / 中文学校 / 国际学生服务 / 学生会 / 社团。官网和地址至少填一个。

## 分享图（Open Graph）

发到微信、Twitter、Facebook 时显示的那张大图。每篇文章有自己的一张，存在 `public/og/<文件名>.jpg`，
1200×630。有实拍照片的文章用首图，没有的用 `public/img/guide/<文件名>.svg` 那张插画。
两样都没有就回退到全站通用的 `public/og.png`。

**图片是提交进仓库的静态文件，构建时不会自动生成。** 新增文章、改标题、换首图之后要重跑：

```bash
PATH="/c/ProgramData/anaconda3/Library/bin:$PATH" python scripts/make-og-images.py
```

需要本机装 Microsoft Edge（当光栅化器）和 Python 的 pyyaml、Pillow。只在本地跑，CI 不需要。

## 每周 AI 工作流程

1. AI 收集本周活动和新闻，在新分支上新增或修改 `.md` 文件，开一个 Pull Request。
2. GitHub 自动构建检查（`.github/workflows/check.yml`），格式有错会显示红叉。
3. 你在手机上逐条点开链接核对日期、地址、电话，没问题就点 Merge。
4. DigitalOcean 自动发布。

### 核实规则

- 日期、时间、地址、电话必须和原始页面一致；无法确认的条目，`status` 写 `需再核实`，网站会显示“待核实”标签。
- 新闻只写摘要加原文链接。
- 报税、移民、医保、法律类内容要注明“仅供参考，以官方为准”。
- 商家和个人信息要征得同意才发布。
