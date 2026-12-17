# -*- coding: utf-8 -*-
"""排版验证图：按真实 WXSS 数值渲染改动后的 UI 片段（1rpx = 1px）。
   目的：肉眼确认图标/徽章/tabBar 的对齐、留白、视觉重量。"""
import os
from PIL import Image, ImageDraw, ImageFont

ICON = '/workspace/french-miniprogram/miniprogram/assets/icons'
CJK_S = '/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc'
CJK_B = '/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc'
SERIF_B = '/usr/share/fonts/opentype/noto/NotoSerifCJK-Bold.ttc'
SERIF_R = '/usr/share/fonts/truetype/liberation/LiberationSerif-Regular.ttf'
OUT = '/workspace/francetude-layout-check'

C = dict(blue='#17396B', blue_mid='#2A5AA0', blue_soft='#E7EFF9', red='#D8483A',
         cream='#FAF7F2', ink='#17181C', ink2='#565B66', ink3='#9AA0AB', line='#EDE8DF')
LV = {
 'A1': ('#EAF0F7', '#6E85A3', (110,133,163,56)),
 'A2': ('#DAE4F0', '#55708F', (85,112,143,71)),
 'B1': ('#C3D3E6', '#3E5C7E', (62,92,126,82)),
 'B2': ('#A7BDD6', '#27456B', (39,69,107,97)),
}
def F(p, s): return ImageFont.truetype(p, s)
def rgba(c, a):
    c = c.lstrip('#'); return (int(c[0:2],16), int(c[2:4],16), int(c[4:6],16), a)
def rr(d, box, r, fill=None, outline=None, width=1):
    d.rounded_rectangle(box, radius=r, fill=fill, outline=outline, width=width)
def icon_img(name, size):
    im = Image.open(os.path.join(ICON, name)).convert('RGBA')
    return im.resize((size, size), Image.LANCZOS)
def put(base, name, x, y, size):
    """x,y = 左上角"""
    base.alpha_composite(icon_img(name, size), (int(x), int(y)))

W = 750
def new_panel(h, bg=C['cream']):
    im = Image.new('RGBA', (W, h), bg)
    return im, ImageDraw.Draw(im)

def label(d, xy, text, size=22, fill=C['ink3'], font=CJK_S):
    d.text(xy, text, font=F(font, size), fill=fill)

# ══════════════════════════════════════════════════════
# 面板 1：学习页等级卡 2×2（.lvcard + 新徽章胶囊）
# ══════════════════════════════════════════════════════
PAGE_PAD = 32          # .px = --sp-4
GAP = 20               # .lvgrid gap
CARD_W = (W - PAGE_PAD*2 - GAP)//2
CARD_H = 300
ROW = [('A1','done'), ('A2','current'), ('B1','next'), ('B2','next')]
FR = ['La vie quotidienne','Les premières démarches','Les idées abstraites','La presse et le débat']
ZH = ['生活与日常','办事与沟通','观点与论述','时事与观点']

def lvcode(d, base, x, y, code, sm=False):
    """返回徽章宽度。数值与 app.wxss 一致。"""
    bg, fg, bd = LV[code]
    ico_sz = 32 if sm else 42
    gap = 6 if sm else 8
    pad_l, pad_r = (6 if sm else 8), (14 if sm else 18)
    fs = 24 if sm else 30
    fnt = F(SERIF_R, fs)
    tw = int(d.textlength(code, font=fnt))
    w = pad_l + ico_sz + gap + tw + pad_r
    h = (4 if sm else 6) + ico_sz + (4 if sm else 6)
    rr(d, (x, y, x+w, y+h), 999, fill=bg, outline=bd, width=1)
    put(base, f'level/icon-level-{code.lower()}@3x.png', x+pad_l, y+(4 if sm else 6), ico_sz)
    d.text((x+pad_l+ico_sz+gap, y+h/2), code, font=fnt, fill=fg, anchor='lm')
    return w, h

