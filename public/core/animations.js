// === 动画系统 ===
// 包含：粒子效果、星星喷射、涟漪、气泡、弹跳、摇晃、庆祝遮罩等

// --- 粒子系统 ---

const PARTICLE_COLORS = ['#FF6B6B', '#4ECDC4', '#FFE66D', '#CC5DE8', '#339AF0', '#FF922B', '#51CF66'];

/** 点击位置爆发彩色小圆点 */
export function burstParticles(x, y, count = 12, colors = PARTICLE_COLORS) {
  for (let i = 0; i < count; i++) {
    const particle = document.createElement('div');
    const size = 4 + Math.random() * 8;
    const angle = (Math.PI * 2 * i) / count + Math.random() * 0.5;
    const distance = 30 + Math.random() * 60;
    const dx = Math.cos(angle) * distance;
    const dy = Math.sin(angle) * distance;
    const color = colors[Math.floor(Math.random() * colors.length)];

    particle.style.cssText = `
      position: fixed;
      left: ${x}px;
      top: ${y}px;
      width: ${size}px;
      height: ${size}px;
      background: ${color};
      border-radius: 50%;
      pointer-events: none;
      z-index: 2000;
      transition: all 0.5s cubic-bezier(0.25, 0.46, 0.45, 0.94);
      opacity: 1;
    `;
    document.body.appendChild(particle);

    requestAnimationFrame(() => {
      particle.style.transform = `translate(${dx}px, ${dy}px) scale(0)`;
      particle.style.opacity = '0';
    });

    setTimeout(() => particle.remove(), 600);
  }
}

/** 从元素位置喷射星星 */
export function starBurst(el, count = 8) {
  const rect = el.getBoundingClientRect();
  const cx = rect.left + rect.width / 2;
  const cy = rect.top + rect.height / 2;

  for (let i = 0; i < count; i++) {
    const star = document.createElement('div');
    const size = 12 + Math.random() * 16;
    const angle = (Math.PI * 2 * i) / count;
    const distance = 40 + Math.random() * 50;
    const dx = Math.cos(angle) * distance;
    const dy = Math.sin(angle) * distance;
    const emojis = ['⭐', '✨', '🌟', '💫'];
    star.textContent = emojis[Math.floor(Math.random() * emojis.length)];

    star.style.cssText = `
      position: fixed;
      left: ${cx}px;
      top: ${cy}px;
      font-size: ${size}px;
      pointer-events: none;
      z-index: 2000;
      transition: all 0.6s cubic-bezier(0.25, 0.46, 0.45, 0.94);
    `;
    document.body.appendChild(star);

    requestAnimationFrame(() => {
      star.style.transform = `translate(${dx}px, ${dy}px) scale(0) rotate(${Math.random() * 360}deg)`;
      star.style.opacity = '0';
    });

    setTimeout(() => star.remove(), 700);
  }
}

/** 拖拽轨迹星光 */
export function starTrail(x, y) {
  const star = document.createElement('div');
  const emojis = ['✨', '⭐', '💫'];
  star.textContent = emojis[Math.floor(Math.random() * emojis.length)];
  star.style.cssText = `
    position: fixed;
    left: ${x - 8}px;
    top: ${y - 8}px;
    font-size: 16px;
    pointer-events: none;
    z-index: 2000;
    animation: starFade 0.5s ease-out forwards;
  `;
  document.body.appendChild(star);
  setTimeout(() => star.remove(), 500);
}

/** 涟漪效果 — 从点击位置扩散的圆环 */
export function ripple(container, x, y) {
  const rect = container.getBoundingClientRect();
  const ripple = document.createElement('div');
  const size = Math.max(rect.width, rect.height) * 0.5;
  ripple.style.cssText = `
    position: absolute;
    left: ${x - rect.left - size / 2}px;
    top: ${y - rect.top - size / 2}px;
    width: ${size}px;
    height: ${size}px;
    border: 3px solid rgba(255, 107, 107, 0.4);
    border-radius: 50%;
    pointer-events: none;
    z-index: 100;
    animation: rippleExpand 0.6s ease-out forwards;
  `;
  container.style.position = 'relative';
  container.style.overflow = 'hidden';
  container.appendChild(ripple);
  setTimeout(() => ripple.remove(), 600);
}

