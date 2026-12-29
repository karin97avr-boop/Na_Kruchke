import { SVG_ICONS } from './icons.js';

import {
  CATALOG_FEEDERS,
  CATALOG_HOOKS,
  CATALOG_LEADERS,
  CATALOG_LINES,
  CATALOG_REELS,
  CATALOG_RODS,
} from './shopCatalog.js';

export const BAIT_CATEGORIES = [
  { id: 'all', name: 'Все' },
  { id: 'live', name: 'Живые' },
  { id: 'plant', name: 'Растит.' },
  { id: 'spoons', name: 'Блёсны' },
  { id: 'lures', name: 'Воблеры' },
];

const baitImg = (id, alt) =>
  `<img class="bait-photo" src="./baits/${id}.png" alt="${alt}" loading="lazy" />`;

export const BAITS = {
  // Живые наживки (расходники)
  worm: { id: 'worm', cat: 'live', name: 'Червь', icon: baitImg('worm', 'Червь'), cost: 15, pack: 20, desc: 'Универсальная живая наживка' },
  maggot: { id: 'maggot', cat: 'live', name: 'Опарыш', icon: baitImg('maggot', 'Опарыш'), cost: 30, pack: 20, desc: 'Быстрый клёв плотвы, карася, хариуса и леща' },
  bloodworm: { id: 'bloodworm', cat: 'live', name: 'Мотыль', icon: baitImg('bloodworm', 'Мотыль'), cost: 55, pack: 18, desc: 'Топ для зимней лунки, окуня, плотвы и леща' },
  nightcrawler: { id: 'nightcrawler', cat: 'live', name: 'Выползок', icon: baitImg('nightcrawler', 'Выползок'), cost: 95, pack: 10, desc: 'Буст к сому, угрю и трофеям ночью и в дождь' },
  livebait: { id: 'livebait', cat: 'live', name: 'Живец', icon: baitImg('livebait', 'Живец'), cost: 135, pack: 6, desc: 'Крупная щука, судак и сом (+25% к весу)' },

  // Растительные и бойлы (расходники)
  bread: { id: 'bread', cat: 'plant', name: 'Хлеб', icon: baitImg('bread', 'Хлеб'), cost: 12, pack: 20, desc: 'Базовая насадка для мирной рыбы' },
  corn: { id: 'corn', cat: 'plant', name: 'Кукуруза', icon: baitImg('corn', 'Кукуруза'), cost: 45, pack: 15, desc: 'Ускоряет клёв карася, плотвы, леща и карпа' },
  dough: { id: 'dough', cat: 'plant', name: 'Мастырка', icon: baitImg('dough', 'Мастырка'), cost: 65, pack: 14, desc: 'Крупный лещ, карась и карп на донку' },
  boilie: { id: 'boilie', cat: 'plant', name: 'Бойл', icon: baitImg('boilie', 'Бойл'), cost: 120, pack: 12, desc: 'Трофейный карп и лещ, выше шанс редкого окраса' },

  // Крафтовые фирменные насадки (делаются в Котелке в Избе)
  sandwich: { id: 'sandwich', cat: 'live', crafted: true, name: 'Бутерброд', icon: baitImg('worm', 'Бутерброд'), cost: 0, pack: 6, desc: 'Червь + Опарыш: клюёт и мирная, и хищник (+20% скорость клёва)' },
  honey_dough: { id: 'honey_dough', cat: 'plant', crafted: true, name: 'Медовая мастырка', icon: baitImg('dough', 'Медовая мастырка'), cost: 0, pack: 6, desc: 'Хлеб + Кукуруза: +25% к весу карпа, сазана, линя и леща' },
  worm_bundle: { id: 'worm_bundle', cat: 'live', crafted: true, name: 'Пучок выползка', icon: baitImg('nightcrawler', 'Пучок выползка'), cost: 0, pack: 5, desc: 'Выползок + Мотыль: магнит для сома, белуги, трески и палтуса (+25% вес)' },

  // Блёсны (многоразовые — теряются только при обрыве лески!)
  lure: { id: 'lure', cat: 'spoons', name: 'Колебалка', icon: baitImg('lure', 'Колебалка'), cost: 700, pack: 1, reusable: true, desc: 'Классическая серебряная блесна (многоразовая, теряется при обрыве)' },
  spinner: { id: 'spinner', cat: 'spoons', name: 'Вертушка №3', icon: baitImg('spinner', 'Вертушка №3'), cost: 850, pack: 1, reusable: true, desc: 'Окунь, форель, хариус и голавль на течении (многоразовая)' },
  mormyshka: { id: 'mormyshka', cat: 'spoons', name: 'Мормышка', icon: baitImg('mormyshka', 'Мормышка'), cost: 750, pack: 1, reusable: true, desc: 'Вольфрам: лучший выбор для зимней рыбалки (многоразовая)' },

  // Воблеры и силикон (многоразовые — теряются только при обрыве лески!)
  wobbler: { id: 'wobbler', cat: 'lures', name: 'Воблер Minnow', icon: baitImg('wobbler', 'Воблер Minnow'), cost: 1100, pack: 1, reusable: true, desc: 'Спиннинг: щука, окунь, судак, форель (+15% вес, многоразовая)' },
  popper: { id: 'popper', cat: 'lures', name: 'Поппер', icon: baitImg('popper', 'Поппер'), cost: 1350, pack: 1, reusable: true, desc: 'Поверхностные атаки щуки, окуня и голавля на рывках (многоразовая)' },
  twister: { id: 'twister', cat: 'lures', name: 'Твистер', icon: baitImg('twister', 'Твистер'), cost: 950, pack: 1, reusable: true, desc: 'Глубина и течение: судак, щука, сом, форель (многоразовая)' },
  crank: { id: 'crank', cat: 'lures', name: 'Крэнк Лосось', icon: baitImg('crank', 'Крэнк Лосось'), cost: 1800, pack: 1, reusable: true, desc: 'Топ на лосося, форель и крупного судака (многоразовая)' },
};

export function isReusableLure(id) {
  return !!(BAITS[id] && BAITS[id].reusable);
}

