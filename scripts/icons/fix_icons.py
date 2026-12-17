# -*- coding: utf-8 -*-
"""修 3 个真实问题：
   ① module 发音图标墨迹只有同组 48%，视觉偏小 → 重画（放大口型 + 声波跨满高度）
   ② 全部图标墨迹在画布内做光学居中（只平移不缩放，保留描边粗细）
   ③ 后台 Grammaire 用的是白线稿图标，压在白色按钮上看不见 → 补深色描边版
"""
import io, os
import cairosvg
from PIL import Image
import numpy as np

ICON = '/workspace/french-miniprogram/miniprogram/assets/icons'
BLUE = '#17396B'

# ── ① 重画发音图标：竖椭圆口型 + 三道声波弧，整体跨满 24 网格高度 ──
SVG_PRON = '''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none"
 stroke="#FFFFFF" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
  <ellipse cx="7.6" cy="12" rx="4.3" ry="8.4"/>
  <path d="M13.4 6.4a7.6 7.6 0 0 1 0 11.2"/>
  <path d="M16.8 4.2a11.6 11.6 0 0 1 0 15.6"/>
  <path d="M20.2 2.2a15.4 15.4 0 0 1 0 19.6"/>
</svg>'''

def render(svg, path, size):
    png = cairosvg.svg2png(bytestring=svg.encode('utf-8'), output_width=size, output_height=size)
    Image.open(io.BytesIO(png)).convert('RGBA').save(path)

print('① 重画发音图标')
for mul, size in (('2x', 44), ('3x', 66)):
    render(SVG_PRON, f'{ICON}/module/icon-module-pronunciation@{mul}.png', size)

# ── ③ 深色描边版（浅底用）：白线稿 → 深蓝描边，形状完全一致 ──
print('③ 生成深色描边版')
src = f'{ICON}/module/icon-module-grammar@3x.png'
im = Image.open(src).convert('RGBA'); px = im.load()
br, bg_, bb = (23, 57, 107)
for y in range(im.height):
    for x in range(im.width):
        r,g,b,a = px[x,y]
        if a > 0: px[x,y] = (br, bg_, bb, a)
im.save(f'{ICON}/module/icon-module-grammar-dk@3x.png')
im2 = Image.open(f'{ICON}/module/icon-module-grammar@2x.png').convert('RGBA'); px2 = im2.load()
for y in range(im2.height):
    for x in range(im2.width):
        r,g,b,a = px2[x,y]
        if a > 0: px2[x,y] = (br, bg_, bb, a)
im2.save(f'{ICON}/module/icon-module-grammar-dk@2x.png')
print('   module/icon-module-grammar-dk@2x.png / @3x.png')

# ── ② 全部图标墨迹光学居中（只平移） ──
print('② 全部图标墨迹光学居中')
def recenter(path):
    im = Image.open(path).convert('RGBA')
    a = np.array(im)[:, :, 3]
    ys, xs = np.nonzero(a > 30)
    if len(xs) == 0: return None
    w, h = im.size
    ink_cx = (xs.min() + xs.max() + 1) / 2
    ink_cy = (ys.min() + ys.max() + 1) / 2
    dx = int(round(w / 2 - ink_cx))
    dy = int(round(h / 2 - ink_cy))
    if dx == 0 and dy == 0: return (0, 0, (xs.min(), ys.min(), xs.max()+1, ys.max()+1))
    # 整体平移
    arr = np.array(im)
    out = np.zeros_like(arr)
    ys2, xs2 = np.nonzero(arr[:, :, 3] > 0)
    for y in range(h):
        for x in range(w):
            nx, ny = x + dx, y + dy
            if 0 <= nx < w and 0 <= ny < h:
                out[ny, nx] = arr[y, x]
    Image.fromarray(out, 'RGBA').save(path)
    return (dx, dy, (xs.min(), ys.min(), xs.max()+1, ys.max()+1))

moved = 0
for root, _, fs in os.walk(ICON):
    for f in sorted(fs):
        if not f.endswith('.png'): continue
        p = os.path.join(root, f)
        r = recenter(p)
        if r and (r[0] or r[1]):
            moved += 1
            print(f'   平移 {f}: dx={r[0]} dy={r[1]}')
print(f'   共调整 {moved} 枚')

# ── 复查 ──
print('\n复查：同组墨迹高度一致性')
def inkbox(name):
    im = Image.open(os.path.join(ICON, name)).convert('RGBA')
    a = np.array(im)[:, :, 3]
    ys, xs = np.nonzero(a > 30)
    return xs.max()-xs.min()+1, ys.max()-ys.min()+1, (xs.min()+xs.max()+1)/2 - im.size[0]/2, (ys.min()+ys.max()+1)/2 - im.size[1]/2
for g, files in {
 'tab': ['tab/icon-tab-home@3x.png','tab/icon-tab-study@3x.png','tab/icon-tab-corpus@3x.png','tab/icon-tab-profile@3x.png'],
 'level': ['level/icon-level-a1@3x.png','level/icon-level-a2@3x.png','level/icon-level-b1@3x.png','level/icon-level-b2@3x.png'],
 'module': ['module/icon-module-pronunciation@3x.png','module/icon-module-words@3x.png','module/icon-module-phrases@3x.png','module/icon-module-grammar@3x.png'],
}.items():
    hs=[]; cs=[]
    for f in files:
        w,h,cx,cy = inkbox(f); hs.append(h); cs.append(round(cy,1))
    print(f'   {g}: 墨迹高 {hs}（极差 {max(hs)-min(hs)}px） 垂直居中偏差 {cs}')
