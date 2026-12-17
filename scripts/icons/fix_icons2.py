# -*- coding: utf-8 -*-
"""精修 module 组：发音图标墨迹从 60→~53，语法图标从 47→~53（保持描边 1.8 不变）。"""
import io, os
import cairosvg
from PIL import Image
import numpy as np
ICON='/workspace/french-miniprogram/miniprogram/assets/icons'
BLUE='#17396B'

def render(svg, path, size):
    png = cairosvg.svg2png(bytestring=svg.encode('utf-8'), output_width=size, output_height=size)
    Image.open(io.BytesIO(png)).convert('RGBA').save(path)

# 发音：竖椭圆口型（高 15.2u）+ 3 道声波弧（外弧跨 17.2u）→ 墨迹高 ≈19u
SVG_PRON = '''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none"
 stroke="#FFFFFF" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
  <ellipse cx="7.8" cy="12" rx="4.4" ry="7.4"/>
  <path d="M14.2 8.2a5.2 5.2 0 0 1 0 7.6"/>
  <path d="M17.6 5.4a9.4 9.4 0 0 1 0 13.2"/>
  <path d="M20.6 3.4a13.4 13.4 0 0 1 0 17.2"/>
</svg>'''

# 语法：句法树 —— 顶节点 + 横杆 + 两个子节点
SVG_GRAM = '''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none"
 stroke="#FFFFFF" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
  <circle cx="12" cy="5.6" r="2.9"/>
  <path d="M12 8.5v3.1"/>
  <path d="M5.6 11.6h12.8"/>
  <path d="M5.6 11.6v3.2"/>
  <path d="M18.4 11.6v3.2"/>
  <circle cx="5.6" cy="18.4" r="3.4"/>
  <circle cx="18.4" cy="18.4" r="3.4"/>
</svg>'''

print('重画发音 / 语法图标')
for mul, size in (('2x',44), ('3x',66)):
    render(SVG_PRON, f'{ICON}/module/icon-module-pronunciation@{mul}.png', size)
    render(SVG_GRAM, f'{ICON}/module/icon-module-grammar@{mul}.png', size)

# 深色描边版（浅底用）从新版语法图标派生
for mul in ('2x','3x'):
    im = Image.open(f'{ICON}/module/icon-module-grammar@{mul}.png').convert('RGBA'); px=im.load()
    for y in range(im.height):
        for x in range(im.width):
            r,g,b,a = px[x,y]
            if a>0: px[x,y]=(23,57,107,a)
    im.save(f'{ICON}/module/icon-module-grammar-dk@{mul}.png')

# 光学居中（只平移）
def recenter(path):
    im = Image.open(path).convert('RGBA'); a=np.array(im)[:,:,3]
    ys,xs = np.nonzero(a>30)
    if len(xs)==0: return
    w,h = im.size
    dx = int(round(w/2 - (xs.min()+xs.max()+1)/2))
    dy = int(round(h/2 - (ys.min()+ys.max()+1)/2))
    if dx==0 and dy==0: return
    arr=np.array(im); out=np.zeros_like(arr)
    for y in range(h):
        for x in range(w):
            nx,ny = x+dx, y+dy
            if 0<=nx<w and 0<=ny<h: out[ny,nx]=arr[y,x]
    Image.fromarray(out,'RGBA').save(path)
    print(f'   平移 {os.path.basename(path)} dx={dx} dy={dy}')

for mul in ('2x','3x'):
    recenter(f'{ICON}/module/icon-module-pronunciation@{mul}.png')
    recenter(f'{ICON}/module/icon-module-grammar@{mul}.png')
    recenter(f'{ICON}/module/icon-module-grammar-dk@{mul}.png')

print('\n复查 module 组')
def ib(n):
    im=Image.open(os.path.join(ICON,n)).convert('RGBA'); a=np.array(im)[:,:,3]
    ys,xs=np.nonzero(a>30)
    return xs.max()-xs.min()+1, ys.max()-ys.min()+1, round((ys.min()+ys.max()+1)/2-im.size[1]/2,1)
for f in ['icon-module-pronunciation@3x.png','icon-module-words@3x.png','icon-module-phrases@3x.png','icon-module-grammar@3x.png']:
    print(f'   {f}: 墨迹 {ib("module/"+f)}  (宽,高,垂直居中偏差)')
