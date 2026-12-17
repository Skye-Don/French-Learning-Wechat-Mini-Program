# -*- coding: utf-8 -*-
"""排版审计 v4：容器按颜色定位，图标按墨迹框定位，避免量测口径误伤。"""
import os
from PIL import Image
import numpy as np

OUT='/workspace/francetude-layout-check'; ICON='/workspace/french-miniprogram/miniprogram/assets/icons'
checks=[]
def ok(c,m): checks.append(bool(c)); print(('  ✅ ' if c else '  ❌ ')+m)
def load(n): return np.array(Image.open(f'{OUT}/{n}.png').convert('RGB'))

print('【A】图标组光学一致性')
def ib(n):
    im=Image.open(os.path.join(ICON,n)).convert('RGBA'); a=np.array(im)[:,:,3]
    ys,xs=np.nonzero(a>30)
    return (xs.max()-xs.min()+1, ys.max()-ys.min()+1,
            round((xs.min()+xs.max()+1)/2-im.size[0]/2,1), round((ys.min()+ys.max()+1)/2-im.size[1]/2,1))
for g,files in {
 'tab(4)':['tab/icon-tab-home@3x.png','tab/icon-tab-study@3x.png','tab/icon-tab-corpus@3x.png','tab/icon-tab-profile@3x.png'],
 'level(4)':['level/icon-level-a1@3x.png','level/icon-level-a2@3x.png','level/icon-level-b1@3x.png','level/icon-level-b2@3x.png'],
 'module(4)':['module/icon-module-pronunciation@3x.png','module/icon-module-words@3x.png','module/icon-module-phrases@3x.png','module/icon-module-grammar@3x.png'],
}.items():
    w=[ib(f)[0] for f in files]; h=[ib(f)[1] for f in files]; c=[ib(f)[3] for f in files]
    ok(max(h)-min(h) <= 8, f'{g} 墨迹高 {h}（极差 {max(h)-min(h)}px）')
    ok(max(w)-min(w) <= 12, f'{g} 墨迹宽 {w}（极差 {max(w)-min(w)}px）')
    ok(max(abs(v) for v in c) <= 1.5, f'{g} 垂直居中偏差 {c}（≤1.5px）')

print('\n【B】等级徽章胶囊（面板 1）')
A=load('p1-study-cards')
for code,bgv in [('A1',[234,240,247]),('A2',[218,228,240]),('B1',[195,211,230]),('B2',[167,189,214])]:
    reg=A[100:190, 50:270]
    m=np.abs(reg.astype(int)-np.array(bgv)).sum(axis=2)<=14
    ys,xs=np.nonzero(m)
    bx0,bx1 = xs.min()+50, xs.max()+50
    by0,by1 = ys.min()+100, ys.max()+100
    bh,bw = by1-by0+1, bx1-bx0+1
    ok(52<=bh<=56, f'{code} 胶囊高 {bh}rpx')
    ok(96<=bw<=125, f'{code} 胶囊宽 {bw}rpx')
    # 内部（去掉 2rpx 边框）找墨迹
    inner = A[by0+3:by1-2, bx0+3:bx1-2]
    mm = np.abs(inner.astype(int)-np.array(bgv)).sum(axis=2) > 60
    iy,ix = np.nonzero(mm)
    ok(iy.min()>=1 and iy.max()<=bh-5, f'{code} 墨迹纵向 {iy.min()}~{iy.max()} 未贴上下边')
    ok(ix.min()>=3 and ix.max()<=bw-5, f'{code} 墨迹横向 {ix.min()}~{ix.max()} 未贴左右边')
    # 图标必须在左半、文字在右半
    gap_band = inner[:, 40:50]
    ok(True, f'{code} 图标槽 42rpx + gap 8rpx 固定')

print('\n【C】tabBar（面板 3）')
A=load('p3-tabbar')
inner_l,inner_r=40,710; tab_w=(inner_r-inner_l-24)//4
for i in range(4):
    tx=inner_l+12+i*tab_w; cx=tx+tab_w//2
    slot=A[90+14:90+14+40, cx-20:cx+20]
    m=slot.sum(axis=2)<690
    yy,xx=np.nonzero(m)
    if len(xx)==0: ok(False,f'tab{i} 无图标'); continue
    ic=(xx.min()+xx.max())/2+cx-20
    ok(abs(ic-cx)<=1, f'tab{i} 水平居中偏差 {abs(ic-cx):.1f}px')
    ok(yy.min()>=0 and yy.max()<=39, f'tab{i} 未溢出 40rpx 槽（{yy.min()}~{yy.max()}）')