export const BASE_BAITS = [];
export const SHOP_BAITS = [
  'worm', 'bread', 'maggot', 'bloodworm', 'nightcrawler', 'livebait',
  'corn', 'dough', 'boilie',
  'lure', 'spinner', 'mormyshka',
  'wobbler', 'popper', 'twister', 'crank',
];
export const BAIT_ORDER = [
  'worm', 'maggot', 'bloodworm', 'nightcrawler', 'livebait', 'sandwich', 'worm_bundle',
  'bread', 'corn', 'dough', 'boilie', 'honey_dough',
  'lure', 'spinner', 'mormyshka',
  'wobbler', 'popper', 'twister', 'crank',
];

export const TACKLES = [
  { id: 'float', name: 'Поплавок', minLevel: 1, icon: '<img class="hud-photo-icon" src="./ui/icons/tackle-float.png" alt="Поплавок" />', rodImage: './rods/float.png', biteBonus: 1.0, speedMult: 1.0 },
  { id: 'spinning', name: 'Спиннинг', minLevel: 3, icon: '<img class="hud-photo-icon" src="./ui/icons/tackle-spinning.png" alt="Спиннинг" />', rodImage: './rods/spinning.png', biteBonus: 1.12, speedMult: 1.15 },
  { id: 'feeder', name: 'Донка', minLevel: 5, icon: '<img class="hud-photo-icon" src="./ui/icons/tackle-feeder.png" alt="Донка" />', rodImage: './rods/feeder.png', biteBonus: 1.05, speedMult: 1.08 },
];

export const WINTER_ROD_IMAGE = './rods/winter.png';

export const ROD_MODELS = [
  { id: 'bamboo', name: 'Бамбуковая классика', minLevel: 1, cost: 0, power: 1.0, maxDist: 22, preview: './rods/float.png', desc: 'Лёгкое стартовое удилище для ближней дистанции' },
  { id: 'fiberglass', name: 'Стеклопластик «Волга»', minLevel: 2, cost: 90, power: 1.18, maxDist: 25, preview: './rods/float.png', desc: 'Упругий бланк, хорошо держит среднюю рыбу' },
  { id: 'carbon_match', name: 'Карбон «Ладога Match»', minLevel: 5, cost: 210, power: 1.38, maxDist: 28, preview: './rods/spinning.png', desc: 'Лёгкий и мощный карбон для дальних забросов' },
  { id: 'heavy_spin', name: 'Титановый Хэви-Про', minLevel: 9, cost: 420, power: 1.62, maxDist: 32, preview: './rods/spinning.png', desc: 'Высокая тяга для крупной щуки, судака и лосося' },
  { id: 'trophy_master', name: 'Трофейный Карповик X', minLevel: 14, cost: 780, power: 1.9, maxDist: 36, preview: './rods/feeder.png', desc: 'Топовое силовое удилище на сома и трофейного карпа' },
];

export const REEL_MODELS = [
  { id: 'basic_reel', name: 'Инерционная «Старт»', minLevel: 1, cost: 0, speed: 1.0, desc: 'Простая базовая катушка' },
  { id: 'silver_2000', name: 'Безынерционная 2000S', minLevel: 3, cost: 110, speed: 1.18, desc: 'Плавный ход и быстрая подмотка (+18%)' },
  { id: 'gold_4000', name: 'Силовая Gold 4000', minLevel: 7, cost: 280, speed: 1.38, desc: 'Усиленный редуктор для тяжёлой рыбы (+38%)' },
  { id: 'baitrunner_pro', name: 'Байтраннер Pro 6000', minLevel: 12, cost: 560, speed: 1.65, desc: 'Профессиональная тяговая катушка (+65%)' },
];

export const LINE_MODELS = [
  { id: 'mono_020', name: 'Монофил 0.20 мм (4 кг)', minLevel: 1, cost: 0, resist: 1.0, desc: 'Базовая леска для некрупной рыбы' },
  { id: 'mono_030', name: 'Монофил 0.30 мм (8 кг)', minLevel: 2, cost: 85, resist: 0.84, desc: 'Снижает рост натяжения на 16%' },
  { id: 'fluoro_035', name: 'Флюорокарбон 0.35 мм (14 кг)', minLevel: 6, cost: 220, resist: 0.7, desc: 'Незаметна в воде, -30% к натяжению' },
  { id: 'braid_pro', name: 'Плетёнка PE X8 (25 кг)', minLevel: 11, cost: 480, resist: 0.54, desc: 'Максимальная прочность, -46% к натяжению' },
];

export function isTackleUnlocked(save, tackle) {
  if (!tackle) return false;
  if (save?.starterPackBought) return true;
  return (save?.level || 1) >= (tackle.minLevel || 1);
}

export function getRodModel(id) {
  const key = id && typeof id === 'object' ? id.selectedRod : id;
  return CATALOG_RODS.find((r) => r.id === key) || ROD_MODELS.find((r) => r.id === key) || CATALOG_RODS[0];
}

export function getReelModel(id) {
  const key = id && typeof id === 'object' ? id.selectedReel : id;
  return CATALOG_REELS.find((r) => r.id === key) || REEL_MODELS.find((r) => r.id === key) || CATALOG_REELS[0];
}

export function getLineModel(id) {
  const key = id && typeof id === 'object' ? id.selectedLine : id;
  return CATALOG_LINES.find((l) => l.id === key) || LINE_MODELS.find((l) => l.id === key) || CATALOG_LINES[0];
}

export function getHookModel(id) {
  const key = id && typeof id === 'object' ? id.selectedHook : id;
  return CATALOG_HOOKS.find((h) => h.id === key) || CATALOG_HOOKS[0];
}

export function getLeaderModel(id) {
  const key = id && typeof id === 'object' ? id.selectedLeader : id;
  return CATALOG_LEADERS.find((l) => l.id === key) || CATALOG_LEADERS[0];
}

export function getFeederModel(id) {
  const key = id && typeof id === 'object' ? id.selectedFeeder : id;
  return CATALOG_FEEDERS.find((f) => f.id === key) || CATALOG_FEEDERS[0];
}

