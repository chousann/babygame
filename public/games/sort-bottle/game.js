import * as audio from '../../core/audio.js';
import { showCelebration, staggerPopIn, burstParticles, shake, bounce, starTrail } from '../../core/animations.js';
import { shuffle, randomPick } from '../../core/utils.js';
import { getLevelConfig } from '../../core/difficulty.js';
import { renderShell, setGameArea, addStar, addCombo, resetCombo, getStars, getMaxCombo, resetSession } from '../../core/game-shell.js';
import { CATEGORIES, LETTER_CATEGORIES, LEVEL_CONFIGS } from './data.js';

const shell = document.getElementById('shell');
const gameArea = document.getElementById('game-area');

let currentLevel = 'baby';
let mode = 'emoji'; // 'emoji' | 'letter'
let round = 0;
let totalRounds = 0;
let sortedCount = 0;
let totalItems = 0;

// 当前回合的瓶子元素引用（供拖拽判断使用）
let currentBottleEls = [];
// 分割线 Y 坐标引用
let dividerY = 0;

document.body.addEventListener('touchstart', () => audio.init(), { once: true });
document.body.addEventListener('click', () => audio.init(), { once: true });

renderShell(shell, {
  title: '🐟 归类装瓶',
  onDifficultyChange: (level) => {
    currentLevel = level;
    resetSession();
    startGame();
  },
});

setGameArea(gameArea);
startGame();

function getCategories() {
  return mode === 'letter' ? LETTER_CATEGORIES : CATEGORIES;
}

function startGame() {
  const config = getLevelConfig(currentLevel, LEVEL_CONFIGS);
  round = 0;
  totalRounds = config.totalRounds;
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
  currentBottleEls = [];

  // 顶部信息栏
  const topBar = document.createElement('div');
  topBar.className = 'round-top-bar';

  const info = document.createElement('div');
  info.className = 'round-info';
  info.textContent = `第 ${round} / ${totalRounds} 题`;
  topBar.appendChild(info);

  // 模式切换按钮
  const modeBtn = document.createElement('button');
  modeBtn.className = 'mode-toggle';
  modeBtn.textContent = mode === 'emoji' ? '🔤 字母' : '🍎 物品';
  modeBtn.addEventListener('click', () => {
    mode = mode === 'emoji' ? 'letter' : 'emoji';
    audio.playClick();
    resetSession();
    startGame();
  });
  topBar.appendChild(modeBtn);

  gameArea.appendChild(topBar);

  const instruction = document.createElement('div');
  instruction.className = 'instruction';
  instruction.textContent = mode === 'letter' ? '把字母放到正确的鱼缸里！' : '把物品拖到虚线以下松开！';
  gameArea.appendChild(instruction);

  // 选分类和物品
  const cats = randomPick(getCategories(), config.categories);
  const allItems = [];

  if (mode === 'letter') {
    // 字母模式：精确匹配，每个字母生成 itemsPerCat 份
    cats.forEach(cat => {
      for (let i = 0; i < config.itemsPerCat; i++) {
        allItems.push({ text: cat.items[0], categoryId: cat.id, isLetter: true });
      }
    });
  } else {
    // 物品模式：从每个分类中随机挑选
    cats.forEach(cat => {
      const picks = randomPick(cat.items, config.itemsPerCat);
      picks.forEach(item => {
        allItems.push({ text: item, categoryId: cat.id, isLetter: false });
      });
    });
  }
  const shuffledItems = shuffle(allItems);
  totalItems = shuffledItems.length;
  sortedCount = 0;

  // 物品悬浮区
  const tray = document.createElement('div');
  tray.className = 'items-tray';
  const itemEls = [];

  shuffledItems.forEach(item => {
    const el = document.createElement('div');
    el.className = 'sort-item' + (item.isLetter ? ' letter-item' : '');
    el.textContent = item.text;
    el.dataset.categoryId = item.categoryId;
    setupDrag(el);
    tray.appendChild(el);
    itemEls.push(el);
  });

  gameArea.appendChild(tray);

  // 虚线分割线（紧贴物品下方）
  const divider = document.createElement('div');
  divider.className = 'drop-divider';

  const hint = document.createElement('span');
  hint.className = 'drop-hint';
  hint.textContent = '拖到线以下松开 ↓';
  divider.appendChild(hint);

  gameArea.appendChild(divider);

  // 留白间隔
  const spacer = document.createElement('div');
  spacer.className = 'spacer';
  gameArea.appendChild(spacer);

  // 鱼缸区
  const bottlesArea = document.createElement('div');
  bottlesArea.className = 'bottles-area';

  cats.forEach(cat => {
    const bottle = document.createElement('div');
    bottle.className = 'bottle';
    bottle.dataset.categoryId = cat.id;

    // 鱼缸身体
    const body = document.createElement('div');
    body.className = 'bottle-body';

    // 水面波纹装饰
    const water = document.createElement('div');
    water.className = 'bottle-water';
    body.appendChild(water);

    // 缸底沙石装饰
    const sand = document.createElement('div');
    sand.className = 'bottle-sand';
    body.appendChild(sand);

    // 标签提示
    const label = document.createElement('div');
    label.className = 'bottle-label' + (mode === 'letter' ? ' letter-label' : '');
    label.textContent = cat.items[0];
    body.appendChild(label);

    bottle.appendChild(body);

    // 鱼缸名称
    const name = document.createElement('div');
    name.className = 'bottle-name';
    name.textContent = cat.name;
    bottle.appendChild(name);

    bottlesArea.appendChild(bottle);
    currentBottleEls.push(bottle);
  });

  gameArea.appendChild(bottlesArea);

  // 入场动画
  staggerPopIn(itemEls, 60);
  setTimeout(() => staggerPopIn(currentBottleEls, 80), itemEls.length * 60 + 100);

  // 延迟获取分割线 Y 坐标（等布局稳定后）
  requestAnimationFrame(() => {
    const dividerEl = gameArea.querySelector('.drop-divider');
    if (dividerEl) {
      dividerY = dividerEl.getBoundingClientRect().bottom;
    }
  });
}

