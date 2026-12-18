#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
图标落位点对比度审计（WCAG 相对亮度公式）

对每一个「图标 → 落位点底色」的组合，读取 PNG 中 alpha>200 像素的主色，
与真实底色（含半透明叠加后的合成色）计算对比度，判断是否存在「隐形」风险。

用法：
    python3 scripts/icons/audit-contrast.py
"""

import os
import sys
from collections import Counter

from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
PNG_DIR = os.path.join(ROOT, 'miniprogram', 'assets', 'icons')


# ------------------------------------------------------------------ 颜色工具
def hex_to_rgb(h):
    h = h.lstrip('#')
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))


def rgb_to_hex(rgb):
    return '#%02X%02X%02X' % tuple(max(0, min(255, int(round(v)))) for v in rgb)


def blend(fg_hex, fg_alpha, bg_hex):
    """半透明前景叠加到不透明背景上的合成色"""
    f = hex_to_rgb(fg_hex)
    b = hex_to_rgb(bg_hex)
    return rgb_to_hex([f[i] * fg_alpha + b[i] * (1 - fg_alpha) for i in range(3)])


def rel_luminance(rgb):
    def ch(c):
        c = c / 255.0
        return c / 12.92 if c <= 0.03928 else ((c + 0.055) / 1.055) ** 2.4
    r, g, b = [ch(v) for v in rgb]
    return 0.2126 * r + 0.7152 * g + 0.0722 * b


def contrast(fg_hex, bg_hex):
    l1 = rel_luminance(hex_to_rgb(fg_hex))
    l2 = rel_luminance(hex_to_rgb(bg_hex))
    hi, lo = max(l1, l2), min(l1, l2)
    return (hi + 0.05) / (lo + 0.05)


def main_color(png_path):
    """PNG 中 alpha>200 像素的主色"""
    im = Image.open(png_path).convert('RGBA')
    px = im.load()
    c = Counter()
    for y in range(im.height):
        for x in range(im.width):
            r, g, b, a = px[x, y]
            if a > 200:
                c[(r, g, b)] += 1
    if not c:
        return None
    return '#%02X%02X%02X' % c.most_common(1)[0][0]


# ------------------------------------------------------------------ 合成底色
PAGE_BG = '#FAF7F2'        # --c-cream
CARD_BG = '#FFFFFF'        # --c-card
C_BLUE = '#17396B'         # --c-blue

# tabBar：胶囊 rgba(255,255,255,.94) 叠在页面米色上
TAB_CAPSULE = blend('#FFFFFF', 0.94, PAGE_BG)
# 选中项底块 rgba(23,57,107,.07) 叠在胶囊上
TAB_ITEM_ON = blend(C_BLUE, 0.07, TAB_CAPSULE)
# 升级条图标格 rgba(255,255,255,.18) 叠在深蓝条上
LVTEST_ICON_BG = blend('#FFFFFF', 0.18, C_BLUE)
# 升级条(已达顶) 底条 rgba(23,57,107,.06) 叠在页面上，其图标格再叠 rgba(23,57,107,.1)
LVTEST_MAX_BAR = blend(C_BLUE, 0.06, PAGE_BG)
LVTEST_MAX_ICON_BG = blend(C_BLUE, 0.10, LVTEST_MAX_BAR)


# ------------------------------------------- 落位点表：图标 -> [(落位点, 底色)]
USAGE = {
    # ── tabBar（custom-tab-bar） ──────────────────────────────────
    'tab/icon-tab-home':      [('tabBar 未选中', TAB_CAPSULE)],
    'tab/icon-tab-study':     [('tabBar 未选中', TAB_CAPSULE)],
    'tab/icon-tab-corpus':    [('tabBar 未选中', TAB_CAPSULE)],
    'tab/icon-tab-profile':   [('tabBar 未选中', TAB_CAPSULE)],
    'tab/icon-tab-home-on':   [('tabBar 选中', TAB_ITEM_ON)],
    'tab/icon-tab-study-on':  [('tabBar 选中', TAB_ITEM_ON)],
    'tab/icon-tab-corpus-on': [('tabBar 选中', TAB_ITEM_ON)],
    'tab/icon-tab-profile-on':[('tabBar 选中', TAB_ITEM_ON)],

    # ── 学习模块（level-content） ────────────────────────────────
    'module/icon-module-pronunciation-on': [('模块卡·发音 深蓝底', '#17396B')],
    'module/icon-module-words-on':         [('模块卡·词汇 深蓝底', '#17396B')],
    'module/icon-module-phrases-on':       [('模块卡·短语 深蓝底', '#2A5AA0')],
    'module/icon-module-grammar-on':       [('模块卡·语法 深蓝底', '#55708F')],
    'module/icon-module-pronunciation':    [('模块卡·发音（浅底备用）', CARD_BG)],
    'module/icon-module-words':            [('模块卡·词汇（浅底备用）', CARD_BG)],
    'module/icon-module-phrases':          [('模块卡·短语（浅底备用）', CARD_BG)],
    'module/icon-module-grammar':          [('模块卡·语法（浅底备用）', CARD_BG),
                                            ('后台快捷入口·语法 白卡片', CARD_BG)],

    # ── 学习页升级条（study） ─────────────────────────────────────
    'func/icon-func-level-up-on': [('升级条·未达顶 深蓝底', LVTEST_ICON_BG)],
    'func/icon-func-level-up':    [('升级条·已达顶 浅底', LVTEST_MAX_ICON_BG)],

    # ── 个人页（profile） ─────────────────────────────────────────
    'func/icon-func-avatar-on': [('头像·无微信头像 深蓝渐变', '#21477F'),
                                 ('授权引导图 深蓝渐变', '#4A7BB7')],
    'func/icon-func-avatar':    [('头像·深色备用', CARD_BG)],

    # ── 等级徽章（level-icon.js → .lvcode--X） ────────────────────
    'level/icon-level-a1': [('等级徽章 A1', '#EAF0F7')],
    'level/icon-level-a2': [('等级徽章 A2', '#DAE4F0')],
    'level/icon-level-b1': [('等级徽章 B1', '#C3D3E6')],
    'level/icon-level-b2': [('等级徽章 B2', '#A7BDD6')],
    'level/icon-level-a1-on': [('等级徽章 A1 反白版', '#17396B')],
    'level/icon-level-a2-on': [('等级徽章 A2 反白版', '#2A5AA0')],
    'level/icon-level-b1-on': [('等级徽章 B1 反白版', '#3E5C7E')],
    'level/icon-level-b2-on': [('等级徽章 B2 反白版', '#27456B')],

    # ── 语料页筛选 chip ───────────────────────────────────────────
    'func/icon-func-all':    [('筛选 chip·未选中', CARD_BG)],
    'func/icon-func-all-on': [('筛选 chip·选中 深蓝底', C_BLUE)],

    # ── 空态 ─────────────────────────────────────────────────────
    'func/icon-func-empty':  [('闪卡空态', PAGE_BG), ('后台语料空态', CARD_BG)],
    'func/icon-func-search': [('语料搜索空态', PAGE_BG), ('后台搜索框', CARD_BG)],

    # ── 语料详情工具条 ───────────────────────────────────────────
    # 播放/暂停按钮底色随 playing 状态切换：
    #   playing=false → .tool__icon        底 #E7EFF9（浅蓝）→ play 必须是深蓝
    #   playing=true  → .tool__icon--on    底 #17396B（深蓝）→ pause 必须是白版
    'func/icon-func-play':      [('语料详情·播放按钮 浅蓝底', '#E7EFF9')],
    'func/icon-func-pause':     [('语料详情·暂停按钮 深蓝底', C_BLUE)],
    'func/icon-func-copy':      [('语料详情·复制按钮', '#E7EFF9')],
    'func/icon-func-translate': [('语料详情·译文按钮', '#E7EFF9')],
    'func/icon-func-cards':     [('首页功能卡·卡片', CARD_BG), ('后台快捷入口·卡片', CARD_BG)],
    'func/icon-func-list':      [('后台快捷入口·列表', CARD_BG)],

    # ── 后台快捷入口 ─────────────────────────────────────────────
    'func/icon-func-plus-on': [('后台快捷入口·新增（主按钮）', C_BLUE),
                               ('闪卡列表·新建悬浮按钮 深蓝底', C_BLUE)],
    'func/icon-func-plus':    [('后台语料列表·新建卡片', '#F2F4F7'),
                               ('后台语料编辑·添加媒体', CARD_BG)],
    'admin/icon-admin-mic':   [('后台快捷入口·录音', CARD_BG)],
    # 备用 4 枚（Icon Set v1.2 §1.2）：当前无落位点，按标准落位预估对比度
    'func/icon-func-cards-on':[('备用·卡片选中态 深蓝底', C_BLUE)],
    'func/icon-func-list-on': [('备用·列表选中态 深蓝底', C_BLUE)],
    'func/icon-func-mic':     [('备用·前台录音', CARD_BG)],
    'func/icon-func-trophy':  [('备用·奖杯', CARD_BG)],
}

# 阈值：图标非文字，3.0 为可辨下限；4.5 为文字级
THRESHOLD = 3.0


def main():
    print(f'{"图标":<42}{"落位点":<30}{"图标色":<10}{"底色":<10}{"对比度":<9}判定')
    print('-' * 116)
    fails, warns, oks = [], [], 0
    missing = []

    for key in sorted(USAGE):
        png = os.path.join(PNG_DIR, key + '@3x.png')
        if not os.path.exists(png):
            missing.append(key)
            print(f'  ✗ {key:<40} 文件缺失')
            continue
        fg = main_color(png)
        for place, bg in USAGE[key]:
            cr = contrast(fg, bg)
            if cr < 1.6:
                status = '❌ 隐形'
                fails.append((key, place, fg, bg, cr))
            elif cr < THRESHOLD:
                status = '⚠ 偏弱'
                warns.append((key, place, fg, bg, cr))
            else:
                status = '✅'
                oks += 1
            print(f'  {key:<40}{place:<28}{fg:<10}{bg:<10}{cr:<9.2f}{status}')

    print('-' * 116)
    print(f'通过 {oks}　偏弱 {len(warns)}　隐形 {len(fails)}　文件缺失 {len(missing)}')

    if fails:
        print('\n【隐形 —— 必须修】')
        for k, p, fg, bg, cr in fails:
            print(f'  ✗ {k} @ {p}: {fg} on {bg} = {cr:.2f}')
    if warns:
        print('\n【偏弱 —— 需人工确认设计意图】')
        for k, p, fg, bg, cr in warns:
            print(f'  ⚠ {k} @ {p}: {fg} on {bg} = {cr:.2f}')
    if missing:
        print('\n【文件缺失】')
        for k in missing:
            print(f'  ✗ {k}')

    return 1 if (fails or missing) else 0


if __name__ == '__main__':
    sys.exit(main())
