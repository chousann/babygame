export const COUNTING_OBJECTS = [
  '🍎', '🍌', '🌟', '🐟', '🌻', '🦋', '🐶', '⚽', '🎈', '🍪',
  '🍓', '🍊', '🦋', '🍒', '🐣',
];

export const ENCOURAGEMENTS = [
  '太棒了!', '真聪明!', '好厉害!', '你真棒!', '太好了!',
  '真了不起!', '棒棒的!', '继续加油!',
];

export const LEVEL_CONFIGS = {
  baby: {
    maxNumber: 3,
    optionCount: 2,
    scattered: false,    // 整齐排列
    mixedEmoji: false,
    rounds: 3,
  },
  helper: {
    maxNumber: 5,
    optionCount: 3,
    scattered: true,     // 随机散落
    mixedEmoji: false,
    rounds: 5,
  },
  genius: {
    maxNumber: 10,
    optionCount: 4,
    scattered: true,
    mixedEmoji: true,    // 混合不同emoji
    rounds: 8,
  },
};
