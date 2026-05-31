import * as audio from '../../core/audio.js';
import { confetti, bounce, shake, showCelebration, popIn } from '../../core/animations.js';
import { shuffle, randomPick, randomInt } from '../../core/utils.js';
import { getLevelConfig } from '../../core/difficulty.js';
import { renderShell } from '../../core/game-shell.js';
import { ANIMALS, POSES, LEVEL_CONFIGS } from './data.js';

const shell = document.getElementById('shell');
const gameArea = document.getElementById('game-area');

let currentLevel = 'baby';
let round = 0;
let totalRounds = 0;

document.body.addEventListener('touchstart', () => audio.init(), { once: true });
document.body.addEventListener('click', () => audio.init(), { once: true });

renderShell(shell, {
  title: '🔍 找相同',
  onDifficultyChange: (level) => {
    currentLevel = level;
    startGame();
  },
});

startGame();

function startGame() {
  const config = getLevelConfig(currentLevel, LEVEL_CONFIGS);
  round = 0;
  totalRounds = config.rounds;
  nextRound();
}

function nextRound() {
  if (round >= totalRounds) {
    showCelebration(null, () => startGame());
    return;
  }
  round++;
  renderRound();
}

function renderRound() {
  const config = getLevelConfig(currentLevel, LEVEL_CONFIGS);
  gameArea.innerHTML = '';

  // 选目标动物
  const pool = ANIMALS.slice(0, config.animalPool);
  const target = pool[randomInt(0, pool.length - 1)];

  // 场景网格
  const sceneCount = config.sceneCount;
  const cols = sceneCount <= 3 ? 3 : sceneCount <= 5 ? 3 : 4;
  const poses = POSES.slice(0, config.poseCount);

  // 随机选空白位
  const emptyIndex = randomInt(0, sceneCount - 1);

  const info = document.createElement('div');
  info.className = 'round-info';
  info.textContent = `第 ${round} / ${totalRounds} 题`;
  gameArea.appendChild(info);

  const scene = document.createElement('div');
  scene.className = 'find-same-scene';
  scene.style.gridTemplateColumns = `repeat(${cols}, 1fr)`;

  for (let i = 0; i < sceneCount; i++) {
    const cell = document.createElement('div');
    if (i === emptyIndex) {
      cell.className = 'find-same-cell empty';
      cell.dataset.slot = 'true';
      cell.innerHTML = `<span class="hint">${target.emoji}</span>`;
    } else {
      cell.className = 'find-same-cell';
      const pose = poses[randomInt(0, poses.length - 1)];
      cell.innerHTML = `<span style="${pose}">${target.emoji}</span>`;
    }
    scene.appendChild(cell);
  }
  gameArea.appendChild(scene);

  // 选项
  const distractors = shuffle(pool.filter(a => a.id !== target.id)).slice(0, config.optionCount - 1);
  const options = shuffle([target, ...distractors]);

  const optionsDiv = document.createElement('div');
  optionsDiv.className = 'find-same-options';

  options.forEach(animal => {
    const opt = document.createElement('div');
    opt.className = 'find-same-option';
    opt.textContent = animal.emoji;
    opt.dataset.animalId = animal.id;
    setupDrag(opt, target.id);
    optionsDiv.appendChild(opt);
  });

  gameArea.appendChild(optionsDiv);
}

function setupDrag(el, correctId) {
  let startX, startY, origLeft, origTop, isDragging = false;
  const parent = el.parentElement;

  function onStart(e) {
    e.preventDefault();
    isDragging = true;
    el.classList.add('dragging');
    const touch = e.touches ? e.touches[0] : e;
    const rect = el.getBoundingClientRect();
    startX = touch.clientX;
    startY = touch.clientY;
    origLeft = el.offsetLeft;
    origTop = el.offsetTop;
    el.style.position = 'relative';
    el.style.zIndex = '100';
  }

  function onMove(e) {
    if (!isDragging) return;
    e.preventDefault();
    const touch = e.touches ? e.touches[0] : e;
    const dx = touch.clientX - startX;
    const dy = touch.clientY - startY;
    el.style.left = dx + 'px';
    el.style.top = dy + 'px';
  }

  function onEnd(e) {
    if (!isDragging) return;
    isDragging = false;

    // 先检测碰撞（此时元素还在拖拽位置）
    const slot = gameArea.querySelector('[data-slot]');
    let hit = false;
    if (slot) {
      const elRect = el.getBoundingClientRect();
      const slotRect = slot.getBoundingClientRect();
      const overlap = !(elRect.right < slotRect.left || elRect.left > slotRect.right ||
                        elRect.bottom < slotRect.top || elRect.top > slotRect.bottom);
      if (overlap && el.dataset.animalId === correctId) {
        hit = true;
        audio.playSuccess();
        slot.classList.remove('empty');
        slot.classList.add('filled');
        slot.innerHTML = `<span>${el.textContent}</span>`;
        popIn(slot.querySelector('span'));
        el.classList.add('correct');
        el.style.visibility = 'hidden';
        setTimeout(() => nextRound(), 1200);
      } else if (overlap) {
        audio.playTryAgain();
        shake(el);
      }
    }

    // 再重置位置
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
