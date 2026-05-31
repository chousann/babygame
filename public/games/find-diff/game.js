import * as audio from '../../core/audio.js';
import { shake, showCelebration, vanish } from '../../core/animations.js';
import { shuffle, randomInt, randomChoice } from '../../core/utils.js';
import { getLevelConfig } from '../../core/difficulty.js';
import { renderShell } from '../../core/game-shell.js';
import { ANIMAL_GROUPS, SUBTLE_DIFFS, LEVEL_CONFIGS } from './data.js';

const shell = document.getElementById('shell');
const gameArea = document.getElementById('game-area');

let currentLevel = 'baby';
let round = 0;
let totalRounds = 0;

document.body.addEventListener('touchstart', () => audio.init(), { once: true });
document.body.addEventListener('click', () => audio.init(), { once: true });

renderShell(shell, {
  title: '🕵️ 找不同',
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

  const instruction = document.createElement('div');
  instruction.className = 'instruction';
  instruction.textContent = '找到不同的那个！';
  gameArea.appendChild(instruction);

  // 选择动物组
  let mainEmoji, diffEmoji;
  if (config.subtle && Math.random() > 0.4) {
    // 细微差异模式
    const pair = randomChoice(SUBTLE_DIFFS);
    mainEmoji = pair.main;
    diffEmoji = pair.diff;
  } else {
    const group = randomChoice(ANIMAL_GROUPS);
    mainEmoji = group.main;
    diffEmoji = randomChoice(group.diffs);
  }

  // 随机放置不同的动物
  const total = config.gridCols * config.gridRows;
  const diffIndex = randomInt(0, total - 1);

  const grid = document.createElement('div');
  grid.className = 'find-diff-grid';
  grid.style.gridTemplateColumns = `repeat(${config.gridCols}, 1fr)`;

  for (let i = 0; i < total; i++) {
    const cell = document.createElement('div');
    cell.className = 'find-diff-cell';
    const isDiff = i === diffIndex;
    cell.textContent = isDiff ? diffEmoji : mainEmoji;

    cell.addEventListener('click', () => {
      if (cell.dataset.done) return;
      if (isDiff) {
        cell.dataset.done = 'true';
        cell.classList.add('correct');
        audio.playSuccess();
        vanish(cell).then(() => {
          setTimeout(() => nextRound(), 500);
        });
      } else {
        audio.playTryAgain();
        shake(cell);
      }
    });

    grid.appendChild(cell);
  }

  gameArea.appendChild(grid);
}
