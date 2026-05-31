export const CATEGORIES = [
  { id: 'fruit',   name: '水果', items: ['🍎', '🍌', '🍇', '🍊', '🍓', '🍑'] },
  { id: 'animal',  name: '动物', items: ['🐱', '🐶', '🐰', '🐔', '🐷', '🐮'] },
  { id: 'star',    name: '星星', items: ['⭐', '🌟', '✨', '💫', '🌠', '💛'] },
  { id: 'flower',  name: '花朵', items: ['🌸', '🌺', '🌻', '🌹', '🌷', '🌼'] },
  { id: 'food',    name: '食物', items: ['🍕', '🍔', '🍦', '🍩', '🧁', '🍪'] },
  { id: 'vehicle', name: '交通', items: ['🚗', '🚌', '✈️', '🚀', '🚢', '🚂'] },
];

export const LETTER_CATEGORIES = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').map(ch => ({
  id: ch,
  name: ch,
  items: [ch],
}));

export const LEVEL_CONFIGS = {
  baby:   { categories: 2, itemsPerCat: 3, totalRounds: 3 },
  helper: { categories: 3, itemsPerCat: 4, totalRounds: 5 },
  genius: { categories: 4, itemsPerCat: 5, totalRounds: 7 },
};
