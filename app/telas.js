/* As telas. Cada função devolve o HTML pronto a partir dos dados. */
const T = {};
const botaoVolta = (para = 'mais') => h`<a class="ib" href="#${para}" aria-label="Voltar">${ic('esq')}</a>`;
const topo = (t, volta, extra) => h`<header class="topo"><div class="meio"><div class="barra">${volta && botaoVolta(volta)}<h1>${t}</h1><button class="ib" data-a="olho" aria-label="${S.oculto ? 'Mostrar valores' : 'Esconder valores'}">${ic(S.oculto ? 'olhof' : 'olho')}</button></div>${extra}</div></header>`;
const navMes = () => h`<div class="mes"><button class="ib" data-a="mes" data-n="-1" aria-label="Mês anterior">${ic('esq')}</button><button data-a="mes" data-n="0" aria-label="${Maiu(nomeMes(S.mes))}. Tocar volta ao mês atual">${Maiu(nomeMes(S.mes))}</button><button class="ib" data-a="mes" data-n="1" aria-label="Próximo mês">${ic('dir')}</button></div>`;
// Título com ícone, para os blocos do início
const tit = (i, t) => h`<span class="ti">${ic(i)}</span>${t}`;
const secao = (t, corpo, acao, cls = '') => h`<section class="secao ${cls}"><header><h2>${t}</h2>${acao}</header>${corpo}</section>`;
const add = (f, t, extra = {}) => h`<button class="lk" data-a="folha" data-f="${f}" ${cru(Object.entries(extra).map(([k, v]) => `data-${k}="${esc(v)}"`).join(' '))}>${ic('plus')}${t}</button>`;
const barrinha = (p, dois) => h`<div class="barrinha ${dois && 'b2'}"><i style="width:${Math.max(0, Math.min(100, p)).toFixed(1)}%"></i></div>`;

// Uma linha de lançamento
function linha(o, opc = {}) {
  const m = { tr: ['troca', 'Transferência'], pag: ['cartao', 'Fatura'], aj: ['rende', 'Ajuste'], ac: ['acerto', 'Acerto'] }[o.t];
  const c = cat(o.cat), pend = !Calc.feito(o) && !o.card && o.t !== 'ac', tarde = pend && Calc.vencimento(o) < hoje();
  const onde = o.t === 'tr' ? `${nomeC(o.acc)} → ${nomeC(o.to)}` : o.t === 'ac' ? `${nomeP(o.de)} pagou ${nomeP(o.para)}` : o.card && o.t === 'out' ? D().cartao[o.card]?.nome || 'Cartão' : nomeC(o.acc);
  const parc = o.rep?.k === 'p' ? `${(o.rep.off || 0) + o.i + 1} de ${o.rep.tot || o.rep.n}` : '';
  const sub = [opc.data && Maiu(quando(o.d)), parc, !(opc.data && pend) && !opc.semOnde && onde, pessoas().length > 1 && o.quem && o.t !== 'ac' && (Calc.dividido(o) ? 'dividido' : nomeP(o.quem))].filter(Boolean).join(' · ');
  const sinal = o.t === 'in' || (o.t === 'aj' && o.v > 0) ? '+ ' : '';
  return h`<li><div class="li"><button class="toque" data-a="lanc" data-id="${o.id}" data-i="${o.i}"><span class="ic">${ic(m ? m[0] : c.icone)}</span><span class="tx"><b>${o.desc || (m ? m[1] : c.nome)}</b><small>${pend || opc.conf ? h`<b class="num ${sinal && 'pos'}" style="display:inline;color:${sinal ? 'var(--pos)' : 'var(--ink)'}">${sinal}${din(o.v)}</b> · ` : ''}${sub}</small>${tarde && h`<span class="selo neg">${ic('alerta')}Atrasado</span>`}${pend && !tarde && o.forte && h`<span class="selo neg">${ic('alerta')}Vence ${dm(Calc.vencimento(o))}, não pode atrasar</span>`}${o.conf && h`<span class="selo av">${ic('raio')}Confira este</span>`}</span>${!pend && !opc.conf && h`<span class="num ${sinal && 'pos'}">${sinal}${din(o.v)}</span>`}</button>${pend && o.auto && h`<small class="mut">automático</small>`}${pend && !o.auto && h`<button class="bt" id="pg-${o.chave}" data-a="pago" data-id="${o.id}" data-i="${o.i}" aria-label="Marcar ${o.desc || c.nome} como ${o.t === 'in' ? 'recebido' : 'pago'}">${o.t === 'in' ? 'Recebi' : o.t === 'tr' ? 'Feito' : 'Paguei'}</button>`}${opc.conf && h`<button class="bt" data-a="conferido" data-id="${o.id}">Certo</button>`}</div></li>`;
}
const linhaFatura = x => { const c = D().cartao[x.card]; return h`<li><div class="li"><button class="toque" data-a="verfatura" data-id="${x.card}" data-m="${x.inv}"><span class="ic">${ic('cartao')}</span><span class="tx"><b>Fatura ${c.nome}</b><small><b class="num" style="display:inline;color:var(--ink)">${din(x.falta)}</b> · ${x.situacao === 'atrasada' ? 'venceu' : 'vence'} ${quando(x.vence)}</small>${x.situacao === 'atrasada' && h`<span class="selo neg">${ic('alerta')}Atrasada</span>`}</span></button><button class="bt" data-a="folha" data-f="fatura" data-id="${x.card}" data-m="${x.inv}" aria-label="Pagar fatura ${c.nome}">Paguei</button></div></li>`; };
const lista = l => h`<ul class="lista">${l}</ul>`;

// Pendentes com data até hoje, para dar ok em todos de uma vez
const aVencer = O => O.filter(o => !Calc.feito(o) && !o.card && !o.varia && o.t !== 'ac' && o.d <= hoje()); // o que varia pergunta o valor, um por um

const vales = () => contas(c => c.tipo === 'vale');
const gastoVale = id => occ().reduce((t, o) => t + (o.t === 'out' && o.acc === id && !o.card && o.pago && Calc.mesDe(o.d) === mesAtual() ? o.v : 0), 0);
const linhaVale = (c, v) => h`<li><button class="li" style="text-align:left" data-a="folha" data-f="verconta" data-id="${c.id}"><span class="ic" style="background:${cor(c.cor)};color:var(--cc)">${ic('comida')}</span><span class="tx"><b>${c.nome}</b><small>${c.gasto === undefined ? 'Mercado e restaurante' : c.gasto > 0 ? `Usaram ${din(c.gasto)}` : 'Nada usado no mês'}</small></span><span class="num ${v < 0 && 'neg'}">${din(v)}</span></button></li>`;

// Contas que não podem atrasar: avisa 5 dias antes, e avisa já se o dia de pagar cair depois do vencimento
function urgentes() {
  const l = occ(Calc.somaMes(mesAtual(), 2)).filter(o => o.forte && o.t === 'out' && !o.card && !o.pago).reverse(), perto = l.filter(o => Calc.dias(hoje(), Calc.vencimento(o)) <= 5), fora = l.filter(o => !perto.includes(o) && Calc.vencimento(o) < o.d && Calc.dias(hoje(), o.d) <= 45);
  if (!perto.length && !fora.length) return '';
  return h`<section class="inteira" style="margin-top:16px">${perto.map(o => { const v = Calc.vencimento(o), n = Calc.dias(hoje(), v); return h`<div class="alerta urg">${ic('alerta')}<span><b>${o.desc || cat(o.cat).nome} ${n < 0 ? `venceu ${dm(v)}` : n === 0 ? 'vence hoje' : n === 1 ? 'vence amanhã' : `vence em ${n} dias, ${quando(v)}`}.</b> ${n < 0 ? 'Paguem já para a multa não crescer.' : 'Não pode atrasar.'} ${din(o.v)}</span><button class="bt" data-a="pago" data-id="${o.id}" data-i="${o.i}">Paguei</button></div>`; })}
  ${fora.map(o => h`<div class="alerta urg">${ic('alerta')}<span><b>${o.desc || cat(o.cat).nome} vence ${dm(Calc.vencimento(o))}, antes de vocês receberem em ${dm(o.d)}.</b> Separem ${din(o.v)} do pagamento anterior.</span></div>`)}</section>`;
}

// O que se repete toda semana (ônibus, Uber) vira uma linha por período: quantas vezes e quanto dá até o próximo pagamento
function semanais(p) {
  const g = {};
  for (const x of p.itens) if (x.o?.rep?.k === 's' && x.v < 0) (g[x.o.desc + '|' + x.o.cat + '|' + (x.o.quem || '')] ||= []).push(x.o);
  return Object.values(g).map(l => ({ l, o: l[0], tot: l.reduce((t, o) => t + o.v, 0), igual: l.every(o => o.v === l[0].v) })).sort((a, b) => b.tot - a.tot);
}
const linhaSemanal = s => linhaPagar(s.o.desc || cat(s.o.cat).nome, [`${s.l.length} ${s.l.length === 1 ? 'vez' : 'vezes'}${s.igual && s.l.length > 1 ? ` de ${din(s.l[0].v)}` : ''}`, s.o.quem && nomeP(s.o.quem)].filter(Boolean).join(' · '), s.tot, h`<button class="bt" data-a="pagogrupo" data-l="${s.l.map(o => o.chave).join(' ')}" aria-label="Paguei ${s.o.desc}, ${s.l.length} vezes">Paguei</button>`, `data-a="vezes" data-l="${esc(s.l.map(o => o.chave).join(' '))}"`);

