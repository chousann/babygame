import * as audio from '../../core/audio.js';
import { shake, showCelebration, burstParticles, staggerPopIn } from '../../core/animations.js';
import { shuffle, randomPick } from '../../core/utils.js';
import { getLevelConfig } from '../../core/difficulty.js';
import { renderShell, setGameArea, addStar, addCombo, resetCombo, getStars, getMaxCombo, resetSession } from '../../core/game-shell.js';
import { ANIMALS, LETTERS, LEVEL_CONFIGS } from './data.js';

const shell = document.getElementById('shell');
const gameArea = document.getElementById('game-area');

let currentLevel = 'baby';
let mode = 'emoji'; // 'emoji' | 'letter'
let flippedCards = [];
let matchedCount = 0;
let totalPairs = 0;
let isLocked = false;
let isPreview = false;

document.body.addEventListener('touchstart', () => audio.init(), { once: true });
document.body.addEventListener('click', () => audio.init(), { once: true });

renderShell(shell, {
  title: '🦁 动物配对',
  onDifficultyChange: (level) => {
    currentLevel = level;
    resetSession();
    startGame();
  },
});

setGameArea(gameArea);
startGame();

function getPool() {
  return mode === 'letter' ? LETTERS : ANIMALS;
}

function startGame() {
  const config = getLevelConfig(currentLevel, LEVEL_CONFIGS);
  totalPairs = config.pairs;
  matchedCount = 0;
  flippedCards = [];
  isLocked = false;
  renderCards(config);
}

function renderCards(config) {
  gameArea.innerHTML = '';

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

  const pool = getPool();
  const selected = randomPick(pool, config.pairs);
  const cards = shuffle([...selected, ...selected]);

  const grid = document.createElement('div');
  grid.className = 'animals-grid';
  grid.style.gridTemplateColumns = `repeat(${config.cols}, 1fr)`;

  const cardEls = [];

  cards.forEach((animal, index) => {
    const card = document.createElement('div');
    card.className = 'card';
    card.dataset.id = animal.id;
    card.dataset.index = index;
    card.dataset.name = animal.name;
    card.innerHTML = `
      <div class="card-inner">
        <div class="card-front">${animal.isLetter ? '<span class="letter-item">?</span>' : '❓'}</div>
        <div class="card-back">${animal.isLetter ? `<span class="letter-item">${animal.emoji}</span>` : animal.emoji}</div>
      </div>
    `;

    card.addEventListener('click', () => flipCard(card, config));
    grid.appendChild(card);
    cardEls.push(card);
  });

  gameArea.appendChild(grid);

  // 逐个弹出动画
  staggerPopIn(cardEls, 60);

  // 预览阶段：先翻开所有卡片让幼儿记住位置，再翻回去
  const previewDelay = cardEls.length * 60 + 200;
  const previewTime = config.previewTime || 2000;

  setTimeout(() => {
    isPreview = true;
    // 翻开所有卡片
    cardEls.forEach(card => card.classList.add('flipped'));
    audio.playFlip();

    // 预览时间后翻回去
    setTimeout(() => {
      cardEls.forEach(card => card.classList.remove('flipped'));
      audio.playFlip();
      isPreview = false;
    }, previewTime);
  }, previewDelay);
}

function flipCard(card, config) {
  if (isLocked) return;
  if (isPreview) return;
  if (card.classList.contains('flipped')) return;
  if (card.classList.contains('matched')) return;
  if (flippedCards.length >= 2) return;

  audio.playFlip();
  card.classList.add('flipped');
  flippedCards.push(card);

  if (flippedCards.length === 2) {
    checkMatch(config);
  }
}

function checkMatch(config) {
  isLocked = true;
  const [card1, card2] = flippedCards;

  if (card1.dataset.id === card2.dataset.id) {
    // 匹配成功
    setTimeout(() => {
      audio.playMatch();
      card1.classList.add('matched');
      card2.classList.add('matched');

      // 粒子爆发
      burstParticles(
        card1.getBoundingClientRect().left + 40,
        card1.getBoundingClientRect().top + 50, 8
      );
      burstParticles(
        card2.getBoundingClientRect().left + 40,
        card2.getBoundingClientRect().top + 50, 8
      );

      matchedCount++;
      addStar(currentLevel === 'genius' ? 2 : 1);
      addCombo();

      flippedCards = [];
      isLocked = false;

      if (matchedCount === totalPairs) {
        setTimeout(() => {
          showCelebration(null, () => { resetSession(); startGame(); }, {
            stars: getStars(),
            maxCombo: getMaxCombo(),
          });
        }, 600);
      }
    }, 300);
  } else {
    // 不匹配 — 短暂提示所有未匹配的卡片
    setTimeout(() => {
      audio.playTryAgain();
      shake(card1);
      shake(card2);
      resetCombo();

      // 先翻回这两张错牌
      card1.classList.remove('flipped');
      card2.classList.remove('flipped');

      if (config.showHint) {
        // 宝宝模式：短暂翻开所有未匹配的卡片作为提示
        const unmatchedCards = document.querySelectorAll('.card:not(.matched)');
        setTimeout(() => {
          isPreview = true;
          unmatchedCards.forEach(c => c.classList.add('flipped'));
          audio.playFlip();

          setTimeout(() => {
            unmatchedCards.forEach(c => c.classList.remove('flipped'));
            audio.playFlip();
            isPreview = false;
            flippedCards = [];
            isLocked = false;
          }, 1000);
        }, 300);
      } else {
        flippedCards = [];
        isLocked = false;
      }
    }, 500);
  }
}
