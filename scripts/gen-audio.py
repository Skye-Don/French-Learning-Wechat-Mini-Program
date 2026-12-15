#!/usr/bin/env python3
"""
批量生成法语发音音频（Edge TTS，无需 API Key）

用法：
  python3 scripts/gen-audio.py                 # 只生成，不上传
  python3 scripts/gen-audio.py --upload        # 生成后上传云存储并回写数据库
  python3 scripts/gen-audio.py --only rules    # 只生成发音规则
  python3 scripts/gen-audio.py --only cards    # 只生成闪卡
  python3 scripts/gen-audio.py --only grammar  # 只生成 A1/A2 语法例句音频（V1.1.4）
  python3 scripts/gen-audio.py --only newcards # 只生成 V1.1.4 新增的 140 张词卡音频

音色（法语 5 个神经音色）：
  fr-FR-RemyMultilingualNeural      男声，清晰标准
  fr-FR-VivienneMultilingualNeural  女声
  fr-FR-DeniseNeural                女声
  fr-FR-EloiseNeural                女声
  fr-FR-HenriNeural                 男声

商用提示：Edge TTS 是非官方工具，走的是 Edge 浏览器的朗读服务。
个人项目/内测完全没问题；正式商业上线前建议换成 Azure Speech（同音色，
代码改动很小）或改用你自己的真人录音。
"""
import argparse
import asyncio
import json
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
OUT_DIR = os.path.join(ROOT, 'assets', 'audio-temp')

VOICE = 'fr-FR-RemyMultilingualNeural'

# 闪卡按等级分配音色，避免整库听起来一样单调
VOICE_BY_LEVEL = {
    'A1': 'fr-FR-DeniseNeural',
    'A2': 'fr-FR-RemyMultilingualNeural',
    'B1': 'fr-FR-HenriNeural',
    'B2': 'fr-FR-VivienneMultilingualNeural',
}

# 需要读成「法语句子」而不是逐字拼的闪卡（有空格的多词短语）
GROUP_KEYS = {'Voyelles': 'VOWEL', 'Lettres': 'LETTER', 'Lettres C et G': 'CG', 'Lettre E': 'E'}

def load_pron_rules():
    p = os.path.join(ROOT, 'miniprogram', 'services', 'pronunciation-data.js')
    src = open(p, encoding='utf-8').read()
    # 提取分组名与 items 里的 g / ipa / ex / say
    rules = []
    group = None
    counters = {}
    for line in src.split('\n'):
        gm = re.search(r"fr:\s*'([^']+)'", line)
        if gm and gm.group(1) in GROUP_KEYS:
            group = GROUP_KEYS[gm.group(1)]
            counters[group] = 0
            continue
        m = re.search(r"\{\s*g:\s*'([^']*)',\s*ipa:\s*'([^']*)',\s*ex:\s*'([^']*)',\s*say:\s*'([^']*)'", line)
        if m and group:
            counters[group] += 1
            key = f"{group}_{str(counters[group]).zfill(2)}"
            rules.append({
                'key': key, 'group': group,
                'g': m.group(1), 'ipa': m.group(2),
                'ex': m.group(3), 'say': m.group(4),
            })
    return rules


def slug(s, maxlen=40):
    s = re.sub(r'[^\w\-]+', '-', s, flags=re.UNICODE)
    s = s.strip('-')[:maxlen]
    return s or 'x'


async def synth_one(text, out_path, voice):
    import edge_tts
    comm = edge_tts.Communicate(text, voice)
    await comm.save(out_path)
    return os.path.getsize(out_path)


async def gen_rules(voice, overwrite):
    rules = load_pron_rules()
    os.makedirs(OUT_DIR, exist_ok=True)
    out = []
    for i, r in enumerate(rules):
        # 读音用 say（组合音本身），例词作为补充读一遍更有用
        name = f'rule-{slug(r["g"])}.mp3'
        path = os.path.join(OUT_DIR, name)
        if os.path.exists(path) and not overwrite:
            out.append({**r, 'file': name, 'size': os.path.getsize(path), 'cached': True})
            continue
        # 文本 = 组合音 + 逗号 + 第一个例词，读起来更像教学
        text = f"{r['say']}... {r['ex'].split(',')[0].strip()}"
        try:
            size = await synth_one(text, path, voice)
            out.append({**r, 'file': name, 'size': size, 'cached': False})
            print(f"  [{i+1}/{len(rules)}] {r['g']}  {size//1024}KB")
        except Exception as e:
            print(f"  [!] {r['g']} 失败: {e}")
    return out


