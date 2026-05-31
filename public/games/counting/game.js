import * as audio from '../../core/audio.js';
import { showCelebration, bounce } from '../../core/animations.js';
import { shuffle, randomInt, randomChoice, randomPick } from '../../core/utils.js';
import { getLevelConfig } from '../../core/difficulty.js';
import { renderShell } from '../../core/game-shell.js';
import { COUNTING_OBJECTS, ENCOURAGEMENTS, LEVEL_CONFIGS } from './data.js';

const shell = document.getElementById('shell');
const gameArea = document.getElementById('game-area');

let currentLevel = 'baby';
let round = 0;
let totalRounds = 0;

document.body.addEventListener('touchstart', () => audio.init(), { once: true });
document.body.addEventListener('click', () => audio.init(), { once: true });

renderShell(shell, {
  title: '🔢 数数游戏',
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

  // 选目标数量
  const targetNumber = randomInt(1, config.maxNumber);

  // 选 emoji
  const mainEmoji = randomChoice(COUNTING_OBJECTS);

  // 小天才模式：混合emoji，数指定种类
  let targetEmoji = mainEmoji;
  let items = [];
  if (config.mixedEmoji && targetNumber >= 2) {
    const otherEmojis = COUNTING_OBJECTS.filter(e => e !== mainEmoji);
    const distractor = randomChoice(otherEmojis);
    const distractorCount = randomInt(1, Math.min(3, targetNumber));
    items = Array(targetNumber).fill(mainEmoji);
    items.push(...Array(distractorCount).fill(distractor));
    items = shuffle(items);

    const targetInfo = document.createElement('div');
    targetInfo.className = 'target-emoji';
    targetInfo.textContent = `数一数有几个 ${mainEmoji} ？`;
    gameArea.appendChild(targetInfo);
  } else {
    items = Array(targetNumber).fill(mainEmoji);

    const question = document.createElement('div');
    question.className = 'counting-question';
    question.textContent = '数一数，有几个？';
    gameArea.appendChild(question);
  }

  // 显示物品
  const display = document.createElement('div');
  display.className = config.scattered ? 'counting-display' : 'counting-row';
  gameArea.appendChild(display);

  if (config.scattered) {
    // 随机散落
    items.forEach((emoji, i) => {
      const item = document.createElement('div');
      item.className = 'counting-item';
      item.textContent = emoji;
      item.style.left = randomInt(10, 75) + '%';
      item.style.top = randomInt(10, 65) + '%';
      display.appendChild(item);
      setTimeout(() => {
        item.classList.add('show');
        audio.playCount();
      }, i * 300 + 200);
    });
  } else {
    // 整齐排列
    items.forEach((emoji, i) => {
      const item = document.createElement('div');
      item.className = 'counting-item';
      item.textContent = emoji;
      display.appendChild(item);
      setTimeout(() => {
        item.classList.add('show');
        audio.playCount();
      }, i * 300 + 200);
    });
  }

  // 生成选项（正确答案 + 干扰项）
  const options = generateOptions(targetNumber, config.maxNumber, config.optionCount);

  const buttonsDiv = document.createElement('div');
  buttonsDiv.className = 'number-buttons';

  // 延迟显示按钮（等emoji全部弹出后）
  setTimeout(() => {
    options.forEach(num => {
      const btn = document.createElement('button');
      btn.className = 'number-btn';
      btn.textContent = num;
      btn.addEventListener('click', () => {
        if (num === targetNumber) {
          btn.classList.add('correct');
          audio.playSuccess();
          const msg = randomChoice(ENCOURAGEMENTS);
          setTimeout(() => nextRound(), 800);
        } else {
          audio.playTryAgain();
          bounce(btn);
          btn.style.borderColor = 'var(--color-primary)';
          setTimeout(() => btn.style.borderColor = '', 500);
        }
      });
      buttonsDiv.appendChild(btn);
    });
  }, items.length * 300 + 500);

  gameArea.appendChild(buttonsDiv);
}

function generateOptions(correct, maxNum, count) {
  const set = new Set([correct]);
  while (set.size < count) {
    const n = randomInt(1, maxNum);
    set.add(n);
  }
  return shuffle([...set]);
}
