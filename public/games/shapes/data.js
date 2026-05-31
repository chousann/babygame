export const SHAPES = [
  { id: 'circle',   name: '圆形',   color: '#FF6B6B', css: 'border-radius: 50%;' },
  { id: 'square',   name: '正方形', color: '#4ECDC4', css: 'border-radius: 8px;' },
  { id: 'triangle', name: '三角形', color: '#FFE66D', css: 'clip-path: polygon(50% 0%, 0% 100%, 100% 100%);' },
  { id: 'star',     name: '星形',   color: '#CC5DE8', css: 'clip-path: polygon(50% 0%, 61% 35%, 98% 35%, 68% 57%, 79% 91%, 50% 70%, 21% 91%, 32% 57%, 2% 35%, 39% 35%);' },
  { id: 'heart',    name: '心形',   color: '#FF922B', css: 'clip-path: polygon(50% 85%, 5% 40%, 5% 25%, 25% 0%, 50% 15%, 75% 0%, 95% 25%, 95% 40%);' },
  { id: 'diamond',  name: '菱形',   color: '#339AF0', css: 'clip-path: polygon(50% 0%, 100% 50%, 50% 100%, 0% 50%);' },
];

export const COLORS = [
  { id: 'red',    name: '红色', hex: '#FF6B6B' },
  { id: 'blue',   name: '蓝色', hex: '#339AF0' },
  { id: 'yellow', name: '黄色', hex: '#FFE66D' },
  { id: 'green',  name: '绿色', hex: '#51CF66' },
  { id: 'purple', name: '紫色', hex: '#CC5DE8' },
  { id: 'orange', name: '橙色', hex: '#FF922B' },
];

export const LEVEL_CONFIGS = {
  baby: {
    mode: 'click',       // 点击选择
    optionCount: 2,
    shapeCount: 3,       // 圆/方/三角
    colorCount: 3,       // 红/蓝/黄
    combined: false,     // 不做组合题
    rounds: 3,
  },
  helper: {
    mode: 'drag',        // 拖拽匹配
    optionCount: 3,
    shapeCount: 5,       // +星形/五边形
    colorCount: 5,       // +绿/紫
    combined: false,
    rounds: 5,
  },
  genius: {
    mode: 'drag',
    optionCount: 4,
    shapeCount: 6,       // +心形/菱形
    colorCount: 6,       // 全部
    combined: true,      // 颜色+形状组合题
    rounds: 7,
  },
};
