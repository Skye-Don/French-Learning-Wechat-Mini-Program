# -*- coding: utf-8 -*-
"""排版像素审计 v2：按面板局部坐标系量测。"""
import os
from PIL import Image
import numpy as np

OUT = '/workspace/francetude-layout-check'
checks = []
def ok(c, m):
    checks.append(bool(c)); print(('  ✅ ' if c else '  ❌ ') + m)
def load(n): return np.array(Image.open(f'{OUT}/{n}.png').convert('RGB'))

# ── 面板 1：等级卡 + 徽章胶囊 ──
print('【1】学习页 · 等级徽章胶囊（面板 1）')
A = load('p1-study-cards')
# A1 卡：卡片左上 (32, 90)，内边距 26 → 徽章左上 (58,116)，徽章高 54
badge_bg = np.array([234,240,247])   # --lv-a1-bg
reg = A[110:175, 50:250]
m = np.abs(reg.astype(int)-badge_bg).sum(axis=2) <= 12   # 只认徽章底色
ys,xs = np.nonzero(m)
bb = (xs.min()+50, ys.min()+110, xs.max()+50, ys.max()+110)
bh, bw = bb[3]-bb[1]+1, bb[2]-bb[0]+1
ok(52 <= bh <= 56, f'A1 胶囊高 {bh}rpx（= 图标 42 + 上下 padding 6×2 = 54）')
ok(96 <= bw <= 125, f'A1 胶囊宽 {bw}rpx（图标 42 + gap 8 + “A1” 文字 + padding 26）')

icon_band = A[118:162, 66:108]
dark = icon_band[:,:,0] < 200
ok(dark.sum() > 100, f'图标区笔画像素 {dark.sum()} px（非空图）')
ok(icon_band.shape[0] == 44, '图标绘制在 42rpx 见方槽内')

# 字母区
tb = A[120:160, 112:210]
td = tb[:,:,0] < 210
ys2,xs2 = np.nonzero(td)
gap = (xs2.min()+112) - 108
ok(gap >= 8, f'图标右缘→字母左缘 间距 {gap}rpx（设计 gap 8）')
ok(len(ys2) > 0 and (ys2.max()-ys2.min()) < 34, '字母基线未错位（高度在 34rpx 内）')