function setupDrag(el) {
  let startX, startY, isDragging = false;
  let origRect = null;

  function onStart(e) {
    e.preventDefault();
    isDragging = true;
    origRect = el.getBoundingClientRect();
    el.classList.add('dragging');
    const touch = e.touches ? e.touches[0] : e;
    startX = touch.clientX;
    startY = touch.clientY;
    el.style.position = 'fixed';
    el.style.zIndex = '200';
    el.style.left = origRect.left + 'px';
    el.style.top = origRect.top + 'px';
    el.style.width = origRect.width + 'px';
    el.style.height = origRect.height + 'px';
    el.style.transition = 'none';
    audio.playPop();
  }

  function onMove(e) {
    if (!isDragging) return;
    e.preventDefault();
    const touch = e.touches ? e.touches[0] : e;
    el.style.left = (touch.clientX - origRect.width / 2) + 'px';
    el.style.top = (touch.clientY - origRect.height / 2) + 'px';
    if (Math.random() > 0.6) starTrail(touch.clientX, touch.clientY);

    // 高亮物品正下方的鱼缸（X重叠才高亮）
    const elCenterX = touch.clientX;
    const elCenterY = touch.clientY;

    currentBottleEls.forEach(bottle => {
      const body = bottle.querySelector('.bottle-body');
      body.style.borderColor = '';
      body.style.boxShadow = '';
    });

    if (elCenterY > dividerY) {
      const over = findOverlappingBottle(elCenterX);
      if (over) {
        const body = over.querySelector('.bottle-body');
        body.style.borderColor = 'rgba(255,255,255,0.9)';
        body.style.boxShadow = '0 0 16px rgba(255,255,255,0.4)';
      }
    }
  }

  function onEnd() {
    if (!isDragging) return;
    isDragging = false;
    el.classList.remove('dragging');

    // 清除鱼缸高亮
    document.querySelectorAll('.bottle-body').forEach(b => {
      b.style.borderColor = '';
      b.style.boxShadow = '';
    });

    const elRect = el.getBoundingClientRect();
    const elCenterX = elRect.left + elRect.width / 2;
    const elCenterY = elRect.top + elRect.height / 2;

    // 判断是否在分割线以下
    if (elCenterY > dividerY) {
      // 检查物品X是否在某个鱼缸范围内（不是最近的，必须真的在上方）
      const overBottle = findOverlappingBottle(elCenterX);

      if (overBottle) {
        const itemCatId = el.dataset.categoryId;
        const bottleCatId = overBottle.dataset.categoryId;

        if (itemCatId === bottleCatId) {
          // 正确！物品重力落入鱼缸（不导向，垂直下落）
          dropIntoBottle(el, overBottle);
        } else {
          // 错误，先落入再弹回
          dropAndReject(el, overBottle);
        }
      } else {
        // 没在任何鱼缸上方，重力下落后弹回
        dropAndMiss(el);
      }
    } else {
      // 在分割线以上，弹回托盘
      returnToTray(el);
    }
  }

  /**
   * 正确分类：纯垂直重力下落进入鱼缸（不自动导向）
   */
  function dropIntoBottle(itemEl, bottle) {
    const body = bottle.querySelector('.bottle-body');
    const bRect = body.getBoundingClientRect();
    const elRect = itemEl.getBoundingClientRect();

    const GRAVITY = 120;
    const BOUNCE_FACTOR = 0.45;
    const SETTLE_THRESHOLD = 15;
    const ITEM_H = 42;
    const sandH = 22;

    const startY = elRect.top;
    const bowlTopY = bRect.top;

    // 缸底落点（屏幕坐标）
    const existingCount = body.querySelectorAll('.bottle-item').length;
    const landScreenY = bRect.bottom - sandH - ITEM_H - existingCount * (ITEM_H - 4);

    let y = startY;
    let vy = 0;
    let lastTime = null;
    let converted = false;

    itemEl.style.transition = 'none';

    function frame(timestamp) {
      if (lastTime === null) lastTime = timestamp;
      const dt = Math.min((timestamp - lastTime) / 1000, 0.05);
      lastTime = timestamp;

      vy += GRAVITY * dt;
      y += vy * dt;

      // 到达缸口时，从固定拖拽元素转为缸内元素
      if (!converted && y >= bowlTopY) {
        converted = true;
        itemEl.remove();

        const insideItem = document.createElement('div');
        insideItem.className = 'bottle-item' + (itemEl.classList.contains('letter-item') ? ' letter-item' : '');
        insideItem.textContent = itemEl.textContent;
        body.insertBefore(insideItem, body.querySelector('.bottle-label'));

        const insideY = y - bowlTopY;
        insideItem.style.transform = `translateY(${insideY}px)`;

        gravityFallInside(insideItem, body, bottle, bRect, landScreenY, bowlTopY, insideY, vy, GRAVITY, BOUNCE_FACTOR, SETTLE_THRESHOLD);
        return;
      }

      itemEl.style.top = y + 'px';

      if (y < bowlTopY) {
        requestAnimationFrame(frame);
      }
    }

    requestAnimationFrame(frame);
  }

  /**
   * 错误分类：落到缸口时被弹出来，回到托盘
   */
  function dropAndReject(itemEl, bottle) {
    const body = bottle.querySelector('.bottle-body');
    const bRect = body.getBoundingClientRect();
    const elRect = itemEl.getBoundingClientRect();

    const GRAVITY = 120;
    const REJECT_SPEED = -220;   // 弹出的初始向上速度
    const bowlTopY = bRect.top;

    let y = elRect.top;
    let vy = 0;
    let lastTime = null;
    let rejected = false;

    itemEl.style.transition = 'none';

    function frame(timestamp) {
      if (lastTime === null) lastTime = timestamp;
      const dt = Math.min((timestamp - lastTime) / 1000, 0.05);
      lastTime = timestamp;

      vy += GRAVITY * dt;
      y += vy * dt;

      // 到达缸口 → 被弹出来
      if (!rejected && y >= bowlTopY) {
        rejected = true;
        y = bowlTopY;
        vy = REJECT_SPEED;

        audio.playTryAgain();
        shake(bottle);
        resetCombo();

        // 弹出动画结束后回托盘（上升→减速→开始下落时切回）
        setTimeout(() => returnToTray(itemEl), 600);
        // 继续播几帧弹出效果
        let ejectTime = null;
        function ejectFrame(ts) {
          if (ejectTime === null) ejectTime = ts;
          const dt2 = Math.min((ts - ejectTime) / 1000, 0.05);
          ejectTime = ts;
          vy += GRAVITY * dt2;
          y += vy * dt2;
          itemEl.style.top = y + 'px';
          if (vy < 0) {
            requestAnimationFrame(ejectFrame);
          }
        }
        requestAnimationFrame(ejectFrame);
        return;
      }

      itemEl.style.top = y + 'px';
      requestAnimationFrame(frame);
    }

    requestAnimationFrame(frame);
  }

  /**
   * 没落在任何鱼缸上：重力下落后弹回
   */
  function dropAndMiss(itemEl) {
    const elRect = itemEl.getBoundingClientRect();
    const floorY = window.innerHeight - 20;

    const GRAVITY = 120;
    const BOUNCE_FACTOR = 0.3;

    let y = elRect.top;
    let vy = 0;
    let lastTime = null;
    let bounced = false;

    itemEl.style.transition = 'none';

    function frame(timestamp) {
      if (lastTime === null) lastTime = timestamp;
      const dt = Math.min((timestamp - lastTime) / 1000, 0.05);
      lastTime = timestamp;

      vy += GRAVITY * dt;
      y += vy * dt;

      if (!bounced && y >= floorY) {
        bounced = true;
        y = floorY;
        vy = -vy * BOUNCE_FACTOR;

        audio.playTryAgain();
        resetCombo();
        setTimeout(() => returnToTray(itemEl), 50);
        return;
      }

      itemEl.style.top = y + 'px';
      requestAnimationFrame(frame);
    }

    requestAnimationFrame(frame);
  }

  /**
   * 缸内阶段：继续重力下落 + 弹跳（速度从缸外阶段延续，无缝衔接）
   */
  function gravityFallInside(itemEl, body, bottle, bRect, landScreenY, bowlTopY, currentInsideY, currentVy, GRAVITY, BOUNCE_FACTOR, SETTLE_THRESHOLD) {
    const bottomInsideY = landScreenY - bowlTopY;

    let y = currentInsideY;
    let v = currentVy;
    let lastTime = null;

    function frame(timestamp) {
      if (lastTime === null) lastTime = timestamp;
      const dt = Math.min((timestamp - lastTime) / 1000, 0.05);
      lastTime = timestamp;

      v += GRAVITY * dt;
      y += v * dt;

      if (y >= bottomInsideY) {
        y = bottomInsideY;
        v = -v * BOUNCE_FACTOR;

        if (Math.abs(v) < SETTLE_THRESHOLD) {
          itemEl.style.transform = `translateY(${bottomInsideY}px)`;
          itemEl.classList.add('settled');
          onSettled(body, bottle, bRect);
          return;
        }
      }

      itemEl.style.transform = `translateY(${y}px)`;
      requestAnimationFrame(frame);
    }

    requestAnimationFrame(frame);
  }

  function onSettled(body, bottle, bRect) {
    // 播放音效
    audio.playDrop();
    setTimeout(() => audio.playSuccess(), 80);

    // 鱼缸弹跳
    bottle.classList.add('bounce');
    setTimeout(() => bottle.classList.remove('bounce'), 300);

    burstParticles(bRect.left + bRect.width / 2, bRect.bottom - 30, 8);

    addStar(currentLevel === 'genius' ? 2 : 1);
    addCombo();

    sortedCount++;

    // 检查是否全部归类完成
    if (sortedCount >= totalItems) {
      setTimeout(() => {
        showCelebration(null, () => { resetSession(); startGame(); }, {
          stars: getStars(),
          maxCombo: getMaxCombo(),
        });
      }, 800);
    }
  }

  function returnToTray(itemEl) {
    itemEl.style.transition = 'all 0.3s cubic-bezier(0.34, 1.56, 0.64, 1)';
    itemEl.style.position = '';
    itemEl.style.left = '';
    itemEl.style.top = '';
    itemEl.style.width = '';
    itemEl.style.height = '';
    itemEl.style.zIndex = '';
  }

  el.addEventListener('mousedown', onStart);
  document.addEventListener('mousemove', onMove);
  document.addEventListener('mouseup', onEnd);
  el.addEventListener('touchstart', onStart, { passive: false });
  document.addEventListener('touchmove', onMove, { passive: false });
  document.addEventListener('touchend', onEnd);
}

/**
 * 检查物品X中心是否落在某个鱼缸的缸体X范围内
 */
function findOverlappingBottle(x) {
  let found = null;

  currentBottleEls.forEach(bottle => {
    const body = bottle.querySelector('.bottle-body');
    const bRect = body.getBoundingClientRect();
    if (x >= bRect.left && x <= bRect.right) {
      found = bottle;
    }
  });

  return found;
}
