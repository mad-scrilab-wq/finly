/* Contas do app: só funções puras, sem tela e sem rede.
   Valores sempre em centavos. Datas "AAAA-MM-DD", meses "AAAA-MM".
   nucleo/calculos.php faz as mesmas contas para o Muse: mudou aqui, mude lá. */
const Calc = (() => {
  const p2 = n => String(n).padStart(2, '0');
  const hoje = () => { const t = new Date(); return `${t.getFullYear()}-${p2(t.getMonth() + 1)}-${p2(t.getDate())}`; };
  const mesDe = d => d.slice(0, 7);
  const somaMes = (m, n) => { const [a, b] = m.split('-').map(Number), t = a * 12 + b - 1 + n; return `${Math.floor(t / 12)}-${p2(t % 12 + 1)}`; };
  const diasNoMes = m => { const [a, b] = m.split('-').map(Number); return new Date(a, b, 0).getDate(); };
  const diaDe = (m, d) => `${m}-${p2(Math.min(d, diasNoMes(m)))}`;
  const somaDia = (d, n) => { const [a, b, c] = d.split('-').map(Number), t = new Date(a, b - 1, c + n); return `${t.getFullYear()}-${p2(t.getMonth() + 1)}-${p2(t.getDate())}`; };
  const fimMes = m => diaDe(m, 31);

  // Dias em que os bancos não abrem: feriados nacionais, Carnaval, Sexta-feira Santa e Corpus Christi
  function pascoa(a) { const b = a % 19, c = Math.floor(a / 100), d = a % 100, e = (19 * b + c - Math.floor(c / 4) - Math.floor((c - Math.floor((c + 8) / 25) + 1) / 3) + 15) % 30, f = (32 + 2 * (c % 4) + 2 * Math.floor(d / 4) - e - d % 4) % 7, g = Math.floor((b + 11 * e + 22 * f) / 451), n = e + f - 7 * g + 114; return `${a}-${p2(Math.floor(n / 31))}-${p2(n % 31 + 1)}`; }
  function util(d) {
    const [a, b, c] = d.split('-').map(Number), s = new Date(a, b - 1, c).getDay();
    if (s === 0 || s === 6 || ['01-01', '04-21', '05-01', '09-07', '10-12', '11-02', '11-15', '11-20', '12-25'].includes(d.slice(5))) return false;
    const p = pascoa(a); return ![-48, -47, -2, 60].some(n => somaDia(p, n) === d);
  }
  // Quinto dia útil do mês, de segunda a sexta
  function quintoUtil(m) { let d = m + '-01', n = util(d) ? 1 : 0; while (n < 5) { d = somaDia(d, 1); if (util(d)) n++; } return d; }

  // Data da i-ésima repetição. k: p (parcela) e m (mês), u (5º dia útil), s (semana), a (ano)
  const dataRep = (d, k, i) => k === 'u' ? quintoUtil(somaMes(mesDe(d), i)) : k === 's' ? somaDia(d, 7 * i) : diaDe(somaMes(mesDe(d), (k === 'a' ? 12 : 1) * i), +d.slice(8));

  // Fatura (mês do vencimento) em que uma compra cai. No dia do fechamento já vai para a próxima.
  const faturaDe = (c, d) => {
    let m = mesDe(d);
    if (+d.slice(8) >= Math.min(c.fecha, diasNoMes(m))) m = somaMes(m, 1);
    return c.vence <= c.fecha ? somaMes(m, 1) : m;
  };
  const fechaEm = (c, inv) => diaDe(c.vence <= c.fecha ? somaMes(inv, -1) : inv, c.fecha);

  // Transforma cada lançamento guardado nas suas ocorrências até o mês pedido.
  // auto: a série conta como paga sozinha quando o dia chega.
  function abrir(D, ate, h = hoje()) {
    const out = [];
    for (const id in D.lanc) {
      const b = D.lanc[id];
      if (!b.rep) { out.push({ ...b, id, i: 0, chave: id + ':0' }); continue; }
      const r = b.rep, n = r.n == null ? 3000 : r.n;
      for (let i = 0; i < n; i++) {
        const d0 = dataRep(b.d, r.u ? 'u' : r.k, i); // u: a parcela também cai no 5º dia útil
        if (r.n == null && mesDe(d0) > ate) break;
        const e = b.ex && b.ex[i];
        if (e && e.del) continue;
        const c = b.card && D.cartao[b.card];
        out.push({
          ...b, v: b.v + (i === 0 ? b.x0 || 0 : 0), d: d0, pago: (i === 0 && !!b.pago) || (!!b.auto && d0 <= h),
          inv: b.card ? (r.k === 'p' || r.k === 'm' ? somaMes(b.inv, i) : c ? faturaDe(c, d0) : mesDe(d0)) : null,
          ...e, id, i, chave: id + ':' + i,
        });
      }
    }
    return abater(D, out, h).sort((a, b) => a.d < b.d ? 1 : a.d > b.d ? -1 : (b.em || 0) - (a.em || 0) || (a.chave < b.chave ? 1 : -1));
  }
  // Voucher: o gasto lançado na hora desconta do que estava previsto para aquele mês, sem contar duas vezes.
  // O previsto que sobrou de um mês que já acabou deixa de contar. v0 guarda o valor combinado.
  function abater(D, occ, h) {
    const vale = o => o.t === 'out' && !o.card && D.conta[o.acc]?.tipo === 'vale', gasto = {}, m0 = mesDe(h);
    for (const o of occ) if (vale(o) && !o.rep && o.pago) gasto[o.acc + mesDe(o.d)] = (gasto[o.acc + mesDe(o.d)] || 0) + o.v;
    const prev = occ.filter(o => vale(o) && o.rep && !o.pago && (mesDe(o.d) < m0 || gasto[o.acc + mesDe(o.d)])).sort((a, b) => a.d < b.d ? -1 : a.d > b.d ? 1 : a.chave < b.chave ? -1 : 1), some = new Set();
    for (const o of prev) { const k = o.acc + mesDe(o.d), x = mesDe(o.d) < m0 ? o.v : Math.min(o.v, gasto[k]); if (x === o.v) some.add(o); else { o.v0 = o.v; o.v -= x; } if (mesDe(o.d) >= m0) gasto[k] -= x; }
    return some.size ? occ.filter(o => !some.has(o)) : occ;
  }

  // Quanto das contas do mês já foi pago. Conta é o que é fixo, parcelado, marcado para depois ou fatura;
  // gasto do dia a dia, gasto semanal e voucher ficam de fora.
  function andamento(D, occ, m) {
    const r = { n: 0, pagas: 0, total: 0, pago: 0 }, soma = (v, ok) => { r.n++; r.total += v; if (ok) { r.pagas++; r.pago += v; } };
    for (const o of occ) {
      if (o.t !== 'out' || o.card || mesDe(o.d) !== m || D.conta[o.acc]?.tipo === 'vale') continue;
      if (o.rep ? o.rep.k === 's' : o.pago && o.em > 1e12 && o.d <= dataDe(o.em)) continue;
      soma(o.v, o.pago);
    }
    const F = faturas(D, occ);
    for (const c in F) { const x = F[c][m]; if (x && x.total > 0) soma(x.total, x.pago >= x.total); }
    r.pct = r.n ? Math.floor(r.pagas / r.n * 100) : 0; return r;
  }
  const dataDe = ms => { const t = new Date(ms); return `${t.getFullYear()}-${p2(t.getMonth() + 1)}-${p2(t.getDate())}`; };

  // Quanto cada lançamento mexe em cada conta
  function efeito(o) {
    switch (o.t) {
      case 'in': return [[o.acc, o.v]];
      case 'out': return o.card ? [] : [[o.acc, -o.v]];
      case 'pag': return [[o.acc, -o.v]];
      case 'tr': return [[o.acc, -o.v], [o.to, o.v]];
      case 'aj': return [[o.acc, o.v]];
    }
    return [];
  }
  const feito = o => o.t === 'pag' || o.t === 'aj' ? true : !!o.pago;

  // Saldo de cada conta. ate=null: tudo que já foi pago. previsto: soma também o que está pendente até a data.
  function saldos(D, occ, ate, previsto) {
    const s = {};
    for (const id in D.conta) s[id] = D.conta[id].ini || 0;
    for (const o of occ) {
      const f = feito(o);
      if (f ? (ate && !previsto && o.d > ate) : !(previsto && o.d <= ate)) continue;
      for (const [c, v] of efeito(o)) if (c in s) s[c] += v;
    }
    return s;
  }
  const total = (D, s) => Object.keys(s).reduce((t, id) => t + (D.conta[id].fora ? 0 : s[id]), 0);

  function faturas(D, occ) {
    const f = {};
    for (const id in D.cartao) f[id] = {};
    for (const o of occ) if (o.card && f[o.card] && (o.t === 'out' || o.t === 'pag')) {
      const x = f[o.card][o.inv] ||= { total: 0, pago: 0 };
      if (o.t === 'out') x.total += o.v; else x.pago += o.v;
    }
    return f;
  }
  function fatura(D, F, card, inv, h) {
    const c = D.cartao[card], x = (F[card] || {})[inv] || { total: 0, pago: 0 };
    const vence = diaDe(inv, c.vence), fecha = fechaEm(c, inv), falta = x.total - x.pago;
    const situacao = falta <= 0 && x.total > 0 ? 'paga' : vence < h && falta > 0 ? 'atrasada' : h >= fecha ? 'fechada' : 'aberta';
    return { ...x, falta, vence, fecha, situacao, inv, card };
  }
  const abertaDe = (D, card, h) => faturaDe(D.cartao[card], h);

  // Limite usado: compras até a fatura aberta + todas as parcelas futuras, menos o que já foi pago
  function limiteUsado(D, occ, card, h) {
    const ab = abertaDe(D, card, h);
    let u = 0;
    for (const o of occ) if (o.card === card) {
      if (o.t === 'pag') u -= o.v;
      else if (o.t === 'out' && (o.inv <= ab || (o.rep ? o.rep.k === 'p' : true))) u += o.v;
    }
    return Math.max(0, u);
  }

  // Faturas ainda não pagas com vencimento até a data
  function faturasDevidas(D, F, ate, h) {
    const r = [];
    for (const c in F) for (const inv in F[c]) {
      const x = fatura(D, F, c, inv, h);
      if (x.falta > 0 && x.vence <= ate) r.push(x);
    }
    return r.sort((a, b) => a.vence < b.vence ? -1 : 1);
  }

  // "Deve sobrar" no fim do mês, com a explicação de cada parte
  function previsao(D, occ, m, h) {
    const fim = fimMes(m), dentro = id => D.conta[id] && !D.conta[id].fora;
    const r = { hoje: total(D, saldos(D, occ, null, false)), receber: 0, pagar: 0, transf: 0, faturas: 0 };
    for (const o of occ) if (!feito(o) && o.d <= fim) for (const [c, v] of efeito(o)) if (dentro(c)) {
      if (o.t === 'in') r.receber += v; else if (o.t === 'out') r.pagar -= v; else r.transf += v;
    }
    r.faturas = faturasDevidas(D, faturas(D, occ), fim, h).reduce((t, x) => t + x.falta, 0);
    r.sobra = r.hoje + r.receber - r.pagar + r.transf - r.faturas;
    return r;
  }

  // Vencimento do boleto: o dia "venc" mais perto da data em que a conta é paga
  const dias = (a, b) => Math.round((new Date(b + 'T12:00') - new Date(a + 'T12:00')) / 864e5);
  const vencimento = o => !o.venc ? o.d : [-1, 0, 1].map(n => diaDe(somaMes(mesDe(o.d), n), o.venc)).sort((a, b) => Math.abs(dias(o.d, a)) - Math.abs(dias(o.d, b)))[0];

  // Dias de pagar: "u" é o 5º dia útil; número é o dia do mês. Ex.: ['u', '20']
  const diaPagar = (x, m) => x === 'u' ? quintoUtil(m) : diaDe(m, +x);
  const proxPagar = (x, h) => { const d = diaPagar(x, mesDe(h)); return d >= h ? d : diaPagar(x, somaMes(mesDe(h), 1)); };
  // Um período vai de um dia de pagar até a véspera do próximo. "menor" é o menor saldo dentro dele:
  // negativo quer dizer que o dinheiro acaba antes de vocês receberem de novo.
  function periodos(D, occ, h, dias, quantos) {
    const m0 = mesDe(h), pag = [...new Set(Array.from({ length: Math.ceil(quantos / dias.length) + 2 }, (_, i) => dias.map(x => diaPagar(x, somaMes(m0, i)))).flat())].filter(d => d > h).sort();
    const dentro = id => D.conta[id] && !D.conta[id].fora, fim = pag[quantos - 1], mov = [];
    for (const o of occ) if (!feito(o) && o.d < fim) { let v = 0; for (const [c, x] of efeito(o)) if (dentro(c)) v += x; if (v) mov.push({ d: o.d < h ? h : o.d, v, o }); }
    for (const x of faturasDevidas(D, faturas(D, occ), somaDia(fim, -1), h)) mov.push({ d: x.vence < h ? h : x.vence, v: -x.falta, fatura: x });
    mov.sort((a, b) => a.d < b.d ? -1 : a.d > b.d ? 1 : b.v - a.v);
    let s = total(D, saldos(D, occ, null, false));
    return Array.from({ length: quantos }, (_, i) => {
      const p = { de: i ? pag[i - 1] : h, ate: somaDia(pag[i], -1), prox: pag[i], recebe: i > 0 || dias.some(x => diaPagar(x, m0) === h), antes: s, entra: 0, sai: 0, menor: s, itens: [] };
      for (const x of mov) if (x.d >= p.de && x.d < pag[i]) { s += x.v; if (x.v > 0) p.entra += x.v; else p.sai -= x.v; if (s < p.menor) p.menor = s; p.itens.push(x); }
      // no dia de receber, o saldo que valia antes não conta como aperto
      if (p.itens[0]?.d === p.de && p.itens[0].v > 0) { let q = p.antes, mn = Infinity, dia = p.itens.filter(x => x.d === p.de).length; p.itens.forEach((x, k) => { q += x.v; if (k >= dia - 1 && q < mn) mn = q; }); p.menor = mn; }
      p.sobra = s; return p;
    });
  }

  // Próximos meses: quanto entra, quanto sai e quanto deve ter no fim de cada um.
  // Só conhece o que está cadastrado: fixos, parcelas, faturas e o que foi marcado para depois.
  function proximos(D, occ, h, quantos) {
    const a = mesDe(h), r = []; let antes = previsao(D, occ, a, h);
    for (let i = 1; i <= quantos; i++) {
      const m = somaMes(a, i), p = previsao(D, occ, m, h);
      r.push({ m, entra: p.receber - antes.receber, sai: p.pagar + p.faturas - antes.pagar - antes.faturas - (p.transf - antes.transf), ter: p.sobra, dif: p.sobra - antes.sobra });
      antes = p;
    }
    return r;
  }

  // Divide v entre as pessoas de acordo com o peso de cada uma; a última fica com os centavos que sobram
  function partes(v, div) {
    const tot = div.reduce((t, x) => t + (x.w || 1), 0);
    let resta = v;
    return div.map((x, k) => { const q = k === div.length - 1 ? resta : Math.round(v * (x.w || 1) / tot); resta -= q; return { p: x.p, v: q }; });
  }
  const dividido = o => o.div && o.div.length > 1;

  // Resumo de um mês: entradas, saídas, por categoria, por pessoa.
  // Sem "quem" o gasto é da casa, ou seja, de todos.
  function mes(D, occ, m) {
    const r = { entrou: 0, saiu: 0, valeIn: 0, valeOut: 0, cat: {}, catDin: {}, catIn: {}, pessoa: {}, mesada: {}, n: 0 };
    for (const o of occ) {
      if (mesDe(o.d) !== m) continue;
      const vale = !o.card && D.conta[o.acc]?.tipo === 'vale'; // voucher: à parte do dinheiro da conta
      if (vale && o.t === 'in') r.valeIn += o.v; if (vale && o.t === 'out') r.valeOut += o.v;
      if (o.t === 'in') { r.entrou += o.v; r.catIn[o.cat] = (r.catIn[o.cat] || 0) + o.v; }
      if (o.t !== 'out') continue;
      r.saiu += o.v; r.n++;
      r.cat[o.cat] = (r.cat[o.cat] || 0) + o.v;
      if (o.card || (D.conta[o.acc] && !D.conta[o.acc].fora)) r.catDin[o.cat] = (r.catDin[o.cat] || 0) + o.v;
      for (const x of dividido(o) ? partes(o.v, o.div) : [{ p: o.quem || 'casa', v: o.v }]) {
        const q = r.pessoa[x.p] ||= { total: 0, cat: {} };
        q.total += x.v; q.cat[o.cat] = (q.cat[o.cat] || 0) + x.v;
      }
      if (o.mes && o.quem) r.mesada[o.quem] = (r.mesada[o.quem] || 0) + o.v;
    }
    return r;
  }

  // Quem deve para quem, no menor número de acertos
  function acertos(D, occ, h) {
    const s = {};
    const soma = (p, v) => { s[p] = (s[p] || 0) + v; };
    for (const o of occ) {
      if (o.t === 'ac') { soma(o.de, o.v); soma(o.para, -o.v); }
      else if (o.t === 'out' && dividido(o) && o.quem && (o.card ? o.d <= h : o.pago)) {
        soma(o.quem, o.v);
        for (const x of partes(o.v, o.div)) soma(x.p, -x.v);
      }
    }
    const dev = [], rec = [], r = [];
    for (const p in s) if (s[p] < 0) dev.push([p, -s[p]]); else if (s[p] > 0) rec.push([p, s[p]]);
    const ord = (a, b) => b[1] - a[1]; dev.sort(ord); rec.sort(ord);
    let i = 0, j = 0;
    while (i < dev.length && j < rec.length) {
      const v = Math.min(dev[i][1], rec[j][1]);
      r.push({ de: dev[i][0], para: rec[j][0], v });
      if (!(dev[i][1] -= v)) i++;
      if (!(rec[j][1] -= v)) j++;
    }
    return r;
  }

  function dividaFalta(D, occ, id, ate) {
    let f = D.divida[id].total;
    for (const o of occ) if (o.divida === id && (!ate || o.d <= ate) && (o.card ? true : o.pago)) f -= o.v;
    return Math.max(0, f);
  }

  // Patrimônio no fim de um mês: contas e investimentos, menos cartão e dívidas
  function patrimonio(D, occ, m, h) {
    const ate = fimMes(m) > h ? h : fimMes(m), s = saldos(D, occ, m === mesDe(h) ? null : ate, false);
    const r = { contas: 0, invest: 0, cartoes: 0, devo: 0, receber: 0 };
    for (const id in s) r[D.conta[id].tipo === 'invest' ? 'invest' : 'contas'] += s[id];
    for (const o of occ) if (o.card && o.d <= ate) r.cartoes += o.t === 'out' ? o.v : o.t === 'pag' ? -o.v : 0;
    for (const id in D.divida) if (D.divida[id].d <= ate) r[D.divida[id].dir] += dividaFalta(D, occ, id, ate);
    r.total = r.contas + r.invest + r.receber - r.cartoes - r.devo;
    return r;
  }

  return { hoje, mesDe, somaMes, diasNoMes, diaDe, somaDia, fimMes, quintoUtil, pascoa, dataRep, faturaDe, fechaEm, abrir, andamento, efeito, feito, saldos, total, faturas, fatura, abertaDe, limiteUsado, faturasDevidas, previsao, dias, vencimento, proxPagar, periodos, proximos, partes, dividido, mes, acertos, dividaFalta, patrimonio };
})();
if (typeof module !== 'undefined') module.exports = Calc;
