// === 音效系统 ===
// 包含：BGM背景音乐（程序化生成循环旋律 + 自定义上传）+ 操作反馈音效 + 激励音效 + 提示音效
// 所有声音通过 Web Audio API 程序化生成，无需音频文件
// 自定义 BGM 使用 HTMLAudioElement 播放（支持 MP3/WAV/OGG）

let ctx = null;

// --- 偏好持久化 ---
function readPref(key, fallback) {
  try {
    const v = localStorage.getItem(key);
    return v === 'off' ? false : v === 'on' ? true : fallback;
  } catch (e) { return fallback; }
}
function writePref(key, val) {
  try { localStorage.setItem(key, val ? 'on' : 'off'); } catch (e) { /* ignore */ }
}

// --- 状态管理 ---
let bgmEnabled = readPref('babygame_bgm', true);
let sfxEnabled = readPref('babygame_sfx', true);
let currentTrackIndex = parseInt(readPref('babygame_bgm_track', '0'), 10) || 0;
const bgmVolume = 0.08;
const sfxVolume = 0.3;
let bgmInterval = null;
let bgmGain = null;

// --- 自定义 BGM ---
let customAudioEl = null;
let customBlobUrl = null;
let useCustomBGM = false; // 是否使用自定义音频（mp3/上传），切换曲目时关闭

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
//  BGM 背景音乐（3 首内置曲目 + 自定义上传）
// ============================

// --- 3 首内置曲目 ---
const BGM_TRACKS = [
  {
    name: '欢乐曲',
    icon: '🎵',
    noteInterval: 0.35,
    waveType: 'sine',
    // C大调五声音阶 — 欢快明亮
    notes: [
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
    ],
  },
  {
    name: '摇篮曲',
    icon: '🌙',
    noteInterval: 0.5,
    waveType: 'sine',
    volume: 0.06,
    // F大调 — 柔和安静，低八度
    notes: [
      { freq: 349, dur: 0.5 },   // F4
      { freq: 392, dur: 0.5 },   // G4
      { freq: 440, dur: 0.5 },   // A4
      { freq: 349, dur: 0.75 },  // F4（长音）
      { freq: 523, dur: 0.5 },   // C5
      { freq: 440, dur: 0.5 },   // A4
      { freq: 392, dur: 0.5 },   // G4
      { freq: 349, dur: 0.75 },  // F4（长音）
      { freq: 440, dur: 0.5 },   // A4
      { freq: 523, dur: 0.5 },   // C5
      { freq: 587, dur: 0.5 },   // D5
      { freq: 523, dur: 0.5 },   // C5
      { freq: 440, dur: 0.5 },   // A4
      { freq: 349, dur: 0.8 },   // F4（收尾长音）
    ],
  },
  {
    name: '跳跃曲',
    icon: '🎹',
    noteInterval: 0.25,
    waveType: 'triangle',
    volume: 0.07,
    // G大调 — 活泼跳跃，附点节奏
    notes: [
      { freq: 392, dur: 0.15 },  // G4（短）
      { freq: 392, dur: 0.3 },   // G4（长）
      { freq: 440, dur: 0.15 },  // A4
      { freq: 494, dur: 0.15 },  // B4
      { freq: 587, dur: 0.3 },   // D5
      { freq: 494, dur: 0.15 },  // B4
      { freq: 587, dur: 0.15 },  // D5
      { freq: 659, dur: 0.3 },   // E5
      { freq: 587, dur: 0.15 },  // D5
      { freq: 494, dur: 0.15 },  // B4
      { freq: 440, dur: 0.15 },  // A4
      { freq: 392, dur: 0.3 },   // G4
      { freq: 494, dur: 0.15 },  // B4
      { freq: 392, dur: 0.4 },   // G4（收尾）
    ],
  },
  {
    name: '消消乐',
    icon: '💎',
    noteInterval: 0.18,
    waveType: 'triangle',
    volume: 0.07,
    // C大调 — 消消乐风格：欢快弹跳、短促连音、重复动机
    // 模拟休闲消除类游戏的标志性旋律
    notes: [
      // 第一乐句：上行跳跃
      { freq: 523, dur: 0.18 },  // C5
      { freq: 659, dur: 0.18 },  // E5
      { freq: 784, dur: 0.12 },  // G5
      { freq: 880, dur: 0.18 },  // A5
      { freq: 784, dur: 0.12 },  // G5
      { freq: 659, dur: 0.18 },  // E5
      { freq: 523, dur: 0.12 },  // C5
      { freq: 587, dur: 0.24 },  // D5
      // 第二乐句：下行回落
      { freq: 784, dur: 0.18 },  // G5
      { freq: 698, dur: 0.12 },  // F5
      { freq: 659, dur: 0.18 },  // E5
      { freq: 587, dur: 0.12 },  // D5
      { freq: 523, dur: 0.18 },  // C5
      { freq: 440, dur: 0.12 },  // A4
      { freq: 523, dur: 0.24 },  // C5
      // 第三乐句：欢快跳音
      { freq: 659, dur: 0.12 },  // E5
      { freq: 659, dur: 0.12 },  // E5（重复强调）
      { freq: 784, dur: 0.18 },  // G5
      { freq: 880, dur: 0.12 },  // A5
      { freq: 1047, dur: 0.24 }, // C6（高音亮起）
      { freq: 880, dur: 0.12 },  // A5
      { freq: 784, dur: 0.18 },  // G5
      { freq: 659, dur: 0.12 },  // E5
      // 第四乐句：收尾回主音
      { freq: 523, dur: 0.18 },  // C5
      { freq: 587, dur: 0.12 },  // D5
      { freq: 659, dur: 0.18 },  // E5
      { freq: 523, dur: 0.12 },  // C5
      { freq: 440, dur: 0.18 },  // A4
      { freq: 523, dur: 0.35 },  // C5（收尾长音）
    ],
  },
];