export function getTackleById(id) {
  return TACKLES.find((t) => t.id === id) || TACKLES[0];
}

export const DRAG_LEVELS = [
  { name: 'Слабо', pct: 35, color: '#34d399', pullMult: 0.72, tensionRate: 0.58, slipAt: 42, desc: 'бережно, почти без риска обрыва' },
  { name: 'Норм', pct: 65, color: '#fbbf24', pullMult: 1.0, tensionRate: 1.0, slipAt: 68, desc: 'баланс скорости и безопасности' },
  { name: 'Жёстко', pct: 95, color: '#ef4444', pullMult: 1.32, tensionRate: 1.48, slipAt: 90, desc: 'быстро, но следите за натяжением' },
];

export const SEASONS = [
  { id: 'spring', name: 'Весна', icon: '🌸', foliage: '#4ade80', foliageDark: '#15803d', waterTop: '#1d4f6e', waterBot: '#0f2d45' },
  { id: 'summer', name: 'Лето', icon: '☀️', foliage: '#16a34a', foliageDark: '#14532d', waterTop: '#1a4b6b', waterBot: '#0c233a' },
  { id: 'autumn', name: 'Осень', icon: '🍂', foliage: '#f59e0b', foliageDark: '#92400e', waterTop: '#244760', waterBot: '#0e2236' },
  { id: 'winter', name: 'Зима', icon: '❄️', foliage: '#e2e8f0', foliageDark: '#64748b', waterTop: '#bae6fd', waterBot: '#38bdf8' },
];

export const LOCATIONS = [
  { id: 'bay', name: 'Тихий затон', cost: 0, bonus: 'Карась, Краснопёрка, Линь, Карп', mult: 1.0, bgImage: './locations/bay.jpg', water: { top: 0.43, bot: 0.88, tl: 0.10, tr: 0.90, bl: 0.12, br: 0.88 } },
  { id: 'river', name: 'Лесная река', cost: 180, bonus: 'Щука, Судак, Жерех, Налим', mult: 1.25, bgImage: './locations/river.jpg', water: { top: 0.46, bot: 0.86, tl: 0.32, tr: 0.68, bl: 0.12, br: 0.88 } },
  { id: 'lake', name: 'Глубокое озеро', cost: 420, bonus: 'Карп, Белый амур, Линь, Сом', mult: 1.55, bgImage: './locations/lake.jpg', water: { top: 0.43, bot: 0.89, tl: 0.10, tr: 0.90, bl: 0.12, br: 0.88 } },
  { id: 'mountain', name: 'Горная река', cost: 680, bonus: 'Форель, Хариус, Голец, Жерех', mult: 1.85, bgImage: './locations/mountain.jpg', water: { top: 0.48, bot: 0.85, tl: 0.34, tr: 0.68, bl: 0.20, br: 0.84 } },
  { id: 'nightpond', name: 'Ночной пруд', cost: 950, bonus: 'Угорь, Налим, Белый амур, Сом', mult: 2.1, bgImage: './locations/nightpond.jpg', water: { top: 0.47, bot: 0.89, tl: 0.12, tr: 0.88, bl: 0.12, br: 0.88 } },
  { id: 'karelia', name: 'Карелия (Ладога)', cost: 1200, bonus: 'Лосось, Форель, Голец, Щука', mult: 2.35, bgImage: './locations/karelia.jpg', water: { top: 0.41, bot: 0.87, tl: 0.24, tr: 0.90, bl: 0.14, br: 0.88 } },
  { id: 'baikal', name: 'Озеро Байкал', cost: 1600, bonus: 'Омуль, Таймень, Голец, Налим', mult: 2.7, bgImage: './locations/baikal.jpg', water: { top: 0.44, bot: 0.86, tl: 0.28, tr: 0.92, bl: 0.18, br: 0.90 } },
  { id: 'amazon', name: 'Река Амазонка', cost: 2200, bonus: 'Арапайма, Павлиний окунь, Краснохвостый сом', mult: 3.1, bgImage: './locations/amazon.jpg', water: { top: 0.48, bot: 0.88, tl: 0.12, tr: 0.90, bl: 0.18, br: 0.90 } },
  { id: 'volga', name: 'Дельта Волги', cost: 2900, bonus: 'Сазан, Толстолобик, Белуга, Сом', mult: 3.45, bgImage: './locations/volga.jpg', water: { top: 0.44, bot: 0.89, tl: 0.10, tr: 0.84, bl: 0.10, br: 0.86 } },
  { id: 'fjord', name: 'Норвежский фьорд', cost: 3800, bonus: 'Треска, Палтус, Скумбрия, Лосось', mult: 3.9, bgImage: './locations/fjord.jpg', water: { top: 0.52, bot: 0.89, tl: 0.08, tr: 0.68, bl: 0.10, br: 0.90 } },
];

export const RARITY = {
  common: { label: 'Обычная', color: '#cbd5e1', xp: 14 },
  rare: { label: 'Редкая', color: '#38bdf8', xp: 28 },
  epic: { label: 'Трофейная', color: '#fbbf24', xp: 45 },
};

export const MORPHS = {
  normal: { id: 'normal', label: '', mult: 1.0 },
  albino: { id: 'albino', label: 'Альбинос', mult: 1.65 },
  golden: { id: 'golden', label: 'Золотой отлив', mult: 1.9 },
  scar: { id: 'scar', label: 'Шрам', mult: 1.45 },
};

export const PREDATOR_IDS = ['pike', 'zander', 'perch', 'trout', 'grayling', 'salmon', 'taimen', 'piranha', 'arapaima', 'asp', 'char', 'peacock_bass', 'beluga', 'mackerel', 'cod', 'halibut'];

