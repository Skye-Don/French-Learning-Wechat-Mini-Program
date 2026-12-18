# -*- coding: utf-8 -*-
"""播放三角与暂停双条做等高（按钮状态切换时视觉尺寸不变）。"""
import io, os
import cairosvg
from PIL import Image
import numpy as np
ICON='/workspace/french-miniprogram/miniprogram/assets/icons'
BLUE='#17396B'
PLAY = '''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none"
 stroke="#17396B" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
  <path d="M7 4.3 19.2 12 7 19.7Z" fill="#17396B" stroke="#17396B" stroke-width="1.8" stroke-linejoin="round"/>
</svg>'''
def render(s, p, size):
    png = cairosvg.svg2png(bytestring=s.encode('utf-8'), output_width=size, output_height=size)
    Image.open(io.BytesIO(png)).convert('RGBA').save(p)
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
for mul,size in (('2x',32),('3x',48)):
    render(PLAY, f'{ICON}/func/icon-func-play@{mul}.png', size)
    recenter(f'{ICON}/func/icon-func-play@{mul}.png')
def ib(n):
    im=Image.open(os.path.join(ICON,n)).convert('RGBA'); a=np.array(im)[:,:,3]
    ys,xs=np.nonzero(a>30); return xs.max()-xs.min()+1, ys.max()-ys.min()+1
pw,ph = ib('func/icon-func-play@3x.png'); qw,qh = ib('func/icon-func-pause@3x.png')
print(f'播放 {pw}x{ph}（高 {ph/48:.0%}）  暂停 {qw}x{qh}（高 {qh/48:.0%}）  高差 {abs(ph-qh)}px')