function playBGMCycle() {
  if (!bgmEnabled || !ctx) return;
  const c = ctx;
  const track = BGM_TRACKS[currentTrackIndex] || BGM_TRACKS[0];
  const vol = track.volume || bgmVolume;

  track.notes.forEach(({ freq, dur }, i) => {
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = track.waveType || 'sine';
    osc.frequency.value = freq;

    const start = c.currentTime + i * track.noteInterval;
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(vol, start + 0.05);
    gain.gain.setValueAtTime(vol, start + dur - 0.08);
    gain.gain.linearRampToValueAtTime(0, start + dur);

    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(start);
    osc.stop(start + dur + 0.01);
  });
}

// --- 曲目切换 API ---
export function switchTrack(index) {
  if (index < 0 || index >= BGM_TRACKS.length) return;
  currentTrackIndex = index;
  writePref('babygame_bgm_track', String(index));
  useCustomBGM = false; // 用户主动切换曲目，停用自定义音频
  if (bgmEnabled) {
    stopBGM();
    startBGM();
  }
}

export function nextTrack() {
  const next = (currentTrackIndex + 1) % BGM_TRACKS.length;
  switchTrack(next);
  return next;
}

export function getCurrentTrack() {
  const track = BGM_TRACKS[currentTrackIndex] || BGM_TRACKS[0];
  return { index: currentTrackIndex, name: track.name, icon: track.icon };
}

export function getTrackCount() {
  return BGM_TRACKS.length;
}

export function startBGM() {
  if (!bgmEnabled) return;
  init();
  stopBGM(); // 先停掉旧的

  // 优先播放自定义 BGM（仅当标志开启时）
  if (customAudioEl && useCustomBGM) {
    customAudioEl.loop = true;
    customAudioEl.volume = bgmVolume * 5; // HTMLAudioElement 音量较小，适当放大
    customAudioEl.play().catch(() => { /* 自动播放被阻止，忽略 */ });
    return;
  }

  // 回退到程序化 BGM
  playBGMCycle();
  const track = BGM_TRACKS[currentTrackIndex] || BGM_TRACKS[0];
  const cycleDuration = track.notes.length * track.noteInterval * 1000 + 100;
  bgmInterval = setInterval(() => {
    if (bgmEnabled) playBGMCycle();
  }, cycleDuration);
}

