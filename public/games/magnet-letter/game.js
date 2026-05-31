import * as audio from '../../core/audio.js';
import { showCelebration, staggerPopIn, burstParticles, shake } from '../../core/animations.js';
import { shuffle, randomPick } from '../../core/utils.js';
import { getLevelConfig } from '../../core/difficulty.js';
import { renderShell, setGameArea, addStar, addCombo, resetCombo, getStars, getMaxCombo, resetSession } from '../../core/game-shell.js';
import { UPPER, LOWER, LEVEL_CONFIGS } from './data.js';

const shell = document.getElementById('shell');
const gameArea = document.getElementById('game-area');

let currentLevel = 'baby';
let round = 0;
let totalRounds = 0;
let matchedCount = 0;
let totalPairs = 0;

document.body.addEventListener('touchstart', () => audio.init(), { once: true });
document.body.addEventListener('click', () => audio.init(), { once: true });

renderShell(shell, {
  title: '🧲 磁力字母',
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
  matchedCount = 0;
  totalPairs = config.pairs;

  // 题号
  const info = document.createElement('div');
  info.className = 'round-info';
  info.textContent = `第 ${round} / ${totalRounds} 题`;
  gameArea.appendChild(info);

  // 提示
  const hint = document.createElement('div');
  hint.className = 'instruction';
  hint.textContent = '把相同的字母吸到一起！';
  gameArea.appendChild(hint);

  // 游戏场地
  const field = document.createElement('div');
  field.className = 'magnet-field';
  gameArea.appendChild(field);

  // 生成字母对
  const pool = config.mixedCase ? [...UPPER, ...LOWER] : UPPER.slice(0, config.poolSize);
  const selected = randomPick(pool, config.pairs);
  const letters = shuffle([...selected, ...selected]);

  const cardSize = config.pairs <= 3 ? 72 : config.pairs <= 5 ? 64 : 56;

  // 随机散落位置（避免重叠）
  const positions = generatePositions(letters.length, cardSize, field);

  const cardEls = [];

  letters.forEach((letter, i) => {
    const card = document.createElement('div');
    card.className = 'letter-card';
    card.textContent = letter;
    card.dataset.letter = letter.toLowerCase(); // 匹配用（不区分大小写）
    card.dataset.index = i;
    card.style.width = cardSize + 'px';
    card.style.height = cardSize + 'px';
    card.style.fontSize = (cardSize * 0.55) + 'px';
    card.style.left = positions[i].x + 'px';
    card.style.top = positions[i].y + 'px';
    card.dataset.origLeft = positions[i].x;
    card.dataset.origTop = positions[i].y;

    setupDrag(card, field, config);
    field.appendChild(card);
    cardEls.push(card);
  });

  staggerPopIn(cardEls, 60);
}

// 生成不重叠的随机位置
function generatePositions(count, cardSize, field) {
  // 使用实际场地尺寸
  const rect = field.getBoundingClientRect();
  const fieldW = rect.width || window.innerWidth;
  const fieldH = rect.height || (window.innerHeight - 200);
  const margin = 10;
  const positions = [];
  const maxAttempts = 100;

  for (let i = 0; i < count; i++) {
    let bestPos = null;
    let bestMinDist = -1;

    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      const x = margin + Math.random() * (fieldW - cardSize - margin * 2);
      const y = margin + Math.random() * (fieldH - cardSize - margin * 2);

      let minDist = Infinity;
      for (const p of positions) {
        const dx = x - p.x;
        const dy = y - p.y;
        minDist = Math.min(minDist, Math.sqrt(dx * dx + dy * dy));
      }

      if (minDist > bestMinDist) {
        bestMinDist = minDist;
        bestPos = { x, y };
      }

      // 如果已经有足够间距就提前结束
      if (minDist >= cardSize * 1.2) break;
    }

    positions.push(bestPos);
  }
  return positions;
}

