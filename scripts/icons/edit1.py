# -*- coding: utf-8 -*-
"""批量接入图标：等级徽章 / 学习页 / 练习页 / 我的页 / tabBar / 语料详情 / 后台。
   每个替换都带唯一性断言：命中 0 次或 >1 次立即报错，避免误改。"""
import io, os, sys

ROOT = '/workspace/french-miniprogram/miniprogram'

def edit(relpath, pairs):
    p = os.path.join(ROOT, relpath)
    with io.open(p, encoding='utf-8') as f:
        s = f.read()
    for old, new, label in pairs:
        n = s.count(old)
        if n != 1:
            print(f'  ✗ [{relpath}] {label}: 命中 {n} 次（期望 1）')
            sys.exit(1)
        s = s.replace(old, new)
        print(f'  ✓ [{relpath}] {label}')
    with io.open(p, 'w', encoding='utf-8') as f:
        f.write(s)

print('== app.wxss：等级徽章改胶囊 ==')
edit('app.wxss', [(
"""/* 等级方形徽标：浅底 + 同色系深字，四级逐级加深 */
.lvcode {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 96rpx;
  height: 96rpx;
  border-radius: 24rpx;
  border: 1rpx solid;
  font-family: "Songti SC", "Times New Roman", Georgia, serif;
  font-size: 38rpx;
  font-weight: 600;
  letter-spacing: 1rpx;
}""",
"""/* ---------- 等级徽章（V1.1.5）----------
   由「纯字母方块」改为「等级图标 + 字母」胶囊。
   图标是 4 根递进刻度柱（实心柱数 = 等级序号，A1 一根 → B2 四根），
   字母保留为语义标签 —— 纯图标认不出是哪个等级，纯字母又回到纯文字。
   容器从 96rpx 方块换成胶囊后宽度随文字自适应，
   学习页 / 练习页 / 我的页三处共用同一套样式。 */
.lvcode {
  display: inline-flex;
  align-items: center;
  gap: 8rpx;
  padding: 6rpx 18rpx 6rpx 8rpx;
  border-radius: var(--r-pill);
  border: 1rpx solid;
  font-family: "Songti SC", "Times New Roman", Georgia, serif;
  font-size: 30rpx;
  font-weight: 600;
  letter-spacing: 1rpx;
  line-height: 1;
}
.lvcode__ico {
  flex: 0 0 42rpx;
  width: 42rpx;
  height: 42rpx;
}
.lvcode__t { line-height: 1; }""",
'lvcode 胶囊')])

print('== profile.wxss：小号徽章 + 头像引导图标 ==')
edit('pages/profile/profile.wxss', [
('.lvcode--sm { width: 60rpx; height: 60rpx; font-size: 24rpx; border-radius: 14rpx; }',
"""/* 小号徽章：我的页头部，紧凑胶囊 */
.lvcode--sm { gap: 6rpx; padding: 4rpx 14rpx 4rpx 6rpx; font-size: 24rpx; }
.lvcode--sm .lvcode__ico { flex: 0 0 32rpx; width: 32rpx; height: 32rpx; }""",
'lvcode--sm'),
("""  letter-spacing: -2rpx;
}
.ag-title {""",
"""  letter-spacing: -2rpx;
}
/* 头像引导里的吉祥物剪影（米色，压在深蓝渐变圆上） */
.ag-emoji__ico { width: 58rpx; height: 58rpx; }
.ag-title {""",
'ag-emoji 图标'),
])

print('== study.wxml：等级徽章 + 升级入口 ==')
edit('pages/study/study.wxml', [
('<text class="lvcode lvcode--{{item.code}}">{{item.code}}</text>',
"""<view class="lvcode lvcode--{{item.code}}">
            <image class="lvcode__ico" src="{{item.icon}}" mode="aspectFit" />
            <text class="lvcode__t">{{item.code}}</text>
          </view>""",
'lvcode'),
('<view class="lvtest__i">§</view>',
'<view class="lvtest__i"><image class="lvtest__ico" src="/assets/icons/func/icon-func-level-up@3x.png" mode="aspectFit" /></view>',
'lvtest 升级旗'),
('<view class="lvtest__i">★</view>',
'<view class="lvtest__i"><image class="lvtest__ico" src="/assets/icons/func/icon-func-trophy@3x.png" mode="aspectFit" /></view>',
'lvtest 奖杯'),
])

print('== study.wxss：升级入口图标尺寸 ==')
edit('pages/study/study.wxss', [(
"""  justify-content: center;
  font-family: 'Playfair Display', Georgia, serif;
  font-size: 30rpx;
}
.lvtest--max .lvtest__i {""",
"""  justify-content: center;
}
/* 升级入口图标：旗杆+三角旗（深蓝卡用白版）/ 奖杯（已达顶用深蓝版） */
.lvtest__ico { width: 34rpx; height: 34rpx; }
.lvtest--max .lvtest__i {""",
'lvtest__ico')])

print('== v1.wxml：等级徽章 ==')
edit('pages/v1/v1.wxml', [
('<text class="lvcode lvcode--{{item.code}}">{{item.code}}</text>',
"""<view class="lvcode lvcode--{{item.code}}">
              <image class="lvcode__ico" src="{{item.icon}}" mode="aspectFit" />
              <text class="lvcode__t">{{item.code}}</text>
            </view>""",
'lvcode'),
])