// Quanto das contas do mês já foi pago. Sem contas neste mês, mostra o próximo.
function jaPago(O) {
  let m = mesAtual(), a = Calc.andamento(D(), O, m); if (!a.n) { m = Calc.somaMes(m, 1); a = Calc.andamento(D(), occ(m), m); } if (!a.n) return '';
  const fim = a.pagas === a.n;
  return h`<section class="faixa japago" aria-label="Contas de ${MESES[m.slice(5) - 1]}"><div class="linha2"><h2><span class="ti">${ic('ok')}</span>Contas de ${MESES[m.slice(5) - 1]}</h2><b class="num ${fim && 'pos'}">${a.pct}% pagas</b></div>${barrinha(a.pct)}
  <p class="mut">${fim ? 'Tudo pago. Podem descansar!' : h`${a.pagas === 0 ? `Nenhuma das ${a.n} foi paga ainda` : `${a.pagas} de ${a.n} já ${a.pagas === 1 ? 'foi paga' : 'foram pagas'}`} · faltam ${din(a.total - a.pago)}`}</p></section>`;
}
// Evolução: quanto guardaram em cada mês e o recado do último que fechou
const nomeCat = id => cat(id).nome;
function meses5(O) { // até 3 que já fecharam, o atual e os próximos
  const F = Jogo.fechados(D(), O, hoje()).slice(-3).map(x => ({ m: x.m, v: x.guardou, real: true })), m = mesAtual(), a = Jogo.economia(D(), O, m, hoje()), r = a.prevIn ? [...F, { m, v: a.prev }] : F;
  for (const x of Calc.proximos(D(), occ(Calc.somaMes(m, 5)), hoje(), 5)) if (r.length < 5) r.push({ m: x.m, v: x.dif });
  return r;
}
const barrasMes = l => { const mx = Math.max(1, ...l.map(x => Math.abs(x.v))); return h`<div class="evo" role="img" aria-label="${l.map(x => `${nomeMes(x.m)}: ${reais(x.v)}${x.real ? '' : ' previsto'}`).join('; ')}">${l.map(x => h`<div class="${!x.real && 'prev'} ${x.v < 0 && 'ruim'}"><b class="num">${curto(x.v)}</b><i style="height:${Math.max(4, Math.round(Math.abs(x.v) / mx * 64))}px"></i><span>${mesCurto(x.m)}</span></div>`)}</div>`; };
function recado(O) {
  const r = Jogo.recado(D(), O, hoje(), din, nomeCat); if (r) return r;
  const p = meses5(O)[0]; if (!p) return null;
  return { bom: p.v > 0, onde: '', t: p.v > 0 ? `Se seguirem o combinado, ${nomeMes(p.m)} fecha com ${din(p.v)} guardados. Vai ser o primeiro mês de vocês economizando por aqui!` : `Pelo previsto, ${nomeMes(p.m)} fecha com ${din(-p.v)} a menos. Ainda dá tempo de cortar algo.` };
}
function evolucao(O) {
  const r = recado(O), l = meses5(O); if (!r || !l.length) return ''; const p = Jogo.placar(D(), O, hoje());
  return h`<section class="faixa evolu"><div class="linha2"><h2><span class="ti">${ic('grafico')}</span>Evolução</h2><a class="lk" href="#conquistas">${ic('trofeu')}${p.total} pontos</a></div><p>${r.t}</p>${barrasMes(l)}<p class="mut leg">Quanto sobra em cada mês. As mais apagadas são previsão.</p></section>`;
}
T.conquistas = () => {
  const O = occ(), p = Jogo.placar(D(), O, hoje()), r = recado(O), l = meses5(O), m0 = mesAtual(), ds = p.desafios.filter(d => d.m === m0 || (d.passou && d.castigo > 0 && !d.quitado));
  const ganhas = Jogo.MEDALHAS.filter(x => p.quando[x.id]), faltam = Jogo.MEDALHAS.filter(x => !p.quando[x.id]);
  const med = (x, on) => h`<li class="${on && 'on'}"><span class="ic">${ic(x.icone)}</span><b>${x.nome}</b><small>${on ? Maiu(nomeMes(p.quando[x.id])) : x.como}</small></li>`;
  return h`${topo('Conquistas', 'mais')}<div class="corpo meio">
  <div class="faixa nivel"><span class="ic">${ic('trofeu')}</span><div><h2>${p.nome}</h2><p class="mut">Nível ${p.nivel} · ${p.total} pontos</p>${barrinha(p.ate ? (p.total - p.de) / (p.ate - p.de) * 100 : 100)}<p class="mut leg">${p.ate ? `Faltam ${p.ate - p.total} pontos para ${p.prox}` : 'Vocês chegaram ao último nível'}</p></div></div>
  ${r && secao('Evolução', h`<p>${r.t}</p>${r.onde && h`<p class="mut" style="margin-top:6px">${r.onde}</p>`}${barrasMes(l)}`, h`<a class="lk" href="#relatorios">Relatórios</a>`)}
  ${secao('Desafios', ds.length ? lista(ds.map(linhaDesafio)) : h`<p class="nada">Combinem um limite por mês, como cigarro ou comer fora. Quem passar paga um castigo, que pode ir para uma meta.</p>`, add('desafio', 'Desafio'))}
  ${ganhas.length > 0 && secao(`Conquistas de vocês (${ganhas.length})`, h`<ul class="medalhas">${ganhas.map(x => med(x, 1))}</ul>`)}
  ${secao('Para conquistar', h`<ul class="medalhas">${faltam.map(x => med(x))}</ul>`)}
  <details style="margin-top:14px"><summary>${ic('baixo')}De onde vêm os pontos</summary>${p.pontos.length ? lista([...p.pontos].reverse().map(x => h`<li><div class="li" style="min-height:48px"><span class="tx">${x.t}<small>${Maiu(nomeMes(x.m))}</small></span><span class="num ${x.p < 0 ? 'neg' : 'pos'}">${x.p > 0 ? '+' : ''}${x.p}</span></div></li>`)) : h`<p class="nada">Os primeiros pontos chegam quando o mês fechar com dinheiro sobrando.</p>`}</details></div>`;
};
function linhaDesafio(d) {
  const meta = d.meta && D().meta[d.meta], n = `${cat(d.cat).nome}${d.quem ? ', ' + nomeP(d.quem) : ''}`, sub = d.passou ? `Passou ${din(d.g - d.v)}${d.castigo > 0 ? `. Castigo: ${din(d.castigo)}${meta ? ' para ' + meta.nome : ''}` : ''}` : `${din(d.g)} de ${din(d.v)} · ainda pode ${din(d.v - d.g)}`;
  return h`<li><div class="li"><button class="toque" data-a="folha" data-f="desafio" data-id="${d.id}"><span class="ic">${ic(d.passou ? 'alerta' : 'alvo')}</span><span class="tx"><b>${n}${d.m !== mesAtual() && ` em ${nomeMes(d.m)}`}</b>${barrinha(d.g / d.v * 100, d.passou)}<small class="${d.passou && 'neg'}">${sub}</small></span></button>${d.passou && d.castigo > 0 && (d.quitado ? h`<small class="pos">pago</small>` : h`<button class="bt" data-a="castigo" data-id="${d.id}" data-m="${d.m}">Já separei</button>`)}</div></li>`;
}
// Cada período da lista abre e fecha; o aparelho lembra. De início, só o primeiro fica aberto.
const aberto = (k, i) => (guarda.ler('grupos') || {})[k] ?? i === 0;

// A pagar: todas as contas dos próximos pagamentos, juntas e separadas por dia
const linhaPagar = (nome, sub, v, bt, abre, edita) => h`<li><div class="li pg"><button class="toque" ${cru(abre)}><span class="tx"><b>${nome}</b>${sub && h`<small class="${/não pode atrasar|^atrasada/.test(sub) && 'neg'}">${sub}</small>`}</span>${!edita && h`<span class="num">${din(v)}</span>`}</button>${edita && h`<button class="num vale" ${cru(edita)} aria-label="Mudar o valor de ${nome}, ${din(v)}">${din(v)}</button>`}${bt}</div></li>`;
function aPagar(venceu) {
  const ds = diasPagar(), com = ds.length > 0, l = (com ? periodos(3) : Calc.periodos(D(), occ(Calc.somaMes(mesAtual(), 2)), hoje(), ['1'], 2)).filter(p => p.itens.some(x => x.v < 0));
  if (!l.length) return secao(tit('calendario', 'A pagar'), h`<p class="nada">Nenhuma conta à frente. As contas fixas que vocês cadastrarem aparecem aqui.</p>`, h`<button class="lk" data-a="fixa">${ic('plus')}Conta fixa</button>`);
  const ruim = com && l.find(p => p.menor < 0), n = semDia().length;
  return secao(tit('calendario', 'A pagar'), h`${ruim && avisoP(ruim)}${n > 0 && com && h`<a class="lk" href="#pagar">${n === 1 ? '1 conta sem dia definido' : `${n} contas sem dia definido`}${ic('dir')}</a>`}
  ${l.map((p, gi) => {
    const ab = aberto(p.prox, gi), qt = p.itens.filter(x => x.v < 0 && x.o?.rep?.k !== 's').length + semanais(p).length;
    const ct = p.itens.filter(x => x.v < 0 && x.o?.rep?.k !== 's').sort((a, b) => !!b.o?.forte - !!a.o?.forte || (a.d < b.d ? -1 : a.d > b.d ? 1 : a.v - b.v)); // as que não podem atrasar vêm primeiro
    return h`<h3 class="grupo"><button id="gr-${p.prox}" data-a="grupo" data-k="${p.prox}" data-on="${ab ? 1 : ''}" aria-expanded="${ab ? 'true' : 'false'}">${ic('baixo')}<span>${com && p.recebe ? Maiu(quando(p.de)) : `Até ${dm(p.ate)}`}<small>${qt === 1 ? '1 item' : `${qt} itens`}</small></span><b class="num">${din(p.sai)}</b></button></h3>
    ${ab && lista([ct.map(x => { if (x.fatura) return linhaPagar('Fatura ' + D().cartao[x.fatura.card].nome, 'vence ' + dm(x.fatura.vence), x.fatura.falta, h`<button class="bt" data-a="folha" data-f="fatura" data-id="${x.fatura.card}" data-m="${x.fatura.inv}">Paguei</button>`, `data-a="verfatura" data-id="${esc(x.fatura.card)}" data-m="${esc(x.fatura.inv)}"`);
      const o = x.o, parc = o.rep?.k === 'p' && `${(o.rep.off || 0) + o.i + 1} de ${o.rep.tot || o.rep.n}`, ve = Calc.vencimento(o), sub = [ve < hoje() ? 'atrasada, ' + dm(ve) : o.venc ? 'vence ' + dm(ve) : o.d !== p.de && dm(o.d), o.forte && 'não pode atrasar', parc, o.varia && 'valor varia', o.quem && nomeP(o.quem)].filter(Boolean).join(' · ');
      return linhaPagar(o.desc || cat(o.cat).nome, sub, o.v, o.auto ? h`<small class="mut">automático</small>` : h`<button class="bt" id="pg-${o.chave}" data-a="pago" data-id="${o.id}" data-i="${o.i}" aria-label="Paguei ${o.desc || cat(o.cat).nome}">Paguei</button>`, `data-a="lanc" data-id="${esc(o.id)}" data-i="${o.i}"`, `data-a="folha" data-f="valor" data-id="${esc(o.id)}" data-i="${o.i}"`); }),
      semanais(p).map(linhaSemanal)])}
    ${com && p.recebe && h`<p class="mut fecho">${p.entra > 0 && h`Recebem ${din(p.entra)} · `}${p.sobra >= 0 ? 'sobram' : 'faltam'} <b class="num ${p.sobra < 0 ? 'neg' : 'pos'}">${din(Math.abs(p.sobra))}</b></p>`}`;
  })}
  ${venceu.length > 1 && h`<div class="bts"><button class="bt forte larga" data-a="oktudo">Dar ok nos ${venceu.length} até hoje</button></div>`}`, com ? h`<a class="lk" href="#pagar">Por período</a>` : h`<button class="lk" data-a="pendentes">Ver tudo</button>`);
}
const aReceber = () => { const l = occ(Calc.mesDe(Calc.somaDia(hoje(), 14))).filter(o => o.t === 'in' && !o.pago && o.d <= Calc.somaDia(hoje(), 14)).reverse(); return l.length > 0 && secao(tit('sobe', 'A receber'), lista(l.map(o => linha(o, { data: true }))), '', 't1'); };

// Início
// Datas especiais: lembra do presente e da festa, e já coloca o gasto no pagamento certo
const planejado = d => (D().config.datas?.plano?.[Festas.chave(d)] || []).map(id => D().lanc[id]).filter(Boolean);
const quantoFalta = d => d.falta === 0 ? 'é hoje!' : d.falta === 1 ? 'é amanhã' : `em ${d.falta} dias, ${dm(d.quando)}`;
function linhaData(d, menu) {
  const pl = planejado(d), v = pl.reduce((t, l) => t + l.v, 0);
  return h`<li><div class="li"><button class="toque" data-a="folha" data-f="${menu && d.tipo !== 'feriado' ? 'data' : 'planejar'}" data-id="${d.id}"><span class="ic">${ic(d.tipo === 'casamento' ? 'coracao' : d.tipo === 'niver' ? 'bolo' : 'presente')}</span><span class="tx"><b>${Festas.titulo(d)}</b><small>${Maiu(quantoFalta(d))}${v > 0 && ` · planejado ${din(v)}`}</small></span></button><button class="bt" data-a="folha" data-f="planejar" data-id="${d.id}">${v > 0 ? 'Mudar' : 'Planejar'}</button></div></li>`;
}
const vemAi = () => { const l = Festas.vemAi(D().config.datas, hoje()).slice(0, 3); return l.length > 0 && secao(tit('presente', 'Vem aí'), lista(l.map(d => linhaData(d))), h`<a class="lk" href="#datas">Ver tudo</a>`, 't2'); };
T.datas = () => { const l = Festas.proximas(D().config.datas?.l, hoje()), f = Festas.comFeriados(hoje()).sort((a, b) => a.falta - b.falta);
  return h`${topo('Datas especiais', 'mais')}<div class="corpo meio">${secao('Da família', l.length ? lista(l.map(d => linhaData(d, 1))) : h`<p class="nada">Anote os aniversários e o dia do casamento. O Juntin enfeita a tela no dia e lembra vocês do presente antes.</p>`, add('data', 'Data'))}${secao('Festas do ano', lista(f.map(d => linhaData(d, 1))))}</div>`; };
