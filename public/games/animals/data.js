export const ANIMALS = [
  { id: 'cat',    emoji: '🐱', name: '小猫' },
  { id: 'dog',    emoji: '🐶', name: '小狗' },
  { id: 'rabbit', emoji: '🐰', name: '兔子' },
  { id: 'bear',   emoji: '🐻', name: '小熊' },
  { id: 'panda',  emoji: '🐼', name: '熊猫' },
  { id: 'duck',   emoji: '🦆', name: '鸭子' },
  { id: 'frog',   emoji: '🐸', name: '青蛙' },
  { id: 'lion',   emoji: '🦁', name: '狮子' },
  { id: 'monkey', emoji: '🐵', name: '猴子' },
  { id: 'pig',    emoji: '🐷', name: '小猪' },
];

// 字母模式：26 个大写字母
export const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').map(ch => ({
  id: ch, emoji: ch, name: ch, isLetter: true,
}));

export const LEVEL_CONFIGS = {
  baby: {
    pairs: 3,
    flipWait: 1500,
    showHint: true,
    previewTime: 3000,  // 开始前预览3秒
    cols: 3,
  },
  helper: {
    pairs: 5,
    flipWait: 1000,
    showHint: false,
    previewTime: 2000,  // 预览2秒
    cols: 5,
  },
  genius: {
    pairs: 8,
    flipWait: 800,
    showHint: false,
    previewTime: 1500,  // 预览1.5秒
    cols: 4,
  },
};
