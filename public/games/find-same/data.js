export const ANIMALS = [
  { id: 'cat',     emoji: '🐱', name: '小猫' },
  { id: 'dog',     emoji: '🐶', name: '小狗' },
  { id: 'rabbit',  emoji: '🐰', name: '兔子' },
  { id: 'chicken', emoji: '🐔', name: '小鸡' },
  { id: 'pig',     emoji: '🐷', name: '小猪' },
  { id: 'duck',    emoji: '🦆', name: '鸭子' },
  { id: 'cow',     emoji: '🐮', name: '奶牛' },
  { id: 'horse',   emoji: '🐴', name: '马儿' },
  { id: 'sheep',   emoji: '🐑', name: '绵羊' },
  { id: 'monkey',  emoji: '🐵', name: '猴子' },
];

// 字母模式：26 个大写字母
export const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').map(ch => ({
  id: ch, emoji: ch, name: ch, isLetter: true,
}));

// CSS变换生成不同"姿态"
export const POSES = [
  '',                                    // 原样
  'transform: scaleX(-1);',             // 翻转
  'transform: rotate(15deg);',          // 微旋转
  'transform: rotate(-15deg) scale(1.15);', // 旋转+放大
];

export const LEVEL_CONFIGS = {
  baby: {
    sceneCount: 3,        // 场景中动物数量（含空白位）
    optionCount: 2,       // 选项数
    animalPool: 3,        // 可选动物种类数
    poseCount: 2,         // 姿态种类数
    rounds: 3,
  },
  helper: {
    sceneCount: 5,
    optionCount: 3,
    animalPool: 6,
    poseCount: 3,
    rounds: 5,
  },
  genius: {
    sceneCount: 7,
    optionCount: 4,
    animalPool: 10,
    poseCount: 4,
    rounds: 7,
  },
};
