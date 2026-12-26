// @ts-nocheck
// Gerado por montar-finly.sh. No Supabase: Edge Functions > Deploy a new function > nome "muse" > cole tudo > desligue "Verify JWT".
const CHAVE_PUBLICA = 'sb_publishable_FItAEwAGm9zceCK7u4aD9w_Tb2D5PJY'; // a mesma sb_publishable_ do config.js
const module = undefined;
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

// Categorias que já vêm prontas. O servidor (nucleo/muse_acoes.php) lê este mesmo arquivo:
// mantenha o conteúdo entre as marcas como JSON válido.
const CATEGORIAS = /*json*/[
  {"id":"mercado","nome":"Mercado","tipo":"out","icone":"mercado","pistas":"mercado,supermercado,feira,hortifruti,açougue,padaria,atacadão,assaí,carrefour,sacolão,compras"},
  {"id":"comida","nome":"Comer fora","tipo":"out","icone":"comida","pistas":"restaurante,almoço,jantar,lanche,pizza,ifood,hambúrguer,bar,café,delivery,sorvete,rappi"},
  {"id":"moradia","nome":"Casa","tipo":"out","icone":"casa","pistas":"aluguel,condomínio,iptu,financiamento da casa,reforma,móveis,diarista,faxina"},
  {"id":"contas","nome":"Contas da casa","tipo":"out","icone":"luz","pistas":"luz,energia,água,gás,internet,telefone,celular,enel,sabesp,vivo,claro,tim"},
  {"id":"transporte","nome":"Transporte","tipo":"out","icone":"carro","pistas":"uber,99,gasolina,combustível,posto,ônibus,metrô,estacionamento,pedágio,ipva,táxi"},
  {"id":"saude","nome":"Saúde","tipo":"out","icone":"saude","pistas":"farmácia,remédio,médico,dentista,plano de saúde,exame,consulta,drogaria,drogasil,academia"},
  {"id":"educacao","nome":"Educação","tipo":"out","icone":"escola","pistas":"escola,faculdade,curso,livro,material escolar,mensalidade"},
  {"id":"lazer","nome":"Lazer","tipo":"out","icone":"lazer","pistas":"cinema,netflix,spotify,show,jogo,streaming,passeio,festa,ingresso,disney"},
  {"id":"roupa","nome":"Roupas e beleza","tipo":"out","icone":"roupa","pistas":"roupa,sapato,tênis,camisa,salão,cabelo,barbeiro,renner,cosmético,perfume"},
  {"id":"filhos","nome":"Filhos","tipo":"out","icone":"bebe","pistas":"fralda,brinquedo,creche,babá,mesada"},
  {"id":"pets","nome":"Pets","tipo":"out","icone":"pet","pistas":"ração,veterinário,pet,petshop,banho e tosa"},
  {"id":"presentes","nome":"Presentes e doações","tipo":"out","icone":"presente","pistas":"presente,doação,dízimo,oferta,aniversário"},
  {"id":"viagem","nome":"Viagem","tipo":"out","icone":"viagem","pistas":"hotel,passagem,viagem,airbnb,hospedagem"},
  {"id":"manutencao","nome":"Manutenção","tipo":"out","icone":"ferramenta","pistas":"manutenção,conserto,reparo,imprevisto,encanador,eletricista,pedreiro,chaveiro,oficina,mecânico,pneu,borracheiro,revisão do carro,assistência técnica,serviço"},
  {"id":"dividas","nome":"Dívidas e taxas","tipo":"out","icone":"divida","pistas":"empréstimo,juros,tarifa,taxa,imposto,multa,anuidade"},
  {"id":"outros","nome":"Outros","tipo":"out","icone":"outros","pistas":""},
  {"id":"salario","nome":"Salário","tipo":"in","icone":"trabalho","pistas":"salário,pagamento,adiantamento,décimo terceiro,férias,pró-labore"},
  {"id":"extra","nome":"Renda extra","tipo":"in","icone":"bico","pistas":"freela,bico,venda,vendi,comissão,extra"},
  {"id":"vale","nome":"Voucher e vales","tipo":"in","icone":"comida","pistas":"voucher,vale refeição,vale alimentação,vr,va"},
  {"id":"rendimento","nome":"Rendimentos","tipo":"in","icone":"rende","pistas":"rendimento,juros,dividendo,aluguel recebido"},
  {"id":"ganhei","nome":"Presentes e reembolsos","tipo":"in","icone":"presente","pistas":"reembolso,ganhei,devolução,estorno,presente"},
  {"id":"outrosin","nome":"Outros recebimentos","tipo":"in","icone":"outros","pistas":""}
]/*fim*/;

/* Evolução, conquistas e desafios. Só contas, sem tela: tudo sai do que já está lançado, nada é guardado à parte.
   Voucher não entra: economia é o dinheiro que entrou menos o que saiu das contas. */
