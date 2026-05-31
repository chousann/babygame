# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## 项目概述

益智乐园 (BabyGame) — 2-5岁幼儿益智游戏合集。Node.js + Express 静态服务 + 纯 HTML/CSS/JS 前端（无构建步骤、无框架）。

## 常用命令

```bash
npm start          # 启动服务器 → http://localhost:3001
npm install        # 安装依赖（仅 express）
```

无测试套件、无构建、无 lint。手动在浏览器中验证。

## 架构

### 设计原则
- **模块化** — 每个游戏是 `public/games/<name>/` 下的独立模块，添加新游戏只需4个文件 + 注册一条记录
- **高内聚松耦合** — 游戏之间零依赖，共享模块通过纯函数接口暴露
- **无状态** — 无服务端状态、无 localStorage、每次打开即全新会话

### 目录结构
- `server.js` — Express 仅做 `express.static('public')`
- `public/core/` — 共享核心模块（audio、animations、utils、difficulty、game-shell）
- `public/games/` — 每个子目录 = 一个游戏模块
- `public/css/` — base.css（设计系统变量）+ game-shell.css（共用游戏壳）
- `public/games/_registry.js` — 游戏注册表，主页从此读取游戏列表

### 游戏模块结构（每个游戏一致）
```
games/<name>/
├── index.html   # 独立页面，引入 base.css + game-shell.css + game.css
├── game.js      # 入口，import core/* + 自己的 data.js
├── game.css     # 游戏专属样式
└── data.js      # 纯数据：素材 + LEVEL_CONFIGS 难度配置
```

### 添加新游戏
1. 在 `public/games/` 下新建目录，按上述结构创建4个文件
2. 在 `data.js` 中导出 `LEVEL_CONFIGS`（baby/helper/genius 三级）
3. 在 `game.js` 中 import core 模块，监听 `difficulty-change` 响应难度切换
4. 在 `_registry.js` 中追加一条 `{ key, name, icon, path }`
5. 主页自动显示新游戏卡片

### 难度系统
3级难度：🐣 宝宝模式 (baby) / 🦊 小能手 (helper) / 🚀 小天才 (genius)
- `core/difficulty.js` 定义 LEVELS 常量和 `getLevelConfig()` 纯函数
- `core/game-shell.js` 渲染难度选择栏，切换时触发回调
- 每个游戏的 `data.js` 导出对应的 `LEVEL_CONFIGS`

### 音效
`core/audio.js` 使用 Web Audio API 程序化生成所有音效（无需音频文件）。导出纯函数：`playSuccess()`, `playMatch()`, `playPop()`, `playTryAgain()`, `playCheer()`, `playCount()`。AudioContext 在首次用户交互时惰性初始化。

### CSS 设计系统
- `base.css` 定义 CSS 变量（`--color-*`, `--touch-min: 60px`, `--radius-*`, `--font-main: Nunito`）
- 字体 Nunito 从 Google Fonts 加载
- 移动优先响应式，禁止文字选中/长按菜单/双击缩放
- 所有触控区域 ≥ 60px

## 7个小游戏

| 游戏 | key | 核心玩法 |
|------|-----|---------|
| 🦁 动物配对 | animals | CSS 3D翻转卡片记忆配对 |
| 🔍 找相同 | find-same | 场景中同种动物缺一块，拖拽正确的填空 |
| 🕵️ 找不同 | find-diff | 网格中找到不同的那只动物点击消除 |
| 🔷 形状认知 | shapes | 形状/颜色匹配，点击或拖拽 |
| 🔢 数数游戏 | counting | 数 emoji 数量选数字，逐个弹出教节奏 |
| 🏺 归类装瓶 | sort-bottle | 拖拽物品到分类瓶子，重力下落堆积 |
| 🧲 磁力字母 | magnet-letter | 拖拽字母，相同吸附合并，不同排斥弹开 |

## 设计书与代码同步工作流

**设计书位置**: `docs/design.md` — 项目唯一设计规范文档

**强制规则：设计书与代码必须始终对齐。**

### 修改代码时
1. 修改任何游戏逻辑、难度配置、模块接口、CSS 变量、文件结构
2. 同步更新 `docs/design.md` 中对应章节（难度参数表、接口定义、文件结构等）
3. 在设计书末尾「变更记录」表中追加一条记录（日期 + 变更内容）

### 修改设计书时
1. 修改 `docs/design.md` 中的任何规范（参数值、接口签名、架构规则等）
2. 同步修改对应代码文件使实现与设计书一致
3. 在变更记录表中追加一条记录

### 同步检查清单
每次变更后确认：
- [ ] 代码中难度参数与设计书第8节各游戏表格一致
- [ ] core/ 模块导出接口与设计书第6节定义一致
- [ ] CSS 变量与设计书第7节一致
- [ ] 文件结构与设计书第4节一致
- [ ] 变更记录已追加
