// === 音效系统 ===
// 包含：BGM背景音乐（程序化生成循环旋律）+ 操作反馈音效 + 激励音效 + 提示音效
// 所有声音通过 Web Audio API 程序化生成，无需音频文件

let ctx = null;

// --- 状态管理 ---
let bgmEnabled = true;
let sfxEnabled = true;
const bgmVolume = 0.08;
const sfxVolume = 0.3;
let bgmInterval = null;
let bgmGain = null;

function getContext() {
  if (!ctx) {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
  }
  if (ctx.state === 'suspended') {
    ctx.resume();
  }
  return ctx;
}

// --- 初始化 ---
export function init() {
  try { getContext(); } catch (e) { /* ignore */ }
}

// --- 基础音色引擎 ---
function playTone(frequency, duration, type = 'triangle', volume = sfxVolume) {
  if (!sfxEnabled) return;
  const c = getContext();
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.type = type;
  osc.frequency.value = frequency;
  gain.gain.setValueAtTime(volume, c.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.01, c.currentTime + duration);
  osc.connect(gain);
  gain.connect(c.destination);
  osc.start(c.currentTime);
  osc.stop(c.currentTime + duration);
}

function playToneSequence(notes, interval = 0.15) {
  if (!sfxEnabled) return;
  const c = getContext();
  notes.forEach(({ freq, dur, type, vol }, i) => {
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type || 'triangle';
    osc.frequency.value = freq;
    const start = c.currentTime + i * interval;
    gain.gain.setValueAtTime(vol || sfxVolume, start);
    gain.gain.exponentialRampToValueAtTime(0.01, start + (dur || 0.2));
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(start);
    osc.stop(start + (dur || 0.2));
  });
}

function playSweep(startFreq, endFreq, duration, type = 'sine', volume = sfxVolume) {
  if (!sfxEnabled) return;
  const c = getContext();
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(startFreq, c.currentTime);
  osc.frequency.linearRampToValueAtTime(endFreq, c.currentTime + duration);
  gain.gain.setValueAtTime(volume, c.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.01, c.currentTime + duration);
  osc.connect(gain);
  gain.connect(c.destination);
  osc.start(c.currentTime);
  osc.stop(c.currentTime + duration);
}

// ============================
//  BGM 背景音乐（程序化循环旋律）
// ============================

// C大调五声音阶旋律片段（欢快、简单、适合幼儿）
const BGM_MELODY = [
  { freq: 523, dur: 0.35 },  // C5
  { freq: 587, dur: 0.35 },  // D5
  { freq: 659, dur: 0.35 },  // E5
  { freq: 523, dur: 0.35 },  // C5
  { freq: 659, dur: 0.35 },  // E5
  { freq: 698, dur: 0.35 },  // F5
  { freq: 784, dur: 0.35 },  // G5
  { freq: 659, dur: 0.35 },  // E5
  { freq: 784, dur: 0.35 },  // G5
  { freq: 880, dur: 0.35 },  // A5
  { freq: 784, dur: 0.35 },  // G5
  { freq: 659, dur: 0.35 },  // E5
  { freq: 587, dur: 0.35 },  // D5
  { freq: 523, dur: 0.5 },   // C5（长音收尾）
];

function playBGMCycle() {
  if (!bgmEnabled || !ctx) return;
  const c = ctx;

  // 每个音符用柔和的 sine 波
  BGM_MELODY.forEach(({ freq, dur }, i) => {
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = 'sine';
    osc.frequency.value = freq;

    const start = c.currentTime + i * 0.35;
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(bgmVolume, start + 0.05);
    gain.gain.setValueAtTime(bgmVolume, start + dur - 0.08);
    gain.gain.linearRampToValueAtTime(0, start + dur);

    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(start);
    osc.stop(start + dur + 0.01);
  });
}

export function startBGM() {
  if (!bgmEnabled) return;
  init();
  stopBGM(); // 先停掉旧的
  playBGMCycle();
  // 旋律总时长约 4.9秒，每5秒循环一轮
  bgmInterval = setInterval(() => {
    if (bgmEnabled) playBGMCycle();
  }, 4900);
}

export function stopBGM() {
  if (bgmInterval) {
    clearInterval(bgmInterval);
    bgmInterval = null;
  }
}

export function isBGMEnabled() {
  return bgmEnabled;
}

export function isSFXEnabled() {
  return sfxEnabled;
}

export function toggleBGM() {
  bgmEnabled = !bgmEnabled;
  if (bgmEnabled) {
    startBGM();
  } else {
    stopBGM();
  }
  return bgmEnabled;
}

export function toggleSFX() {
  sfxEnabled = !sfxEnabled;
  return sfxEnabled;
}

// ============================
//  操作反馈音效
// ============================

/** UI 按钮/控件点击 */
export function playClick() {
  playTone(800, 0.06, 'sine', 0.2);
}

/** 卡片翻转 */
export function playFlip() {
  playSweep(400, 900, 0.15, 'triangle', 0.2);
}

/** 开始拖拽 */
export function playDragStart() {
  playTone(300, 0.1, 'triangle', 0.15);
}

/** 放下/落位 */
export function playDrop() {
  playTone(200, 0.15, 'triangle', 0.2);
}

// ============================
//  激励音效（正确/成功）
// ============================

/** 单次正确 — 上升和弦 */
export function playSuccess() {
  playToneSequence([
    { freq: 523, dur: 0.2 },
    { freq: 659, dur: 0.2 },
    { freq: 784, dur: 0.2 },
    { freq: 1047, dur: 0.35 },
  ], 0.12);
}

/** 配对匹配成功 — 叮声 */
export function playMatch() {
  playTone(880, 0.3, 'sine', 0.25);
  setTimeout(() => playTone(1320, 0.25, 'sine', 0.2), 100);
}

/** 轻击/弹出 */
export function playPop() {
  playTone(600, 0.08, 'sine', 0.2);
}

/** 庆祝 — 快速上升音阶 */
export function playCheer() {
  playToneSequence([
    { freq: 523, dur: 0.1 },
    { freq: 659, dur: 0.1 },
    { freq: 784, dur: 0.1 },
    { freq: 1047, dur: 0.1 },
    { freq: 1319, dur: 0.4 },
  ], 0.08);
}

/** 数数节奏 */
export function playCount() {
  playTone(440, 0.1, 'sine', 0.2);
}

/** 难度切换 — 上升音阶 */
export function playLevelUp() {
  playToneSequence([
    { freq: 440, dur: 0.12 },
    { freq: 554, dur: 0.12 },
    { freq: 659, dur: 0.12 },
    { freq: 880, dur: 0.25 },
  ], 0.1);
}

/** 进入游戏 — 欢快短旋律 */
export function playWelcome() {
  playToneSequence([
    { freq: 523, dur: 0.12 },
    { freq: 659, dur: 0.12 },
    { freq: 784, dur: 0.12 },
    { freq: 1047, dur: 0.2 },
    { freq: 784, dur: 0.12 },
    { freq: 1047, dur: 0.35 },
  ], 0.1);
}

// ============================
//  提示音效（答错/提示）
// ============================

/** 答错/再试试 — 温柔下降音 */
export function playTryAgain() {
  playToneSequence([
    { freq: 330, dur: 0.2, vol: 0.15 },
    { freq: 262, dur: 0.3, vol: 0.15 },
  ], 0.2);
}

/** 游戏结束 — 温柔收尾 */
export function playGameOver() {
  playToneSequence([
    { freq: 784, dur: 0.3 },
    { freq: 659, dur: 0.3 },
    { freq: 523, dur: 0.5, vol: 0.2 },
  ], 0.25);
}