const Jogo = (() => {
  const C = typeof module !== 'undefined' && module ? require('./calculos.js') : Calc;
  const vale = (D, o) => !o.card && D.conta[o.acc]?.tipo === 'vale', valeu = (o, h) => o.card ? o.d <= h : !!o.pago;

  // guardou: só o que já aconteceu. prev: contando também o que está marcado para o mês.
  function economia(D, occ, m, h) {
    const r = { m, entrou: 0, saiu: 0, guardou: 0, prevIn: 0, prevOut: 0, prev: 0, cat: {} };
    for (const o of occ) if (C.mesDe(o.d) === m && !vale(D, o)) {
      if (o.t === 'in') { r.prevIn += o.v; if (o.pago) r.entrou += o.v; }
      if (o.t === 'out') { r.prevOut += o.v; if (valeu(o, h)) { r.saiu += o.v; r.cat[o.cat] = (r.cat[o.cat] || 0) + o.v; } }
    }
    r.guardou = r.entrou - r.saiu; r.prev = r.prevIn - r.prevOut; return r;
  }
  // Meses que já terminaram e tiveram dinheiro entrando
  function fechados(D, occ, h) {
    const ms = [...new Set(occ.map(o => C.mesDe(o.d)))].filter(m => m < C.mesDe(h)).sort();
    return ms.map(m => economia(D, occ, m, h)).filter(x => x.entrou > 0);
  }
  // Dinheiro separado em uma meta: o que anotaram à mão mais as contas fixas ligadas a ela
  const naMeta = (D, occ, id) => (D.meta[id]?.dep || []).reduce((t, x) => t + x.v, 0) + occ.reduce((t, o) => t + (o.meta === id && o.t === 'out' && o.pago ? o.v : 0), 0);
  function guardadoTotal(D, occ) {
    const s = C.saldos(D, occ, null, false); let t = 0;
    for (const id in D.conta) if (['invest', 'poupanca'].includes(D.conta[id].tipo)) t += Math.max(0, s[id]);
    for (const id in D.meta) if (!D.meta[id].feito) t += naMeta(D, occ, id); return t;
  }

  // Desafio: um limite por mês em uma categoria, da casa ou de uma pessoa. Passou, tem castigo.
  const desafios = D => D.config.jogo?.des || {};
  const gastoDe = (D, occ, x, m, ate) => occ.reduce((t, o) => t + (o.t === 'out' && o.cat === x.cat && C.mesDe(o.d) === m && valeu(o, ate) && o.d <= ate && (!x.quem || o.quem === x.quem) ? o.v : 0), 0);
  function desafio(D, occ, id, m, h) {
    const x = desafios(D)[id], g = gastoDe(D, occ, x, m, C.fimMes(m) < h ? C.fimMes(m) : h);
    return { id, ...x, m, g, passou: g > x.v, fechou: m < C.mesDe(h), quitado: !!D.config.jogo?.pg?.[id + ':' + m] };
  }
  // Mês atual e, se ainda faltar o castigo, os que já passaram
  function desafiosDe(D, occ, h) {
    const m0 = C.mesDe(h), r = [];
    for (const id in desafios(D)) for (let m = desafios(D)[id].desde || m0; m <= m0; m = C.somaMes(m, 1)) r.push(desafio(D, occ, id, m, h));
    return r;
  }

  const NIVEIS = [[0, 'Começando'], [100, 'Organizados'], [250, 'Poupadores'], [500, 'Investidores'], [1000, 'Mestres do dinheiro']];
  function placar(D, occ, h) {
    const F = fechados(D, occ, h), m0 = C.mesDe(h), ds = desafiosDe(D, occ, h), tot = guardadoTotal(D, occ), pontos = [], soma = (m, t, p) => pontos.push({ m, t, p });
    const quando = {}; let seguidos = 0, ant = null;
    const ganhou = (id, m) => { quando[id] ??= m; };
    for (const x of F) {
      const a = C.andamento(D, occ, x.m);
      if (x.guardou > 0) { soma(x.m, 'Fecharam o mês guardando dinheiro', 50); ganhou('primeiro', x.m); seguidos++; if (seguidos >= 3) ganhou('tres', x.m); if (seguidos >= 6) ganhou('seis', x.m); } else seguidos = 0;
      if (ant && x.guardou > 0 && x.guardou > ant.guardou) { soma(x.m, 'Guardaram mais que no mês anterior', 30); ganhou('mais', x.m); }
      if (a.n && a.pagas === a.n) { soma(x.m, 'Pagaram todas as contas', 30); ganhou('emdia', x.m); }
      ant = x;
    }
    const at = C.andamento(D, occ, m0); if (at.n && at.pagas === at.n) { soma(m0, 'Pagaram todas as contas', 30); ganhou('emdia', m0); }
    for (const d of ds) if (d.passou) soma(d.m, 'Passaram do limite de um desafio', -20); else if (d.fechou) { soma(d.m, 'Cumpriram um desafio', 20); ganhou('desafio', d.m); }
    if (tot > 0) { soma(m0, 'Dinheiro guardado', Math.min(500, Math.floor(tot / 1000))); ganhou('poup', m0); }
    for (const [id, v] of [['poup100', 10000], ['poup500', 50000], ['poup1000', 100000]]) if (tot >= v) ganhou(id, m0);
    for (const id in D.meta) { const x = D.meta[id]; if (x.feito) ganhou('meta', C.mesDe(x.feito.d)); else if (x.alvo > 0 && naMeta(D, occ, id) >= x.alvo) ganhou('meta', m0); }
    const dv = Object.keys(D.divida).filter(id => D.divida[id].dir === 'devo'); if (dv.length && dv.every(id => C.dividaFalta(D, occ, id) <= 0)) ganhou('radar', m0);
    const med = F.slice(-3); if (med.length && C.total(D, C.saldos(D, occ, null, false)) >= med.reduce((t, x) => t + x.saiu, 0) / med.length) ganhou('folga', m0);
    for (const id in quando) soma(quando[id], 'Conquista: ' + MEDALHAS.find(x => x.id === id).nome, 20);
    const total = Math.max(0, pontos.reduce((t, x) => t + x.p, 0)); let n = 0; while (NIVEIS[n + 1] && total >= NIVEIS[n + 1][0]) n++;
    return { total, nivel: n + 1, nome: NIVEIS[n][1], de: NIVEIS[n][0], ate: NIVEIS[n + 1]?.[0] ?? null, prox: NIVEIS[n + 1]?.[1] ?? null, pontos, quando, desafios: ds, fechados: F, guardado: tot };
  }
  const MEDALHAS = [
    { id: 'primeiro', nome: 'Primeiro mês economizando', como: 'Fechem um mês com dinheiro sobrando', icone: 'poup' },
    { id: 'emdia', nome: 'Tudo em dia', como: 'Paguem todas as contas de um mês', icone: 'ok' },
    { id: 'mais', nome: 'Economizaram mais', como: 'Guardem mais que no mês anterior', icone: 'rende' },
    { id: 'desafio', nome: 'Desafio cumprido', como: 'Fiquem dentro do limite de um desafio até o mês acabar', icone: 'alvo' },
    { id: 'poup', nome: 'Primeira poupança', como: 'Separem dinheiro para uma meta ou investimento', icone: 'cofre' },
    { id: 'poup100', nome: 'R$ 100 guardados', como: 'Juntem R$ 100 em metas e investimentos', icone: 'dinheiro' },
    { id: 'poup500', nome: 'R$ 500 guardados', como: 'Juntem R$ 500 em metas e investimentos', icone: 'dinheiro' },
    { id: 'poup1000', nome: 'R$ 1.000 guardados', como: 'Juntem R$ 1.000 em metas e investimentos', icone: 'banco' },
    { id: 'tres', nome: '3 meses no azul', como: 'Fechem 3 meses seguidos guardando', icone: 'grafico' },
    { id: 'seis', nome: '6 meses no azul', como: 'Fechem 6 meses seguidos guardando', icone: 'grafico' },
    { id: 'meta', nome: 'Desejo realizado', como: 'Comprem algo da lista ou juntem o valor inteiro', icone: 'presente' },
    { id: 'radar', nome: 'Radar limpo', como: 'Quitem todas as dívidas do radar', icone: 'coracao' },
    { id: 'folga', nome: 'Um mês de folga', como: 'Tenham na conta o que gastam em um mês', icone: 'viagem' },
  ];

  // O recado da evolução. nomeCat e din vêm de quem chama.
  const MES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'], nm = m => MES[m.slice(5) - 1], Mm = m => nm(m)[0].toUpperCase() + nm(m).slice(1);
  function recado(D, occ, h, din, nomeCat) {
    const F = fechados(D, occ, h), u = F[F.length - 1], p = F[F.length - 2];
    if (!u) return null;
    const maior = Object.entries(u.cat).sort((a, b) => b[1] - a[1])[0], sobe = p && Object.entries(u.cat).map(([c, v]) => [c, v - (p.cat[c] || 0)]).sort((a, b) => b[1] - a[1])[0];
    const onde = sobe && sobe[1] > 0 ? `O gasto que mais cresceu foi ${nomeCat(sobe[0])}, ${din(sobe[1])} a mais.` : maior ? `Onde mais saiu dinheiro: ${nomeCat(maior[0])}, ${din(maior[1])}.` : '';
    let t, bom = u.guardou > 0;
    if (!bom) t = u.guardou === 0 ? `${Mm(u.m)} fechou no zero a zero.` : `${Mm(u.m)} fechou com ${din(-u.guardou)} a menos. Este mês dá para virar.`;
    else if (!F.slice(0, -1).some(x => x.guardou > 0)) t = `Parabéns! ${Mm(u.m)} foi o primeiro mês em que vocês conseguiram guardar dinheiro: ${din(u.guardou)}.`;
    else if (u.guardou > p.guardou) t = `Parabéns! Em ${nm(u.m)} vocês guardaram ${din(u.guardou)}, ${din(u.guardou - p.guardou)} a mais que em ${nm(p.m)}.`;
    else t = `Em ${nm(u.m)} vocês guardaram ${din(u.guardou)}, ${din(p.guardou - u.guardou)} a menos que em ${nm(p.m)}.`;
    return { t, onde, bom, m: u.m };
  }
  return { economia, fechados, naMeta, guardadoTotal, desafios, desafio, gastoDe, placar, recado, MEDALHAS, NIVEIS };
})();
if (typeof module !== 'undefined' && module) module.exports = Jogo;

