# 益智乐园 (BabyGame) 设计书

> 本文档为项目唯一设计规范。代码实现必须与此文档保持一致。
> 修改代码时同步更新本文档；修改本文档时同步更新代码。

---

## 1. 项目概述

- **名称**: 益智乐园 (BabyGame)
- **目标用户**: 2-5岁幼儿
- **技术栈**: Node.js + Express（静态服务）+ 纯 HTML/CSS/JS（无框架、无构建步骤）
- **端口**: 3001（`process.env.PORT || 3001`）

---

## 2. 设计原则

| 原则 | 说明 |
|------|------|
| 模块化 | 每个游戏是独立模块，通过标准接口接入系统 |
| 高内聚松耦合 | 游戏之间零依赖，共享模块通过纯函数接口暴露 |
| 无状态 | 服务端无状态，客户端无 localStorage，每次打开即全新会话（音频偏好例外：BGM/SFX 开关和自定义音乐使用 localStorage + IndexedDB 持久化） |

---

## 3. 难度递增系统

3级难度，每个游戏各有关卡配置：

| 等级 | key | 名称 | 图标 | 适合年龄 |
|------|-----|------|------|---------|
| 1 | `baby` | 宝宝模式 | 🐣 | 2-3岁 |
| 2 | `helper` | 小能手 | 🦊 | 3-4岁 |
| 3 | `genius` | 小天才 | 🚀 | 4-5岁 |

**实现**: `core/difficulty.js` 导出 `LEVELS` 常量和 `getLevelConfig(levelKey, gameConfigs)` 纯函数。每个游戏的 `data.js` 导出 `LEVEL_CONFIGS` 对象。

---

## 4. 项目结构

```
babygame/
├── package.json
├── server.js                          # Express 静态文件服务
├── CLAUDE.md                          # Claude Code 指引
├── docs/
│   └── design.md                      # 本设计书
├── public/
│   ├── index.html                     # 主页
│   ├── css/
│   │   ├── base.css                   # 设计系统变量 + 重置 + 响应式
│   │   └── game-shell.css             # 游戏壳（顶栏、难度栏、庆祝遮罩、动画）
│   ├── core/                          # 共享核心模块
│   │   ├── audio.js                   # Web Audio API 程序化音效 + 自定义 BGM
│   │   ├── bgm-store.js               # IndexedDB 自定义 BGM 存储模块
│   │   ├── animations.js              # DOM 动画纯函数
│   │   ├── utils.js                   # 工具纯函数
│   │   ├── difficulty.js              # 难度级别定义
│   │   └── game-shell.js              # 游戏壳组件
│   ├── games/
│   │   ├── _registry.js              # 游戏注册表
│   │   ├── animals/                   # 🦁 动物配对
│   │   ├── find-same/                 # 🔍 找相同
│   │   ├── find-diff/                 # 🕵️ 找不同
│   │   ├── shapes/                    # 🔷 形状认知
│   │   ├── counting/                  # 🔢 数数游戏
│   │   ├── sort-bottle/               # 🐟 归类装瓶
│   │   └── magnet-letter/             # 🧲 磁力字母
│   └── sounds/                        # 可选 MP3 音效
```

---

## 5. 游戏模块规范

### 5.1 统一文件结构

每个游戏目录包含4个文件：

