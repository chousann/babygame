import * as audio from '../../core/audio.js';
import { shake, showCelebration, vanish, burstParticles, staggerPopIn } from '../../core/animations.js';
import { shuffle, randomInt, randomChoice } from '../../core/utils.js';
import { getLevelConfig } from '../../core/difficulty.js';
import { renderShell, setGameArea, addStar, addCombo, resetCombo, getStars, getMaxCombo, resetSession } from '../../core/game-shell.js';
import { ANIMAL_GROUPS, SUBTLE_DIFFS, LETTER_GROUPS, LETTER_SUBTLE_DIFFS, LEVEL_CONFIGS } from './data.js';

const shell = document.getElementById('shell');
const gameArea = document.getElementById('game-area');

let currentLevel = 'baby';
let mode = 'emoji'; // 'emoji' | 'letter'
let round = 0;
let totalRounds = 0;

document.body.addEventListener('touchstart', () => audio.init(), { once: true });
document.body.addEventListener('click', () => audio.init(), { once: true });

renderShell(shell, {
  title: '🕵️ 找不同',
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

  const info = document.createElement('div');
  info.className = 'round-info';
  info.textContent = `第 ${round} / ${totalRounds} 题`;
  gameArea.appendChild(info);

  const instruction = document.createElement('div');
  instruction.className = 'instruction';
  instruction.textContent = '找到不同的那个！';
  gameArea.appendChild(instruction);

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

  let mainEmoji, diffEmoji;
  const isLetterMode = mode === 'letter';

  if (isLetterMode) {
    if (config.subtle && Math.random() > 0.4) {
      const pair = randomChoice(LETTER_SUBTLE_DIFFS);
      mainEmoji = pair.main;
      diffEmoji = pair.diff;
    } else {
      const group = randomChoice(LETTER_GROUPS);
      mainEmoji = group.main;
      diffEmoji = randomChoice(group.diffs);
    }
  } else if (config.subtle && Math.random() > 0.4) {
    const pair = randomChoice(SUBTLE_DIFFS);
    mainEmoji = pair.main;
    diffEmoji = pair.diff;
  } else {
    const group = randomChoice(ANIMAL_GROUPS);
    mainEmoji = group.main;
    diffEmoji = randomChoice(group.diffs);
  }

  const total = config.gridCols * config.gridRows;
  const diffIndex = randomInt(0, total - 1);

  const grid = document.createElement('div');
  grid.className = 'find-diff-grid';
  grid.style.gridTemplateColumns = `repeat(${config.gridCols}, 1fr)`;

  const animEls = [];

  for (let i = 0; i < total; i++) {
    const cell = document.createElement('div');
    cell.className = 'find-diff-cell' + (isLetterMode ? ' letter-item' : '');
    const isDiff = i === diffIndex;
    cell.textContent = isDiff ? diffEmoji : mainEmoji;

    cell.addEventListener('click', () => {
      if (cell.dataset.done) return;
      if (isDiff) {
        cell.dataset.done = 'true';
        cell.classList.add('correct');

        // 爆炸粒子
        const rect = cell.getBoundingClientRect();
        burstParticles(rect.left + rect.width / 2, rect.top + rect.height / 2, 16);

        audio.playSuccess();
        addStar(currentLevel === 'genius' ? 2 : 1);
        addCombo();

        vanish(cell).then(() => {
          setTimeout(() => nextRound(), 500);
        });
      } else {
        audio.playTryAgain();
        shake(cell);
        resetCombo();
      }
    });

    grid.appendChild(cell);
    animEls.push(cell);
  }

  gameArea.appendChild(grid);

  // 逐个弹出
  staggerPopIn(animEls, 60);

  // 宝宝模式提示：3秒后不同的动物轻微晃动
  if (currentLevel === 'baby') {
    setTimeout(() => {
      const diffCell = grid.children[diffIndex];
      if (diffCell && !diffCell.dataset.done) {
        shake(diffCell);
      }
    }, 3000);
  }
}