// Setas do topo: passa os meses sem sair do início. Para frente é previsão; para trás, como fechou.
function cenario(O) {
  const n = S.cen || 0, a = mesAtual(), m = Calc.somaMes(a, n), prim = O.length ? Calc.mesDe(O[O.length - 1].d) : a, r = { n, m, ini: m <= prim, fim: n >= 12 };
  if (n > 0) { const x = Calc.proximos(D(), occ(m), hoje(), n)[n - 1]; Object.assign(r, { t: `Fim de ${nomeMes(m)}, devem ter`, v: x.ter, entra: x.entra, sai: x.sai }); }
  if (n < 0) { const e = Jogo.economia(D(), O, m, hoje()); Object.assign(r, { t: `Fim de ${nomeMes(m)}, tinham`, v: Calc.total(D(), Calc.saldos(D(), O, Calc.fimMes(m), false)), entra: e.entrou, sai: e.saiu }); }
  return r;
}
T.inicio = () => {
  const O = occ(), m = mesAtual(), temConta = contas().length > 0, p = Calc.previsao(D(), O, m, hoje()), r = Calc.mes(D(), O, m);
  const fim = Calc.fimMes(m), tema = document.documentElement.dataset.tema, cen = cenario(O), fest = !cen.n && Festas.hoje(D().config.datas?.l, hoje());
  const conf = O.filter(o => o.conf && o.i === 0), venceu = aVencer(O), F = Calc.faturas(D(), O), ac = Calc.acertos(D(), O, hoje());
  const orc = Object.entries(D().orcamento).map(([id, x]) => ({ id, v: x.v, g: r.cat[id] || 0 })).sort((a, b) => b.g / b.v - a.g / a.v);
  const metas = Object.entries(D().meta).filter(x => !x[1].feito && !x[1].quem).sort((a, b) => a[1].alvo - b[1].alvo), compras = Object.values(D().compra).filter(c => !c.ok).length, max = Math.max(r.entrou, r.saiu, 1);
  const cs = Object.entries(r.cat).sort((a, b) => b[1] - a[1]).slice(0, 4);
  return h`<header class="topo casa"><div class="meio"><div class="barra"><span>${cru(LOGO)}</span>${temConta && h`<div class="cen"><button class="ib" data-a="cen" data-n="-1" aria-label="Mês anterior" ${cru(cen.ini ? 'disabled' : '')}>${ic('esq')}</button><b aria-live="polite">${Maiu(mesCurto(cen.m))}</b><button class="ib" data-a="cen" data-n="1" aria-label="Próximo mês" ${cru(cen.fim ? 'disabled' : '')}>${ic('dir')}</button></div>`}<a class="eu" href="#perfil" aria-label="Meu perfil">${bola(eu())}</a></div>
  <div class="tem">${fest && h`<p class="fest">${fest.t}</p>`}<div class="tit1"><h1 style="font:600 17px/1.3 var(--fb)">${cen.n ? cen.t : `${Loja.eu.casa}, vocês têm hoje`}</h1><button class="ib" data-a="olho" aria-label="${S.oculto ? 'Mostrar valores' : 'Esconder valores'}">${ic(S.oculto ? 'olhof' : 'olho')}</button></div><b class="${cen.n && 'cena'}">${din(cen.n ? cen.v : p.hoje)}</b>
  ${cen.n ? h`<p class="cenl"><span>Entram ${din(cen.entra)}</span><span>Saem ${din(cen.sai)}</span></p><button class="sobra" data-a="cen" data-n="0">Voltar para hoje</button>` : temConta && h`<button class="sobra" data-a="folha" data-f="previsao">Deve sobrar ${din(p.sobra)} até ${dm(fim)}${ic('dir')}</button>`}</div><div class="cenaarte">${cru(arte(tema))}${fest && cru(Festas.arte(fest.id))}</div></div></header>
  <div class="corpo meio"><div class="verbos"><button data-a="novo" data-t="out">${ic('desce')}Gastei</button><button data-a="novo" data-t="in">${ic('sobe')}Recebi</button><button data-a="novo" data-t="tr">${ic('troca')}Transferi</button></div>
  ${!Loja.demo && !guarda.ler('sem-passos') && primeirosPassos()}
  ${Loja.avisos && !Loja.demo && S.avisos === 'desligado' && !guarda.ler('sem-avisos') && h`<div class="faixa"><b>Quer que eu te lembre?</b><p class="mut">Eu aviso quando uma conta estiver perto de vencer e pergunto dos gastos do dia.</p><div class="bts"><button class="bt forte" data-a="avligar">${ic('sino')}Ligar avisos</button><button class="bt" data-a="avdepois">Agora não</button></div></div>`}
  ${temConta && jaPago(O)}
  ${temConta && evolucao(O)}
  ${temConta && vemAi()}
  <div class="duas">
  ${temConta && urgentes()}
  ${temConta && aPagar(venceu)}
  ${temConta && aReceber()}
  ${vales().length > 0 && secao(tit('comida', 'Vouchers'), lista(vales().map(c => linhaVale({ ...c, gasto: gastoVale(c.id) }, Calc.saldos(D(), O, null, false)[c.id]))), '', 't2')}
  ${conf.length > 0 && secao(conf.length > 1 ? `${conf.length} para conferir` : '1 para conferir', h`${lista(conf.slice(0, 5).map(o => linha(o, { data: true, conf: true })))}`, conf.length > 1 && h`<button class="lk" data-a="conferido">Está tudo certo</button>`, 'inteira')}
  ${temConta && Object.values(D().lanc).some(l => l.rep) && secao(tit('rende', 'Próximos meses'), lista(Calc.proximos(D(), occ(Calc.somaMes(m, 3)), hoje(), 3).map(linhaPrev)), h`<a class="lk" href="#previsao">Ver tudo</a>`, 't3')}
  ${(r.entrou > 0 || r.saiu > 0) && secao(Maiu(MESES[m.slice(5) - 1]), h`<div class="par2"><div><span>Entrou</span><b class="num">${din(r.entrou)}</b>${barrinha(r.entrou / max * 100)}</div><div><span>Saiu</span><b class="num">${din(r.saiu)}</b>${barrinha(r.saiu / max * 100, 1)}</div></div>
    ${r.valeIn + r.valeOut > 0 && h`<p class="mut" style="font-size:14px;margin-top:8px">Com o voucher: ${din(r.valeIn)} de entrada e ${din(r.valeOut)} de gasto.</p>`}${lista(cs.map(([id, v]) => h`<li><button class="li" style="text-align:left" data-a="vercat" data-id="${id}"><span class="ic">${ic(cat(id).icone)}</span><span class="tx"><b>${cat(id).nome}</b></span><span class="num">${din(v)}</span></button></li>`))}`, h`<a class="lk" href="#relatorios">Relatórios</a>`)}
  ${cartoes().length > 0 && secao('Cartões', lista(cartoes().map(c => { const x = Calc.fatura(D(), F, c.id, Calc.abertaDe(D(), c.id, hoje()), hoje()); return h`<li><button class="li" style="text-align:left" data-a="verfatura" data-id="${c.id}" data-m="${x.inv}"><span class="ic" style="background:${cor(c.cor)};color:var(--cc)">${ic('cartao')}</span><span class="tx"><b>${c.nome}</b><small>Fatura aberta, fecha ${dm(x.fecha)}</small></span><span class="num">${din(x.falta)}</span></button></li>`; })))}
  ${orc.length > 0 && secao('Orçamento', lista(orc.slice(0, 3).map(linhaOrc)), h`<a class="lk" href="#orcamento">Ver tudo</a>`)}
  ${noRadar().length > 0 && secao(tit('divida', 'Dívidas no radar'), h`<a class="li" style="text-decoration:none;color:inherit" href="#dividas"><span class="ic">${ic('divida')}</span><span class="tx"><b class="num">${din(somaFalta(noRadar()))}</b><small>Fora do orçamento. Só sai do saldo com o ok de vocês.</small></span>${ic('dir')}</a>`, '', 't2')}
  ${ac.length > 0 && secao('Entre vocês', lista(ac.map(linhaAcerto)))}
  ${metas.length > 0 && secao(tit('coracao', 'Lista de desejos'), lista(metas.slice(0, 3).map(linhaMeta)), h`<a class="lk" href="#metas">Ver tudo</a>`, 't1')}
  ${compras > 0 && secao('Lista de compras', h`<a class="li" style="text-decoration:none;color:inherit" href="#compras"><span class="ic">${ic('sacola')}</span><span class="tx"><b>${compras === 1 ? 'Falta 1 item' : `Faltam ${compras} itens`}</b><small>Abrir a lista</small></span>${ic('dir')}</a>`)}
  </div></div>`;
};
function primeirosPassos() {
  const fixo = Object.values(D().lanc).some(l => l.t === 'out' && l.rep && l.rep.k !== 'p');
  const p = [
    [contas().length > 0, 'Diga quanto vocês têm hoje', 'Cadastre a primeira conta com o saldo', 'conta'],
    [diasPagar().length > 0, 'Em que dias vocês recebem?', 'As contas ficam separadas por pagamento', 'diaspagar'],
    [Object.values(D().lanc).some(l => l.t === 'in' && l.rep), 'Anote os salários', 'Quanto entra e em que dia', 'salario'],
    [fixo, 'Anote uma conta fixa', 'Aluguel, luz, internet: repete sozinho', 'fixa'],
    [cartoes().length > 0, 'Cadastre um cartão', 'Só se vocês usam', 'cartao'],
    [pessoas().length > 1, 'Chame quem mora com você', 'Cada um entra com a própria senha', 'pessoa'],
  ];
  if (p.every(x => x[0] || x[3] === 'cartao')) return ''; // cartão é opcional: não segura o cartaz na tela
  return secao('Para começar', h`<ul class="lista passos">${p.map(([ok, t, s, f]) => h`<li class="${ok && 'ok'}"><button class="li" style="text-align:left" data-a="${['fixa', 'salario'].includes(f) ? f : 'folha'}" data-f="${f}"><span class="ic">${ic(ok ? 'ok' : 'plus')}</span><span class="tx"><b>${t}</b><small>${ok ? 'Feito' : s}</small></span></button></li>`)}</ul><div class="bts"><button class="bt forte" data-a="tour">Ver o passo a passo</button><button class="bt" data-a="exemplo">Passear por um exemplo</button><button class="bt" data-a="sempassos">Não mostrar mais</button></div>`);
}

// Extrato
function filtrados() {
  const b = Importar.limpa(S.busca);
  return occ().filter(o => {
    if (S.filtro === 'falta') { if (Calc.feito(o) || o.card || o.t === 'ac' || (o.d > Calc.fimMes(S.mes))) return false; if (Calc.mesDe(o.d) !== S.mes && S.mes !== mesAtual()) return false; }
    else if (!S.tudo && Calc.mesDe(o.d) !== S.mes) return false;
    if (S.tudo && o.d > Calc.fimMes(S.mes > mesAtual() ? S.mes : mesAtual())) return false;
    if (S.filtro === 'out' && o.t !== 'out' || S.filtro === 'in' && o.t !== 'in' || S.filtro === 'card' && !o.card) return false;
    if (S.filtro.startsWith('cat:') && o.cat !== S.filtro.slice(4)) return false;
    if (S.filtro.startsWith('acc:') && !Calc.efeito(o).some(e => e[0] === S.filtro.slice(4))) return false;
    if (S.quem === 'casa' ? o.quem || !['out', 'in'].includes(o.t) : S.quem && !(Calc.dividido(o) ? o.div.some(x => x.p === S.quem) : o.quem === S.quem)) return false;
    return !b || Importar.limpa([o.desc, o.nota, o.cat && cat(o.cat).nome, semR(o.v)].join(' ')).includes(b);
  });
}
T.extrato = () => {
  const f = [['tudo', 'Tudo'], ['out', 'Gastos'], ['in', 'Recebidos'], ['falta', 'Falta pagar ou receber'], ['card', 'No cartão']];
  const extra = S.filtro.startsWith('cat:') ? cat(S.filtro.slice(4)).nome : S.filtro.startsWith('acc:') ? nomeC(S.filtro.slice(4)) : '';
  return h`${topo('Extrato', null, navMes())}<div class="corpo meio">
  <label class="busca">${ic('busca')}<span class="so-leitor">Buscar</span><input id="busca" type="search" placeholder="Buscar por nome, categoria ou valor" value="${S.busca}"></label>
  <div class="fichas">${extra && h`<button class="ficha" aria-pressed="true" data-a="filtro" data-v="tudo">${extra}${ic('x')}</button>`}${f.map(([v, t]) => h`<button class="ficha" id="fi-${v}" data-a="filtro" data-v="${v}" aria-pressed="${String(S.filtro === v)}">${t}</button>`)}${pessoas().length > 1 && [{ id: 'casa', nome: 'Da casa' }, ...pessoas()].map(p => h`<button class="ficha" id="fq-${p.id}" data-a="quem" data-v="${p.id}" aria-pressed="${String(S.quem === p.id)}">${p.nome}</button>`)}</div>
  <div id="achados">${T.achados()}</div></div>`;
};
T.achados = () => {
  const l = filtrados(), corte = l.slice(0, S.mostrar);
  const ent = l.reduce((t, o) => t + (o.t === 'in' ? o.v : 0), 0), sai = l.reduce((t, o) => t + (o.t === 'out' ? o.v : 0), 0);
  if (!l.length) return h`<p class="nada" style="padding-top:28px">${S.busca || S.filtro !== 'tudo' || S.quem ? 'Nada encontrado com esse filtro.' : `Nenhum lançamento em ${nomeMes(S.mes)}.`}</p>${S.busca && !S.tudo ? h`<button class="bt" data-a="buscatudo">Buscar em todos os meses</button>` : h`<button class="bt forte" data-a="novo" data-t="out">Lançar agora</button>`}`;
  let dia = '';
  return h`<p class="mut" style="padding-top:10px">${ent > 0 && h`Entrou <b class="num">${din(ent)}</b>`}${ent > 0 && sai > 0 && ' · '}${sai > 0 && h`Saiu <b class="num">${din(sai)}</b>`}${S.tudo && h` · <button class="lk" data-a="buscatudo">Voltar para ${nomeMes(S.mes)}</button>`}</p>
  <ul class="lista">${corte.map(o => { const x = o.d !== dia && h`<li class="dia">${Maiu(quando(o.d))}</li>`; dia = o.d; return h`${x}${linha(o)}`; })}</ul>${l.length > corte.length && h`<button class="bt larga" data-a="maisitens">Mostrar mais ${l.length - corte.length}</button>`}`;
};

