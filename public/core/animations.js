export function confetti(container) {
  const colors = ['#FF6B6B', '#4ECDC4', '#FFE66D', '#CC5DE8', '#339AF0', '#FF922B'];
  const count = 40;
  for (let i = 0; i < count; i++) {
    const piece = document.createElement('div');
    piece.style.cssText = `
      position: fixed;
      width: ${6 + Math.random() * 8}px;
      height: ${6 + Math.random() * 8}px;
      background: ${colors[Math.floor(Math.random() * colors.length)]};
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

export function showCelebration(msg, onContinue) {
  const emojis = ['🎉', '🌟', '🎈', '🏆', '👏', '💪'];
  const emoji = emojis[Math.floor(Math.random() * emojis.length)];
  const encouragements = ['太棒了!', '真聪明!', '好厉害!', '你真棒!', '太好了!'];
  const text = msg || encouragements[Math.floor(Math.random() * encouragements.length)];

  const overlay = document.createElement('div');
  overlay.className = 'celebration-overlay';
  overlay.innerHTML = `
    <div class="celebration-content">
      <div class="celebration-emoji">${emoji}</div>
      <div class="celebration-text">${text}</div>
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
}
