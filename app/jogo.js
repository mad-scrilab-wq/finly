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
