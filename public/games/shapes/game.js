import * as audio from '../../core/audio.js';
import { shake, showCelebration, popIn } from '../../core/animations.js';
import { shuffle, randomInt, randomChoice, randomPick } from '../../core/utils.js';
import { getLevelConfig } from '../../core/difficulty.js';
import { renderShell } from '../../core/game-shell.js';
import { SHAPES, COLORS, LEVEL_CONFIGS } from './data.js';

const shell = document.getElementById('shell');
const gameArea = document.getElementById('game-area');

let currentLevel = 'baby';
let round = 0;
let totalRounds = 0;

document.body.addEventListener('touchstart', () => audio.init(), { once: true });
document.body.addEventListener('click', () => audio.init(), { once: true });

renderShell(shell, {
  title: '🔷 形状认知',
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

  const info = document.createElement('div');
  info.className = 'round-info';
  info.textContent = `第 ${round} / ${totalRounds} 题`;
  gameArea.appendChild(info);

  // 小天才组合题：同时匹配颜色和形状
  if (config.combined && Math.random() > 0.5) {
    renderCombinedRound(config);
    return;
  }

  // 随机选择形状题或颜色题
  if (Math.random() > 0.5) {
    renderShapeRound(config);
  } else {
    renderColorRound(config);
  }
}

function renderShapeRound(config) {
  const question = document.createElement('div');
  question.className = 'shapes-question';
  question.textContent = '找到相同的形状！';
  gameArea.appendChild(question);

  const shapePool = SHAPES.slice(0, config.shapeCount);
  const target = randomChoice(shapePool);
  const options = [target, ...randomPick(shapePool.filter(s => s.id !== target.id), config.optionCount - 1)];
  const shuffled = shuffle(options);

  // 显示目标
  const targetDiv = document.createElement('div');
  targetDiv.className = 'shapes-target';
  targetDiv.innerHTML = `
    <div class="target-shape">
      <div class="shape-item" style="width:70px;height:70px;background:${target.color};${target.css}"></div>
      <span class="target-label">${target.name}</span>
    </div>
  `;
  gameArea.appendChild(targetDiv);

  if (config.mode === 'click') {
    renderClickOptions(shuffled, target, 'shape');
  } else {
    renderDragOptions(shuffled, target, 'shape');
  }
}

function renderColorRound(config) {
  const question = document.createElement('div');
  question.className = 'shapes-question';
  question.textContent = '找到相同的颜色！';
  gameArea.appendChild(question);

  const colorPool = COLORS.slice(0, config.colorCount);
  const target = randomChoice(colorPool);
  const options = [target, ...randomPick(colorPool.filter(c => c.id !== target.id), config.optionCount - 1)];
  const shuffled = shuffle(options);

  // 显示目标颜色
  const targetDiv = document.createElement('div');
  targetDiv.className = 'shapes-target';
  targetDiv.innerHTML = `
    <div class="target-shape" style="border:4px dashed ${target.hex};">
      <div style="width:60px;height:60px;border-radius:50%;background:${target.hex};"></div>
      <span class="target-label">${target.name}</span>
    </div>
  `;
  gameArea.appendChild(targetDiv);

  const optionsDiv = document.createElement('div');
  optionsDiv.className = 'color-options';

  shuffled.forEach(color => {
    const btn = document.createElement('button');
    btn.className = 'color-btn';
    btn.style.background = color.hex;
    btn.addEventListener('click', () => {
      if (color.id === target.id) {
        btn.classList.add('correct');
        audio.playSuccess();
        setTimeout(() => nextRound(), 800);
      } else {
        audio.playTryAgain();
        shake(btn);
      }
    });
    optionsDiv.appendChild(btn);
  });

  gameArea.appendChild(optionsDiv);
}

function renderCombinedRound(config) {
  const question = document.createElement('div');
  question.className = 'shapes-question';

  const shapePool = SHAPES.slice(0, config.shapeCount);
  const colorPool = COLORS.slice(0, config.colorCount);
  const targetShape = randomChoice(shapePool);
  const targetColor = randomChoice(colorPool);

  question.textContent = `找到${targetColor.name}的${targetShape.name}！`;
  gameArea.appendChild(question);

  // 显示目标（半透明提示）
  const targetDiv = document.createElement('div');
  targetDiv.className = 'shapes-target';
  targetDiv.innerHTML = `
    <div class="target-shape" style="border:4px dashed ${targetColor.hex};">
      <div style="width:70px;height:70px;background:${targetColor.hex};${targetShape.css};opacity:0.3;"></div>
      <span class="target-label">${targetColor.name}${targetShape.name}</span>
    </div>
  `;
  gameArea.appendChild(targetDiv);

  // 生成干扰项（形状或颜色不同）
  const correctCombo = { shape: targetShape, color: targetColor };
  const options = [correctCombo];

  while (options.length < config.optionCount) {
    const s = randomChoice(shapePool);
    const c = randomChoice(colorPool);
    const isDuplicate = options.some(o => o.shape.id === s.id && o.color.id === c.id);
    if (!isDuplicate && (s.id !== targetShape.id || c.id !== targetColor.id)) {
      options.push({ shape: s, color: c });
    }
  }

  const shuffled = shuffle(options);

  if (config.mode === 'click') {
    renderClickOptions(shuffled, correctCombo, 'combined');
  } else {
    renderDragOptions(shuffled, correctCombo, 'combined');
  }
}

function renderClickOptions(items, target, type) {
  const optionsDiv = document.createElement('div');
  optionsDiv.className = 'shapes-options';

  items.forEach(item => {
    const opt = document.createElement('div');
    opt.className = 'shape-item';

    if (type === 'combined') {
      opt.innerHTML = `<div style="width:60px;height:60px;background:${item.color.hex};${item.shape.css}"></div>`;
    } else {
      opt.innerHTML = `<div style="width:60px;height:60px;background:${item.color};${item.css}"></div>`;
    }

    const isCorrect = type === 'combined'
      ? item.shape.id === target.shape.id && item.color.id === target.color.id
      : item.id === target.id;

    opt.addEventListener('click', () => {
      if (isCorrect) {
        opt.classList.add('correct');
        audio.playSuccess();
        setTimeout(() => nextRound(), 800);
      } else {
        audio.playTryAgain();
        shake(opt);
      }
    });

    optionsDiv.appendChild(opt);
  });

  gameArea.appendChild(optionsDiv);
}

function renderDragOptions(items, target, type) {
  const optionsDiv = document.createElement('div');
  optionsDiv.className = 'shapes-options';
  const slot = gameArea.querySelector('.target-shape');

  items.forEach(item => {
    const opt = document.createElement('div');
    opt.className = 'shape-item';

    if (type === 'combined') {
      opt.innerHTML = `<div style="width:60px;height:60px;background:${item.color.hex};${item.shape.css}"></div>`;
    } else {
      opt.innerHTML = `<div style="width:60px;height:60px;background:${item.color};${item.css}"></div>`;
    }

    const isCorrect = type === 'combined'
      ? item.shape.id === target.shape.id && item.color.id === target.color.id
      : item.id === target.id;

    opt.dataset.correct = isCorrect;
    setupDrag(opt, slot, isCorrect);
    optionsDiv.appendChild(opt);
  });

  gameArea.appendChild(optionsDiv);
}

function setupDrag(el, slot, isCorrect) {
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

  function onEnd() {
    if (!isDragging) return;
    isDragging = false;
    el.classList.remove('dragging');
    el.style.position = '';
    el.style.left = '';
    el.style.top = '';
    el.style.zIndex = '';

    if (!slot) return;
    const elRect = el.getBoundingClientRect();
    const slotRect = slot.getBoundingClientRect();
    const overlap = !(elRect.right < slotRect.left || elRect.left > slotRect.right ||
                      elRect.bottom < slotRect.top || elRect.top > slotRect.bottom);

    if (overlap) {
      if (isCorrect) {
        el.classList.add('correct');
        audio.playSuccess();
        setTimeout(() => nextRound(), 800);
      } else {
        audio.playTryAgain();
        shake(el);
      }
    }
  }

  el.addEventListener('mousedown', onStart);
  document.addEventListener('mousemove', onMove);
  document.addEventListener('mouseup', onEnd);
  el.addEventListener('touchstart', onStart, { passive: false });
  document.addEventListener('touchmove', onMove, { passive: false });
  document.addEventListener('touchend', onEnd);
}
