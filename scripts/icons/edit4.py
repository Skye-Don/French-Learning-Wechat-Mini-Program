# -*- coding: utf-8 -*-
"""empty-state 组件支持 PNG 图标 + 剩余字符图标替换。"""
import io, os, sys
ROOT = '/workspace/french-miniprogram/miniprogram'

def edit(relpath, pairs):
    p = os.path.join(ROOT, relpath)
    s = io.open(p, encoding='utf-8').read()
    for old, new, label in pairs:
        n = s.count(old)
        if n != 1:
            print(f'  ✗ [{relpath}] {label}: 命中 {n} 次'); sys.exit(1)
        s = s.replace(old, new); print(f'  ✓ [{relpath}] {label}')
    io.open(p, 'w', encoding='utf-8').write(s)

print('== empty-state 组件：加 iconSrc 属性 ==')
edit('components/empty-state/empty-state.js', [
("""  properties: {
    icon: { type: String, value: '✦' },""",
"""  properties: {
    icon: { type: String, value: '✦' },
    /* 图标图片路径（优先于 icon 文字）。
       传了 iconSrc 就渲染 <image>，没传才回落到 icon 文字，
       这样老调用方不用改，新页面可以直接用线性描边 PNG 图标。 */
    iconSrc: { type: String, value: '' },""",
'iconSrc 属性'),
])

edit('components/empty-state/empty-state.wxml', [
("""  <view class="empty__icon">{{icon}}</view>""",
"""  <image wx:if="{{iconSrc}}" class="empty__ico" src="{{iconSrc}}" mode="aspectFit" />
  <view wx:else class="empty__icon">{{icon}}</view>""",
'wxml 分支'),
])

edit('components/empty-state/empty-state.wxss', [
(""".empty__hint {""",
"""/* 图片版空态图标：64rpx 见方。
   不套 .empty__icon 的 opacity .35 —— PNG 本身已是低饱和描边色，
   再压 35% 会淡到看不见。 */
.empty__ico {
  width: 68rpx;
  height: 68rpx;
  margin-bottom: var(--sp-3);
  opacity: 0.85;
}

.empty__hint {""",
'empty__ico 样式'),
])

print('== 各页 empty-state 传 iconSrc ==')
edit('pages/corpus/corpus.wxml', [
("""    <empty-state
      wx:else
      icon="⌕"
      text="没有符合条件的语料\"""",
"""    <empty-state
      wx:else
      iconSrc="/assets/icons/func/icon-func-search@3x.png"
      text="没有符合条件的语料\"""",
'corpus 空态'),
])

edit('pages/flashcard/flashcard.wxml', [
("""    icon="◻"
    text="这一课还没有卡片\"""",
"""    iconSrc="/assets/icons/func/icon-func-empty@3x.png"
    text="这一课还没有卡片\"""",
'flashcard 空态'),
])

edit('pages/corpus-detail/corpus-detail.wxml', [
("""<empty-state wx:elif="{{!corpus}}" icon="⌕" text="这条语料不存在或已下架" hint="可能被归档了，去列表看看别的" />""",
"""<empty-state wx:elif="{{!corpus}}" iconSrc="/assets/icons/func/icon-func-search@3x.png" text="这条语料不存在或已下架" hint="可能被归档了，去列表看看别的" />""",
'corpus-detail 空态'),
])

edit('pages/index/index.wxml', [
("""      icon="✎"
      text="今天还没有推荐语料\"""",
"""      iconSrc="/assets/icons/func/icon-func-cards@3x.png"
      text="今天还没有推荐语料\"""",
'首页空态'),
])

print('== 语料页「Tous」chip 图标 ==')
edit('pages/corpus/corpus.wxml', [
("""    ><text wx:if="{{item.icon}}" class="chip__ico">◉</text>{{item.label}}</view>""",
"""    ><image wx:if="{{item.icon && level !== item.code}}" class="chip__ico-img" src="/assets/icons/func/icon-func-all@3x.png" mode="aspectFit" /><image wx:elif="{{item.icon}}" class="chip__ico-img chip__ico-img--on" src="/assets/icons/func/icon-func-all-on@3x.png" mode="aspectFit" />{{item.label}}</view>""",
'Tous chip'),
])

edit('app.wxss', [
(""".chip__ico {
  font-size: 22rpx;
  margin-right: 8rpx;
  color: var(--c-blue-mid);
}""",
""".chip__ico {
  font-size: 22rpx;
  margin-right: 8rpx;
  color: var(--c-blue-mid);
}
/* chip 上的图片图标（未选中深蓝版 / 选中白版） */
.chip__ico-img {
  width: 22rpx;
  height: 22rpx;
  margin-right: 8rpx;
  vertical-align: -3rpx;
}""",
'chip__ico-img'),
])

print('== 后台语料列表「搜索无结果」环 ==')
edit('pages/admin/corpus-list/corpus-list.wxml', [
("""      <view class="nores__ring">⌕</view>""",
"""      <view class="nores__ring"><image class="nores__ico" src="/assets/icons/func/icon-func-search@3x.png" mode="aspectFit" /></view>""",
'搜索无结果'),
])

print('\n完成。')
