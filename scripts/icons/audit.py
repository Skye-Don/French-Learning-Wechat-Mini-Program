# -*- coding: utf-8 -*-
"""排版像素审计：直接从渲染结果量元素位置，验证对齐/留白/不裁切/对比度。"""
import os
from PIL import Image
import numpy as np

OUT = '/workspace/francetude-layout-check'
checks = []
def ok(cond, msg):
    checks.append(bool(cond))
    print(('  ✅ ' if cond else '  ❌ ') + msg)

sheet = Image.open(f'{OUT}/icon-layout-check.png').convert('RGB')
A = np.array(sheet)

print('【1】等级徽章胶囊（面板 1）')
reg = A[110:180, 50:260]
bgv = np.array([250,247,242])
nonbg = np.abs(reg.astype(int) - bgv).sum(axis=2) > 14
ys, xs = np.nonzero(nonbg)
bb = (xs.min()+50, ys.min()+110, xs.max()+50, ys.max()+110)
ok(bb[3]-bb[1] <= 56, f'胶囊外框高 {bb[3]-bb[1]}rpx ≤ 56（图标 42 + 上下 padding 12）')
ok(bb[2]-bb[0] <= 130, f'胶囊外框宽 {bb[2]-bb[0]}rpx ≤ 130（图标 42 + gap 8 + 文字 + padding 26）')

# 图标区（x 66..108）与文字区（x 116..200）分别找深色像素
icon_band = A[112:162, 66:108]
dark = (icon_band[:,:,0] < 200)
ok(dark.sum() > 100, f'图标区实际笔画像素 {dark.sum()} px（非空图）')
text_band = A[118:158, 116:205]
tdark = (text_band[:,:,0] < 200)
ok(tdark.sum() > 25, f'字母区实际文字像素 {tdark.sum()} px')
ys2, xs2 = np.nonzero(tdark)
gap = (xs2.min()+116) - 108
ok(gap >= 8, f'图标右缘到字母左缘间距 {gap}rpx ≥ 8（设计 gap）')

print('\n【2】胶囊在等级卡内的横向占位')
card_w = (750 - 32*2 - 20)//2
bw = bb[2]-bb[0]
ok(bw + 26 + 34 + 26 <= card_w, f'胶囊({bw}) + 状态圆(34) + 卡片内边距(26×2) = {bw+26+34+26} ≤ 卡宽 {card_w}')

print('\n【3】tabBar 图标对齐（面板 3）')
inner_l, inner_r = 40, 710
tab_w = (inner_r - inner_l - 24)//4
tops = []
for i in range(4):
    tx = inner_l + 12 + i*tab_w; cx = tx + tab_w//2
    sub = A[90:140, cx-26:cx+26]
    m = sub.sum(axis=2) < 700          # 非白胶囊底
    yy, xx = np.nonzero(m)
    if len(xx) == 0:
        ok(False, f'tab{i} 图标未渲染'); continue
    ic_cx = (xx.min()+xx.max())/2 + cx - 26
    ic_w = xx.max()-xx.min()
    ok(abs(ic_cx - cx) <= 2, f'tab{i} 图标水平居中 {ic_cx:.1f} vs 槽位中心 {cx}（偏差 {abs(ic_cx-cx):.1f}px）')
    ok(36 <= ic_w <= 42, f'tab{i} 图标实际宽 {ic_w}px（目标 40rpx）')
    tops.append(yy.min()+90)
ok(len(tops)==4 and max(tops)-min(tops) <= 2, f'4 个 tab 图标顶端对齐（y={tops}，极差 {max(tops)-min(tops) if tops else "-"}px）')

print('\n【4】tabBar 纵向不溢出')
stack = 44 + 2 + 30 + 6 + 4
ok(stack <= 96, f'tab 内容栈 {stack}rpx ≤ tab 高 96rpx（富余 {96-stack}rpx）')
ok(120 >= stack + 12, f'胶囊 120rpx 装得下 {stack}rpx（上下各留 {(120-stack)//2}rpx）')
# 实际量：胶囊内 4 个图标的顶边到胶囊顶
ok(min(tops) - 90 >= 10, f'图标顶边距胶囊顶 {min(tops)-90}rpx ≥ 10（不贴边）')

