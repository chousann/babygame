import * as audio from '../../core/audio.js';
import { shake, showCelebration, popIn, staggerPopIn, burstParticles, starTrail } from '../../core/animations.js';
import { shuffle, randomPick, randomInt } from '../../core/utils.js';
import { getLevelConfig } from '../../core/difficulty.js';
import { renderShell, setGameArea, addStar, addCombo, resetCombo, getStars, getMaxCombo, resetSession } from '../../core/game-shell.js';
import { ANIMALS, LETTERS, POSES, LEVEL_CONFIGS } from './data.js';

const shell = document.getElementById('shell');
const gameArea = document.getElementById('game-area');

let currentLevel = 'baby';
let mode = 'emoji'; // 'emoji' | 'letter'
let round = 0;
let totalRounds = 0;

document.body.addEventListener('touchstart', () => audio.init(), { once: true });
document.body.addEventListener('click', () => audio.init(), { once: true });

renderShell(shell, {
  title: '🔍 找相同',
  onDifficultyChange: (level) => {
    currentLevel = level;
    resetSession();
    startGame();
  },
});

setGameArea(gameArea);
startGame();

function startGame() {
  const config = getLevelConfig(currentLevel, LEVEL_CONFIGS);
  round = 0;
  totalRounds = config.rounds;
  nextRound();
}

function nextRound() {
  if (round >= totalRounds) {
    showCelebration(null, () => { resetSession(); startGame(); }, {
      stars: getStars(),
      maxCombo: getMaxCombo(),
    });
    return;
  }
  round++;
  renderRound();
}

function renderRound() {
  const config = getLevelConfig(currentLevel, LEVEL_CONFIGS);
  gameArea.innerHTML = '';

  const isLetterMode = mode === 'letter';
  const pool = isLetterMode ? LETTERS.slice(0, config.animalPool) : ANIMALS.slice(0, config.animalPool);
  const target = pool[randomInt(0, pool.length - 1)];
  const sceneCount = config.sceneCount;
  const cols = sceneCount <= 3 ? 3 : sceneCount <= 5 ? 3 : 4;
  const poses = isLetterMode ? ['', 'transform: rotate(15deg);', 'transform: scaleX(-1);'] : POSES.slice(0, config.poseCount);
  const emptyIndex = randomInt(0, sceneCount - 1);

  const info = document.createElement('div');
  info.className = 'round-info';
  info.textContent = `第 ${round} / ${totalRounds} 题`;
  gameArea.appendChild(info);

  // 右上角模式切换按钮
  const modeBtn = document.createElement('button');
  modeBtn.className = 'mode-toggle';
  modeBtn.textContent = mode === 'emoji' ? '🔤 字母' : '🍎 物品';
  modeBtn.addEventListener('click', () => {
    mode = mode === 'emoji' ? 'letter' : 'emoji';
    audio.playClick();
    resetSession();
    startGame();
  });
  gameArea.appendChild(modeBtn);

  const scene = document.createElement('div');
  scene.className = 'find-same-scene';
  scene.style.gridTemplateColumns = `repeat(${cols}, 1fr)`;

  const animEls = [];
  const letterClass = isLetterMode ? ' letter-item' : '';

  for (let i = 0; i < sceneCount; i++) {
    const cell = document.createElement('div');
    if (i === emptyIndex) {
      cell.className = 'find-same-cell empty animate-breathe';
      cell.dataset.slot = 'true';
      cell.innerHTML = `<span class="hint${letterClass}">${target.emoji}</span>`;
    } else {
      cell.className = 'find-same-cell';
      const pose = poses[randomInt(0, poses.length - 1)];
      cell.innerHTML = `<span class="${letterClass.trim()}" style="${pose}">${target.emoji}</span>`;
    }
    scene.appendChild(cell);
    animEls.push(cell);
  }
  gameArea.appendChild(scene);

  const distractors = shuffle(pool.filter(a => a.id !== target.id)).slice(0, config.optionCount - 1);
  const options = shuffle([target, ...distractors]);

  const optionsDiv = document.createElement('div');
  optionsDiv.className = 'find-same-options';

  options.forEach(animal => {
    const opt = document.createElement('div');
    opt.className = 'find-same-option' + letterClass;
    opt.textContent = animal.emoji;
    opt.dataset.animalId = animal.id;
    setupDrag(opt, target.id);
    optionsDiv.appendChild(opt);
    animEls.push(opt);
  });

  gameArea.appendChild(optionsDiv);

  // 逐个弹出
  staggerPopIn(animEls, 70);
}

function setupDrag(el, correctId) {
  let startX, startY, isDragging = false;

  function onStart(e) {
    e.preventDefault();
    isDragging = true;
    el.classList.add('dragging');
    const touch = e.touches ? e.touches[0] : e;
    startX = touch.clientX;
    startY = touch.clientY;
    el.style.position = 'relative';
    el.style.zIndex = '100';
    audio.playDragStart();
  }

  function onMove(e) {
    if (!isDragging) return;
    e.preventDefault();
    const touch = e.touches ? e.touches[0] : e;
    const dx = touch.clientX - startX;
    const dy = touch.clientY - startY;
    el.style.left = dx + 'px';
    el.style.top = dy + 'px';
    // 拖拽星光轨迹
    if (Math.random() > 0.6) {
      starTrail(touch.clientX, touch.clientY);
    }
  }

  function onEnd(e) {
    if (!isDragging) return;
    isDragging = false;

    const slot = gameArea.querySelector('[data-slot]');
    let hit = false;
    if (slot) {
      const elRect = el.getBoundingClientRect();
      const slotRect = slot.getBoundingClientRect();

      // 磁吸效果：距离 < 40px 自动吸附
      const cx = elRect.left + elRect.width / 2;
      const cy = elRect.top + elRect.height / 2;
      const sx = slotRect.left + slotRect.width / 2;
      const sy = slotRect.top + slotRect.height / 2;
      const dist = Math.sqrt((cx - sx) ** 2 + (cy - sy) ** 2);

      const overlap = !(elRect.right < slotRect.left || elRect.left > slotRect.right ||
                        elRect.bottom < slotRect.top || elRect.top > slotRect.bottom);

      if ((overlap || dist < 60) && el.dataset.animalId === correctId) {
        hit = true;
        audio.playSuccess();
        slot.classList.remove('empty', 'animate-breathe');
        slot.classList.add('filled');
        slot.innerHTML = `<span>${el.textContent}</span>`;
        popIn(slot.querySelector('span'));

        burstParticles(sx, sy, 12);
        audio.playDrop();

        addStar(currentLevel === 'genius' ? 2 : 1);
        addCombo();

        el.style.visibility = 'hidden';
        setTimeout(() => nextRound(), 1200);
      } else if (overlap || dist < 60) {
        audio.playTryAgain();
        shake(el);
        resetCombo();
      }
    }

    el.classList.remove('dragging');
    el.style.position = '';
    el.style.left = '';
    el.style.top = '';
    el.style.zIndex = '';
  }

  el.addEventListener('mousedown', onStart);
  document.addEventListener('mousemove', onMove);
  document.addEventListener('mouseup', onEnd);
  el.addEventListener('touchstart', onStart, { passive: false });
  document.addEventListener('touchmove', onMove, { passive: false });
  document.addEventListener('touchend', onEnd);
}
