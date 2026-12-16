# -*- coding: utf-8 -*-
"""微调 3 枚图标：语料 tab（偏窄 58%→~68%）、播放三角（44%→~58%）、列表（69%→~77%）"""
import io, os
import cairosvg
from PIL import Image
import numpy as np
ICON='/workspace/french-miniprogram/miniprogram/assets/icons'
GRAY='#9AA0AB'; BLUE='#17396B'

def svg(body, color, sw='1.8'):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" '
            f'stroke="{color}" stroke-width="{sw}" stroke-linecap="round" stroke-linejoin="round">\n{body}\n</svg>')

# 语料 tab：文稿 + 折角 + 右侧文字块，整体铺得更满
CORPUS = '''  <path d="M3.4 3.2h8.9l4.6 4.6v13H3.4z"/>
  <path d="M12.3 3.2v4.6h4.6"/>
  <path d="M6.4 11.4h6.4"/>
  <path d="M6.4 14.6h6.4"/>
  <path d="M18.6 9.4v3.1"/>
  <path d="M18.6 15.4v3.1"/>
  <path d="M20.8 11.5c1.3 1.2 1.3 3 0 4.2"/>'''
# 播放：实心三角，铺满更大面积
PLAY = '''  <path d="M6.2 3.2 20 12 6.2 20.8Z" fill="{c}" stroke="{c}" stroke-width="1.8" stroke-linejoin="round"/>'''
# 列表：3 点 + 3 行，铺得更开
LIST = '''  <circle cx="4.6" cy="6.2" r="1.5" fill="{c}" stroke="none"/>
  <circle cx="4.6" cy="12" r="1.5" fill="{c}" stroke="none"/>
  <circle cx="4.6" cy="17.8" r="1.5" fill="{c}" stroke="none"/>
  <path d="M9.8 6.2h10.4"/>
  <path d="M9.8 12h10.4"/>
  <path d="M9.8 17.8h10.4"/>'''

def render(s, path, size):
    png = cairosvg.svg2png(bytestring=s.encode('utf-8'), output_width=size, output_height=size)
    Image.open(io.BytesIO(png)).convert('RGBA').save(path)

def recenter(p):
    im=Image.open(p).convert('RGBA'); a=np.array(im)[:,:,3]
    ys,xs=np.nonzero(a>30); w,h=im.size
    dx=int(round(w/2-(xs.min()+xs.max()+1)/2)); dy=int(round(h/2-(ys.min()+ys.max()+1)/2))
    if dx or dy:
        arr=np.array(im); out=np.zeros_like(arr)
        for y in range(h):
            for x in range(w):
                nx,ny=x+dx,y+dy
                if 0<=nx<w and 0<=ny<h: out[ny,nx]=arr[y,x]
        Image.fromarray(out,'RGBA').save(p)

# 语料 tab（灰 + 选中深蓝两版）
for suffix, color in ('', GRAY), ('-on', BLUE):
    for mul, size in (('2x',40), ('3x',60)):
        render(svg(CORPUS, color), f'{ICON}/tab/icon-tab-corpus{suffix}@{mul}.png', size)
        recenter(f'{ICON}/tab/icon-tab-corpus{suffix}@{mul}.png')
# 播放（深蓝）
for mul, size in (('2x',32), ('3x',48)):
    render(svg(PLAY.format(c=BLUE), BLUE), f'{ICON}/func/icon-func-play@{mul}.png', size)
    recenter(f'{ICON}/func/icon-func-play@{mul}.png')
# 列表（深蓝 + 反白）
for suffix, color in ('', BLUE), ('-on', '#FFFFFF'):
    body = LIST.replace('{c}', color)
    for mul, size in (('2x',32), ('3x',48)):
        render(svg(body, color), f'{ICON}/func/icon-func-list{suffix}@{mul}.png', size)
        recenter(f'{ICON}/func/icon-func-list{suffix}@{mul}.png')

def ib(n):
    im=Image.open(os.path.join(ICON,n)).convert('RGBA'); a=np.array(im)[:,:,3]
    ys,xs=np.nonzero(a>30); return xs.max()-xs.min()+1, ys.max()-ys.min()+1
print('调整后墨迹尺寸：')
for n,src in [('tab/icon-tab-corpus@3x.png',60),('tab/icon-tab-home@3x.png',60),
              ('func/icon-func-play@3x.png',48),('func/icon-func-pause@3x.png',48),
              ('func/icon-func-list@3x.png',48)]:
    w,h=ib(n); print(f'  {n:34s} {w}x{h}  占源 宽{w/src:.0%} 高{h/src:.0%}')
