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

// === 字母模式数据 ===
// 大写字母差异组（视觉上有一定区分的字母）
export const LETTER_GROUPS = [
  { main: 'A', diffs: ['B', 'R', 'P'] },
  { main: 'B', diffs: ['D', 'P', 'E'] },
  { main: 'C', diffs: ['G', 'O', 'Q'] },
  { main: 'D', diffs: ['B', 'O', 'P'] },
  { main: 'E', diffs: ['F', 'B', 'H'] },
  { main: 'F', diffs: ['E', 'P', 'T'] },
  { main: 'G', diffs: ['C', 'O', 'Q'] },
  { main: 'H', diffs: ['A', 'N', 'M'] },
  { main: 'I', diffs: ['L', 'T', 'J'] },
  { main: 'K', diffs: ['X', 'R', 'H'] },
  { main: 'L', diffs: ['I', 'T', 'J'] },
  { main: 'M', diffs: ['N', 'W', 'H'] },
  { main: 'N', diffs: ['M', 'Z', 'H'] },
  { main: 'O', diffs: ['Q', 'C', 'D'] },
  { main: 'P', diffs: ['B', 'D', 'R'] },
  { main: 'R', diffs: ['P', 'B', 'K'] },
  { main: 'S', diffs: ['Z', '5', '2'] },
  { main: 'T', diffs: ['I', 'L', 'F'] },
  { main: 'W', diffs: ['M', 'V', 'N'] },
];

// 字母模式细微差异（易混淆字母对）
export const LETTER_SUBTLE_DIFFS = [
  { main: 'b', diff: 'd' },
  { main: 'p', diff: 'q' },
  { main: 'M', diff: 'W' },
  { main: 'n', diff: 'u' },
  { main: 'O', diff: '0' },
  { main: 'I', diff: 'l' },
  { main: 'S', diff: 'Z' },
  { main: 'C', diff: 'G' },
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