// Матрица правил питания: для каждой новой рыбы достаточно указать `diet`
// (опционально можно добавить `extraBaits: [...]` для редких исключений).
export const DIET_RULES = {
  peaceful: {
    label: 'Мирная',
    allowed: ['bread', 'corn', 'dough', 'boilie', 'honey_dough', 'worm', 'maggot', 'bloodworm', 'sandwich', 'mormyshka'],
  },
  carp: {
    label: 'Карповая',
    allowed: ['bread', 'corn', 'dough', 'boilie', 'honey_dough', 'worm', 'nightcrawler', 'maggot', 'sandwich', 'worm_bundle'],
  },
  omnivore: {
    label: 'Всеядная',
    allowed: ['worm', 'maggot', 'bloodworm', 'nightcrawler', 'sandwich', 'worm_bundle', 'bread', 'corn', 'dough', 'honey_dough', 'lure', 'spinner', 'wobbler', 'crank', 'popper', 'mormyshka'],
  },
  predator: {
    label: 'Хищник',
    allowed: ['livebait', 'lure', 'spinner', 'twister', 'wobbler', 'crank', 'popper', 'worm', 'bloodworm', 'sandwich', 'worm_bundle', 'mormyshka'],
  },
  bottom_predator: {
    label: 'Донный хищник',
    allowed: ['livebait', 'nightcrawler', 'worm', 'sandwich', 'worm_bundle', 'lure', 'twister', 'wobbler', 'crank'],
  },
  salmonid: {
    label: 'Лососёвая',
    allowed: ['lure', 'spinner', 'twister', 'wobbler', 'crank', 'worm', 'maggot', 'bloodworm', 'sandwich', 'mormyshka'],
  },
};

export function isFishAllowedForBait(species, baitId) {
  if (!species) return false;
  if (species.extraBaits && species.extraBaits.includes(baitId)) return true;
  const rule = DIET_RULES[species.diet];
  if (!rule) return true;
  return rule.allowed.includes(baitId);
}

