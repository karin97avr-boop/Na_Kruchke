// Полный каталог «Лавки рыболова» (12 категорий, ~85 товаров).
// Везде, где нет отдельной картинки, используется аккуратная заглушка (placeholder),
// которую легко заменить на свой PNG позже.

export const SHOP_CATS = [
  { id: 'float_rods', name: 'Поплавочные' },
  { id: 'spin_rods', name: 'Спиннинги' },
  { id: 'feeder_rods', name: 'Донные' },
  { id: 'reels', name: 'Катушки' },
  { id: 'lines', name: 'Лески' },
  { id: 'hooks', name: 'Крючки' },
  { id: 'leaders', name: 'Поводки' },
  { id: 'feeders', name: 'Кормушки' },
  { id: 'floats', name: 'Поплавки' },
  { id: 'baits', name: 'Наживки' },
  { id: 'lures', name: 'Приманки' },
  { id: 'chum', name: 'Прикормки' },
  { id: 'accessories', name: 'Аксессуары' },
  { id: 'exclusive', name: 'Эксклюзив' },
];

const toGold = (silver) => (silver <= 0 ? 0 : Math.max(1, Math.round((silver / 200) * 10) / 10));

export const CATALOG_RODS = [
  // Поплавочные удилища
  { id: 'bamboo', cat: 'float_rods', name: 'Бамбуковая классика', minLevel: 1, maxKg: 4, power: 1.0, maxDist: 22, cost: 0, goldCost: 0, icon: './rods/float.png', desc: 'Лёгкое стартовое удилище для ближней дистанции' },
  { id: 'fiberglass', cat: 'float_rods', name: 'Стеклопластик «Волга»', minLevel: 2, maxKg: 7, power: 1.18, maxDist: 25, cost: 90, goldCost: toGold(90), icon: './rods/float.png', desc: 'Упругий бланк, хорошо держит среднюю рыбу' },
  { id: 'float_oka', cat: 'float_rods', name: 'Матч «Ока-300»', minLevel: 4, maxKg: 12, power: 1.32, maxDist: 27, cost: 340, goldCost: toGold(340), icon: './rods/float.png', desc: 'Чувствительная поплавочная удочка на карпа и леща' },
  { id: 'float_don', cat: 'float_rods', name: 'Болонка «Дон-Pro»', minLevel: 6, maxKg: 18, power: 1.48, maxDist: 30, cost: 820, goldCost: toGold(820), icon: './rods/float.png', desc: 'Усиленный карбон для крупного карпа и амура' },
  { id: 'float_kama', cat: 'float_rods', name: 'Карбон «Кама-450»', minLevel: 9, maxKg: 26, power: 1.65, maxDist: 33, cost: 1950, goldCost: toGold(1950), icon: './rods/float.png', desc: 'Дальний заброс и мягкая амортизация рывков' },
  { id: 'float_ural', cat: 'float_rods', name: 'Трофей «Урал-М»', minLevel: 12, maxKg: 36, power: 1.82, maxDist: 35, cost: 4200, goldCost: toGold(4200), icon: './rods/float.png', desc: 'Мощнейший поплавочник для трофейной рыбы' },
  { id: 'float_baikal', cat: 'float_rods', name: 'Мастер «Байкал-50»', minLevel: 16, maxKg: 50, power: 2.02, maxDist: 38, cost: 8900, goldCost: toGold(8900), icon: './rods/float.png', desc: 'Флагманская поплавочная снасть на гигантов' },

  // Спиннинги
  { id: 'spin_start', cat: 'spin_rods', name: 'Спиннинг «Ручей»', minLevel: 3, maxKg: 6, power: 1.16, maxDist: 25, cost: 120, goldCost: toGold(120), icon: './rods/spinning.png', desc: 'Первый спиннинг для окуня, голавля и щуки' },
  { id: 'carbon_match', cat: 'spin_rods', name: 'Карбон «Ладога Match»', minLevel: 5, maxKg: 12, power: 1.38, maxDist: 28, cost: 260, goldCost: toGold(260), icon: './rods/spinning.png', desc: 'Лёгкий и мощный карбон для дальних забросов' },
  { id: 'heavy_spin', cat: 'spin_rods', name: 'Титановый Хэви-Про', minLevel: 8, maxKg: 22, power: 1.62, maxDist: 32, cost: 680, goldCost: toGold(680), icon: './rods/spinning.png', desc: 'Высокая тяга для крупной щуки, судака и лосося' },
  { id: 'spin_taiga', cat: 'spin_rods', name: 'Твичинг «Тайга-X»', minLevel: 11, maxKg: 32, power: 1.78, maxDist: 35, cost: 2400, goldCost: toGold(2400), icon: './rods/spinning.png', desc: 'Жёсткий строй для агрессивной рывковой проводки' },
  { id: 'spin_sibir', cat: 'spin_rods', name: 'Силовой «Сибирь-45»', minLevel: 14, maxKg: 45, power: 1.96, maxDist: 37, cost: 5600, goldCost: toGold(5600), icon: './rods/spinning.png', desc: 'Создан для тайменя и павлиньего окуня' },
  { id: 'spin_amazon', cat: 'spin_rods', name: 'Хищник «Амазонка-Pro»', minLevel: 18, maxKg: 60, power: 2.15, maxDist: 40, cost: 11500, goldCost: toGold(11500), icon: './rods/spinning.png', desc: 'Топовый спиннинг для охоты на арапайму' },

  // Донные удилища (фидеры)
  { id: 'feeder_start', cat: 'feeder_rods', name: 'Фидер «Берег-1»', minLevel: 5, maxKg: 10, power: 1.26, maxDist: 28, cost: 180, goldCost: toGold(180), icon: './rods/feeder.png', desc: 'Надёжный стартовый фидер для донной ловли' },
  { id: 'feeder_river', cat: 'feeder_rods', name: 'Фидер «Речник-20»', minLevel: 7, maxKg: 18, power: 1.48, maxDist: 31, cost: 540, goldCost: toGold(540), icon: './rods/feeder.png', desc: 'Чувствительный квивертип для течения и глубин' },
  { id: 'trophy_master', cat: 'feeder_rods', name: 'Трофейный Карповик X', minLevel: 10, maxKg: 30, power: 1.74, maxDist: 35, cost: 1350, goldCost: toGold(1350), icon: './rods/feeder.png', desc: 'Силовое удилище на сома, амура и трофейного карпа' },
  { id: 'feeder_deep', cat: 'feeder_rods', name: 'Глубинный «Омут-45»', minLevel: 14, maxKg: 45, power: 1.95, maxDist: 38, cost: 4800, goldCost: toGold(4800), icon: './rods/feeder.png', desc: 'Выдерживает мощные донные рывки сома и налима' },
  { id: 'feeder_titan', cat: 'feeder_rods', name: 'Карповик «Титан-65»', minLevel: 18, maxKg: 65, power: 2.18, maxDist: 42, cost: 12500, goldCost: toGold(12500), icon: './rods/feeder.png', desc: 'Сверхпрочный бланк для краснохвостого сома и гигантов' },

  // Эксклюзивные удилища
  { id: 'ex_float', cat: 'exclusive', subType: 'rod', name: 'Императорский Поплавок', minLevel: 1, maxKg: 90, power: 2.35, maxDist: 44, cost: 28000, goldCost: 120, icon: './rods/float.png', desc: 'Эксклюзивное золотое поплавочное удилище (90 кг)' },
  { id: 'ex_spin', cat: 'exclusive', subType: 'rod', name: 'Золотой Спиннинг X', minLevel: 1, maxKg: 100, power: 2.45, maxDist: 46, cost: 34000, goldCost: 145, icon: './rods/spinning.png', desc: 'Эксклюзивный спиннинг с максимальной тягой (100 кг)' },
  { id: 'ex_feeder', cat: 'exclusive', subType: 'rod', name: 'Легендарный Карповик', minLevel: 1, maxKg: 120, power: 2.55, maxDist: 48, cost: 40000, goldCost: 170, icon: './rods/feeder.png', desc: 'Эксклюзивная донка на любую легендарную рыбу (120 кг)' },
];

