/* ============================================================
   ТехноОренда — логіка сайту
   Дані беруться з js/data.js (об'єкт SITE).
   ============================================================ */
(function () {
  'use strict';

  const $  = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  /** Дістає значення за шляхом виду 'contacts.phone' */
  const get = (path) => path.split('.').reduce((acc, key) => (acc == null ? acc : acc[key]), SITE);

  /** Форматує число як «10 500 грн» */
  const money = (n) => Math.round(n).toLocaleString('uk-UA').replace(/ /g, ' ');

  /** Правильне закінчення: година / години / годин */
  const plural = (n, one, few, many) => {
    const mod10 = n % 10, mod100 = n % 100;
    if (mod10 === 1 && mod100 !== 11) return one;
    if (mod10 >= 2 && mod10 <= 4 && (mod100 < 10 || mod100 >= 20)) return few;
    return many;
  };

  const escapeHtml = (str) => String(str).replace(/[&<>"']/g, (ch) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[ch]));

  /* ==========================================================
     1. Підстановка даних у розмітку
     ========================================================== */
  function fillStaticData() {
    // Текстові вставки: <span data-site="contacts.phone">
    $$('[data-site]').forEach((el) => {
      const value = get(el.dataset.site);
      if (value != null) el.textContent = value;
    });

    // Посилання: data-site-href="tel:contacts.phoneHref".
    // Якщо контакту немає (напр. не заведено Telegram) — ховаємо весь елемент,
    // щоб на сайті не лишалося мертвих кнопок.
    $$('[data-site-href]').forEach((el) => {
      const [scheme, path] = el.dataset.siteHref.split(':');
      const value = get(path);
      if (!value) {
        const holder = el.closest('li') || el;
        holder.remove();
        return;
      }
      el.setAttribute('href', scheme === 'href' ? value : `${scheme}:${value}`);
    });

    const year = $('[data-year]');
    if (year) year.textContent = new Date().getFullYear();
  }

  /* ==========================================================
     2. Іконки
     ========================================================== */
  const ICONS = {
    clock:  '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M12 2a10 10 0 100 20 10 10 0 000-20zm1 10.6l4.2 2.4-.9 1.5-5.3-3.1V6h2z"/></svg>',
    tag:    '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M21 11l-9-9H4a2 2 0 00-2 2v8l9 9a2 2 0 002.8 0l7.2-7.2a2 2 0 000-2.8zM6.5 8A1.5 1.5 0 118 6.5 1.5 1.5 0 016.5 8z"/></svg>',
    shield: '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M12 1L3 5v6c0 5.6 3.8 10.8 9 12 5.2-1.2 9-6.4 9-12V5zm-1.2 15L7 12.3l1.4-1.4 2.4 2.4 5-5L17.2 10z"/></svg>',
    doc:    '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8zm2 16H8v-2h8zm0-4H8v-2h8zm-3-5V3.5L18.5 9z"/></svg>',
    wrench: '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M22 7.4l-3.6 3.6-2.4-2.4L19.6 5a5 5 0 00-6.5 6.2L4 20.3 5.7 22l9.1-9.1A5 5 0 0022 7.4z"/></svg>',
    pin:    '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M12 2a7 7 0 00-7 7c0 5 7 13 7 13s7-8 7-13a7 7 0 00-7-7zm0 9.5A2.5 2.5 0 1114.5 9 2.5 2.5 0 0112 11.5z"/></svg>',
    plus:   '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6z"/></svg>',
    user:   '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M12 12a5 5 0 100-10 5 5 0 000 10zm0 2c-4.4 0-8 2.2-8 5v3h16v-3c0-2.8-3.6-5-8-5z"/></svg>',
    compact:'<svg viewBox="0 0 24 24"><path fill="currentColor" d="M4 4h6v2H6v4H4zm10 0h6v6h-2V6h-4zM4 14h2v4h4v2H4zm14 0h2v6h-6v-2h4z"/></svg>',
  };

  /** Силует техніки — показуємо, поки немає реального фото */
  const PLACEHOLDER = `
    <svg class="machine__ph" viewBox="0 0 120 72" aria-hidden="true">
      <path fill="currentColor" d="M8 56h104v6H8zM24 30h26v22H24zM52 38h30v14H52z"/>
      <circle cx="34" cy="62" r="7" fill="currentColor"/>
      <circle cx="86" cy="62" r="7" fill="currentColor"/>
      <path fill="currentColor" d="M84 20l22 16-3 4-22-16z"/>
    </svg>`;

  /* ==========================================================
     3. Рендер секцій
     ========================================================== */
  function renderServices() {
    const box = $('[data-services]');
    if (!box) return;
    box.innerHTML = SITE.services.map((s) => `
      <article class="service reveal">
        <h3>${escapeHtml(s.title)}</h3>
        <p>${escapeHtml(s.text)}</p>
      </article>`).join('');
  }

  function renderGallery() {
    const box = $('[data-gallery]');
    if (!box) return;
    box.innerHTML = SITE.gallery.map((g, i) => `
      <figure class="shot reveal">
        <img src="${escapeHtml(g.src)}" alt="${escapeHtml(g.alt)}" loading="${i < 3 ? 'eager' : 'lazy'}" decoding="async">
      </figure>`).join('');
  }

  function renderBenefits() {
    const box = $('[data-benefits]');
    if (!box) return;
    box.innerHTML = SITE.benefits.map((b) => `
      <article class="benefit reveal">
        <div class="benefit__ico">${ICONS[b.icon] || ICONS.shield}</div>
        <h3>${escapeHtml(b.title)}</h3>
        <p>${escapeHtml(b.text)}</p>
      </article>`).join('');
  }

  function machineCard(m) {
    const specs = m.specs.map((s) => `
      <li><span>${escapeHtml(s.label)}</span><span>${escapeHtml(s.value)}</span></li>`).join('');
    const tags = m.works.slice(0, 4).map((w) => `<span class="tag">${escapeHtml(w)}</span>`).join('');
    const badge = m.badge ? `<span class="machine__badge">${escapeHtml(m.badge)}</span>` : '';
    const sub = m.subtitle ? `<p class="machine__sub">${escapeHtml(m.subtitle)}</p>` : '';

    // Фото підставляється, лише якщо файл реально існує (див. hydrateImages)
    return `
      <article class="machine reveal" data-id="${escapeHtml(m.id)}">
        <div class="machine__media" data-img="${escapeHtml(m.image || '')}" data-alt="${escapeHtml(m.name)}">
          ${badge}
          ${PLACEHOLDER}
        </div>
        <div class="machine__body">
          <h3 class="machine__name">${escapeHtml(m.name)}</h3>
          ${sub}
          <p class="machine__short">${escapeHtml(m.short)}</p>
          <ul class="machine__specs">${specs}</ul>
          <div class="machine__tags">${tags}</div>
          <div class="machine__foot">
            <div class="machine__price">
              <small>Вартість</small>
              <strong>${money(m.price.hour)}</strong> <span>грн/год</span>
              <div class="machine__min">від ${m.price.minHours} ${plural(m.price.minHours, 'години', 'годин', 'годин')} · зміна ${money(m.price.day)} грн</div>
            </div>
            <button class="btn btn--accent btn--sm" data-open-modal data-machine="${escapeHtml(m.id)}" data-source="Картка техніки">
              Замовити
            </button>
          </div>
        </div>
      </article>`;
  }

  function renderMachines() {
    const box = $('[data-machines]');
    if (!box) return;
    box.innerHTML = SITE.machines.map(machineCard).join('');
    hydrateImages(box);
    observeReveals(box);
  }

  /** Замінює заглушку на фото, якщо файл справді завантажився */
  function hydrateImages(root) {
    $$('.machine__media[data-img]', root).forEach((media) => {
      const src = media.dataset.img;
      if (!src) return;
      const img = new Image();
      img.onload = () => {
        const el = document.createElement('img');
        el.src = src;
        el.alt = media.dataset.alt || '';
        el.loading = 'lazy';
        const ph = media.querySelector('.machine__ph');
        if (ph) ph.replaceWith(el);
      };
      img.src = src;
    });
  }

  function renderSteps() {
    const box = $('[data-steps]');
    if (!box) return;
    box.innerHTML = SITE.steps.map((s, i) => `
      <li class="step reveal">
        <div class="step__num">${i + 1}</div>
        <h3>${escapeHtml(s.title)}</h3>
        <p>${escapeHtml(s.text)}</p>
      </li>`).join('');
  }

  function renderFaq() {
    const box = $('[data-faq]');
    if (!box) return;
    box.innerHTML = SITE.faq.map((f, i) => `
      <div class="faq__item">
        <button class="faq__q" aria-expanded="false" aria-controls="faq-a-${i}">
          <span>${escapeHtml(f.q)}</span>
          <span class="faq__ico">${ICONS.plus}</span>
        </button>
        <div class="faq__a" id="faq-a-${i}"><div><p>${escapeHtml(f.a)}</p></div></div>
      </div>`).join('');

    box.addEventListener('click', (e) => {
      const btn = e.target.closest('.faq__q');
      if (!btn) return;
      const item = btn.closest('.faq__item');
      const open = item.classList.toggle('is-open');
      btn.setAttribute('aria-expanded', String(open));
    });
  }

  function renderFooterMachines() {
    const box = $('[data-footer-machines]');
    if (!box) return;
    box.innerHTML = SITE.machines
      .map((m) => `<li><a href="#catalog">${escapeHtml(m.name)}</a></li>`)
      .join('');
  }

  /** Наповнює всі випадні списки технікою */
  function fillMachineSelects() {
    $$('[data-machine-select]').forEach((select) => {
      const isCalc = select.hasAttribute('data-calc-machine');
      const keep = isCalc ? '' : select.innerHTML;
      select.innerHTML = keep + SITE.machines.map((m) =>
        `<option value="${escapeHtml(m.id)}">${escapeHtml(m.name)}</option>`).join('');
    });
  }

  /* ==========================================================
     4. Калькулятор вартості
     ========================================================== */
  function initCalc() {
    const form = $('[data-calc]');
    const out  = $('[data-calc-result]');
    if (!form || !out) return;

    const machineSel  = $('[data-calc-machine]', form);
    const amountInput = $('[data-calc-amount]', form);
    const distInput   = $('[data-calc-distance]', form);
    const amountLabel = $('[data-amount-label]', form);
    const amountValue = $('[data-amount-value]', form);
    const distValue   = $('[data-distance-value]', form);
    const scaleMin    = $('[data-scale-min]', form);
    const scaleMax    = $('[data-scale-max]', form);

    const mode = () => (form.querySelector('input[name="mode"]:checked') || {}).value || 'hour';

    function syncRange() {
      const isDay = mode() === 'day';
      amountInput.min = 1;
      amountInput.max = isDay ? 20 : 24;
      amountInput.step = 1;
      if (+amountInput.value > +amountInput.max) amountInput.value = amountInput.max;
      amountLabel.textContent = isDay ? 'Кількість змін' : 'Кількість годин';
      scaleMin.textContent = '1';
      scaleMax.textContent = amountInput.max;
    }

    function calc() {
      const m = SITE.machines.find((x) => x.id === machineSel.value) || SITE.machines[0];
      const isDay = mode() === 'day';
      let amount = +amountInput.value;

      amountValue.textContent = amount;
      distValue.textContent = +distInput.value;

      // Мінімальне замовлення діє лише для погодинної оренди
      let belowMin = false;
      if (!isDay && amount < m.price.minHours) {
        belowMin = true;
        amount = m.price.minHours;
      }

      const rate = isDay ? m.price.day : m.price.hour;
      const work = rate * amount;

      // Подача: безкоштовно в радіусі, далі — за кілометр в обидва боки
      const dist = +distInput.value;
      const extraKm = Math.max(0, dist - SITE.delivery.freeRadiusKm);
      const delivery = extraKm * SITE.delivery.pricePerKm * 2;

      // Трал для гусеничної техніки
      const traler = m.needsTraler ? SITE.delivery.tralerBase : 0;

      const total = work + delivery + traler;
      const unitWord = isDay
        ? plural(amount, 'зміна', 'зміни', 'змін')
        : plural(amount, 'година', 'години', 'годин');

      const rows = [
        {
          label: `Робота: ${money(rate)} грн × ${amount} ${unitWord}`,
          value: `${money(work)} грн`,
        },
        {
          label: delivery > 0
            ? `Подача: ${extraKm} км понад ${SITE.delivery.freeRadiusKm} км (туди-назад)`
            : `Подача в межах ${SITE.delivery.freeRadiusKm} км`,
          value: delivery > 0 ? `${money(delivery)} грн` : 'безкоштовно',
        },
      ];

      if (traler > 0) {
        rows.push({ label: 'Доставка причепом (техніка не їде своїм ходом)', value: `${money(traler)} грн` });
      }

      out.innerHTML = `
        <h3>${escapeHtml(m.name)}</h3>
        ${belowMin ? `<div class="calc__warn">Мінімальне замовлення для цієї техніки — ${m.price.minHours} ${plural(m.price.minHours, 'година', 'години', 'годин')}. Рахуємо за мінімальним пакетом.</div>` : ''}
        <ul class="calc-rows">
          ${rows.map((r) => `<li><span>${escapeHtml(r.label)}</span><strong>${escapeHtml(r.value)}</strong></li>`).join('')}
        </ul>
        <div class="calc-total">
          <span>Орієнтовно до сплати</span>
          <strong>${money(total)} грн</strong>
        </div>
        <p class="calc__hint">
          Розрахунок попередній: точна ціна залежить від типу ґрунту, під’їзду та фактичного часу роботи.
          Оплачується реально відпрацьований час, але не менше мінімального замовлення.
        </p>
        <button class="btn btn--accent btn--block" data-open-modal data-machine="${escapeHtml(m.id)}" data-source="Калькулятор">
          Уточнити ціну під мою задачу
        </button>`;
    }

    form.addEventListener('input', (e) => {
      if (e.target.name === 'mode') syncRange();
      calc();
    });
    form.addEventListener('change', () => { syncRange(); calc(); });

    syncRange();
    calc();
  }

  /* ==========================================================
     5. Модальне вікно
     ========================================================== */
  function initModal() {
    const modal = $('#modal');
    if (!modal) return;
    let lastFocused = null;

    function open(machineId, source) {
      lastFocused = document.activeElement;
      modal.hidden = false;
      document.body.classList.add('is-locked');

      const select = $('[data-machine-select]', modal);
      if (select) select.value = machineId && select.querySelector(`option[value="${machineId}"]`) ? machineId : '';

      const form = $('[data-lead-form]', modal);
      if (form && source) form.dataset.source = source;

      const first = $('input[name="name"]', modal);
      if (first) setTimeout(() => first.focus(), 60);
    }

    function close() {
      modal.hidden = true;
      document.body.classList.remove('is-locked');
      if (lastFocused) lastFocused.focus();
    }

    document.addEventListener('click', (e) => {
      const opener = e.target.closest('[data-open-modal]');
      if (opener) {
        e.preventDefault();
        open(opener.dataset.machine, opener.dataset.source);
        return;
      }
      if (e.target.closest('[data-close-modal]')) close();
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !modal.hidden) close();
      // Утримуємо фокус усередині вікна
      if (e.key === 'Tab' && !modal.hidden) {
        const items = $$('a[href], button, input, select, textarea', modal)
          .filter((el) => !el.disabled && el.offsetParent !== null);
        if (!items.length) return;
        const first = items[0], last = items[items.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });
  }

  /* ==========================================================
     6. Форми заявок
     ========================================================== */

  /** Приводить телефон до вигляду +380XXXXXXXXX, якщо це можливо */
  function normalizePhone(raw) {
    const digits = String(raw).replace(/\D/g, '');
    if (digits.length === 12 && digits.startsWith('380')) return '+' + digits;
    if (digits.length === 10 && digits.startsWith('0'))   return '+38' + digits;
    if (digits.length === 9)                              return '+380' + digits;
    return null;
  }

  function setError(input, message) {
    const field = input.closest('.field');
    if (!field) return;
    field.classList.toggle('is-invalid', Boolean(message));
    const box = $('[data-error]', field);
    if (box) box.textContent = message || '';
  }

  /** Запасний канал зв'язку для повідомлень про збій: Telegram, якщо є, інакше Viber */
  function messengerLink() {
    const { telegram, viber } = SITE.contacts;
    if (telegram) return ` або <a href="${escapeHtml(telegram)}" target="_blank" rel="noopener">напишіть у Telegram</a>`;
    if (viber) return ` або <a href="${escapeHtml(viber)}">напишіть у Viber</a>`;
    return '';
  }

  function showStatus(form, type, html) {
    const box = $('[data-status]', form);
    if (!box) return;
    box.className = `form-status is-visible form-status--${type}`;
    box.innerHTML = html;
  }

  function initForms() {
    // Легка маска телефону: залишаємо цифри, показуємо у звичному вигляді
    $$('input[type="tel"]').forEach((input) => {
      input.addEventListener('input', () => {
        let d = input.value.replace(/\D/g, '');
        if (d.startsWith('380')) d = d.slice(2);
        else if (d.startsWith('80')) d = d.slice(1);
        d = d.slice(0, 10);

        let out = '';
        if (d.length) out = '+38 (' + d.slice(0, 3);
        if (d.length >= 4) out += ') ' + d.slice(3, 6);
        if (d.length >= 7) out += '-' + d.slice(6, 8);
        if (d.length >= 9) out += '-' + d.slice(8, 10);
        input.value = out;
      });
    });

    $$('[data-lead-form]').forEach((form) => {
      // Пастка для спам-ботів: людина цього поля не бачить і не заповнить
      const honey = document.createElement('input');
      honey.type = 'text';
      honey.name = 'website';
      honey.tabIndex = -1;
      honey.autocomplete = 'off';
      honey.setAttribute('aria-hidden', 'true');
      honey.style.cssText = 'position:absolute;left:-9999px;width:1px;height:1px;opacity:0';
      form.appendChild(honey);

      form.addEventListener('submit', async (e) => {
        e.preventDefault();

        const nameInput  = form.elements.name;
        const phoneInput = form.elements.phone;
        let valid = true;

        if (!nameInput.value.trim() || nameInput.value.trim().length < 2) {
          setError(nameInput, 'Вкажіть, як до вас звертатися');
          valid = false;
        } else setError(nameInput, '');

        const phone = normalizePhone(phoneInput.value);
        if (!phone) {
          setError(phoneInput, 'Схоже, у номері помилка. Формат: +38 (0XX) XXX-XX-XX');
          valid = false;
        } else setError(phoneInput, '');

        if (!valid) {
          (form.querySelector('.is-invalid input') || phoneInput).focus();
          return;
        }

        const machineId = form.elements.machine ? form.elements.machine.value : '';
        const machine = SITE.machines.find((m) => m.id === machineId);

        const payload = {
          name: nameInput.value.trim(),
          phone,
          machine: machine ? machine.name : 'Потрібна консультація',
          date: form.elements.date ? form.elements.date.value : '',
          hours: form.elements.hours ? form.elements.hours.value : '',
          comment: form.elements.comment ? form.elements.comment.value.trim() : '',
          source: form.dataset.source || 'Сайт',
          page: location.href,
          website: honey.value, // має лишатись порожнім
        };

        const submitBtn = form.querySelector('button[type="submit"]');
        const original = submitBtn.textContent;

        // Бекенд ще не підключено — не вдаємо, що заявку прийнято
        if (!SITE.form.endpoint) {
          showStatus(form, 'err', `
            Форма ще не підключена. Щоб заявка точно дійшла — зателефонуйте:
            <a href="tel:${escapeHtml(SITE.contacts.phoneHref)}">${escapeHtml(SITE.contacts.phone)}</a>${messengerLink()}.`);
          return;
        }

        submitBtn.disabled = true;
        submitBtn.textContent = 'Надсилаємо…';

        try {
          const res = await fetch(SITE.form.endpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
          });
          if (!res.ok) throw new Error('HTTP ' + res.status);

          form.reset();
          showStatus(form, 'ok', '<strong>Заявку прийнято.</strong> Передзвонимо протягом 15 хвилин у робочі години.');

          // Точка для підключення аналітики (Google Ads / Meta / GA4)
          if (typeof window.gtag === 'function') {
            window.gtag('event', 'generate_lead', { source: payload.source });
          }
        } catch (err) {
          showStatus(form, 'err', `
            Не вдалося надіслати заявку. Зателефонуйте:
            <a href="tel:${escapeHtml(SITE.contacts.phoneHref)}">${escapeHtml(SITE.contacts.phone)}</a>${messengerLink()}.`);
        } finally {
          submitBtn.disabled = false;
          submitBtn.textContent = original;
        }
      });
    });
  }

  /* ==========================================================
     7. Навігація та дрібниці
     ========================================================== */
  function initHeader() {
    const header = $('#header');
    const burger = $('#burger');
    const nav = $('#nav');

    window.addEventListener('scroll', () => {
      header.classList.toggle('header--scrolled', window.scrollY > 10);
    }, { passive: true });

    if (burger && nav) {
      burger.addEventListener('click', () => {
        const open = nav.classList.toggle('is-open');
        burger.setAttribute('aria-expanded', String(open));
      });
      nav.addEventListener('click', (e) => {
        if (e.target.tagName === 'A') {
          nav.classList.remove('is-open');
          burger.setAttribute('aria-expanded', 'false');
        }
      });
    }
  }

  let revealObserver = null;
  function observeReveals(root = document) {
    const items = $$('.reveal', root);
    if (!('IntersectionObserver' in window)) return; // без спостерігача просто лишаємо видимим

    if (!revealObserver) {
      revealObserver = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.remove('is-armed');
            entry.target.classList.add('is-in');
            revealObserver.unobserve(entry.target);
          }
        });
      }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    }

    items.forEach((el) => {
      el.classList.add('is-armed');
      revealObserver.observe(el);
    });

    // Страховка на випадок мертвого спостерігача: якщо за 3 с не спрацював
    // жоден блок — показуємо все. Якщо хоч один зʼявився, анімація жива й
    // решта дочекається прокрутки.
    setTimeout(() => {
      if (document.querySelector('.reveal.is-in')) return;
      $$('.reveal').forEach((el) => el.classList.remove('is-armed'));
    }, 3000);
  }

  /* ==========================================================
     8. Структуровані дані для пошуковиків
     ========================================================== */
  function injectSchema() {
    const business = {
      '@context': 'https://schema.org',
      '@type': 'LocalBusiness',
      name: SITE.brand.name,
      legalName: SITE.brand.legal,
      description: SITE.brand.tagline,
      telephone: SITE.contacts.phoneHref,
      email: SITE.contacts.email,
      address: {
        '@type': 'PostalAddress',
        addressLocality: SITE.brand.city,
        addressCountry: 'UA',
      },
      areaServed: SITE.brand.region,
      priceRange: '₴₴',
      makesOffer: SITE.machines.map((m) => ({
        '@type': 'Offer',
        itemOffered: { '@type': 'Service', name: 'Оренда: ' + m.name },
        priceCurrency: 'UAH',
        price: m.price.hour,
        unitText: 'година',
      })),
    };

    const faq = {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: SITE.faq.map((f) => ({
        '@type': 'Question',
        name: f.q,
        acceptedAnswer: { '@type': 'Answer', text: f.a },
      })),
    };

    [business, faq].forEach((data) => {
      const script = document.createElement('script');
      script.type = 'application/ld+json';
      script.textContent = JSON.stringify(data);
      document.head.appendChild(script);
    });
  }

  /* ==========================================================
     Старт
     ========================================================== */
  function init() {
    fillStaticData();
    renderServices();
    renderBenefits();
    renderMachines();
    renderSteps();
    renderGallery();
    renderFaq();
    renderFooterMachines();
    fillMachineSelects();
    initCalc();
    initModal();
    initForms();
    initHeader();
    observeReveals();
    injectSchema();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
