# -*- coding: utf-8 -*-
"""给每篇文章生成 1200x630 的分享图（Open Graph），输出到 public/og/<文件名>.jpg。

什么时候要重跑：新增文章、改了文章标题或 label、换了首图、改了插画。
生成的图片是提交进仓库的静态文件，构建时不会自动生成。

两种版式：
  有实拍照片的文章 —— 用 images[0] 作底图，加暗部渐变和标题。
  没有照片的文章   —— 用 public/img/guide/<文件名>.svg 这张插画作底图。
  两样都没有就跳过，该文章回退到全站通用的 /og.png。

依赖（只在本地跑，CI 不需要）：
  - Microsoft Edge（用 --headless 当光栅化器，中文字体直接走系统）
  - Python 的 pyyaml 和 Pillow

Windows + Anaconda 的坑：Pillow 的原生 DLL 要 conda 的 Library\bin 在 PATH 上，
否则 `from PIL import Image` 会报 "DLL load failed while importing _imaging"。跑法：

  PATH="/c/ProgramData/anaconda3/Library/bin:$PATH" python scripts/make-og-images.py

字体用 Noto Serif SC / Noto Sans SC，和 src/styles/global.css 里声明的一致。
"""
import io, os, re, sys, subprocess, shutil
sys.stdout.reconfigure(encoding='utf-8')
import yaml

# 仓库根目录 = 本脚本的上一级
R    = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
WORK = os.path.join(R, '.og-build')          # 中间产物，不提交
EDGE = next((p for p in [
    r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe',
    r'C:\Program Files\Microsoft\Edge\Application\msedge.exe',
] if os.path.exists(p)), None)
assert EDGE, '找不到 Microsoft Edge，无法光栅化'
OUT  = os.path.join(R, 'public', 'og')
shutil.rmtree(WORK, ignore_errors=True); os.makedirs(WORK)
os.makedirs(OUT, exist_ok=True)

def weighted_len(s):
    return sum(1.0 if ord(c) > 0x2E80 else 0.5 for c in s)

def title_px(t):
    w = weighted_len(t)
    for lim, px in ((11, 66), (15, 60), (19, 54), (25, 48)):
        if w <= lim: return px
    return 42

CSS = '''
html,body{margin:0;padding:0;width:1200px;height:630px;overflow:hidden;background:#2b2420}
.card{position:relative;width:1200px;height:630px;overflow:hidden;
  font-family:"Noto Sans SC","Microsoft YaHei",sans-serif}
.bg{position:absolute;inset:0;width:100%%;height:100%%;object-fit:cover;object-position:center}
.art{position:absolute;inset:0;background-position:left center;background-size:cover;background-repeat:no-repeat}
.scrim{position:absolute;inset:0}
.scrim.photo{background:linear-gradient(0deg,rgba(14,10,8,.88) 0%%,rgba(14,10,8,.55) 32%%,rgba(14,10,8,0) 62%%)}
.scrim.art{background:linear-gradient(0deg,rgba(14,10,8,.45) 0%%,rgba(14,10,8,0) 42%%)}
.chip{position:absolute;top:56px;left:64px;background:rgba(24,19,16,.82);color:#fffdf9;
  font-family:"Noto Serif SC",serif;font-size:27px;letter-spacing:2px;padding:9px 22px;border-radius:10px}
.foot{position:absolute;left:64px;right:64px;bottom:54px}
h1{font-family:"Noto Serif SC","Songti SC",serif;font-weight:700;color:#fffdf9;
  margin:0 0 20px;line-height:1.3;text-shadow:0 2px 14px rgba(0,0,0,.45);max-width:%(tw)dpx}
.brand{display:flex;align-items:baseline;gap:12px;color:#f0e6da;font-size:25px}
.brand b{font-family:"Noto Serif SC",serif;font-size:31px;letter-spacing:3px;color:#fffdf9;font-weight:700}
.rule{position:absolute;left:64px;bottom:0;width:86px;height:7px;background:#b5532f;border-radius:4px}
'''

HTML = '''<!doctype html><meta charset="utf-8"><style>%(css)s</style>
<div class="card">
  %(layer)s
  <div class="scrim %(kind)s"></div>
  <div class="chip">%(label)s</div>
  <div class="foot">
    <h1 style="font-size:%(fs)dpx">%(title)s</h1>
    <div class="brand"><b>新墨之家</b><span>nmjia.org</span></div>
    <div class="rule" style="bottom:-26px"></div>
  </div>
</div>'''

def esc(s):
    return s.replace('&','&amp;').replace('<','&lt;').replace('>','&gt;')

D = os.path.join(R, 'src', 'content', 'articles')
made, skipped = [], []
for fn in sorted(os.listdir(D)):
    if not fn.endswith('.md'): continue
    aid = fn[:-3]
    s = io.open(os.path.join(D, fn), encoding='utf-8').read()
    a = yaml.safe_load(re.match(r'^---\n(.*?)\n---\n', s, re.S).group(1))

    photo = None
    if a.get('images'):
        p = os.path.join(R, 'public', a['images'][0]['src'].lstrip('/').replace('/', os.sep))
        if os.path.exists(p): photo = p
    svg = os.path.join(R, 'public', 'img', 'guide', aid + '.svg')
    if photo:
        layer = '<img class="bg" src="file:///%s">' % photo.replace('\\', '/')
        kind = 'photo'
    elif os.path.exists(svg):
        layer = '<div class="art" style="background-image:url(\'file:///%s\')"></div>' % svg.replace('\\', '/')
        kind = 'art'
    else:
        skipped.append(aid); continue

    # 插画版右侧有图形，标题区要窄一些，免得压上去
    tw = 1072 if kind == 'photo' else 660
    body = HTML % dict(css=CSS % dict(tw=tw), layer=layer, label=esc(a['label']), kind=kind,
                       fs=title_px(a['title']), title=esc(a['title']))
    h = os.path.join(WORK, aid + '.html')
    io.open(h, 'w', encoding='utf-8').write(body)
    made.append((aid, kind, h))

print('待生成 %d 篇，跳过 %d' % (len(made), len(skipped)), skipped or '')

for aid, kind, h in made:
    png = os.path.join(WORK, aid + '.png')
    subprocess.run([EDGE, '--headless=new', '--disable-gpu', '--no-sandbox', '--hide-scrollbars',
                    '--force-device-scale-factor=1', '--screenshot=' + png,
                    '--window-size=1200,630', 'file:///' + h.replace('\\', '/')],
                   capture_output=True, timeout=120)
    if not os.path.exists(png):
        print('  FAIL', aid); continue

from PIL import Image
rows = []
for aid, kind, h in made:
    png = os.path.join(WORK, aid + '.png')
    if not os.path.exists(png): continue
    im = Image.open(png).convert('RGB')
    assert im.size == (1200, 630), (aid, im.size)
    jpg = os.path.join(OUT, aid + '.jpg')
    im.save(jpg, 'JPEG', quality=84, optimize=True, progressive=True)
    rows.append((aid, kind, os.path.getsize(jpg)))

print()
for aid, kind, b in rows:
    print('  %-24s %-6s %7d B' % (aid, kind, b))
print('\n共 %d 张，合计 %.2f MB' % (len(rows), sum(r[2] for r in rows) / 1048576))
