import { LEVELS, DEFAULT_LEVEL } from './difficulty.js';
import * as audio from './audio.js';

let shellContainer = null;
let cleanupFn = null;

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

  // 音效控制按钮
  const audioBtn = document.createElement('button');
  audioBtn.className = 'btn-audio';
  audioBtn.setAttribute('aria-label', '背景音乐开关');
  audioBtn.textContent = audio.isBGMEnabled() ? '🔊' : '🔇';

  audioBtn.addEventListener('click', () => {
    const enabled = audio.toggleBGM();
    audioBtn.textContent = enabled ? '🔊' : '🔇';
    audio.playClick();
  });

  header.appendChild(backBtn);
  header.appendChild(titleDiv);
  header.appendChild(audioBtn);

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

  // 播放进入游戏音效
  audio.playWelcome();

  cleanupFn = () => {
    backBtn.removeEventListener('click', backHandler);
    audio.stopBGM();
  };
}

export function destroyShell() {
  if (cleanupFn) cleanupFn();
  if (shellContainer) shellContainer.innerHTML = '';
  shellContainer = null;
  cleanupFn = null;
}