panels = []
p, d = new_panel(120 + CARD_H*2 + 40)
label(d, (PAGE_PAD, 40), '① 学习页 · 等级卡（.lvcard 2×2）', 26, C['ink'], CJK_B)
y0 = 90
for i, (code, state) in enumerate(ROW):
    cx = PAGE_PAD + (i % 2) * (CARD_W + GAP)
    cy = y0 + (i // 2) * (CARD_H + GAP)
    rr(d, (cx, cy, cx+CARD_W, cy+CARD_H), 36, fill='#FFFFFF', outline=rgba('#EDE8DF', 230), width=1)
    # .lvcard__top
    bw, bh = lvcode(d, p, cx+26, cy+26, code)
    if state == 'done':
        d.ellipse((cx+CARD_W-26-34, cy+26, cx+CARD_W-26, cy+26+34), fill='#2E7D4F')
        d.text((cx+CARD_W-43, cy+43), '✓', font=F(CJK_B, 20), fill='#FFFFFF', anchor='mm')
    elif state == 'current':
        tw = int(d.textlength('当前', font=F(CJK_B, 18))) + 28
        rr(d, (cx+CARD_W-26-tw, cy+26, cx+CARD_W-26, cy+26+34), 999, fill=C['blue_soft'])
        d.text((cx+CARD_W-26-tw/2, cy+43), '当前', font=F(CJK_B, 18), fill=C['blue'], anchor='mm')
    d.text((cx+26, cy+118), FR[i], font=F(SERIF_R, 30), fill=C['ink'])
    d.text((cx+26, cy+160), ZH[i], font=F(CJK_S, 21), fill=C['ink3'])
    st = {'done':'已通过','current':'当前水平','next':'未解锁'}[state]
    d.text((cx+26, cy+CARD_H-56), st, font=F(CJK_S, 20), fill=C['ink3'])
    d.text((cx+CARD_W-40, cy+CARD_H-58), '›', font=F(SERIF_R, 32), fill=C['ink3'], anchor='mm')
panels.append(p)

# ══════════════════════════════════════════════════════
# 面板 2：升级测试入口 + 满级态
# ══════════════════════════════════════════════════════
p, d = new_panel(300)
label(d, (PAGE_PAD, 40), '② 学习页 · 升级测试入口（.lvtest）', 26, C['ink'], CJK_B)
y = 80
for (ico_name, title, sub, on) in [
    ('func/icon-func-level-up@3x.png', 'Passer le test B2', '答对 8 / 10 题即可解锁下一级', True),
    ('func/icon-func-trophy@3x.png',  'Niveau B2 atteint',  '已是最高等级 · 继续精进你的表达', False)]:
    rr(d, (PAGE_PAD, y, W-PAGE_PAD, y+132), 36, fill=(C['blue'] if on else rgba('#17396B', 15)),
       outline=(None if on else rgba('#17396B', 12)), width=1)
    # .lvtest__i
    rr(d, (PAGE_PAD+28, y+26, PAGE_PAD+28+56, y+26+56), 16,
       fill=(rgba('#FFFFFF', 46) if on else rgba('#17396B', 26)))
    put(p, ico_name, PAGE_PAD+28+11, y+26+11, 34)
    d.text((PAGE_PAD+28+56+20, y+44), title, font=F(CJK_S, 28), fill=('#FFFFFF' if on else C['ink2']), anchor='lm')
    d.text((PAGE_PAD+28+56+20, y+78), sub, font=F(CJK_S, 20),
           fill=('#FFFFFF' if on else C['ink3']), anchor='lm')
    if on:
        d.text((W-PAGE_PAD-28-14, y+66), '→', font=F(CJK_S, 32), fill='#FFFFFF', anchor='rm')
    y += 132 + 24
panels.append(p)

# ══════════════════════════════════════════════════════
# 面板 3：自定义 tabBar
# ══════════════════════════════════════════════════════
p, d = new_panel(230, '#F2EFE9')
label(d, (PAGE_PAD, 30), '③ 自定义 tabBar（.tabbar__inner 高 120rpx）', 26, C['ink'], CJK_B)
TABS = [('首页','Accueil','home',0), ('学习','Étude','study',1),
        ('语料','Corpus','corpus',0), ('我的','Moi','profile',0)]
inner_l, inner_r = 40, W-40
inner_t, inner_h = 90, 120
rr(d, (inner_l, inner_t, inner_r, inner_t+inner_h), 999, fill=(255,255,255,240), outline=(255,255,255,235), width=1)
tab_w = (inner_r - inner_l - 24)//4
for i, (zh, fr, key, on) in enumerate(TABS):
    tx = inner_l + 12 + i*tab_w
    if on:
        rr(d, (tx+tab_w//2-22, inner_t+12, tx+tab_w//2+22, inner_t+12+44), 14, fill=rgba('#17396B', 18))
    put(p, f'tab/icon-tab-{key}{"-on" if on else ""}@3x.png', tx+tab_w//2-20, inner_t+14, 40)
    d.text((tx+tab_w//2, inner_t+12+44+2+15), zh, font=F(CJK_B if on else CJK_S, 27 if on else 26),
           fill=(C['blue'] if on else '#9AA0AB'), anchor='mm')
    if on:
        rr(d, (tx+tab_w//2-14, inner_t+12+44+2+30+6, tx+tab_w//2+14, inner_t+12+44+2+30+6+4), 4, fill=C['blue'])
panels.append(p)

# ══════════════════════════════════════════════════════
# 面板 4：语料详情工具行 + 后台快捷入口
# ══════════════════════════════════════════════════════
p, d = new_panel(430)
label(d, (PAGE_PAD, 30), '④ 语料详情 · 工具行（.tool__icon 54rpx 圆）', 26, C['ink'], CJK_B)
TOOLS = [('func/icon-func-play@3x.png','播放原文',False),
         ('func/icon-func-copy@3x.png','复制',False),
         ('func/icon-func-translate@3x.png','译文',False),
         ('func/icon-func-pause@3x.png','暂停',True)]
x = PAGE_PAD
for name, lab, on in TOOLS:
    rr(d, (x, 80, x+54, 80+54), 27, fill=(C['blue'] if on else C['blue_soft']))
    put(p, name, x+13, 80+13, 28)
    d.text((x+27, 80+54+8+11), lab, font=F(CJK_S, 22), fill=C['ink2'], anchor='mm')
    x += 54 + 12 + max(60, int(d.textlength(lab, font=F(CJK_S,22)))) + 40
label(d, (PAGE_PAD, 210), '⑤ 后台看板 · 快捷入口（.quick__btn 132rpx 高）', 26, C['ink'], CJK_B)
QUICK = [('func/icon-func-plus-on@3x.png','Nouveau corpus','Nouveau corpus',True),
         ('func/icon-func-list@3x.png','Corpus','Corpus & révision',False),
         ('module/icon-module-grammar@3x.png','Grammaire','Grammaire',False),
         ('admin/icon-admin-mic@3x.png','Audio','Enregistrer la voix',False),
         ('func/icon-func-cards@3x.png','Cartes','Cartes & expressions',False)]
qw = (W - PAGE_PAD*2 - 16)//2
for i, (name, t1, t2, on) in enumerate(QUICK):
    qx = PAGE_PAD + (i%2)*(qw+16); qy = 250 + (i//2)*(132+16)
    rr(d, (qx, qy, qx+qw, qy+132), 36, fill=(C['blue'] if on else '#FFFFFF'),
       outline=(None if on else C['line']), width=1)
    ic = icon_img(name, 38); px = qx + qw//2 - 19; py = qy + 22
    p.alpha_composite(ic, (int(px), int(py)))
    d.text((qx+qw//2, qy+22+38+8+11), t1, font=F(CJK_S, 23), fill=('#FFFFFF' if on else C['ink2']), anchor='mm')
    d.text((qx+qw//2, qy+22+38+8+23+8+9), t2, font=F(CJK_S, 17),
           fill=(rgba('#FFFFFF',140) if on else C['ink3']), anchor='mm')
panels.append(p)

# ══════════════════════════════════════════════════════
# 面板 5：我的页头部徽章（sm）+ 头像引导
# ══════════════════════════════════════════════════════
p, d = new_panel(330)
label(d, (PAGE_PAD, 30), '⑥ 我的页 · 等级徽章（lvcode--sm）+ 头像授权引导', 26, C['ink'], CJK_B)
# 头部
bw, bh = lvcode(d, p, PAGE_PAD, 80, 'A1', sm=True)
d.text((PAGE_PAD+bw+12, 80+bh/2), 'Débutant', font=F(CJK_S, 24), fill=C['ink2'], anchor='lm')
# 头像引导卡
cx, cy, cw = PAGE_PAD+40, 170, W-PAGE_PAD*2-80
rr(d, (cx, cy, cx+cw, cy+150), 36, fill='#FFFFFF', outline=C['line'], width=1)
# 深蓝渐变圆 + 吉祥物剪影（米色）
for i in range(112):
    t = i/111
    c = (int(23+(74-23)*t), int(57+(123-57)*t), int(107+(183-107)*t))
    d.ellipse((cx+40+i*0.5, cy+22+i*0.5, cx+40+112-i*0.5, cy+22+112-i*0.5), fill=c)
put(p, 'func/icon-func-avatar@3x.png', cx+40+27, cy+22+27, 58)
d.text((cx+180, cy+66), 'Afficher votre avatar ?', font=F(SERIF_B, 30), fill=C['blue'], anchor='lm')
d.text((cx+40, cy+160), '头像引导弹层里的吉祥物剪影（米色，压在深蓝渐变圆上）', font=F(CJK_S, 20), fill=C['ink3'])
panels.append(p)

# ══════════════════════════════════════════════════════
sheet_h = sum(x.height for x in panels) + 20*(len(panels)-1)
sheet = Image.new('RGBA', (W, sheet_h), C['cream'])
yy = 0
for pn in panels:
    sheet.alpha_composite(pn, (0, yy)); yy += pn.height + 20
sheet.convert('RGB').save(os.path.join(OUT, 'icon-layout-check.png'), quality=95)
print('输出:', os.path.join(OUT, 'icon-layout-check.png'), sheet.size)

# ── 逐面板单独落盘（审计脚本按面板局部坐标系量测） ──
NAMES = ['p1-study-cards', 'p2-leveltest', 'p3-tabbar', 'p4-tools-admin', 'p5-profile']
for nm, pn in zip(NAMES, panels):
    pn.convert('RGB').save(os.path.join(OUT, nm + '.png'))
    print('  面板落盘:', nm + '.png', pn.size)