export const CATALOG_REELS = [
  { id: 'basic_reel', cat: 'reels', name: 'Инерционная «Старт»', minLevel: 1, powerPct: 100, speed: 1.0, cost: 0, goldCost: 0, icon: './tackle/reel_basic.png', desc: 'Простая базовая катушка' },
  { id: 'silver_2000', cat: 'reels', name: 'Безынерционная 2000S', minLevel: 3, powerPct: 118, speed: 1.18, cost: 110, goldCost: toGold(110), icon: './tackle/reel_silver.png', desc: 'Плавный ход и быстрая подмотка (+18%)' },
  { id: 'gold_4000', cat: 'reels', name: 'Силовая Gold 4000', minLevel: 6, powerPct: 138, speed: 1.38, cost: 380, goldCost: toGold(380), icon: './tackle/reel_gold.png', desc: 'Усиленный редуктор для крупной рыбы (+38%)' },
  { id: 'baitrunner_pro', cat: 'reels', name: 'Байтраннер Pro 6000', minLevel: 10, powerPct: 162, speed: 1.62, cost: 1200, goldCost: toGold(1200), icon: './tackle/reel_baitrunner.png', desc: 'Профессиональная тяговая катушка (+62%)' },
  { id: 'reel_storm', cat: 'reels', name: 'Шторм 8000 Heavy', minLevel: 14, powerPct: 182, speed: 1.82, cost: 3800, goldCost: toGold(3800), icon: './tackle/reel_titan.png', desc: 'Мощный фрикцион для сома и тайменя (+82%)' },
  { id: 'reel_titan', cat: 'reels', name: 'Титан 10000 Trophy', minLevel: 18, powerPct: 205, speed: 2.05, cost: 9200, goldCost: toGold(9200), icon: './tackle/reel_titan.png', desc: 'Топовая катушка на речных монстров (+105%)' },
  // Эксклюзивные катушки
  { id: 'ex_reel_1', cat: 'exclusive', subType: 'reel', name: 'Гигант Pro-1', minLevel: 1, powerPct: 230, speed: 2.3, cost: 26000, goldCost: 110, icon: './tackle/reel_exclusive.png', desc: 'Эксклюзивная катушка с невероятной тягой (+130%)' },
  { id: 'ex_reel_2', cat: 'exclusive', subType: 'reel', name: 'Гигант Легенда-2', minLevel: 1, powerPct: 260, speed: 2.6, cost: 48000, goldCost: 195, icon: './tackle/reel_exclusive.png', desc: 'Абсолютный максимум скорости и мощности (+160%)' },
];