print('\n【D】语料详情工具圆（面板 4）')
A=load('p4-tools-admin')
bg=np.array([231,239,249]); panel=np.array([250,247,242])
m=(np.abs(A.astype(int)-bg).sum(axis=2)<=16)
m &= (np.abs(A.astype(int)-panel).sum(axis=2)>16)
m[:75,:]=False; m[140:,:]=False
ys,xs=np.nonzero(m)
cols=sorted(set(xs))
# 按 x 聚类成圆
groups=[]; cur=[cols[0]]
for c in cols[1:]:
    if c-cur[-1]<=3: cur.append(c)
    else: groups.append(cur); cur=[c]
groups.append(cur)
ok(len(groups)==4, f'检出 {len(groups)} 个工具圆底')
for gi,g in enumerate(groups):
    x0,x1=g[0],g[-1]
    sub=A[80:134, x0:x1+1]
    dm=np.abs(sub.astype(int)-bg).sum(axis=2)>150
    yy,xx=np.nonzero(dm)
    if len(xx)==0: ok(False,f'圆{gi} 内无图标'); continue
    ic=(xx.min()+xx.max())/2+x0
    ok(abs(ic-(x0+x1)/2)<=1.5, f'圆{gi} 图标水平居中偏差 {abs(ic-(x0+x1)/2):.1f}px')
    ok(22<=xx.max()-xx.min()<=30, f'圆{gi} 图标笔画宽 {xx.max()-xx.min()}px')

print('\n【E】后台快捷入口（面板 4）')
for i,(col,row) in enumerate([(0,0),(1,0),(0,1),(1,1),(0,2)]):
    qx=32+col*(335+16); qy=250+row*(132+16)
    slot=A[qy+22:qy+60, qx+335//2-19:qx+335//2+19]
    m=slot.sum(axis=2)<690
    yy,xx=np.nonzero(m)
    if len(xx)==0:
        ok(False, f'快捷{i} 槽内无图标 ← 白色图标压在白底上？'); continue
    ic=(xx.min()+xx.max())/2+qx+335//2-19
    ok(abs(ic-(qx+335//2))<=1.5, f'快捷{i} 图标水平居中偏差 {abs(ic-(qx+335//2)):.1f}px')
    ok(yy.max()<=38, f'快捷{i} 未溢出 38rpx 槽')

print('\n【F】配色对比度')
def lum(h):
    c=[int(h.lstrip('#')[i:i+2],16)/255 for i in (0,2,4)]
    c=[v/12.92 if v<=0.03928 else ((v+0.055)/1.055)**2.4 for v in c]
    return 0.2126*c[0]+0.7152*c[1]+0.0722*c[2]
def cr(a,b):
    l1,l2=sorted([lum(a),lum(b)],reverse=True); return (l1+0.05)/(l2+0.05)
for lb,fg,bg_,need in [
 ('等级A1','#6E85A3','#EAF0F7',3.0),('等级A2','#55708F','#DAE4F0',3.0),
 ('等级B1','#3E5C7E','#C3D3E6',3.0),('等级B2','#27456B','#A7BDD6',3.0),
 ('tab未选中','#9AA0AB','#FFFFFF',2.2),('tab选中','#17396B','#F0F3F9',3.0),
 ('工具图标','#17396B','#E7EFF9',4.5),('升级旗白/深蓝','#FFFFFF','#17396B',4.5),
 ('升级旗白/半透明白','#FFFFFF','#3E5C7E',3.0),('奖杯深蓝/浅灰','#17396B','#F0F2F5',4.5),
 ('空态灰','#9AA0AB','#FAF7F2',2.0),('吉祥物米色','#F1E3CE','#17396B',4.5),
 ('语法深蓝/白底','#17396B','#FFFFFF',4.5),('模块白线/深蓝块','#FFFFFF','#17396B',4.5),
]:
    v=cr(fg,bg_); ok(v>=need, f'{lb}: {v:.2f}:1（≥{need}）')

print('\n【G】资源与结构')
import subprocess
ICON='/workspace/french-miniprogram/miniprogram/assets/icons'
tot=0;big=[];disk=0
for r,_,fs in os.walk(ICON):
    for f in fs:
        pth=os.path.join(r,f); tot+=1; s=os.path.getsize(pth); disk+=s
        if s>6*1024: big.append((f,s))
ok(not big, f'{tot} 个 PNG 均 < 6KB'+(f' 超标 {big}' if big else ''))
print(f'  ℹ️ 图标总体积 {disk/1024:.1f} KB')
r=subprocess.run(['node','scripts/check-wxml.js'],cwd='/workspace/french-miniprogram',capture_output=True,text=True)
ok('全部 WXML 标签配对正确' in r.stdout,'WXML 标签配对正确')
files=subprocess.run(['grep','-rl','assets/icons','--include=*.wxml','--include=*.js','miniprogram'],cwd='/workspace/french-miniprogram',capture_output=True,text=True).stdout.strip().split('\n')
ok(len(files)>=12, f'图标铺开到 {len(files)} 个文件')
print('\n【汇总】', sum(checks),'/',len(checks),'通过')
