/* ============================================================
   Обробник заявок для Cloudflare Pages Functions
   Адреса після деплою: https://ваш-сайт/api/lead
   ------------------------------------------------------------
   Змінні середовища (Cloudflare → Settings → Environment variables):

     TELEGRAM_BOT_TOKEN — токен від @BotFather
     TELEGRAM_CHAT_ID   — ваш chat id (взяти в @userinfobot)
     RESEND_API_KEY     — ключ resend.com (безкоштовно 3000 листів/міс)
     MAIL_TO            — куди слати листи, напр. info@example.com
     MAIL_FROM          — від кого, напр. "Сайт <zayavka@ваш-домен.com>"

   Telegram і пошта незалежні: якщо налаштований лише один канал,
   заявка все одно дійде.
   ============================================================ */

const JSON_HEADERS = { 'Content-Type': 'application/json; charset=utf-8' };

const reply = (status, body) =>
  new Response(JSON.stringify(body), { status, headers: JSON_HEADERS });

/** Екранування для Telegram HTML-режиму */
const esc = (s) => String(s ?? '')
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;');

/** Обрізає надто довгі значення, щоб ніхто не завалив бот полотном тексту */
const trim = (s, max = 500) => String(s ?? '').slice(0, max).trim();

function validate(data) {
  const name = trim(data.name, 80);
  if (name.length < 2) return { error: 'Некоректне ім’я' };

  const digits = String(data.phone || '').replace(/\D/g, '');
  if (digits.length < 10 || digits.length > 15) return { error: 'Некоректний телефон' };

  return {
    lead: {
      name,
      phone: '+' + digits,
      machine: trim(data.machine, 120) || 'Не вказано',
      date: trim(data.date, 20),
      hours: trim(data.hours, 10),
      comment: trim(data.comment, 800),
      source: trim(data.source, 80) || 'Сайт',
      page: trim(data.page, 200),
    },
  };
}

function buildTelegramMessage(lead, time) {
  const lines = [
    '🚜 <b>Нова заявка з сайту</b>',
    '',
    `<b>Ім’я:</b> ${esc(lead.name)}`,
    `<b>Телефон:</b> <a href="tel:${esc(lead.phone)}">${esc(lead.phone)}</a>`,
    `<b>Техніка:</b> ${esc(lead.machine)}`,
  ];
  if (lead.date)    lines.push(`<b>Дата:</b> ${esc(lead.date)}`);
  if (lead.hours)   lines.push(`<b>Годин:</b> ${esc(lead.hours)}`);
  if (lead.comment) lines.push('', `<b>Задача:</b>`, esc(lead.comment));
  lines.push('', `<i>${esc(lead.source)} · ${esc(time)}</i>`);
  return lines.join('\n');
}

function buildEmailHtml(lead, time) {
  const row = (label, value) => value
    ? `<tr>
         <td style="padding:8px 14px;background:#f6f8fa;font-weight:600;white-space:nowrap">${esc(label)}</td>
         <td style="padding:8px 14px">${esc(value)}</td>
       </tr>`
    : '';

  return `
  <div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto">
    <div style="background:#12161c;color:#f5a623;padding:18px 22px;border-radius:10px 10px 0 0">
      <h2 style="margin:0;font-size:18px">Нова заявка з сайту</h2>
    </div>
    <table style="width:100%;border-collapse:collapse;font-size:14px;color:#2b3440;
                  border:1px solid #e3e8ee;border-top:none;border-radius:0 0 10px 10px">
      ${row('Ім’я', lead.name)}
      ${row('Телефон', lead.phone)}
      ${row('Техніка', lead.machine)}
      ${row('Дата', lead.date)}
      ${row('Годин', lead.hours)}
      ${row('Задача', lead.comment)}
      ${row('Звідки', lead.source)}
      ${row('Сторінка', lead.page)}
      ${row('Час', time)}
    </table>
  </div>`;
}

async function sendTelegram(env, text) {
  if (!env.TELEGRAM_BOT_TOKEN || !env.TELEGRAM_CHAT_ID) return { skipped: true };

  const res = await fetch(`https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/sendMessage`, {
    method: 'POST',
    headers: JSON_HEADERS,
    body: JSON.stringify({
      chat_id: env.TELEGRAM_CHAT_ID,
      text,
      parse_mode: 'HTML',
      disable_web_page_preview: true,
    }),
  });

  if (!res.ok) throw new Error('Telegram: ' + (await res.text()));
  return { ok: true };
}

async function sendEmail(env, lead, html) {
  if (!env.RESEND_API_KEY || !env.MAIL_TO) return { skipped: true };

  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      ...JSON_HEADERS,
      Authorization: `Bearer ${env.RESEND_API_KEY}`,
    },
    body: JSON.stringify({
      from: env.MAIL_FROM || 'Заявки з сайту <onboarding@resend.dev>',
      to: [env.MAIL_TO],
      subject: `Заявка: ${lead.name}, ${lead.phone} — ${lead.machine}`,
      html,
    }),
  });

  if (!res.ok) throw new Error('Resend: ' + (await res.text()));
  return { ok: true };
}

export async function onRequestPost({ request, env }) {
  let data;
  try {
    data = await request.json();
  } catch {
    return reply(400, { error: 'Очікується JSON' });
  }

  // Пастка для ботів: приховане поле, яке людина ніколи не заповнить
  if (data.website) return reply(200, { ok: true });

  const { error, lead } = validate(data);
  if (error) return reply(400, { error });

  const time = new Date().toLocaleString('uk-UA', { timeZone: 'Europe/Kyiv' });

  const results = await Promise.allSettled([
    sendTelegram(env, buildTelegramMessage(lead, time)),
    sendEmail(env, lead, buildEmailHtml(lead, time)),
  ]);

  const delivered = results.some((r) => r.status === 'fulfilled' && r.value && r.value.ok);
  const failures = results
    .filter((r) => r.status === 'rejected')
    .map((r) => String(r.reason && r.reason.message));

  // Хоч один канал спрацював — для клієнта заявка прийнята
  if (delivered) {
    if (failures.length) console.error('Частковий збій доставки:', failures);
    return reply(200, { ok: true });
  }

  console.error('Заявку не доставлено:', failures.length ? failures : 'канали не налаштовані');
  return reply(502, { error: 'Не вдалося доставити заявку' });
}

/** На GET віддаємо коротку підказку — зручно перевіряти, що функція жива */
export async function onRequestGet() {
  return reply(405, { error: 'Використовуйте POST' });
}