export const CATALOG_LINES = [
  { id: 'mono_020', cat: 'lines', name: 'Монофил 0.20 мм', minLevel: 1, maxKg: 4, resist: 1.0, cost: 0, goldCost: 0, icon: './tackle/line_mono.png', desc: 'Базовая леска для некрупной рыбы' },
  { id: 'mono_030', cat: 'lines', name: 'Монофил 0.30 мм', minLevel: 2, maxKg: 8, resist: 0.84, cost: 85, goldCost: toGold(85), icon: './tackle/line_mono.png', desc: 'Снижает рост натяжения на 16%' },
  { id: 'fluoro_035', cat: 'lines', name: 'Флюорокарбон 0.35', minLevel: 5, maxKg: 14, resist: 0.72, cost: 240, goldCost: toGold(240), icon: './tackle/line_fluoro.png', desc: 'Незаметна в воде, -28% к натяжению' },
  { id: 'braid_pro', cat: 'lines', name: 'Плетёнка PE X8', minLevel: 9, maxKg: 25, resist: 0.58, cost: 680, goldCost: toGold(680), icon: './tackle/line_braid.png', desc: 'Высокая прочность, -42% к натяжению' },
  { id: 'line_kevlar', cat: 'lines', name: 'Кевлар 0.45 мм', minLevel: 13, maxKg: 42, resist: 0.48, cost: 2100, goldCost: toGold(2100), icon: './tackle/line_kevlar.png', desc: 'Надёжно держит сома и тайменя (-52%)' },
  { id: 'line_titan', cat: 'lines', name: 'Титан-Шнур 65 кг', minLevel: 17, maxKg: 65, resist: 0.38, cost: 5800, goldCost: toGold(5800), icon: './tackle/line_titan.png', desc: 'Максимальная защита от обрыва (-62%)' },
];