print('== profile.wxml：等级徽章 + 头像引导 + 页脚统一 ==')
edit('pages/profile/profile.wxml', [
('<text class="lvcode lvcode--{{user.level}} lvcode--sm">{{user.level}}</text>',
"""<view class="lvcode lvcode--{{user.level}} lvcode--sm">
        <image class="lvcode__ico" src="{{user.levelIcon}}" mode="aspectFit" />
        <text class="lvcode__t">{{user.level}}</text>
      </view>""",
'lvcode'),
('<view class="ag-emoji serif">Aa</view>',
'<view class="ag-emoji"><image class="ag-emoji__ico" src="/assets/icons/func/icon-func-avatar@3x.png" mode="aspectFit" /></view>',
'ag-emoji'),
('<view class="foot">FrancEtude · le français vrai</view>',
'<view class="foot">FrancEtude 法语小站 · V1.1.5</view>',
'页脚统一'),
])

print('== corpus-detail.wxml：播放/复制/译文工具图标 ==')
edit('pages/corpus-detail/corpus-detail.wxml', [
("""<view class="tool__icon {{playing ? 'tool__icon--on' : ''}}">{{playing ? '❚❚' : '▶'}}</view>""",
"""<view class="tool__icon {{playing ? 'tool__icon--on' : ''}}">
              <image class="tool__img" src="{{playing ? '/assets/icons/func/icon-func-pause@3x.png' : '/assets/icons/func/icon-func-play@3x.png'}}" mode="aspectFit" />
            </view>""",
'播放/暂停'),
('<view class="tool__icon">⎘</view>',
'<view class="tool__icon"><image class="tool__img" src="/assets/icons/func/icon-func-copy@3x.png" mode="aspectFit" /></view>',
'复制'),
("""<view class="tool__icon">{{showTranslation ? '◉' : '◎'}}</view>""",
"""<view class="tool__icon"><image class="tool__img" src="/assets/icons/func/icon-func-translate@3x.png" mode="aspectFit" /></view>""",
'译文'),
])

print('== corpus-detail.wxss：工具图标尺寸 ==')
edit('pages/corpus-detail/corpus-detail.wxss', [(
""".tool__icon--on { background: var(--c-blue); color: #fff; }""",
""".tool__icon--on { background: var(--c-blue); color: #fff; }
/* 工具图标：播放/暂停/复制/译文，图标自带颜色（深蓝版 / 白版） */
.tool__img { width: 28rpx; height: 28rpx; }""",
'tool__img')])

print('== admin/dashboard.wxml：快捷入口图标 ==')
edit('pages/admin/dashboard/dashboard.wxml', [
('<view class="quick__plus">＋</view>',
'<view class="quick__plus"><image class="quick__ico" src="/assets/icons/func/icon-func-plus-on@3x.png" mode="aspectFit" /></view>',
'新建 corpus'),
('<view class="quick__plus">☰</view>',
'<view class="quick__plus"><image class="quick__ico" src="/assets/icons/func/icon-func-list@3x.png" mode="aspectFit" /></view>',
'Corpus 列表'),
('<view class="quick__plus">§</view>',
'<view class="quick__plus"><image class="quick__ico" src="/assets/icons/module/icon-module-grammar@3x.png" mode="aspectFit" /></view>',
'Grammaire'),
('<view class="quick__plus">🎙</view>',
'<view class="quick__plus"><image class="quick__ico" src="/assets/icons/admin/icon-admin-mic@3x.png" mode="aspectFit" /></view>',
'Audio 录音'),
('<view class="quick__plus">▤</view>',
'<view class="quick__plus"><image class="quick__ico" src="/assets/icons/func/icon-func-cards@3x.png" mode="aspectFit" /></view>',
'Cartes 卡片'),
])

print('== admin/dashboard.wxss：快捷入口图标尺寸 ==')
edit('pages/admin/dashboard/dashboard.wxss', [(
""".quick__plus { font-size: 34rpx; color: var(--c-blue); line-height: 1; }""",
""".quick__plus { font-size: 34rpx; color: var(--c-blue); line-height: 1; }
/* 快捷入口图标（primary 卡用白版 +on，其余用深蓝版） */
.quick__ico { width: 38rpx; height: 38rpx; }""",
'quick__ico')])

print('== admin/corpus-list.wxml：搜索框图标 ==')
edit('pages/admin/corpus-list/corpus-list.wxml', [
('<text class="search__icon">⌕</text>',
'<image class="search__icon" src="/assets/icons/func/icon-func-search@3x.png" mode="aspectFit" />',
'搜索'),
('<view class="nores__ring">◻</view>',
'<view class="nores__ring"><image class="nores__ico" src="/assets/icons/func/icon-func-empty@3x.png" mode="aspectFit" /></view>',
'空态'),
])

print('== admin/corpus-list.wxss：搜索/空态图标尺寸 ==')
edit('pages/admin/corpus-list/corpus-list.wxss', [
('.search__icon { font-size: 30rpx; color: var(--c-ink-3); margin-right: 12rpx; line-height: 1; }',
""".search__icon { width: 30rpx; height: 30rpx; margin-right: 12rpx; flex: 0 0 30rpx; }""",
'search__icon'),
])

print('\n全部替换完成。')
