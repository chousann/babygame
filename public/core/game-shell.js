import { LEVELS, DEFAULT_LEVEL } from './difficulty.js';
import * as audio from './audio.js';
import { starBurst, ripple, bubbles, burstParticles } from './animations.js';

let shellContainer = null;
let cleanupFn = null;
let gameAreaEl = null;

// --- 星星 & 连击 ---
let stars = 0;
let combo = 0;
let maxCombo = 0;
let starEl = null;
let comboEl = null;

export function addStar(count = 1) {
  stars += count;
  updateStarUI();
  if (starEl) {
    starBurst(starEl, 6);
  }
}

export function addCombo() {
  combo++;
  if (combo > maxCombo) maxCombo = combo;
  if (combo >= 3) showCombo(combo);
  return combo;
}

export function resetCombo() {
  combo = 0;
}

export function getStars() { return stars; }
export function getMaxCombo() { return maxCombo; }

export function resetSession() {
  stars = 0;
  combo = 0;
  maxCombo = 0;
  updateStarUI();
}

function updateStarUI() {
  if (starEl) {
    starEl.textContent = `⭐×${stars}`;
    starEl.style.transform = 'scale(1.3)';
    setTimeout(() => { starEl.style.transform = 'scale(1)'; }, 200);
  }
}

function showCombo(count) {
  if (!gameAreaEl) return;
  // 移除旧的
  const old = gameAreaEl.querySelector('.combo-display');
  if (old) old.remove();

  const el = document.createElement('div');
  el.className = 'combo-display';
  const size = Math.min(20 + count * 2, 32);
  el.style.fontSize = size + 'px';
  el.innerHTML = count >= 5 ? `🔥 超级连击 ×${count}! 🔥` : `🔥 连击 ×${count}!`;

  gameAreaEl.style.position = 'relative';
  gameAreaEl.insertBefore(el, gameAreaEl.firstChild);

  burstParticles(window.innerWidth / 2, 80, count >= 5 ? 20 : 10);

  setTimeout(() => {
    el.style.opacity = '0';
    el.style.transform = 'translateY(-20px)';
    setTimeout(() => el.remove(), 300);
  }, 1500);
}

// --- 背景气泡装饰 ---
function createBGBubbles() {
  // 移除旧的
  document.querySelectorAll('.bg-bubble').forEach(b => b.remove());

  const colors = ['#FF6B6B', '#4ECDC4', '#FFE66D', '#CC5DE8', '#339AF0', '#FF922B', '#51CF66'];
  for (let i = 0; i < 10; i++) {
    const bubble = document.createElement('div');
    bubble.className = 'bg-bubble';
    const size = 15 + Math.random() * 40;
    bubble.style.cssText = `
      width: ${size}px;
      height: ${size}px;
      left: ${Math.random() * 100}%;
      background: ${colors[Math.floor(Math.random() * colors.length)]};
      animation-duration: ${8 + Math.random() * 12}s;
      animation-delay: ${Math.random() * 5}s;
    `;
    document.body.appendChild(bubble);
  }
}

// --- 渲染游戏壳 ---
export function renderShell(container, { title, onBack, onDifficultyChange }) {
  shellContainer = container;

  const header = document.createElement('div');
  header.className = 'game-header';

  // 返回按钮
  const backBtn = document.createElement('button');
  backBtn.className = 'btn-back';
  backBtn.setAttribute('aria-label', '返回');
  backBtn.textContent = '←';

  // 标题
  const titleDiv = document.createElement('div');
  titleDiv.className = 'game-title';
  titleDiv.textContent = title;

  // 右侧按钮组
  const rightGroup = document.createElement('div');
  rightGroup.className = 'header-right';

  // 星星计数器
  starEl = document.createElement('div');
  starEl.className = 'star-counter';
  starEl.textContent = `⭐×${stars}`;
  rightGroup.appendChild(starEl);

  // 音效按钮
  const audioBtn = document.createElement('button');
  audioBtn.className = 'btn-audio';
  audioBtn.setAttribute('aria-label', '背景音乐开关');
  audioBtn.textContent = audio.isBGMEnabled() ? '🔊' : '🔇';
  audioBtn.addEventListener('click', () => {
    const enabled = audio.toggleBGM();
    audioBtn.textContent = enabled ? '🔊' : '🔇';
    audio.playClick();
  });
  rightGroup.appendChild(audioBtn);

  header.appendChild(backBtn);
  header.appendChild(titleDiv);
  header.appendChild(rightGroup);

  // 难度选择栏
  const diffBar = document.createElement('div');
  diffBar.className = 'difficulty-bar';

  let currentLevel = DEFAULT_LEVEL;

  LEVELS.forEach(level => {
    const btn = document.createElement('button');
    btn.className = 'difficulty-btn' + (level.key === currentLevel ? ' active' : '');
    btn.dataset.level = level.key;
    btn.innerHTML = `
      ${level.icon}
      <span class="difficulty-label">${level.name}</span>
    `;

    const handler = () => {
      if (level.key === currentLevel) return;
      currentLevel = level.key;
      diffBar.querySelectorAll('.difficulty-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      audio.playLevelUp();
      resetSession();
      if (onDifficultyChange) onDifficultyChange(level.key);
    };

    btn.addEventListener('click', handler);
    diffBar.appendChild(btn);
  });

  container.appendChild(header);
  container.appendChild(diffBar);

  // 返回按钮
  const backHandler = () => {
    audio.playClick();
    audio.stopBGM();
    if (onBack) onBack();
    else window.location.href = '../../index.html';
  };
  backBtn.addEventListener('click', backHandler);

  // 启动 BGM
  audio.init();
  audio.startBGM();
  audio.playWelcome();

  // 背景气泡
  createBGBubbles();

  // 禁止双指缩放（JS最后防线）
  const pinchGuard = (e) => {
    if (e.touches && e.touches.length > 1) e.preventDefault();
  };
  document.addEventListener('touchstart', pinchGuard, { passive: false });
  document.addEventListener('touchmove', pinchGuard, { passive: false });

  updateStarUI();

  cleanupFn = () => {
    backBtn.removeEventListener('click', backHandler);
    document.removeEventListener('touchstart', pinchGuard);
    document.removeEventListener('touchmove', pinchGuard);
    audio.stopBGM();
    document.querySelectorAll('.bg-bubble').forEach(b => b.remove());
  };
}

export function destroyShell() {
  if (cleanupFn) cleanupFn();
  if (shellContainer) shellContainer.innerHTML = '';
  shellContainer = null;
  cleanupFn = null;
  gameAreaEl = null;
  starEl = null;
}

/** 设置 gameArea 引用，用于涟漪和连击显示 */
export function setGameArea(el) {
  gameAreaEl = el;
  // 全局点击涟漪
  el.addEventListener('click', (e) => {
    ripple(el, e.clientX, e.clientY);
  });
}
