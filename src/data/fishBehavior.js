// Ихтиологические повадки всех 25 видов рыб для реалистичной симуляции клёва и частотности.
// Параметры:
// - freq: базовый вес в пуле (~72% common / ~22% rare / ~6% epic)
// - bite: 'lift' (подъём/укладка), 'plunge' (утоп), 'pull' (увод/потяжка), 'nibble' (частые тычки)
// - shy: осторожность (0..1) — паузы при пробе и шанс отойти от нелюбимой наживки
// - depth: [minFrac, maxFrac] — оптимальный горизонт от поверхности (0) до дна (1)
// - temp: [minC, maxC] — комфортная температура воды °C
// - times: предпочитаемое время суток ('dawn' | 'day' | 'sunset' | 'night')
// - weather: 'calm' | 'rain' | 'any'
// - pressure: 'low' | 'stable' | 'high' | 'any'
// - cautious: чувствительность к толщине лески (бонус тонкой/флюорокарбоновой леске)
// - dist: 'near' | 'mid' | 'far' | 'any'

export const FISH_BEHAVIOR = {
  // 1. Мирные и стайные
  crucian: {
    freq: 34, bite: 'lift', shy: 0.45, depth: [0.68, 1.0], temp: [14, 26],
    times: ['dawn', 'sunset', 'night'], weather: 'calm', pressure: 'stable', cautious: true, dist: 'near',
  },
  roach: {
    freq: 38, bite: 'nibble', shy: 0.15, depth: [0.32, 0.78], temp: [5, 21],
    times: ['dawn', 'day', 'sunset'], weather: 'any', pressure: 'any', cautious: false, dist: 'near',
  },
  rudd: {
    freq: 30, bite: 'plunge', shy: 0.12, depth: [0.10, 0.45], temp: [16, 27],
    times: ['dawn', 'day', 'sunset'], weather: 'calm', pressure: 'high', cautious: false, dist: 'near',
  },
  bream: {
    freq: 26, bite: 'lift', shy: 0.5, depth: [0.80, 1.0], temp: [14, 23],
    times: ['night', 'dawn', 'sunset'], weather: 'calm', pressure: 'stable', cautious: true, dist: 'far',
  },

  // 2. Карповые
  tench: {
    freq: 13, bite: 'lift', shy: 0.65, depth: [0.78, 1.0], temp: [16, 25],
    times: ['dawn', 'sunset', 'night'], weather: 'calm', pressure: 'stable', cautious: true, dist: 'near',
  },
  carp: {
    freq: 6, bite: 'pull', shy: 0.55, depth: [0.75, 1.0], temp: [15, 26],
    times: ['dawn', 'sunset', 'night'], weather: 'calm', pressure: 'stable', cautious: true, dist: 'far',
  },
  grass_carp: {
    freq: 5, bite: 'pull', shy: 0.5, depth: [0.48, 0.92], temp: [18, 28],
    times: ['day', 'dawn', 'sunset'], weather: 'calm', pressure: 'stable', cautious: true, dist: 'mid',
  },

  // 3. Хищники
  perch: {
    freq: 32, bite: 'plunge', shy: 0.1, depth: [0.28, 0.76], temp: [6, 24],
    times: ['dawn', 'day', 'sunset'], weather: 'any', pressure: 'any', cautious: false, dist: 'mid',
  },
  chub: {
    freq: 13, bite: 'plunge', shy: 0.4, depth: [0.10, 0.48], temp: [12, 23],
    times: ['dawn', 'day', 'sunset'], weather: 'calm', pressure: 'high', cautious: true, dist: 'mid',
  },
  asp: {
    freq: 11, bite: 'plunge', shy: 0.45, depth: [0.05, 0.38], temp: [14, 25],
    times: ['dawn', 'day', 'sunset'], weather: 'any', pressure: 'high', cautious: true, dist: 'far',
  },
  pike: {
    freq: 14, bite: 'plunge', shy: 0.25, depth: [0.35, 0.85], temp: [5, 20],
    times: ['dawn', 'sunset', 'day'], weather: 'rain', pressure: 'low', cautious: false, dist: 'mid',
  },
  zander: {
    freq: 12, bite: 'plunge', shy: 0.3, depth: [0.72, 1.0], temp: [9, 22],
    times: ['sunset', 'night', 'dawn'], weather: 'rain', pressure: 'low', cautious: false, dist: 'far',
  },

  // 4. Донные ночные хищники
  catfish: {
    freq: 5, bite: 'pull', shy: 0.3, depth: [0.85, 1.0], temp: [17, 28],
    times: ['night', 'sunset'], weather: 'rain', pressure: 'low', cautious: false, dist: 'far',
  },
  eel: {
    freq: 5, bite: 'pull', shy: 0.35, depth: [0.85, 1.0], temp: [14, 24],
    times: ['night'], weather: 'rain', pressure: 'low', cautious: false, dist: 'mid',
  },
  burbot: {
    freq: 11, bite: 'pull', shy: 0.35, depth: [0.85, 1.0], temp: [1, 10],
    times: ['night', 'sunset'], weather: 'rain', pressure: 'low', cautious: false, dist: 'far',
  },

  // 5. Лососёвые и холодноводные
  trout: {
    freq: 13, bite: 'plunge', shy: 0.4, depth: [0.25, 0.68], temp: [5, 16],
    times: ['dawn', 'day', 'sunset'], weather: 'rain', pressure: 'any', cautious: true, dist: 'mid',
  },
  grayling: {
    freq: 13, bite: 'nibble', shy: 0.45, depth: [0.15, 0.58], temp: [7, 17],
    times: ['dawn', 'day', 'sunset'], weather: 'calm', pressure: 'high', cautious: true, dist: 'mid',
  },
  char: {
    freq: 10, bite: 'plunge', shy: 0.35, depth: [0.42, 0.88], temp: [2, 13],
    times: ['dawn', 'day', 'sunset'], weather: 'any', pressure: 'any', cautious: true, dist: 'far',
  },
  omul: {
    freq: 14, bite: 'nibble', shy: 0.3, depth: [0.38, 0.85], temp: [1, 12],
    times: ['dawn', 'day', 'sunset'], weather: 'any', pressure: 'stable', cautious: true, dist: 'mid',
  },
  salmon: {
    freq: 5, bite: 'plunge', shy: 0.35, depth: [0.32, 0.78], temp: [5, 16],
    times: ['dawn', 'sunset'], weather: 'rain', pressure: 'low', cautious: true, dist: 'far',
  },
  taimen: {
    freq: 4, bite: 'plunge', shy: 0.4, depth: [0.42, 0.95], temp: [5, 15],
    times: ['dawn', 'sunset'], weather: 'rain', pressure: 'low', cautious: false, dist: 'far',
  },

  // 6. Тропические виды (Амазонка)
  piranha: {
    freq: 18, bite: 'plunge', shy: 0.05, depth: [0.25, 0.72], temp: [21, 31],
    times: ['dawn', 'day', 'sunset'], weather: 'any', pressure: 'any', cautious: false, dist: 'mid',
  },
  peacock_bass: {
    freq: 13, bite: 'plunge', shy: 0.15, depth: [0.12, 0.55], temp: [22, 31],
    times: ['day', 'dawn', 'sunset'], weather: 'calm', pressure: 'high', cautious: false, dist: 'mid',
  },
  arapaima: {
    freq: 4, bite: 'plunge', shy: 0.25, depth: [0.18, 0.65], temp: [23, 31],
    times: ['dawn', 'day', 'sunset'], weather: 'calm', pressure: 'stable', cautious: false, dist: 'far',
  },
  redtail_catfish: {
    freq: 4, bite: 'pull', shy: 0.25, depth: [0.82, 1.0], temp: [21, 30],
    times: ['sunset', 'night'], weather: 'rain', pressure: 'low', cautious: false, dist: 'far',
  },
};

export function getFishBehavior(id) {
  return (
    FISH_BEHAVIOR[id] || {
      freq: 20,
      bite: 'nibble',
      shy: 0.2,
      depth: [0.3, 0.8],
      temp: [10, 22],
      times: ['dawn', 'day', 'sunset'],
      weather: 'any',
      pressure: 'any',
      cautious: false,
      dist: 'any',
    }
  );
}
