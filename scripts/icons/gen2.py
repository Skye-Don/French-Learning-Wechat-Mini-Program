# -*- coding: utf-8 -*-
"""补齐两枚功能图标：plus（新增）/ list（列表），沿用既有线性描边语言。
   24×24 网格 / stroke-width 1.8 / round cap+join / 单色可染色。"""
import io, os
import cairosvg
from PIL import Image

OUT = '/workspace/french-miniprogram/miniprogram/assets/icons/func'
BLUE = '#17396B'
WHITE = '#FFFFFF'

def svg_plus(stroke):
    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none"
 stroke="{stroke}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
  <path d="M12 5.2v13.6"/><path d="M5.2 12h13.6"/>
</svg>'''

def svg_list(stroke):
    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none"
 stroke="{stroke}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
  <path d="M9.5 6.6H19"/><path d="M9.5 12H19"/><path d="M9.5 17.4H19"/>
  <circle cx="5.2" cy="6.6" r="1.35" fill="{stroke}" stroke="none"/>
  <circle cx="5.2" cy="12" r="1.35" fill="{stroke}" stroke="none"/>
  <circle cx="5.2" cy="17.4" r="1.35" fill="{stroke}" stroke="none"/>
</svg>'''

def render(svg, path, size):
    png = cairosvg.svg2png(bytestring=svg.encode('utf-8'), output_width=size, output_height=size)
    im = Image.open(io.BytesIO(png)).convert('RGBA')
    im.save(path)
    return im

jobs = [
    (svg_plus(BLUE),  'icon-func-plus@3x.png',  48),
    (svg_plus(BLUE),  'icon-func-plus@2x.png',  32),
    (svg_plus(WHITE), 'icon-func-plus-on@3x.png', 48),
    (svg_plus(WHITE), 'icon-func-plus-on@2x.png', 32),
    (svg_list(BLUE),  'icon-func-list@3x.png',  48),
    (svg_list(BLUE),  'icon-func-list@2x.png',  32),
]
for svg, name, size in jobs:
    p = os.path.join(OUT, name)
    render(svg, p, size)
    im = Image.open(p)
    a = im.getchannel('A')
    bbox = a.getbbox()
    print(f'{name:30s} size={im.size} ink_bbox={bbox} ink_px={sum(1 for v in a.getdata() if v>30)}')
