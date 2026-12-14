#!/usr/bin/env python3
"""
生成 26 个法语字母的发音音频（Edge TTS，无需 API Key）。

为什么需要：
  V1.1.3 起字母卡片改为「点一下就发音」，不再做「已学会」标记。
  但字母表从来没有音频文件（只有字母 + 音标），所以要先补齐。

音色：fr-FR-RemyMultilingualNeural（男声，清晰标准）
  —— 与现有组合音规则同一音色，风格统一。

教师可覆盖：
  生成的 fileID 写入 alphabet_letters 集合的 audio 字段；
  教师端「字母」录音分类上传后覆盖同一字段即可。

商用提示：Edge TTS 是非官方工具，走 Edge 浏览器朗读服务。
  个人项目/内测没问题；正式商业上线前建议换 Azure Speech 或用真人录音覆盖。

用法：
  python3 scripts/gen-alpha-audio.py            # 生成 + 上传 + 回写
  python3 scripts/gen-alpha-audio.py --dry      # 只生成，不上传
"""
import argparse
import asyncio
import json
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

try:
    import edge_tts
except ImportError:
    print("[x] 缺少 edge-tts，请先 pip3 install edge-tts")
    sys.exit(1)

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT_DIR = os.path.join(ROOT, "assets", "audio-temp", "alpha")
VOICE = "fr-FR-RemyMultilingualNeural"

# 26 个字母：法语音标 + TTS 朗读文本
# 读文本用「字母名 + 例词」，这样听到的是自然的法语字母名 + 一个真实词，
# 比孤立读一个字母更能让初学者建立「音 → 形」的联结。
ALPHABET = [
    ("A", "[a]",  "A, comme dans « amiral »"),
    ("B", "[be]", "B, comme dans « bateau »"),
    ("C", "[se]", "C, comme dans « chat »"),
    ("D", "[de]", "D, comme dans « dogue »"),
    ("E", "[ə]",  "E, comme dans « école »"),
    ("F", "[ɛf]", "F, comme dans « frère »"),
    ("G", "[ʒe]", "G, comme dans « girofle »"),
    ("H", "[aʃ]", "H, comme dans « heure »"),
    ("I", "[i]",  "I, comme dans « ici »"),
    ("J", "[ʒi]", "J, comme dans « jardin »"),
    ("K", "[ka]", "K, comme dans « kayak »"),
    ("L", "[ɛl]", "L, comme dans « lune »"),
    ("M", "[ɛm]", "M, comme dans « mer »"),
    ("N", "[ɛn]", "N, comme dans « nature »"),
    ("O", "[o]",  "O, comme dans « olive »"),
    ("P", "[pe]", "P, comme dans « père »"),
    ("Q", "[ky]", "Q, comme dans « quinze »"),
    ("R", "[ɛʁ]", "R, comme dans « roi »"),
    ("S", "[ɛs]", "S, comme dans « soleil »"),
    ("T", "[te]", "T, comme dans « thé »"),
    ("U", "[y]",  "U, comme dans « usine »"),
    ("V", "[ve]", "V, comme dans « voiture »"),
    ("W", "[dubləve]", "W, comme dans « wagon »"),
    ("X", "[iks]", "X, comme dans « xylophone »"),
    ("Y", "[igʁɛk]", "Y, comme dans « yacht »"),
    ("Z", "[zɛd]", "Z, comme dans « zèbre »"),
]


async def gen_one(letter, ipa, text, out_path):
    comm = edge_tts.Communicate(text, VOICE)
    await comm.save(out_path)


async def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--dry", action="store_true", help="只生成音频，不上传")
    args = ap.parse_args()

    os.makedirs(OUT_DIR, exist_ok=True)
    manifest = []

    print(f"音色：{VOICE}")
    print(f"输出：{OUT_DIR}\n")

    for i, (letter, ipa, text) in enumerate(ALPHABET):
        fname = f"alpha-{letter.lower()}.mp3"
        out = os.path.join(OUT_DIR, fname)
        try:
            await gen_one(letter, ipa, text, out)
            size = os.path.getsize(out) // 1024
            print(f"  [{i+1:2d}/26] {letter}  {size}KB")
            manifest.append({
                "letter": letter,
                "ipa": ipa,
                "text": text,
                "file": fname,
            })
        except Exception as e:
            print(f"  [{i+1:2d}/26] {letter}  ✗ 失败：{e}")

    mf_path = os.path.join(OUT_DIR, "manifest.json")
    with open(mf_path, "w", encoding="utf-8") as f:
        json.dump(manifest, f, ensure_ascii=False, indent=2)

    print(f"\n✅ 生成完成 {len(manifest)}/26 → {mf_path}")
    if args.dry:
        print("[dry] 未上传")
    else:
        print("下一步：node scripts/upload-alpha-audio.js")


if __name__ == "__main__":
    asyncio.run(main())