/* Datas especiais: o enfeite e o recado do topo. As datas da família vêm dos dados (config "datas"), nunca daqui. */
const Festas = (() => {
  const C = typeof module !== 'undefined' && module ? require('./calculos.js') : Calc;
  const p2 = n => String(n).padStart(2, '0');
  // n-ésimo domingo do mês
  const domingo = (a, m, n) => { const s = new Date(a, m - 1, 1).getDay(); return `${a}-${p2(m)}-${p2(1 + (7 - s) % 7 + 7 * (n - 1))}`; };
  // [desde, até, id, recado]
  function calendario(a) {
    const pas = C.pascoa(a), dd = (d, n) => C.somaDia(d, n), maes = domingo(a, 5, 2), pais = domingo(a, 8, 2);
    return [
      [`${a}-01-01`, `${a}-01-01`, 'anonovo', `Feliz ${a}!`], [dd(pas, -51), dd(pas, -47), 'carnaval', 'Bom Carnaval!'], [dd(pas, -6), pas, 'pascoa', 'Feliz Páscoa!'], [dd(maes, -2), maes, 'maes', 'Feliz Dia das Mães!'],
      [`${a}-06-11`, `${a}-06-12`, 'amor', 'Feliz Dia dos Namorados!'], [`${a}-06-20`, `${a}-06-29`, 'junina', 'Boas festas juninas!'], [dd(pais, -2), pais, 'pais', 'Feliz Dia dos Pais!'], [`${a}-10-11`, `${a}-10-12`, 'criancas', 'Feliz Dia das Crianças!'],
      [`${a}-12-01`, `${a}-12-25`, 'natal', 'Feliz Natal!'], [`${a}-12-26`, `${a}-12-31`, 'anonovo', `Que venha ${a + 1}!`],
    ];
  }
  const recado = d => d.tipo === 'niver' ? `Feliz aniversário, ${d.nome}!` : d.tipo === 'casamento' ? 'Feliz aniversário de casamento!' : `Hoje é dia de ${d.nome}!`;
  const titulo = d => d.tipo === 'niver' ? `Aniversário de ${d.nome}` : d.tipo === 'casamento' ? 'Aniversário de casamento' : d.nome;
  // Festas em que quase sempre se compra presente
  const feriados = a => [['h-pascoa', 'Páscoa', C.pascoa(a)], ['h-maes', 'Dia das Mães', domingo(a, 5, 2)], ['h-pais', 'Dia dos Pais', domingo(a, 8, 2)], ['h-criancas', 'Dia das Crianças', `${a}-10-12`], ['h-natal', 'Natal', `${a}-12-25`]];
  const comFeriados = h => feriados(+h.slice(0, 4)).map(([id, nome, d]) => { if (d < h) d = feriados(+h.slice(0, 4) + 1).find(x => x[0] === id)[2]; return { id, nome, tipo: 'feriado', quando: d, falta: C.dias(h, d) }; });
  // Dias que faltam para a próxima vez de cada data
  function proximas(datas, h) {
    return Object.entries(datas || {}).map(([id, d]) => { const a = +h.slice(0, 4), dia = x => C.diaDe(`${x}-${d.dia.slice(0, 2)}`, +d.dia.slice(3)), q = dia(a) >= h ? dia(a) : dia(a + 1); return { id, ...d, quando: q, falta: C.dias(h, q) }; }).sort((x, y) => x.falta - y.falta);
  }
  function hoje(datas, h) {
    const n = proximas(datas, h).filter(d => d.falta === 0)[0]; if (n) return { id: n.tipo === 'niver' ? 'niver' : n.tipo === 'casamento' ? 'amor' : 'festa', t: recado(n) };
    const c = calendario(+h.slice(0, 4)).find(x => h >= x[0] && h <= x[1]); return c ? { id: c[2], t: c[3] } : null;
  }

  // O que merece lembrete agora: datas da família com 60 dias, festas com 30
  const vemAi = (cfg, h) => [...proximas(cfg?.l, h).filter(d => d.falta <= 60), ...comFeriados(h).filter(d => d.falta <= 30)].sort((a, b) => a.falta - b.falta);
  const chave = d => `${d.id}:${d.quando.slice(0, 4)}`;

  // ===== Enfeites. Ficam à esquerda, no espaço livre ao lado da casa =====
  const est = (x, y, r, c, n = 10) => `<g class="pisca" stroke="${c}" stroke-width="2.4" stroke-linecap="round">${Array.from({ length: n }, (_, i) => { const t = i / n * 6.2832, q = [Math.cos(t), Math.sin(t)]; return `<path d="M${(x + q[0] * r * .35).toFixed(1)} ${(y + q[1] * r * .35).toFixed(1)}L${(x + q[0] * r).toFixed(1)} ${(y + q[1] * r).toFixed(1)}"/>`; }).join('')}</g>`;
  const cor = (x, y, s, c) => `<path transform="translate(${x} ${y}) scale(${s})" d="M0 6C-10-3-6-11-2-9-1-8.500 0-7 0-6 0-7 1-8.500 2-9 6-11 10-3 0 6z" fill="${c}"/>`;
  const balao = (x, y, c, e) => `<path d="M${x} ${y + 15}q4 14-3 ${e}" stroke="#9b8f86" stroke-width="1.2" fill="none"/><path d="M${x - 3} ${y + 17}h6l-3-4z" fill="${c}"/><ellipse cx="${x}" cy="${y}" rx="12" ry="15" fill="${c}"/><ellipse cx="${x - 4}" cy="${y - 5}" rx="3" ry="5" fill="#fff" opacity=".45"/>`;
  const presente = (x, y, w, h, c, f) => `<path d="M${x} ${y}h${w}v${h}h-${w}z" fill="${c}"/><path d="M${x + w / 2 - 2} ${y}h4v${h}h-4zM${x - 1} ${y - 3}h${w + 2}v5h-${w + 2}z" fill="${f}"/><path d="M${x + w / 2} ${y - 3}c-9-9-12 1 0 0 12 1 9-9 0 0z" fill="none" stroke="${f}" stroke-width="2.4"/>`;
  const varal = (cs, f) => `<path d="M0 6q50 20 100 4t100 6 100-8 100 6" fill="none" stroke="#8d8279" stroke-width="1.4"/>${Array.from({ length: 13 }, (_, i) => { const x = 14 + i * 31, y = 9 + Math.sin(i * 1.05) * 5; return f(x, y, cs[i % cs.length], i); }).join('')}`;
  const CORES = ['#ff5a5f', '#ffd23f', '#16c79a', '#4b8aff', '#c77dff'];
  const ARTE = {
    natal: () => `${varal(CORES, (x, y, c, i) => `<ellipse class="pisca p${i % 3}" cx="${x}" cy="${y + 5}" rx="3.6" ry="5" fill="${c}"/>`)}<path d="M66 142h10v10H66z" fill="#7a5233"/><path d="M71 62l22 32H49zM71 80l28 38H43zM71 100l34 44H37z" fill="#1f8a5b"/><path d="M71 62l22 32H71zM71 80l28 38H71zM71 100l34 44H71z" fill="#17734b"/><path d="M71 50l3.500 7.500 8 1-6 5.500 1.600 8-7.100-4-7.100 4 1.600-8-6-5.500 8-1z" fill="#ffd23f"/><g><circle class="pisca p0" cx="62" cy="92" r="3" fill="#ff5a5f"/><circle class="pisca p1" cx="80" cy="108" r="3" fill="#ffd23f"/><circle class="pisca p2" cx="60" cy="118" r="3" fill="#8fc1ff"/><circle class="pisca p0" cx="86" cy="132" r="3" fill="#ff5a5f"/><circle class="pisca p1" cx="66" cy="136" r="3" fill="#ffd23f"/></g>${presente(108, 134, 20, 17, '#d7263d', '#ffd23f')}${presente(20, 138, 16, 13, '#3d7bff', '#fff')}`,
    anonovo: () => `${est(52, 62, 26, '#ffd23f', 12)}${est(118, 40, 19, '#ff6b8b')}${est(146, 86, 14, '#4fd1ff', 9)}<g stroke-width="1.500" fill="none" opacity=".6"><path d="M52 92q2 26-4 46" stroke="#ffd23f"/><path d="M118 62q-2 40 2 74" stroke="#ff6b8b"/></g><g transform="rotate(12 88 126)"><path d="M82 104h12v8c0 5 5 7 5 15v22H77v-22c0-8 5-10 5-15z" fill="#1f6b4a"/><path d="M82 98h12v11H82z" fill="#ffd23f"/><path d="M77 128h22v12H77z" fill="#fff4d6"/></g><path d="M42 122h16l-6 14v11h6v3H42v-3h6v-11z" fill="#e8f4ff" opacity=".95"/><path d="M44.500 127h11l-4 9h-3z" fill="#ffd97a"/>`,
    pascoa: () => `${[[38, 138, 11, 15, '#ff9ebb', '#fff'], [62, 134, 13, 18, '#7fd1c1', '#fff3c4'], [88, 138, 11, 15, '#ffd166', '#ff7b9c'], [110, 141, 9, 12, '#a99bff', '#fff']].map(([x, y, a, b, c, d]) => `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${c}"/><path d="M${x - a + 1} ${y}l${a / 3} -4 ${a / 3} 4 ${a / 3} -4 ${a / 3} 4 ${a / 3} -4 ${a / 3 - 2} 4" fill="none" stroke="${d}" stroke-width="2.4" stroke-linejoin="round"/>`).join('')}<g fill="#fff"><ellipse cx="136" cy="102" rx="4.500" ry="14" transform="rotate(-9 136 102)"/><ellipse cx="148" cy="102" rx="4.500" ry="14" transform="rotate(9 148 102)"/><circle cx="142" cy="122" r="12"/><ellipse cx="142" cy="142" rx="13" ry="11"/></g><g fill="#ff9ebb"><ellipse cx="136" cy="103" rx="2" ry="9" transform="rotate(-9 136 103)"/><ellipse cx="148" cy="103" rx="2" ry="9" transform="rotate(9 148 103)"/><path d="M140 124h4l-2 3z"/></g><circle cx="138" cy="120" r="1.500" fill="#333"/><circle cx="146" cy="120" r="1.500" fill="#333"/>`,
    niver: () => `${varal(CORES, (x, y, c) => `<path d="M${x - 7} ${y}h14l-7 13z" fill="${c}"/>`)}${balao(30, 78, '#ff5a5f', 54)}${balao(52, 62, '#ffd23f', 72)}${balao(20, 104, '#4b8aff', 30)}<path d="M74 150h66v3H74z" fill="#cfc6bd"/><path d="M80 124h54v26H80z" fill="#ff9ebb"/><path d="M80 124h54v7c-5 7-9 0-13.500 5s-9-3-13.500 2-9-4-13.500 1-9-1-13.500-6z" fill="#fff"/><path d="M90 108h34v16H90z" fill="#c77dff"/><path d="M90 108h34v5c-4 5-7 0-11 3s-8-2-12 1-8-1-11-4z" fill="#fff"/><g fill="#4b8aff"><path d="M97 97h3v11h-3zM106 97h3v11h-3zM115 97h3v11h-3z"/></g><g class="pisca" fill="#ffb703"><path d="M98.500 89c4 5 1 8 0 8s-4-3 0-8zM107.500 89c4 5 1 8 0 8s-4-3 0-8zM116.500 89c4 5 1 8 0 8s-4-3 0-8z"/></g>`,
    amor: () => `${cor(40, 84, 2.6, '#ff5a7a')}${cor(76, 58, 1.900, '#ff8fa6')}${cor(118, 78, 2.200, '#e63964')}${cor(146, 50, 1.300, '#ffb3c4')}${cor(98, 102, 1.200, '#ffb3c4')}<g fill="none" stroke-width="5"><circle cx="78" cy="134" r="14" stroke="#f2b632"/><circle cx="97" cy="134" r="14" stroke="#ffd97a"/></g><path d="M73 116l5-6 5 6-5 5z" fill="#bfe9ff"/>`,
    festa: () => `${varal(CORES, (x, y, c) => `<path d="M${x - 7} ${y}h14l-7 13z" fill="${c}"/>`)}${balao(36, 84, '#16c79a', 50)}${balao(60, 68, '#ff5a5f', 66)}${presente(84, 124, 32, 27, '#4b8aff', '#ffd23f')}`,
    carnaval: () => `${Array.from({ length: 34 }, (_, i) => { const x = 8 + i * 47 % 178, y = 40 + i * 31 % 108; return i % 3 ? `<circle cx="${x}" cy="${y}" r="2.600" fill="${CORES[i % 5]}"/>` : `<path d="M${x} ${y}q5-6 9 0t9 0" fill="none" stroke="${CORES[i % 5]}" stroke-width="2.400" stroke-linecap="round"/>`; }).join('')}<path d="M44 112c14-8 24-2 32 3 8-5 18-11 32-3 4 18-8 27-18 25-7-1-10-8-14-8s-7 7-14 8c-10 2-22-7-18-25z" fill="#7b2cbf"/><path d="M53 119c6-3 13-2 16 4-5 5-14 4-16-4zM99 119c-6-3-13-2-16 4 5 5 14 4 16-4z" fill="#fff"/><path d="M76 115c-6-14-4-24 0-32 4 8 6 18 0 32z" fill="#ffd23f"/><path d="M66 112c-10-8-14-16-14-24 8 4 14 12 14 24zM86 112c10-8 14-16 14-24-8 4-14 12-14 24z" fill="#16c79a"/>`,
    junina: () => `${varal(CORES, (x, y, c) => `<path d="M${x - 7} ${y}h14v15l-7-5-7 5z" fill="${c}"/>`)}<g fill="#7a5233"><path d="M52 145l40-9 1.500 5.500-40 9zM92 145l-40-9-1.500 5.500 40 9z"/></g><g class="pisca"><path d="M72 92c18 18 20 28 14 40H58c-6-10-2-18 4-24 1 6 4 8 6 8 2-8 1-16 4-24z" fill="#ff7b2e"/><path d="M73 112c9 9 10 14 7 20H64c-3-6 0-10 3-13 1 3 3 4 4 4 1-4 1-7 2-11z" fill="#ffd23f"/></g>`,
    maes: () => `${[[60, 88, '#ff7b9c'], [82, 76, '#ffd23f'], [104, 88, '#c77dff'], [72, 104, '#ff5a5f'], [94, 104, '#ff9ebb']].map(([x, y, c]) => `<path d="M82 136L${x} ${y}" stroke="#4d8b57" stroke-width="2.600"/>${[0, 72, 144, 216, 288].map(t => `<ellipse cx="${x}" cy="${y - 6}" rx="4.500" ry="6.500" fill="${c}" transform="rotate(${t} ${x} ${y})"/>`).join('')}<circle cx="${x}" cy="${y}" r="4" fill="#fff3c4"/>`).join('')}<path d="M64 118h36l-12 34H76z" fill="#fff"/><path d="M70 130h24l-2 6H72z" fill="#ff7b9c"/>`,
    pais: () => `${presente(96, 122, 34, 29, '#0b7a55', '#ffd23f')}<path d="M48 74h22l-5 11 9 44-15 16-15-16 9-44z" fill="#2f5fd0"/><path d="M48 74h22l-5 11H53z" fill="#1f479f"/><path d="M49 100l17-7 1 6-19 8zM46 117l24-10 1.300 6-26 11z" fill="#ffd23f"/>`,
    criancas: () => `<path d="M96 46l26 30-26 40-26-40z" fill="#ff5a5f"/><path d="M96 46l26 30H96z" fill="#ffd23f"/><path d="M96 76h26l-26 40z" fill="#4b8aff"/><path d="M96 116q-26 6-22 20t-24 14" fill="none" stroke="#8d8279" stroke-width="1.600"/><g fill="#16c79a"><path d="M80 122l-9-3 2 9zM80 122l5 7-9 1zM70 141l-9-1 5 7zM70 141l6 5-8 3z"/></g><circle cx="28" cy="140" r="12" fill="#ff9ebb"/><path d="M17 136q11 6 22 0M20 147q8-5 16 0" fill="none" stroke="#fff" stroke-width="2.400"/>`,
  };
  const arte = id => `<svg class="arte enfeite" viewBox="0 0 400 160" preserveAspectRatio="xMinYMax meet" aria-hidden="true">${(ARTE[id] || ARTE.festa)()}</svg>`;
  return { calendario, vemAi, chave, comFeriados, hoje, proximas, titulo, recado, arte, ARTE };
})();
if (typeof module !== 'undefined' && module) module.exports = Festas;