// Carteira
T.carteira = () => {
  const O = occ(), s = Calc.saldos(D(), O, null, false), F = Calc.faturas(D(), O), cs = contas(c => c.tipo !== 'invest'), iv = contas(c => c.tipo === 'invest'), dv = Object.entries(D().divida);
  const conta = c => h`<li><button class="li" style="text-align:left" data-a="folha" data-f="verconta" data-id="${c.id}"><span class="ic" style="background:${cor(c.cor)};color:var(--cc)">${ic(TIPO_CONTA[c.tipo]?.[1] || 'banco')}</span><span class="tx"><b>${c.nome}</b><small>${c.tipo === 'invest' ? h`Rendeu ${din(rendeu(c.id))}` : (TIPO_CONTA[c.tipo]?.[0] || '') + (c.fora ? ' · fora do total' : '')}</small></span><span class="num ${s[c.id] < 0 && 'neg'}">${din(s[c.id])}</span></button></li>`;
  return h`${topo('Carteira')}<div class="corpo meio">
  ${secao('Contas', cs.length ? h`${lista(cs.map(conta))}<p class="mut">Total do dia a dia: <b class="num">${din(Calc.total(D(), s))}</b></p>` : h`<p class="nada">Banco, poupança, dinheiro na carteira: cadastre com o saldo de hoje.</p>`, add('conta', 'Conta'))}
  ${secao('Cartões', cartoes().length ? h`<div class="cartoes">${cartoes().map(c => { const inv = Calc.abertaDe(D(), c.id, hoje()), x = Calc.fatura(D(), F, c.id, inv, hoje()), u = Calc.limiteUsado(D(), O, c.id, hoje()); return h`<button class="cartao" style="background:${cor(c.cor)};text-align:left" data-a="verfatura" data-id="${c.id}" data-m="${inv}"><b>${c.nome}</b><span class="chip"></span><small>Fatura de ${nomeMes(inv)}</small><span class="v num">${din(x.falta)}</span>${c.limite > 0 && h`${barrinha(u / c.limite * 100)}<small>${u > c.limite ? `Passou ${din(u - c.limite)} do limite` : `Livre: ${din(c.limite - u)}`}</small>`}</button>`; })}</div>` : h`<p class="nada">Com o cartão cadastrado, cada compra já cai na fatura certa.</p>`, add('cartao', 'Cartão'))}
  <div class="duas">${secao('Investimentos', iv.length ? lista(iv.map(conta)) : h`<p class="nada">Anote quanto aplicou e atualize o valor quando quiser.</p>`, add('conta', 'Investimento', { tipo: 'invest' }))}
  ${secao('Dívidas e empréstimos', dv.length ? lista(dv.map(linhaDivida)) : h`<p class="nada">Financiamento, dinheiro emprestado com alguém ou que alguém deve a vocês.</p>`, dv.length ? h`<a class="lk" href="#dividas">Ver tudo</a>` : add('divida', 'Dívida'))}</div></div>`;
};
function linhaDivida([id, d]) {
  const f = Calc.dividaFalta(D(), occ(), id), pr = proximaParcela(id);
  return h`<li><button class="li" style="text-align:left" data-a="folha" data-f="divida" data-id="${id}"><span class="ic">${ic(d.dir === 'devo' ? 'divida' : 'acerto')}</span><span class="tx"><b>${d.nome}</b><small>${[d.quem && d.quem !== d.nome && (d.dir === 'devo' ? `Para ${d.quem}` : `De ${d.quem}`), f <= 0 ? 'quitado' : pr && `próxima ${dm(pr)}`].filter(Boolean).join(' · ')}</small>${barrinha(d.total ? (d.total - f) / d.total * 100 : 0)}</span><span class="num">${din(f)}</span></button></li>`;
}
const proximaParcela = id => Object.entries(D().lanc).filter(([, l]) => l.divida === id && l.rep).flatMap(([k]) => Calc.abrir({ ...D(), lanc: { [k]: D().lanc[k] } }, '2099-12')).filter(o => !o.pago).map(o => o.d).sort()[0];
// Dívida no radar: anotada, sem parcelas. Fica fora do orçamento e da previsão até alguém dar o ok em um pagamento.
const temParcela = id => Object.values(D().lanc).some(l => l.divida === id && l.rep);
const noRadar = () => Object.entries(D().divida).filter(([id, d]) => d.dir === 'devo' && !temParcela(id) && Calc.dividaFalta(D(), occ(), id) > 0);
const somaFalta = l => l.reduce((t, [id]) => t + Calc.dividaFalta(D(), occ(), id), 0);
function linhaRadar([id, d]) {
  const f = Calc.dividaFalta(D(), occ(), id), pg = d.total - f;
  return h`<li><div class="li"><button class="toque" data-a="folha" data-f="divida" data-id="${id}"><span class="ic">${ic('divida')}</span><span class="tx"><b>${d.nome}</b><small><b class="num" style="display:inline;color:var(--ink)">${din(f)}</b>${d.quem && d.quem !== d.nome && ` · para ${d.quem}`}</small>${pg > 0 && barrinha(pg / d.total * 100)}</span></button><button class="bt" data-a="folha" data-f="pagardivida" data-id="${id}">Paguei</button></div></li>`;
}
T.dividas = () => {
  const todas = Object.entries(D().divida), rad = noRadar(), parc = todas.filter(([id, d]) => d.dir === 'devo' && temParcela(id)), rec = todas.filter(([, d]) => d.dir === 'receber'), fim = todas.filter(([id, d]) => d.dir === 'devo' && !temParcela(id) && !rad.some(r => r[0] === id));
  return h`${topo('Dívidas', 'mais')}<div class="corpo meio">
  ${secao('No radar', h`${rad.length ? h`<p class="mut">Ao todo <b class="num" style="color:var(--ink)">${din(somaFalta(rad))}</b>, fora do orçamento. Só sai do saldo quando vocês tocarem em “Paguei”.</p>${lista(rad.map(linhaRadar))}` : h`<p class="nada">Anote aqui as dívidas que vocês querem acompanhar. Elas não descontam do orçamento: só sai do saldo quando vocês tocarem em “Paguei”.</p>`}`, add('divida', 'Anotar', { modo: 'radar' }))}
  ${secao('Com parcelas', parc.length ? h`<p class="mut">Têm data para pagar, então entram na previsão. Faltam <b class="num" style="color:var(--ink)">${din(somaFalta(parc))}</b>.</p>${lista(parc.map(linhaDivida))}` : h`<p class="nada">Lojas, financiamentos e acordos com data certa.</p>`, add('divida', 'Parcelada', { modo: 'parc' }))}
  ${secao('Devem a vocês', rec.length ? h`<p class="mut">Ao todo <b class="num" style="color:var(--ink)">${din(somaFalta(rec))}</b>.</p>${lista(rec.map(linhaDivida))}` : h`<p class="nada">Emprestou dinheiro para alguém? Anote aqui para não esquecer.</p>`, add('divida', 'Anotar', { dir: 'receber' }))}
  ${fim.length > 0 && secao('Quitadas', lista(fim.map(linhaDivida)))}</div>`;
};
const rendeu = id => Object.values(D().lanc).reduce((t, l) => t + (l.t === 'aj' && l.acc === id ? l.v : 0), 0);

// Fatura
T.fatura = () => {
  const c = D().cartao[S.cartao]; if (!c) return T.carteira();
  const O = occ(S.mes), x = Calc.fatura(D(), Calc.faturas(D(), O), S.cartao, S.mes, hoje()), l = O.filter(o => o.card === S.cartao && o.inv === S.mes), u = Calc.limiteUsado(D(), O, S.cartao, hoje());
  const sit = { paga: ['ok', 'Paga'], atrasada: ['alerta', 'Atrasada'], fechada: ['calendario', 'Fechada, hora de pagar'], aberta: ['calendario', 'Aberta'] }[x.situacao];
  return h`${topo(c.nome, 'carteira', navMes())}<div class="corpo meio"><div class="faixa"><div class="par2"><div><span>${x.pago > 0 && x.falta > 0 ? 'Falta pagar' : 'Fatura'}</span><b class="num">${din(x.situacao === 'paga' ? x.total : x.falta)}</b></div><div><span>Vence</span><b>${dm(x.vence)}</b></div></div>
  <p class="selo ${x.situacao === 'paga' ? 'pos' : x.situacao === 'atrasada' ? 'neg' : ''}" style="margin-top:10px">${ic(sit[0])}${sit[1]} · ${x.fecha > hoje() ? 'fecha' : 'fechou'} ${dm(x.fecha)}</p>${c.limite > 0 && h`${barrinha(u / c.limite * 100)}<p class="mut" style="font-size:15px;margin-top:4px">${u > c.limite ? `Passou ${din(u - c.limite)} do limite de ${din(c.limite)}` : `Limite livre: ${din(c.limite - u)} de ${din(c.limite)}`}</p>`}
  <div class="bts">${x.falta > 0 && h`<button class="bt forte" data-a="folha" data-f="fatura" data-id="${S.cartao}" data-m="${S.mes}">Paguei a fatura</button>`}<button class="bt" data-a="folha" data-f="cartao" data-id="${S.cartao}">${ic('lapis')}Editar cartão</button></div></div>
  ${secao('Compras', l.length ? lista(l.map(o => linha(o, { data: true, semOnde: true }))) : h`<p class="nada">Nenhuma compra nesta fatura.</p>`, h`<button class="lk" data-a="novo" data-t="out" data-acc="c:${S.cartao}">${ic('plus')}Compra</button>`)}</div>`;
};

// Mais
T.mais = () => {
  const b = (href, i, t, s) => h`<a class="bloco" href="#${href}">${ic(i)}<b>${t}</b><small>${s}</small></a>`;
  return h`${topo('Mais')}<div class="corpo meio"><a class="faixa perfilc" href="#perfil">${bola(eu())}<span class="tx"><b>${nomeP(eu())}</b><small>Meu perfil: foto, cor e senha</small></span>${ic('dir')}</a>${secao('No dia a dia', h`<div class="blocos">${b('compras', 'sacola', 'Lista de compras', 'Todo mundo vê')}${b('pagar', 'calendario', 'Dias de pagar', 'O que pagar em cada um')}${b('previsao', 'rende', 'Previsão', 'Como vai estar cada mês')}${b('orcamento', 'cofre', 'Orçamento', 'Limite por categoria')}${b('dividas', 'dinheiro', 'Dívidas', 'No radar e parcelas')}${b('metas', 'alvo', 'Listas de desejos', 'Da casa e de cada um')}${b('datas', 'presente', 'Datas especiais', 'Presentes e festas')}${b('conquistas', 'trofeu', 'Conquistas', 'Pontos e desafios')}${b('acertos', 'acerto', 'Entre vocês', 'Gastos divididos')}${b('mesadas', 'poup', 'Mesadas', 'Um valor por mês')}${b('relatorios', 'grafico', 'Relatórios', 'Para onde foi')}</div>`)}
  ${secao('Do seu jeito', h`<div class="blocos">${b('temas', 'paleta', 'Tema', TEMAS[document.documentElement.dataset.tema].nome)}${Loja.avisos && !Loja.demo && b('avisos', 'sino', 'Avisos', S.avisos === 'ligado' ? 'Ligados aqui' : 'Desligados aqui')}${b('pessoas', 'pessoas', 'Pessoas', pessoas().map(p => p.nome).join(', '))}${b('categorias', 'outros', 'Categorias', 'Criar as suas')}${b('importar', 'subir', 'Trazer extrato', 'Do banco ou colado')}${b('holerite', 'nota', 'Holerite', 'Foto ou PDF')}${b('baixar', 'baixar', 'Baixar', 'Planilha e cópia')}${b('muse', 'raio', 'Muse', 'Ele lança por você')}${b('ajuda', 'ajuda', 'Ajuda', 'Como funciona')}</div>`)}
  ${Loja.eu.dono && !Loja.demo && secao(tit('casa', 'Chamar outra família'), h`<p class="mut">Um parente gostou do app? Ele cria a casa dele, com a própria senha. Uma família não vê os dados da outra.</p><div class="bts"><button class="bt" data-a="familia">${ic('link')}Criar link</button></div>`, '', 't3')}
  ${podeInstalar() && h`<div class="bts"><button class="bt forte larga" data-a="instalar">${ic('baixar')}Baixar no celular</button></div>`}
  ${!Loja.demo && h`<div class="bts" style="padding:14px 0"><button class="bt" data-a="folha" data-f="senha">${ic('chave')}Trocar senha</button><button class="bt" data-a="sair">${ic('sair')}Sair</button></div>`}</div>`;
};
const vazio = (i, t, p, f, b) => h`<div style="padding:40px 0;max-width:440px"><span class="ic">${ic(i)}</span><h2 style="margin:14px 0 6px">${t}</h2><p class="mut">${p}</p>${f && h`<div class="bts"><button class="bt forte" data-a="folha" data-f="${f}">${b}</button></div>`}</div>`;

