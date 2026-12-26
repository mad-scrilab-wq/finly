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
    return out.sort((a, b) => a.d < b.d ? 1 : a.d > b.d ? -1 : (b.em || 0) - (a.em || 0) || (a.chave < b.chave ? 1 : -1));
  }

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

  return { hoje, mesDe, somaMes, diasNoMes, diaDe, somaDia, fimMes, quintoUtil, dataRep, faturaDe, fechaEm, abrir, efeito, feito, saldos, total, faturas, fatura, abertaDe, limiteUsado, faturasDevidas, previsao, dias, vencimento, proxPagar, periodos, proximos, partes, dividido, mes, acertos, dividaFalta, patrimonio };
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
      const m = mes(), O = occ(m), r = Calc.mes(D, O, m), p = Calc.previsao(D, O, m, hoje), s = Calc.saldos(D, O, null, false), cs = categorias(D, 'out'), dv = { devo: 0, receber: 0 };
      for (const id in D.divida) dv[D.divida[id].dir] += Calc.dividaFalta(D, Calc.abrir({ ...D, lanc: Object.fromEntries(Object.entries(D.lanc).filter(([, l]) => l.divida === id)) }, '2099-12', hoje), id);
      return { mes: m, tem_hoje: reais(p.hoje), entrou: reais(r.entrou), saiu: reais(r.saiu), ...(m >= atual ? { deve_sobrar_no_fim_do_mes: reais(p.sobra), ainda_a_pagar: reais(p.pagar + p.faturas), ainda_a_receber: reais(p.receber) } : {}), voces_devem: reais(dv.devo), devem_a_voces: reais(dv.receber),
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

const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-api-key, content-type, mcp-protocol-version, mcp-session-id', 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS' };
const json = (x, status = 200, h = {}) => new Response(JSON.stringify(x), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...CORS, ...h } });
function openapi() {
  const paths = {};
  for (const [k, x] of Object.entries(ACOES)) {
    const op = { operationId: k, summary: x.titulo, description: x.desc, responses: { 200: { description: 'Certo', content: { 'application/json': { schema: { type: 'object' } } } }, 401: { description: 'Chave inválida' }, 422: { description: 'Dado faltando ou inválido; veja o campo erro' } } };
    if (x.post) op.requestBody = { required: true, content: { 'application/json': { schema: esquema(k) } } }; else op.parameters = Object.entries(x.campos).map(([n, c]) => ({ name: n, in: 'query', description: c[1], schema: { type: c[0] } }));
    paths['/' + k] = { [x.post ? 'post' : 'get']: op };
  }
  return { openapi: '3.1.0', info: { title: 'Finly', version: '1.0', description: 'Finanças da família. Valores em reais.' }, servers: [{ url: `${URL_BASE}/functions/v1/muse` }], paths, components: { securitySchemes: { chave: { type: 'http', scheme: 'bearer' } } }, security: [{ chave: [] }] };
}
async function mcp(m, chave) {
  const ok = result => json({ jsonrpc: '2.0', id: m.id, result }), ruim = (code, message) => json({ jsonrpc: '2.0', id: m?.id ?? null, error: { code, message } });
  if (typeof m?.method !== 'string') return ruim(-32600, 'Pedido inválido');
  if (m.id === undefined) return new Response(null, { status: 202, headers: CORS });
  const p = m.params || {};
  switch (m.method) {
    case 'initialize': await rpc('muse_dados', { chave }); return ok({ protocolVersion: ['2025-11-25', '2025-06-18', '2025-03-26'].includes(p.protocolVersion) ? p.protocolVersion : '2025-06-18', capabilities: { tools: {} }, serverInfo: { name: 'finly', title: 'Finly', version: '1.0' }, instructions: 'Finanças da família. Use lancar para cada gasto ou recebimento, com valor em reais. Os gastos são da casa por padrão: não pergunte quem pagou e só informe pessoa quando disserem que o gasto é pessoal. Se um nome de conta ou categoria não existir, a resposta traz as opções.' });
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
    const h = q.headers.get('authorization') || '', chave = (h.match(/^Bearer\s+(ced_\S+)$/i) || [])[1] || q.headers.get('x-api-key') || '';
    if (!chave.startsWith('ced_')) throw new Aviso('Chave ausente ou inválida.', 401);
    let b = {}; if (post) { b = await q.json().catch(() => null); if (!b || typeof b !== 'object' || Array.isArray(b)) throw new Aviso('Pedido inválido.', 400); }
    if (acao === 'mcp') { if (!post) return json({ erro: 'Este endereço aceita apenas POST.' }, 405, { Allow: 'POST' }); return await mcp(b, chave); }
    if (ACOES[acao]?.post && !post) throw new Aviso('Use POST com um corpo JSON.', 405);
    return json(await fazer(chave, acao, post ? b : Object.fromEntries(u.searchParams)));
  } catch (e) { if (e instanceof Aviso) return json({ erro: e.message }, e.http, e.http === 401 ? { 'WWW-Authenticate': 'Bearer' } : {}); console.error(e); return json({ erro: 'Algo deu errado no servidor. Tente de novo em instantes.' }, 500); }
});