/* O que avisar em cada hora do dia. Função pura: usada pelo servidor que manda as notificações e pelos testes.
   Manhã: contas. Tarde (15h): cobra o que é de hoje, o que venceu e o que não pode atrasar. Noite: lembrete de anotar os gastos. */
const Avisos = (() => {
  const no = typeof module !== 'undefined' && module, C = no ? require('./calculos.js') : Calc, J = no ? require('./jogo.js') : Jogo, Fe = no ? require('./festas.js') : Festas;
  const din = v => 'R$ ' + (Math.abs(v) / 100).toFixed(2).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const dm = d => +d.slice(8) + '/' + d.slice(5, 7);
  const TARDE = 15, PADRAO = { contas: true, diario: true, jogo: true, datas: true, manha: 9, noite: 20 };
  const falta = (a, b) => Math.round((Date.parse(b + 'T12:00Z') - Date.parse(a + 'T12:00Z')) / 864e5);
  const lista = l => l.slice(0, 3).map(x => `${x.nome} ${din(x.v)}`).join(', ') + (l.length > 3 ? ` e mais ${l.length - 3}` : '');
  const soma = l => l.reduce((t, x) => t + x.v, 0);
  const nomes = l => l.length === 1 ? l[0].nome : `${l.length} contas`;

  // Contas da casa e as da própria pessoa. Ficam de fora os gastos semanais, como ônibus, e o que ainda não tem dia.
  function contas(D, occ, h, eu) {
    const r = occ.filter(o => o.t === 'out' && !o.pago && !o.card && !o.semdia && o.rep?.k !== 's' && D.conta[o.acc]?.tipo !== 'vale' && (!o.quem || o.quem === eu))
      .map(o => ({ nome: o.desc || 'Conta', v: o.v, d: o.d, vence: C.vencimento(o), real: !!o.venc, forte: !!o.forte }));
    for (const x of C.faturasDevidas(D, C.faturas(D, occ), C.somaDia(h, 4), h)) r.push({ nome: 'Fatura ' + D.cartao[x.card].nome, v: x.falta, d: x.vence, vence: x.vence, real: true, forte: false });
    return r.sort((a, b) => b.forte - a.forte || (a.vence < b.vence ? -1 : a.vence > b.vence ? 1 : b.v - a.v));
  }

  // hora: 0 a 23, no horário de Brasília. diaDe: transforma "em" (milissegundos) no dia de Brasília.
  function mensagens(D, h, hora, eu, diaDe, nomeCat = x => x) {
    const p = { ...PADRAO, ...D.pessoa[eu]?.avisos }, r = [], occ = C.abrir(D, C.mesDe(C.somaDia(h, 5)), h);
    if (p.contas && (hora === p.manha || hora === TARDE)) {
      const l = contas(D, occ, h, eu);
      // "real" é o vencimento do boleto; as outras têm só o dia em que a família combinou de pagar
      const venceu = l.filter(x => x.real && x.vence < h), hj = l.filter(x => x.real && x.vence === h), resto = l.filter(x => !(x.real && x.vence <= h)), pagar = resto.filter(x => x.d === h), espera = resto.filter(x => x.d < h);
      const forte = x => x.some(y => y.forte) ? ' Não pode atrasar.' : '';
      if (hora === p.manha) {
        if (venceu.length) r.push({ tag: 'venceu', t: venceu.length === 1 ? `${venceu[0].nome} venceu dia ${dm(venceu[0].vence)}` : `${venceu.length} contas já venceram`, b: `Falta pagar ${lista(venceu)}. Se já pagou, toque em “Paguei”.`, ir: 'inicio' });
        if (hj.length) r.push({ tag: 'hoje', t: hj.length === 1 ? `Vence hoje: ${hj[0].nome}` : `Vencem hoje: ${hj.length} contas`, b: `${lista(hj)}.${forte(hj)}`, ir: 'inicio' });
        if (pagar.length) r.push({ tag: 'pagar', t: 'Hoje é dia de pagar', b: `${nomes(pagar)}, ${din(soma(pagar))}${pagar.length > 1 ? ': ' + lista(pagar) : ''}.${forte(pagar)}`, ir: 'pagar' });
        if (espera.length) { const q = espera.filter(x => x.real).sort((a, b) => a.vence < b.vence ? -1 : 1)[0]; r.push({ tag: 'espera', t: `Ainda falta pagar ${nomes(espera)}`, b: `${lista(espera)}.${q ? ` ${espera.length > 1 ? q.nome + ' vence' : 'Vence'} ${falta(h, q.vence) === 1 ? 'amanhã' : 'dia ' + dm(q.vence)}.` : ''}${forte(espera)} Se já pagou, toque em “Paguei”.`, ir: 'inicio' }); }
        for (const n of [1, 3]) {
          const x = l.filter(y => y.d > h && falta(h, y.d < y.vence ? y.d : y.vence) === n);
          if (x.length) r.push({ tag: 'perto' + n, t: n === 1 ? `Amanhã: ${nomes(x)} para pagar` : `Daqui a 3 dias: ${nomes(x)}`, b: `Separe ${din(soma(x))}${x.length > 1 ? ': ' + lista(x) : ''}.`, ir: 'pagar' });
        }
        const cai = occ.filter(o => o.t === 'in' && !o.pago && !o.semdia && o.d <= h && [0, 1, 3].includes(falta(o.d, h)) && (!o.quem || o.quem === eu)).map(o => ({ nome: o.desc || 'Dinheiro', v: o.v }));
        if (cai.length) r.push({ tag: 'caiu', t: 'O dinheiro já caiu?', b: `${lista(cai)}. Quando cair, toque em “Recebi”.`, ir: 'inicio' });
      } else {
        const x = l.filter(y => (y.real && y.vence <= h) || y.d === h || (y.forte && y.d < h));
        if (x.length) r.push({ tag: 'tarde', t: `Já pagou ${nomes(x)}?`, b: `Falta ${lista(x)}.${forte(x)} Se já pagou, toque em “Paguei”.`, ir: 'inicio' });
      }
    }
    if (p.jogo && hora === p.manha) {
      const x = h.slice(8) === '01' && J.recado(D, occ, h, din, nomeCat), ontem = C.somaDia(h, -1), mo = C.mesDe(ontem);
      if (x && x.m === mo) r.push({ tag: 'mes', t: x.bom ? 'O mês fechou no azul!' : 'O mês fechou', b: `${x.t} ${x.onde}`.trim(), ir: 'conquistas' });
      const ds = J.desafios(D); for (const id in ds) { const d = ds[id], agora = J.gastoDe(D, occ, d, mo, ontem); // avisa só no dia seguinte ao que passou
        if (agora > d.v && J.gastoDe(D, occ, d, mo, C.somaDia(ontem, -1)) <= d.v) r.push({ tag: 'desafio', t: `Passou do limite de ${nomeCat(d.cat)}`, b: `Foram ${din(agora)}, e o combinado era ${din(d.v)}.${d.castigo > 0 ? ` Castigo: ${din(d.castigo)}${D.meta[d.meta] ? ' para ' + D.meta[d.meta].nome : ''}.` : ''}`, ir: 'conquistas' }); }
    }
    if (p.datas && hora === p.manha) for (const d of Fe.vemAi(D.config.datas, h)) if ([30, 7, 1, 0].includes(d.falta)) {
      const v = (D.config.datas?.plano?.[Fe.chave(d)] || []).reduce((t, id) => t + (D.lanc[id]?.v || 0), 0), q = d.falta === 0 ? 'é hoje!' : d.falta === 1 ? 'é amanhã' : `em ${d.falta} dias`;
      r.push({ tag: 'data-' + d.id, t: d.falta === 0 && d.tipo !== 'feriado' ? Fe.recado(d) : `${Fe.titulo(d)} ${q}`, b: d.falta === 0 ? 'Aproveitem o dia!' : v ? `Vocês planejaram ${din(v)}. Já compraram o presente?` : 'Já pensaram no presente? Toque para planejar quanto gastar.', ir: d.falta === 0 ? 'inicio' : 'datas' });
    }
    if (p.diario && hora === p.noite) {
      const nome = D.pessoa[eu]?.nome || '', n = Object.values(D.lanc).filter(o => o.t === 'out' && o.por === eu && o.em > 1e12 && !o.rep && diaDe(o.em) === h).length;
      const sem = occ.filter(o => o.t === 'out' && !o.pago && o.rep?.k === 's' && o.d === h && (!o.quem || o.quem === eu)).map(o => ({ nome: o.desc, v: o.v }));
      const t = [`Oi, ${nome}! Gastou alguma coisa hoje?`, `${nome}, teve algum gasto hoje?`, `Oi, ${nome}! Como foram os gastos hoje?`][+h.slice(8) % 3];
      const b = n ? `Você já anotou ${n === 1 ? '1 gasto' : n + ' gastos'} hoje. Faltou algum?` : 'Não esquece de colocar no Juntin. Leva um minutinho.';
      r.push({ tag: 'diario', t, b: b + (sem.length ? ` Hoje tinha ${lista(sem)}: se gastou, toque em “Paguei”.` : ''), ir: 'novo' });
    }
    return r;
  }
  return { mensagens, contas, PADRAO, TARDE };
})();
if (typeof module !== 'undefined' && module) module.exports = Avisos;