T.compras = () => {
  const l = Object.entries(D().compra).sort((a, b) => !!a[1].ok - !!b[1].ok || a[1].em - b[1].em), n = l.filter(x => x[1].ok).length;
  return h`${topo('Lista de compras', 'mais')}<div class="corpo meio"><form data-f="compra" class="busca" style="padding-right:4px">${ic('plus')}<label class="so-leitor" for="novacompra">Item</label><input id="novacompra" name="nome" placeholder="O que falta em casa?" maxlength="80" autocomplete="off" enterkeyhint="done"><button class="bt forte">Pôr</button></form>
  ${l.length ? lista(l.map(([id, c]) => h`<li><div class="li"><label class="lig" style="flex:1;margin:0"><input type="checkbox" id="cp-${id}" data-a="compraok" data-id="${id}" ${cru(c.ok ? 'checked' : '')}><span class="tx"><b style="${c.ok && 'text-decoration:line-through;opacity:.65'}">${c.nome}</b>${pessoas().length > 1 && c.por && h`<small>${nomeP(c.por)} pediu</small>`}</span></label><button class="ib" data-a="compradel" data-id="${id}" aria-label="Tirar ${c.nome}">${ic('x')}</button></div></li>`)) : vazio('sacola', 'A lista está vazia', 'Escreva acima. Quem mora com você vê na hora e pode ir marcando no mercado.')}
  ${n > 0 && h`<div class="faixa"><b>${n === 1 ? '1 item no carrinho' : `${n} itens no carrinho`}</b><p class="mut">Terminou? Lance o valor e os itens marcados saem da lista.</p><div class="bts"><button class="bt forte" data-a="fecharcompra">Terminar compra</button></div></div>`}</div>`;
};

function linhaOrc(x) {
  const p = x.v ? x.g / x.v * 100 : 0, f = x.v - x.g;
  return h`<li><button class="li" style="text-align:left" data-a="folha" data-f="orcamento" data-id="${x.id}"><span class="ic">${ic(cat(x.id).icone)}</span><span class="tx"><b>${cat(x.id).nome}</b>${barrinha(p, p > 100)}<small>${p > 100 ? h`<span class="selo neg">${ic('alerta')}Passou ${din(-f)}</span>` : p >= 80 ? h`<span class="selo av">${ic('alerta')}Só mais ${din(f)}</span>` : h`Ainda pode gastar ${din(f)}`}</small></span><span class="num mut">${din(x.g)}</span></button></li>`;
}
T.orcamento = () => {
  const r = Calc.mes(D(), occ(), S.mes), l = Object.entries(D().orcamento).map(([id, x]) => ({ id, v: x.v, g: r.cat[id] || 0 })).sort((a, b) => b.g / b.v - a.g / a.v), tv = l.reduce((t, x) => t + x.v, 0), tg = l.reduce((t, x) => t + x.g, 0);
  return h`${topo('Orçamento', 'mais', navMes())}<div class="corpo meio">${l.length ? h`<div class="faixa"><div class="par2"><div><span>Combinado por mês</span><b class="num">${din(tv)}</b></div><div><span>Já saiu</span><b class="num">${din(tg)}</b></div></div>${barrinha(tg / tv * 100, tg > tv)}</div>${secao('Por categoria', lista(l.map(linhaOrc)), add('orcamento', 'Categoria'))}` : vazio('cofre', 'Combinem um limite', 'Escolha uma categoria, como mercado, e quanto querem gastar por mês. O app avisa quando estiver chegando perto.', 'orcamento', 'Criar o primeiro limite')}</div>`;
};

