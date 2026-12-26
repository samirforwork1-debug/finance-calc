(function () {
  'use strict';
  const { list: FORMULAS, byId, solveFor, parse, norm } = window.FIN;
  const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const app = $('#app'), page = $('#page'), listEl = $('#list'), q = $('#q');
  const CATS = [['all', 'Все'], ['4', 'Платежи'], ['5', 'Ставки'], ['6', 'Облигации'], ['7', 'Акции']];
  const CH = { 4: 'Глава 4. Платежи во времени', 5: 'Глава 5. Процентные ставки', 6: 'Глава 6. Облигации', 7: 'Глава 7. Акции' };
  const wide = matchMedia('(min-width:860px)');
  const I = {
    star: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="m10 2.8 2.2 4.6 5 .7-3.6 3.5.9 5L10 14.200l-4.500 2.400.9-5L2.800 8.100l5-.7z"/></svg>',
    back: '<svg viewBox="0 0 22 22" aria-hidden="true"><path d="M13.500 4.500 7 11l6.500 6.500"/></svg>',
    reset: '<svg viewBox="0 0 22 22" aria-hidden="true"><path d="M5 8.500A7 7 0 1 1 4 12M4.500 4.500v4.200h4.200"/></svg>',
    x: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="m4 4 8 8M12 4l-8 8"/></svg>',
    del: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8.500 5.500H20v13H8.500L3 12zM11.500 9.500l5 5m0-5-5 5"/></svg>',
    down: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14m-6-6 6 6 6-6"/></svg>'
  };

  // ── Память
  let db = { s: {}, fav: [], tape: [], ans: null };
  try { db = Object.assign(db, JSON.parse(localStorage.getItem('fincalc') || '{}')); } catch (e) {}
  let saveT; const flush = () => { clearTimeout(saveT); try { localStorage.setItem('fincalc', JSON.stringify(db)); } catch (e) {} };
  const save = () => { clearTimeout(saveT); saveT = setTimeout(flush, 250); };
  addEventListener('pagehide', flush);

  // ── Числа
  const nf = (a, b) => new Intl.NumberFormat('en-US', { minimumFractionDigits: a, maximumFractionDigits: b });
  const N2 = nf(2, 2), N4 = nf(0, 4), N6 = nf(0, 6), Nx = nf(0, 10);
  const minus = s => s.replace(/^-/, '−');
  function show(v, u) {
    if (u === 't') return v;
    if (!isFinite(v)) return '—';
    if (Math.abs(v) < 1e-9) v = 0;
    if (Math.abs(v) >= 1e15) return minus(v.toExponential(4)).replace('e+', ' × 10^');
    if (u === '%') return minus(N4.format(v * 100)) + '%';
    if (u === '$') { const s = Math.abs(v) > 0 && Math.abs(v) < 1 ? nf(2, 4).format(v) : N2.format(v); return /^-?0\.00$/.test(s) ? '$0.00' : s[0] === '-' ? '−$' + s.slice(1) : '$' + s; }
    return minus(u === 'n' ? N4.format(v) : Nx.format(v));
  }
  const raw = v => String(Number(v.toPrecision(12)));
  const pretty = s => /^-?\d+(\.\d*)?$/.test(s) ? s.replace(/^(-?)(\d+)/, (_, m, d) => m + d.replace(/\B(?=(\d{3})+$)/g, ',')) : s;
  const read = (s, u) => { const v = parse(String(s).replace(/%$/, '')); return u === '%' ? v / 100 : v; };
  const plain = s => s.split('_').map((p, i) => i ? `<sub>${p}</sub>` : p).join('');
  const msym = s => { const [a, b] = s.split('_'); return b ? `<msub><mi>${a}</mi><mi>${b}</mi></msub>` : `<mi>${a}</mi>`; };

  // ── Список
  let cat = 'all', cur = null;
  function rowHTML(f) {
    const on = db.fav.includes(f.id);
    return `<div class="row" data-id="${f.id}"><button class="go"><b>${f.name}</b><span>${f.hint}</span></button><button class="star" aria-pressed="${on}" aria-label="В избранное: ${f.name}">${I.star}</button></div>`;
  }
  function drawList() {
    const t = q.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const hit = f => (cat === 'all' || String(f.ch) === cat) && t.every(w => (f.name + ' ' + f.hint + ' ' + f.kw).toLowerCase().includes(w));
    const found = FORMULAS.filter(hit); let h = '';
    const sec = (title, fs) => fs.length ? `<h2>${title}</h2><div class="group">${fs.map(rowHTML).join('')}</div>` : '';
    if (!t.length && cat === 'all') {
      h += '<div class="group" style="margin-top:4px"><div class="row" data-id="calc"><button class="go"><b>Обычный калькулятор</b><span>Скобки, степени, история</span></button></div></div>';
      h += sec('Избранное', db.fav.map(i => byId[i]).filter(Boolean));
    }
    for (const c of [4, 5, 6, 7]) h += sec(CH[c], found.filter(f => f.ch === c));
    listEl.innerHTML = h && (found.length || !t.length) ? h : '<p class="none">Ничего не нашлось. Попробуйте «annuity», «кредит» или «YTM».</p>';
    mark();
  }
  const mark = () => $$('.row', listEl).forEach(r => r.classList.toggle('cur', r.dataset.id === cur));
  $('#cats').innerHTML = CATS.map(c => `<button class="chip" data-c="${c[0]}" aria-pressed="${c[0] === cat}">${c[1]}</button>`).join('');
  $('#cats').onclick = e => { const b = e.target.closest('.chip'); if (!b) return; cat = b.dataset.c; $$('.chip', b.parentNode).forEach(x => x.setAttribute('aria-pressed', x === b)); drawList(); $('#home').scrollTop = 0; };
  q.oninput = drawList;
  q.onkeydown = e => { if (e.key === 'Enter') { const r = $('.row', listEl); if (r) go(r.dataset.id); } };
  listEl.onclick = e => {
    const r = e.target.closest('.row'); if (!r) return; const id = r.dataset.id, st = e.target.closest('.star');
    if (!st) return go(id);
    const i = db.fav.indexOf(id); i < 0 ? db.fav.push(id) : db.fav.splice(i, 1); save();
    const y = $('#home').scrollTop, hgt = listEl.offsetHeight; drawList(); $('#home').scrollTop = y + (cat === 'all' && !q.value && y > 120 ? listEl.offsetHeight - hgt : 0);
  };

  // ── Переходы: у каждой формулы своя ссылка, «назад» работает как в приложении
  let inApp = false, tapped = false;
  function go(id) { tapped = true; if (location.hash === '#' + id) route(); else if (cur && wide.matches) { history.replaceState(null, '', '#' + id); route(); } else { inApp = true; location.hash = id; } if (!wide.matches) route(); }
  function back() { tapped = true; if (inApp) { inApp = false; history.back(); } else { history.replaceState(null, '', location.pathname + location.search); route(); } }
  function route() {
    let id = location.hash.slice(1); if (id !== 'calc' && !byId[id]) id = wide.matches ? 'apv' : null;
    if (id === cur) { tapped = false; return; }
    leave();
    app.classList.toggle('jump', !tapped); tapped = false;
    cur = id; mark();
    if (id) { app.classList.add('open'); id === 'calc' ? openCalc() : open(byId[id]); if (!wide.matches) $('#home').inert = true; }
    else { app.classList.remove('open'); $('#home').inert = false; if (document.activeElement) document.activeElement.blur(); }
  }
  addEventListener('hashchange', route);
  wide.addEventListener('change', () => { $('#home').inert = !wide.matches && !!cur; route(); });
  let last = null;
  function leave() { if (last && isFinite(last.v)) { db.ans = last; save(); } last = null; }

  // ── Клавиатура
  const padHTML = calc => {
    const k = (t, c = '', l = t, d = t) => `<button class="k ${c}" tabindex="-1" data-k="${d}" aria-label="${l}">${t}</button>`;
    const r = (...a) => `<div class="pr">${a.join('')}</div>`;
    return `<div class="pr s">${k('(')}${k(')')}${k('<span>x<sup style="font-size:.7em;line-height:0">y</sup></span>', '', 'степень', '^')}${calc ? k('%', '', 'процент') : k('−/+', '', 'сменить знак', 'neg')}${k('Ans', '', 'прошлый результат', 'ans')}${k('AC', '', 'очистить', 'ac')}</div>`
      + r(k('7'), k('8'), k('9'), k('÷', 'op', 'разделить')) + r(k('4'), k('5'), k('6'), k('×', 'op', 'умножить')) + r(k('1'), k('2'), k('3'), k('−', 'op', 'минус'))
      + `<div class="pr" style="grid-template-columns:repeat(5,1fr)">${k('0')}${k('.', '', 'точка')}${k(I.del, '', 'стереть', 'del')}${k('+', 'op', 'плюс')}${calc ? k('=', 'main', 'равно', 'go') : k(I.down, 'main', 'следующее поле', 'go')}</div>`;
  };
  let act = null; // поле, в которое печатаем
  function type(t) { if (!act) return; const a = act.selectionStart, b = act.selectionEnd; act.setRangeText(t, a, b, 'end'); fire(); }
  function fire() { act.dispatchEvent(new Event('input', { bubbles: true })); act.scrollLeft = act.scrollWidth; }
  function press(k) {
    if (!act) return;
    if (k === 'del') { let a = act.selectionStart, b = act.selectionEnd; if (a === b) a = Math.max(0, a - 1); act.setRangeText('', a, b, 'end'); fire(); }
    else if (k === 'ac') { act.value = ''; fire(); }
    else if (k === 'neg') { const s = act.value; act.value = /^[-−]/.test(s) ? s.slice(1) : /^[\d.,]*$/.test(s) ? '-' + s : `-(${s})`; act.setSelectionRange(act.value.length, act.value.length); fire(); }
    else if (k === 'ans') { if (db.ans) type(raw(act.dataset.u === '%' && db.ans.u === '%' ? db.ans.v * 100 : db.ans.v)); }
    else if (k === 'go') act.dispatchEvent(new CustomEvent('done', { bubbles: true }));
    else type(k);
  }
  let rep;
  const stop = () => { clearTimeout(rep); clearInterval(rep); };
  page.addEventListener('pointerdown', e => {
    const b = e.target.closest('.k'); if (!b) return;
    e.preventDefault(); if (act && document.activeElement !== act) act.focus({ preventScroll: true });
    stop(); press(b.dataset.k);
    if (b.dataset.k === 'del') rep = setTimeout(() => { rep = setInterval(() => press('del'), 60); }, 380);
  });
  ['pointerup', 'pointercancel'].forEach(t => addEventListener(t, stop));
  page.addEventListener('mousedown', e => { if (e.target.closest('.k')) e.preventDefault(); });
  page.addEventListener('beforeinput', e => { if (e.data === ',') { e.preventDefault(); act = e.target; type('.'); } });

  let tt; function toast(s) { const t = $('#toast'); t.textContent = s; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 1300); }
  const copy = s => navigator.clipboard ? navigator.clipboard.writeText(s).then(() => toast('Скопировано: ' + s), () => toast('Не удалось скопировать')) : toast('Не удалось скопировать');

  // ── Экран формулы
  function open(f) {
    const fresh = () => ({ v: Object.fromEntries(f.vars.map(v => [v.k, v.def])), k: f.out, L: f.list ? f.list.def.map(r => r.map(String)) : null });
    let st = db.s[f.id]; if (!st || !f.solve.includes(st.k) || (f.list && !(st.L && st.L.length))) st = db.s[f.id] = fresh();
    f.vars.forEach(v => { if (st.v[v.k] == null) st.v[v.k] = v.def; });
    const V = k => f.vars.find(v => v.k === k);
    let on = null, result = NaN;
    page.innerHTML = `<header class="bar"><button class="ic back" aria-label="Назад к формулам">${I.back}</button><h1>${f.name}</h1><button class="ic reset" aria-label="Вернуть исходный пример">${I.reset}</button></header>
      <section class="hero"><button class="res" aria-label="Скопировать результат"><small></small><output aria-live="polite"></output></button><div class="fx sym"></div><div class="fx num"></div></section>
      <div class="scroll"><div class="body"></div><div class="exs"></div>${f.note ? `<p class="note">${f.note}</p>` : ''}${f.table ? '<details><summary>График выплат</summary><div class="tb"></div></details>' : ''}</div>
      <div class="pad" hidden>${padHTML(false)}</div>`;
    const body = $('.body', page), out = $('.res output', page), res = $('.res', page), pad = $('.pad', page);
    const inputs = () => $$('input', body);

    function fields() {
      let h = f.solve.length > 1 ? `<div class="find" role="group" aria-label="Что найти"><span>Найти</span>${f.solve.map(k => `<button class="chip" data-s="${k}" aria-pressed="${k === st.k}" title="${V(k).label}">${plain(V(k).sym)}</button>`).join('')}</div>` : '';
      h += '<div class="card">' + f.vars.filter(v => v.k !== st.k).map(v => v.unit === 'm'
        ? `<div class="f per"><span class="l">${v.label}</span><div class="seg">${[1, 2, 4, 12, 52, 365].map(m => `<button data-m="${m}" data-v="${v.k}" aria-pressed="${+st.v[v.k] === m}">${m}</button>`).join('')}</div></div>`
        : `<label class="f"><span class="l">${plain(v.sym)}<i>${v.label}</i></span><input data-v="${v.k}" data-u="${v.unit}" inputmode="none" enterkeyhint="next" autocomplete="off" autocorrect="off" spellcheck="false" value="${pretty(st.v[v.k])}"><span class="u">${v.unit === 'n' ? '' : v.unit}</span></label>`).join('') + '</div>';
      if (f.list) h += `<h3>${f.list.title}${f.list.cols.length > 1 ? `<span>${f.list.cols.map(c => c[1]).join(', ')}</span>` : ''}</h3><div class="card">` + st.L.map((r, i) => `<div class="lr"><span>${f.list.unit} ${i + 1}</span>${r.map((c, j) => `<label><input data-i="${i}" data-j="${j}" data-u="${f.list.cols[j][2]}" aria-label="${f.list.cols[j][1]}, ${f.list.unit.toLowerCase()} ${i + 1}" inputmode="none" enterkeyhint="next" autocomplete="off" value="${pretty(c)}"><em>${f.list.cols[j][2]}</em></label>`).join('')}<button class="ic rm" data-i="${i}" aria-label="Удалить строку ${i + 1}" ${st.L.length < 2 ? 'disabled style="visibility:hidden"' : ''}>${I.x}</button></div>`).join('') + '<button class="add">Добавить ещё</button></div>';
      body.innerHTML = h;
    }
    const val = v => v.unit === 'm' ? +st.v[v.k] : read(st.v[v.k], v.unit);

    function calc() {
      const vals = {}; let miss = false;
      f.vars.forEach(v => { if (v.k === st.k) return; vals[v.k] = val(v); if (!isFinite(vals[v.k])) miss = true; });
      let L = null; if (f.list) { L = st.L.map(r => r.map((c, j) => c === '' ? 0 : read(c, f.list.cols[j][2]))); if (L.some(r => r.some(c => !isFinite(c)))) miss = true; }
      inputs().forEach(i => i.parentNode.classList.toggle('bad', i.value !== '' && !isFinite(read(i.value, i.dataset.u))));
      const u = V(st.k).unit; let r = miss ? NaN : solveFor(f, vals, st.k, L); const good = isFinite(r);
      result = r; last = good ? { v: r, u } : null; if (good) vals[st.k] = r;
      res.classList.toggle('off', !good); $('small', res).textContent = V(st.k).label;
      out.textContent = good ? show(r, u) : miss ? 'Проверьте числа в полях' : f.err || 'При таких данных решения нет';
      out.style.transform = ''; if (good) { const w = out.scrollWidth, c = out.clientWidth; if (w > c) out.style.transform = `scale(${c / w})`, out.style.overflow = 'visible'; else out.style.overflow = ''; }
      $('.num', page).innerHTML = good ? '<math displaystyle="true">' + f.tex(tex(vals, true), L) + '</math>' : '';
      const ex = good && f.extra ? f.extra(vals, L).filter(e => e[2] === 't' || isFinite(e[1])) : [];
      $('.exs', page).innerHTML = ex.map(e => `<div class="ex"><span>${e[0]}</span><span>${show(e[1], e[2])}</span></div>`).join('');
      const d = $('details', page); if (d) { d.hidden = !good; if (good && d.open) table(vals); d.ontoggle = () => d.open && result === r && good && table(vals); }
    }
    function table(vals) { const t = f.table(vals); $('.tb', page).innerHTML = t ? '<table><thead><tr><th>№</th><th>Проценты</th><th>Долг</th><th>Остаток</th></tr></thead><tbody>' + t.map(r => `<tr><td>${r[0]}</td><td>${N2.format(r[1])}</td><td>${N2.format(r[2])}</td><td>${N2.format(r[3])}</td></tr>`).join('') + '</tbody></table>' : '<p class="note">График строится до 2000 платежей.</p>'; }
    function tex(x, num) {
      const c = k => `class="v${k === st.k ? ' is-out' : ''}${!num && k === on ? ' is-on' : ''}" data-k="${k}"`;
      const nm = (v, u) => { const a = Math.abs(v), s = `<mn>${minus((a >= 1000 || (u === '$' && a >= 1) ? N2 : a >= 1 ? N4 : N6).format(v).replace(/\.00$/, ''))}</mn>`; return v < 0 ? `<mrow><mo>(</mo>${s}<mo>)</mo></mrow>` : s; };
      const fn = k => `<mrow ${c(k)}>${num ? nm(x[k], V(k).unit) : msym(V(k).sym)}</mrow>`; fn.num = nm; fn.x = x; fn.dot = num ? '<mo>×</mo>' : '<mspace width=".12em"/>'; return fn;
    }
    const symbols = () => { $('.sym', page).innerHTML = '<math displaystyle="true">' + f.tex(tex(st.v, false)) + '</math>'; };
    const all = () => { fields(); symbols(); calc(); };

    body.addEventListener('input', e => { const i = e.target, s = norm(i.value); if (i.dataset.v) st.v[i.dataset.v] = s; else st.L[i.dataset.i][i.dataset.j] = s; save(); calc(); });
    body.addEventListener('focusin', e => { const i = e.target; if (i.tagName !== 'INPUT') return; act = i; on = i.dataset.v || null; i.value = norm(i.value); i.select(); $('[data-k=ans]', pad).disabled = !db.ans; pad.hidden = false; symbols(); if (!wide.matches) requestAnimationFrame(() => i.closest('.f,.lr').scrollIntoView({ block: 'nearest' })); });
    body.addEventListener('focusout', e => { const i = e.target; if (i.tagName !== 'INPUT') return; i.value = pretty(norm(i.value)); setTimeout(() => { if (!pad.isConnected) return; if (!body.contains(document.activeElement) || document.activeElement.tagName !== 'INPUT') { pad.hidden = true; on = null; symbols(); } }, 0); });
    const next = i => { const a = inputs(), n = a[(a.indexOf(i) + 1) % a.length]; n === i ? i.select() : n.focus({ preventScroll: true }); };
    body.addEventListener('done', e => next(e.target));
    body.addEventListener('keydown', e => { if (e.target.tagName === 'INPUT' && e.key === 'Enter') { e.preventDefault(); next(e.target); } });
    body.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.s && b.dataset.s !== st.k) { // меняем искомую, все числа сохраняются
        const v = V(st.k); if (isFinite(result)) st.v[st.k] = raw(v.unit === '$' ? +result.toFixed(4) : +(v.unit === '%' ? result * 100 : result).toFixed(8)); else if (!st.v[st.k]) st.v[st.k] = v.def;
        st.k = b.dataset.s; on = null; all();
      } else if (b.dataset.m) { st.v[b.dataset.v] = b.dataset.m; $$('button', b.parentNode).forEach(x => x.setAttribute('aria-pressed', x === b)); calc(); }
      else if (b.classList.contains('add')) { st.L.push([...st.L[st.L.length - 1]]); all(); $(`input[data-i="${st.L.length - 1}"]`, body).focus({ preventScroll: true }); }
      else if (b.classList.contains('rm')) { st.L.splice(+b.dataset.i, 1); all(); }
      save();
    });
    $('.hero', page).addEventListener('click', e => { const v = e.target.closest('.v'); if (!v) return; const i = $(`input[data-v="${v.dataset.k}"]`, body); if (i) i.focus(); });
    res.onclick = () => { if (isFinite(result)) copy(V(st.k).unit === '%' ? N6.format(result * 100) + '%' : raw(+result.toFixed(6))); };
    $('.back', page).onclick = back;
    $('.reset', page).onclick = () => { st = db.s[f.id] = fresh(); save(); on = null; all(); toast('Пример восстановлен'); };
    all();
    const first = inputs()[0]; if (first) first.focus({ preventScroll: true });
  }

  // ── Обычный калькулятор
  function openCalc() {
    page.innerHTML = `<header class="bar"><button class="ic back" aria-label="Назад к формулам">${I.back}</button><h1>Калькулятор</h1><button class="ic reset" aria-label="Очистить историю">${I.reset}</button></header>
      <div class="tape"></div><div class="expr"><input inputmode="none" autocomplete="off" autocorrect="off" spellcheck="false" aria-label="Выражение" placeholder="0"><output aria-live="polite"></output></div><div class="pad keep">${padHTML(true)}</div>`;
    const i = $('.expr input', page), o = $('.expr output', page), tape = $('.tape', page);
    const draw = () => { tape.innerHTML = db.tape.map((t, n) => `<button data-n="${n}">${t[0].replace(/[<&]/g, '')}<b>${show(t[1])}</b></button>`).join(''); tape.scrollTop = 1e9; $('[data-k=ans]', page).disabled = !db.ans; };
    i.oninput = () => { const v = parse(i.value); o.textContent = i.value && isFinite(v) && !/^-?[\d.]+$/.test(i.value) ? '= ' + show(v) : ''; };
    const eq = () => { const v = parse(i.value); if (!isFinite(v)) { if (i.value) o.textContent = 'Проверьте выражение'; return; } if (/^-?[\d.]+$/.test(i.value)) return; db.tape.push([i.value, v]); db.tape = db.tape.slice(-50); db.ans = { v, u: '' }; save(); draw(); i.value = raw(v); o.textContent = ''; i.setSelectionRange(99, 99); };
    i.addEventListener('done', eq); i.onkeydown = e => { if (e.key === 'Enter' || e.key === '=') { e.preventDefault(); eq(); } };
    i.onfocus = () => { act = i; };
    tape.onclick = e => { const b = e.target.closest('button'); if (b) { i.focus(); type(raw(db.tape[b.dataset.n][1])); } };
    $('.back', page).onclick = back; $('.reset', page).onclick = () => { db.tape = []; save(); draw(); };
    draw(); act = i; i.focus({ preventScroll: true });
  }

  addEventListener('keydown', e => {
    if (e.key === 'Escape' && cur && !wide.matches) back();
    if (e.key === '/' && document.activeElement.tagName !== 'INPUT') { e.preventDefault(); q.focus(); }
  });
  drawList(); route();
  if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js');
})();