function setupDrag(el, field, config) {
  let startX, startY, isDragging = false;
  let origLeft, origTop;

  function onStart(e) {
    if (el.classList.contains('matched')) return;
    e.preventDefault();
    isDragging = true;
    origLeft = parseFloat(el.dataset.origLeft);
    origTop = parseFloat(el.dataset.origTop);
    startX = (e.touches ? e.touches[0] : e).clientX;
    startY = (e.touches ? e.touches[0] : e).clientY;
    el.classList.add('dragging');
    el.style.zIndex = '100';
    el.style.transition = 'none';
    audio.playPop();
  }

  function onMove(e) {
    if (!isDragging) return;
    e.preventDefault();
    const touch = e.touches ? e.touches[0] : e;
    const dx = touch.clientX - startX;
    const dy = touch.clientY - startY;

    el.style.left = (origLeft + dx) + 'px';
    el.style.top = (origTop + dy) + 'px';

    // 获取拖拽字母中心
    const elRect = el.getBoundingClientRect();
    const cx = elRect.left + elRect.width / 2;
    const cy = elRect.top + elRect.height / 2;

    // 遍历所有未配对卡片，计算磁力/排斥
    const cards = field.querySelectorAll('.letter-card:not(.matched)');
    cards.forEach(card => {
      if (card === el) return;

      const cardRect = card.getBoundingClientRect();
      const cardCx = cardRect.left + cardRect.width / 2;
      const cardCy = cardRect.top + cardRect.height / 2;
      const dist = Math.sqrt((cx - cardCx) ** 2 + (cy - cardCy) ** 2);

      const sameLetter = card.dataset.letter === el.dataset.letter;

      // 清除旧状态
      card.classList.remove('magnet-pull', 'magnet-repel');
      card.style.transform = '';

      if (sameLetter && dist < config.magnetRange) {
        // 相同字母 → 吸引：真正改变位置拉向拖拽字母
        card.classList.add('magnet-pull');
        const pullStrength = 1 - dist / config.magnetRange;
        const pullDist = pullStrength * 15; // 每帧拉移量
        const angle = Math.atan2(cy - cardCy, cx - cardCx);
        const curLeft = parseFloat(card.style.left) || parseFloat(card.dataset.origLeft);
        const curTop = parseFloat(card.style.top) || parseFloat(card.dataset.origTop);
        const newLeft = curLeft + Math.cos(angle) * pullDist;
        const newTop = curTop + Math.sin(angle) * pullDist;
        card.style.transition = 'left 0.1s, top 0.1s';
        card.style.left = newLeft + 'px';
        card.style.top = newTop + 'px';
        card.dataset.origLeft = newLeft;
        card.dataset.origTop = newTop;
        card.style.transform = `scale(${1 + pullStrength * 0.15})`;

        // 距离足够近 → 自动吸附合并
        if (dist <= 35) {
          isDragging = false;
          el.classList.remove('dragging');
          // 清除所有磁力状态
          field.querySelectorAll('.letter-card').forEach(c => {
            c.classList.remove('magnet-pull', 'magnet-repel');
            c.style.transform = '';
            c.style.transition = '';
          });
          mergeLetters(el, card);
          return;
        }
      } else if (!sameLetter && dist < config.repelRange) {
        // 不同字母 → 排斥：真正改变位置
        card.classList.add('magnet-repel');
        const repelStrength = 1 - dist / config.repelRange;
        const repelDist = repelStrength * 60;
        const angle = Math.atan2(cardCy - cy, cardCx - cx);
        // 更新卡片的实际 left/top，永久推到新位置
        const curLeft = parseFloat(card.style.left) || parseFloat(card.dataset.origLeft);
        const curTop = parseFloat(card.style.top) || parseFloat(card.dataset.origTop);
        const newLeft = curLeft + Math.cos(angle) * repelDist * 0.3; // 每帧推移一部分
        const newTop = curTop + Math.sin(angle) * repelDist * 0.3;
        card.style.transition = 'left 0.1s, top 0.1s';
        card.style.left = newLeft + 'px';
        card.style.top = newTop + 'px';
        card.dataset.origLeft = newLeft;
        card.dataset.origTop = newTop;
      }
    });
  }

  function onEnd() {
    if (!isDragging) return;
    isDragging = false;
    el.classList.remove('dragging');
    el.style.transition = '';

    // 清除所有磁力/排斥状态
    field.querySelectorAll('.letter-card').forEach(card => {
      card.classList.remove('magnet-pull', 'magnet-repel');
      card.style.transform = '';
    });

    // 找最近的同字母目标
    const elRect = el.getBoundingClientRect();
    const cx = elRect.left + elRect.width / 2;
    const cy = elRect.top + elRect.height / 2;

    let closestCard = null;
    let closestDist = Infinity;

    field.querySelectorAll('.letter-card:not(.matched)').forEach(card => {
      if (card === el) return;
      if (card.dataset.letter !== el.dataset.letter) return;
      const cardRect = card.getBoundingClientRect();
      const cardCx = cardRect.left + cardRect.width / 2;
      const cardCy = cardRect.top + cardRect.height / 2;
      const dist = Math.sqrt((cx - cardCx) ** 2 + (cy - cardCy) ** 2);
      if (dist < closestDist) {
        closestDist = dist;
        closestCard = card;
      }
    });

    if (closestCard && closestDist <= config.magnetRange) {
      // 吸附合并！
      mergeLetters(el, closestCard);
    } else {
      // 弹回原位
      el.style.left = origLeft + 'px';
      el.style.top = origTop + 'px';
      el.style.zIndex = '';
      audio.playTryAgain();
      resetCombo();
    }
  }

  el.addEventListener('mousedown', onStart);
  document.addEventListener('mousemove', onMove);
  document.addEventListener('mouseup', onEnd);
  el.addEventListener('touchstart', onStart, { passive: false });
  document.addEventListener('touchmove', onMove, { passive: false });
  document.addEventListener('touchend', onEnd);
}

