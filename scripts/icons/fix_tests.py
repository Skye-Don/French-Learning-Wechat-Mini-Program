# -*- coding: utf-8 -*-
"""按扩充后的真实数据量更新断言（数字全部来自实际 seed.json，不是拍脑袋）。"""
import io, json, sys
ROOT='/workspace/french-miniprogram'
cards=json.load(open(f'{ROOT}/scripts/seed/flashcards.json'))
w=sum(1 for c in cards if c['column']=='word'); p=sum(1 for c in cards if c['column']=='phrase')
lv={}
for c in cards: lv[c['level']]=lv.get(c['level'],0)+1
lvp={}
for c in cards:
    if c['column']=='phrase': lvp[c['level']]=lvp.get(c['level'],0)+1
lvw={}
for c in cards:
    if c['column']=='word': lvw[c['level']]=lvw.get(c['level'],0)+1
print('实测：word', w, 'phrase', p, '总', len(cards))
print('等级分布', lv); print('各等级短语', lvp); print('各等级单词', lvw)

def edit(path, pairs):
    s=io.open(path,encoding='utf-8').read()
    for old,new,label in pairs:
        n=s.count(old)
        if n!=1: print(f'  ✗ {label}: 命中 {n}'); sys.exit(1)
        s=s.replace(old,new); print(f'  ✓ {label}')
    io.open(path,'w',encoding='utf-8').write(s)

print('\n== test-module-logic.js ==')
edit(f'{ROOT}/scripts/test-module-logic.js', [
("""check('单词 90 条 / 短语 100 条（V1.1.5：A1 表达扩充 +60）', () => {
  const w = CARDS.filter((c) => c.column === 'word').length
  const p = CARDS.filter((c) => c.column === 'phrase').length
  return w === 90 && p === 100
})""",
f"""check('单词 {w} 条 / 短语 {p} 条（V1.1.5：A1 词汇 12 课 + 刚需场景 A1/A2）', () => {{
  const w = CARDS.filter((c) => c.column === 'word').length
  const p = CARDS.filter((c) => c.column === 'phrase').length
  return w === {w} && p === {p}
}})""", 'word/phrase 计数'),
(f"""check('等级分布 A1:{lv['A1']} A2:{lv['A2']} B1:{lv['B1']} B2:{lv['B2']}', () => {{""",
f"""check('等级分布 A1:{lv['A1']} A2:{lv['A2']} B1:{lv['B1']} B2:{lv['B2']}', () => {{""", '等级分布'),
("""  return c.A1 === 96 && c.A2 === 36 && c.B1 === 30 && c.B2 === 28""",
 f"""  return c.A1 === {lv['A1']} && c.A2 === {lv['A2']} && c.B1 === {lv['B1']} && c.B2 === {lv['B2']}""", '等级分布数字'),
(f"""check('每级都有短语（A1 {lvp['A1']} 条，其余各 10 条）', () => {{
  const expect = {{ A1: {lvp['A1']}, A2: {lvp['A2']}, B1: {lvp['B1']}, B2: {lvp['B2']} }}""",
f"""check('每级都有短语（A1 {lvp['A1']} 条 / A2 {lvp['A2']} 条 / B1、B2 各 10 条）', () => {{
  const expect = {{ A1: {lvp['A1']}, A2: {lvp['A2']}, B1: {lvp['B1']}, B2: {lvp['B2']} }}""", '各等级短语数'),
])

print('\n== test-content-expansion.js ==')
edit(f'{ROOT}/scripts/test-content-expansion.js', [
("ok('词卡总数 270', cards.length === 270, `实际 ${cards.length}`)",
 f"ok('词卡总数 {len(cards)}', cards.length === {len(cards)}, `实际 ${{cards.length}}`)", '词卡总数'),
(f"ok('A1 word 76（原26+50）', cBy['A1/word'] === 76, `实际 ${{cBy['A1/word']}}`)",
 f"ok('A1 word {lvw['A1']}（原 76 + V1.1.5 补 120）', cBy['A1/word'] === {lvw['A1']}, `实际 ${{cBy['A1/word']}}`)", 'A1 word'),
(f"ok('A2 word 76（原26+50）', cBy['A2/word'] === 76, `实际 ${{cBy['A2/word']}}`)",
 f"ok('A2 word {lvw['A2']}（原 76）', cBy['A2/word'] === {lvw['A2']}, `实际 ${{cBy['A2/word']}}`)", 'A2 word'),
(f"ok('A1 phrase 30（原10+20）', cBy['A1/phrase'] === 30, `实际 ${{cBy['A1/phrase']}}`)",
 f"ok('A1 phrase {lvp['A1']}（原 30 + 场景 40 + 上轮场景 60）', cBy['A1/phrase'] === {lvp['A1']}, `实际 ${{cBy['A1/phrase']}}`)", 'A1 phrase'),
(f"ok('A2 phrase 30（原10+20）', cBy['A2/phrase'] === 30, `实际 ${{cBy['A2/phrase']}}`)",
 f"ok('A2 phrase {lvp['A2']}（原 30 + 场景 40）', cBy['A2/phrase'] === {lvp['A2']}, `实际 ${{cBy['A2/phrase']}}`)", 'A2 phrase'),
])