// O que o Muse (ou outro assistente com a chave) pode fazer: lançar, consultar, anotar dívida e lista de compras.
// Dois jeitos de chamar: .../muse/mcp (servidor MCP) e .../muse/<acao> (API comum; descrição em .../muse/openapi).
class Aviso extends Error { constructor(m, http = 422) { super(m); this.http = http; } }
const URL_BASE = Deno.env.get('SUPABASE_URL');
function chavePublica() {
  if (CHAVE_PUBLICA) return CHAVE_PUBLICA;
  try { const j = JSON.parse(Deno.env.get('SUPABASE_PUBLISHABLE_KEYS') || '{}'); if (j.default) return j.default; } catch { /* tenta a antiga */ }
  return Deno.env.get('SUPABASE_ANON_KEY') || '';
}
async function rpc(f, a) {
  const x = await fetch(`${URL_BASE}/rest/v1/rpc/${f}`, { method: 'POST', headers: { apikey: chavePublica(), 'Content-Type': 'application/json' }, body: JSON.stringify(a) });
  const j = await x.json().catch(() => null);
  if (!x.ok) { if (j?.code === 'PT422') throw new Aviso(j.message, +j.details || 422); console.error('rpc', f, x.status, j?.code); throw new Aviso('Algo deu errado no servidor. Tente de novo em instantes.', 500); }
  return j;
}
const hojeBR = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date());
const simples = s => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
const texto = (v, n) => (typeof v === 'string' || typeof v === 'number' ? String(v) : '').replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, '').trim().slice(0, n);
const reais = c => Math.round(c) / 100;
const hex = n => [...crypto.getRandomValues(new Uint8Array(n))].map(x => x.toString(16).padStart(2, '0')).join('');
function centavos(v) {
  if (typeof v === 'string' && /^\d+(\.\d+)?$/.test(v)) v = +v;
  if (typeof v !== 'number' || !(v > 0) || v > 999999999) throw new Aviso('valor deve ser um número maior que zero, em reais. Ex.: 85.90');
  const c = Math.round(v * 100); if (c < 1) throw new Aviso('valor muito pequeno.'); return c;
}
function dataOk(d) { if (typeof d !== 'string' || !/^20\d\d-\d\d-\d\d$/.test(d)) return false; const [a, m, x] = d.split('-').map(Number), t = new Date(Date.UTC(a, m - 1, x)); return t.getUTCMonth() === m - 1 && t.getUTCDate() === x; }
// Nome igual, depois parecido. Mais de um parecido: devolve as opções em vez de chutar.
function achar(l, nome, oque) {
  const n = simples(nome), ig = [], pa = [];
  for (const [id, x] of Object.entries(l)) { const k = simples(x.nome); if (id === nome || k === n) ig.push(id); else if (n && (k.includes(n) || n.includes(k))) pa.push(id); }
  const r = ig.length ? ig : pa; if (r.length === 1) return r[0];
  throw new Aviso(`${r.length ? `Há mais de um item parecido com "${nome}"` : `Não achei ${oque} "${nome}"`}. Opções: ${Object.values(l).map(x => x.nome).join(', ') || 'nenhuma cadastrada'}.`);
}
const categorias = (D, t) => Object.fromEntries([...CATEGORIAS.filter(c => c.tipo === t).map(c => [c.id, c]), ...Object.entries(D.categoria).filter(([, c]) => c.tipo === t)]);
function adivinhar(D, desc, t) {
  const n = simples(desc); let r = null, tam = 0; if (!n) return null;
  for (const l of Object.values(D.lanc)) if (l.t === t && l.cat && simples(l.desc) === n) return l.cat;
  for (const [id, c] of Object.entries(categorias(D, t))) for (const p of [c.nome, ...(c.pistas || '').split(',')].map(simples)) if (p.length > 1 && p.length > tam && new RegExp(`(^|[^a-z0-9])${p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}([^a-z0-9]|$)`).test(n)) { r = id; tam = p.length; }
  return r;
}
const mostrar = (D, o) => Object.fromEntries(Object.entries({ id: o.id, tipo: { out: 'gasto', in: 'recebido' }[o.t] || 'outro', valor: reais(o.v), descricao: o.desc, data: o.d, categoria: categorias(D, o.t)[o.cat]?.nome, conta: D.conta[o.acc]?.nome, cartao: D.cartao[o.card]?.nome, pessoa: D.pessoa[o.quem]?.nome || 'da casa', pago: o.card ? undefined : !!o.pago }).filter(([, v]) => v !== undefined && v !== null && v !== ''));