export const FISH_SPECIES = [
  { id: 'crucian', name: 'Карась', diet: 'peaceful', rarity: 'common', minW: 0.25, maxW: 1.6, basePrice: 18, baits: ['worm', 'bread', 'corn', 'maggot', 'dough'], locs: ['bay', 'lake', 'nightpond'], body: '#d4a359', belly: '#f6e7c1', fin: '#a16207', str: 0.7 },
  { id: 'roach', name: 'Плотва', diet: 'peaceful', rarity: 'common', minW: 0.15, maxW: 0.9, basePrice: 16, baits: ['worm', 'bread', 'corn', 'maggot', 'bloodworm', 'mormyshka'], locs: ['bay', 'river'], body: '#cbd5e1', belly: '#f8fafc', fin: '#ef4444', str: 0.6 },
  { id: 'perch', name: 'Окунь', diet: 'predator', rarity: 'common', minW: 0.2, maxW: 1.4, basePrice: 22, baits: ['worm', 'lure', 'wobbler', 'twister', 'bloodworm', 'spinner', 'mormyshka', 'popper'], locs: ['bay', 'river', 'lake', 'karelia'], body: '#4d7c0f', belly: '#fef08a', fin: '#ea580c', str: 0.85 },
  { id: 'chub', name: 'Голавль', diet: 'omnivore', rarity: 'rare', minW: 0.5, maxW: 2.8, basePrice: 36, baits: ['lure', 'worm', 'bread', 'corn', 'wobbler', 'spinner', 'popper'], locs: ['river', 'mountain'], body: '#64748b', belly: '#e2e8f0', fin: '#dc2626', str: 1.0 },
  { id: 'bream', name: 'Лещ', diet: 'peaceful', rarity: 'common', minW: 0.6, maxW: 3.2, basePrice: 30, baits: ['worm', 'bread', 'corn', 'boilie', 'maggot', 'bloodworm', 'dough'], locs: ['bay', 'lake', 'nightpond', 'volga'], body: '#94a3b8', belly: '#f1f5f9', fin: '#475569', str: 0.85 },
  { id: 'pike', name: 'Щука', diet: 'predator', rarity: 'rare', minW: 0.9, maxW: 6.5, basePrice: 52, baits: ['lure', 'wobbler', 'twister', 'livebait', 'popper'], locs: ['bay', 'river', 'lake', 'karelia', 'volga'], body: '#3f6212', belly: '#ecfccb', fin: '#b45309', str: 1.28 },
  { id: 'zander', name: 'Судак', diet: 'predator', rarity: 'rare', minW: 0.8, maxW: 5.4, basePrice: 58, baits: ['lure', 'wobbler', 'twister', 'livebait', 'crank', 'mormyshka'], locs: ['river', 'lake', 'karelia', 'volga'], body: '#475569', belly: '#f1f5f9', fin: '#334155', str: 1.2 },
  { id: 'carp', name: 'Карп', diet: 'carp', rarity: 'epic', minW: 1.5, maxW: 9.8, basePrice: 68, baits: ['bread', 'worm', 'corn', 'boilie', 'dough'], locs: ['bay', 'lake', 'nightpond'], body: '#b45309', belly: '#fde68a', fin: '#d97706', str: 1.38 },
  { id: 'catfish', name: 'Сом', diet: 'bottom_predator', rarity: 'epic', minW: 2.2, maxW: 14.5, basePrice: 88, baits: ['worm', 'lure', 'nightcrawler', 'twister', 'livebait'], locs: ['river', 'lake', 'nightpond', 'amazon', 'volga'], body: '#334155', belly: '#94a3b8', fin: '#1e293b', str: 1.55 },
  { id: 'trout', name: 'Форель', diet: 'salmonid', rarity: 'rare', minW: 0.6, maxW: 4.2, basePrice: 66, baits: ['lure', 'wobbler', 'twister', 'worm', 'spinner', 'crank'], locs: ['mountain', 'karelia'], body: '#0f766e', belly: '#fbcfe8', fin: '#f43f5e', str: 1.25 },
  { id: 'grayling', name: 'Хариус', diet: 'salmonid', rarity: 'rare', minW: 0.4, maxW: 2.4, basePrice: 60, baits: ['lure', 'wobbler', 'worm', 'maggot', 'spinner'], locs: ['mountain', 'baikal'], body: '#6366f1', belly: '#e0e7ff', fin: '#a855f7', str: 1.05 },
  { id: 'eel', name: 'Угорь', diet: 'bottom_predator', rarity: 'epic', minW: 0.7, maxW: 4.8, basePrice: 96, baits: ['nightcrawler', 'worm', 'twister', 'livebait'], locs: ['nightpond', 'lake'], body: '#1e293b', belly: '#94a3b8', fin: '#475569', str: 1.42 },
  { id: 'salmon', name: 'Ладожский лосось', diet: 'salmonid', rarity: 'epic', minW: 1.8, maxW: 11.5, basePrice: 112, baits: ['lure', 'wobbler', 'twister', 'crank', 'spinner'], locs: ['karelia', 'fjord'], body: '#3b82f6', belly: '#f1f5f9', fin: '#e11d48', str: 1.5 },
  { id: 'omul', name: 'Байкальский омуль', diet: 'salmonid', rarity: 'rare', minW: 0.45, maxW: 2.8, basePrice: 88, baits: ['mormyshka', 'spinner', 'bloodworm', 'maggot', 'lure'], locs: ['baikal'], body: '#64748b', belly: '#f8fafc', fin: '#38bdf8', str: 1.1 },
  { id: 'taimen', name: 'Сибирский таймень', diet: 'predator', rarity: 'epic', minW: 3.5, maxW: 24.0, basePrice: 165, baits: ['crank', 'wobbler', 'livebait', 'twister', 'lure'], locs: ['baikal'], body: '#475569', belly: '#e2e8f0', fin: '#dc2626', str: 1.72 },
  { id: 'piranha', name: 'Пиранья', diet: 'predator', rarity: 'rare', minW: 0.5, maxW: 3.2, basePrice: 98, baits: ['livebait', 'nightcrawler', 'worm', 'popper', 'spinner'], locs: ['amazon'], body: '#475569', belly: '#ef4444', fin: '#b91c1c', str: 1.38 },
  { id: 'arapaima', name: 'Арапайма', diet: 'predator', rarity: 'epic', minW: 8.0, maxW: 45.0, basePrice: 240, baits: ['livebait', 'crank', 'popper', 'twister'], locs: ['amazon'], body: '#166534', belly: '#f97316', fin: '#dc2626', str: 1.92 },
  { id: 'rudd', name: 'Краснопёрка', diet: 'peaceful', rarity: 'common', minW: 0.15, maxW: 1.1, basePrice: 19, baits: ['maggot', 'bread', 'corn', 'worm', 'bloodworm'], locs: ['bay', 'river'], body: '#b4943e', belly: '#f5edd6', fin: '#dc2626', str: 0.65 },
  { id: 'tench', name: 'Линь', diet: 'carp', rarity: 'rare', minW: 0.4, maxW: 3.8, basePrice: 44, baits: ['worm', 'nightcrawler', 'corn', 'dough', 'boilie'], locs: ['bay', 'lake', 'nightpond'], body: '#4d5d28', belly: '#b5a654', fin: '#2f3a18', str: 1.08 },
  { id: 'grass_carp', name: 'Белый амур', diet: 'carp', rarity: 'epic', minW: 2.0, maxW: 16.0, basePrice: 82, baits: ['corn', 'boilie', 'dough', 'bread'], locs: ['lake', 'nightpond'], body: '#787e5c', belly: '#e7e5d8', fin: '#525742', str: 1.52 },
  { id: 'asp', name: 'Жерех', diet: 'predator', rarity: 'rare', minW: 0.8, maxW: 5.8, basePrice: 62, baits: ['popper', 'spinner', 'wobbler', 'lure', 'crank'], locs: ['river', 'mountain', 'volga'], body: '#64748b', belly: '#f1f5f9', fin: '#b91c1c', str: 1.32 },
  { id: 'burbot', name: 'Налим', diet: 'bottom_predator', rarity: 'rare', minW: 0.7, maxW: 6.2, basePrice: 74, baits: ['livebait', 'nightcrawler', 'worm', 'twister'], locs: ['river', 'nightpond', 'baikal'], body: '#5c4d2e', belly: '#c2b48b', fin: '#3b301c', str: 1.24 },
  { id: 'char', name: 'Арктический голец', diet: 'salmonid', rarity: 'rare', minW: 0.5, maxW: 4.8, basePrice: 78, baits: ['spinner', 'crank', 'wobbler', 'mormyshka', 'lure'], locs: ['mountain', 'karelia', 'baikal'], body: '#475569', belly: '#ea580c', fin: '#dc2626', str: 1.34 },
  { id: 'peacock_bass', name: 'Павлиний окунь', diet: 'predator', rarity: 'rare', minW: 1.2, maxW: 9.5, basePrice: 128, baits: ['popper', 'crank', 'wobbler', 'livebait', 'spinner'], locs: ['amazon'], body: '#a18a21', belly: '#e5c158', fin: '#dc2626', str: 1.56 },
  { id: 'redtail_catfish', name: 'Краснохвостый сом', diet: 'bottom_predator', rarity: 'epic', minW: 4.5, maxW: 38.0, basePrice: 215, baits: ['livebait', 'nightcrawler', 'twister', 'crank'], locs: ['amazon'], body: '#3f3b36', belly: '#f5f0e1', fin: '#dc2626', str: 1.86 },
  { id: 'sazan', name: 'Сазан', diet: 'carp', rarity: 'rare', minW: 1.5, maxW: 22.0, basePrice: 118, baits: ['boilie', 'corn', 'dough', 'nightcrawler', 'worm'], locs: ['volga', 'lake'], body: '#a16207', belly: '#fde68a', fin: '#b45309', str: 1.62 },
  { id: 'silver_carp', name: 'Толстолобик', diet: 'peaceful', rarity: 'rare', minW: 2.0, maxW: 26.0, basePrice: 132, baits: ['dough', 'corn', 'bread', 'boilie', 'maggot'], locs: ['volga', 'lake'], body: '#94a3b8', belly: '#f8fafc', fin: '#64748b', str: 1.58 },
  { id: 'beluga', name: 'Белуга', diet: 'bottom_predator', rarity: 'epic', minW: 15.0, maxW: 120.0, basePrice: 310, baits: ['livebait', 'nightcrawler', 'twister', 'crank'], locs: ['volga'], body: '#475569', belly: '#e2e8f0', fin: '#334155', str: 2.15 },
  { id: 'mackerel', name: 'Скумбрия', diet: 'predator', rarity: 'common', minW: 0.3, maxW: 1.8, basePrice: 72, baits: ['spinner', 'lure', 'wobbler', 'popper', 'worm'], locs: ['fjord'], body: '#0284c7', belly: '#f0f9ff', fin: '#0369a1', str: 1.12 },
  { id: 'cod', name: 'Треска', diet: 'bottom_predator', rarity: 'rare', minW: 1.5, maxW: 24.0, basePrice: 165, baits: ['twister', 'livebait', 'lure', 'crank', 'nightcrawler'], locs: ['fjord'], body: '#57534e', belly: '#f5f5f4', fin: '#44403c', str: 1.68 },
  { id: 'halibut', name: 'Палтус', diet: 'bottom_predator', rarity: 'epic', minW: 6.0, maxW: 85.0, basePrice: 340, baits: ['livebait', 'twister', 'crank', 'nightcrawler'], locs: ['fjord'], body: '#3f3f46', belly: '#e4e4e7', fin: '#27272a', str: 2.2 },
];

