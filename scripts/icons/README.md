# 图标生成与排版验证脚本

本目录是 V1.1.5 图标系统的**可复现工具链**（原为 `/tmp/icongen/` 临时目录，已迁入项目）。

## 设计规范（所有脚本共同遵守）

| 项 | 值 |
|---|---|
| 网格 | `viewBox="0 0 24 24"` |
| 线宽 | `stroke-width="1.8"` |
| 端点/拐角 | `stroke-linecap="round"` `stroke-linejoin="round"` |
| 配色 | 单色可染色；主结构 `#17396B`、弱化 `#9AA0AB`、反白 `#FFFFFF` |
| 禁止 | 渐变、拟物、投影、emoji、图标内文字 |
| 光学居中 | 按 alpha 墨迹 bbox 平移对齐（非几何框居中） |
| 输出 | PNG 透明底 @2x / @3x → `miniprogram/assets/icons/<group>/` |
| 命名 | `icon-<group>-<name>@{2,3}x.png`；`-on` = 深底浅色版；`-dk` = 浅底深色版 |

> 小程序 `<image>` 与 WXSS `background-image` **均不支持 SVG**，必须产出 PNG。

## 脚本说明

### 生成 / 微调

| 脚本 | 作用 |
|---|---|
| `gen2.py` | 补齐 `plus` / `list` 两枚功能图标，沿用既有线性描边语言 |
| `fix_icons.py` | 修 3 个真实问题（见脚本 docstring） |
| `fix_icons2.py` | 精修 module 组：发音图标墨迹 60→~53、语法 47→~53（描边 1.8 不变） |
| `fix_icons3.py` | 语法图标微调（58→~53px），后台 Grammaire 换成深色描边版 `-dk` |
| `fix_icons4.py` | 微调 3 枚：语料 tab（58%→~68%）、播放三角（44%→~58%）、列表（69%→~77%） |
| `fix_icons5.py` | 播放三角与暂停双条做等高（按钮状态切换时视觉尺寸不变） |

### 接入代码

| 脚本 | 作用 |
|---|---|
| `edit1.py` | 批量接入：等级徽章 / 学习页 / 练习页 / 我的页 / tabBar / 语料详情 / 后台 |
| `edit2.py` | JS 侧：等级数据挂图标路径；`custom-tab-bar` 接入 tab 图标 |
| `edit3.py` | tabBar 尺寸微调：加图标后重排高度，保证 88rpx→96rpx 仍放得下 |
| `edit4.py` | `empty-state` 组件支持 PNG 图标 + 剩余字符图标替换 |

### 排版验证

| 脚本 | 作用 |
|---|---|
| `mockup.py` | 按真实 WXSS 数值渲染 UI 片段（1rpx = 1px），肉眼确认对齐、留白、视觉重量 |
| `audit.py` | 排版像素审计：直接从渲染结果量元素位置，验证对齐 / 留白 / 不裁切 / 对比度 |
| `audit2.py` | 排版像素审计 v2：按面板局部坐标系量测 |
| `audit3.py` | 排版像素审计 v3：以「槽位坐标」为准测定位，以「图标自身墨迹框」为准测光学尺寸 |
| `audit4.py` | 排版像素审计 v4：容器按颜色定位，图标按墨迹框定位，避免量测口径误伤 |

> `mockup.py` 与 `audit*.py` 输出到 `/workspace/francetude-layout-check/`（项目外目录，不进包体）。

### 测试断言

| 脚本 | 作用 |
|---|---|
| `fix_tests.py` | 按扩充后的真实数据量更新断言（数字全部来自实际 `seed.json`，不是拍脑袋） |
| `fix_tests2.py` / `fix_tests3.py` | 断言的补充修正 |

## 复现步骤（设计稿到位后替换图标）

1. 设计师交付 SVG + PNG → 按第四节的命名放入 `miniprogram/assets/icons/<group>/`
2. **同名覆盖**，代码侧零改动（34 处引用全部指向路径）
3. 跑 `python3 scripts/icons/mockup.py` 生成排版对照图
4. 跑 `python3 scripts/icons/audit4.py` 做像素级审计（对齐 / 光学尺寸 / 对比度）
5. 有问题 → 参照 `fix_icons*.py` 的调整手法微调（改 SVG 路径后重渲染）
6. 重新打包出预览二维码验收

## 依赖

```bash
pip3 install cairosvg pillow
# 排版验证还需要中文字体：
#   /usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc
#   /usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc
```

> 脚本内的图标路径为绝对路径 `/workspace/french-miniprogram/...`。若项目迁到别处，需批量替换 `ICON` / `OUT` 常量。