const ACOES = {
  lancar: { post: 1, titulo: 'Registrar gasto ou recebimento', desc: 'Registra um gasto ou um dinheiro recebido da família. Só valor é obrigatório: categoria, conta e data são preenchidas quando faltam. O lançamento aparece no app para a família conferir.', campos: {
    valor: ['number', 'Valor em reais, maior que zero. Ex.: 85.90. Em compra parcelada, o valor TOTAL.', 1], tipo: ['string', 'gasto ou recebido. Padrão: gasto.', 0, ['gasto', 'recebido']], descricao: ['string', 'O que foi. Ex.: Mercado Extra'], data: ['string', 'AAAA-MM-DD. Padrão: hoje.'],
    categoria: ['string', 'Nome da categoria, como em listar_opcoes. Se faltar, o app deduz pela descrição.'], conta: ['string', 'Nome da conta, do voucher ou do cartão, como em listar_opcoes. Se faltar, usa a mais usada.'],
    pessoa: ['string', 'Só para gasto pessoal de alguém, como um almoço ou um Uber. Omita nos gastos da casa: eles são de todos, não importa quem pagou.'], parcelas: ['integer', 'Número de parcelas, de 2 a 120. Omita se for à vista.'], pago: ['boolean', 'false para conta que ainda vai vencer. Padrão: pago se a data já chegou.'], pedido: ['string', 'Código único deste pedido. Repetir o mesmo código não cria outro lançamento.'] } },
  listar_opcoes: { titulo: 'Ver contas, cartões, categorias e pessoas', desc: 'Mostra os nomes de contas, cartões, categorias e pessoas que podem ser usados em lancar.', campos: {} },
  ver_lancamentos: { titulo: 'Ver lançamentos do mês', desc: 'Lista os lançamentos de um mês, do mais novo para o mais antigo.', campos: { mes: ['string', 'AAAA-MM. Padrão: mês atual.'], limite: ['integer', 'De 1 a 200. Padrão: 50.'] } },
  resumo: { titulo: 'Ver resumo do mês', desc: 'Mostra quanto a família tem hoje, quanto entrou e saiu no mês, o total por categoria, as dívidas e quanto deve sobrar no fim do mês.', campos: { mes: ['string', 'AAAA-MM. Padrão: mês atual.'] } },
  a_pagar: { titulo: 'Ver o que falta pagar', desc: 'Lista as contas por dia de pagamento, com quanto entra, quanto sai e quanto sobra em cada período.', campos: {} },
  registrar_emprestimo: { post: 1, titulo: 'Anotar dívida ou empréstimo', desc: 'Anota dinheiro que a família deve a alguém, ou que alguém deve à família. Fica só no radar: não mexe no saldo nem no orçamento até a família dar o ok no app.', campos: { direcao: ['string', 'devemos: a família deve. devem_a_nos: alguém deve à família.', 1, ['devemos', 'devem_a_nos']], com_quem: ['string', 'Nome da pessoa, loja ou banco', 1], valor: ['number', 'Quanto falta pagar no total, em reais', 1], motivo: ['string', 'Para que foi. Opcional.'] } },
  adicionar_compra: { post: 1, titulo: 'Pôr na lista de compras', desc: 'Adiciona um item à lista de compras da família.', campos: { nome: ['string', 'O que comprar. Ex.: leite, 2 caixas', 1] } },
  desfazer: { post: 1, titulo: 'Apagar um lançamento feito pelo assistente', desc: 'Apaga um lançamento que o próprio assistente criou por lancar. Não apaga o que a família registrou no app.', campos: { id: ['string', 'id devolvido por lancar', 1] } },
};
const esquema = a => { const c = Object.entries(ACOES[a].campos), ob = c.filter(([, x]) => x[2]).map(([k]) => k); return { type: 'object', properties: Object.fromEntries(c.map(([k, x]) => [k, { type: x[0], description: x[1], ...(x[3] ? { enum: x[3] } : {}) }])), ...(ob.length ? { required: ob } : {}) }; };

