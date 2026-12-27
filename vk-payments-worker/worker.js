// Cloudflare Worker — Callback-сервер платежей VK Игры (Тихий Затон)
// Установка:
// 1. Создайте бесплатный Worker в https://dash.cloudflare.com -> Workers & Pages -> Create Worker.
// 2. Вставьте весь этот файл в редактор Worker и нажмите Deploy.
// 3. В Settings -> Variables and Secrets добавьте секрет:
//      VK_APP_SECRET = <Защищённый ключ из кабинета VK Игры -> Настройки>
// 4. Скопируйте URL воркера (https://...workers.dev) и вставьте в кабинет VK Игры -> Платежи -> Callback API URL.

const ITEMS = {
  vip_1d: { title: 'VIP • 1 день', price: 5 },
  vip_3d: { title: 'VIP • 3 дня', price: 12 },
  vip_15d: { title: 'VIP • 15 дней', price: 39 },
  vip_30d: { title: 'VIP • 30 дней', price: 65 },
  vip_90d: { title: 'VIP • 90 дней', price: 149 },
  vip_180d: { title: 'VIP • 180 дней', price: 249 },
  vip_365d: { title: 'VIP • 1 год', price: 399 },
  gold_4: { title: '4 Золота', price: 5 },
  gold_11: { title: '10 Золота (+1)', price: 12 },
  gold_27: { title: '24 Золота (+3)', price: 29 },
  gold_58: { title: '50 Золота (+8)', price: 59 },
  gold_145: { title: '120 Золота (+25)', price: 135 },
  no_ads: { title: 'Отключение рекламы навсегда', price: 30 },
  season_pass_pro: { title: 'Золотой Пасс сезона', price: 29 },
  season_pass_plus: { title: 'Пасс+ (+10 уровней сразу)', price: 59 },
  starter_pack: { title: 'Набор новичка (выгода 70%)', price: 9 },
};

// Компактная реализация MD5 для проверки подписи sig от VK (без внешних зависимостей)
function md5(str) {
  const bytes = new TextEncoder().encode(str);
  const len = bytes.length;
  const words = new Uint32Array((((len + 8) >> 6) + 1) * 16);
  for (let i = 0; i < len; i++) words[i >> 2] |= bytes[i] << ((i % 4) * 8);
  words[len >> 2] |= 0x80 << ((len % 4) * 8);
  words[words.length - 2] = (len * 8) >>> 0;
  words[words.length - 1] = Math.floor((len * 8) / 0x100000000);

  let a0 = 0x67452301, b0 = 0xefcdab89, c0 = 0x98badcfe, d0 = 0x10325476;
  const s = [
    7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22,
    5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20,
    4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23,
    6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21,
  ];
  const K = new Uint32Array(64);
  for (let i = 0; i < 64; i++) K[i] = Math.floor(Math.abs(Math.sin(i + 1)) * 0x100000000) >>> 0;

  for (let i = 0; i < words.length; i += 16) {
    let A = a0, B = b0, C = c0, D = d0;
    for (let j = 0; j < 64; j++) {
      let F, g;
      if (j < 16) { F = (B & C) | (~B & D); g = j; }
      else if (j < 32) { F = (D & B) | (~D & C); g = (5 * j + 1) % 16; }
      else if (j < 48) { F = B ^ C ^ D; g = (3 * j + 5) % 16; }
      else { F = C ^ (B | ~D); g = (7 * j) % 16; }
      const sum = (F + A + K[j] + words[i + g]) >>> 0;
      A = D; D = C; C = B;
      B = (B + ((sum << s[j]) | (sum >>> (32 - s[j])))) >>> 0;
    }
    a0 = (a0 + A) >>> 0; b0 = (b0 + B) >>> 0; c0 = (c0 + C) >>> 0; d0 = (d0 + D) >>> 0;
  }
  const hex = (n) => [0, 8, 16, 24].map((sh) => ((n >>> sh) & 0xff).toString(16).padStart(2, '0')).join('');
  return hex(a0) + hex(b0) + hex(c0) + hex(d0);
}

function jsonResp(obj) {
  return new Response(JSON.stringify(obj), {
    status: 200,
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
}

function verifySig(params, secret) {
  const sig = params.get('sig');
  if (!sig || !secret) return false;
  const keys = Array.from(params.keys()).filter((k) => k !== 'sig').sort();
  let str = '';
  for (const k of keys) str += `${k}=${params.get(k)}`;
  return md5(str + secret) === sig.toLowerCase();
}

export default {
  async fetch(request, env) {
    if (request.method !== 'POST') {
      return jsonResp({ ok: true, service: 'Tikhiy Zaton VK Payments Callback' });
    }
    const bodyText = await request.text();
    const params = new URLSearchParams(bodyText);

    if (!verifySig(params, env.VK_APP_SECRET)) {
      return jsonResp({ error: { error_code: 10, error_msg: 'Несовпадение вычисленной и переданной подписи', critical: true } });
    }

    const type = params.get('notification_type');
    if (type === 'get_item' || type === 'get_item_test') {
      const itemId = params.get('item');
      const item = ITEMS[itemId];
      if (!item) {
        return jsonResp({ error: { error_code: 20, error_msg: 'Товар не существует', critical: true } });
      }
      return jsonResp({
        response: {
          item_id: itemId,
          title: item.title,
          price: item.price,
          expiration: 600,
        },
      });
    }

    if (type === 'order_status_change' || type === 'order_status_change_test') {
      const status = params.get('status');
      const orderId = Number(params.get('order_id')) || 0;
      if (status === 'chargeable') {
        return jsonResp({
          response: {
            order_id: orderId,
            app_order_id: orderId,
          },
        });
      }
      return jsonResp({ error: { error_code: 100, error_msg: 'Передано некорректное состояние заказа', critical: true } });
    }

    return jsonResp({ error: { error_code: 11, error_msg: 'Неизвестный тип уведомления', critical: true } });
  },
};