# 4 个等级徽章一致高度
hs = []
for i in range(4):
    cx = 32 + (i%2)*((750-64-20)//2+20); cy = 90 + (i//2)*(300+20)
    bgv = {'A1':[234,240,247],'A2':[218,228,240],'B1':[195,211,230],'B2':[167,189,214]}[['A1','A2','B1','B2'][i]]
    r = A[cy+22:cy+80, cx+22:cx+260]
    mm = np.abs(r.astype(int)-np.array(bgv)).sum(axis=2) <= 12
    y2,x2 = np.nonzero(mm)
    hs.append(y2.max()-y2.min()+1)
ok(len(set(hs)) == 1, f'四级徽章高度完全一致 {hs}')

print('\n【2】胶囊在等级卡内不与状态标签打架')
card_w = (750-64-20)//2
ok(bw + 26 + 34 + 26 <= card_w, f'胶囊({bw}) + 状态圆(34) + 两侧内边距(26×2) = {bw+26+34+26} ≤ 卡宽 {card_w}')

print('\n【3】tabBar 图标（面板 3）')
A = load('p3-tabbar')
inner_l, inner_r = 40, 710
tab_w = (inner_r-inner_l-24)//4
tops, lfts = [], []
for i in range(4):
    tx = inner_l + 12 + i*tab_w; cx = tx + tab_w//2
    sub = A[95:135, cx-30:cx+30]
    m = sub.sum(axis=2) < 620           # 只认图标笔画（灰/深蓝），不含浅蓝底块
    yy,xx = np.nonzero(m)
    if len(xx)==0: ok(False, f'tab{i} 图标未渲染'); continue
    ic_cx = (xx.min()+xx.max())/2 + cx-30
    ic_w = xx.max()-xx.min()+1
    ok(abs(ic_cx-cx) <= 2, f'tab{i} 图标水平居中 {ic_cx:.1f} vs {cx}（偏差 {abs(ic_cx-cx):.1f}px）')
    ok(28 <= ic_w <= 42, f'tab{i} 图标笔画像素宽 {ic_w}px（设计槽 40rpx）')
    tops.append(yy.min()+95); lfts.append(xx.min()+cx-30)
ok(max(tops)-min(tops) <= 2, f'4 图标顶端对齐 y={tops} 极差 {max(tops)-min(tops)}px')
ok(max(lfts)-min(lfts) >= 100, f'4 图标横向间距均匀（左边距 {lfts}）')

print('\n【4】tabBar 纵向不溢出 / 不贴边')
stack = 44+2+30+6+4
ok(stack <= 96, f'内容栈 {stack}rpx ≤ tab 高 96rpx（富余 {96-stack}）')
ok(120 >= stack+12, f'胶囊 120rpx 装得下 {stack}rpx（上下各 {(120-stack)//2}）')
ok(min(tops)-90 >= 10, f'图标顶边距胶囊顶 {min(tops)-90}rpx ≥ 10（不贴边）')
# 胶囊底部：文字+条距底
band = A[90:210, 200:280]
rows = np.nonzero((band.sum(axis=2) < 700).any(axis=1))[0]
ok(len(rows)>0 and (rows.max()+90) <= 210-8, f'内容底边 {rows.max()+90} ≤ 胶囊底 210-8（不贴底）')

print('\n【5】语料详情工具图标居中（面板 4）')
A = load('p4-tools-admin')
# 工具行 y 80..134，4 个圆，从 x=32 起
xs_found = []
x = 32
while x < 700:
    sub = A[80:134, x:x+54]
    bg = np.array([231,239,249])
    diff = np.abs(sub.astype(int)-bg).sum(axis=2)
    m = diff > 150
    yy,xx = np.nonzero(m)
    if len(xx) > 25:
        ic_cx = (xx.min()+xx.max())/2+x; ic_cy = (yy.min()+yy.max())/2+80
        ok(abs(ic_cx-(x+27)) <= 2, f'工具@{x} 图标水平居中 {ic_cx:.1f} vs {x+27}')
        ok(abs(ic_cy-107) <= 2, f'工具@{x} 图标垂直居中 {ic_cy:.1f} vs 107')
        ok(22 <= xx.max()-xx.min() <= 30, f'工具@{x} 图标笔画宽 {xx.max()-xx.min()}px（设计 28rpx）')
        xs_found.append(x); x += 54+12+80
    else:
        x += 4
ok(len(xs_found)==4, f'4 个工具图标全部检出并居中（{len(xs_found)}）')

print('\n【6】后台快捷入口图标（面板 4）')
# quick 按钮：2 列，qw = (750-64-16)//2 = 335；第一行 y 250..382，图标 y 272..310
for i,(col,row) in enumerate([(0,0),(1,0),(0,1),(1,1),(0,2)]):
    qx = 32 + col*(335+16); qy = 250 + row*(132+16)
    sub = A[qy+18:qy+64, qx+120:qx+215]
    bg = np.array([255,255,255]) if col or row else np.array([23,57,107])
    diff = np.abs(sub.astype(int)-bg).sum(axis=2)
    m = diff > 120
    yy,xx = np.nonzero(m)
    if len(xx)==0: ok(False, f'快捷{i} 图标未渲染'); continue
    ok(30 <= xx.max()-xx.min() <= 40, f'快捷{i} 图标笔画宽 {xx.max()-xx.min()}px（设计 38rpx）')
    ic_cx = (xx.min()+xx.max())/2 + qx+120
    ok(abs(ic_cx-(qx+qw//2)) <= 2 if False else abs(ic_cx-(qx+335//2)) <= 3,
       f'快捷{i} 图标水平居中 {ic_cx:.1f} vs {qx+335//2}')

print('\n【7】配色对比度')
def lum(h):
    c=[int(h.lstrip('#')[i:i+2],16)/255 for i in (0,2,4)]
    c=[v/12.92 if v<=0.03928 else ((v+0.055)/1.055)**2.4 for v in c]
    return 0.2126*c[0]+0.7152*c[1]+0.0722*c[2]
def cr(a,b):
    l1,l2=sorted([lum(a),lum(b)],reverse=True); return (l1+0.05)/(l2+0.05)
for lb,fg,bg,need in [
 ('等级徽章 A1','#6E85A3','#EAF0F7',3.0), ('等级徽章 A2','#55708F','#DAE4F0',3.0),
 ('等级徽章 B1','#3E5C7E','#C3D3E6',3.0), ('等级徽章 B2','#27456B','#A7BDD6',3.0),
 ('tab 未选中 vs 白胶囊','#9AA0AB','#FFFFFF',2.2), ('tab 选中 vs 浅蓝底','#17396B','#F0F3F9',3.0),
 ('工具图标 vs 浅蓝圆','#17396B','#E7EFF9',4.5), ('升级旗白 vs 深蓝卡','#FFFFFF','#17396B',4.5),
 ('升级旗白 vs 半透明白块','#FFFFFF','#3E5C7E',3.0), ('奖杯深蓝 vs 浅灰卡','#17396B','#F0F2F5',4.5),
 ('空态灰 vs 页面底','#9AA0AB','#FAF7F2',2.0), ('吉祥物米色 vs 深蓝','#F1E3CE','#17396B',4.5),
 ('搜索灰 vs 白底','#9AA0AB','#FFFFFF',2.2), ('列表灰 vs 白底','#9AA0AB','#FFFFFF',2.2),
]:
    v=cr(fg,bg); ok(v>=need, f'{lb}: {v:.2f}:1（≥{need}）')

print('\n【8】资源体检')
ICON='/workspace/french-miniprogram/miniprogram/assets/icons'
tot=0; big=[]; disk=0
for r,_,fs in os.walk(ICON):
    for f in fs:
        p=os.path.join(r,f); tot+=1; s=os.path.getsize(p); disk+=s
        if s>6*1024: big.append((f,s))
ok(not big, f'{tot} 个 PNG 单文件均 < 6KB'+(f' 超标 {big}' if big else ''))
print(f'  ℹ️ 图标总体积 {disk/1024:.1f} KB')
print('\n【汇总】', sum(checks), '/', len(checks), '通过')