async def gen_cards(overwrite):
    """从云端 flashcards 集合读取，按 lemma 生成。"""
    import subprocess
    # 复用 node 拿数据（node-sdk 在 node_modules 里）
    dump = subprocess.run(
        ['node', '-e', '''
const { loadCloudKey } = require("./scripts/cloud-key.js");
const tcb = require("./scripts/node_modules/@cloudbase/node-sdk");
const k = loadCloudKey();
const app = tcb.init({ env: k.envId, secretId: k.secretId, secretKey: k.secretKey, region: k.region });
app.database().collection("flashcards").limit(1000).get().then(r => {
  console.log(JSON.stringify(r.data));
}).catch(e => { console.error("ERR", e.message); process.exit(1); });
'''],
        cwd=ROOT, capture_output=True, text=True
    )
    if dump.returncode != 0:
        print('读取云端闪卡失败:', dump.stderr[:300])
        return []
    cards = json.loads(dump.stdout.strip().splitlines()[-1])
    # 关联课程拿等级
    les = subprocess.run(
        ['node', '-e', '''
const { loadCloudKey } = require("./scripts/cloud-key.js");
const tcb = require("./scripts/node_modules/@cloudbase/node-sdk");
const k = loadCloudKey();
const app = tcb.init({ env: k.envId, secretId: k.secretId, secretKey: k.secretKey, region: k.region });
app.database().collection("lessons").limit(200).get().then(r => {
  console.log(JSON.stringify(r.data.map(x => ({_id:x._id, level:x.level}))));
}).catch(e => { console.error("ERR", e.message); process.exit(1); });
'''],
        cwd=ROOT, capture_output=True, text=True
    )
    level_of = {}
    if les.returncode == 0:
        for l in json.loads(les.stdout.strip().splitlines()[-1]):
            level_of[l['_id']] = l['level']

    os.makedirs(OUT_DIR, exist_ok=True)
    out = []
    for i, c in enumerate(cards):
        text = c.get('lemma') or ''
        if not text:
            continue
        name = f"card-{c['_id']}.mp3"
        path = os.path.join(OUT_DIR, name)
        if os.path.exists(path) and not overwrite:
            out.append({'_id': c['_id'], 'lemma': text, 'file': name, 'cached': True})
            continue
        lv = level_of.get(c.get('lesson_id'), 'A1')
        voice = VOICE_BY_LEVEL.get(lv, VOICE)
        try:
            size = await synth_one(text, path, voice)
            out.append({'_id': c['_id'], 'lemma': text, 'file': name, 'level': lv, 'size': size, 'cached': False})
            if (i + 1) % 20 == 0:
                print(f"  [{i+1}/{len(cards)}] ...")
        except Exception as e:
            print(f"  [!] {text} 失败: {e}")
    print(f"  闪卡完成 {len(out)}/{len(cards)}")
    return out


async def gen_grammar(overwrite):
    """V1.1.4：从云端 grammar_points 读取 A1/A2 语法点，为每条例句生成音频。

    字段 exAudio 与 ex 一一对应：exAudio[idx] 对应 ex[idx][0]（法语句子）。
    manifest 里每条记录含 lv/t/idx/ex/file，上传脚本据此按 (lv,t) 定位文档回写。
    """
    import subprocess
    dump = subprocess.run(
        ['node', '-e', '''
const { loadCloudKey } = require("./scripts/cloud-key.js");
const tcb = require("./scripts/node_modules/@cloudbase/node-sdk");
const k = loadCloudKey();
const app = tcb.init({ env: k.envId, secretId: k.secretId, secretKey: k.secretKey, region: k.region });
app.database().collection("grammar_points").limit(1000).get().then(r => {
  console.log(JSON.stringify(r.data));
}).catch(e => { console.error("ERR", e.message); process.exit(1); });
'''],
        cwd=ROOT, capture_output=True, text=True
    )
    if dump.returncode != 0:
        print('读取云端语法点失败:', dump.stderr[:300])
        return []
    gps = json.loads(dump.stdout.strip().splitlines()[-1])
    os.makedirs(OUT_DIR, exist_ok=True)
    out = []
    total = 0
    for g in gps:
        lv = g.get('lv')
        if lv not in VOICE_BY_LEVEL:  # 只处理 A1/A2/B1/B2 有音色的
            continue
        ex = g.get('ex') or []
        t = g.get('t') or ''
        voice = VOICE_BY_LEVEL.get(lv, VOICE)
        for idx, pair in enumerate(ex):
            fr = pair[0] if isinstance(pair, (list, tuple)) and len(pair) > 0 else ''
            if not fr:
                continue
            # 文件名：grammar-<等级>-<标题slug>-<序号>.mp3
            name = f"grammar-{lv}-{slug(t, 24)}-{idx}.mp3"
            path = os.path.join(OUT_DIR, name)
            if os.path.exists(path) and not overwrite:
                out.append({'lv': lv, 't': t, 'idx': idx, 'ex': fr,
                            'file': name, 'size': os.path.getsize(path), 'cached': True})
                continue
            try:
                size = await synth_one(fr, path, voice)
                out.append({'lv': lv, 't': t, 'idx': idx, 'ex': fr,
                            'file': name, 'size': size, 'cached': False})
                total += 1
                if total % 20 == 0:
                    print(f"  语法例句 [{total}] ...")
            except Exception as e:
                print(f"  [!] 例句失败 {lv} {t}#{idx}: {e}")
    print(f"  语法例句完成：新生成 {total}/{len(out)}")
    return out


