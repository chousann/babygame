export const LEVELS = [
  { id: 1, key: 'baby',   name: '宝宝模式', icon: '🐣', ages: '2-3岁' },
  { id: 2, key: 'helper', name: '小能手',   icon: '🦊', ages: '3-4岁' },
  { id: 3, key: 'genius', name: '小天才',   icon: '🚀', ages: '4-5岁' },
];

export const DEFAULT_LEVEL = 'baby';

export function getLevelConfig(levelKey, gameConfigs) {
  return gameConfigs[levelKey] || gameConfigs.baby;
}

export function getLevelByKey(key) {
  return LEVELS.find(l => l.key === key) || LEVELS[0];
}
