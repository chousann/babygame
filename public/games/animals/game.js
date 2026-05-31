import * as audio from '../../core/audio.js';
import { shake, showCelebration } from '../../core/animations.js';
import { shuffle, randomPick } from '../../core/utils.js';
import { getLevelConfig } from '../../core/difficulty.js';
import { renderShell } from '../../core/game-shell.js';
import { ANIMALS, LEVEL_CONFIGS } from './data.js';

const shell = document.getElementById('shell');
const gameArea = document.getElementById('game-area');

let currentLevel = 'baby';
let flippedCards = [];
let matchedCount = 0;
let totalPairs = 0;
let isLocked = false;

document.body.addEventListener('touchstart', () => audio.init(), { once: true });
document.body.addEventListener('click', () => audio.init(), { once: true });

renderShell(shell, {
  title: '🦁 动物配对',
  onDifficultyChange: (level) => {
    currentLevel = level;
    startGame();
  },
});

startGame();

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

  const selected = randomPick(ANIMALS, config.pairs);
  const cards = shuffle([...selected, ...selected]);

  const grid = document.createElement('div');
  grid.className = 'animals-grid';
  grid.style.gridTemplateColumns = `repeat(${config.cols}, 1fr)`;

  cards.forEach((animal, index) => {
    const card = document.createElement('div');
    card.className = 'card';
    card.dataset.id = animal.id;
    card.dataset.index = index;
    card.innerHTML = `
      <div class="card-inner">
        <div class="card-front">❓</div>
        <div class="card-back">${animal.emoji}</div>
      </div>
    `;

    card.addEventListener('click', () => flipCard(card, config));
    grid.appendChild(card);
  });

  gameArea.appendChild(grid);
}

function flipCard(card, config) {
  if (isLocked) return;
  if (card.classList.contains('flipped')) return;
  if (card.classList.contains('matched')) return;
  if (flippedCards.length >= 2) return;

  audio.playPop();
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
      matchedCount++;
      flippedCards = [];
      isLocked = false;

      if (matchedCount === totalPairs) {
        setTimeout(() => {
          showCelebration(null, () => startGame());
        }, 600);
      }
    }, 300);
  } else {
    // 不匹配
    setTimeout(() => {
      audio.playTryAgain();
      shake(card1);
      shake(card2);

      // 宝宝模式：翻错后短暂提示全部卡片
      if (config.showHint) {
        flashAllCards(config);
      }

      setTimeout(() => {
        card1.classList.remove('flipped');
        card2.classList.remove('flipped');
        flippedCards = [];
        isLocked = false;
      }, config.flipWait);
    }, 500);
  }
}

function flashAllCards(config) {
  const allCards = gameArea.querySelectorAll('.card:not(.matched)');
  allCards.forEach(c => c.classList.add('flipped'));
  setTimeout(() => {
    allCards.forEach(c => {
      if (!flippedCards.includes(c)) {
        c.classList.remove('flipped');
      }
    });
  }, 600);
}