export const QUEST_POOL = [
  { title: 'Поймать 3 рыбы', target: 3, reward: 60, check: (f) => !f.isSpecial },
  { title: 'Поймать рыбу от 1 кг', target: 1, reward: 75, check: (f) => !f.isSpecial && f.weight >= 1.0 },
  { title: 'Поймать хищника (Щука/Судак/Окунь/Форель)', target: 2, reward: 95, check: (f) => PREDATOR_IDS.includes(f.id) },
  { title: 'Поймать трофейную рыбу', target: 1, reward: 140, check: (f) => !!f.isTrophy },
];

export const CHALLENGE_POOL = [
  { title: 'Поймать 2 рыбы на донку', target: 2, reward: 90, check: (f, ctx) => !f.isSpecial && ctx.tackleId === 'feeder' },
  { title: 'Поймать трофей без подсака', target: 1, reward: 130, check: (f, ctx) => !!f.isTrophy && !ctx.usedNet },
  { title: 'Поймать хищника на рывках', target: 1, reward: 110, check: (f, ctx) => PREDATOR_IDS.includes(f.id) && ctx.tackleId === 'spinning' && ctx.tempo === 'jerk' },
];

export const ACHIEVEMENTS = [
  { id: 'first_catch', title: 'Первый улов', desc: 'Поймать первую рыбу', reward: 40, target: 1, getVal: (s) => s.caughtCount || 0 },
  { id: 'trophies_5', title: 'Охотник за трофеями', desc: 'Поймать 5 трофейных рыб', reward: 150, target: 5, getVal: (s) => s.trophyCount || 0 },
  { id: 'giant_8kg', title: 'Речной гигант', desc: 'Поймать рыбу весом от 8 кг', reward: 180, target: 8, getVal: (s) => Number((s.record?.weight || 0).toFixed(1)) },
  { id: 'morphs_3', title: 'Редкий окрас', desc: 'Поймать 3 рыбы с редким окрасом', reward: 160, target: 3, getVal: (s) => s.morphCount || 0 },
  { id: 'release_5', title: 'Поймал — отпусти', desc: 'Отпустить на волю 5 рыб', reward: 120, target: 5, getVal: (s) => s.releasedCount || 0 },
  { id: 'all_locs', title: 'Путешественник', desc: 'Открыть все 8 водоёмов', reward: 320, target: 8, getVal: (s) => (s.unlockedLocations || []).length },
  { id: 'tourney_win', title: 'Чемпион затона', desc: 'Выиграть 1 турнир', reward: 200, target: 1, getVal: (s) => s.tournamentsWon || 0 },
  { id: 'collector_8', title: 'Ихтиолог', desc: 'Открыть 10 видов в альбоме', reward: 260, target: 10, getVal: (s) => Object.keys(s.encyclopedia || {}).length },
];

export const TOURNAMENT_MODES = [
  { id: 'total_weight', title: 'Макс. общий вес', desc: 'Наберите наибольший суммарный вес за 3 мин.', unit: 'кг', duration: 180 },
  { id: 'biggest_fish', title: 'Крупнейший трофей', desc: 'Поймайте самую тяжёлую рыбу за 3 мин.', unit: 'кг', duration: 180 },
  { id: 'predator_hunt', title: 'Охота на хищника', desc: 'Суммарный вес хищников за 3 мин.', unit: 'кг', duration: 180 },
];

export const BOT_NAMES = ['Иван К.', 'Сергей М.', 'Алексей В.', 'Дмитрий С.', 'Олег Р.'];

export const ANGLER_RANKS = [
  { rank: 1, name: 'Новичок', minLevel: 1 },
  { rank: 2, name: 'Любитель', minLevel: 3 },
  { rank: 3, name: 'Рыболов', minLevel: 6 },
  { rank: 4, name: 'Опытный', minLevel: 10 },
  { rank: 5, name: 'Мастер', minLevel: 15 },
  { rank: 6, name: 'Профи', minLevel: 22 },
  { rank: 7, name: 'Легенда', minLevel: 30 },
];

export const PROFILE_SKILLS = [
  { id: 'trophy', name: 'Трофейное чутьё', desc: '+1% к шансу поимки трофейной рыбы', max: 20 },
  { id: 'power', name: 'Силовое вываживание', desc: '+2% к силе подтяжки и усталости рыбы', max: 20 },
  { id: 'bite', name: 'Вкусная наживка', desc: '+2% к скорости поклёвки рыбы', max: 20 },
  { id: 'trade', name: 'Выгодная торговля', desc: '+2% к цене продажи улова', max: 20 },
];