export function stopBGM() {
  // 停止自定义 BGM
  if (customAudioEl) {
    customAudioEl.pause();
    customAudioEl.currentTime = 0;
  }
  // 停止程序化 BGM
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
  writePref('babygame_bgm', bgmEnabled);
  if (bgmEnabled) {
    startBGM();
  } else {
    stopBGM();
  }
  return bgmEnabled;
}

export function toggleSFX() {
  sfxEnabled = !sfxEnabled;
  writePref('babygame_sfx', sfxEnabled);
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

/** 消消乐连击音效 — combo 越高音越高，模拟消除类游戏的递进快感 */
export function playComboHit(combo) {
  const level = Math.min(combo || 1, 8);
  // 每级音高递增一个全音阶
  const baseFreq = 523 * Math.pow(2, (level - 1) / 6); // 从 C5 逐级升高
  const freq2 = baseFreq * 1.25;
  const freq3 = baseFreq * 1.5;

  // combo ≥ 4 加和声音
  if (level >= 4) {
    playToneSequence([
      { freq: baseFreq, dur: 0.1, type: 'sine', vol: 0.25 },
      { freq: freq2, dur: 0.1, type: 'sine', vol: 0.2 },
      { freq: freq3, dur: 0.15, type: 'sine', vol: 0.2 },
    ], 0.06);
  } else {
    playToneSequence([
      { freq: baseFreq, dur: 0.12, type: 'sine', vol: 0.25 },
      { freq: freq2, dur: 0.15, type: 'sine', vol: 0.2 },
    ], 0.08);
  }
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

// ============================
//  自定义 BGM 管理
// ============================

/** 设置自定义 BGM（Blob），立即加载 */
export function setCustomBGM(blob) {
  // 清理旧的
  if (customBlobUrl) {
    URL.revokeObjectURL(customBlobUrl);
    customBlobUrl = null;
  }
  if (customAudioEl) {
    customAudioEl.pause();
    customAudioEl = null;
  }

  customBlobUrl = URL.createObjectURL(blob);
  customAudioEl = new Audio(customBlobUrl);
}

/** 从 IndexedDB 加载自定义 BGM（页面启动时调用）
 *  优先级：用户上传的 > 内置消消乐.mp3 */
export async function loadCustomBGM() {
  try {
    // 1. 先查用户上传的自定义 BGM
    const { getBGMBlob } = await import('./bgm-store.js');
    const blob = await getBGMBlob();
    if (blob) {
      setCustomBGM(blob);
      useCustomBGM = true;
      return true;
    }
  } catch (e) { /* IndexedDB 不可用，继续尝试内置 */ }

  // 2. 加载内置消消乐.mp3 作为默认 BGM
  try {
    const resp = await fetch('/sounds/bgm.mp3');
    if (resp.ok) {
      const blob = await resp.blob();
      setCustomBGM(blob);
      useCustomBGM = true;
      return true;
    }
  } catch (e) { /* 静默降级到程序化 BGM */ }
  return false;
}

/** 移除自定义 BGM，回退到程序化 BGM */
export async function removeCustomBGM() {
  stopBGM();
  if (customBlobUrl) {
    URL.revokeObjectURL(customBlobUrl);
    customBlobUrl = null;
  }
  if (customAudioEl) {
    customAudioEl.pause();
    customAudioEl = null;
  }
  try {
    const { deleteBGMBlob } = await import('./bgm-store.js');
    await deleteBGMBlob();
  } catch (e) { /* 静默降级 */ }
}

/** 是否存在自定义 BGM */
export function hasCustomBGMFile() {
  return !!customAudioEl;
}