export const CATALOG_HOOKS = [
  { id: 'hook_1', cat: 'hooks', name: 'Крючок «Старт» №8', minLevel: 1, escapePct: 12, hookBonus: 1.0, cost: 0, goldCost: 0, icon: './tackle/hook.png', desc: 'Обычный базовый крючок для поплавка и донки' },
  { id: 'hook_2', cat: 'hooks', name: 'Острый «Коготь» №6', minLevel: 2, escapePct: 8, hookBonus: 1.06, cost: 75, goldCost: toGold(75), icon: './tackle/hook.png', desc: 'Надёжнее держит рыбу при подсечке (-4% схода)' },
  { id: 'hook_3', cat: 'hooks', name: 'Карповый «Титан» №4', minLevel: 5, escapePct: 5, hookBonus: 1.12, cost: 260, goldCost: toGold(260), icon: './tackle/hook.png', desc: 'Кованая сталь для карпа и леща (-7% схода)' },
  { id: 'hook_4', cat: 'hooks', name: 'Мастер «Идеал-1»', minLevel: 9, escapePct: 3, hookBonus: 1.18, cost: 780, goldCost: toGold(780), icon: './tackle/hook.png', desc: 'Лазерная заточка, +18% окно подсечки' },
  { id: 'hook_5', cat: 'hooks', name: 'Трофейный «Идеал-2»', minLevel: 14, escapePct: 1, hookBonus: 1.26, cost: 2200, goldCost: toGold(2200), icon: './tackle/hook.png', desc: 'Почти нулевой сход даже на гигантах' },
];

export const CATALOG_LEADERS = [
  { id: 'leader_1', cat: 'leaders', name: 'Поводок «Нейлон»', minLevel: 1, escapePct: 12, resistBonus: 1.0, cost: 0, goldCost: 0, icon: './tackle/leader.png', desc: 'Базовый поводок для спиннинга' },
  { id: 'leader_2', cat: 'leaders', name: 'Флюр-поводок «Щука»', minLevel: 3, escapePct: 8, resistBonus: 0.94, cost: 120, goldCost: toGold(120), icon: './tackle/leader.png', desc: 'Снижает натяжение на рывках хищника (-6%)' },
  { id: 'leader_3', cat: 'leaders', name: 'Сталь «Стингер»', minLevel: 6, escapePct: 5, resistBonus: 0.88, cost: 420, goldCost: toGold(420), icon: './tackle/leader.png', desc: 'Защита от острых зубов щуки и пираньи (-12%)' },
  { id: 'leader_4', cat: 'leaders', name: 'Карбон-Стелс Pro', minLevel: 10, escapePct: 2, resistBonus: 0.82, cost: 1350, goldCost: toGold(1350), icon: './tackle/leader.png', desc: 'Незаметный и сверхпрочный (-18% натяжения)' },
  { id: 'leader_5', cat: 'leaders', name: 'Титан «Хищник X»', minLevel: 15, escapePct: 0.5, resistBonus: 0.75, cost: 3600, goldCost: toGold(3600), icon: './tackle/leader.png', desc: 'Лучший поводок на тайменя и арапайму (-25%)' },
];

