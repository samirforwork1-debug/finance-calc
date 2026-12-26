/* Формулы: чистая математика, без DOM. Проценты внутри всегда доли (8% = 0.08). */
(function (root) {
  'use strict';
  const fr = (a, b) => `<mfrac><mrow>${a}</mrow><mrow>${b}</mrow></mfrac>`;
  const pw = (a, b) => `<msup><mrow>${a}</mrow><mrow>${b}</mrow></msup>`;
  const o = s => `<mo>${s}</mo>`;
  const n = s => `<mn>${s}</mn>`;
  const par = a => `<mrow><mo>(</mo>${a}<mo>)</mo></mrow>`;
  const br = a => `<mrow><mo>[</mo>${a}<mo>]</mo></mrow>`;
  const eq = o('='), pl = o('+'), mi = o('−'), x = o('×'), one = n('1');
  const g1 = r => par(one + pl + r);
  const AF = (r, N) => fr(one, r) + br(one + mi + fr(one, pw(g1(r), N)));
  const sum = (i, N, body) => `<munderover><mo>∑</mo><mrow><mi>${i}</mi><mo>=</mo><mn>1</mn></mrow><mi>N</mi></munderover>${body}`;
  const S = (a, b) => `<msub><mi>${a}</mi><mi>${b}</mi></msub>`;
  const terms = list => list.join(pl);

  const af = (r, N) => Math.abs(r) < 1e-10 ? N : -Math.expm1(-N * Math.log1p(r)) / r;
  const fva = (r, N) => Math.abs(r) < 1e-10 ? N : Math.expm1(N * Math.log1p(r)) / r;
  const pow = (r, N) => Math.pow(1 + r, N);
  const gaf = (r, g, N) => Math.abs(r - g) < 1e-10 ? N / (1 + r) : (1 - Math.pow((1 + g) / (1 + r), N)) / (r - g);
  const perp = (c, r, g) => r - g > 0 ? c / (r - g) : NaN;
  const bond = (F, c, m, T, y) => (F * c / m) * af(y / m, T * m) + F / pow(y / m, T * m);

  // [ключ, символ, подпись, единица, значение по умолчанию]; первая переменная вычисляется по умолчанию
  const M = ['m', 'm', 'Периодов в году', 'm', 12];
  const M2 = ['m', 'm', 'Выплат в году', 'm', 2];
  const RG = 'Ставка r должна быть больше роста g';

  const F = [
    // ── Chapter 5 Formula Sheet
    { id: 'per', name: 'Periodic Interest Rate', hint: 'APR в ставку за месяц, квартал и так далее', kw: 'apr monthly ставка за период',
      vars: [['r','r','Ставка за период','%',0],['APR','APR','Номинальная ставка','%',6],M],
      f: v => v.APR / v.m, tex: v => v('r')+eq+fr(v('APR'), v('m')) },
    { id: 'apr', name: 'APR from EAR', hint: 'Эффективная ставка в номинальную', kw: 'apr ear',
      vars: [['APR','APR','Номинальная ставка','%',0],['EAR','EAR','Эффективная ставка','%',6],M],
      f: v => v.m * (pow(v.EAR, 1 / v.m) - 1), tex: v => v('APR')+eq+v('m')+par(pw(g1(v('EAR')), fr(one, v('m')))+mi+one),
      extra: v => [['Ставка за период, APR ÷ m', v.APR / v.m, '%']] },
    { id: 'pv', name: 'Present Value', hint: 'Сколько будущая сумма стоит сегодня', kw: 'pv discount',
      vars: [['PV','PV','Сумма сегодня','$',0],['FV','FV','Будущая стоимость','$',1000],['r','r','Ставка за период','%',8],['n','N','Число периодов','n',5]],
      f: v => v.FV / pow(v.r, v.n), tex: v => v('PV')+eq+fr(v('FV'), pw(g1(v('r')), v('n'))) },
    { id: 'rbal', name: 'Remaining Loan Balance', hint: 'Остаток долга после k платежей', kw: 'остаток outstanding balance',
      vars: [['B','Balance','Остаток долга','$',0],['C','C','Платёж за период','$',1000],['r','r','Ставка за период','%',0.5],['n','N','Всего платежей','n',180],['k','k','Сделано платежей','n',60]],
      f: v => v.k > v.n ? NaN : v.C * af(v.r, v.n - v.k), tex: v => v('B')+eq+fr(v('C'), v('r'))+par(one+mi+fr(one, pw(g1(v('r')), v('n')+mi+v('k')))), err: 'Платежей k не больше, чем во всём сроке' },
    { id: 'ptot', name: 'Total Principal Paid', hint: 'Сколько долга погашено за время', kw: 'principal period',
      vars: [['Pr','Principal','Погашено долга','$',0],['Bs','Balance_start','Долг в начале','$',50000],['Be','Balance_end','Долг в конце','$',42000]],
      f: v => v.Bs - v.Be, tex: v => v('Pr')+eq+v('Bs')+mi+v('Be') },
    { id: 'itot', name: 'Total Interest Paid', hint: 'Сколько процентов уплачено за время', kw: 'interest period',
      vars: [['I','Interest','Уплачено процентов','$',0],['C','C','Платёж за период','$',1000],['k','k','Число платежей','n',12],['Pr','Principal','Погашено долга','$',8000]],
      f: v => v.C * v.k - v.Pr, tex: v => v('I')+eq+v('C')+x+v('k')+mi+v('Pr') },
    { id: 'nomi', name: 'Nominal Interest Rate', hint: 'Реальная ставка плюс инфляция', kw: 'номинальная инфляция',
      vars: [['r','r_nominal','Номинальная ставка','%',0],['rr','r_real','Реальная ставка','%',4],['i','i','Инфляция','%',3]],
      f: v => (1 + v.rr) * (1 + v.i) - 1, tex: v => v('r')+eq+g1(v('rr'))+g1(v('i'))+mi+one },
    { id: 'infl', name: 'Inflation Rate', hint: 'Инфляция из двух ставок', kw: 'инфляция',
      vars: [['i','i','Инфляция','%',0],['r','r_nominal','Номинальная ставка','%',7],['rr','r_real','Реальная ставка','%',4]],
      f: v => (1 + v.r) / (1 + v.rr) - 1, tex: v => v('i')+eq+fr(one+pl+v('r'), one+pl+v('rr'))+mi+one },
    { id: 'npv', name: 'Net Present Value', hint: 'PV минус вложения', kw: 'npv чистая стоимость',
      vars: [['NPV','NPV','Чистая приведённая стоимость','$',0],['PV','PV','Приведённая стоимость','$',12000],['I','Initial Investment','Начальные вложения','$',10000]],
      f: v => v.PV - v.I, tex: v => v('NPV')+eq+v('PV')+mi+v('I') },
    { id: 'ror', name: 'Rate of Return', hint: 'Доходность вложения', kw: 'доходность return',
      vars: [['r','r','Доходность','%',0],['FV','FV','Получите','$',1100],['PV','PV','Вложили','$',1000]],
      f: v => (v.FV - v.PV) / v.PV, tex: v => v('r')+eq+fr(v('FV')+mi+v('PV'), v('PV')) },
    { id: 'pmt', name: 'Loan Payment', hint: 'Платёж по кредиту при ставке за период', kw: 'кредит платеж pmt loan rate',
      vars: [['C','C','Платёж за период','$',0],['P','PV','Сумма кредита','$',50000],['r','r','Ставка за период','%',7],['n','N','Число платежей','n',10]],
      f: v => v.P / af(v.r, v.n), tex: v => v('C')+eq+fr(v('P')+x+v('r'), one+mi+pw(g1(v('r')), mi+v('n'))),
      extra: v => [['Всего выплат', v.C * v.n, '$'], ['Переплата', v.C * v.n - v.P, '$']] },
    { id: 'ipay', name: 'Interest Payment', hint: 'Сколько в платеже процентов', kw: 'проценты платеж кредит interest outstanding balance остаток',
      vars: [['I','Interest','Проценты за период','$',0],['B','Balance','Остаток долга','$',50000],['r','r','Ставка за период','%',7]],
      f: v => v.B * v.r, tex: v => v('I')+eq+v('B')+x+v('r') },
    { id: 'ppay', name: 'Principal Payment', hint: 'Сколько в платеже самого долга', kw: 'основной долг тело кредита платеж principal amortization',
      vars: [['Pr','Principal','Погашение долга','$',0],['C','C','Платёж за период','$',7118.88],['I','Interest','Проценты за период','$',3500]],
      f: v => v.C - v.I, tex: v => v('Pr')+eq+v('C')+mi+v('I') },
    { id: 'lump', name: 'Future Value', hint: 'Одна сумма: сейчас и через n периодов', kw: 'pv fv сложный процент compound discount lump rate of return доходность number of periods срок',
      vars: [['FV','FV','Будущая стоимость','$',0],['C','PV','Сумма сегодня','$',1000],['r','r','Ставка за период','%',8],['n','N','Число периодов','n',5]],
      f: v => v.C * pow(v.r, v.n), tex: v => v('FV')+eq+v('C')+x+pw(g1(v('r')), v('n')),
      extra: v => [['Заработано процентов', v.FV - v.C, '$']] },
    { id: 'stream', name: 'Cash Flow Stream', hint: 'Разные платежи по годам, PV и NPV', kw: 'npv поток платежей денежный uneven чистая стоимость',
      vars: [['PV','PV','Приведённая стоимость','$',0],['r','r','Ставка за период','%',8],['C0','C_0','Платёж сегодня','$',0]],
      list: { start: 1, title: 'Платежи', unit: 'Период', cols: [['C','C','$']], def: [[1000],[2000],[3000]] },
      f: (v, L) => v.C0 + L.reduce((s, c, i) => s + c[0] / pow(v.r, i + 1), 0),
      tex: (v, L) => v('PV')+eq+v('C0')+pl+(L ? terms(L.map((c, i) => fr(v.num(c[0]), pw(g1(v('r')), n(i + 1))))) : sum('n', 'N', fr(S('C','n'), pw(g1(v('r')), '<mi>n</mi>')))),
      extra: (v, L) => [['FV в конце последнего периода', v.PV * pow(v.r, L.length), '$'], ['Сумма платежей', v.C0 + L.reduce((s, c) => s + c[0], 0), '$']],
      note: 'Для NPV поставьте цену проекта в C₀ со знаком минус.' },
    { id: 'perp', name: 'Perpetuity', hint: 'Одинаковый платёж навсегда', kw: 'перпетуитет бессрочный вечный',
      vars: [['PV','PV','Приведённая стоимость','$',0],['C','C','Платёж за период','$',1000],['r','r','Ставка за период','%',5]],
      f: v => perp(v.C, v.r, 0), tex: v => v('PV')+eq+fr(v('C'), v('r')), err: 'Ставка r должна быть больше нуля', note: 'Первый платёж через один период.' },
    { id: 'gperp', name: 'Growing Perpetuity', hint: 'Вечный платёж, растущий на g', kw: 'растущий перпетуитет бессрочный',
      vars: [['PV','PV','Приведённая стоимость','$',0],['C','C','Первый платёж','$',1000],['r','r','Ставка за период','%',8],['g','g','Рост платежа','%',3]],
      f: v => perp(v.C, v.r, v.g), tex: v => v('PV')+eq+fr(v('C'), v('r')+mi+v('g')), err: RG },
    { id: 'apv', name: 'Annuity: Present Value', hint: 'N одинаковых платежей, стоимость сегодня', kw: 'аннуитет pv приведенная lease лизинг',
      vars: [['PV','PV','Приведённая стоимость','$',0],['C','C','Платёж за период','$',1000],['r','r','Ставка за период','%',8],['n','N','Число платежей','n',10]],
      f: v => v.C * af(v.r, v.n), tex: v => v('PV')+eq+fr(v('C'), v('r'))+'<mrow><mo>(</mo>'+one+mi+fr(one, pw(g1(v('r')), v('n')))+'<mo>)</mo></mrow>',
      extra: v => [['Сумма всех платежей', v.C * v.n, '$']], note: 'Первый платёж через один период. Платежи раз в месяц: ставка и срок тоже в месяцах.' },
    { id: 'afv', name: 'Annuity: Future Value', hint: 'Сколько накопится от регулярных взносов', kw: 'аннуитет fv накопления пенсия retirement savings',
      vars: [['FV','FV','Будущая стоимость','$',0],['C','C','Взнос за период','$',1000],['r','r','Ставка за период','%',8],['n','N','Число взносов','n',10]],
      f: v => v.C * fva(v.r, v.n), tex: v => v('FV')+eq+fr(v('C'), v('r'))+par(pw(g1(v('r')), v('n'))+mi+one),
      extra: v => [['Внесено', v.C * v.n, '$'], ['Проценты', v.FV - v.C * v.n, '$']] },
    { id: 'adue', name: 'Annuity Due', hint: 'Первый платёж прямо сегодня', kw: 'аннуитет лотерея lottery начинается сегодня beginning',
      vars: [['PV','PV','Приведённая стоимость','$',0],['C','C','Платёж за период','$',1000],['r','r','Ставка за период','%',8],['n','n','Всего платежей','n',10]],
      f: v => v.C * af(v.r, v.n) * (1 + v.r), tex: v => v('PV')+eq+v('C')+x+AF(v('r'), v('n'))+x+g1(v('r')),
      note: 'То же, что C сегодня плюс обычный аннуитет на n − 1 платежей.' },
    { id: 'gann', name: 'Growing Annuity', hint: 'n платежей, каждый больше на g', kw: 'растущий аннуитет retirement',
      vars: [['PV','PV','Приведённая стоимость','$',0],['C','C','Первый платёж','$',1000],['r','r','Ставка за период','%',10],['g','g','Рост платежа','%',4],['n','n','Число платежей','n',20]],
      f: v => v.C * gaf(v.r, v.g, v.n), tex: v => v('PV')+eq+v('C')+x+fr(one, v('r')+mi+v('g'))+br(one+mi+pw(par(fr(one+pl+v('g'), one+pl+v('r'))), v('n'))),
      extra: v => [['FV в конце срока', v.PV * pow(v.r, v.n), '$'], ['Последний платёж', v.C * pow(v.g, v.n - 1), '$']] },
    { id: 'save', name: 'Savings Plan', hint: 'Есть сумма и регулярные взносы', kw: 'накопления цель nper срок down payment',
      vars: [['FV','FV','Накопится','$',0],['PV','PV','Уже есть','$',10000],['C','C','Взнос за период','$',3000],['r','r','Ставка за период','%',6],['n','n','Число периодов','n',8]],
      f: v => v.PV * pow(v.r, v.n) + v.C * fva(v.r, v.n), tex: v => v('FV')+eq+v('PV')+x+pw(g1(v('r')), v('n'))+pl+v('C')+x+fr(one, v('r'))+br(pw(g1(v('r')), v('n'))+mi+one),
      extra: v => [['Внесено всего', v.PV + v.C * v.n, '$']] },
    { id: 'tvm', name: 'TVM: N, I/Y, PV, PMT, FV', hint: 'Пять клавиш финансового калькулятора', kw: 'excel rate nper pmt hp ti ba ii plus',
      vars: [['FV','FV','Будущая стоимость','$',0],['n','N','Число периодов','n',10],['r','I/Y','Ставка за период','%',8],['PV','PV','Сумма сегодня','$',-10000],['PMT','PMT','Платёж за период','$',-1000]],
      f: v => -(v.PV * pow(v.r, v.n) + v.PMT * fva(v.r, v.n)), tex: v => v('PV')+pl+v('PMT')+x+AF(v('r'), v('n'))+pl+fr(v('FV'), pw(g1(v('r')), v('n')))+eq+n('0'),
      note: 'Знаки как в Excel: отдаёте деньги — минус, получаете — плюс.' },

    { id: 'ear', name: 'APR → EAR', hint: 'Номинальная ставка в эффективную и обратно', kw: 'effective annual rate apy эффективная compounding',
      vars: [['EAR','EAR','Эффективная ставка','%',0],['APR','APR','Номинальная ставка','%',6],M],
      f: v => pow(v.APR / v.m, v.m) - 1, tex: v => v('EAR')+eq+pw(par(one+pl+fr(v('APR'), v('m'))), v('m'))+mi+one,
      extra: v => [['Ставка за период, APR ÷ m', v.APR / v.m, '%']] },
    { id: 'eqr', name: 'Equivalent Interest Rate', hint: 'Перевести ставку на другой срок', kw: 'эквивалентная ставка месячная ear monthly',
      vars: [['rn','r_new','Ставка за n периодов','%',0],['r','r_old','Ставка за один период','%',6],['n','n','Сколько периодов','n','1/12']],
      f: v => pow(v.r, v.n) - 1, tex: v => v('rn')+eq+pw(g1(v('r')), v('n'))+mi+one, note: 'Из годовой в месячную: n = 1/12. Дробь можно так и вводить.' },
    { id: 'loan', name: 'Loan with APR', hint: 'Ипотека, автокредит, лизинг и график выплат', kw: 'ипотека mortgage car кредит amortization lease лизинг аренда',
      vars: [['C','C','Платёж за период','$',0],['P','P','Сумма кредита','$',100000],['APR','APR','Номинальная ставка','%',6],['T','T','Срок, лет','n',15],M],
      f: v => v.P / af(v.APR / v.m, v.T * v.m), tex: v => v('C')+eq+fr(v('P')+x+fr(v('APR'), v('m')), one+mi+pw(par(one+pl+fr(v('APR'), v('m'))), mi+v('T')+x+v('m'))),
      extra: v => [['Всего выплат', v.C * v.T * v.m, '$'], ['Переплата', v.C * v.T * v.m - v.P, '$'], ['Ставка за период', v.APR / v.m, '%']],
      table: v => { const N = Math.round(v.T * v.m), out = []; if (!(N > 0 && N <= 2000)) return null; let b = v.P; for (let i = 1; i <= N; i++) { const it = b * v.APR / v.m; b = b + it - v.C; out.push([i, it, v.C - it, Math.abs(b) < 0.005 ? 0 : b]); } return out; } },
    { id: 'bal', name: 'Loan Balance with APR', hint: 'Сколько ещё должен после k платежей', kw: 'остаток долга кредит outstanding',
      vars: [['B','B','Остаток долга','$',0],['P','P','Сумма кредита','$',100000],['APR','APR','Номинальная ставка','%',6],['T','T','Срок, лет','n',15],['k','k','Сделано платежей','n',60],M],
      solve: ['B', 'P', 'k'],
      f: v => v.k > v.T * v.m ? NaN : v.P / af(v.APR / v.m, v.T * v.m) * af(v.APR / v.m, v.T * v.m - v.k),
      tex: v => v('B')+eq+'<mi>C</mi>'+x+AF('<mi>i</mi>', v('T')+v.dot+v('m')+mi+v('k'))+o(',')+'<mspace width=".6em"/><mi>i</mi>'+eq+fr(v('APR'), v('m')),
      extra: v => { const C = v.P / af(v.APR / v.m, v.T * v.m); return [['Платёж C', C, '$'], ['Погашено долга', v.P - v.B, '$'], ['Уплачено процентов', C * v.k - (v.P - v.B), '$']]; }, err: 'Платежей k не больше, чем во всём сроке' },
    { id: 'goal', name: 'Savings Goal with EAR', hint: 'Взнос, чтобы накопить нужную сумму', kw: 'накопить цель monthly deposit ежемесячный',
      vars: [['C','C','Взнос за период','$',0],['FV','FV','Цель','$',50000],['EAR','EAR','Эффективная ставка','%',5],['T','T','Срок, лет','n',10],M],
      f: v => v.FV / fva(pow(v.EAR, 1 / v.m) - 1, v.T * v.m), tex: v => v('C')+eq+fr(v('FV')+x+'<mi>i</mi>', pw(g1('<mi>i</mi>'), v('T')+v.dot+v('m'))+mi+one)+o(',')+'<mspace width=".6em"/><mi>i</mi>'+eq+pw(g1(v('EAR')), fr(one, v('m')))+mi+one,
      extra: v => [['Ставка за период i', pow(v.EAR, 1 / v.m) - 1, '%'], ['Внесёте сами', v.C * v.T * v.m, '$']] },
    { id: 'real', name: 'Real Interest Rate', hint: 'Ставка за вычетом инфляции', kw: 'реальная номинальная инфляция inflation nominal',
      vars: [['rr','r_real','Реальная ставка','%',0],['r','r_nominal','Номинальная ставка','%',7],['i','i','Инфляция','%',3]],
      f: v => (v.r - v.i) / (1 + v.i), tex: v => v('rr')+eq+fr(v('r')+mi+v('i'), one+pl+v('i')) },
    { id: 'term', name: 'PV with Yield Curve', hint: 'Своя ставка для каждого года', kw: 'term structure кривая доходности',
      vars: [['PV','PV','Приведённая стоимость','$',0]],
      list: { title: 'Платежи и ставки', unit: 'Год', cols: [['CF','CF','$'],['r','r','%']], def: [[1000, 2],[1000, 2.5],[1000, 3]] },
      f: (v, L) => L.reduce((s, c, i) => s + c[0] / pow(c[1], i + 1), 0),
      tex: (v, L) => v('PV')+eq+(L ? terms(L.map((c, i) => fr(v.num(c[0]), pw(g1(v.num(c[1])), n(i + 1))))) : sum('n', 'N', fr(S('C','n'), pw(g1(S('r','n')), '<mi>n</mi>')))) },

    { id: 'cpn', name: 'Coupon Payment', hint: 'Размер одного купона', kw: 'купон облигация cpn',
      vars: [['CPN','CPN','Купон','$',0],['c','c','Купонная ставка','%',5],['F','FV','Номинал','$',1000],M2],
      f: v => v.c * v.F / v.m, tex: v => v('CPN')+eq+fr(v('c')+x+v('F'), v('m')) },
    { id: 'zero', name: 'Zero-Coupon Bond', hint: 'Цена или YTM без купонов', kw: 'бескупонная облигация ytm yield доходность',
      vars: [['P','P','Цена','$',0],['F','FV','Номинал','$',1000],['y','YTM','Доходность к погашению','%',4],['n','n','Лет до погашения','n',5]],
      f: v => v.F / pow(v.y, v.n), tex: v => v('P')+eq+fr(v('F'), pw(g1(v('y')), v('n'))), extra: v => [['Дисконт к номиналу', v.F - v.P, '$']] },
    { id: 'bond', name: 'Coupon Bond', hint: 'Цена или YTM облигации с купонами', kw: 'купонная облигация price ytm yield доходность premium discount par',
      vars: [['P','P','Цена','$',0],['F','FV','Номинал','$',1000],['c','c','Купонная ставка','%',5],['y','YTM','Доходность, APR','%',6],['T','T','Лет до погашения','n',10],M2],
      f: v => bond(v.F, v.c, v.m, v.T, v.y),
      tex: v => v('P')+eq+fr(v('c')+v.dot+v('F'), v('m'))+x+AF('<mi>y</mi>', v('T')+v.dot+v('m'))+pl+fr(v('F'), pw(g1('<mi>y</mi>'), v('T')+v.dot+v('m')))+o(',')+'<mspace width=".6em"/><mi>y</mi>'+eq+fr(v('y'), v('m')),
      extra: v => [['Купон', v.F * v.c / v.m, '$'], ['Эффективная доходность', pow(v.y / v.m, v.m) - 1, '%'], ['Торгуется', Math.abs(v.P - v.F) < 0.005 ? 'по номиналу (par)' : v.P > v.F ? 'с премией (premium)' : 'с дисконтом (discount)', 't']] },
    { id: 'dbond', name: 'Bond Price Change', hint: 'Как цена реагирует на изменение YTM', kw: 'interest rate risk чувствительность sensitivity облигация',
      vars: [['d','ΔP','Изменение цены','%',0],['c','c','Купонная ставка','%',5],['T','T','Лет до погашения','n',10],['y1','YTM_1','YTM до','%',5],['y2','YTM_2','YTM после','%',6],['F','FV','Номинал','$',100],['m','m','Выплат в году','m',1]],
      solve: ['d', 'y2'],
      f: v => bond(v.F, v.c, v.m, v.T, v.y2) / bond(v.F, v.c, v.m, v.T, v.y1) - 1,
      tex: v => v('d')+eq+fr('<mi>P</mi>'+par(v('y2'))+mi+'<mi>P</mi>'+par(v('y1')), '<mi>P</mi>'+par(v('y1'))),
      extra: v => [['Цена до', bond(v.F, v.c, v.m, v.T, v.y1), '$'], ['Цена после', bond(v.F, v.c, v.m, v.T, v.y2), '$']] },
    { id: 'spread', name: 'Credit Spread', hint: 'Цена корпоративной облигации через спред', kw: 'кредитный спред corporate treasury basis points рейтинг',
      vars: [['P','P','Цена','$',0],['t','r_f','Доходность Treasury','%',4],['s','s','Кредитный спред','%',1.5],['c','c','Купонная ставка','%',5],['T','T','Лет до погашения','n',10],['F','FV','Номинал','$',100],M2],
      f: v => bond(v.F, v.c, v.m, v.T, v.t + v.s),
      tex: v => v('P')+eq+fr(v('c')+v.dot+v('F'), v('m'))+x+AF('<mi>y</mi>', v('T')+v.dot+v('m'))+pl+fr(v('F'), pw(g1('<mi>y</mi>'), v('T')+v.dot+v('m')))+o(',')+'<mspace width=".6em"/><mi>y</mi>'+eq+fr(v('t')+pl+v('s'), v('m')),
      extra: v => [['YTM компании', v.t + v.s, '%'], ['Купон', v.F * v.c / v.m, '$']], note: '100 базисных пунктов = 1%.' },
    { id: 'bzero', name: 'Bond from Zero Yields', hint: 'Купонная облигация по кривой zero-coupon', kw: 'law of one price yield curve spot',
      vars: [['P','P','Цена','$',0],['F','FV','Номинал','$',1000],['c','c','Купонная ставка, раз в год','%',6]],
      list: { title: 'YTM бескупонных облигаций', unit: 'Год', cols: [['y','YTM','%']], def: [[3],[3.5],[4]] },
      f: (v, L) => L.reduce((s, c, i) => s + v.F * v.c / pow(c[0], i + 1), 0) + v.F / pow(L[L.length - 1][0], L.length),
      tex: (v, L) => v('P')+eq+(L ? terms(L.map((c, i) => fr(v('c')+v.dot+v('F')+(i === L.length - 1 ? pl+v('F') : ''), pw(g1(v.num(c[0])), n(i + 1))))) : sum('n', 'N', fr('<mi>CPN</mi>', pw(g1(S('YTM','n')), '<mi>n</mi>')))+pl+fr(v('F'), pw(g1(S('YTM','N')), '<mi>N</mi>'))),
      extra: (v, L) => { const r = root.FIN.solveFor(root.FIN.byId.bond, { F: v.F, c: v.c, m: 1, T: L.length, P: v.P }, 'y'); return [['Купон', v.F * v.c, '$'], ['YTM этой облигации', r, '%']]; } },

    { id: 'st1', name: 'Stock Price, One Year', hint: 'Дивиденд и продажа через год', kw: 'акция цена dividend capital gain',
      vars: [['P0','P_0','Цена сегодня','$',0],['D','Div_1','Дивиденд за год','$',2],['P1','P_1','Цена через год','$',55],['r','r_E','Стоимость капитала','%',9]],
      f: v => (v.D + v.P1) / (1 + v.r), tex: v => v('P0')+eq+fr(v('D')+pl+v('P1'), one+pl+v('r')),
      extra: v => [['Dividend yield', v.D / v.P0, '%'], ['Capital gain rate', v.P1 / v.P0 - 1, '%']] },
    { id: 'tr', name: 'Total Return', hint: 'Dividend yield + capital gain', kw: 'доходность акции дивидендная прирост',
      vars: [['r','r_E','Полная доходность','%',0],['D','Div_1','Дивиденд за год','$',2],['P0','P_0','Цена покупки','$',50],['P1','P_1','Цена через год','$',54]],
      f: v => v.P0 > 0 ? (v.D + v.P1) / v.P0 - 1 : NaN, tex: v => v('r')+eq+fr(v('D'), v('P0'))+pl+fr(v('P1')+mi+v('P0'), v('P0')),
      extra: v => [['Dividend yield', v.D / v.P0, '%'], ['Capital gain rate', v.P1 / v.P0 - 1, '%']] },
    { id: 'gordon', name: 'Constant Dividend Growth', hint: 'Дивиденды растут на g всегда', kw: 'gordon growth ddm акция гордон cost of equity',
      vars: [['P0','P_0','Цена акции','$',0],['D','Div_1','Следующий дивиденд','$',2],['r','r_E','Стоимость капитала','%',9],['g','g','Рост дивидендов','%',4]],
      f: v => perp(v.D, v.r, v.g), tex: v => v('P0')+eq+fr(v('D'), v('r')+mi+v('g')), err: 'Стоимость капитала должна быть больше роста g',
      extra: v => [['Dividend yield', v.D / v.P0, '%']] },
    { id: 'ddm', name: 'Dividend-Discount Model', hint: 'Дивиденды по годам и цена продажи', kw: 'ddm multiyear акция',
      vars: [['P0','P_0','Цена сегодня','$',0],['r','r_E','Стоимость капитала','%',9],['PN','P_N','Цена продажи в конце','$',60]],
      list: { title: 'Дивиденды', unit: 'Год', cols: [['D','Div','$']], def: [[2],[2.2],[2.5]] },
      f: (v, L) => L.reduce((s, c, i) => s + c[0] / pow(v.r, i + 1), 0) + v.PN / pow(v.r, L.length),
      tex: (v, L) => v('P0')+eq+(L ? terms(L.map((c, i) => fr(v.num(c[0]), pw(g1(v('r')), n(i + 1))))) : sum('n', 'N', fr(S('Div','n'), pw(g1(v('r')), '<mi>n</mi>'))))+pl+fr(v('PN'), pw(g1(v('r')), L ? n(L.length) : '<mi>N</mi>')) },
    { id: 'ddmg', name: 'DDM + Long-Run Growth', hint: 'Дивиденды по годам, дальше рост g', kw: 'ddm terminal value variable growth акция',
      vars: [['P0','P_0','Цена сегодня','$',0],['r','r_E','Стоимость капитала','%',9],['g','g','Рост после последнего года','%',4]],
      list: { title: 'Дивиденды', unit: 'Год', cols: [['D','Div','$']], def: [[1],[1.5],[2]] },
      f: (v, L) => L.reduce((s, c, i) => s + c[0] / pow(v.r, i + 1), 0) + perp(L[L.length - 1][0] * (1 + v.g), v.r, v.g) / pow(v.r, L.length),
      tex: (v, L) => v('P0')+eq+(L ? terms(L.map((c, i) => fr(v.num(c[0]), pw(g1(v('r')), n(i + 1))))) : sum('n', 'N', fr(S('Div','n'), pw(g1(v('r')), '<mi>n</mi>'))))+pl+fr(one, pw(g1(v('r')), L ? n(L.length) : '<mi>N</mi>'))+x+fr(L ? v.num(L[L.length - 1][0])+x+g1(v('g')) : '<msub><mi>Div</mi><mrow><mi>N</mi><mo>+</mo><mn>1</mn></mrow></msub>', v('r')+mi+v('g')), err: 'Стоимость капитала должна быть больше роста g',
      extra: (v, L) => [['Цена в конце последнего года', perp(L[L.length - 1][0] * (1 + v.g), v.r, v.g), '$']] },
    { id: 'two', name: 'Two Growth Rates', hint: 'Быстрый рост без дивидендов, потом выплаты', kw: 'two stage eps payout акция двухстадийная',
      vars: [['P0','P_0','Цена сегодня','$',0],['E','EPS_0','Прибыль на акцию сейчас','$',3],['g1','g_1','Быстрый рост EPS','%',25],['N','N','Год первого дивиденда','n',4],['p','p','Доля выплат с года N','%',50],['r','r_E','Стоимость капитала','%',9],['g','g','Долгосрочный рост','%',4]],
      solve: ['P0', 'E', 'g1', 'p', 'r'],
      f: v => perp(v.E * pow(v.g1, v.N) * v.p, v.r, v.g) / pow(v.r, v.N - 1),
      tex: v => v('P0')+eq+fr(one, pw(g1(v('r')), v('N')+mi+one))+x+fr(v('E')+v.dot+pw(g1(v('g1')), v('N'))+v.dot+v('p'), v('r')+mi+v('g')), err: 'Стоимость капитала должна быть больше роста g',
      extra: v => [['EPS в год N', v.E * pow(v.g1, v.N), '$'], ['Дивиденд в год N', v.E * pow(v.g1, v.N) * v.p, '$'], ['Цена в год N − 1', perp(v.E * pow(v.g1, v.N) * v.p, v.r, v.g), '$']] },
    { id: 'grow', name: 'Growth Rate g', hint: 'Доля удержания × доходность инвестиций', kw: 'retention rate return on new investment рост',
      vars: [['g','g','Рост','%',0],['b','b','Retention rate','%',40],['R','R','Доходность новых инвестиций','%',12]],
      f: v => v.b * v.R, tex: v => v('g')+eq+v('b')+x+v('R'), extra: v => [['Payout rate', 1 - v.b, '%']] },
    { id: 'cut', name: 'Payout vs. Growth', hint: 'Цена, если часть прибыли реинвестировать', kw: 'cutting dividends eps retention profitable growth',
      vars: [['P0','P_0','Новая цена','$',0],['E','EPS_1','Прибыль на акцию','$',5],['p','p','Payout rate','%',60],['R','R','Доходность инвестиций','%',14],['r','r_E','Стоимость капитала','%',10]],
      f: v => perp(v.E * v.p, v.r, (1 - v.p) * v.R), tex: v => v('P0')+eq+fr(v('E')+x+v('p'), v('r')+mi+par(one+mi+v('p'))+x+v('R')), err: 'Стоимость капитала должна быть больше роста g',
      extra: v => [['Дивиденд Div₁', v.E * v.p, '$'], ['Рост g', (1 - v.p) * v.R, '%'], ['Цена, если выплачивать всё', perp(v.E, v.r, 0), '$']] },
    { id: 'payout', name: 'Total Payout Model', hint: 'Дивиденды и выкуп акций', kw: 'share repurchases buyback капитализация акция',
      vars: [['P0','P_0','Цена акции','$',0],['E','E','Прибыль компании, млн','$',500],['p','p','Доля выплат с выкупом','%',50],['r','r_E','Стоимость капитала','%',10],['g','g','Рост прибыли','%',5],['N','N','Акций, млн','n',200]],
      f: v => perp(v.E * v.p, v.r, v.g) / v.N, tex: v => v('P0')+eq+fr(v('E')+x+v('p'), v('r')+mi+v('g'))+o('÷')+v('N'), err: 'Стоимость капитала должна быть больше роста g',
      extra: v => [['Выплаты за год, млн', v.E * v.p, '$'], ['Капитализация, млн', v.P0 * v.N, '$']] }
  ];
  // Разделы и порядок кнопок: 1–5 как в Chapter 5 Formula Sheet, следом близкие формулы
  const ORDER = {
    1: ['per', 'ear', 'eqr', 'apr'],
    2: ['pv', 'lump', 'apv', 'afv', 'perp', 'gperp', 'adue', 'gann', 'save', 'goal', 'tvm'],
    3: ['pmt', 'ipay', 'ppay', 'rbal', 'ptot', 'itot', 'loan', 'bal'],
    4: ['real', 'nomi', 'infl'],
    5: ['term', 'npv', 'ror', 'stream'],
    6: ['cpn', 'zero', 'bond', 'dbond', 'spread', 'bzero'],
    7: ['st1', 'tr', 'gordon', 'ddm', 'ddmg', 'two', 'grow', 'cut', 'payout']
  };
  const rank = Object.values(ORDER).flat();
  F.sort((a, b) => rank.indexOf(a.id) - rank.indexOf(b.id));
  F.forEach(f => {
    f.ch = +Object.keys(ORDER).find(c => ORDER[c].includes(f.id));
    f.vars = f.vars.map(([k, sym, label, unit, def]) => ({ k, sym, label, unit, def: String(def) }));
    f.out = f.vars[0].k;
    f.solve = f.solve || f.vars.filter(v => v.unit !== 'm').map(v => v.k);
  });

  // ── Решатель: ищет любую переменную, если известны остальные
  const geo = (a, b, c) => Array.from({ length: c }, (_, i) => a * Math.pow(b / a, i / (c - 1)));
  const GRID = {
    '%': [[0, ...geo(1e-6, 100, 160)], [0, ...geo(1e-6, 0.9999, 120).map(v => -v)]],
    n: [[0, ...geo(1e-3, 1e5, 260)]],
    $: [[0, ...geo(1e-4, 1e15, 240)], [0, ...geo(1e-4, 1e15, 240).map(v => -v)]]
  };
  function solveFor(f, vals, k, L) {
    if (k === f.out) return f.f(vals, L);
    const T = vals[f.out], unit = f.vars.find(v => v.k === k).unit;
    const g = z => f.f(Object.assign({}, vals, { [k]: z }), L) - T;
    if (unit === '$') {
      const a = g(0), b = g(1000), c = g(2000);
      if (isFinite(a + b + c) && Math.abs(c - 2 * b + a) <= 1e-9 * (Math.abs(b - a) + 1e-12)) return b === a ? NaN : -a * 1000 / (b - a);
    }
    const ok = v => !Number.isNaN(v);
    for (const pts of GRID[unit]) {
      let a = pts[0], ga = g(a);
      for (let i = 0; i < pts.length; i++) {
        let b = pts[i], gb = g(b), lo = a, hi = b, gl = ga, gh = gb;
        a = b; ga = gb;
        if (gb === 0) return b;
        if (ok(gl) !== ok(gh)) { // граница области определения
          let good = ok(gl) ? lo : hi, bad = ok(gl) ? hi : lo;
          for (let j = 0; j < 200; j++) { const m = (good + bad) / 2; if (m === good || m === bad) break; if (ok(g(m))) good = m; else bad = m; }
          if (ok(gl)) { hi = good; gh = g(hi); } else { lo = good; gl = g(lo); }
        }
        if (!ok(gl) || !ok(gh) || gl * gh > 0) continue;
        for (let j = 0; j < 200; j++) { const m = (lo + hi) / 2; if (m === lo || m === hi) break; const gm = g(m); if (gm === 0) { lo = hi = m; break; } if (gm * gl > 0) { lo = m; gl = gm; } else hi = m; }
        const z = (lo + hi) / 2;
        if (Math.abs(g(z)) <= 1e-6 * (1 + Math.abs(T))) return z;
      }
    }
    return NaN;
  }

  // ── Разбор выражений: 1/12, 10*12, 1000*(1+0.05)^3
  // 1,000,000 — разделители тысяч; 0,08 — десятичная запятая
  const norm = s => String(s).replace(/(^|[^\d.,])([1-9]\d{0,2}(?:,\d{3})+)(?![\d,])/g, (_, a, b) => a + b.replace(/,/g, '')).replace(/,/g, '.');
  function parse(src) {
    let s = norm(src).replace(/[\s$_]/g, '').replace(/[×·]/g, '*').replace(/÷/g, '/').replace(/[−–]/g, '-'), i = 0;
    if (!s) return NaN;
    const bad = () => { throw 0; };
    const add = () => { let a = mul(); while (s[i] === '+' || s[i] === '-') { const op = s[i++], b = mul(); a = op === '+' ? a + b : a - b; } return a; };
    const mul = () => { let a = un(); for (;;) { if (s[i] === '*') { i++; a *= un(); } else if (s[i] === '/') { i++; a /= un(); } else if (i < s.length && /[(a-z]/i.test(s[i])) a *= un(); else return a; } };
    const un = () => { if (s[i] === '-') { i++; return -un(); } if (s[i] === '+') { i++; return un(); } return pwr(); };
    const pwr = () => { let a = atom(); while (s[i] === '%') { i++; a /= 100; } if (s[i] === '^') { i++; a = Math.pow(a, un()); } return a; };
    const atom = () => {
      if (s[i] === '(') { i++; const a = add(); if (s[i] === ')') i++; else if (i < s.length) bad(); return a; }
      const fn = /^(ln|log|sqrt|exp)(?=\()/i.exec(s.slice(i));
      if (fn) { i += fn[0].length; const a = atom(); return { ln: Math.log, log: Math.log10, sqrt: Math.sqrt, exp: Math.exp }[fn[0].toLowerCase()](a); }
      const m = /^(\d+\.?\d*|\.\d+)(e[+-]?\d+)?/i.exec(s.slice(i)); if (!m) bad(); i += m[0].length; return parseFloat(m[0]);
    };
    try { const r = add(); return i === s.length ? r : NaN; } catch (e) { return NaN; }
  }

  root.FIN = { list: F, byId: Object.fromEntries(F.map(f => [f.id, f])), solveFor, parse, norm };
})(typeof window === 'undefined' ? globalThis : window);