| 文件 | 职责 |
|------|------|
| `index.html` | 独立页面，引入 base.css + game-shell.css + game.css |
| `game.js` | 入口，import core/* + 自己的 data.js，监听难度切换 |
| `game.css` | 游戏专属样式（只管 `#game-area` 区域） |
| `data.js` | 纯数据导出：游戏素材 + `LEVEL_CONFIGS` 难度配置 |

### 5.2 依赖规则

- 游戏 `game.js` 只允许 import `../../core/*` 和自己的 `data.js`
- 禁止 import 其他游戏模块
- 只操作 `#game-area` 容器内的 DOM

### 5.3 添加新游戏流程

1. 在 `public/games/` 下新建目录
2. 按规范创建4个文件
3. 在 `_registry.js` 追加 `{ key, name, icon, path }`
4. 主页自动读取 registry 显示新卡片

### 5.4 游戏页面 HTML 模板

```html
<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
  <title>{游戏名} - 益智乐园</title>
  <link rel="stylesheet" href="../../css/base.css">
  <link rel="stylesheet" href="../../css/game-shell.css">
  <link rel="stylesheet" href="game.css">
</head>
<body>
  <div id="shell"></div>
  <div id="game-area"></div>
  <script type="module" src="game.js"></script>
</body>
</html>
```

---

## 6. 核心模块接口

### 6.1 core/difficulty.js

```js
export const LEVELS = [...];                    // 3级难度常量
export const DEFAULT_LEVEL = 'baby';
export function getLevelConfig(levelKey, gameConfigs) { ... }
export function getLevelByKey(key) { ... }
```

### 6.2 core/audio.js

Web Audio API 程序化音效系统 + 自定义 BGM 播放。程序化音效通过 OscillatorNode 生成，自定义 BGM 通过 HTMLAudioElement 播放。

#### 偏好持久化

BGM/SFX 开关状态通过 localStorage 持久化（key: `babygame_bgm` / `babygame_sfx`，值: `'on'` / `'off'`），跨页面导航保持一致。曲目选择通过 `babygame_bgm_track` 持久化（值: `'0'`/`'1'`/`'2'`）。try/catch 防护隐私模式。

#### BGM 背景音乐（3 首内置曲目）

```js
export function startBGM() { ... }       // 启动 BGM（优先自定义，否则内置曲目）
export function stopBGM() { ... }        // 停止 BGM
export function isBGMEnabled() { ... }   // 查询 BGM 开关状态
export function toggleBGM() { ... }      // 切换 BGM，返回新状态
export function switchTrack(index) { ... }  // 切换到指定曲目（0-2）
export function nextTrack() { ... }         // 下一首（循环），返回新索引
export function getCurrentTrack() { ... }   // 返回 { index, name, icon }
export function getTrackCount() { ... }     // 返回 3
```

3 首内置曲目：

| # | 名称 | 图标 | 风格 | 调式 | 波形 | 节奏 |
|---|------|------|------|------|------|------|
| 0 | 欢乐曲 | 🎵 | 欢快明亮 | C大调五声 (C D E G A) | sine | 中速 0.35s/音符 |
| 1 | 摇篮曲 | 🌙 | 柔和安静 | F大调 (F G A C D) | sine | 慢速 0.5s/音符，低八度 |
| 2 | 跳跃曲 | 🎹 | 活泼跳跃 | G大调 (G A B D E) | triangle | 轻快 0.25s/音符 |
| 3 | 消消乐 | 💎 | 休闲消除 | C大调 | triangle | 快速 0.18s/音符，弹跳节奏 |

切换方式：长按 BGM 按钮 0.5 秒切换下一首，显示 toast 提示曲目名称。

#### 自定义 BGM

```js
export function setCustomBGM(blob) { ... }        // 设置自定义 BGM（Blob）
export function loadCustomBGM() { ... }            // 从 IndexedDB 加载（异步）
export function removeCustomBGM() { ... }          // 删除自定义 BGM + 回退默认
export function hasCustomBGMFile() { ... }         // 查询是否有自定义音乐
```

自定义 BGM 使用 HTMLAudioElement 播放，支持 MP3/WAV/OGG 格式，内置 `loop` 无缝循环。存储通过 `bgm-store.js`（IndexedDB）实现，文件大小限制 10MB。

#### 音效开关

```js
export function isSFXEnabled() { ... }   // 查询音效开关状态
export function toggleSFX() { ... }      // 切换音效，返回新状态
```

所有 `play*()` 函数内部检查 `sfxEnabled`，关闭时静音。

#### 操作反馈音效

| 函数 | 用途 | 音色 |
|------|------|------|
| `playClick()` | UI按钮点击 | 短促 800Hz sine |
| `playPop()` | 轻击/弹出 | 短促 600Hz sine |
| `playFlip()` | 卡片翻转 | 400→900Hz 滑音 |
| `playDragStart()` | 开始拖拽 | 低沉 300Hz |
| `playDrop()` | 放下/落位 | 沉闷 200Hz |
| `playCount()` | 数数节奏 | 440Hz sine |

#### 激励音效（正确/成功）

| 函数 | 用途 | 音色 |
|------|------|------|
| `playSuccess()` | 单次正确 | C-E-G-C 上升和弦 |
| `playMatch()` | 配对成功 | 880Hz+1320Hz 双音 |
| `playCheer()` | 庆祝 | 快速 C-E-G-C-A 上升 |
| `playLevelUp()` | 难度切换 | A-C#-E-A 上升 |
| `playWelcome()` | 进入游戏 | 欢快短旋律 |

#### 提示音效（答错/提示）

| 函数 | 用途 | 音色 |
|------|------|------|
| `playTryAgain()` | 答错 | E→C 温柔下降 |
| `playGameOver()` | 游戏结束 | G→E→C 温柔收尾 |

#### 初始化

```js
export function init() { ... }  // 惰性初始化 AudioContext
```

AudioContext 在首次用户交互时惰性初始化。`game-shell.js` 在渲染游戏壳时自动调用 `init()` + `startBGM()`。

### 6.3 core/animations.js

DOM 动画纯函数：

```js
export function confetti(container) { ... }
export function bounce(el) { ... }
export function shake(el) { ... }
export function pulse(el) { ... }
export function popIn(el) { ... }
export function vanish(el) { ... }       // 返回 Promise
export function showCelebration(msg, onContinue) { ... }
```

### 6.4 core/utils.js

```js
export function shuffle(array) { ... }
export function randomInt(min, max) { ... }
export function randomPick(array, count) { ... }
export function randomChoice(array) { ... }
export function isColliding(rect1, rect2) { ... }
```

### 6.5 core/game-shell.js

渲染游戏页面的统一框架（顶栏 + 难度栏 + 音效控制）：

```js
export function renderShell(container, { title, onBack, onDifficultyChange }) { ... }
export function destroyShell() { ... }
```

顶栏布局：`[← 返回] [游戏标题] [⭐×N] [⚙️ 难度] [🔊 BGM开关] [🎵 SFX开关]`

`renderShell` 自动执行：
- `audio.init()` — 初始化 AudioContext
- BGM 延迟到首次用户交互启动（解决浏览器自动播放策略限制）
- `audio.loadCustomBGM()` — 从 IndexedDB 恢复自定义 BGM
- `audio.playLevelUp()` — 难度切换时播放

`destroyShell` 自动执行 `audio.stopBGM()`。

---

## 7. CSS 设计系统

`base.css` CSS 自定义属性：

| 变量 | 值 | 用途 |
|------|-----|------|
| `--color-bg` | `#FFF8E7` | 暖色背景 |
| `--color-primary` | `#FF6B6B` | 珊瑚红主色 |
| `--color-secondary` | `#4ECDC4` | 青色辅色 |
| `--color-accent` | `#FFE66D` | 阳光黄强调 |
| `--color-success` | `#51CF66` | 绿色正确 |
| `--touch-min` | `60px` | 最小触控区域 |
| `--radius-card` | `20px` | 卡片圆角 |
| `--font-main` | Nunito | 圆润儿童字体 |

触控友好规则：禁止文字选中、禁止长按菜单、禁止双击缩放、`touch-action: manipulation`。

---

## 8. 游戏列表与难度配置

### 8.1 🦁 动物配对 (animals)

CSS 3D翻转卡片记忆配对。**双模式**：🍎 物品模式 / 🔤 字母模式。

| 参数 | 🐣 宝宝 | 🦊 小能手 | 🚀 小天才 |
|------|--------|---------|---------|
| 配对数 | 3对(6卡) | 5对(10卡) | 8对(16卡) |
| 网格列数 | 3 | 5 | 4 |
| 翻牌等待 | 1.5s | 1s | 0.8s |
| 翻错提示 | 短暂显示全部 | 无 | 无 |

物品素材: 🐱🐶🐰🐻🐼🦆🐸🦁🐵🐷
字母素材: A-Z 26个大写字母

### 8.2 🔍 找相同 (find-same)

场景中同种动物多姿态，缺一块，拖拽正确动物填空。**双模式**：🍎 物品模式 / 🔤 字母模式。

| 参数 | 🐣 宝宝 | 🦊 小能手 | 🚀 小天才 |
|------|--------|---------|---------|
| 场景动物数 | 3只 | 5只 | 7只 |
| 干扰选项数 | 2选1 | 3选1 | 4选1 |
| 动物种类 | 3种 | 6种 | 10种 |
| 姿态变化 | 2种 | 3种 | 4种 |
| 题数 | 3 | 5 | 7 |

姿态实现: 同一 emoji + CSS变换（翻转/旋转/缩放）
字母模式姿态: 少量旋转/翻转，增加区分度

### 8.3 🕵️ 找不同 (find-diff)

网格中找一只不同动物点击消除。**双模式**：🍎 物品模式 / 🔤 字母模式。

| 参数 | 🐣 宝宝 | 🦊 小能手 | 🚀 小天才 |
|------|--------|---------|---------|
| 网格 | 2×2(4只) | 3×3(9只) | 4×4(16只) |
| 差异类型 | 明显(猫vs狗) | 中等(猫vs兔) | 细微(同种不同形态) |
| 题数 | 3 | 5 | 7 |

小天才模式使用 `SUBTLE_DIFFS`（如 🐱 vs 🐈）做细微差异。
字母模式使用 `LETTER_GROUPS`（视觉相似字母组）和 `LETTER_SUBTLE_DIFFS`（易混淆字母对 b/d、p/q、M/W）。

### 8.4 🔷 形状认知 (shapes)

形状/颜色匹配，含点击和拖拽两种交互。

| 参数 | 🐣 宝宝 | 🦊 小能手 | 🚀 小天才 |
|------|--------|---------|---------|
| 选项数 | 2 | 3 | 4 |
| 形状种类 | 3种 | 5种 | 6种 |
| 颜色种类 | 3种 | 5种 | 6种 |
| 交互方式 | 点击 | 拖拽 | 拖拽+组合题 |
| 题数 | 3 | 5 | 7 |

组合题（小天才专属）: "找到红色的圆形"，需同时匹配颜色和形状。

### 8.5 🔢 数数游戏 (counting)

数 emoji 数量选数字，逐个弹出教节奏。

| 参数 | 🐣 宝宝 | 🦊 小能手 | 🚀 小天才 |
|------|--------|---------|---------|
| 数字范围 | 1-3 | 1-5 | 1-10 |
| 选项数 | 2按钮 | 3按钮 | 4按钮 |
| 排列方式 | 整齐排列 | 随机散落 | 散落+混合emoji |
| 题数 | 3 | 5 | 8 |

小天才模式混合不同 emoji，需数指定种类的数量。

### 8.6 🐟 归类装瓶 (sort-bottle)

将不同类别的物品/字母拖拽到虚线分割线以下松开，物品自动重力落入最近的鱼缸中。

**双模式切换**: 右上角模式切换按钮，支持 🍎 物品模式（emoji）和 🔤 字母模式（英文字母 A-Z 分组）。

**交互方式**: 物品区下方紧贴虚线分割线（带"拖到线以下松开 ↓"提示），物品只需拖到分割线以下松开即触发重力下落。系统根据物品水平位置自动匹配最近的鱼缸，降低幼儿精确拖拽难度。

**鱼缸造型**: 圆肚玻璃缸造型（上方略直、下方大圆弧 `border-radius: 46%`），宽边沿缸口、半透明蓝绿渐变缸体、玻璃高光、水面波纹动画、缸底沙石装饰。

| 参数 | 🐣 宝宝 | 🦊 小能手 | 🚀 小天才 |
|------|--------|---------|---------|
| 鱼缸数(分类数) | 2 | 3 | 4 |
| 每类物品数 | 3 | 4 | 5 |
| 题数 | 3 | 5 | 7 |

物品模式分类: 水果(🍎🍌🍇🍊🍓🍑)、动物(🐱🐶🐰🐔🐷🐮)、星星(⭐🌟✨💫🌠💛)、花朵(🌸🌺🌻🌹🌷🌼)、食物(🍕🍔🍦🍩🧁🍪)、交通(🚗🚌✈️🚀🚢🚂)

字母模式分类: 精确匹配——26个字母各自独立分类，每个字母生成 itemsPerCat 份，需精确放入对应鱼缸

重力效果: 物品拖到虚线以下松开后飞入鱼缸，CSS `gravityDrop` 动画模拟加速下落+弹跳。缸内物品从下往上堆叠。拖拽中高亮水平方向最近的鱼缸。

### 8.7 🧲 磁力字母 (magnet-letter)

字母卡片散落在游戏区，拖拽字母靠近**相同字母**会磁力吸附合并，靠近**不同字母**会被排斥弹开。

**磁力交互**:
- 拖拽中，相同字母在磁力范围内 → 目标脉动发光（绿色光晕）+ 被拉向拖拽字母
- 拖拽中，不同字母在排斥范围内 → 目标红色闪烁 + 被推开远离拖拽字母
- 松手时在磁力范围内 → 两字母飞向中间合并消失 + 粒子爆发
- 不在范围内 → 弹回原位

| 参数 | 🐣 宝宝 | 🦊 小能手 | 🚀 小天才 |
|------|--------|---------|---------|
| 配对数 | 3对(6个) | 5对(10个) | 7对(14个) |
| 字母池 | A-F(6个) | A-M(13个) | A-Z(26个) |
| 大小写 | 全大写 | 全大写 | 混合大小写 |
| 磁力范围 | 80px | 60px | 45px |
| 题数 | 3 | 5 | 7 |

匹配规则: 不区分大小写（A 与 a 可配对）。

---

## 9. 幼儿友好设计规则

- 触控区域 ≥ 60px，按钮 ≥ 80px
- 答错只给温柔提示（摇晃 + "再试试"音），不扣星星、不标记错误
- 答对即时庆祝（音效 + 粒子爆发 + 鼓励文字）
- 鼓励语: "太棒了!" "真聪明!" "好厉害!" "你真棒!" "太好了!"
- 字体: Nunito（Google Fonts，圆润适合儿童）
- 浮动气泡背景装饰（base.css + game-shell.js 自动生成）
- 所有游戏元素逐个弹出（staggered popIn），产生波浪式入场效果

---

## 9.1 奖励系统

### 星星计数器
- 游戏壳顶栏右侧显示 `⭐×N`
- 每次正确操作获得 1-2 颗星星（genius 难度 ×2）
- 星星获得时计数器弹跳放大 + 星星喷射动画

### 连击系统（Combo）
- 连续答对累加连击数，答错重置为 0（不扣星星）
- 连击 ≥ 3 时游戏区上方弹出 "🔥 连击 ×N!"
- 连击越高粒子越多，≥ 5 时显示 "超级连击"

### 局终评定
- 一局结束显示星星总数和最高连击
- 星级评定：⭐ (≥1) / ⭐⭐ (≥8) / ⭐⭐⭐ (≥15)
- 大量彩纸 + 粒子庆祝

### 接口（game-shell.js 导出）
```js
export function addStar(count) { ... }
export function addCombo() { ... }    // 返回当前连击数
export function resetCombo() { ... }
export function getStars() { ... }
export function getMaxCombo() { ... }
export function resetSession() { ... }
export function setGameArea(el) { ... } // 设置涟漪和连击显示容器
```

---

## 9.2 交互增强

### 粒子效果（animations.js）
| 函数 | 效果 |
|------|------|
| `burstParticles(x, y, count)` | 点击位置爆发彩色圆点 |
| `starBurst(el, count)` | 从元素喷射星星 emoji |
| `starTrail(x, y)` | 拖拽轨迹星光 |
| `ripple(container, x, y)` | 点击涟漪圆环 |
| `bubbles(container, count)` | 气泡上升 |
| `staggerPopIn(elements, delay)` | 逐个弹出动画（delay 默认 80ms）|

### 视觉增强
- 卡片背面渐变色 + ✨ 装饰（animals）
- 空白格呼吸动画引导注意（find-same）
- 匹配成功发光脉冲（glow 动画）
- 各游戏场景有专属渐变背景
- 宝宝模式：3秒无操作后正确答案轻微晃动提示

---

## 10. 变更记录

| 日期 | 变更内容 |
|------|---------|
| 2026-05-31 | 初始设计书创建，包含5个游戏完整规范 |
| 2026-05-31 | 新增完整音效系统：BGM背景音乐、操作反馈音效(playClick/playFlip/playDragStart/playDrop)、激励音效(playLevelUp/playWelcome)、提示音效(playGameOver)；音效开关控制(toggleBGM/toggleSFX)；game-shell顶栏新增🔊按钮；主页新增音效控制栏 |
| 2026-05-31 | 全面升级游戏可玩性：新增奖励系统（星星计数器+连击系统+局终星级评定）；交互增强（粒子爆发/星星喷射/拖拽星光轨迹/点击涟漪/磁吸效果）；视觉升级（浮动气泡背景/逐个弹出动画/渐变卡片/呼吸发光/场景渐变背景）；玩法丰富（宝宝模式3秒提示/数数游戏浮现数字标签/消除爆炸粒子） |
| 2026-05-31 | 新增第6个游戏🏺归类装瓶：拖拽物品到对应分类瓶子，重力下落效果，6种分类（水果/动物/星星/花朵/食物/交通），3级难度（2-4个瓶子）；布局重构：难度选择改为右上角⚙️折叠菜单，游戏区域居中 |
| 2026-05-31 | 归类装瓶交互优化：中间留白区添加虚线分割线+提示文字，物品只需拖到分割线以下松开即触发重力下落（根据水平位置匹配最近鱼缸），降低幼儿操作难度；瓶子造型改为鱼缸形状（圆肚玻璃缸、宽边沿缸口、水面波纹动画、缸底沙石装饰） |
| 2026-05-31 | 归类装瓶支持双模式（物品emoji/英文字母），右上角切换按钮；虚线分割线改为紧贴物品下方；字母模式改为精确匹配（每个字母独立分类） |
| 2026-05-31 | 背景音乐切换+自定义上传功能：新增 bgm-store.js（IndexedDB 存储自定义 BGM）；audio.js 支持 localStorage 偏好持久化（BGM/SFX 开关跨页保持）+ 自定义 BGM 播放（HTMLAudioElement）；game-shell.js 延迟 BGM 启动至首次交互（解决自动播放策略）+ 新增 SFX 切换按钮；index.html 新增📁上传按钮（支持 MP3/WAV/OGG，长按删除）|
| 2026-05-31 | 内置3首背景音乐：欢乐曲（C大调五声/sine/中速）、摇篮曲（F大调/sine/慢速低八度）、跳跃曲（G大调/triangle/轻快附点）；长按BGM按钮切换曲目+toast提示；曲目选择localStorage持久化 |
| 2026-05-31 | 动物配对/找不同/找相同三游戏添加字母模式：每个游戏游戏区内新增🔤模式切换按钮（同归类装瓶交互），data.js 新增 LETTERS/LETTER_GROUPS/LETTER_SUBTLE_DIFFS 字母数据，字母项使用 .letter-item 样式（bold+Nunito+primary color） |
| 2026-05-31 | 新增第7个游戏🧲磁力字母：字母卡片散落游戏区，拖拽靠近相同字母磁力吸附合并，靠近不同字母排斥弹开；3级难度（3-7对，磁力范围80-45px，小天才混合大小写） |