async function fazer(chave, acao, a) {
  if (!Object.hasOwn(ACOES, acao)) throw new Aviso('Ação desconhecida. Use: ' + Object.keys(ACOES).join(', ') + '.', 404);
  const r0 = await rpc('muse_dados', { chave }), D = Object.fromEntries(['pessoa', 'conta', 'cartao', 'categoria', 'orcamento', 'meta', 'divida', 'mesada', 'compra', 'config', 'lanc'].map(t => [t, r0.dados[t] || {}]));
  const eu = r0.pessoa, hoje = hojeBR(), atual = Calc.mesDe(hoje), por = (tipo, id, dados) => rpc('muse_salvar', { chave, ops: [{ op: 'put', tipo, id, dados }] });
  const mes = () => { const m = a.mes ?? atual; if (!/^20\d\d-(0[1-9]|1[0-2])$/.test(m)) throw new Aviso('mes deve ser AAAA-MM.'); return m; };
  const occ = m => Calc.abrir(D, m > atual ? m : atual, hoje), nomes = l => Object.values(l).map(x => x.nome);
  switch (acao) {
    case 'listar_opcoes': return { contas: nomes(D.conta), cartoes: nomes(D.cartao), pessoas: nomes(D.pessoa), categorias_de_gasto: nomes(categorias(D, 'out')), categorias_de_recebido: nomes(categorias(D, 'in')), hoje };
    case 'ver_lancamentos': { const m = mes(), l = occ(m).filter(o => Calc.mesDe(o.d) === m && (o.t === 'in' || o.t === 'out')).map(o => mostrar(D, o)); return { mes: m, total: l.length, lancamentos: l.slice(0, Math.max(1, Math.min(200, +a.limite || 50))) }; }
    case 'resumo': {
      const m = mes(), O = occ(m), r = Calc.mes(D, O, m), p = Calc.previsao(D, O, m, hoje), s = Calc.saldos(D, O, null, false), cs = categorias(D, 'out'), dv = { devo: 0, receber: 0 }, an = Calc.andamento(D, O, m);
      for (const id in D.divida) dv[D.divida[id].dir] += Calc.dividaFalta(D, Calc.abrir({ ...D, lanc: Object.fromEntries(Object.entries(D.lanc).filter(([, l]) => l.divida === id)) }, '2099-12', hoje), id);
      return { mes: m, tem_hoje: reais(p.hoje), entrou: reais(r.entrou), saiu: reais(r.saiu), ...(m >= atual ? { deve_sobrar_no_fim_do_mes: reais(p.sobra), ainda_a_pagar: reais(p.pagar + p.faturas), ainda_a_receber: reais(p.receber) } : {}), voces_devem: reais(dv.devo), devem_a_voces: reais(dv.receber),
        contas_do_mes: { total: an.n, pagas: an.pagas, porcentagem_paga: an.pct, falta_pagar: reais(an.total - an.pago) },
        gastos_por_categoria: Object.fromEntries(Object.entries(r.cat).sort((x, y) => y[1] - x[1]).map(([k, v]) => [cs[k]?.nome || 'Outros', reais(v)])), saldo_por_conta: Object.fromEntries(Object.entries(s).map(([k, v]) => [D.conta[k].nome, reais(v)])) };
    }
    case 'a_pagar': {
      const ds = (D.config.casa?.pagar || '').split(',').filter(Boolean), l = Calc.periodos(D, occ(Calc.somaMes(atual, 3)), hoje, ds.length ? ds : ['1'], 3);
      return { hoje, periodos: l.map(p => ({ de: p.de, ate: p.ate, entra: reais(p.entra), sai: reais(p.sai), sobra: reais(p.sobra), ...(p.menor < 0 ? { atencao: `Faltam ${reais(-p.menor)} até ${p.prox}` } : {}), contas: p.itens.filter(x => x.v < 0).map(x => x.fatura ? { nome: 'Fatura ' + D.cartao[x.fatura.card].nome, valor: reais(-x.v), data: x.d } : { nome: x.o.desc, valor: reais(-x.v), data: x.d, ...(x.o.venc ? { vence: Calc.vencimento(x.o) } : {}), ...(x.o.forte ? { nao_pode_atrasar: true } : {}) }) })) };
    }
    case 'adicionar_compra': { const nome = texto(a.nome, 80); if (!nome) throw new Aviso('Diga o nome do item.'); await por('compra', hex(8), { nome, ok: false, em: Date.now(), por: eu }); return { ok: true, item: nome }; }
    case 'registrar_emprestimo': {
      const dir = { devemos: 'devo', devem_a_nos: 'receber' }[a.direcao], q = texto(a.com_quem, 60); if (!dir) throw new Aviso('direcao deve ser devemos ou devem_a_nos.'); if (!q) throw new Aviso('Diga com quem é.');
      const total = centavos(a.valor); await por('divida', 'm' + hex(10), { nome: texto(a.motivo, 60) || q, quem: q, dir, total, d: hoje }); return { ok: true, com_quem: q, valor: reais(total) };
    }
    case 'desfazer': { const l = D.lanc[a.id]; if (!l) throw new Aviso('Lançamento não encontrado.', 404); if (l.orig !== 'muse') throw new Aviso('Esse lançamento foi feito pela família. Só dá para apagar no app.', 403); await rpc('muse_salvar', { chave, ops: [{ op: 'del', tipo: 'lanc', id: a.id }] }); return { ok: true }; }
    case 'lancar': {
      const c = centavos(a.valor), t = { gasto: 'out', despesa: 'out', recebido: 'in', receita: 'in', entrada: 'in' }[simples(a.tipo ?? 'gasto')]; if (!t) throw new Aviso('tipo deve ser gasto ou recebido.');
      const d = a.data ?? hoje; if (!dataOk(d)) throw new Aviso('data deve ser AAAA-MM-DD.');
      let id = 'm' + hex(10); const ped = texto(a.pedido, 200);
      if (ped) { const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(r0.chave + '|' + ped)); id = 'm' + [...new Uint8Array(h)].map(x => x.toString(16).padStart(2, '0')).join('').slice(0, 40); if (D.lanc[id]) return { ok: true, repetido: true, lancamento: mostrar(D, { id, ...D.lanc[id] }) }; }
      const o = { t, v: c, d, desc: texto(a.descricao, 120), em: Date.now(), orig: 'muse', conf: true, por: eu }, p = texto(a.pessoa, 60), cs = categorias(D, t);
      if (p && !['casa', 'da casa', 'nos', 'nos dois', 'os dois', 'dos dois', 'todos', 'familia'].includes(simples(p))) o.quem = achar(D.pessoa, p, 'a pessoa');
      o.cat = texto(a.categoria, 60) ? achar(cs, texto(a.categoria, 60), 'a categoria') : adivinhar(D, o.desc, t) || (t === 'out' ? 'outros' : 'outrosin');
      const onde = { ...D.conta, ...(t === 'out' ? D.cartao : {}) }; if (!Object.keys(onde).length) throw new Aviso('Cadastre uma conta no app antes de lançar.');
      let k = texto(a.conta, 60) && achar(onde, texto(a.conta, 60), 'a conta ou o cartão');
      if (!k) { // a mais usada (por esta pessoa, se for um gasto pessoal); voucher só quando pedirem
        const uso = {}; for (const l of Object.values(D.lanc)) { const q = l.card || l.acc; if (l.t === t && onde[q] && D.conta[q]?.tipo !== 'vale' && (!o.quem || l.quem === o.quem)) uso[q] = (uso[q] || 0) + 1; }
        k = Object.keys(uso).sort((x, y) => uso[y] - uso[x])[0] || Object.keys(D.conta).find(x => !D.conta[x].fora) || Object.keys(onde)[0];
      }
      const n = Math.trunc(+(a.parcelas ?? 1)); if (!(n >= 0 && n <= 120)) throw new Aviso('parcelas deve ser de 2 a 120.');
      if (D.cartao[k]) { o.card = k; o.inv = Calc.faturaDe(D.cartao[k], d); } else { o.acc = k; o.pago = typeof a.pago === 'boolean' ? a.pago : d <= hoje; }
      if (n > 1) { o.v = Math.floor(c / n); o.x0 = c - o.v * n; o.rep = { k: 'p', n, off: 0, tot: n }; if (o.v < 1) throw new Aviso('valor pequeno demais para tantas parcelas.'); }
      await por('lanc', id, o); return { ok: true, lancamento: { ...mostrar(D, { id, ...o }), valor: reais(c), ...(n > 1 ? { parcelas: n } : {}) } };
    }
  }
}