export const CATALOG_FEEDERS = [
  { id: 'feeder_1', cat: 'feeders', name: 'Пружина «Старт»', minLevel: 1, biteBonus: 1.0, weightBonus: 1.0, cost: 0, goldCost: 0, icon: './tackle/feeder.png', desc: 'Простая донная кормушка' },
  { id: 'feeder_2', cat: 'feeders', name: 'Клетка «Песок»', minLevel: 5, biteBonus: 1.12, weightBonus: 1.04, cost: 160, goldCost: toGold(160), icon: './tackle/feeder.png', desc: '+12% к скорости клёва на донке' },
  { id: 'feeder_3', cat: 'feeders', name: 'Метод «Гравий»', minLevel: 8, biteBonus: 1.24, weightBonus: 1.08, cost: 540, goldCost: toGold(540), icon: './tackle/feeder.png', desc: '+24% к клёву и +8% к весу на донке' },
  { id: 'feeder_4', cat: 'feeders', name: 'Флэт «Скала-Pro»', minLevel: 12, biteBonus: 1.36, weightBonus: 1.14, cost: 1650, goldCost: toGold(1650), icon: './tackle/feeder.png', desc: '+36% к клёву и +14% к весу трофеев' },
  { id: 'feeder_5', cat: 'feeders', name: 'Карповая «Мастер X»', minLevel: 16, biteBonus: 1.5, weightBonus: 1.2, cost: 4200, goldCost: toGold(4200), icon: './tackle/feeder.png', desc: 'Максимальный прикорм (+50% клёв, +20% вес)' },
];

export const CATALOG_ACCESSORIES = [
  { id: 'acc_repair', cat: 'accessories', kind: 'repair', name: 'Ремонт снасти', cost: 20, goldCost: 0, icon: './tackle/repair.png', desc: 'Восстанавливает прочность снасти до 100% (бесплатно с VIP)' },
  { id: 'acc_keep_s', cat: 'accessories', kind: 'keepnet', extraCap: 15, name: 'Средний садок (+15)', cost: 450, goldCost: 3, icon: './ui/icons/bag.png', desc: 'Увеличивает вместимость садка на +15 рыб навсегда' },
  { id: 'acc_keep_m', cat: 'accessories', kind: 'keepnet', extraCap: 35, name: 'Большой садок (+35)', cost: 1400, goldCost: 8, icon: './ui/icons/bag.png', desc: 'Увеличивает вместимость садка на +35 рыб навсегда' },
  { id: 'acc_keep_l', cat: 'accessories', kind: 'keepnet', extraCap: 70, name: 'Трофейный садок (+70)', cost: 3800, goldCost: 20, icon: './ui/icons/bag.png', desc: 'Огромный садок для оптовой сдачи в Избе (+70 рыб)' },
  { id: 'acc_sonar', cat: 'accessories', kind: 'flag', flag: 'hasSonar', name: 'Эхолот (радар)', cost: 220, goldCost: 2, icon: './tackle/sonar.png', desc: 'Показывает глубину и трофейную точку на воде (+45% к весу)' },
  { id: 'acc_pier', cat: 'accessories', kind: 'flag', flag: 'hasPier', name: 'Деревянные мостки', cost: 260, goldCost: 2, icon: './tackle/pier.png', desc: 'Дальность заброса +15% на всех водоёмах' },
  { id: 'acc_boat', cat: 'accessories', kind: 'flag', flag: 'hasBoat', name: 'Лодка рыболова', cost: 480, goldCost: 3, icon: './tackle/boat.png', desc: 'Доступ к глубинным ямам и повышенный шанс редких рыб' },
  { id: 'acc_rodpod', cat: 'accessories', kind: 'flag', flag: 'hasRodPod', name: '2-я донка (Род-под)', cost: 390, goldCost: 3, icon: './tackle/rodpod.png', desc: 'Параллельная ловля на 2-ю донку с колокольчиком на берегу' },
];