async def gen_newcards(overwrite):
    """V1.1.4：从本地 seed 读取新增的 140 张词卡生成音频。

    只处理 id 以 fa1-w/fa2-w/fa1-p/fa2-p 开头的扩充卡；
    已有 130 张（f01..f68 / fa1-01..10 等）云端已有音频，不重复生成。
    """
    seed_path = os.path.join(ROOT, 'scripts', 'seed', 'flashcards.json')
    cards = json.load(open(seed_path, encoding='utf-8'))
    prefix = ('fa1-w', 'fa2-w', 'fa1-p', 'fa2-p')
    targets = [c for c in cards if str(c.get('_id', '')).startswith(prefix)]
    os.makedirs(OUT_DIR, exist_ok=True)
    out = []
    total = 0
    for i, c in enumerate(targets):
        text = c.get('lemma') or ''
        if not text:
            continue
        name = f"card-{c['_id']}.mp3"
        path = os.path.join(OUT_DIR, name)
        if os.path.exists(path) and not overwrite:
            out.append({'_id': c['_id'], 'lemma': text, 'level': c.get('level', 'A1'),
                        'file': name, 'size': os.path.getsize(path), 'cached': True})
            continue
        lv = c.get('level', 'A1')
        voice = VOICE_BY_LEVEL.get(lv, VOICE)
        try:
            size = await synth_one(text, path, voice)
            out.append({'_id': c['_id'], 'lemma': text, 'level': lv,
                        'file': name, 'size': size, 'cached': False})
            total += 1
            if total % 20 == 0:
                print(f"  新词卡 [{total}/{len(targets)}] ...")
        except Exception as e:
            print(f"  [!] 词卡失败 {text}: {e}")
    print(f"  新词卡完成：新生成 {total}/{len(out)}（目标 {len(targets)}）")
    return out


async def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--only', choices=['rules', 'cards', 'grammar', 'newcards', 'all'], default='all')
    ap.add_argument('--overwrite', action='store_true')
    ap.add_argument('--voice', default=VOICE)
    args = ap.parse_args()

    manifest = {'rules': [], 'cards': []}

    if args.only in ('rules', 'all'):
        print('=== 生成发音规则音频 ===')
        manifest['rules'] = await gen_rules(args.voice, args.overwrite)

    if args.only in ('cards', 'all'):
        print('=== 生成闪卡音频 ===')
        manifest['cards'] = await gen_cards(args.overwrite)

    if args.only in ('grammar', 'all'):
        print('=== 生成语法例句音频（V1.1.4）===')
        manifest['grammar'] = await gen_grammar(args.overwrite)

    if args.only in ('newcards', 'all'):
        print('=== 生成新增词卡音频（V1.1.4）===')
        manifest['cards'] = await gen_newcards(args.overwrite)

    mpath = os.path.join(OUT_DIR, 'manifest.json')
    old = {}
    if os.path.exists(mpath):
        old = json.load(open(mpath, encoding='utf-8'))
    for k in manifest:
        old[k] = manifest[k]
    json.dump(old, open(mpath, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)

    all_items = manifest['rules'] + manifest['cards'] + (manifest.get('grammar') or [])
    total = len(all_items)
    size = sum(x.get('size', 0) for x in all_items)
    print(f'\n完成 {total} 条，总计 {size//1024} KB')
    print(f'清单: {mpath}')


if __name__ == '__main__':
    asyncio.run(main())
