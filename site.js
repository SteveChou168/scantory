(() => {
  const $ = (s) => document.querySelector(s), all = (s) => [...document.querySelectorAll(s)];
  const D = JSON.parse($('#data').textContent), S = D.scan;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const wait = (ms) => new Promise((r) => setTimeout(r, still ? 0 : ms));

  // ---- the table ----
  const cam = $('#cam'), shoot = $('#shoot'), invert = $('#invert'), found = $('#found'), sheet = $('#sheet');
  const have = new Map();
  let busy = false, inverted = false;
  const say = () => {
    const n = all('.thing.on').length;
    found.textContent = S.found.replace('{n}', n) + (S.found.match(/[。.]$/) ? '' : cjk ? '。' : '. ') + (n === 6 ? S.all : S.tip);
  };
  const cjk = /^(zh|ja)/.test(D.lang);

  function file(k) {
    if (have.has(k)) return;
    have.set(k, new Date());
    const li = $('.album li[data-k="' + k + '"]');
    li.classList.add('on');
    li.querySelector('small').textContent = have.get(k).toLocaleTimeString(D.lang, { hour: '2-digit', minute: '2-digit' });
    $('#have').textContent = D.codex.have.replace('{n}', have.size);
    $('#back').hidden = have.size === 6;
  }
  async function label(keys) {
    for (const k of keys) {
      const t = $('.thing--' + k);
      if (t.classList.contains('on')) continue;
      t.classList.add('on');
      t.disabled = false;
      file(k);
      await wait(90);
    }
  }
  async function scan() {
    if (busy) return;
    busy = true;
    all('.thing').forEach((t) => { t.classList.remove('on', 'pick'); t.disabled = true; });
    sheet.hidden = true;
    cam.dataset.state = 'scanning';
    await wait(950);
    cam.dataset.state = 'done';
    await label(['book', 'wifi', 'juice', 'ticket', 'card'].concat(inverted ? ['tag'] : []));
    shoot.lastChild.textContent = S.again;
    say();
    busy = false;
  }
  shoot.addEventListener('click', scan);
  invert.addEventListener('click', async () => {
    if (busy) return;
    inverted = !inverted;
    invert.setAttribute('aria-pressed', inverted);
    cam.classList.toggle('inv', inverted);
    if (!inverted) return;
    if (cam.dataset.state !== 'done') return scan();
    busy = true;
    await wait(450);
    await label(['tag']);
    say();
    busy = false;
  });

  const el = (tag, text, cls) => { const e = document.createElement(tag); if (text) e.textContent = text; if (cls) e.className = cls; return e; };
  function copyButton(text, name) {
    const b = el('button', name);
    b.type = 'button';
    b.addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(text); b.textContent = D.copied; } catch { getSelection().selectAllChildren(sheet.querySelector('pre')); }
      setTimeout(() => { b.textContent = name; }, 1600);
    });
    return b;
  }
  all('.thing').forEach((t) => t.addEventListener('click', () => {
    const [type, format, raw] = D.codes[t.dataset.k];
    all('.thing').forEach((o) => o.classList.toggle('pick', o === t));
    const top = el('div', '', 'sheet__top'), row = el('div', '', 'sheet__do');
    top.append(t.querySelector('.label svg').cloneNode(true), el('b', D.names[type]), el('small', format));
    row.append(copyButton(raw, D.copy));
    if (type === 'wifi') row.append(copyButton('latte2026', D.copyPw));
    sheet.style.setProperty('--c', 'var(--' + type + ')');
    sheet.replaceChildren(top, el('pre', raw), el('p', D.can[type]), row);
    sheet.hidden = false;
    if (sheet.getBoundingClientRect().bottom > innerHeight) sheet.scrollIntoView({ block: 'nearest', behavior: still ? 'auto' : 'smooth' });
  }));

  // ---- the generator ----
  const one = $('#one'), two = $('#two'), pre = $('#pre'), M = D.make;
  const INK = { LINE: '#08803a', Facebook: '#1257c4', Instagram: '#b0225f', YouTube: '#c4161c', WhatsApp: '#0b7a4b', Zalo: '#0a52c2', 'Naver Blog': '#0a7a3c', 'Naver Cafe': '#0a7a3c', wifi: '#6a2c91', url: '#0f5fa8' };
  const kept = { wifi: one.value, url: 'https://' };
  let kind = 'wifi';
  const quote = (s) => s.replace(/([\\;,:"])/g, '\\$1');
  function content() {
    const v = one.value.trim();
    if (kind === 'wifi') return 'WIFI:T:' + (two.value ? 'WPA' : 'nopass') + ';S:' + quote(v) + ';' + (two.value ? 'P:' + quote(two.value) + ';' : '') + ';';
    if (kind === 'url') return v;
    const prefix = M.social.find(([n]) => n === kind)[1];
    return 'https://' + prefix + (kind === 'LINE' ? v : v.replace(/^@/, ''));
  }
  function draw() {
    const text = content(), q = new QRCode(-1, 0);
    q.addData(unescape(encodeURIComponent(text || ' ')));
    q.make();
    const n = q.getModuleCount();
    let d = '';
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) d += 'M' + c + ' ' + r + 'h1.02v1.02h-1.02z';
    const ready = kind === 'url' ? /^https?:\/\/[^\s.]+\.\S/.test(text) : !!one.value.trim();
    $('#code').innerHTML = '<svg viewBox="-4 -4 ' + (n + 8) + ' ' + (n + 8) + '" role="img" aria-label="QR Code"><path fill="' + (INK[kind] || '#14393f') + '" d="' + d + '"/></svg>';
    $('#code').classList.toggle('wait', !ready);
    $('#reads').textContent = text;
  }
  all('[data-kind]').forEach((b) => b.addEventListener('click', () => {
    kept[kind] = one.value;
    kind = b.dataset.kind;
    all('[data-kind]').forEach((o) => o.setAttribute('aria-pressed', o === b));
    const social = M.social.find(([n]) => n === kind);
    $('#second').hidden = kind !== 'wifi';
    $('#l1').textContent = kind === 'wifi' ? M.ssid : social ? M.user : M.url;
    pre.hidden = !social;
    pre.textContent = social ? social[1].replace(/^www\./, '') : '';
    one.placeholder = /WhatsApp|Zalo/.test(kind) ? '12025550123' : '';
    one.value = kept[kind] ?? '';
    draw();
    if (matchMedia('(hover: hover)').matches) one.focus();
  }));
  one.addEventListener('input', draw);
  two.addEventListener('input', draw);
  draw();

  // ---- menus and the download bar ----
  const menus = all('.menu, .langs');
  document.addEventListener('click', (e) => menus.forEach((m) => { if (!m.contains(e.target) || e.target.closest('.menu a')) m.open = false; }));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') menus.forEach((m) => { m.open = false; }); });
  const hide = new Set(), dock = $('.dock');
  const io = new IntersectionObserver((es) => {
    es.forEach((e) => (e.isIntersecting ? hide.add(e.target) : hide.delete(e.target)));
    dock.classList.toggle('off', hide.size > 0);
  });
  ['.hero .get', '#cam', '#form', '.end .get'].forEach((s) => io.observe($(s)));
})();
