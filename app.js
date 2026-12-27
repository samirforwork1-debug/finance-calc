(function () {
  'use strict';
  const { list: FORMULAS, byId, solveFor, parse, norm } = window.FIN;
  const $ = s => document.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
  const fx = $('#fx'), res = $('#res'), out = $('#res output'), more = $('#more'), btns = $('#btns');
  const SHORT = { per: 'Periodic rate', ear: 'EAR', eqr: 'Equivalent rate', apr: 'APR from EAR',
    pv: 'Present value', lump: 'Future value', apv: 'Annuity PV', afv: 'Annuity FV', perp: 'Perpetuity', gperp: 'Growing perpetuity', adue: 'Annuity due', gann: 'Growing annuity', save: 'Savings plan', goal: 'Savings goal', tvm: 'TVM',
    pmt: 'Loan payment', ipay: 'Interest payment', ppay: 'Principal payment', rbal: 'Remaining balance', ptot: 'Total principal', itot: 'Total interest', loan: 'Loan with APR', bal: 'Balance with APR',
    real: 'Real rate', nomi: 'Nominal rate', infl: 'Inflation rate', term: 'PV, different rates', npv: 'NPV', ror: 'Rate of return', stream: 'Cash flows, NPV',
    cpn: 'Coupon', zero: 'Zero-coupon bond', bond: 'Coupon bond', dbond: 'Price change', spread: 'Credit spread', bzero: 'Bond from zeros',
    st1: 'One-year price', tr: 'Total return', gordon: 'Dividend growth', ddm: 'Dividends by year', ddmg: 'Dividends + growth', two: 'Two growth rates', grow: 'Growth rate g', cut: 'Payout vs growth', payout: 'Total payout' };
  const CATS = [[1, 'Ставки'], [2, 'PV и FV'], [3, 'Кредиты'], [4, 'Инфляция'], [5, 'NPV'], [6, 'Облигации'], [7, 'Акции'], [0, 'Обычный']];
  const COMP = [['Annually', 1], ['Semiannually', 2], ['Quarterly', 4], ['Monthly', 12], ['Biweekly', 26], ['Daily', 365]];

  // ── Память
  let db = { id: 'apv', cat: 2, s: {}, plain: '', tape: [], ans: null };
  try { db = Object.assign(db, JSON.parse(localStorage.getItem('fincalc3') || '{}')); } catch (e) {}
  const save = () => { try { localStorage.setItem('fincalc3', JSON.stringify(db)); } catch (e) {} };

  // ── Числа
  const nf = (a, b) => new Intl.NumberFormat('en-US', { minimumFractionDigits: a, maximumFractionDigits: b });
  const N2 = nf(2, 2), N4 = nf(0, 4), N6 = nf(0, 6), Nx = nf(0, 10), minus = s => s.replace(/^-/, '−');
  function show(v, u) {
    if (u === 't') return v;
    if (Math.abs(v) < 1e-9) v = 0;
    if (Math.abs(v) >= 1e15) return minus(v.toExponential(4)).replace('e+', ' × 10^');
    if (u === '%') return minus(N4.format(v * 100)) + '%';
    if (u === '$') { const s = (v && Math.abs(v) < 1 ? nf(2, 4) : N2).format(v); return s[0] === '-' ? '−$' + s.slice(1) : '$' + s; }
    return minus((u === 'n' ? N4 : Nx).format(v));
  }
  const raw = v => String(Number(v.toPrecision(12)));
  const pretty = s => /^\d+(\.\d*)?$/.test(s) ? s.replace(/^\d+/, d => d.replace(/\B(?=(\d{3})+$)/g, ',')) : s.replace(/-/g, '−').replace(/\*/g, '×').replace(/\//g, '÷').replace(/</g, '');
  const read = s => parse(s); // ставки вводятся долей: 0.08
  const html = s => s.split('_').map((p, i) => i ? `<sub>${p}</sub>` : p).join('');
  const math = s => { const [a, b] = s.split('_'); return b ? `<msub><mi>${a}</mi><mi>${b}</mi></msub>` : `<mi>${a}</mi>`; };

  // ── Состояние: пустая буква = то, что нужно найти
  let f = null, st = null, on = null, fresh = false, last = null;
  const V = k => f.vars.find(v => v.k === k);
  const blank = F => ({ v: Object.fromEntries(F.vars.map(v => [v.k, v.unit === 'm' || v.k === 'C0' || (F.id === 'dbond' && v.k === 'F') ? v.def : ''])), L: F.list ? F.list.def.map(r => r.map(() => '')) : null });
  const cell = k => { const m = /^L(\d+)_(\d+)$/.exec(k); return m && [+m[1], +m[2]]; };
  const get = k => { if (!f) return db.plain; const c = cell(k); return c ? st.L[c[0]][c[1]] : st.v[k]; };
  const set = (k, s) => { if (!f) db.plain = s; else { const c = cell(k); if (c) st.L[c[0]][c[1]] = s; else st.v[k] = s; } };
  const info = k => { const c = cell(k); if (!c) return V(k); const x = f.list.cols[c[1]]; return { sym: x[1] + '_' + (c[0] + 1), unit: x[2], label: `${f.list.unit.toLowerCase()} ${c[0] + 1}` }; };

  function solve() {
    const empty = f.vars.filter(v => st.v[v.k] === '').map(v => v.k), le = [];
    if (st.L) st.L.forEach((r, i) => r.forEach((s, j) => s === '' && le.push(`L${i}_${j}`)));
    const names = a => a.map(k => html(info(k).sym)).join(', ');
    if (!empty.length && !le.length) return { msg: 'Сотрите букву, которую нужно найти' };
    if (empty.length !== 1 || le.length) { const need = [...empty.filter(k => k !== f.out || !empty.length), ...le]; return { msg: need.length ? 'Осталось вписать: ' + names(need) : 'Сотрите букву, которую нужно найти' }; }
    const k = empty[0]; if (!f.solve.includes(k)) return { msg: 'Впишите ' + names([k]) + ', а чтобы получить ответ, сотрите ' + names([f.out]) };
    const x = {}; for (const v of f.vars) if (v.k !== k) x[v.k] = read(st.v[v.k], v.unit);
    const L = st.L && st.L.map(r => r.map((s, j) => read(s, f.list.cols[j][2])));
    if (Object.values(x).some(v => !isFinite(v)) || (L && L.flat().some(v => !isFinite(v)))) return { msg: 'Допишите число' };
    const r = solveFor(f, x, k, L); if (!isFinite(r)) return { msg: f.err || 'При таких числах решения нет' };
    x[k] = r; return { k, r, x, L };
  }

  // ── Экран
  function slot(k) {
    const s = get(k), i = info(k), a = k === on;
    const txt = s === '' ? math(i.sym) : `<mtext>${/[-+*/^×÷−]/.test(s) ? '(' + pretty(s) + ')' : pretty(s)}</mtext>`;
    return `<mrow class="slot${s ? ' fill' : ''}${a ? ' on' : ''}${!s && last && last.k === k ? ' found' : ''}" data-k="${k}"><mspace width=".1em"/>${txt}${a ? '<mtext class="caret">|</mtext>' : ''}<mspace width=".1em"/></mrow>`;
  }
  function draw() {
    document.body.classList.toggle('plainmode', !f); const ex = $('#ex');
    if (!f) {
      const v = parse(db.plain); last = null; out.style.fontSize = ''; $('#name').textContent = 'Обычный счёт';
      fx.innerHTML = `<span class="plain">${pretty(db.plain)}<span class="caret">|</span></span>`; fx.scrollLeft = 1e5;
      more.innerHTML = ''; $('#hint').textContent = ''; res.classList.remove('off');
      out.textContent = isFinite(v) && !/^-?[\d.]+$/.test(db.plain) ? '= ' + show(v) : ''; res.value = isFinite(v) ? raw(v) : '';
      ex.innerHTML = db.tape.slice(-20).reverse().map(t => `<button class="tape" data-v="${raw(t[1])}">${pretty(t[0])} = <b>${show(t[1])}</b></button>`).join(''); save(); return;
    }
    const r = solve(); last = r.k ? { k: r.k, v: r.r, u: V(r.k).unit } : null;
    const seen = new Set(), v = k => { seen.add(k); return slot(k); };
    v.num = k => v(k); v.dot = '<mo>×</mo>'; v.x = {};
    const x0 = fx.scrollLeft; fx.style.fontSize = '';
    fx.innerHTML = '<math displaystyle="true">' + f.tex(v, st.L && st.L.map((row, i) => row.map((_, j) => `L${i}_${j}`))) + '</math>';
    const m = fx.firstChild, w = m.getBoundingClientRect().width; m.style.fontSize = '';
    if (w > fx.clientWidth) m.style.fontSize = Math.max(17, 2 * Math.floor(parseFloat(getComputedStyle(m).fontSize) * fx.clientWidth / w * .49)) + 'px';
    fx.scrollLeft = x0; const a = fx.querySelector('.on');
    if (a) { const b = a.getBoundingClientRect(), c = fx.getBoundingClientRect(); if (b.right > c.right) fx.scrollLeft += b.right - c.right + 24; else if (b.left < c.left) fx.scrollLeft -= c.left - b.left + 24; }
    more.innerHTML = f.vars.filter(q => !seen.has(q.k)).map(q => `<button class="slot${q.k === on ? ' on' : ''}" data-k="${q.k}">${html(q.sym)}${st.v[q.k] ? ' = ' + pretty(st.v[q.k]) : ''}</button>`).join('')
      + (st.L ? `<button class="step" data-n="1">+ ${f.list.unit.toLowerCase()}</button>${st.L.length > 1 ? `<button class="step" data-n="-1">− ${f.list.unit.toLowerCase()}</button>` : ''}` : '')
      + (info(on).unit === 'm' ? COMP.map(c => `<button class="comp" data-m="${c[1]}" aria-pressed="${get(on) === String(c[1])}">${c[0]} <b>${c[1]}</b></button>`).join('') : '');
    const i = info(on); const cur = get(on), pv = i.unit === '%' ? read(cur) : NaN;
    $('#hint').innerHTML = `<b>${html(i.sym)}${cur ? ' = ' + pretty(cur) : ''}</b> ${i.label[0].toLowerCase() + i.label.slice(1)}${i.unit !== '%' ? '' : isFinite(pv) ? `, это ${show(pv, '%')}` : ', 8% пишите как 0.08'}`;
    res.classList.toggle('off', !last);
    if (last) { out.innerHTML = html(V(r.k).sym) + ' = ' + (last.u === '%' ? `${minus(N6.format(r.r))} <small>${show(r.r, '%')}</small>` : show(r.r, last.u)); res.value = raw(+r.r.toFixed(last.u === '%' ? 8 : 6)); } else { out.innerHTML = r.msg; res.value = ''; }
    out.style.fontSize = ''; if (last && out.scrollWidth > out.clientWidth) out.style.fontSize = Math.max(18, Math.floor(parseFloat(getComputedStyle(out).fontSize) * out.clientWidth / out.scrollWidth)) + 'px';
    const open = ex.querySelector('details[open]');
    ex.innerHTML = last && f.extra ? f.extra(r.x, r.L).filter(e => e[2] === 't' || isFinite(e[1])).map(e => `<div class="ex"><span>${e[0]}</span><span>${show(e[1], e[2])}</span></div>`).join('') : '';
    if (last && f.table) {
      const d = document.createElement('details'); d.innerHTML = '<summary>График выплат</summary><div></div>';
      d.ontoggle = () => { if (!d.open) return; const t = f.table(r.x); d.lastChild.innerHTML = t ? '<table><tr><th>№</th><th>Проценты</th><th>Долг</th><th>Остаток</th></tr>' + t.map(q => `<tr><td>${q[0]}</td><td>${N2.format(q[1])}</td><td>${N2.format(q[2])}</td><td>${N2.format(q[3])}</td></tr>`).join('') + '</table>' : 'Слишком много платежей'; };
      if (open) d.open = true; ex.append(d);
    }
    save();
  }
  const order = () => [...new Set($$('.slot[data-k]', $('#screen')).map(e => e.dataset.k))];
  const pick = k => { on = k; fresh = true; draw(); };
  function next(d = 1) { // сначала пустые буквы, потом по кругу; искомую пропускаем
    const o = order(), i = o.indexOf(on), ring = o.map((_, j) => o[(i + d * (j + 1) + o.length * 2) % o.length]).filter(k => k !== on);
    const skip = k => k === (last ? last.k : f.out);
    pick(ring.find(k => !skip(k) && get(k) === '') || ring.find(k => !skip(k)) || on);
  }

  // ── Ввод
  function press(k) {
    if (k === 'go') { if (f) return next(); const v = parse(db.plain); if (!isFinite(v)) return; if (!/^-?[\d.]+$/.test(db.plain)) { db.tape = [...db.tape, [db.plain, v]].slice(-50); db.ans = { v, u: '' }; } db.plain = raw(v); fresh = true; keys(); return draw(); }
    let s = get(on) || '';
    if (k === 'ac') s = '';
    else if (k === 'del') s = fresh && f ? '' : s.slice(0, -1);
    else if (k === 'neg') s = s[0] === '-' ? s.slice(1) : '-' + s;
    else {
      if (k === 'ans') { if (!db.ans) return; k = raw(db.ans.v); }
      s = fresh && !/^[-+*/^]$/.test(k) ? k : s + k;
    }
    fresh = false; set(on, s); draw();
  }
  function keys() {
    const k = (t, d = t, c = '', l = t) => `<button class="k ${c}" tabindex="-1" data-k="${d}" aria-label="${l}">${t}</button>`;
    $('#pad').innerHTML = k('(', '(', 's') + k(')', ')', 's') + k('<span>x<sup>y</sup></span>', '^', 's', 'степень') + k('Ans', 'ans', 's', 'прошлый ответ')
      + k('AC', 'ac', 'fn', 'стереть число') + k('−/+', 'neg', 'fn', 'сменить знак') + k('⌫', 'del', 'fn', 'стереть цифру') + k('÷', '/', 'op', 'разделить')
      + k(7) + k(8) + k(9) + k('×', '*', 'op', 'умножить') + k(4) + k(5) + k(6) + k('−', '-', 'op', 'минус') + k(1) + k(2) + k(3) + k('+', '+', 'op', 'плюс')
      + k(0, 0, 'w') + k('.', '.', '', 'точка') + (f ? k('→', 'go', 'main', 'следующая буква') : k('=', 'go', 'main', 'равно'));
    $('[data-k=ans]').disabled = !db.ans;
  }
  let rep; const stop = () => { clearTimeout(rep); clearInterval(rep); };
  $('#pad').addEventListener('pointerdown', e => { const b = e.target.closest('.k'); if (!b || b.disabled) return; e.preventDefault(); stop(); press(b.dataset.k); if (b.dataset.k === 'del') rep = setTimeout(() => { rep = setInterval(() => press('del'), 70); }, 400); });
  ['pointerup', 'pointercancel'].forEach(t => addEventListener(t, stop));
  addEventListener('keydown', e => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const btn = document.activeElement.closest('button,summary'), k = e.key;
    if ((k === 'Enter' || k === ' ') && btn) return;
    const m = { Enter: 'go', '=': 'go', Backspace: 'del', ',': '.' }[k] || (/^[\d.()+\-*/^]$/.test(k) ? k : null);
    if (m) { e.preventDefault(); if (btn) btn.blur(); press(m); }
    else if (f && (k === 'ArrowRight' || k === 'ArrowLeft')) { e.preventDefault(); const o = order(); pick(o[(o.indexOf(on) + (k === 'ArrowRight' ? 1 : -1) + o.length) % o.length]); }
  });
  addEventListener('paste', e => { const s = norm(e.clipboardData.getData('text')).replace(/[\s$%]/g, ''); if (isFinite(parse(s))) { fresh = false; set(on, s); draw(); } });

  // Буква в степени маленькая, поэтому выбираем ближайшую к пальцу
  fx.onclick = e => {
    let best, d = 1e9;
    $$('.slot', fx).forEach(s => { const b = s.getBoundingClientRect(), x = Math.max(b.left - e.clientX, 0, e.clientX - b.right), y = Math.max(b.top - e.clientY, 0, e.clientY - b.bottom), q = Math.hypot(x, y); if (q < d) { d = q; best = s; } });
    if (best && d < 40) pick(best.dataset.k);
  };
  more.onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.k) return pick(b.dataset.k); if (b.dataset.m) { set(on, b.dataset.m); return pick(on); } if (+b.dataset.n > 0) { st.L.push(st.L[0].map(() => '')); pick(`L${st.L.length - 1}_0`); } else { st.L.pop(); const c = cell(on); pick(c && c[0] >= st.L.length ? 'L0_0' : on); } };
  $('#ex').onclick = e => { const b = e.target.closest('.tape'); if (b) { db.plain = fresh ? b.dataset.v : db.plain + b.dataset.v; fresh = false; draw(); } };
  let tt; const toast = s => { const t = $('#toast'); t.textContent = s; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 1300); };
  res.onclick = () => { const s = res.value; if (s && navigator.clipboard) navigator.clipboard.writeText(s).then(() => toast('Скопировано: ' + s), () => toast('Не удалось скопировать')); };
  $('#clear').onclick = () => { if (f) { st = db.s[f.id] = blank(f); start(); } else { db.plain = ''; db.tape = []; draw(); } };

  // ── Кнопки формул
  function start() { on = null; last = null; on = f.vars[1] ? f.vars[1].k : 'L0_0'; draw(); const o = order().filter(k => k !== f.out); pick(o.find(k => get(k) === '') || o[0]); }
  function open(id) {
    if (last) db.ans = { v: last.v, u: last.u };
    f = byId[id] || null; db.id = f ? id : 'calc'; last = null; history.replaceState(null, '', '#' + db.id); keys(); fx.scrollLeft = 0; $('#screen').scrollTop = 0;
    if (f) { if (!db.s[id]) db.s[id] = blank(f); st = db.s[id]; $('#name').textContent = f.name; start(); } else { st = null; on = null; fresh = false; draw(); }
    $$('button', btns).forEach(b => b.setAttribute('aria-pressed', b.dataset.id === db.id));
  }
  function cats() {
    $('#cats').innerHTML = CATS.map(c => `<button data-c="${c[0]}" aria-pressed="${c[0] === db.cat}">${c[1]}</button>`).join('');
    btns.innerHTML = FORMULAS.filter(q => q.ch === db.cat).map(q => `<button data-id="${q.id}">${SHORT[q.id]}</button>`).join(''); btns.scrollLeft = 0;
    $$('button', btns).forEach(b => b.setAttribute('aria-pressed', b.dataset.id === db.id));
    const a = $$('[aria-pressed=true]', btns)[0]; if (a) btns.scrollLeft = a.offsetLeft - btns.offsetLeft - btns.clientWidth / 2 + a.offsetWidth / 2;
  }
  $('#cats').onclick = e => { const b = e.target.closest('button'); if (b) { db.cat = +b.dataset.c; if (!db.cat) open('calc'); cats(); save(); } };
  btns.onclick = e => { const b = e.target.closest('button'); if (b) open(b.dataset.id); };
  function route() { const h = location.hash.slice(1), id = h === 'calc' || byId[h] ? h : db.id; db.cat = byId[id] ? byId[id].ch : 0; cats(); open(id); }
  addEventListener('hashchange', route); addEventListener('resize', draw); route();

  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    const had = navigator.serviceWorker.controller; navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(g => {
      document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && g.update().catch(() => {}));
    }).catch(() => {});
    navigator.serviceWorker.addEventListener('controllerchange', () => had && location.reload());
  }
})();
