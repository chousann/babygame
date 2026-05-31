import { LEVELS, DEFAULT_LEVEL } from './difficulty.js';
import * as audio from './audio.js';
import { starBurst, ripple, burstParticles } from './animations.js';

let shellContainer = null;
let cleanupFn = null;
let gameAreaEl = null;

// --- 星星 & 连击 ---
let stars = 0;
let combo = 0;
let maxCombo = 0;
let starEl = null;

export function addStar(count = 1) {
  stars += count;
  updateStarUI();
  if (starEl) starBurst(starEl, 6);
}

export function addCombo() {
  combo++;
  if (combo > maxCombo) maxCombo = combo;
  if (combo >= 3) showCombo(combo);
  return combo;
}

export function resetCombo() { combo = 0; }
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
  const old = gameAreaEl.querySelector('.combo-display');
  if (old) old.remove();

  const el = document.createElement('div');
  el.className = 'combo-display';
  el.style.fontSize = Math.min(20 + count * 2, 32) + 'px';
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
  document.querySelectorAll('.bg-bubble').forEach(b => b.remove());
  const colors = ['#FF6B6B', '#4ECDC4', '#FFE66D', '#CC5DE8', '#339AF0', '#FF922B', '#51CF66'];
  for (let i = 0; i < 10; i++) {
    const bubble = document.createElement('div');
    bubble.className = 'bg-bubble';
    const size = 15 + Math.random() * 40;
    bubble.style.cssText = `
      width: ${size}px; height: ${size}px;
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

  // 难度设置按钮 + 折叠菜单
  let currentLevel = DEFAULT_LEVEL;
  let dropdownOpen = false;

  const settingsBtn = document.createElement('button');
  settingsBtn.className = 'btn-settings';
  settingsBtn.setAttribute('aria-label', '难度设置');
  settingsBtn.textContent = '⚙️';

  const dropdown = document.createElement('div');
  dropdown.className = 'difficulty-dropdown hidden';

  LEVELS.forEach(level => {
    const item = document.createElement('button');
    item.className = 'difficulty-item' + (level.key === currentLevel ? ' active' : '');
    item.dataset.level = level.key;
    item.innerHTML = `<span class="diff-icon">${level.icon}</span><span class="diff-name">${level.name}</span><span class="diff-check">${level.key === currentLevel ? '✓' : ''}</span>`;

    item.addEventListener('click', () => {
      if (level.key === currentLevel) {
        closeDropdown();
        return;
      }
      currentLevel = level.key;
      // 更新选中状态
      dropdown.querySelectorAll('.difficulty-item').forEach(b => {
        b.classList.remove('active');
        b.querySelector('.diff-check').textContent = '';
      });
      item.classList.add('active');
      item.querySelector('.diff-check').textContent = '✓';

      audio.playLevelUp();
      closeDropdown();
      resetSession();
      if (onDifficultyChange) onDifficultyChange(level.key);
    });

    dropdown.appendChild(item);
  });

  function closeDropdown() {
    dropdownOpen = false;
    dropdown.classList.add('hidden');
    settingsBtn.classList.remove('active');
  }

  function toggleDropdown(e) {
    e.stopPropagation();
    dropdownOpen = !dropdownOpen;
    dropdown.classList.toggle('hidden', !dropdownOpen);
    settingsBtn.classList.toggle('active', dropdownOpen);
  }

  settingsBtn.addEventListener('click', toggleDropdown);

  // 点击外部关闭菜单
  const outsideClickHandler = (e) => {
    if (dropdownOpen && !dropdown.contains(e.target)) {
      closeDropdown();
    }
  };

  rightGroup.appendChild(settingsBtn);
  rightGroup.appendChild(dropdown);

  // 音效按钮（短按开关，长按切换曲目）
  const audioBtn = document.createElement('button');
  audioBtn.className = 'btn-audio';
  audioBtn.setAttribute('aria-label', '背景音乐开关');
  audioBtn.textContent = audio.isBGMEnabled() ? '🔊' : '🔇';
  if (!audio.isBGMEnabled()) audioBtn.classList.add('off');

  let audioLongTimer = null;
  let audioLongFired = false;

  function showBGMToast() {
    const track = audio.getCurrentTrack();
    const old = gameAreaEl ? gameAreaEl.querySelector('.bgm-toast') : null;
    if (old) old.remove();
    const toast = document.createElement('div');
    toast.className = 'bgm-toast';
    toast.textContent = `${track.icon} ${track.name}`;
    if (gameAreaEl) {
      gameAreaEl.style.position = 'relative';
      gameAreaEl.insertBefore(toast, gameAreaEl.firstChild);
    }
    setTimeout(() => {
      toast.classList.add('fade-out');
      setTimeout(() => toast.remove(), 500);
    }, 1000);
  }

  audioBtn.addEventListener('click', (e) => {
    if (audioLongFired) {
      e.stopImmediatePropagation();
      audioLongFired = false;
      return;
    }
    const enabled = audio.toggleBGM();
    audioBtn.textContent = enabled ? '🔊' : '🔇';
    audioBtn.classList.toggle('off', !enabled);
    audio.playClick();
  });

  // 长按切换曲目
  audioBtn.addEventListener('mousedown', () => {
    audioLongFired = false;
    audioLongTimer = setTimeout(() => {
      audioLongFired = true;
      audio.nextTrack();
      showBGMToast();
    }, 500);
  });
  audioBtn.addEventListener('mouseup', () => clearTimeout(audioLongTimer));
  audioBtn.addEventListener('mouseleave', () => clearTimeout(audioLongTimer));
  audioBtn.addEventListener('touchstart', () => {
    audioLongFired = false;
    audioLongTimer = setTimeout(() => {
      audioLongFired = true;
      audio.nextTrack();
      showBGMToast();
    }, 500);
  }, { passive: true });
  audioBtn.addEventListener('touchend', () => clearTimeout(audioLongTimer));

  rightGroup.appendChild(audioBtn);

  // SFX 音效开关按钮
  const sfxBtn = document.createElement('button');
  sfxBtn.className = 'btn-audio btn-sfx';
  sfxBtn.setAttribute('aria-label', '音效开关');
  sfxBtn.textContent = audio.isSFXEnabled() ? '🎵' : '🔈';
  if (!audio.isSFXEnabled()) sfxBtn.classList.add('off');
  sfxBtn.addEventListener('click', () => {
    const enabled = audio.toggleSFX();
    sfxBtn.textContent = enabled ? '🎵' : '🔈';
    sfxBtn.classList.toggle('off', !enabled);
    if (enabled) audio.playClick();
  });
  rightGroup.appendChild(sfxBtn);

  header.appendChild(backBtn);
  header.appendChild(titleDiv);
  header.appendChild(rightGroup);

  container.appendChild(header);

  // 返回按钮
  const backHandler = () => {
    audio.playClick();
    audio.stopBGM();
    if (onBack) onBack();
    else window.location.href = '../../index.html';
  };
  backBtn.addEventListener('click', backHandler);

  // 启动 BGM（延迟到首次用户交互，解决浏览器自动播放策略限制）
  audio.init();

  // 页面加载时立即开始加载 BGM（mp3 或自定义）
  const bgmLoaded = audio.loadCustomBGM();

  let audioStarted = false;
  const startAudio = async () => {
    if (audioStarted) return;
    audioStarted = true;
    document.removeEventListener('click', startAudio);
    document.removeEventListener('touchstart', startAudio);
    // 等待 BGM 加载完成（如果还在进行中）
    await bgmLoaded;
    audio.startBGM();
    audio.playWelcome();
  };
  if (audio.isBGMEnabled()) {
    document.addEventListener('click', startAudio, { once: true });
    document.addEventListener('touchstart', startAudio, { once: true });
  }

  // 背景气泡
  createBGBubbles();

  // 禁止双指缩放
  const pinchGuard = (e) => {
    if (e.touches && e.touches.length > 1) e.preventDefault();
  };
  document.addEventListener('touchstart', pinchGuard, { passive: false });
  document.addEventListener('touchmove', pinchGuard, { passive: false });
  document.addEventListener('click', outsideClickHandler);

  updateStarUI();

  cleanupFn = () => {
    backBtn.removeEventListener('click', backHandler);
    document.removeEventListener('touchstart', pinchGuard);
    document.removeEventListener('touchmove', pinchGuard);
    document.removeEventListener('click', outsideClickHandler);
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

export function setGameArea(el) {
  gameAreaEl = el;
  el.addEventListener('click', (e) => {
    ripple(el, e.clientX, e.clientY);
  });
}
