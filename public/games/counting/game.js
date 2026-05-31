import * as audio from '../../core/audio.js';
import { showCelebration, bounce, burstParticles, staggerPopIn } from '../../core/animations.js';
import { shuffle, randomInt, randomChoice, randomPick } from '../../core/utils.js';
import { getLevelConfig } from '../../core/difficulty.js';
import { renderShell, setGameArea, addStar, addCombo, resetCombo, getStars, getMaxCombo, resetSession } from '../../core/game-shell.js';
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

  const targetNumber = randomInt(1, config.maxNumber);
  const mainEmoji = randomChoice(COUNTING_OBJECTS);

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

  // 显示物品区域
  const display = document.createElement('div');
  display.className = config.scattered ? 'counting-display' : 'counting-row';
  display.id = 'counting-display';
  gameArea.appendChild(display);

  // 数字标签（逐个浮现）
  const numberLine = document.createElement('div');
  numberLine.className = 'number-line';
  numberLine.id = 'number-line';
  gameArea.appendChild(numberLine);

  // 逐个弹出 emoji + 对应数字
  let shownItems = [];
  items.forEach((emoji, i) => {
    setTimeout(() => {
      const item = document.createElement('div');
      item.className = 'counting-item';
      item.textContent = emoji;
      display.appendChild(item);

      requestAnimationFrame(() => {
        item.classList.add('show');
        audio.playCount();
        bounce(item);
      });

      // 浮现对应数字
      const numLabel = document.createElement('span');
      numLabel.className = 'count-number';
      numLabel.textContent = i + 1;
      numberLine.appendChild(numLabel);
      requestAnimationFrame(() => numLabel.classList.add('show'));

      shownItems.push(item);

      // 最后一个弹出时
      if (i === items.length - 1) {
        setTimeout(() => audio.playCheer(), 200);
      }
    }, i * 350 + 200);
  });

  // 生成选项
  const options = generateOptions(targetNumber, config.maxNumber, config.optionCount);
  const buttonsDiv = document.createElement('div');
  buttonsDiv.className = 'number-buttons';

  const showDelay = items.length * 350 + 600;

  setTimeout(() => {
    const btnEls = [];
    options.forEach(num => {
      const btn = document.createElement('button');
      btn.className = 'number-btn';
      btn.textContent = num;
      btn.addEventListener('click', () => {
        if (btn.dataset.done) return;
        if (num === targetNumber) {
          btn.dataset.done = 'true';
          btn.classList.add('correct');
          audio.playSuccess();
          const rect = btn.getBoundingClientRect();
          burstParticles(rect.left + 35, rect.top + 35, 12);

          // 所有 emoji 跳跃
          shownItems.forEach((item, idx) => {
            setTimeout(() => bounce(item), idx * 50);
          });

          addStar(currentLevel === 'genius' ? 2 : 1);
          addCombo();
          setTimeout(() => nextRound(), 1000);
        } else {
          audio.playTryAgain();
          bounce(btn);
          btn.style.borderColor = 'var(--color-primary)';
          setTimeout(() => btn.style.borderColor = '', 500);
          resetCombo();
        }
      });
      buttonsDiv.appendChild(btn);
      btnEls.push(btn);
    });
    staggerPopIn(btnEls, 60);
  }, showDelay);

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