// ===== Avisos no celular: o relógio do banco chama de hora em hora, com um segredo que só o banco conhece =====
const u8 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const b64u = b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const txt = s => new TextEncoder().encode(s), cola = (...p) => Uint8Array.from(p.flatMap(x => [...x]));
async function hkdf(sal, chave, info, n) { const k = await crypto.subtle.importKey('raw', chave, 'HKDF', false, ['deriveBits']); return new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt: sal, info }, k, n * 8)); }
// Só o celular da pessoa consegue ler o aviso (RFC 8291)
async function cifrar(msg, p256dh, auth) {
  const dele = u8(p256dh), par = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']), meu = new Uint8Array(await crypto.subtle.exportKey('raw', par.publicKey));
  const comum = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: await crypto.subtle.importKey('raw', dele, { name: 'ECDH', namedCurve: 'P-256' }, false, []) }, par.privateKey, 256));
  const ikm = await hkdf(u8(auth), comum, cola(txt('WebPush: info\0'), dele, meu), 32), sal = crypto.getRandomValues(new Uint8Array(16));
  const k = await crypto.subtle.importKey('raw', await hkdf(sal, ikm, txt('Content-Encoding: aes128gcm\0'), 16), 'AES-GCM', false, ['encrypt']);
  const c = await crypto.subtle.encrypt({ name: 'AES-GCM', iv: await hkdf(sal, ikm, txt('Content-Encoding: nonce\0'), 12) }, k, cola(txt(msg), [2]));
  return cola(sal, [0, 0, 16, 0, 65], meu, new Uint8Array(c));
}
async function assinar(endpoint, r) {
  const k = await crypto.subtle.importKey('jwk', { ...r.privada, ext: true }, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const t = b64u(txt('{"typ":"JWT","alg":"ES256"}')) + '.' + b64u(txt(JSON.stringify({ aud: new URL(endpoint).origin, exp: Math.floor(Date.now() / 1000) + 43200, sub: r.site })));
  return `vapid t=${t}.${b64u(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, k, txt(t)))}, k=${r.publica}`;
}
async function mandarAvisos(b) {
  if (typeof b.segredo !== 'string') throw new Aviso('Chamada não autorizada.', 401);
  const teste = Number.isInteger(b.teste) ? b.teste : null, r = await rpc('avisos_pegar', { segredo: b.segredo, teste });
  const dia = q => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date(q)), agora = b.agora ? Date.parse(b.agora) : Date.now();
  const hora = +new Intl.DateTimeFormat('en-GB', { timeZone: 'America/Sao_Paulo', hour: '2-digit', hourCycle: 'h23' }).format(new Date(agora)), foi = [], fora = [];
  await Promise.all(r.gente.map(async g => {
    let l = [{ tag: 'teste', t: 'Avisos ligados!', b: 'É assim que o Juntin vai te lembrar das contas e dos gastos.', ir: 'avisos' }];
    if (!teste) { const D = Object.fromEntries(['pessoa', 'conta', 'cartao', 'categoria', 'orcamento', 'meta', 'divida', 'mesada', 'compra', 'config', 'lanc'].map(t => [t, r.casas[g.casa]?.[t] || {}])); l = Avisos.mensagens(D, dia(agora), hora, g.pessoa, dia, id => categorias(D, 'out')[id]?.nome || 'Outros'); }
    for (const m of l) try {
      const x = await fetch(g.endpoint, { method: 'POST', redirect: 'manual', headers: { Authorization: await assinar(g.endpoint, r), 'Content-Encoding': 'aes128gcm', 'Content-Type': 'application/octet-stream', TTL: '14400', Urgency: 'high' }, body: await cifrar(JSON.stringify(m), g.p256dh, g.auth) });
      await x.body?.cancel(); foi.push(x.status); if (x.status === 404 || x.status === 410) { fora.push(g.id); break; }
    } catch (e) { console.error('aviso', e?.message); foi.push(0); }
  }));
  if (fora.length) await rpc('avisos_limpar', { segredo: b.segredo, ids: fora });
  return { mandados: foi };
}

const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-api-key, content-type, mcp-protocol-version, mcp-session-id', 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS' };
const json = (x, status = 200, h = {}) => new Response(JSON.stringify(x), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...CORS, ...h } });
function openapi() {
  const paths = {};
  for (const [k, x] of Object.entries(ACOES)) {
    const op = { operationId: k, summary: x.titulo, description: x.desc, responses: { 200: { description: 'Certo', content: { 'application/json': { schema: { type: 'object' } } } }, 401: { description: 'Chave inválida' }, 422: { description: 'Dado faltando ou inválido; veja o campo erro' } } };
    if (x.post) op.requestBody = { required: true, content: { 'application/json': { schema: esquema(k) } } }; else op.parameters = Object.entries(x.campos).map(([n, c]) => ({ name: n, in: 'query', description: c[1], schema: { type: c[0] } }));
    paths['/' + k] = { [x.post ? 'post' : 'get']: op };
  }
  return { openapi: '3.1.0', info: { title: 'Juntin', version: '1.0', description: 'Finanças da família. Valores em reais.' }, servers: [{ url: `${URL_BASE}/functions/v1/muse` }], paths, components: { securitySchemes: { chave: { type: 'http', scheme: 'bearer' } } }, security: [{ chave: [] }] };
}
async function mcp(m, chave) {
  const ok = result => json({ jsonrpc: '2.0', id: m.id, result }), ruim = (code, message) => json({ jsonrpc: '2.0', id: m?.id ?? null, error: { code, message } });
  if (typeof m?.method !== 'string') return ruim(-32600, 'Pedido inválido');
  if (m.id === undefined) return new Response(null, { status: 202, headers: CORS });
  const p = m.params || {};
  switch (m.method) {
    case 'initialize': await rpc('muse_dados', { chave }); return ok({ protocolVersion: ['2025-11-25', '2025-06-18', '2025-03-26'].includes(p.protocolVersion) ? p.protocolVersion : '2025-06-18', capabilities: { tools: {} }, serverInfo: { name: 'juntin', title: 'Juntin', version: '1.0' }, instructions: 'Finanças da família. Use lancar para cada gasto ou recebimento, com valor em reais. Os gastos são da casa por padrão: não pergunte quem pagou e só informe pessoa quando disserem que o gasto é pessoal. Se um nome de conta ou categoria não existir, a resposta traz as opções.' });
    case 'ping': return ok({});
    case 'tools/list': return ok({ tools: Object.entries(ACOES).map(([name, x]) => ({ name, title: x.titulo, description: x.desc, inputSchema: esquema(name), annotations: { readOnlyHint: !x.post, destructiveHint: name === 'desfazer', openWorldHint: false } })) });
    case 'tools/call': { if (!Object.hasOwn(ACOES, p.name || '')) return ruim(-32602, 'Ferramenta desconhecida'); let r, e = false; try { r = await fazer(chave, p.name, p.arguments || {}); } catch (x) { if (!(x instanceof Aviso)) throw x; r = { erro: x.message }; e = true; } return ok({ content: [{ type: 'text', text: JSON.stringify(r) }], isError: e }); }
  }
  return ruim(-32601, 'Método desconhecido');
}
Deno.serve(async q => {
  if (q.method === 'OPTIONS') return new Response(null, { headers: CORS });
  try {
    const u = new URL(q.url), acao = u.pathname.replace(/\/+$/, '').split('/').pop(), post = q.method === 'POST';
    if (acao === 'openapi' || acao === 'muse') return json(openapi());
    if (acao === 'avisos') { if (!post) throw new Aviso('Use POST.', 405); return json(await mandarAvisos(await q.json().catch(() => ({})))); }
    const h = q.headers.get('authorization') || '', chave = (h.match(/^Bearer\s+(ced_\S+)$/i) || [])[1] || q.headers.get('x-api-key') || '';
    if (!chave.startsWith('ced_')) throw new Aviso('Chave ausente ou inválida.', 401);
    let b = {}; if (post) { b = await q.json().catch(() => null); if (!b || typeof b !== 'object' || Array.isArray(b)) throw new Aviso('Pedido inválido.', 400); }
    if (acao === 'mcp') { if (!post) return json({ erro: 'Este endereço aceita apenas POST.' }, 405, { Allow: 'POST' }); return await mcp(b, chave); }
    if (ACOES[acao]?.post && !post) throw new Aviso('Use POST com um corpo JSON.', 405);
    return json(await fazer(chave, acao, post ? b : Object.fromEntries(u.searchParams)));
  } catch (e) { if (e instanceof Aviso) return json({ erro: e.message }, e.http, e.http === 401 ? { 'WWW-Authenticate': 'Bearer' } : {}); console.error(e); return json({ erro: 'Algo deu errado no servidor. Tente de novo em instantes.' }, 500); }
});