function mergeLetters(el1, el2) {
  // 计算中间点
  const r1 = el1.getBoundingClientRect();
  const r2 = el2.getBoundingClientRect();
  const midX = (r1.left + r1.width / 2 + r2.left + r2.width / 2) / 2;
  const midY = (r1.top + r1.height / 2 + r2.top + r2.height / 2) / 2;

  // 两字母飞向中间
  el1.classList.add('merging');
  el2.classList.add('merging');

  // 飞向中间
  const fieldRect = gameArea.querySelector('.magnet-field').getBoundingClientRect();
  const targetLeft = midX - fieldRect.left - parseFloat(el1.style.width) / 2;
  const targetTop = midY - fieldRect.top - parseFloat(el1.style.height) / 2;

  el1.style.transition = 'all 0.25s cubic-bezier(0.34, 1.56, 0.64, 1)';
  el2.style.transition = 'all 0.25s cubic-bezier(0.34, 1.56, 0.64, 1)';
  el1.style.left = targetLeft + 'px';
  el1.style.top = targetTop + 'px';
  el2.style.left = targetLeft + 'px';
  el2.style.top = targetTop + 'px';

  setTimeout(() => {
    // 消失动画
    el1.style.transform = 'scale(0)';
    el2.style.transform = 'scale(0)';

    // 粒子爆发
    burstParticles(midX, midY, 16);

    audio.playMatch();
    addStar(currentLevel === 'genius' ? 2 : 1);
    addCombo();

    setTimeout(() => {
      el1.classList.add('matched');
      el2.classList.add('matched');
      el1.style.display = 'none';
      el2.style.display = 'none';

      matchedCount++;
      if (matchedCount === totalPairs) {
        setTimeout(() => nextRound(), 400);
      }
    }, 300);
  }, 250);
}
