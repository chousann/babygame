// === 磁力字母 游戏数据 ===

export const UPPER = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
export const LOWER = 'abcdefghijklmnopqrstuvwxyz'.split('');

export const LEVEL_CONFIGS = {
  baby: {
    pairs: 3,
    poolSize: 6,
    mixedCase: false,
    magnetRange: 120,
    repelRange: 100,
    rounds: 3,
  },
  helper: {
    pairs: 5,
    poolSize: 13,
    mixedCase: false,
    magnetRange: 100,
    repelRange: 80,
    rounds: 5,
  },
  genius: {
    pairs: 7,
    poolSize: 26,
    mixedCase: true,
    magnetRange: 80,
    repelRange: 60,
    rounds: 7,
  },
};