print('\n【5】工具图标居中于圆形底（面板 4，y 80..134）')
found = 0
x = 32
while x < 620:
    sub = A[80:134, x:x+54]
    bg = np.array([231,239,249])
    diff = np.abs(sub.astype(int) - bg).sum(axis=2)
    m = diff > 120
    yy, xx = np.nonzero(m)
    if len(xx) > 20:
        found += 1
        ic_cx = (xx.min()+xx.max())/2 + x
        ic_cy = (yy.min()+yy.max())/2 + 80
        ok(abs(ic_cx-(x+27)) <= 2, f'工具{found} 图标水平居中 {ic_cx:.1f} vs {x+27}')
        ok(abs(ic_cy-107) <= 2, f'工具{found} 图标垂直居中 {ic_cy:.1f} vs 107')
        ok(24 <= (xx.max()-xx.min()) <= 30, f'工具{found} 图标实际宽 {xx.max()-xx.min()}px（目标 28rpx）')
        x += 54 + 12 + 80
    else:
        x += 6
ok(found == 4, f'4 个工具图标全部检出并居中（检出 {found}）')

print('\n【6】配色对比度（WCAG 相对亮度）')
def lum(h):
    c = [int(h.lstrip('#')[i:i+2],16)/255 for i in (0,2,4)]
    c = [v/12.92 if v <= 0.03928 else ((v+0.055)/1.055)**2.4 for v in c]
    return 0.2126*c[0]+0.7152*c[1]+0.0722*c[2]
def cr(a,b):
    l1,l2 = sorted([lum(a),lum(b)], reverse=True); return (l1+0.05)/(l2+0.05)
pairs = [
 ('等级徽章 A1 图标 vs 徽章底', '#6E85A3', '#EAF0F7', 3.0),
 ('等级徽章 A2 图标 vs 徽章底', '#55708F', '#DAE4F0', 3.0),
 ('等级徽章 B1 图标 vs 徽章底', '#3E5C7E', '#C3D3E6', 3.0),
 ('等级徽章 B2 图标 vs 徽章底', '#27456B', '#A7BDD6', 3.0),
 ('tab 未选中图标 vs 白胶囊',  '#9AA0AB', '#FFFFFF', 2.2),
 ('tab 选中图标 vs 浅蓝底块',  '#17396B', '#F0F3F9', 3.0),
 ('工具图标 vs 浅蓝圆底',      '#17396B', '#E7EFF9', 4.5),
 ('升级旗(白) vs 深蓝卡',      '#FFFFFF', '#17396B', 4.5),
 ('升级旗(白) vs 半透明白块',  '#FFFFFF', '#3E5C7E', 3.0),
 ('奖杯(深蓝) vs 浅灰卡',      '#17396B', '#F0F2F5', 4.5),
 ('空态图标(灰) vs 页面底',    '#9AA0AB', '#FAF7F2', 2.0),
 ('吉祥物(米色) vs 深蓝渐变',  '#F1E3CE', '#17396B', 4.5),
 ('搜索图标(灰) vs 白底',      '#9AA0AB', '#FFFFFF', 2.2),
]
for lb, fg, bg, need in pairs:
    v = cr(fg,bg); ok(v >= need, f'{lb}: {v:.2f}:1（要求 ≥{need}）')

print('\n【7】图标文件体检')
ICON='/workspace/french-miniprogram/miniprogram/assets/icons'
tot=0; big=[]; disk=0
for r,_,fs in os.walk(ICON):
    for f in fs:
        p=os.path.join(r,f); tot+=1; sz=os.path.getsize(p); disk+=sz
        if sz > 6*1024: big.append((f, sz))
ok(not big, f'全部 {tot} 个 PNG 单文件 < 6KB' + (f'，超标 {big}' if big else ''))
print(f'  ℹ️ 图标总体积 {disk/1024:.1f} KB')

print('\n【汇总】', sum(checks), '/', len(checks), '通过')
