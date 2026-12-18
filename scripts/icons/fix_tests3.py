# -*- coding: utf-8 -*-
import io, sys
p='/workspace/french-miniprogram/scripts/test-content-expansion.js'
s=io.open(p,encoding='utf-8').read()
pairs=[
# 新方案卡的 id：fa1-w-001 / fa1-s-001 / fa2-s-001
("const fresh = cards.filter((c) => /^fa[12]-[wp]\\d/.test(c._id))",
 "const fresh = cards.filter((c) => /^fa[12]-[wps](-|\\d)/.test(c._id))", 'fresh 正则'),
("ok('新增 140 条扩充卡', fresh.length === 140, `实际 ${fresh.length}`)",
 "ok('扩充卡 340 条（旧 140 + V1.1.5 新增 200）', fresh.length === 340, `实际 ${fresh.length}`)", '扩充卡计数'),
("  const newcards = (m.cards || []).filter((c) => /^fa[12]-[wp]\\d/.test(c._id))",
 "  const newcards = (m.cards || []).filter((c) => /^fa[12]-[wp]\\d/.test(c._id))  // 仅统计已有 TTS 音频的旧批", 'manifest 正则说明'),
("ok('新增词卡音频 140 条', newcards.length === 140, `实际 ${newcards.length}`)",
 "ok('已有 TTS 音频的扩充卡 140 条', newcards.length === 140, `实际 ${newcards.length}`)", '音频计数标题'),
]
for old,new,label in pairs:
    n=s.count(old)
    if n!=1: print(f'  ✗ {label}: 命中 {n}'); sys.exit(1)
    s=s.replace(old,new); print(f'  ✓ {label}')
io.open(p,'w',encoding='utf-8').write(s)