/** 气泡上升效果 */
export function bubbles(container, count = 5) {
  const rect = container.getBoundingClientRect();
  for (let i = 0; i < count; i++) {
    const bubble = document.createElement('div');
    const size = 10 + Math.random() * 25;
    const x = Math.random() * rect.width;
    const color = PARTICLE_COLORS[Math.floor(Math.random() * PARTICLE_COLORS.length)];
    bubble.style.cssText = `
      position: absolute;
      left: ${x}px;
      bottom: 0;
      width: ${size}px;
      height: ${size}px;
      background: ${color};
      border-radius: 50%;
      opacity: 0.3;
      pointer-events: none;
      animation: bubbleRise ${1.5 + Math.random() * 1.5}s ease-out forwards;
      animation-delay: ${i * 0.15}s;
    `;
    container.appendChild(bubble);
    setTimeout(() => bubble.remove(), 3500);
  }
}

// --- 基础动画 ---

export function confetti(container) {
  for (let i = 0; i < 40; i++) {
    const piece = document.createElement('div');
    piece.style.cssText = `
      position: fixed;
      width: ${6 + Math.random() * 8}px;
      height: ${6 + Math.random() * 8}px;
      background: ${PARTICLE_COLORS[Math.floor(Math.random() * PARTICLE_COLORS.length)]};
      border-radius: ${Math.random() > 0.5 ? '50%' : '2px'};
      left: ${Math.random() * 100}vw;
      top: -10px;
      z-index: 1001;
      pointer-events: none;
      animation: confettiFall ${1.5 + Math.random() * 1.5}s ease-out forwards;
      animation-delay: ${Math.random() * 0.5}s;
    `;
    document.body.appendChild(piece);
    setTimeout(() => piece.remove(), 3500);
  }
}

export function bounce(el) {
  el.classList.remove('animate-bounce');
  void el.offsetWidth;
  el.classList.add('animate-bounce');
  setTimeout(() => el.classList.remove('animate-bounce'), 400);
}

export function shake(el) {
  el.classList.remove('animate-shake');
  void el.offsetWidth;
  el.classList.add('animate-shake');
  setTimeout(() => el.classList.remove('animate-shake'), 400);
}

export function pulse(el) {
  el.classList.remove('animate-pulse');
  void el.offsetWidth;
  el.classList.add('animate-pulse');
  setTimeout(() => el.classList.remove('animate-pulse'), 400);
}

export function popIn(el) {
  el.classList.add('animate-pop-in');
}

export function vanish(el) {
  el.classList.add('animate-vanish');
  return new Promise(resolve => {
    setTimeout(() => {
      el.remove();
      resolve();
    }, 400);
  });
}

// --- 逐个弹出动画 ---
export function staggerPopIn(elements, delay = 80) {
  elements.forEach((el, i) => {
    el.style.opacity = '0';
    el.style.transform = 'scale(0)';
    setTimeout(() => {
      el.style.transition = 'all 0.3s cubic-bezier(0.34, 1.56, 0.64, 1)';
      el.style.opacity = '1';
      el.style.transform = 'scale(1)';
    }, i * delay);
  });
}

// --- 庆祝遮罩（增强版：带星级评定） ---
export function showCelebration(msg, onContinue, { stars = 0, maxCombo = 0 } = {}) {
  const emojis = ['🎉', '🌟', '🎈', '🏆', '👏', '💪'];
  const emoji = emojis[Math.floor(Math.random() * emojis.length)];
  const encouragements = ['太棒了!', '真聪明!', '好厉害!', '你真棒!', '太好了!'];
  const text = msg || encouragements[Math.floor(Math.random() * encouragements.length)];

  // 星级评定
  const starLevel = stars >= 15 ? 3 : stars >= 8 ? 2 : stars > 0 ? 1 : 0;
  const starRating = Array(3).fill(0).map((_, i) => i < starLevel ? '⭐' : '☆').join('');

  const comboText = maxCombo >= 3 ? `<div style="font-size:14px;color:#FF922B;margin-top:8px;">🔥 最高连击 ×${maxCombo}!</div>` : '';
  const starsText = stars > 0 ? `<div style="font-size:28px;margin:8px 0;">${starRating}</div><div style="font-size:14px;color:#888;">获得 ${stars} 颗星星</div>` : '';

  const overlay = document.createElement('div');
  overlay.className = 'celebration-overlay';
  overlay.innerHTML = `
    <div class="celebration-content">
      <div class="celebration-emoji">${emoji}</div>
      <div class="celebration-text">${text}</div>
      ${starsText}
      ${comboText}
      <button class="btn-continue">再来一次 🎮</button>
    </div>
  `;

  document.body.appendChild(overlay);

  const btn = overlay.querySelector('.btn-continue');
  btn.addEventListener('click', () => {
    overlay.remove();
    if (onContinue) onContinue();
  });

  confetti();
  // 额外喷射星星
  setTimeout(() => {
    burstParticles(window.innerWidth / 2, window.innerHeight / 2, 20);
  }, 300);
}