export const PROFILE_TITLES = [
  { id: 'novice', name: 'Новичок', req: 'Доступен сразу', check: () => true },
  { id: 'trophy_hunter', name: 'Охотник за трофеями', req: '5 трофеев', check: (s) => (s.trophyCount || 0) >= 5 },
  { id: 'giant_slayer', name: 'Речной гигант', req: 'Рыба от 8 кг', check: (s) => (s.record?.weight || 0) >= 8 },
  { id: 'champion', name: 'Чемпион затона', req: 'Победа в турнире', check: (s) => (s.tournamentsWon || 0) >= 1 },
  { id: 'ichthyologist', name: 'Ихтиолог', req: '10+ видов в альбоме', check: (s) => Object.keys(s.encyclopedia || {}).length >= 10 },
  { id: 'traveler', name: 'Путешественник', req: 'Все 8 водоёмов', check: (s) => (s.unlockedLocations || []).length >= 8 },
];

export const MYSTERY_POOLS = {
  week1: [
    { type: 'bait', id: 'maggot', qty: 20, label: 'Опарыш — 20 шт', icon: './baits/maggot.png', weight: 30 },
    { type: 'bait', id: 'dough', qty: 15, label: 'Мастырка — 15 шт', icon: './baits/dough.png', weight: 28 },
    { type: 'xp_boost', qty: 10, label: '×2 опыта на 10 рыб', icon: './ui/icons/pass.png', weight: 20 },
    { type: 'coins', qty: 120, label: '120 серебра', icon: './ui/icons/silver.png', weight: 16 },
    { type: 'gold', qty: 1, label: '1 золото', icon: './ui/icons/gold.png', weight: 4.5, rare: true },
    { type: 'gold', qty: 3, label: '3 золота', icon: './ui/icons/gold.png', weight: 1.5, rare: true },
  ],
  week2: [
    { type: 'bait', id: 'boilie', qty: 15, label: 'Бойл — 15 шт', icon: './baits/boilie.png', weight: 28 },
    { type: 'bait', id: 'livebait', qty: 8, label: 'Живец — 8 шт', icon: './baits/livebait.png', weight: 26 },
    { type: 'xp_boost', qty: 15, label: '×2 опыта на 15 рыб', icon: './ui/icons/pass.png', weight: 20 },
    { type: 'coins', qty: 220, label: '220 серебра', icon: './ui/icons/silver.png', weight: 17 },
    { type: 'gold', qty: 2, label: '2 золота', icon: './ui/icons/gold.png', weight: 6, rare: true },
    { type: 'gold', qty: 5, label: '5 золота', icon: './ui/icons/gold.png', weight: 3, rare: true },
  ],
};

export const DAILY_REWARDS = [
  { day: 1, title: '75 сер.', icon: './ui/icons/silver.png', items: [{ type: 'coins', qty: 75 }] },
  { day: 2, title: 'Опарыш + Кукуруза', sub: '×15 / ×10', icon: './baits/maggot.png', items: [{ type: 'bait', id: 'maggot', qty: 15 }, { type: 'bait', id: 'corn', qty: 10 }] },
  { day: 3, title: 'Тайник', sub: 'до 3 🪙', mystery: 'week1', icon: './ui/icons/stash.png' },
  { day: 4, title: 'Выползок', sub: '×10', icon: './baits/nightcrawler.png', items: [{ type: 'bait', id: 'nightcrawler', qty: 10 }] },
  { day: 5, title: 'Мастырка + сер.', sub: '×12 / 100', icon: './baits/dough.png', items: [{ type: 'bait', id: 'dough', qty: 12 }, { type: 'coins', qty: 100 }] },
  { day: 6, title: 'Живец', sub: '×5', icon: './baits/livebait.png', items: [{ type: 'bait', id: 'livebait', qty: 5 }] },
  { day: 7, wide: true, title: '2 🪙 + Бойл ×10 + 150 сер.', icon: './ui/icons/gold.png', items: [{ type: 'gold', qty: 2 }, { type: 'bait', id: 'boilie', qty: 10 }, { type: 'coins', qty: 150 }] },
  { day: 8, title: '120 сер.', icon: './ui/icons/silver.png', items: [{ type: 'coins', qty: 120 }] },
  { day: 9, title: 'Мотыль + Вертушка', sub: '×20 / ×5', icon: './baits/bloodworm.png', items: [{ type: 'bait', id: 'bloodworm', qty: 20 }, { type: 'bait', id: 'spinner', qty: 5 }] },
  { day: 10, title: 'Тайник', sub: 'до 5 🪙', mystery: 'week2', icon: './ui/icons/stash.png' },
  { day: 11, title: 'Живец', sub: '×8', icon: './baits/livebait.png', items: [{ type: 'bait', id: 'livebait', qty: 8 }] },
  { day: 12, title: 'Бойл + сер.', sub: '×12 / 200', icon: './baits/boilie.png', items: [{ type: 'bait', id: 'boilie', qty: 12 }, { type: 'coins', qty: 200 }] },
  { day: 13, title: 'ЖОР ×2', sub: '5 мин', icon: './ui/icons/chum.png', items: [{ type: 'zhor', qty: 300 }] },
  { day: 14, wide: true, title: '5 🪙 + VIP 1 день + 300 сер.', icon: './ui/icons/vip.png', items: [{ type: 'gold', qty: 5 }, { type: 'vip', qty: 1 }, { type: 'coins', qty: 300 }] },
];

export const NPC_LINES = [
  'Попробуй закинуть в стайку!',
  'На хлеб карп идёт отлично!',
  'Ночью сом и угорь активнее клюют!',
  'На спиннинге веди приманку удержанием!',
  'Зимой бури лунку тапом по льду!',
  'Отпустишь рыбу — получишь больше опыта!',
];