export const CATALOG_CHUMS = [
  {
    id: 'chum_classic',
    cat: 'chum',
    name: 'Универсальная (сухари)',
    qty: 5,
    cost: 100,
    goldCost: 1,
    duration: 60,
    biteMult: 1.4,
    sizeExpMult: 0.96,
    targetSpecies: ['crucian', 'roach', 'rudd', 'bream', 'chub'],
    targetWeightMult: 2.1,
    color: [163, 230, 53],
    icon: './tackle/chum_classic.png',
    desc: '60 с • Клёв +40%, притягивает карася, плотву, краснопёрку и леща (5 шт.)',
  },
  {
    id: 'chum_carp',
    cat: 'chum',
    name: 'Карповый жмых',
    qty: 5,
    cost: 200,
    goldCost: 1,
    duration: 90,
    biteMult: 1.5,
    sizeExpMult: 0.88,
    targetSpecies: ['carp', 'grass_carp', 'tench', 'bream', 'crucian', 'sazan', 'silver_carp'],
    targetWeightMult: 2.3,
    color: [250, 204, 21],
    icon: './tackle/chum_carp.png',
    desc: '90 с • Клёв +50%, крупный карп, белый амур, линь и лещ (5 шт.)',
  },
  {
    id: 'chum_feeder',
    cat: 'chum',
    name: 'Фидерная «Речная»',
    qty: 5,
    cost: 400,
    goldCost: 2,
    duration: 90,
    biteMult: 1.52,
    sizeExpMult: 0.88,
    targetSpecies: ['catfish', 'burbot', 'eel', 'redtail_catfish', 'bream', 'beluga', 'cod', 'halibut'],
    targetWeightMult: 2.3,
    color: [217, 119, 6],
    icon: './tackle/chum_feeder.png',
    desc: '90 с • Клёв +52%, сом, налим, угорь и донные гиганты (5 шт.)',
  },
  {
    id: 'chum_predator',
    cat: 'chum',
    name: 'Аттрактант «Хищник»',
    qty: 5,
    cost: 600,
    goldCost: 3,
    duration: 75,
    biteMult: 1.55,
    sizeExpMult: 0.86,
    targetSpecies: ['pike', 'zander', 'perch', 'asp', 'trout', 'grayling', 'char', 'salmon', 'taimen', 'piranha', 'peacock_bass', 'arapaima', 'beluga', 'mackerel', 'cod', 'halibut'],
    targetWeightMult: 2.25,
    color: [248, 113, 113],
    icon: './tackle/chum_predator.png',
    desc: '75 с • Клёв +55%, щука, судак, форель, лосось и тропические хищники (5 шт.)',
  },
  {
    id: 'chum_trophy',
    cat: 'chum',
    name: 'Трофейная «Золотой жор»',
    qty: 5,
    cost: 800,
    goldCost: 4,
    duration: 120,
    biteMult: 1.75,
    sizeExpMult: 0.78,
    morphBonus: 0.08,
    targetSpecies: null,
    targetWeightMult: 1.0,
    color: [251, 191, 36],
    icon: './tackle/chum_trophy.png',
    desc: '120 с • Клёв +75%, максимум веса, трофеев и редких окрасов (5 шт.)',
  },
];

export function getChumModel(id) {
  return CATALOG_CHUMS.find((c) => c.id === id) || CATALOG_CHUMS[0];
}

export const CATALOG_FLOATS = [
  { id: 'float_classic', cat: 'floats', name: 'Классический', minLevel: 1, cost: 0, goldCost: 0, body: '#dc2626', tip: '#facc15', bottom: '#1e293b', glow: null, desc: 'Надёжный красно-чёрный поплавок' },
  { id: 'float_quill', cat: 'floats', name: 'Гусиное перо', minLevel: 2, cost: 180, goldCost: 1, body: '#fef3c7', tip: '#ef4444', bottom: '#78350f', glow: null, desc: 'Лёгкое перо для осторожного карася и линя' },
  { id: 'float_sport', cat: 'floats', name: 'Спортивный «Матч»', minLevel: 5, cost: 420, goldCost: 2, body: '#0284c7', tip: '#fb923c', bottom: '#0f172a', glow: null, desc: 'Яркая оранжевая антенна, видна на дальней дистанции' },
  { id: 'float_neon', cat: 'floats', name: 'Ночной Неон', minLevel: 8, cost: 760, goldCost: 4, body: '#064e3b', tip: '#4ade80', bottom: '#022c22', glow: '#4ade80', desc: 'Светится мягким неоном даже в сумерках и тумане' },
  { id: 'float_gold', cat: 'floats', name: 'Золотой трофей', minLevel: 12, cost: 1600, goldCost: 8, body: '#d97706', tip: '#fef08a', bottom: '#78350f', glow: '#fde047', desc: 'Элитный золотой поплавок для охотников за гигантами' },
];

export function getFloatModel(id) {
  return CATALOG_FLOATS.find((f) => f.id === id) || CATALOG_FLOATS[0];
}
