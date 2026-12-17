# -*- coding: utf-8 -*-
"""tabBar 尺寸微调：加图标后重排高度，保证 88rpx→96rpx 仍放得下。"""
import io, os, sys
p = '/workspace/french-miniprogram/miniprogram/custom-tab-bar/index.wxss'
s = io.open(p, encoding='utf-8').read()
pairs = [
# 胶囊整体加高 8rpx，容纳图标
("""  display: flex;
  align-items: center;
  height: 112rpx;
  background: rgba(255, 255, 255, 0.94);""",
"""  display: flex;
  align-items: center;
  height: 120rpx;
  background: rgba(255, 255, 255, 0.94);""",
'胶囊高度 112→120rpx'),
# tab 内层加高
("""  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 88rpx;
  border-radius: 999rpx;
}""",
"""  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 96rpx;
  border-radius: 999rpx;
}""",
'tab 高度 88→96rpx'),
# 图标块与文字间距收紧
("""  margin-bottom: 4rpx;
  transition: background 0.22s ease;
}""",
"""  margin-bottom: 2rpx;
  transition: background 0.22s ease;
}""",
'图标块下间距'),
# 文字行高收紧，给指示条留位置
("""  font-size: 26rpx;
  color: #9AA0AB;
  letter-spacing: 1rpx;
  transition: all 0.22s ease;
}""",
"""  font-size: 26rpx;
  line-height: 1.15;
  color: #9AA0AB;
  letter-spacing: 1rpx;
  transition: all 0.22s ease;
}""",
'文字行高'),
# 指示条上间距收紧
("""  margin-top: 8rpx;
  transition: width 0.26s cubic-bezier(0.22, 1, 0.36, 1);
}""",
"""  margin-top: 6rpx;
  transition: width 0.26s cubic-bezier(0.22, 1, 0.36, 1);
}""",
'指示条间距'),
]
for old, new, label in pairs:
    n = s.count(old)
    if n != 1:
        print(f'  ✗ {label}: 命中 {n} 次'); sys.exit(1)
    s = s.replace(old, new)
    print(f'  ✓ {label}')
io.open(p, 'w', encoding='utf-8').write(s)

# 后台空态图标尺寸
p2 = '/workspace/french-miniprogram/miniprogram/pages/admin/corpus-list/corpus-list.wxss'
s2 = io.open(p2, encoding='utf-8').read()
old = """  color: var(--c-ink-3);
  font-size: 46rpx;
  line-height: 108rpx;
}"""
new = """  color: var(--c-ink-3);
  font-size: 46rpx;
  line-height: 108rpx;
}
/* 空态图标：敞口收纳盒（灰描边） */
.nores__ico { width: 48rpx; height: 48rpx; }"""
assert s2.count(old) == 1, 'nores__ring 命中异常'
s2 = s2.replace(old, new)
io.open(p2, 'w', encoding='utf-8').write(s2)
print('  ✓ nores__ico')
print('\n尺寸微调完成。')