export const LOCATION_BOSSES = {
  bay: { id: 'catfish', bossName: 'Старый Дед-Сом', weight: 38.5, morph: 'golden', goldReward: 3, str: 1.95 },
  river: { id: 'pike', bossName: 'Призрак Омута', weight: 18.4, morph: 'albino', goldReward: 3, str: 1.85 },
  lake: { id: 'carp', bossName: 'Зеркальный Царь', weight: 28.6, morph: 'golden', goldReward: 3, str: 1.95 },
  mountain: { id: 'trout', bossName: 'Радужный Владыка', weight: 11.8, morph: 'scar', goldReward: 3, str: 1.85 },
  nightpond: { id: 'catfish', bossName: 'Ночной Левиафан', weight: 46.2, morph: 'scar', goldReward: 3, str: 2.1 },
  karelia: { id: 'salmon', bossName: 'Ладожский Король', weight: 24.5, morph: 'golden', goldReward: 3, str: 2.05 },
  baikal: { id: 'taimen', bossName: 'Царь-Таймень', weight: 42.0, morph: 'scar', goldReward: 3, str: 2.15 },
  amazon: { id: 'arapaima', bossName: 'Древняя Арапайма', weight: 92.0, morph: 'golden', goldReward: 3, str: 2.3 },
  volga: { id: 'beluga', bossName: 'Царь-Белуга', weight: 118.0, morph: 'albino', goldReward: 4, str: 2.35 },
  fjord: { id: 'halibut', bossName: 'Повелитель Фьорда', weight: 88.0, morph: 'golden', goldReward: 4, str: 2.4 },
};

// 3 секретные точки на каждом из 10 водоёмов (открываются первым забросом туда -> +25 сер. и бонус к трофеям!)
export const SECRET_SPOTS_BY_LOC = {
  bay: [
    { id: 'bay_lily', name: 'Окно в кувшинках', x: 0.28, y: 0.62 },
    { id: 'bay_snag', name: 'Затопленная коряга', x: 0.72, y: 0.56 },
    { id: 'bay_pit', name: 'Тихая ямка', x: 0.50, y: 0.50 },
  ],
  river: [
    { id: 'riv_eddy', name: 'Обратное течение', x: 0.36, y: 0.58 },
    { id: 'riv_edge', name: 'Бровка у ивы', x: 0.64, y: 0.54 },
    { id: 'riv_deep', name: 'Омут за поворотом', x: 0.50, y: 0.50 },
  ],
  lake: [
    { id: 'lak_drop', name: 'Дальний свал', x: 0.30, y: 0.52 },
    { id: 'lak_reed', name: 'Кромка тростника', x: 0.75, y: 0.64 },
    { id: 'lak_pit', name: 'Карповая яма', x: 0.52, y: 0.58 },
  ],
  mountain: [
    { id: 'mnt_rock', name: 'За валуном', x: 0.42, y: 0.56 },
    { id: 'mnt_riff', name: 'Перекат форели', x: 0.58, y: 0.52 },
    { id: 'mnt_pool', name: 'Чистый плёс', x: 0.48, y: 0.68 },
  ],
  nightpond: [
    { id: 'np_lotus', name: 'Ночной коряжник', x: 0.28, y: 0.58 },
    { id: 'np_deep', name: 'Сомовья яма', x: 0.52, y: 0.52 },
    { id: 'np_shore', name: 'Тихий заливчик', x: 0.74, y: 0.66 },
  ],
  karelia: [
    { id: 'kar_shelf', name: 'Гранитный уступ', x: 0.34, y: 0.54 },
    { id: 'kar_deep', name: 'Лососёвый фарватер', x: 0.62, y: 0.49 },
    { id: 'kar_bay', name: 'Ладожская банка', x: 0.50, y: 0.66 },
  ],
  baikal: [
    { id: 'bai_cliff', name: 'Подводная скала', x: 0.36, y: 0.55 },
    { id: 'bai_abyss', name: 'Холодный свал', x: 0.66, y: 0.50 },
    { id: 'bai_shoal', name: 'Омулёвая коса', x: 0.52, y: 0.66 },
  ],
  amazon: [
    { id: 'ama_root', name: 'Корни мангров', x: 0.26, y: 0.60 },
    { id: 'ama_chan', name: 'Русло арапаймы', x: 0.54, y: 0.53 },
    { id: 'ama_back', name: 'Тёплая заводь', x: 0.76, y: 0.64 },
  ],
  volga: [
    { id: 'vol_lotus', name: 'Лотосовое окно', x: 0.68, y: 0.60 },
    { id: 'vol_pit', name: 'Белужья яма', x: 0.44, y: 0.50 },
    { id: 'vol_reed', name: 'Сазанья протока', x: 0.26, y: 0.58 },
  ],
  fjord: [
    { id: 'fjo_wall', name: 'Под скалой фьорда', x: 0.24, y: 0.58 },
    { id: 'fjo_deep', name: 'Впадина палтуса', x: 0.50, y: 0.56 },
    { id: 'fjo_cape', name: 'У северного мыса', x: 0.70, y: 0.66 },
  ],
};

// Экзамены на разряд (вечная скидка в Лавке + медаль у ника)
export const RANK_EXAMS = [
  {
    level: 1,
    title: 'III Разряд · Любитель',
    discountPct: 5,
    rewardGold: 1,
    desc: 'Поймайте 5 рыб на поплавок',
    target: 5,
    check: (f, ctx) => !f.isSpecial && ctx.tackleId === 'float',
  },
  {
    level: 2,
    title: 'II Разряд · Рыболов',
    discountPct: 8,
    rewardGold: 2,
    desc: 'Поймайте 3 хищников на спиннинг',
    target: 3,
    check: (f, ctx) => !f.isSpecial && ctx.tackleId === 'spinning' && PREDATOR_IDS.includes(f.id),
  },
  {
    level: 3,
    title: 'I Разряд · Мастер',
    discountPct: 12,
    rewardGold: 3,
    desc: 'Поймайте 3 трофейные рыбы',
    target: 3,
    check: (f) => !f.isSpecial && !!f.isTrophy,
  },
  {
    level: 4,
    title: 'КМС · Профи Затона',
    discountPct: 15,
    rewardGold: 5,
    desc: 'Поймайте 2 гигантов от 10 кг',
    target: 2,
    check: (f) => !f.isSpecial && (f.weight || 0) >= 10,
  },
];
