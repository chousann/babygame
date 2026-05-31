export const ANIMAL_GROUPS = [
  // [主要动物, 干扰动物...]
  { main: '🐱', diffs: ['🐶', '🐰', '🐔'] },
  { main: '🐶', diffs: ['🐱', '🐷', '🐸'] },
  { main: '🐰', diffs: ['🐻', '🐱', '🦆'] },
  { main: '🐔', diffs: ['🐷', '🐶', '🐱'] },
  { main: '🐷', diffs: ['🐔', '🐮', '🐶'] },
  { main: '🐮', diffs: ['🐴', '🐷', '🐑'] },
  { main: '🐴', diffs: ['🐮', '🐵', '🐶'] },
  { main: '🐑', diffs: ['🐰', '🐮', '🐱'] },
  { main: '🐵', diffs: ['🐷', '🐶', '🐰'] },
  { main: '🐸', diffs: ['🐰', '🐔', '🐶'] },
];

// 小天才模式的"细微差异"：同种但不同颜色/形态的emoji
export const SUBTLE_DIFFS = [
  { main: '🐱', diff: '🐈' },
  { main: '🐶', diff: '🐕' },
  { main: '🐰', diff: '🐇' },
  { main: '🐷', diff: '🐖' },
  { main: '🐵', diff: '🐒' },
  { main: '🐔', diff: '🐓' },
  { main: '🐴', diff: '🐎' },
  { main: '🐮', diff: '🐂' },
];

export const LEVEL_CONFIGS = {
  baby: {
    gridCols: 2,
    gridRows: 2,
    rounds: 3,
    subtle: false,
  },
  helper: {
    gridCols: 3,
    gridRows: 3,
    rounds: 5,
    subtle: false,
  },
  genius: {
    gridCols: 4,
    gridRows: 4,
    rounds: 7,
    subtle: true,
  },
};