const guardado = id => Jogo.naMeta(D(), occ(), id);
// Em que mês o que deve sobrar passa a cobrir o que falta. Conta cada desejo sozinho.
let _doze; const quandoDa = f => { const x = [{ m: mesAtual(), ter: Calc.previsao(D(), occ(), mesAtual(), hoje()).sobra }, ...(_doze ||= doze())].find(x => x.ter >= f); return x && x.m; };
// Listas de desejos: uma da casa e uma de cada pessoa. Marcou, o app pergunta como foi a compra.
// Reserva: quem vai dar de presente avisa os outros, mas o dono da lista não vê nada até receber.
const LINK = /^https?:\/\/([a-z0-9-]+\.)+[a-z]{2,}(:\d+)?([/?#][^\s"<>]*)?$/i, dominio = u => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return ''; } };
function linhaMeta([id, m]) {
  const g = guardado(id), f = m.alvo - g, meu = !m.quem || m.quem === eu(), res = !meu && m.res, caixa = on => h`<input type="checkbox" class="cx" id="mt-${id}" data-a="${on ? 'naocomprei' : 'comprei'}" data-id="${id}" ${cru(on ? 'checked' : '')} aria-label="Comprei: ${m.nome}">`;
  const loja = LINK.test(m.link || '') && h`<a class="lk loja" href="${m.link}" target="_blank" rel="noopener noreferrer">${ic('link')}Ver em ${dominio(m.link)}</a>`;
  if (m.feito) return h`<li><div class="li">${meu ? caixa(1) : bola(m.quem)}<button class="toque" data-a="folha" data-f="meta" data-id="${id}"><span class="tx"><b style="text-decoration:line-through;opacity:.7">${m.nome}</b><small>${m.feito.de ? `Presente de ${nomeP(m.feito.de)}` : m.feito.n > 1 ? `${m.feito.n} vezes de ${din(Math.round(m.feito.v / m.feito.n))}` : din(m.feito.v)} · ${dm(m.feito.d)}</small></span></button></div></li>`;
  let s = f <= 0 ? 'Já têm o valor' : g > 0 ? `Faltam ${din(f)}` : din(m.alvo); const q = meu && f > 0 && !m.data && quandoDa(f);
  if (q) s += q === mesAtual() ? ' · já dá para comprar' : ` · à vista, dá em ${nomeMes(q)}`; else if (meu && f > 0 && !m.data) s += ' · ainda não cabe nos próximos 12 meses';
  if (meu && f > 0 && m.data) { const [a, b] = m.data.split('-').map(Number), [c, d] = hoje().split('-').map(Number), n = (a - c) * 12 + b - d; s += n > 0 ? ` · ${din(Math.ceil(f / n))} por mês até ${mesCurto(m.data)}` : ' · o prazo chegou'; }
  if (res) s += res.p === eu() ? (res.ok ? ' · você já comprou' : ' · você vai dar') : ` · ${nomeP(res.p)} vai dar`;
  const acao = meu ? h`<button class="bt" data-a="folha" data-f="guardar" data-id="${id}">Guardar</button>` : !res ? h`<button class="bt" data-a="reservar" data-id="${id}">${ic('presente')}Vou dar</button>` : res.p === eu() && h`<button class="bt" data-a="folha" data-f="presente" data-id="${id}">${res.ok ? 'Já entreguei' : 'Comprei'}</button>`;
  return h`<li><div class="li">${meu ? caixa() : bola(m.quem)}<button class="toque" data-a="folha" data-f="meta" data-id="${id}"><span class="tx"><b>${m.nome}</b>${g > 0 && barrinha(g / m.alvo * 100)}<small>${s}</small></span></button>${acao}</div>${loja}</li>`;
}
T.metas = () => {
  _doze = null; const ps = pessoas(), de = S.lista ?? '', quem = de && ps.some(p => p.id === de) ? de : '', tds = Object.entries(D().meta).filter(x => (x[1].quem || '') === quem).sort((a, b) => a[1].alvo - b[1].alvo), l = tds.filter(x => !x[1].feito), ok = tds.filter(x => x[1].feito).sort((a, b) => a[1].feito.d < b[1].feito.d ? 1 : -1), outra = quem && quem !== eu();
  const aba = (id, t) => h`<button class="ficha" data-a="lista" data-id="${id}" aria-pressed="${quem === id ? 'true' : 'false'}">${id ? bola(id) : ic('casa')}${t}</button>`;
  return h`${topo('Listas de desejos', 'mais')}<div class="corpo meio"><div class="fichas abas">${aba('', 'Da casa')}${ps.map(p => aba(p.id, p.id === eu() ? 'Minha' : p.nome))}</div>
  ${!outra && l.length > 0 && h`<div class="faixa"><div class="par2"><div><span>Falta juntar para tudo</span><b class="num">${din(l.reduce((t, [id, m]) => t + Math.max(0, m.alvo - guardado(id)), 0))}</b></div><div><span>Já separaram</span><b class="num">${din(l.reduce((t, [id]) => t + guardado(id), 0))}</b></div></div></div>`}
  ${secao(outra ? `O que ${nomeP(quem)} quer` : quem ? 'O que eu quero' : 'Para a casa', l.length ? lista(l.map(linhaMeta)) : h`<p class="nada">${outra ? 'Ainda não tem nada nesta lista.' : tds.length ? 'Compraram tudo da lista!' : quem ? 'Anote o que você quer ganhar ou comprar, com o link da loja. Quem mora com você vê e pode te dar de presente.' : 'Uma viagem, um sofá novo, um conserto. Diga o valor e o app mostra em que mês dá para comprar.'}</p>`, !outra && add('meta', 'Desejo', { quem }))}${ok.length > 0 && secao(`Já ${outra || quem ? 'ganhou ou comprou' : 'compraram'} (${ok.length})`, lista(ok.map(linhaMeta)))}
  <p class="nada">${outra ? `Tocou em “Vou dar”? ${nomeP(quem)} não vê nada no app até você tocar em “Já entreguei”.` : 'Comprou? Marque o quadradinho e diga como foi. O mês previsto conta cada desejo sozinho, com o que deve sobrar depois das contas.'}</p></div>`;
};

const linhaAcerto = a => h`<li><div class="li">${bola(a.de)}<span class="tx"><b>${nomeP(a.de)} deve a ${nomeP(a.para)}</b><small class="num">${din(a.v)}</small></span><button class="bt" data-a="folha" data-f="acerto" data-de="${a.de}" data-para="${a.para}" data-v="${a.v}">Acertar</button></div></li>`;
T.acertos = () => {
  const O = occ(), a = Calc.acertos(D(), O, hoje()), l = O.filter(o => (Calc.dividido(o) || o.t === 'ac') && o.d <= hoje()).slice(0, 15);
  return h`${topo('Entre vocês', 'mais')}<div class="corpo meio">${pessoas().length < 2 ? vazio('acerto', 'Falta mais alguém', 'Cadastre quem mora com você. Aqui aparecem só gastos pessoais que vocês decidirem dividir.', 'pessoa', 'Adicionar pessoa') : h`${secao('Para acertar', a.length ? lista(a.map(linhaAcerto)) : h`<p class="nada">Ninguém deve nada a ninguém. Os gastos da casa são de todos e não entram aqui. Para dividir um gasto pessoal, escolha de quem é e abra “Mais opções”.</p>`)}${l.length > 0 && secao('Gastos divididos', lista(l.map(o => linha(o, { data: true }))))}`}</div>`;
};

T.mesadas = () => {
  const r = Calc.mes(D(), occ(), S.mes), l = Object.entries(D().mesada).filter(([id]) => D().pessoa[id]);
  return h`${topo('Mesadas', 'mais', navMes())}<div class="corpo meio">${l.length ? secao('Neste mês', lista(l.map(([id, m]) => { const g = r.mesada[id] || 0; return h`<li><button class="li" style="text-align:left" data-a="folha" data-f="mesada" data-id="${id}">${bola(id)}<span class="tx"><b>${nomeP(id)}</b>${barrinha(g / m.v * 100, g > m.v)}<small>${g > m.v ? h`<span class="selo neg">${ic('alerta')}Passou ${din(g - m.v)}</span>` : h`Ainda tem ${din(m.v - g)} de ${din(m.v)}`}</small></span></button></li>`; })), add('mesada', 'Mesada')) : vazio('dinheiro', 'Um valor só da pessoa', 'Para um filho, ou para cada um gastar sem dar satisfação. Ao lançar, marque que saiu da mesada.', 'mesada', 'Criar uma mesada')}</div>`;
};

// Dias de pagar
const semDia = () => Object.entries(D().lanc).filter(([, l]) => l.semdia);
const listaSemDia = () => semDia().length > 0 && secao(`${semDia().length === 1 ? 'Falta' : 'Faltam'} definir o dia`, h`<p class="mut">Por enquanto entraram no próximo pagamento.</p>${lista(semDia().map(([id, l]) => h`<li><div class="li"><span class="ic">${ic(cat(l.cat).icone)}</span><span class="tx"><b>${l.desc || cat(l.cat).nome}</b><small class="num">${din(l.v)}</small></span><button class="bt" data-a="folha" data-f="definir" data-id="${id}">Definir</button></div></li>`))}`);
const intervalo = p => p.de === hoje() && !p.recebe ? `Até ${dm(p.ate)}` : `${dm(p.de)} a ${dm(p.ate)}`;
const avisoP = p => p.menor < 0 ? h`<p class="alerta">${ic('alerta')}<span><b>${p.recebe ? 'As contas passam do que vocês têm' : 'O dinheiro não chega até lá'}.</b> Faltam ${din(-p.menor)}, e vocês só recebem de novo em ${dm(p.prox)}.</span></p>`
  : p.sai > p.entra && p.recebe ? h`<p class="mut" style="font-size:14px;margin-top:8px">Usa ${din(p.sai - p.entra)} do que sobrou do período anterior.</p>` : '';
T.pagar = () => {
  const ds = diasPagar(), l = periodos(5);
  if (!ds.length) return h`${topo('Dias de pagar', 'mais')}<div class="corpo meio">${vazio('calendario', 'Em que dias vocês recebem?', 'Escolha os dias, como o 5º dia útil e o dia 20. O app separa as contas em cada um e avisa quando o dinheiro não for dar.', 'diaspagar', 'Escolher os dias')}</div>`;
  return h`${topo('Dias de pagar', 'mais')}<div class="corpo meio"><p class="mut" style="margin-top:12px">Vocês pagam no ${ds.map(nomeDia).join(' e no ')}. <button class="lk" data-a="folha" data-f="diaspagar">Mudar</button></p>
  ${listaSemDia()}
  ${l.filter(p => p.itens.length || p.recebe).map(p => {
    const ct = p.itens.filter(x => x.v < 0 && x.o?.rep?.k !== 's'), tem = Math.max(0, p.antes) + p.entra;
    return secao(intervalo(p), h`<div class="par2"><div><span>${p.recebe ? 'Têm para usar' : 'Têm agora'}</span><b class="num">${din(p.antes + p.entra)}</b></div><div><span>Contas</span><b class="num">${din(p.sai)}</b></div></div>${barrinha(tem ? p.sai / tem * 100 : p.sai ? 100 : 0, p.menor < 0)}
    ${p.menor < 0 ? avisoP(p) : h`<p style="margin-top:8px"><b class="pos">Sobra ${din(p.sobra)}</b> <span class="mut">até ${dm(p.prox)}</span></p>${avisoP(p)}`}
    ${lista([ct.map(x => x.o ? linha(x.o, { data: true }) : linhaFatura(x.fatura)), semanais(p).map(linhaSemanal)])}`, p.recebe && p.entra > 0 && h`<span class="mut">Recebem ${din(p.entra)}</span>`);
  })}<p class="nada" style="margin-top:12px">Cada conta entra no período do dia em que é paga. Tocou em “Paguei”, ela sai daqui e do saldo.</p></div>`;
};

// Previsão
const doze = () => Calc.proximos(D(), occ(Calc.somaMes(mesAtual(), 12)), hoje(), 12);
const linhaPrev = x => h`<li><button class="li" style="text-align:left" id="pv-${x.m}" data-a="prev" data-v="${x.m}" aria-pressed="${String(S.prev === x.m)}"><span class="tx"><b>${Maiu(nomeMes(x.m))}</b><small>${x.dif >= 0 ? 'Sobra' : 'Falta'} ${din(Math.abs(x.dif))} no mês</small></span><span class="num ${x.ter < 0 && 'neg'}">${din(x.ter)}</span></button></li>`;
T.previsao = () => {
  const l = doze(); if (!l.some(x => x.m === S.prev)) S.prev = l[0].m;
  const k = l.findIndex(x => x.m === S.prev), x = l[k], O = occ(Calc.somaMes(mesAtual(), 12)), r = Calc.mes(D(), O, x.m);
  const acaba = O.filter(o => o.rep?.k === 'p' && Calc.mesDe(o.d) === x.m && o.i === o.rep.n - 1), cs = Object.entries(r.catDin).sort((a, b) => b[1] - a[1]), sv = Calc.saldos(D(), O, Calc.fimMes(x.m), true);
  const seta = (n, i, t) => h`<button class="ib" data-a="prev" data-v="${l[n]?.m || ''}" aria-label="${t}" ${cru(l[n] ? '' : 'disabled style="opacity:.3"')}>${ic(i)}</button>`;
  return h`${topo('Previsão', 'mais', h`<div class="mes">${seta(k - 1, 'esq', 'Mês anterior')}<b style="flex:1;text-align:center">${Maiu(nomeMes(x.m))}</b>${seta(k + 1, 'dir', 'Próximo mês')}</div>`)}<div class="corpo meio">
  <div class="faixa"><span class="mut">No fim de ${nomeMes(x.m)} vocês devem ter</span><b class="num ${x.ter < 0 && 'neg'}" style="display:block;font:var(--pt) 32px/1.3 var(--fb);letter-spacing:-.02em">${din(x.ter)}</b>
  <div class="par2" style="margin-top:12px"><div><span>Entra</span><b class="num">${din(x.entra)}</b></div><div><span>Sai</span><b class="num">${din(x.sai)}</b></div></div>
  <p style="margin-top:12px" class="${x.dif < 0 ? 'neg' : 'pos'}"><b>${x.dif >= 0 ? `Sobra ${din(x.dif)} nesse mês` : `Faltam ${din(-x.dif)} nesse mês`}</b></p>
  ${acaba.map(o => h`<p class="selo pos" style="margin-top:8px">${ic('ok')}Última parcela: ${o.desc || cat(o.cat).nome}</p>`)}
  <div class="bts"><button class="bt" data-a="verprev" data-v="${x.m}">Ver cada lançamento</button></div></div>
  <div class="duas">${secao('Para onde vai', cs.length ? lista(cs.map(([id, v]) => h`<li><div class="li" style="min-height:54px"><span class="ic">${ic(cat(id).icone)}</span><span class="tx"><b>${cat(id).nome}</b></span><span class="num">${din(v)}</span></div></li>`)) : h`<p class="nada">Nada cadastrado para esse mês.</p>`)}
  ${vales().length > 0 && secao('Vouchers no fim do mês', h`${lista(vales().map(c => linhaVale(c, sv[c.id])))}<p class="mut">No mês entram ${din(r.valeIn)} e saem ${din(r.valeOut)}. Não entram na conta acima, porque voucher não paga aluguel.</p>`)}
  ${secao('Mês a mês', h`<svg id="linha" data-s="prev" role="img" aria-label="Quanto deve ter no fim de cada um dos próximos 12 meses"></svg>${lista(l.map(linhaPrev))}`)}</div>
  <p class="nada" style="margin-top:12px">A previsão conta salários, contas fixas, parcelas e faturas já cadastrados. Gastos soltos, que não se repetem, ficam de fora: na prática deve sobrar um pouco menos.</p></div>`;
};

// Relatórios
T.relatorios = () => {
  const aba = (k, t) => h`<button data-a="rel" data-v="${k}" id="rel-${k}" aria-pressed="${String(S.rel === k)}">${t}</button>`;
  return h`${topo('Relatórios', 'mais', (S.rel === 'cat' || S.rel === 'pes') && navMes())}<div class="corpo meio" style="padding-top:18px"><div class="seg">${aba('cat', 'Onde foi')}${aba('mes', 'Meses')}${pessoas().length > 1 && aba('pes', 'Pessoas')}${aba('pat', 'Patrimônio')}</div>${S.rel === 'mes' || S.rel === 'pat' ? h`<section class="secao">${R[S.rel]()}</section>` : R[S.rel]()}</div>`;
};
const R = {
  cat() {
    const O = occ(), r = Calc.mes(D(), O, S.mes), a = Calc.mes(D(), O, Calc.somaMes(S.mes, -1)), k = S.relTipo === 'in' ? 'catIn' : 'cat', tot = S.relTipo === 'in' ? r.entrou : r.saiu, ant = S.relTipo === 'in' ? a.entrou : a.saiu;
    const l = Object.entries(r[k]).sort((x, y) => y[1] - x[1]), max = l[0]?.[1] || 1, dif = tot - ant;
    return h`<div class="fichas"><button class="ficha" id="rt-out" data-a="reltipo" data-v="out" aria-pressed="${String(S.relTipo === 'out')}">Gastos</button><button class="ficha" id="rt-in" data-a="reltipo" data-v="in" aria-pressed="${String(S.relTipo === 'in')}">Recebidos</button></div>
    ${l.length ? h`<div class="faixa par2"><div><span>Total do mês</span><b class="num">${din(tot)}</b></div>${ant > 0 && h`<div><span>Contra ${nomeMes(Calc.somaMes(S.mes, -1))}</span><b class="num">${dif === 0 ? 'Igual' : (dif > 0 ? '+ ' : '− ') + din(Math.abs(dif))}</b></div>`}</div>
    ${lista(l.map(([id, v]) => { const d = v - (a[k][id] || 0); return h`<li><button class="li" style="text-align:left" data-a="vercat" data-id="${id}"><span class="ic">${ic(cat(id).icone)}</span><span class="tx"><b>${cat(id).nome}</b>${barrinha(v / max * 100, S.relTipo === 'out')}<small>${Math.round(v / tot * 100)}%${ant > 0 && h` · ${d === 0 ? 'igual ao anterior' : `${din(Math.abs(d))} ${d > 0 ? 'a mais' : 'a menos'}`}`}</small></span><span class="num">${din(v)}</span></button></li>`; }))}` : h`<p class="nada" style="padding-top:20px">Nada em ${nomeMes(S.mes)}.</p>`}`;
  },
  mes() {
    const O = occ(), ms = [-5, -4, -3, -2, -1, 0].map(n => Calc.somaMes(mesAtual(), n)), d = ms.map(m => ({ m, ...Calc.mes(D(), O, m) }));
    const [topoV, passo] = escala(Math.max(1, ...d.map(x => Math.max(x.entrou, x.saiu)))), com = d.filter(x => x.entrou || x.saiu), s = com.reduce((t, x) => t + x.entrou - x.saiu, 0);
    return h`<h2>${!com.length ? 'Ainda sem lançamentos' : S.oculto ? 'Entradas e saídas' : s >= 0 ? `Guardaram ${reais(s)} em ${com.length > 1 ? com.length + ' meses' : '1 mês'}` : `Gastaram ${reais(-s)} a mais do que entrou`}</h2>
    <div class="leg"><span><i style="background:var(--in)"></i>Entrou</span><span><i style="background:var(--out)"></i>Saiu</span></div>
    <div class="grafcol"><div class="colunas">${[1, 2, 3, 4].filter(k => k * passo <= topoV).map(k => h`<hr data-r="${curto(k * passo)}" style="bottom:${k * passo / topoV * 100}%">`)}${d.map(x => h`<div tabindex="0" data-dica="${Maiu(nomeMes(x.m))}\nEntrou ${din(x.entrou)}\nSaiu ${din(x.saiu)}\n${x.entrou >= x.saiu ? 'Sobrou' : 'Faltou'} ${din(Math.abs(x.entrou - x.saiu))}"><i style="height:${x.entrou / topoV * 100}%;background:var(--in)"></i><i style="height:${x.saiu / topoV * 100}%;background:var(--out)"></i></div>`)}</div><div class="eixo">${d.map(x => h`<span>${mesCurto(x.m)}</span>`)}</div></div>
    <details><summary>${ic('baixo')}Ver em tabela</summary><div class="rolar"><table><thead><tr><th>Mês</th><th>Entrou</th><th>Saiu</th><th>Resultado</th></tr></thead><tbody>${d.map(x => h`<tr><td>${mesCurto(x.m)}</td><td class="num">${din(x.entrou)}</td><td class="num">${din(x.saiu)}</td><td class="num">${din(x.entrou - x.saiu)}</td></tr>`)}</tbody></table></div></details>`;
  },
  pes() {
    const r = Calc.mes(D(), occ(), S.mes), l = Object.entries(r.pessoa).sort((a, b) => (b[0] === 'casa') - (a[0] === 'casa') || b[1].total - a[1].total), max = Math.max(1, ...l.map(x => x[1].total));
    return l.length ? h`${l.map(([id, x]) => h`<section class="secao"><div class="li" style="border:0">${bola(id)}<span class="tx"><b style="font-size:19px">${nomeP(id)}</b>${barrinha(x.total / max * 100, 1)}</span><span class="num" style="font-size:19px">${din(x.total)}</span></div>${lista(Object.entries(x.cat).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([c, v]) => h`<li><div class="li" style="min-height:44px;padding:5px 0"><span class="tx">${cat(c).nome}</span><span class="num mut">${din(v)}</span></div></li>`))}</section>`)}<p class="nada">“Da casa” é de todos, não importa quem pagou. No nome de cada um entram só os gastos pessoais.</p>` : h`<p class="nada" style="padding-top:20px">Nenhum gasto em ${nomeMes(S.mes)}.</p>`;
  },
  pat() {
    const O = occ(), p = Calc.patrimonio(D(), O, mesAtual(), hoje());
    const li = (t, v) => v !== 0 && h`<li><div class="li" style="min-height:50px"><span class="tx">${t}</span><span class="num">${din(v)}</span></div></li>`;
    return h`<div class="par2" style="grid-template-columns:1fr"><div><span>Tudo que vocês têm, menos o que devem</span><b class="num" style="font-size:32px">${din(p.total)}</b></div></div><svg id="linha" role="img" aria-label="Evolução do patrimônio nos últimos 12 meses"></svg>${lista([li('Contas', p.contas), li('Investimentos', p.invest), li('A receber', p.receber), li('Cartões', -p.cartoes), li('Dívidas', -p.devo)])}
    <details><summary>${ic('baixo')}Ver em tabela</summary><div class="rolar"><table><thead><tr><th>Mês</th><th>Patrimônio</th></tr></thead><tbody>${serieP().map(x => h`<tr><td>${nomeMes(x.m)}</td><td class="num">${din(x.v)}</td></tr>`)}</tbody></table></div></details>`;
  },
};
// Topo redondo para o eixo: 1, 2, 2,5 ou 5 vezes uma potência de dez
function escala(max) { const e = 10 ** Math.floor(Math.log10(max / 3)), p = [1, 2, 2.5, 5, 10].map(x => x * e).find(x => x * 4 >= max); return [Math.ceil(max / p) * p, p]; }
function serieP() {
  const O = occ(), prim = O.length ? Calc.mesDe(O[O.length - 1].d) : mesAtual();
  return Array.from({ length: 12 }, (_, k) => Calc.somaMes(mesAtual(), k - 11)).filter(m => m >= prim || m === mesAtual()).map(m => ({ m, v: Calc.patrimonio(D(), O, m, hoje()).total }));
}
function desenharLinha() {
  const el = $('#linha'); if (!el) return;
  const d = el.dataset.s === 'prev' ? doze().map(x => ({ m: x.m, v: x.ter })) : serieP(), W = el.clientWidth, H = 220, e = 58, dr = 16, cima = 26, base = 190;
  let lo = Math.min(...d.map(x => x.v)), hi = Math.max(...d.map(x => x.v)); if (lo === hi) { lo -= 10000; hi += 10000; }
  const pad = (hi - lo) * .12; lo -= pad; hi += pad;
  const x = i => d.length < 2 ? W - dr : e + i * (W - e - dr) / (d.length - 1), y = v => base - (v - lo) / (hi - lo) * (base - cima);
  const pts = d.map((p, i) => `${x(i).toFixed(1)},${y(p.v).toFixed(1)}`).join(' '), lar = (W - e - dr) / Math.max(1, d.length - 1), ult = d.length - 1, salto = Math.ceil(d.length * 44 / W);
  el.innerHTML = h`${[0, .5, 1].map(q => { const v = lo + pad + (hi - lo - 2 * pad) * q; return h`<line x1="0" x2="${W}" y1="${y(v)}" y2="${y(v)}" stroke="var(--lin)"/><text x="0" y="${y(v) - 6}">${curto(v)}</text>`; })}
  <polygon points="${x(0)},${base} ${pts} ${x(ult)},${base}" fill="var(--in)" opacity=".1"/><polyline points="${pts}" fill="none" stroke="var(--in)" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/><circle cx="${x(ult)}" cy="${y(d[ult].v)}" r="5" fill="var(--in)" stroke="var(--bg)" stroke-width="2"/>
  ${d.map((p, i) => h`${(ult - i) % salto === 0 && h`<text x="${x(i)}" y="212" text-anchor="${i === ult ? 'end' : i === 0 ? 'start' : 'middle'}">${mesCurto(p.m)}</text>`}<rect x="${x(i) - lar / 2}" y="0" width="${lar}" height="${H}" fill="transparent" tabindex="0" data-dica="${Maiu(nomeMes(p.m))}\n${din(p.v)}"/>`)}`.__h;
}

T.temas = () => h`${topo('Tema', 'mais')}<div class="corpo meio" style="padding-top:22px"><p class="mut" style="margin-bottom:16px">Cada pessoa escolhe o seu. A casa muda junto.</p><div class="temas" style="--anel:var(--lnk)">${Object.entries(TEMAS).map(([k, t]) => h`<button class="tema" id="tm-${k}" data-a="tema" data-v="${k}" data-tema="${k}" aria-pressed="${String(document.documentElement.dataset.tema === k)}"><span><b>${t.nome}</b><small>${t.frase}</small></span>${cru(arte(k))}</button>`)}</div></div>`;

T.pessoas = () => h`${topo('Pessoas', 'mais')}<div class="corpo meio">${secao(Loja.eu.casa, lista(pessoas().map(p => h`<li><div class="li"><button class="toque" data-a="folha" data-f="pessoa" data-id="${p.id}">${bola(p.id)}<span class="tx"><b>${p.nome}${p.id === eu() && ' (você)'}</b><small>${p.login ? 'Entra com senha própria' : 'Sem acesso ao app'}</small></span></button>${!p.login && Loja.eu.admin && h`<button class="bt" data-a="convidar" data-id="${p.id}">Convidar</button>`}</div></li>`)), add('pessoa', 'Pessoa'))}<p class="nada">Filhos pequenos podem ficar sem acesso: vocês lançam os gastos por eles.</p></div>`;

T.categorias = () => { const pr = Object.entries(D().categoria); return h`${topo('Categorias', 'mais')}<div class="corpo meio">${secao('Suas categorias', pr.length ? lista(pr.map(([id, c]) => h`<li><button class="li" style="text-align:left" data-a="folha" data-f="categoria" data-id="${id}"><span class="ic">${ic(c.icone)}</span><span class="tx"><b>${c.nome}</b><small>${c.tipo === 'in' ? 'Recebido' : 'Gasto'}</small></span>${ic('lapis')}</button></li>`)) : h`<p class="nada">As categorias prontas dão conta do básico. Sentiu falta de alguma? Crie a sua.</p>`, add('categoria', 'Categoria'))}${secao('Já vêm prontas', h`<p class="nada">${CATEGORIAS.map(c => c.nome).join(', ')}.</p>`)}</div>`; };

T.importar = () => {
  const x = S.imp;
  if (!x) return h`${topo('Trazer extrato', 'mais')}<div class="corpo meio">${secao('Arquivo do banco', h`<p class="mut">No app ou site do banco, baixe o extrato em OFX ou CSV e escolha aqui.</p><div class="bts"><label class="bt forte" style="cursor:pointer">${ic('subir')}Escolher arquivo<input type="file" id="arqext" accept=".ofx,.csv,.txt,text/csv,text/plain" class="so-leitor"></label></div>`)}
  ${secao('Ou cole um texto', h`<p class="mut">Uma linha por gasto. Serve o que o Muse escrever ou uma lista sua.</p><form data-f="colar"><label class="so-leitor" for="colado">Texto</label><textarea class="in" id="colado" name="t" rows="5" style="margin-top:10px" placeholder="${'mercado 85,00 ontem\npaguei 120 de luz dia 10/12\nrecebi 1200 de freela'}">${S.colado || ''}</textarea><div class="bts"><button class="bt forte">Ler o texto</button></div></form>`)}
  ${secao('Voltar uma cópia', h`<p class="mut">Restaura o arquivo de cópia de segurança baixado neste app.</p><div class="bts"><label class="bt" style="cursor:pointer">${ic('subir')}Escolher cópia<input type="file" id="arqcopia" accept=".json,application/json" class="so-leitor"></label></div>`)}</div>`;
  const n = x.itens.filter(i => i.ok).length, op = opcoesConta(x.acc, true);
  return h`${topo('Confira antes de trazer', 'mais')}<div class="corpo meio">${op ? h`<label class="cp"><span>De qual conta ou cartão?</span><select class="in" id="impacc" data-a="impacc">${op}</select></label>` : h`<p class="nada">Vou criar a conta “Conta principal” para guardar estes lançamentos.</p>`}
  ${x.itens.some(i => i.rep) && h`<p class="mut" style="margin-top:12px">Desmarquei os que parecem já estar no app.</p>`}<div class="bts"><button class="bt" data-a="impvira">${ic('troca')}Trocar gasto por recebido</button></div>
  <ul class="lista">${x.itens.map((i, k) => h`<li><div class="li"><label class="lig" style="margin:0"><input type="checkbox" id="im-${k}" data-a="impok" data-k="${k}" ${cru(i.ok ? 'checked' : '')} aria-label="Trazer ${i.desc}"></label><span class="tx"><b>${i.desc || 'Sem descrição'}</b><small>${Maiu(quando(i.d))}${i.n ? ` · ${i.n} parcelas` : ''}${i.quem ? ' · ' + nomeP(i.quem) : ''}${i.rep ? ' · já lançado' : ''}</small><label class="so-leitor" for="ic-${k}">Categoria de ${i.desc}</label><select class="in" id="ic-${k}" data-a="impcat" data-k="${k}" style="min-height:44px;padding:6px 34px 6px 10px;font-size:16px;margin-top:4px;max-width:240px">${cats(i.v < 0 ? 'out' : 'in').map(c => h`<option value="${c.id}" ${cru(c.id === i.cat ? 'selected' : '')}>${c.nome}</option>`)}</select></span><span class="num ${i.v > 0 && 'pos'}">${i.v > 0 ? '+ ' : ''}${reais(Math.abs(i.v))}</span></div></li>`)}</ul>
  <div class="bts" style="position:sticky;bottom:90px"><button class="bt forte larga" data-a="imptraz" ${cru(n ? '' : 'disabled')}>${n ? `Trazer ${n} ${n === 1 ? 'lançamento' : 'lançamentos'}` : 'Marque pelo menos um'}</button></div><div class="bts"><button class="bt" data-a="impsai">Cancelar</button></div></div>`;
};

T.baixar = () => h`${topo('Baixar', 'mais')}<div class="corpo meio">${secao('Planilha', h`<p class="mut">Todos os lançamentos até o fim deste mês, para abrir no Excel ou no Google Planilhas.</p><div class="bts"><button class="bt forte" data-a="baixarcsv">${ic('baixar')}Baixar planilha</button></div>`)}${secao('Cópia de segurança', h`<p class="mut">Um arquivo com tudo, menos as fotos. Guarde fora da hospedagem. Para voltar, use “Trazer extrato”.</p><div class="bts"><button class="bt" data-a="baixarcopia">${ic('baixar')}Baixar cópia</button></div>`)}</div>`;

T.muse = () => {
  const a = S.acessos;
  return h`${topo('Muse', 'mais')}<div class="corpo meio">${secao('Você fala, ele lança', h`<p class="mut" style="max-width:60ch">Com uma chave, o Muse registra gastos, consulta o resumo do mês e põe itens na lista de compras. Tudo que ele lança aparece no Início para vocês conferirem.</p>`)}
  ${Loja.demo ? h`<p class="nada">No exemplo não dá para criar a chave. Isso funciona no app instalado na hospedagem.</p>` : !Loja.eu.admin ? h`<p class="nada">Só quem instalou o app pode criar a chave.</p>` : h`${secao('Chaves', a ? a.chaves.length ? lista(a.chaves.map(c => h`<li><div class="li"><span class="ic">${ic('chave')}</span><span class="tx"><b>${c.nome}</b><small>${c.usado ? 'Usada em ' + dm(c.usado.slice(0, 10)) : 'Ainda não usada'}</small></span><button class="bt perigo" data-a="chavedel" data-id="${c.id}">Apagar</button></div></li>`)) : h`<p class="nada">Nenhuma chave ainda.</p>` : h`<p class="nada">Carregando…</p>`, h`<button class="lk" data-a="chavenova">${ic('plus')}Chave</button>`)}`}
  ${secao('Sem conexão? Cole o texto', h`<p class="mut" style="max-width:60ch">Peça ao Muse: “liste meus gastos, um por linha, com nome, valor e data. Se for pessoal, ponha o nome da pessoa”. Copie a resposta e leia por aqui.</p><div class="bts"><a class="bt" href="#importar">Colar texto do Muse</a></div>`)}</div>`;
};

T.ajuda = () => h`${topo('Ajuda', 'mais')}<div class="corpo meio"><div class="faixa"><b>Passo a passo</b><p class="mut">Como usar o Juntin no dia a dia, em poucas telas.</p><div class="bts"><button class="bt forte larga" data-a="tour">Ver o passo a passo</button></div></div>${[
  ['Como lanço rápido?', 'Toque em Gastei, digite o valor, escolha a categoria e salve. Data e conta já vêm preenchidas.'],
  ['Pagamos as contas em dias certos. Como organizo?', 'Em Mais, abra Dias de pagar e escolha os dias, como o 5º dia útil e o dia 20. Ao lançar uma conta, diga em qual deles ela é paga. O app mostra as contas de cada período e avisa quando o dinheiro não for dar.'],
  ['A conta veio com outro valor. E agora?', 'No Início, em “A pagar”, toque no valor e digite o novo. Dá para mudar só esse mês ou os próximos também. Se a conta muda sempre, marque “O valor muda todo mês”: o app pergunta quanto veio quando você tocar em “Paguei”.'],
  ['O dinheiro sai sozinho?', 'Não. O saldo só muda quando vocês dão o ok, tocando em “Paguei” ou “Recebi”. Quem quiser pode deixar uma conta fixa no automático, em “Mais opções”.'],
  ['E as dívidas antigas?', 'Em Mais, abra Dívidas e anote em “No radar”. Elas ficam fora do orçamento e da previsão até vocês tocarem em “Paguei”.'],
  ['O que é “deve sobrar”?', 'É o que vocês têm hoje, mais o que falta receber, menos as contas e faturas que vencem até o fim do mês. Toque no número para ver a conta.'],
  ['Dá para ver os próximos meses?', 'Sim. Em Mais, abra Previsão e escolha o mês. Ela usa os salários, as contas fixas e as parcelas que vocês cadastraram.'],
  ['Como faço uma conta fixa ou parcelada?', 'Ao lançar, abra “Mais opções” e escolha em “Repete?”. A conta fixa aparece todo mês; a parcelada para na última parcela.'],
  ['Comprei no cartão. O que acontece?', 'O gasto conta no dia da compra e entra na fatura certa. O dinheiro só sai da conta quando você toca em “Paguei” na fatura.'],
  ['O saldo não bate com o banco. E agora?', 'Em Carteira, toque na conta e depois em “Corrigir saldo”. Digite o valor do banco e o app anota a diferença.'],
  ['Preciso dizer de quem é o gasto?', 'Não. Todo gasto começa como “Da casa”, que é de todos, não importa quem pagou. Escolha um nome só quando for algo pessoal, como um almoço ou um Uber.'],
  ['Todo mundo vê tudo?', 'Sim. Quem tem acesso vê e edita os mesmos dados. Ao abrir um lançamento, aparece quem registrou.'],
  ['O app avisa no celular?', Loja.avisos ? 'Sim. Em Mais, abra Avisos e ligue em cada celular. Ele avisa 3 dias antes, na véspera e no dia de pagar, cobra o que ficou para trás e lembra de anotar os gastos à noite.' : 'Ainda não manda notificação. O que falta pagar aparece em “A pagar”, no Início.'],
].map(([p, r]) => h`<details><summary>${ic('baixo')}${p}</summary><p class="mut" style="padding:0 0 12px 28px;max-width:62ch">${r}</p></details>`)}</div>`;

// Avisos no celular: cada pessoa liga em cada aparelho; o que avisar e a que horas vale para a pessoa
T.avisos = () => {
  const p = { ...Avisos.PADRAO, ...D().pessoa[eu()]?.avisos }, e = S.avisos;
  const horas = (id, v, de, ate) => h`<select class="in" id="${id}" data-av="${id}" style="width:auto">${Array.from({ length: ate - de + 1 }, (_, i) => de + i).map(n => h`<option value="${n}" ${cru(n === v ? 'selected' : '')}>${n}h</option>`)}</select>`;
  const chave = (id, t, d) => h`<label class="lig"><input type="checkbox" id="${id}" data-av="${id}" ${cru(p[id] ? 'checked' : '')}><span>${t}<small>${d}</small></span></label>`;
  const topoAv = {
    ligado: h`<b class="pos">Avisos ligados neste celular</b><p class="mut">${S.avTeste || 'Toque em testar para ver como chega.'}</p><div class="bts"><button class="bt forte" data-a="avtestar">${ic('sino')}Testar agora</button><button class="bt" data-a="avdesligar">Desligar aqui</button></div>`,
    desligado: h`<b>Os avisos estão desligados neste celular</b><p class="mut">Quando o celular perguntar se o Juntin pode mandar notificações, toque em Permitir.</p><div class="bts"><button class="bt forte larga" data-a="avligar">${ic('sino')}Ligar avisos</button></div>`,
    bloqueado: h`<b>O celular está bloqueando os avisos</b><p class="mut">Segure o dedo no ícone do Juntin, toque em Informações do app, abra Notificações e permita. Depois volte aqui.</p>`,
    baixar: h`<b>Primeiro, baixe o Juntin no celular</b><p class="mut">No iPhone, os avisos só funcionam no app da tela de início.</p><div class="bts"><button class="bt forte larga" data-a="instalar">Ver como baixar</button></div>`,
    naoda: h`<b>Este navegador não recebe avisos</b><p class="mut">Abra o Juntin no Chrome do celular.</p>`,
  }[e] || h`<p class="mut">Conferindo…</p>`;
  return h`${topo('Avisos', 'mais')}<div class="corpo meio"><div class="faixa">${topoAv}</div>
  ${secao('O que avisar', h`${chave('contas', 'Contas', '3 dias antes, na véspera e no dia. Se não pagar, lembro todo dia. O que vence no dia ou não pode atrasar, lembro de novo às 15h.')}${p.contas && h`<div class="li" style="border:0"><span class="tx"><b>De manhã, às</b></span>${horas('manha', p.manha, 6, 12)}</div>`}
  ${chave('diario', 'Gastos do dia', 'Uma pergunta por noite: “Gastou alguma coisa hoje?”')}${p.diario && h`<div class="li" style="border:0"><span class="tx"><b>À noite, às</b></span>${horas('noite', p.noite, 17, 23)}</div>`}`)}
  ${secao('Para lembrar e animar', h`${chave('datas', 'Datas especiais', 'Um mês, uma semana e um dia antes, para dar tempo do presente.')}${chave('jogo', 'Conquistas e desafios', 'Como o mês fechou e quando alguém passar do limite combinado.')}`)}
  <p class="nada">Isso vale só para você. Quem mora com você escolhe no celular dele.</p></div>`;
};

// Holerite: a leitura acontece no aparelho e a pessoa confere antes de salvar
const holerites = () => Object.entries(D().lanc).flatMap(([id, l]) => [[0, l.hol, l], ...Object.entries(l.ex || {}).map(([i, e]) => [+i, e.hol, l])].filter(x => x[1]).map(([i, hol]) => { const o = acheOcc(id, i); return o && { id, i, hol, o }; })).filter(Boolean).sort((a, b) => a.o.d < b.o.d ? 1 : -1);
const linhasHol = r => h`${lista(r.itens.map(x => h`<li><div class="li" style="min-height:46px"><span class="tx">${x.n}</span><span class="num ${x.d ? 'neg' : 'pos'}">${x.d ? '−' : '+'} ${din(x.v)}</span></div></li>`))}`;
T.holerite = () => {
  const l = holerites();
  return h`${topo('Holerite', 'mais')}<div class="corpo meio"><div class="faixa"><b>Tire uma foto ou escolha o PDF</b><p class="mut">Eu acho o valor líquido e os descontos, e você confere antes de salvar. A leitura é feita no seu celular: o arquivo não vai para lugar nenhum.</p>
  <div class="bts"><label class="bt forte larga" style="cursor:pointer">${ic('camera')}<span id="holr">Escolher holerite</span><input type="file" id="arqhol" accept="image/*,application/pdf,.pdf" class="so-leitor"></label></div><div id="holp" hidden>${barrinha(0)}<p class="mut leg" role="status">Lendo…</p></div><p class="erro" id="holerro" role="alert"></p>
  <button class="lk" data-a="folha" data-f="holerite">Digitar o valor</button></div>
  <p class="nada">Para a foto sair boa: papel esticado, luz clara e a folha inteira na tela.</p>
  ${l.map(x => secao(`${Maiu(nomeMes(x.hol.mes || Calc.mesDe(x.o.d)))}${x.o.quem ? ', ' + nomeP(x.o.quem) : ''}`, h`<div class="par2"><div><span>Líquido</span><b class="num">${din(x.o.v)}</b></div><div><span>Descontos</span><b class="num">${din(x.hol.itens.filter(i => i.d).reduce((t, i) => t + i.v, 0))}</b></div></div>${x.hol.itens.length > 0 && h`<details><summary>${ic('baixo')}Ver cada item</summary>${linhasHol(x.hol)}</details>`}`))}</div>`;
};

T.perfil = () => {
  const p = D().pessoa[eu()] || {}, n = Object.values(D().meta).filter(m => m.quem === eu() && !m.feito).length;
  return h`${topo('Meu perfil', 'mais')}<div class="corpo meio"><div class="faixa perfil"><label class="fotop">${bola(eu())}<span class="ib">${ic('camera')}</span><input type="file" id="arqperfil" accept="image/*" class="so-leitor" aria-label="Escolher foto"></label><h2>${p.nome}</h2>${Loja.eu.email && h`<p class="mut">${Loja.eu.email}</p>`}<p class="erro" id="perro" role="alert"></p><div class="bts"><label class="bt" for="arqperfil" style="cursor:pointer">${p.foto ? 'Trocar foto' : 'Colocar foto'}</label>${p.foto && h`<button class="bt" data-a="semfoto">Tirar foto</button>`}<button class="bt" data-a="folha" data-f="pessoa" data-id="${eu()}">${ic('lapis')}Mudar nome</button></div></div>
  ${secao('Minha cor', h`<p class="mut">Aparece em volta da sua foto e nos seus gastos.</p><div class="cores" role="group" aria-label="Minha cor">${CORES.map((c, i) => h`<button data-a="minhacor" data-n="${i}" aria-pressed="${(p.cor || 0) === i ? 'true' : 'false'}" aria-label="Cor ${i + 1}" style="background:${c}"></button>`)}</div>`)}
  ${secao('Do meu jeito', h`<div class="blocos"><button class="bloco" data-a="lista" data-id="${eu()}" data-ir="metas">${ic('coracao')}<b>Minha lista de desejos</b><small>${n ? `${n} ${n === 1 ? 'desejo' : 'desejos'}` : 'Conte o que você quer'}</small></button><a class="bloco" href="#temas">${ic('paleta')}<b>Meu tema</b><small>${TEMAS[document.documentElement.dataset.tema].nome}</small></a>${Loja.avisos && !Loja.demo && h`<a class="bloco" href="#avisos">${ic('sino')}<b>Meus avisos</b><small>O que e a que horas</small></a>`}</div>`)}
  ${!Loja.demo && h`<div class="bts" style="padding:14px 0"><button class="bt" data-a="folha" data-f="senha">${ic('chave')}Trocar senha</button><button class="bt" data-a="sair">${ic('sair')}Sair</button></div>`}</div>`;
};
