#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
从 SVG 源文件重新渲染 PNG（修复交付包的颜色偏差）

背景
----
设计师交付的 SVG 全部使用 `currentColor` 占位，颜色在导出 PNG 时注入。
其导出脚本对「描边线稿」（stroke="currentColor"）注入正确，但对
「实心填充」（fill="currentColor" stroke="none"）解析成了白色，
导致 14 枚图标颜色与设计文档声明不符（如 tab 选中态 = 白色，
压在白色 tabBar 胶囊上完全隐形）。

本脚本以 SVG 为唯一真相源，按设计文档声明的色号重新注入并渲染，
保证颜色 100% 符合声明。

v1.2 更新（2026-12-18）
--------------------
- 色号表扩到 46 枚（Icon Set v1.2 全量交付）。
- func / admin 组线宽由 1.8px 统一提到 2.2px（设计侧 §4 做法 B 约定 + 我方决策），
  已在 SVG 源层统一，渲染层不额外干预。
- 渲染源目录改为 `assets/icons-src/`（v1.2 的 46 个 SVG 已全量归档）。

用法
----
    python3 scripts/icons/render-from-svg.py [--check]

参数
----
--check   只做颜色核查，不写文件

输出尺寸
--------
@3x 像素 = 显示 rpx 数值（level 78 / module 66 / tab 60 / func 48 / brand 144）
"""

import os
import re
import sys
import shutil

import cairosvg
from PIL import Image
from collections import Counter

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SVG_DIR = os.path.join(ROOT, 'miniprogram', 'assets', 'icons-src')
PNG_DIR = os.path.join(ROOT, 'miniprogram', 'assets', 'icons')

# ---------------------------------------------------------------- 色号声明
# 来源：设计师交付文档 francetude-icon-handoff.md §2.3 / francetude-icons-README.md §四
COLOR_SPEC = {
    # tabBar：未选中灰线稿 / 选中品牌蓝实心剪影
    'tab/icon-tab-home':        '#9AA0AB',
    'tab/icon-tab-study':       '#9AA0AB',
    'tab/icon-tab-corpus':      '#9AA0AB',
    'tab/icon-tab-profile':     '#9AA0AB',
    'tab/icon-tab-home-on':     '#17396B',
    'tab/icon-tab-study-on':    '#17396B',
    'tab/icon-tab-corpus-on':   '#17396B',
    'tab/icon-tab-profile-on':  '#17396B',

    # 学习模块：品牌蓝描边 / 深底反白版
    'module/icon-module-pronunciation':    '#17396B',
    'module/icon-module-words':            '#17396B',
    'module/icon-module-phrases':          '#17396B',
    'module/icon-module-grammar':          '#17396B',
    'module/icon-module-pronunciation-on': '#FFFFFF',
    'module/icon-module-words-on':         '#FFFFFF',
    'module/icon-module-phrases-on':       '#FFFFFF',
    'module/icon-module-grammar-on':       '#FFFFFF',

    # 功能图标（v1.2 补漏 15 枚 + v1.1 6 枚）
    'func/icon-func-all':        '#17396B',
    'func/icon-func-all-on':     '#FFFFFF',
    'func/icon-func-empty':      '#17396B',
    'func/icon-func-level-up':   '#17396B',
    'func/icon-func-level-up-on':'#FFFFFF',
    'func/icon-func-avatar':     '#17396B',
    'func/icon-func-avatar-on':  '#FFFFFF',
    # ↓ Icon Set v1.2 新增（§1.1 在用 10 枚 + §1.2 备用 5 枚）
    'func/icon-func-play':       '#17396B',
    'func/icon-func-pause':      '#FFFFFF',
    'func/icon-func-copy':       '#17396B',
    'func/icon-func-translate':  '#17396B',
    'func/icon-func-search':     '#6B7280',
    'func/icon-func-cards':      '#17396B',
    'func/icon-func-cards-on':   '#FFFFFF',
    'func/icon-func-list':       '#17396B',
    'func/icon-func-list-on':    '#FFFFFF',
    'func/icon-func-plus':       '#17396B',
    'func/icon-func-plus-on':    '#FFFFFF',
    'func/icon-func-mic':        '#17396B',
    'func/icon-func-trophy':     '#17396B',

    # 后台功能图标
    'admin/icon-admin-mic':      '#17396B',

    # 等级徽章：四级色阶递进 / 深底反白版
    'level/icon-level-a1':   '#6E85A3',
    'level/icon-level-a2':   '#55708F',
    'level/icon-level-b1':   '#3E5C7E',
    'level/icon-level-b2':   '#27456B',
    'level/icon-level-a1-on':'#FFFFFF',
    'level/icon-level-a2-on':'#FFFFFF',
    'level/icon-level-b1-on':'#FFFFFF',
    'level/icon-level-b2-on':'#FFFFFF',
}

# @3x 目标像素（= 显示 rpx 数值）
SIZE_3X = {
    'level': 78, 'module': 66, 'tab': 60, 'func': 48, 'admin': 48, 'brand': 144,
}

# 本轮不入库项目的图标（登录页品牌 Logo 暂不启用，见 Q4 决策）
SKIP_COMMIT = {'brand'}


def hex_to_rgb(h):
    h = h.lstrip('#')
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))


def main_color(png_path):
    """取 PNG 中 alpha>200 像素的主色（真实描边/填充色）"""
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


def alpha_bbox(im):
    """返回墨迹 bbox（相对画布的比例坐标）"""
    a = im.getchannel('A')
    bbox = a.getbbox()
    if not bbox:
        return None
    w, h = im.size
    return (bbox[0] / w, bbox[1] / h, bbox[2] / w, bbox[3] / h)


def optical_center(im, max_shift=0.06):
    """
    光学居中：把墨迹 bbox 在画布内水平/垂直平移到中心。

    只做平移，不缩放（保持设计稿比例）。
    偏移超过 max_shift 视为设计稿本身问题，不强行移动。
    """
    a = im.getchannel('A')
    bbox = a.getbbox()
    if not bbox:
        return im, (0, 0)
    w, h = im.size
    x0, y0, x1, y1 = bbox
    cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
    dx = int(round(w / 2 - cx))
    dy = int(round(h / 2 - cy))
    # 限幅：位移不超过画布的 max_shift 比例，且不超过墨迹尺寸的一半
    lim_x = min(abs(dx), int(w * max_shift), (x1 - x0) // 2)
    lim_y = min(abs(dy), int(h * max_shift), (y1 - y0) // 2)
    dx = max(-lim_x, min(lim_x, dx))
    dy = max(-lim_y, min(lim_y, dy))
    if dx == 0 and dy == 0:
        return im, (0, 0)
    canvas = Image.new('RGBA', im.size, (0, 0, 0, 0))
    canvas.paste(im, (dx, dy), im)
    return canvas, (dx, dy)


def render(svg_path, out_path, color, size):
    """注入 currentColor 并渲染"""
    svg = open(svg_path, encoding='utf-8').read()
    # 一次性替换所有 currentColor 出现处
    svg = svg.replace('currentColor', color)
    # 保险：某些导出器可能写了 color:currentColor 的 style
    svg = re.sub(r'currentColor', color, svg)
    cairosvg.svg2png(bytestring=svg.encode('utf-8'),
                     write_to=out_path,
                     output_width=size, output_height=size)
    # 光学居中
    im = Image.open(out_path).convert('RGBA')
    im, _ = optical_center(im)
    im.save(out_path, 'PNG', optimize=True)
    return im


def main():
    check_only = '--check' in sys.argv
    if not os.path.isdir(SVG_DIR):
        print(f'✗ SVG 源目录不存在: {SVG_DIR}')
        return 1

    tmp_dir = '/tmp/icon-render-tmp'
    os.makedirs(tmp_dir, exist_ok=True)

    print(f'{"图标":<40}{"声明色":<10}{"渲染后":<10}{"状态"}')
    print('-' * 76)
    bad, rendered = [], 0

    for key, color in sorted(COLOR_SPEC.items()):
        group = key.split('/')[0]
        svg = os.path.join(SVG_DIR, key + '.svg')
        if not os.path.exists(svg):
            print(f'  ✗ {key:<38} SVG 缺失')
            bad.append((key, color, 'SVG缺失'))
            continue

        size = SIZE_3X.get(group, 48)
        tmp_png = os.path.join(tmp_dir, key.replace('/', '_') + '@3x.png')
        im = render(svg, tmp_png, color, size)
        got = main_color(tmp_png)

        if got == color:
            status = '✅'
        else:
            status = '❌ 颜色仍偏差'
            bad.append((key, color, got))

        # 光学居中检查
        bb = alpha_bbox(im)
        cx = (bb[0] + bb[2]) / 2 if bb else 0.5
        cy = (bb[1] + bb[3]) / 2 if bb else 0.5
        off = max(abs(cx - 0.5), abs(cy - 0.5))
        if off > 0.06:
            status += f' ⚠居中偏移{off:.0%}'

        print(f'  {key:<38}{color:<10}{got:<10}{status}')

        # 入库（跳过 brand：登录页 Logo 本轮不启用）
        if not check_only and group not in SKIP_COMMIT:
            dst = os.path.join(PNG_DIR, key + '@3x.png')
            os.makedirs(os.path.dirname(dst), exist_ok=True)
            shutil.copyfile(tmp_png, dst)
            rendered += 1

    print('-' * 76)
    print(f'渲染完成: {rendered} 枚   颜色偏差: {len(bad)} 枚')
    for k, e, a in bad:
        print(f'  ✗ {k}: 声明 {e} / 实际 {a}')
    return 1 if bad else 0


if __name__ == '__main__':
    sys.exit(main())
