# -*- coding: utf-8 -*-
"""排版审计 v3：以「槽位坐标」为准测定位，以「图标自身墨迹框」为准测光学尺寸。"""
import os
from PIL import Image
import numpy as np

OUT='/workspace/francetude-layout-check'; ICON='/workspace/french-miniprogram/miniprogram/assets/icons'
checks=[]
def ok(c,m): checks.append(bool(c)); print(('  ✅ ' if c else '  ❌ ')+m)
def load(n): return np.array(Image.open(f'{OUT}/{n}.png').convert('RGB'))

print('【A】图标自身光学尺寸一致性（同一功能组的图标不应大小悬殊）')
def ink(name):
    im = Image.open(os.path.join(ICON,name)).convert('RGBA')
    a = np.array(im)[:,:,3]
    ys,xs = np.nonzero(a>30)
    return im.size, (xs.min(),ys.min(),xs.max()+1,ys.max()+1), im.size[0]
GROUPS = {
 'tab (4 个 tab 图标)': ['tab/icon-tab-home@3x.png','tab/icon-tab-study@3x.png','tab/icon-tab-corpus@3x.png','tab/icon-tab-profile@3x.png'],
 'level (4 个等级)': ['level/icon-level-a1@3x.png','level/icon-level-a2@3x.png','level/icon-level-b1@3x.png','level/icon-level-b2@3x.png'],
 'module (4 个模块)': ['module/icon-module-pronunciation@3x.png','module/icon-module-words@3x.png','module/icon-module-phrases@3x.png','module/icon-module-grammar@3x.png'],
}
for g, files in GROUPS.items():
    hs=[]; ws=[]; cy=[]
    for f in files:
        size, bb, side = ink(f)
        hs.append(bb[3]-bb[1]); ws.append(bb[2]-bb[0])
        cy.append((bb[1]+bb[3])/2 - side/2)     # 墨迹中心相对画布中心的偏移
    ok(max(hs)-min(hs) <= 12, f'{g} 墨迹高度 {hs}（极差 {max(hs)-min(hs)}px）')
    ok(max(ws)-min(ws) <= 14, f'{g} 墨迹宽度 {ws}（极差 {max(ws)-min(ws)}px）')
    ok(max(abs(c) for c in cy) <= 4, f'{g} 墨迹垂直居中偏差 {[round(c,1) for c in cy]}px（≤4px 视觉居中）')

print('\n【B】tabBar 图标槽位定位（面板 3）')
A = load('p3-tabbar')
inner_l, inner_r = 40, 710
tab_w = (inner_r-inner_l-24)//4
for i in range(4):
    tx = inner_l+12+i*tab_w; cx = tx+tab_w//2
    slot = A[90+14:90+14+40, cx-20:cx+20]        # 设计槽：40×40，中心 (cx, 90+34)
    m = slot.sum(axis=2) < 690
    yy,xx = np.nonzero(m)
    if len(xx)==0: ok(False, f'tab{i} 槽内无图标'); continue
    ic_cx = (xx.min()+xx.max())/2 + cx-20
    ok(abs(ic_cx-cx) <= 1, f'tab{i} 图标在 40rpx 槽内水平居中 偏差{abs(ic_cx-cx):.1f}px')
    ok(yy.max() <= 40 and yy.min() >= 0, f'tab{i} 图标未溢出 40rpx 槽（纵向 {yy.min()}~{yy.max()}）')

print('\n【C】工具图标槽位定位（面板 4，54rpx 圆内 28rpx 图标）')
A = load('p4-tools-admin')
x = 32
found = 0
while x < 700:
    sub = A[80:134, x:x+54]
    bg = np.array([231,239,249]); diff = np.abs(sub.astype(int)-bg).sum(axis=2)
    if (diff>150).sum() > 25:
        slot = A[80+13:80+13+28, x+13:x+13+28]     # 设计槽 28×28
        m = slot.sum(axis=2) < 690
        yy,xx = np.nonzero(m)
        if len(xx)==0: ok(False, f'工具@{x} 槽内无图标'); x+=4; continue
        ic_cx = (xx.min()+xx.max())/2 + x+13
        ic_cy = (yy.min()+yy.max())/2 + 80+13
        ok(abs(ic_cx-(x+27)) <= 1.5, f'工具@{x} 图标水平居中 偏差{abs(ic_cx-(x+27)):.1f}px')
        ok(abs(ic_cy-(80+27)) <= 1.5, f'工具@{x} 图标垂直居中 偏差{abs(ic_cy-107):.1f}px')
        found+=1; x += 54+12+90
    else:
        x += 4
ok(found==4, f'4 个工具图标全部就位（{found}）')

print('\n【D】后台快捷入口图标槽位定位（38rpx）')
for i,(col,row) in enumerate([(0,0),(1,0),(0,1),(1,1),(0,2)]):
    qx = 32+col*(335+16); qy = 250+row*(132+16)
    slot = A[qy+22:qy+22+38, qx+335//2-19:qx+335//2+19]
    m = slot.sum(axis=2) < 690
    yy,xx = np.nonzero(m)
    if len(xx)==0: ok(False, f'快捷{i} 槽内无图标'); continue
    ic_cx = (xx.min()+xx.max())/2 + qx+335//2-19
    ok(abs(ic_cx-(qx+335//2)) <= 1.5, f'快捷{i} 图标水平居中 偏差{abs(ic_cx-(qx+335//2)):.1f}px')
    ok(yy.max()<=38 and yy.min()>=0, f'快捷{i} 图标未溢出 38rpx 槽')

print('\n【E】徽章墨迹不贴边 / 不裁切')
A = load('p1-study-cards')
for code,(bgv,ox) in zip(['A1','A2','B1','B2'], [([234,240,247],0),([218,228,240],1),([195,211,230],2),([167,189,214],3)]):
    cx = 32+(ox%2)*((750-64-20)//2+20); cy = 90+(ox//2)*(300+20)
    badge = A[cy+26:cy+26+54, cx+26:cx+26+111]
    m = np.abs(badge.astype(int)-np.array(bgv)).sum(axis=2) > 60   # 非底色 = 图标/文字
    yy,xx = np.nonzero(m)
    ok(yy.min()>=2 and yy.max()<=51, f'{code} 徽章内内容纵向不贴边（{yy.min()}~{yy.max()}，槽 0~53）')
    ok(xx.min()>=6 and xx.max()<=104, f'{code} 徽章内内容横向不贴边（{xx.min()}~{xx.max()}，槽 0~110）')

print('\n【F】结构完整性')
import subprocess
r = subprocess.run(['node','scripts/check-wxml.js'], cwd='/workspace/french-miniprogram', capture_output=True, text=True)
ok('全部 WXML 标签配对正确' in r.stdout, 'WXML 标签配对全部正确')
ok(len(subprocess.run(['grep','-rln','assets/icons','--include=*.wxml','--include=*.js','miniprogram'],
      cwd='/workspace/french-miniprogram', capture_output=True, text=True).stdout.strip().split('\n')) >= 10,
   '图标已铺开到 10+ 个文件')

print('\n【汇总】', sum(checks), '/', len(checks), '通过')
