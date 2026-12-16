# -*- coding: utf-8 -*-
"""语法图标微调（58→~53px），并把后台 Grammaire 换成深色描边版。"""
import io, os, sys
import cairosvg
from PIL import Image
import numpy as np
ICON='/workspace/french-miniprogram/miniprogram/assets/icons'

SVG_GRAM = '''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none"
 stroke="#FFFFFF" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
  <circle cx="12" cy="5.9" r="2.6"/>
  <path d="M12 8.5v3"/>
  <path d="M5.9 11.5h12.2"/>
  <path d="M5.9 11.5v3"/>
  <path d="M18.1 11.5v3"/>
  <circle cx="5.9" cy="18.3" r="3.05"/>
  <circle cx="18.1" cy="18.3" r="3.05"/>
</svg>'''
def render(svg, path, size):
    png = cairosvg.svg2png(bytestring=svg.encode('utf-8'), output_width=size, output_height=size)
    Image.open(io.BytesIO(png)).convert('RGBA').save(path)
for mul, size in (('2x',44), ('3x',66)):
    render(SVG_GRAM, f'{ICON}/module/icon-module-grammar@{mul}.png', size)
for mul in ('2x','3x'):
    im = Image.open(f'{ICON}/module/icon-module-grammar@{mul}.png').convert('RGBA'); px=im.load()
    for y in range(im.height):
        for x in range(im.width):
            r,g,b,a=px[x,y]
            if a>0: px[x,y]=(23,57,107,a)
    im.save(f'{ICON}/module/icon-module-grammar-dk@{mul}.png')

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
for mul in ('2x','3x'):
    recenter(f'{ICON}/module/icon-module-grammar@{mul}.png')
    recenter(f'{ICON}/module/icon-module-grammar-dk@{mul}.png')

def ib(n):
    im=Image.open(os.path.join(ICON,n)).convert('RGBA'); a=np.array(im)[:,:,3]
    ys,xs=np.nonzero(a>30); return xs.max()-xs.min()+1, ys.max()-ys.min()+1
print('module 组墨迹 (宽,高):')
for f in ['icon-module-pronunciation@3x.png','icon-module-words@3x.png','icon-module-phrases@3x.png','icon-module-grammar@3x.png']:
    print(f'   {f}: {ib("module/"+f)}')
hs=[ib('module/'+f)[1] for f in ['icon-module-pronunciation@3x.png','icon-module-words@3x.png','icon-module-phrases@3x.png','icon-module-grammar@3x.png']]
print(f'   墨迹高度极差 {max(hs)-min(hs)}px（原 19px）')

# 后台 Grammaire → 深色描边版（白底按钮上可见）
p='/workspace/french-miniprogram/miniprogram/pages/admin/dashboard/dashboard.wxml'
s=io.open(p,encoding='utf-8').read()
old='src="/assets/icons/module/icon-module-grammar@3x.png"'
new='src="/assets/icons/module/icon-module-grammar-dk@3x.png"'
assert s.count(old)==1, '语法图标引用命中异常'
io.open(p,'w',encoding='utf-8').write(s.replace(old,new))
print('后台 Grammaire 已切换为深色描边版')
