# -*- coding: utf-8 -*-
"""JS 侧：给等级数据挂图标路径；custom-tab-bar 接入 tab 图标。"""
import io, os, sys
ROOT = '/workspace/french-miniprogram/miniprogram'

def edit(relpath, pairs):
    p = os.path.join(ROOT, relpath)
    with io.open(p, encoding='utf-8') as f:
        s = f.read()
    for old, new, label in pairs:
        n = s.count(old)
        if n != 1:
            print(f'  ✗ [{relpath}] {label}: 命中 {n} 次（期望 1）'); sys.exit(1)
        s = s.replace(old, new)
        print(f'  ✓ [{relpath}] {label}')
    with io.open(p, 'w', encoding='utf-8') as f:
        f.write(s)

print('== study.js ==')
edit('pages/study/study.js', [
("const api = require('../../services/api')",
"""const api = require('../../services/api')
const { levelIcon } = require('../../utils/level-icon')""",
'require'),
("""      levelCards: LEVELS.map((code, i) => ({
        code,
        ...(LEVEL_META[code] || {}),""",
"""      levelCards: LEVELS.map((code, i) => ({
        code,
        icon: levelIcon(code),          // 等级图标（4 刻度柱），徽章里与字母并排
        ...(LEVEL_META[code] || {}),""",
'levelCards.icon'),
])

print('== v1.js ==')
edit('pages/v1/v1.js', [
("const { normalize, same } = require('../../utils/normalize')",
"""const { normalize, same } = require('../../utils/normalize')
const { levelIcon } = require('../../utils/level-icon')""",
'require'),
("""      return {
        code,
        ...LV_META[code],
        unlocked,""",
"""      return {
        code,
        icon: levelIcon(code),          // 等级图标（4 刻度柱），徽章里与字母并排
        ...LV_META[code],
        unlocked,""",
'levelCards.icon'),
])

print('== profile.js ==')
edit('pages/profile/profile.js', [
("const { resolveAvatarUrl, uploadAvatar } = require('../../utils/avatar')",
"""const { resolveAvatarUrl, uploadAvatar } = require('../../utils/avatar')
const { levelIcon } = require('../../utils/level-icon')""",
'require'),
("""    user: { nickName: 'Étudiant', level: 'A1' },""",
"""    user: { nickName: 'Étudiant', level: 'A1', levelIcon: levelIcon('A1') },""",
'默认 user'),
("""      user: { ...user, avatarUrl },""",
"""      user: { ...user, avatarUrl, levelIcon: levelIcon(user.level) },""",
'user.levelIcon'),
])

print('== custom-tab-bar/index.js ==')
edit('custom-tab-bar/index.js', [
("""    list: [
      { pagePath: '/pages/index/index', text: '首页', sub: 'Accueil' },
      { pagePath: '/pages/study/study', text: '学习', sub: 'Étude' },
      { pagePath: '/pages/corpus/corpus', text: '语料', sub: 'Corpus' },
      { pagePath: '/pages/profile/profile', text: '我的', sub: 'Moi' },
    ],""",
"""    /* 每个 tab 两枚图标：icon（灰，未选中）/ iconOn（深蓝，选中）。
       微信小程序 <image> 不做 @2x/@3x 自动解析，统一引用 @3x 物理文件，
       显示尺寸由 custom-tab-bar/index.wxss 的 .tab__ico 控制。 */
    list: [
      { pagePath: '/pages/index/index', text: '首页', sub: 'Accueil', icon: '/assets/icons/tab/icon-tab-home@3x.png', iconOn: '/assets/icons/tab/icon-tab-home-on@3x.png' },
      { pagePath: '/pages/study/study', text: '学习', sub: 'Étude', icon: '/assets/icons/tab/icon-tab-study@3x.png', iconOn: '/assets/icons/tab/icon-tab-study-on@3x.png' },
      { pagePath: '/pages/corpus/corpus', text: '语料', sub: 'Corpus', icon: '/assets/icons/tab/icon-tab-corpus@3x.png', iconOn: '/assets/icons/tab/icon-tab-corpus-on@3x.png' },
      { pagePath: '/pages/profile/profile', text: '我的', sub: 'Moi', icon: '/assets/icons/tab/icon-tab-profile@3x.png', iconOn: '/assets/icons/tab/icon-tab-profile-on@3x.png' },
    ],""",
'tab 图标'),
])

print('== custom-tab-bar/index.wxml ==')
edit('custom-tab-bar/index.wxml', [
("""      <view class="tab__text">{{item.text}}</view>
      <view class="tab__bar"></view>""",
"""      <view class="tab__icoWrap">
        <image class="tab__ico" src="{{selected === index ? item.iconOn : item.icon}}" mode="aspectFit" />
      </view>
      <view class="tab__text">{{item.text}}</view>
      <view class="tab__bar"></view>""",
'tab 图标节点'),
])

print('== custom-tab-bar/index.wxss ==')
edit('custom-tab-bar/index.wxss', [
(""".tab__text {
  font-size: 26rpx;""",
"""/* 图标：40rpx 见方，选中态换成深蓝版 PNG（不做 CSS 滤镜，避免渲染差异） */
.tab__icoWrap {
  width: 44rpx;
  height: 44rpx;
  border-radius: 14rpx;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 4rpx;
  transition: background 0.22s ease;
}
.tab__ico {
  width: 40rpx;
  height: 40rpx;
}
/* 选中态：浅蓝底块托住图标，比纯色图标更有"被按下"的存在感 */
.tab--on .tab__icoWrap {
  background: rgba(23, 57, 107, 0.07);
}

.tab__text {
  font-size: 26rpx;""",
'tab 图标样式'),
])

print('\nJS 侧接入完成。')
