/* Folhas: os formulários que sobem por cima da tela.
   F.nome(args) devolve { t: título, corpo, bt: texto do botão, salvar(campos), apagar?, depois?(form) }.
   salvar devolve um texto de erro, ou nada quando deu certo. */
const F = {};
const cp = (id, r, x, d) => h`<label class="cp" for="${id}"><span>${r}</span>${x}${d && h`<small>${d}</small>`}</label>`;
const tx = (id, v, extra = '') => h`<input class="in" id="${id}" name="${id}" value="${v ?? ''}" autocomplete="off" ${cru(extra)}>`;
const vl = (id, v, extra = '') => h`<input class="in num" id="${id}" name="${id}" data-din inputmode="numeric" autocomplete="off" placeholder="0,00" value="${v ? semR(v) : ''}" ${cru(extra)}>`;
const sl = (id, l, v) => h`<select class="in" id="${id}" name="${id}">${l.map(([k, t]) => h`<option value="${k}" ${cru(String(k) === String(v ?? '') ? 'selected' : '')}>${t}</option>`)}</select>`;
const lig = (id, t, on, d) => h`<label class="lig"><input type="checkbox" id="${id}" name="${id}" ${cru(on ? 'checked' : '')}><span>${t}${d && h`<small>${d}</small>`}</span></label>`;
const paleta = v => h`<fieldset class="cp" style="border:0;padding:0;margin:14px 0 0"><legend style="font-weight:600;margin-bottom:6px;padding:0">Cor</legend><div class="cores">${CORES.map((c, i) => h`<label style="background:${c}"><input type="radio" name="cor" value="${i}" aria-label="Cor ${i + 1}" ${cru(i === (v || 0) ? 'checked' : '')}>${ic('ok')}</label>`)}</div></fieldset>`;
const datas = (id, v, r = 'Quando?') => cp(id, r, h`<input class="in" type="date" id="${id}" name="${id}" value="${v}" required>`);
const opPessoas = () => pessoas().map(p => [p.id, p.nome]);
function opcoesConta(v, comCartao, semInvest = true) {
  const c = contas(c => !semInvest || c.tipo !== 'invest'), k = comCartao ? cartoes() : [];
  if (!c.length && !k.length) return null;
  const o = (p, x) => h`<option value="${p + x.id}" ${cru(p + x.id === v ? 'selected' : '')}>${x.nome}</option>`;
  return k.length ? h`${c.length > 0 && h`<optgroup label="Contas">${c.map(x => o('c-', x))}</optgroup>`}<optgroup label="Cartões">${k.map(x => o('k-', x))}</optgroup>` : c.map(x => o('c-', x));
}
const selConta = (id, v, semInvest = true) => h`<select class="in" id="${id}" name="${id}">${opcoesConta(v && 'c-' + v, false, semInvest)}</select>`;

// A conta que esta pessoa usou por último neste tipo de lançamento
// Para receber salário, pagar dívida ou fatura, o voucher nunca é a sugestão.
function contaUsual(t) {
  let m = null; const serve = id => D().conta[id] && (t === 'out' || D().conta[id].tipo !== 'vale');
  for (const l of Object.values(D().lanc)) if (l.t === t && (l.por === eu() || l.quem === eu()) && (l.card ? D().cartao[l.card] : serve(l.acc)) && (!m || (l.em || 0) > (m.em || 0))) m = l;
  if (m) return m.card ? 'k-' + m.card : 'c-' + m.acc;
  const c = contas(c => !c.fora && c.tipo !== 'invest')[0] || contas(c => c.tipo !== 'invest' && c.tipo !== 'vale')[0] || contas(c => c.tipo !== 'invest')[0];
  return c ? 'c-' + c.id : cartoes()[0] && t === 'out' ? 'k-' + cartoes()[0].id : '';
}
function catsPorUso(t) {
  const n = {}; for (const l of Object.values(D().lanc)) if (l.t === t && l.cat) n[l.cat] = (n[l.cat] || 0) + 1;
  return cats(t).map((c, i) => [c, i]).sort((a, b) => (n[b[0].id] || 0) - (n[a[0].id] || 0) || a[1] - b[1]).map(x => x[0]);
}

/* Lançamento: valor, categoria, salvar. O resto já vem preenchido. */
F.lanc = a => {
  const o = a.id ? acheOcc(a.id, a.i || 0) : null; if (a.id && !o) return null;
  const pre = a.pre || {}, t = o ? o.t : a.t || 'out', serie = !!o?.rep, d = o ? o.d : pre.d || hoje();
  const quem = o?.quem || '', div = o?.div?.map(x => x.p) || [], ps = pessoas();
  const acc = o ? (o.card ? 'k-' + o.card : 'c-' + o.acc) : a.acc || contaUsual(t);
  const dsel = d === hoje() ? 'h' : d === Calc.somaDia(hoje(), -1) ? 'o' : 'x';
  return {
    t: o ? 'Editar' : 'Novo lançamento', bt: 'Salvar', cls: o ? '' : 'digitando',
    corpo: h`
    ${o ? h`<input type="hidden" name="t" value="${t}">` : h`<div class="seg">${[['out', 'Gastei'], ['in', 'Recebi'], ['tr', 'Transferi']].map(([k, n]) => h`<label><input type="radio" name="t" id="t-${k}" value="${k}" ${cru(k === t ? 'checked' : '')}>${n}</label>`)}</div>`}
    <label class="valor" for="v"><span>R$</span><input id="v" name="v" data-din inputmode="${matchMedia('(max-width:699px)').matches ? 'none' : 'numeric'}" autocomplete="off" placeholder="0,00" value="${o || pre.v ? semR(o ? o.v : pre.v) : ''}" aria-label="Valor em reais"></label>
    <p class="mut" id="vdica" style="text-align:center;font-size:15px"></p>
    <div data-so="out in"><div class="cats" id="cats" role="radiogroup" aria-label="Categoria"></div></div>
    ${ps.length > 1 && h`<fieldset data-so="out in" class="dono"><legend class="so-leitor">De quem é?</legend>${[{ id: '', nome: 'Da casa' }, ...ps].map(p => h`<label class="ficha"><input type="radio" name="quem" id="q-${p.id || 'casa'}" value="${p.id}" ${cru(p.id === quem ? 'checked' : '')}>${p.nome}</label>`)}</fieldset>`}
    <label class="cp" for="desc" style="margin-top:10px"><span class="so-leitor">O que foi?</span><input class="in" id="desc" name="desc" maxlength="120" autocomplete="off" list="usados" placeholder="O que foi? (opcional)" value="${o?.desc || pre.desc || ''}"></label>
    <datalist id="usados">${[...new Set(Object.values(D().lanc).map(l => l.desc).filter(Boolean))].slice(-80).map(x => h`<option value="${x}">`)}</datalist>
    <div class="dois"><label class="cp" for="acc"><span id="accr"></span><select class="in" id="acc" name="acc" data-v="${acc}"></select></label>
    <label class="cp" for="to" data-so="tr"><span>Para</span><select class="in" id="to" name="to">${opcoesConta(o ? 'c-' + o.to : a.to ? 'c-' + a.to : contas(c => 'c-' + c.id !== acc)[0] ? 'c-' + contas(c => 'c-' + c.id !== acc)[0].id : '', false, false)}</select></label>
    <label class="cp" for="qd"><span id="qdr">Quando</span><select class="in" id="qd" name="qd"><option value="" hidden>Escolha</option>${[['h', 'Hoje'], ['o', 'Ontem'], ...diasPagar().map(x => ['p:' + x, `${dm(Calc.proxPagar(x, hoje()))}, ${nomeDia(x)}`]), ['x', 'Outro dia'], ...(o ? [] : [['n', 'Ainda não sei']])].map(([k, n]) => h`<option value="${k}" ${cru(k === dsel ? 'selected' : '')}>${n}</option>`)}</select></label></div>
    <div id="cxd" ${cru(dsel === 'x' ? '' : 'hidden')}>${datas('d', d, 'Dia')}</div>
    <p class="mut" id="ddica" style="font-size:15px;margin-top:6px"></p><p id="pdica" style="font-size:15px;margin-top:6px" aria-live="polite"></p>
    <details id="maisop" ${cru(o && (o.nota || o.foto || div.length) ? 'open' : '')}><summary>${ic('baixo')}Mais opções</summary>
      ${!o && h`<div data-so="out in tr"><div class="dois">${cp('rep', 'Repete?', sl('rep', [['', 'Só uma vez'], ['p', 'Parcelado'], ['m', 'Todo mês'], ['u', 'Todo 5º dia útil'], ['s', 'Toda semana'], ['a', 'Todo ano']], pre.rep || ''))}<div id="cxn" hidden>${cp('n', 'Parcelas', h`<input class="in" id="n" name="n" type="number" inputmode="numeric" min="2" max="120" value="${pre.n || 2}">`)}</div></div></div>`}
      ${(!o || serie) && h`<div id="cxauto" ${cru(serie ? '' : 'hidden')}>${lig('auto', 'Dar como pago sozinho no dia', o ? D().lanc[a.id].auto : false, 'Bom para débito automático e passagem')}${lig('varia', 'O valor muda todo mês', o ? D().lanc[a.id].varia : false, 'O app pergunta quanto veio na hora de pagar')}</div>`}
      <div id="cxpago">${lig('pago', h`<span id="pagor"></span>`, o ? o.pago : d <= hoje())}</div>
      ${ps.length > 1 && h`<fieldset data-so="out" id="cxdiv" style="border:0;padding:0;margin:14px 0 0"><legend style="font-weight:600;padding:0">Dividir com</legend><div class="fichas" style="flex-wrap:wrap;padding:6px 0;margin:0">${ps.map(p => h`<label class="ficha" data-p="${p.id}"><input type="checkbox" name="div" value="${p.id}" id="div-${p.id}" ${cru(div.includes(p.id) && p.id !== quem ? 'checked' : '')}>${p.nome}</label>`)}</div><small class="mut" id="divdica"></small></fieldset>`}
      <div data-so="out" id="cxmes" hidden>${lig('mes', 'Sai da mesada', o ? o.mes : false)}</div>
      <div data-so="out" id="cxvenc"><div class="dois">${cp('venc', 'Vence no dia', h`<input class="in" id="venc" name="venc" type="number" inputmode="numeric" min="1" max="31" placeholder="Opcional" value="${o?.venc || ''}">`, 'O dia escrito no boleto')}</div>${lig('forte', 'Não pode atrasar', o?.forte, 'Vai para o topo da lista e avisa 5 dias antes')}</div>
      ${cp('nota', 'Observação', h`<textarea class="in" id="nota" name="nota" maxlength="500">${o?.nota || pre.nota || ''}</textarea>`)}
      <div data-so="out in" class="bts"><label class="bt" style="cursor:pointer">${ic('camera')}<span id="fotor">${o?.foto ? 'Trocar foto' : 'Foto do comprovante'}</span><input type="file" id="arqfoto" accept="image/*" class="so-leitor"></label><input type="hidden" name="foto" id="foto" value="${o?.foto || ''}"><button type="button" class="bt perigo" id="fotox" data-a="fotox" ${cru(o?.foto ? '' : 'hidden')}>Tirar foto</button></div><img class="foto" id="fotov" alt="Comprovante" ${cru(o?.foto ? `data-foto="${esc(o.foto)}"` : 'hidden')}>
    </details>
    ${serie && t === 'out' && o.rep.k === 'p' && !o.card && abertas(a.id).length > 1 && h`<div class="bts"><button type="button" class="bt" data-a="folha" data-f="antecipar" data-id="${a.id}">Antecipar parcelas</button></div>`}
    ${serie && h`<fieldset style="border:0;padding:0;margin:14px 0 0"><legend style="font-weight:600;padding:0 0 6px">Mudar o quê?</legend><div class="seg"><label><input type="radio" name="esc" value="um" checked>Só este</label><label><input type="radio" name="esc" value="prox">Este e os próximos</label></div></fieldset>`}
    ${o && h`<p class="mut" style="font-size:14px;margin-top:14px">${o.por && `Registrado por ${nomeP(o.por)}`}${o.orig === 'muse' ? ', pelo Muse' : o.orig ? ', de um extrato' : ''}</p>`}`,
    teclado: true,
    depois(f) { f.dataset.cat = o?.cat || pre.cat || ''; f.dataset.tocouPago = o ? '1' : ''; f.dataset.tocouMes = o ? '1' : ''; lancSinc(f, true); },
    apagar: o && (() => serie ? folha('apagar', { id: a.id, i: a.i || 0 }) : apagarLanc(a.id, 0, 'um')),
    salvar: f => salvarLanc(f, a, o),
  };
};

// Mantém o formulário coerente enquanto a pessoa mexe
function lancSinc(f, tudo) {
  const t = f.t.value, E = f.elements, card = E.acc.value.startsWith('k-');
  for (const x of f.querySelectorAll('[data-so]')) x.hidden = !x.dataset.so.split(' ').includes(t);
  if (tudo) {
    const atual = E.acc.value || E.acc.dataset.v, op = opcoesConta(atual, t === 'out', t !== 'tr');
    E.acc.innerHTML = op ? junta(op) : '<option value="">Conta principal (nova)</option>';
    const todas = catsPorUso(t), ab = f.dataset.todas === t, sel = f.dataset.cat;
    let l = ab ? todas : todas.slice(0, 7); if (sel && !l.some(c => c.id === sel)) { const c = todas.find(c => c.id === sel); if (c) l = [c, ...l.slice(0, 6)]; }
    $('#cats').innerHTML = h`${l.map(c => h`<label><input type="radio" name="cat" value="${c.id}" id="ct-${c.id}" ${cru(c.id === sel ? 'checked' : '')}><span class="ic">${ic(c.icone)}</span>${c.nome}</label>`)}${!ab && todas.length > 7 && h`<label><input type="radio" name="cat" value="+" id="ct-mais"><span class="ic">${ic('mais')}</span>Ver todas</label>`}`.__h;
    return lancSinc(f);
  }
  // Conta que se repete ou parcela: sempre pergunta em que dia é paga
  const conta0 = !card && t === 'out' && ['p', 'm'].includes(E.rep?.value || '');
  if (conta0 && diasPagar().length && !f.dataset.tocouDia && E.qd.value === 'h') E.qd.value = '';
  if (!conta0 && !E.qd.value) E.qd.value = 'h';
  $('#qdr').textContent = conta0 ? 'Paga em que dia?' : 'Quando';
  $('#accr').textContent = t === 'in' ? 'Entrou em' : t === 'tr' ? 'De' : 'Saiu de';
  const d = lancData(E) || hoje(), v = lerDin(E.v.value), rep = E.rep?.value || '';
  $('#pdica').innerHTML = E.qd.value === 'n' ? '<span class="mut">Fica marcada em “Dias de pagar” até vocês definirem o dia.</span>' : junta(t === 'out' && !card && !D().conta[E.acc.value.slice(2)]?.fora && !atual?.args.id ? cabe(d, v, !E.qd.value, conta0 || d > hoje()) : '');
  $('#cxd').hidden = E.qd.value !== 'x'; if ($('#cxn')) $('#cxn').hidden = rep !== 'p';
  $('#cxvenc').hidden = card || t !== 'out'; $('#cxpago').hidden = card && t === 'out'; if ($('#cxauto')) $('#cxauto').hidden = (card && t === 'out') || !(rep || atual?.args.id);
  if (!f.dataset.tocouPago) E.pago.checked = d <= hoje();
  $('#pagor').textContent = t === 'in' ? 'Já recebi' : t === 'tr' ? 'Já transferi' : 'Já foi pago';
  $('#vdica').textContent = rep === 'p' && v ? `${+E.n.value || 2} parcelas de ${reais(Math.floor(v / (+E.n.value || 2)))}` : rep === 'p' ? 'Digite o valor total' : '';
  const c = card && D().cartao[E.acc.value.slice(2)];
  $('#ddica').textContent = rep === 'u' && !card ? `Cai no 5º dia útil: o próximo é ${dm(proxUtil(d))}.` : E.auto?.checked && !$('#cxauto').hidden ? 'Conta como pago sozinho quando o dia chegar.' : t === 'out' && c ? `Entra na fatura de ${nomeMes(Calc.faturaDe(c, d))}.${limiteDepois(c, E.acc.value.slice(2), v)}` : d > hoje() && !E.pago.checked ? `Fica em “${t === 'in' ? 'A receber' : 'A pagar'}” até você marcar.` : '';
  if (E.quem) {
    const q = E.quem.value; $('#cxdiv').hidden = t !== 'out' || !q; // da casa já é de todos: não há o que dividir
    for (const x of f.querySelectorAll('[data-p]')) { x.hidden = x.dataset.p === q; if (x.hidden || !q) x.firstElementChild.checked = false; }
    const com = [...f.querySelectorAll('[name=div]:checked')].map(x => x.value);
    $('#divdica').textContent = com.length && v ? Calc.partes(v, divisao(q, com)).map(x => `${nomeP(x.p)}: ${reais(x.v)}`).join(' · ') : '';
    const m = !!D().mesada[q]; $('#cxmes').hidden = t !== 'out' || !m; if (!f.dataset.tocouMes) E.mes.checked = m && !D().pessoa[q].login;
  }
}
// A conta cabe no período em que vai ser paga?
function cabe(d, v, falta, mostrar) {
  if (!diasPagar().length) return '';
  if (falta) return h`<span class="mut">Escolha o dia para ver se cabe no orçamento.</span>`;
  const p = periodos(6).find(p => d <= p.ate && d >= p.de) || (d < hoje() ? periodos(1)[0] : null); if (!p) return '';
  const livre = p.menor - v;
  return livre < 0 && v > 0 ? h`<span class="alerta">${ic('alerta')}<span><b>Passa do orçamento desse período.</b> ${p.menor > 0 ? `Só tem ${reais(p.menor)} livres` : 'Não tem dinheiro livre'} até ${dm(p.ate)}. Vocês só recebem de novo em ${dm(p.prox)}.</span></span>` : mostrar ? h`<span class="mut">Cabe: nesse período ainda ${v ? 'sobram' : 'tem'} ${reais(livre)} livres, até ${dm(p.ate)}.</span>` : '';
}
// Mudar só o valor, em dois toques
F.valor = a => {
  const o = acheOcc(a.id, a.i); if (!o) return null; const b = D().lanc[a.id], nome = o.desc || cat(o.cat).nome;
  return { t: a.pagar ? `${nome}: quanto veio?` : nome, bt: a.pagar ? 'Paguei' : 'Salvar', cls: 'digitando', teclado: true,
    corpo: h`<label class="valor" for="v"><span>R$</span><input id="v" name="v" data-din inputmode="${matchMedia('(max-width:699px)').matches ? 'none' : 'numeric'}" autocomplete="off" placeholder="0,00" value="${semR(o.v)}" aria-label="Valor em reais"></label><p class="mut" style="text-align:center;font-size:15px">${b.v !== o.v ? `Valor de sempre: ${reais(b.v)}` : 'Digite o valor que veio na conta'}</p>
    ${b.rep && h`<div class="seg" style="margin-top:12px"><label><input type="radio" name="esc" value="um" checked>Só este mês</label><label><input type="radio" name="esc" value="prox">Os próximos também</label></div>${lig('varia', 'O valor muda todo mês', b.varia, 'O app pergunta quanto veio na hora de pagar')}`}`,
    depois(f) { f.v.dataset.novo = '1'; f.v.focus(); f.v.select(); },
    salvar(f) {
      const v = lerDin(f.v.value), varia = !!f.varia?.checked, pg = a.pagar ? { pago: true } : {}; if (!(v > 0)) return 'Digite o valor.';
      let ops;
      if (!b.rep) ops = [['lanc', a.id, { ...b, v, ...pg }]];
      else if (f.esc.value === 'um') ops = [['lanc', a.id, { ...b, varia, ex: { ...b.ex, [o.i]: { ...b.ex?.[o.i], v, ...pg } } }]];
      else { const { rep, ex, x0, chave, i, em, id, ...base } = o; ops = partirSerie(a.id, o.i, { ...base, v, varia, ...pg }, o); }
      fechar(a.pagar ? `${nome}, ${reais(v)}: pago.` : `${nome}: ${reais(v)}.`, Loja.salvar(ops));
    } };
};
// Cada vez de um gasto semanal, para mudar ou pagar uma só
F.vezes = a => { const l = a.l.split(' ').map(c => { const k = c.lastIndexOf(':'); return acheOcc(c.slice(0, k), c.slice(k + 1)); }).filter(Boolean); if (!l.length) return null; return { t: l[0].desc || cat(l[0].cat).nome, corpo: h`${lista(l.map(o => h`<li><div class="li pg"><span class="tx"><b>${Maiu(quando(o.d))}</b></span><button type="button" class="num vale" data-a="folha" data-f="valor" data-id="${o.id}" data-i="${o.i}">${din(o.v)}</button><button type="button" class="bt" data-a="pagogrupo" data-l="${o.chave}">Paguei</button></div></li>`))}<p class="mut" style="margin:12px 0">Ao todo ${din(l.reduce((t, o) => t + o.v, 0))}. Não foi em algum dia? Abra no Extrato e apague só aquele.</p>` }; };
// Conta que entrou sem dia: escolher agora vale para esta e as próximas
F.definir = a => { const b = D().lanc[a.id]; return { t: b.desc || cat(b.cat).nome, corpo: h`<p>${reais(b.v)}${b.rep && ' por mês'}. Em que dia vocês pagam?</p><div style="display:grid;gap:10px;margin:18px 0">${diasPagar().map(x => h`<button type="button" class="bt larga" data-a="definir" data-id="${a.id}" data-v="${x}">${Maiu(nomeDia(x))} <span class="mut" style="font-weight:400">${dm(Calc.proxPagar(x, hoje()))}</span></button>`)}</div>${datas('odia', proxDia(), 'Ou outro dia')}<div class="bts"><button type="button" class="bt" data-a="definir" data-id="${a.id}" data-v="x">Usar este dia</button></div>` }; };
function definirDia(id, x, data) {
  const b = D().lanc[id], d = x === 'x' ? data : Calc.proxPagar(x, hoje()); if (!d) return errar('Escolha o dia.');
  if (!b.rep) return fechar('Dia definido.', Loja.salvar([['lanc', id, { ...b, d, semdia: false }]]));
  const o = Calc.abrir({ ...D(), lanc: { [id]: b } }, '2099-12').sort((p, q) => p.i - q.i).find(o => !o.pago); if (!o) return fechar();
  const { rep, ex, x0, auto, chave, i, em, ...base } = o; delete base.id;
  const ps = partirSerie(id, i, { ...base, d, auto: !!auto, semdia: false }, o), r = ps[ps.length - 1][2].rep;
  if (r.k === 'm' && x === 'u') r.k = 'u'; else if (r.k === 'u' && x !== 'u') r.k = 'm'; else if (r.k === 'p') { if (x === 'u') r.u = true; else delete r.u; }
  fechar('Dia definido.', Loja.salvar(ps));
}
F.diaspagar = () => { const ds = diasPagar(), nums = ds.filter(x => x !== 'u'); return { t: 'Dias de pagar', bt: 'Salvar', corpo: h`<p class="mut">Os dias em que vocês recebem e acertam as contas.</p>${lig('du', '5º dia útil', !ds.length || ds.includes('u'), 'De segunda a sexta, pulando feriados')}<div class="dois">${[0, 1].map(i => cp('dp' + i, i ? 'Mais um (opcional)' : 'Outro dia do mês', h`<input class="in" id="dp${i}" name="dp${i}" type="number" inputmode="numeric" min="1" max="31" value="${nums[i] || (!ds.length && !i ? 20 : '')}">`))}</div>`,
  salvar(f) { const n = [f.dp0.value, f.dp1.value].filter(Boolean).map(Number); if (n.some(x => !(x >= 1 && x <= 31 && Number.isInteger(x)))) return 'Os dias vão de 1 a 31.'; const l = [...(f.du.checked ? ['u'] : []), ...new Set(n)]; if (!l.length) return 'Escolha pelo menos um dia.'; fechar('Dias salvos.', Loja.salvar([['config', 'casa', { ...D().config.casa, pagar: l.join(',') }]])); } }; };

// Primeiro 5º dia útil a partir da data escolhida
const proxUtil = d => { const q = Calc.quintoUtil(Calc.mesDe(d)); return q >= d ? q : Calc.quintoUtil(Calc.somaMes(Calc.mesDe(d), 1)); };
const proxDia = () => diasPagar().map(x => Calc.proxPagar(x, hoje())).sort()[0] || hoje();
const lancData = E => E.qd.value.startsWith('p:') ? Calc.proxPagar(E.qd.value.slice(2), hoje()) : !E.qd.value ? '' : E.qd.value === 'n' ? proxDia() : E.qd.value === 'h' ? hoje() : E.qd.value === 'o' ? Calc.somaDia(hoje(), -1) : E.d.value;
const divisao = (q, com) => [q, ...com].map(p => ({ p, w: D().pessoa[p]?.peso || 1 }));

function salvarLanc(f, a, o) {
  const E = f.elements, t = f.t.value, v = lerDin(E.v.value), d = lancData(E), ops = [];
  if (!(v > 0)) { E.v.focus(); return 'Digite o valor.'; }
  if (!d) { E.qd.focus(); return E.qd.value ? 'Escolha o dia.' : 'Em que dia essa conta é paga?'; }
  let conta = E.acc.value;
  if (!conta) { const id = novoId(); ops.push(['conta', id, { nome: 'Conta principal', tipo: 'corrente', ini: 0, cor: 0 }]); conta = 'c-' + id; }
  const base = { t, v, d, desc: E.desc.value.trim() || null, nota: E.nota.value.trim() || null, cat: null, acc: null, to: null, card: null, inv: null, pago: false, venc: null, forte: false, quem: E.quem && t !== 'tr' ? E.quem.value || null : o?.quem || null, div: null, mes: false, foto: null };
  if (t === 'tr') {
    base.acc = conta.slice(2); base.to = E.to.value.slice(2); base.pago = E.pago.checked;
    if (!base.to || base.to === base.acc) return contas().length < 2 ? 'Para transferir, cadastre outra conta na Carteira.' : 'Escolha duas contas diferentes.';
  } else {
    const c = f.dataset.cat;
    base.cat = c && cats(t).some(x => x.id === c) ? c : t === 'out' ? 'outros' : 'outrosin';
    base.foto = E.foto.value || null;
    if (conta[0] === 'k') { base.card = conta.slice(2); base.inv = o && o.card === base.card && o.d === d ? o.inv : Calc.faturaDe(D().cartao[base.card], d); }
    else { base.acc = conta.slice(2); base.pago = E.pago.checked; }
    if (t === 'out' && !base.card) { const n = Math.round(+E.venc.value); if (E.venc.value && !(n >= 1 && n <= 31)) return 'O vencimento vai do dia 1 ao 31.'; base.venc = n || null; base.forte = E.forte.checked; }
    if (t === 'out') { const com = [...f.querySelectorAll('[name=div]:checked')].map(x => x.value); if (base.quem && com.length) base.div = divisao(base.quem, com); base.mes = !!(E.mes?.checked && D().mesada[base.quem]); }
  }
  const nome = base.desc || (t === 'tr' ? 'Transferência' : cat(base.cat).nome);
  if (!o) {
    const l = { ...base, por: eu(), em: Date.now() }, rep = E.rep.value;
    if (rep === 'p') {
      const n = Math.round(+E.n.value); if (!(n >= 2 && n <= 120)) return 'As parcelas vão de 2 a 120.';
      l.v = Math.floor(v / n); if (!l.v) return 'O valor é pequeno demais para tantas parcelas.';
      l.x0 = v - l.v * n; l.rep = { k: 'p', n, off: 0, tot: n, ...(E.qd.value === 'p:u' && !l.card ? { u: true } : {}) };
    } else if (rep) l.rep = { k: rep === 'm' && E.qd.value === 'p:u' && !l.card ? 'u' : rep, n: null };
    if (rep === 'u') { l.d = proxUtil(d); if (l.acc) l.pago = l.d <= hoje() && E.pago.checked; }
    if (rep && !base.card && E.auto.checked) l.auto = true;
    if (rep && rep !== 'p' && !base.card && E.varia.checked) l.varia = true;
    if (E.qd.value === 'n') { l.semdia = true; l.pago = false; }
    ops.push(['lanc', novoId(), l]);
    if (a.compras) for (const id of a.compras) ops.push(['compra', id, null]);
    const desfaz = Loja.salvar(ops), vale = t === 'out' && base.pago && D().conta[base.acc]?.tipo === 'vale' && D().conta[base.acc]; // gastou no voucher: diz quanto ficou
    const resta = vale && Calc.saldos(D(), occ(), null, false)[base.acc];
    return fechar(vale ? `${nome}, ${reais(v)}. ${resta >= 0 ? `Restam ${reais(resta)} no ${vale.nome}.` : `Passou ${reais(-resta)} do que tinha no ${vale.nome}.`}` : `${nome}, ${reais(v)}. Salvo!`, desfaz);
  }
  const b = D().lanc[a.id], i = o.i, fica = { por: b.por, em: b.em, orig: b.orig, ext: b.ext, divida: b.divida }, auto = !!E.auto?.checked && !base.card, varia = !!E.varia?.checked && !base.card, semdia = !!b.semdia && base.d === o.d;
  if (!b.rep) ops.push(['lanc', a.id, { ...base, ...fica }]);
  else if (f.esc.value === 'um') ops.push(['lanc', a.id, { ...b, auto, varia, ex: { ...b.ex, [i]: base } }]);
  else { const ps = partirSerie(a.id, i, { ...base, auto, varia, semdia }, o), r = ps[ps.length - 1][2].rep, u = E.qd.value === 'p:u'; // mudar o dia pode trocar entre dia fixo e 5º dia útil
    if (d !== o.d) { if (r.k === 'm' && u) r.k = 'u'; else if (r.k === 'u' && !u) r.k = 'm'; else if (r.k === 'p') { if (u) r.u = true; else delete r.u; } } ops.push(...ps); }
  fechar(`${nome} atualizado.`, Loja.salvar(ops));
}
// "Este e os próximos": encerra a série antiga antes do item i e começa outra com os dados novos
function partirSerie(id, i, base, o) {
  const b = D().lanc[id], ex = {}, antes = {};
  for (const k in b.ex || {}) if (+k < i) antes[k] = b.ex[k]; else if (+k > i) { const e = b.ex[k], n = {}; if (e.del) n.del = true; if (e.pago !== undefined) n.pago = e.pago; if (Object.keys(n).length) ex[k - i] = n; }
  const igual = base.v === o.v, x0 = i === 0 && igual ? b.x0 || 0 : 0;
  const nova = { ...base, v: base.v - x0, x0, por: b.por, em: b.em, orig: b.orig, divida: b.divida, ex, rep: { ...b.rep, n: b.rep.n == null ? null : b.rep.n - i, ...(b.rep.k === 'p' ? { off: (b.rep.off || 0) + i } : {}) } };
  return i === 0 ? [['lanc', id, nova]] : [['lanc', id, { ...b, ex: antes, rep: { ...b.rep, n: i } }], ['lanc', novoId(), nova]];
}
function apagarLanc(id, i, escopo) {
  const b = D().lanc[id], op = !b.rep || (escopo === 'prox' && i === 0) ? null : escopo === 'um' ? { ...b, ex: { ...b.ex, [i]: { del: true } } } : { ...b, rep: { ...b.rep, n: i }, ex: Object.fromEntries(Object.entries(b.ex || {}).filter(([k]) => +k < i)) };
  fechar('Apagado.', Loja.salvar([['lanc', id, op]]));
}
F.apagar = a => ({ t: 'Apagar o quê?', corpo: h`<p>${D().lanc[a.id]?.desc || 'Este lançamento'} se repete.</p><div style="display:grid;gap:10px;margin:18px 0"><button type="button" class="bt larga" data-a="apagarl" data-id="${a.id}" data-i="${a.i}" data-e="um">Só este</button><button type="button" class="bt larga perigo" data-a="apagarl" data-id="${a.id}" data-i="${a.i}" data-e="prox">Este e os próximos</button></div>` });

F.previsao = () => {
  const m = mesAtual(), p = Calc.previsao(D(), occ(), m, hoje()), prox = Calc.faturasDevidas(D(), Calc.faturas(D(), occ()), '9999-12-31', hoje()).filter(x => x.inv === Calc.somaMes(m, 1)).reduce((t, x) => t + x.falta, 0);
  const l = (s, t, v) => h`<li><div class="li"><span class="tx">${t}</span><span class="num">${s} ${din(v)}</span></div></li>`;
  return { t: 'Como chegamos nesse número', corpo: h`${lista([l('', 'Vocês têm hoje', p.hoje), l('+', 'Falta receber', p.receber), l('−', 'Falta pagar', p.pagar), l('−', 'Faturas que vencem', p.faturas), p.transf !== 0 && l(p.transf < 0 ? '−' : '+', 'Transferências marcadas', Math.abs(p.transf))])}<div class="faixa"><span class="mut">Deve sobrar até ${dm(Calc.fimMes(m))}</span><b class="num" style="display:block;font:var(--pt) 32px/1.2 var(--fb);letter-spacing:-.02em">${din(p.sobra)}</b></div>${prox > 0 && h`<p class="mut" style="margin-top:14px">Fora dessa conta: ${din(prox)} já estão no cartão para ${nomeMes(Calc.somaMes(m, 1))}.</p>`}` };
};

/* Contas */
F.conta = a => {
  const c = a.id ? D().conta[a.id] : { tipo: a.tipo || 'corrente', cor: contas().length, fora: a.tipo === 'invest' }, usada = a.id && Object.values(D().lanc).some(l => l.acc === a.id || l.to === a.id || Object.values(l.ex || {}).some(e => e.acc === a.id || e.to === a.id));
  return {
    t: a.id ? 'Editar conta' : a.tipo === 'invest' ? 'Novo investimento' : 'Nova conta', bt: 'Salvar',
    corpo: h`${cp('nome', 'Nome', tx('nome', c.nome, 'required maxlength="40" placeholder="Ex.: Conta do dia a dia"'))}${!a.id && cp('ini', a.tipo === 'invest' ? 'Quanto está aplicado hoje?' : 'Quanto tem hoje?', vl('ini', 0), 'Se estiver no negativo, comece com -')}${cp('tipo', 'Tipo', sl('tipo', Object.entries(TIPO_CONTA).map(([k, v]) => [k, v[0]]), c.tipo))}${lig('fora', 'Deixar fora do total', c.fora, 'Para reserva, voucher e outro dinheiro que não paga as contas')}${paleta(c.cor)}`,
    depois(f) { f.tipo.addEventListener('change', () => { if (['invest', 'vale'].includes(f.tipo.value)) f.fora.checked = true; }); },
    apagar: a.id && (() => usada ? 'Esta conta tem lançamentos. Apague ou mude esses lançamentos antes.' : fechar('Conta apagada.', Loja.salvar([['conta', a.id, null]]))),
    salvar(f) { const n = f.nome.value.trim(); if (!n) return 'Dê um nome.'; fechar(a.id ? 'Conta atualizada.' : 'Conta criada.', Loja.salvar([['conta', a.id || novoId(), { ...c, nome: n, tipo: f.tipo.value, fora: f.fora.checked, cor: +f.cor.value, ini: a.id ? c.ini : lerDin(f.ini.value) }]])); },
  };
};
F.verconta = a => {
  const c = D().conta[a.id]; if (!c) return null; const s = Calc.saldos(D(), occ(), null, false)[a.id], inv = c.tipo === 'invest', r = rendeu(a.id);
  const outra = contas(x => x.id !== a.id)[0];
  return { t: c.nome, corpo: h`<div class="par2"><div><span>${inv ? 'Vale hoje' : 'Saldo'}</span><b class="num">${din(s)}</b></div>${inv && h`<div><span>Rendeu</span><b class="num ${r < 0 ? 'neg' : 'pos'}">${din(r)}</b></div>`}</div>
  <div style="display:grid;gap:10px;margin:20px 0">${inv && outra && h`<button type="button" class="bt larga" data-a="aplicar" data-id="${a.id}" data-s="1">Aplicar mais</button><button type="button" class="bt larga" data-a="aplicar" data-id="${a.id}" data-s="-1">Resgatar</button>`}<button type="button" class="bt larga" data-a="folha" data-f="saldo" data-id="${a.id}">${inv ? 'Atualizar valor' : 'Corrigir saldo'}</button><button type="button" class="bt larga" data-a="verconta" data-id="${a.id}">Ver lançamentos</button><button type="button" class="bt larga" data-a="folha" data-f="conta" data-id="${a.id}">Editar</button></div>` };
};
F.saldo = a => {
  const c = D().conta[a.id], inv = c.tipo === 'invest', s = Calc.saldos(D(), occ(), null, false)[a.id];
  return { t: inv ? 'Quanto vale hoje?' : 'Quanto tem no banco?', bt: 'Salvar', corpo: h`<p class="mut">No app está ${reais(s)}. ${inv ? 'A diferença entra como rendimento.' : 'A diferença entra como ajuste, sem contar como gasto.'}</p>${cp('novo', c.nome, vl('novo', s))}`,
    salvar(f) { const v = lerDin(f.novo.value) - s; if (!v) return fechar('O saldo já estava certo.'); fechar('Saldo atualizado.', Loja.salvar([['lanc', novoId(), { t: 'aj', v, d: hoje(), acc: a.id, desc: inv ? 'Rendimento' : 'Ajuste de saldo', por: eu(), em: Date.now() }]])); } };
};
F.ajuste = a => { const o = D().lanc[a.id]; return { t: o.desc || 'Ajuste', bt: 'Fechar', corpo: h`<div class="par2"><div><span>Valor</span><b class="num">${din(o.v)}</b></div><div><span>Dia</span><b>${dm(o.d)}</b></div></div><p class="mut" style="margin-top:12px">${o.t === 'ac' ? `${nomeP(o.de)} pagou ${nomeP(o.para)}.` : nomeC(o.acc) + '.'} Se errou, apague e faça de novo.</p>`, salvar() { fechar(); }, apagar: () => fechar('Apagado.', Loja.salvar([['lanc', a.id, null]])) }; };

/* Cartões */
F.cartao = a => {
  const c = a.id ? D().cartao[a.id] : { cor: cartoes().length + 1, fecha: '', vence: '' }, usado = a.id && Object.values(D().lanc).some(l => l.card === a.id || Object.values(l.ex || {}).some(e => e.card === a.id));
  const dia = (id, v) => h`<input class="in" id="${id}" name="${id}" type="number" inputmode="numeric" min="1" max="31" required value="${v}">`;
  return { t: a.id ? 'Editar cartão' : 'Novo cartão', bt: 'Salvar', corpo: h`${cp('nome', 'Nome', tx('nome', c.nome, 'required maxlength="40" placeholder="Ex.: Cartão da Ana"'), 'Não precisa do número do cartão.')}<div class="dois">${cp('fecha', 'Fecha no dia', dia('fecha', c.fecha))}${cp('vence', 'Vence no dia', dia('vence', c.vence))}</div>${cp('limite', 'Limite (opcional)', vl('limite', c.limite))}${contas(x => x.tipo !== 'invest').length > 0 && cp('cacc', 'Conta que paga a fatura', selConta('cacc', c.acc))}${paleta(c.cor)}`,
    apagar: a.id && (() => usado ? 'Este cartão tem compras. Apague essas compras antes.' : (location.hash = '#carteira', fechar('Cartão apagado.', Loja.salvar([['cartao', a.id, null]])))),
    salvar(f) { const n = f.nome.value.trim(), fe = +f.fecha.value, ve = +f.vence.value; if (!n) return 'Dê um nome.'; if (!(fe >= 1 && fe <= 31 && ve >= 1 && ve <= 31)) return 'Os dias vão de 1 a 31.'; if (fe === ve) return 'O fechamento e o vencimento são em dias diferentes.'; fechar(a.id ? 'Cartão atualizado.' : 'Cartão criado.', Loja.salvar([['cartao', a.id || novoId(), { nome: n, fecha: fe, vence: ve, limite: lerDin(f.limite.value), acc: f.cacc ? f.cacc.value.slice(2) : c.acc || null, cor: +f.cor.value }]])); } };
};
F.fatura = a => {
  const pg = a.pag && D().lanc[a.pag], card = pg ? pg.card : a.id, inv = pg ? pg.inv : a.m, c = D().cartao[card], x = Calc.fatura(D(), Calc.faturas(D(), occ(inv)), card, inv, hoje());
  if (!contas(k => k.tipo !== 'invest').length) return { t: 'Pagar fatura', corpo: h`<p>Cadastre primeiro a conta de onde o dinheiro vai sair.</p><div class="bts"><button type="button" class="bt forte" data-a="folha" data-f="conta">Cadastrar conta</button></div>` };
  return { t: pg ? 'Pagamento da fatura' : `Fatura ${c.nome}`, bt: pg ? 'Salvar' : 'Paguei', corpo: h`${cp('pv', 'Valor pago', vl('pv', pg ? pg.v : x.falta), 'Pagou só uma parte? Mude o valor e o resto continua em aberto.')}<div class="dois">${cp('pacc', 'Saiu de', selConta('pacc', pg ? pg.acc : c.acc || contaUsual('in').slice(2)))}${datas('pd', pg ? pg.d : hoje(), 'Dia')}</div>`,
    apagar: pg && (() => fechar('Pagamento apagado.', Loja.salvar([['lanc', a.pag, null]]))),
    salvar(f) { const v = lerDin(f.pv.value); if (!(v > 0)) return 'Digite o valor.'; if (!f.pd.value) return 'Escolha o dia.'; fechar('Pagamento anotado.', Loja.salvar([['lanc', a.pag || novoId(), { ...(pg || { por: eu(), em: Date.now() }), t: 'pag', v, d: f.pd.value, card, inv, acc: f.pacc.value.slice(2), desc: 'Fatura ' + c.nome }]])); } };
};

/* Planejamento */
F.orcamento = a => {
  const x = a.id && D().orcamento[a.id], livres = cats('out').filter(c => !D().orcamento[c.id]), media = id => { let t = 0; for (const k of [1, 2, 3]) t += Calc.mes(D(), occ(), Calc.somaMes(mesAtual(), -k)).cat[id] || 0; return Math.round(t / 3); };
  if (!a.id && !livres.length) return { t: 'Orçamento', corpo: h`<p>Todas as categorias já têm limite.</p>` };
  return { t: a.id ? cat(a.id).nome : 'Limite por mês', bt: 'Salvar', corpo: h`${!a.id && cp('oc', 'Categoria', sl('oc', livres.map(c => [c.id, c.nome])))}${cp('ov', 'Quanto por mês?', vl('ov', x?.v))}<p class="mut" id="med" style="font-size:15px;margin-top:6px"></p>${a.id && h`<div class="bts"><button type="button" class="bt" data-a="vercat" data-id="${a.id}">Ver os gastos</button></div>`}`,
    depois(f) { const s = () => { const m = media(a.id || f.oc.value); $('#med').textContent = m ? `Média dos últimos 3 meses: ${reais(m)}.` : ''; }; f.oc?.addEventListener('change', s); s(); },
    apagar: a.id && (() => fechar('Limite apagado.', Loja.salvar([['orcamento', a.id, null]]))),
    salvar(f) { const v = lerDin(f.ov.value); if (!(v > 0)) return 'Digite o valor.'; fechar('Limite salvo.', Loja.salvar([['orcamento', a.id || f.oc.value, { v }]])); } };
};
const ICM = [['alvo', 'Meta'], ['viagem', 'Viagem'], ['casa', 'Casa'], ['carro', 'Carro'], ['cofre', 'Reserva'], ['escola', 'Estudo'], ['bebe', 'Bebê'], ['presente', 'Presente']];
const icones = (l, v) => h`<fieldset style="border:0;padding:0;margin:14px 0 0"><legend style="font-weight:600;padding:0">Desenho</legend><div class="cats">${l.map(([k, n]) => h`<label><input type="radio" name="icone" value="${k}" ${cru(k === v ? 'checked' : '')}><span class="ic">${ic(k)}</span>${n}</label>`)}</div></fieldset>`;
F.meta = a => { const m = a.id ? D().meta[a.id] : { icone: 'alvo', dep: [], quem: a.quem || null }; if (a.id && m.quem && m.quem !== eu()) return { t: m.nome, corpo: h`<div class="par2"><div><span>Custa</span><b class="num">${din(m.alvo)}</b></div><div><span>Quem quer</span><b>${nomeP(m.quem)}</b></div></div>${m.obs && h`<p style="margin-top:12px">${m.obs}</p>`}${LINK.test(m.link || '') && h`<div class="bts"><a class="bt forte larga" href="${m.link}" target="_blank" rel="noopener noreferrer">Ver na loja</a></div>`}${m.res?.p === eu() && !m.feito && h`<div class="bts"><button type="button" class="bt" data-a="reservar" data-id="${a.id}">Desistir do presente</button></div>`}` }; return { t: a.id ? 'Editar meta' : 'Nova meta', bt: 'Salvar',
  corpo: h`${cp('nome', 'O que vocês querem?', tx('nome', m.nome, 'required maxlength="60" placeholder="Ex.: Praia em julho"'))}<div class="dois">${cp('alvo', 'Quanto custa?', vl('alvo', m.alvo))}${cp('ate', 'Até quando?', h`<input class="in" type="date" id="ate" name="ate" value="${m.data || ''}">`, 'Opcional')}</div>${!a.id && cp('jag', 'Já tem quanto?', vl('jag', 0))}${fixasGuardar(a.id).length > 0 && cp('mfixa', 'Alguma conta fixa já é para isso?', sl('mfixa', [['', 'Não'], ...fixasGuardar(a.id)], Object.keys(D().lanc).find(k => a.id && D().lanc[k].meta === a.id)), 'Cada vez que ela for paga, o valor entra aqui sozinho.')}${cp('mlink', 'Link da loja', h`<input class="in" id="mlink" name="mlink" type="url" inputmode="url" maxlength="1000" autocomplete="off" placeholder="https://" value="${m.link || ''}">`, 'Opcional')}${cp('mobs', 'Detalhes', tx('mobs', m.obs, 'maxlength="200" placeholder="Ex.: tamanho M, cor preta"'), 'Opcional')}${pessoas().length > 1 && cp('mquem', 'De quem é o desejo?', sl('mquem', [['', 'Da casa'], [eu(), 'Meu'], ...(m.quem && m.quem !== eu() ? [[m.quem, nomeP(m.quem)]] : [])], m.quem || ''))}${icones(ICM, m.icone || 'alvo')}${a.id && m.dep?.length > 0 && h`<h3 style="margin-top:20px">Já guardaram</h3>${lista(m.dep.map((x, k) => h`<li><div class="li" style="min-height:52px;padding:4px 0"><span class="tx">${dm(x.d)}${x.p && ' · ' + nomeP(x.p)}</span><span class="num">${din(x.v)}</span><button type="button" class="ib" data-a="depdel" data-id="${a.id}" data-k="${k}" aria-label="Apagar este valor">${ic('x')}</button></div></li>`))}`}`,
  apagar: a.id && (() => fechar('Meta apagada.', Loja.salvar([['meta', a.id, null]]))),
  salvar(f) { const n = f.nome.value.trim(), alvo = lerDin(f.alvo.value); if (!n) return 'Dê um nome.'; if (!(alvo > 0)) return 'Diga mais ou menos quanto custa.'; let link = f.mlink.value.trim(); if (link && !/^https?:/i.test(link)) link = 'https://' + link; if (link && !LINK.test(link)) return 'Confira o link. Copie o endereço inteiro da página da loja.'; const j = f.jag ? lerDin(f.jag.value) : 0; const id = a.id || novoId(), fx = f.mfixa?.value, liga = f.mfixa ? Object.entries(D().lanc).flatMap(([k, l]) => k === fx && l.meta !== id ? [['lanc', k, { ...l, meta: id }]] : k !== fx && l.meta === id ? [['lanc', k, { ...l, meta: null }]] : []) : []; fechar('Salvo.', Loja.salvar([...liga, ['meta', id, { ...m, quem: f.mquem ? f.mquem.value || null : m.quem || null, link: link || null, obs: f.mobs.value.trim() || null, nome: n, alvo, data: f.ate.value || null, icone: f.icone.value, dep: j > 0 ? [{ d: hoje(), v: j, p: eu() }] : m.dep || [] }]])); } }; };
// Contas fixas que podem alimentar uma meta, como uma poupança separada todo mês
const fixasGuardar = id => Object.entries(D().lanc).filter(([, l]) => l.t === 'out' && !l.card && l.rep && !['p', 's'].includes(l.rep.k) && l.desc && (!l.meta || l.meta === id || !D().meta[l.meta])).map(([k, l]) => [k, `${l.desc}, ${reais(l.v)}`]);
const mudaJogo = f => { const j = JSON.parse(JSON.stringify(D().config.jogo || {})); j.des ||= {}; j.pg ||= {}; f(j); return ['config', 'jogo', j]; };
// Comprou algo da lista de desejos: como foi, de onde saiu e em quantas vezes
F.comprei = a => {
  const m = D().meta[a.id]; if (!m) return null; if (!contas(c => c.tipo !== 'invest').length) return F.fatura({ id: '', m: mesAtual() });
  return { t: 'Compraram: ' + m.nome, bt: 'Salvar compra', corpo: h`<div class="seg"><label><input type="radio" name="como" value="v" checked>À vista</label><label><input type="radio" name="como" value="p">Parcelado</label></div>
    ${cp('cv', 'Quanto custou?', vl('cv', m.alvo))}${cp('cacc', 'Saiu de onde?', h`<select class="in" id="cacc" name="cacc">${opcoesConta(contaUsual('in'), true)}</select>`)}
    <div class="dois"><div data-parc hidden>${cp('cn', 'Quantas vezes?', h`<input class="in" id="cn" name="cn" type="number" inputmode="numeric" min="2" max="120" value="10">`)}</div>${datas('cd', hoje(), 'Dia da compra')}</div><div id="cx1" hidden>${datas('cd1', Calc.proxPagar(diasPagar()[0] || '10', Calc.somaDia(hoje(), 1)), 'Primeira parcela')}</div><p class="mut" id="cres" role="status" style="margin-top:8px"></p>
    ${cp('ccat', 'Categoria', sl('ccat', cats('out').map(c => [c.id, c.nome]), 'moradia'))}`,
    depois(f) { const g = () => { const p = f.como.value === 'p', k = f.cacc.value[0] === 'k', n = +f.cn.value, v = lerDin(f.cv.value); f.querySelector('[data-parc]').hidden = !p; $('#cx1').hidden = !p || k; $('#cres').textContent = p && n > 1 && v ? `${n} vezes de ${reais(Math.floor(v / n))}${k ? ', na fatura do cartão' : ''}.` : ''; }; g(); f.addEventListener('input', g); },
    salvar(f) {
      const v = lerDin(f.cv.value), p = f.como.value === 'p', n = p ? Math.round(+f.cn.value) : 1, card = f.cacc.value[0] === 'k' && f.cacc.value.slice(2), d = f.cd.value; if (!(v > 0)) return 'Digite quanto custou.'; if (!d || (p && !card && !f.cd1.value)) return 'Escolha o dia.'; if (p && !(n >= 2 && n <= 120)) return 'As parcelas vão de 2 a 120.'; if (Math.floor(v / n) < 1) return 'O valor é pequeno demais para tantas parcelas.';
      const l = { t: 'out', v, d, desc: m.nome, cat: f.ccat.value, por: eu(), em: Date.now(), pago: false }, id = novoId();
      if (card) { l.card = card; l.inv = Calc.faturaDe(D().cartao[card], d); } else { l.acc = f.cacc.value.slice(2); if (p) l.d = f.cd1.value; l.pago = !p && d <= hoje(); }
      if (p) { l.v = Math.floor(v / n); l.x0 = v - l.v * n; l.rep = { k: 'p', n, off: 0, tot: n }; }
      fechar('Parabéns pela conquista! A compra já está no Extrato.', Loja.salvar([['lanc', id, l], ['meta', a.id, { ...m, feito: { d, v, n, lanc: id } }]]));
    } };
};
// Quanto sobra do limite depois desta compra; a parcelada reserva o valor inteiro
const limiteDepois = (c, card, v) => { if (!(c.limite > 0) || atual?.args.id) return ''; const s = c.limite - Calc.limiteUsado(D(), occ(), card, hoje()) - v; return s < 0 ? ` Atenção: passa ${reais(-s)} do limite.` : v > 0 ? ` Sobram ${reais(s)} de limite.` : ` Limite livre: ${reais(s)}.`; };
// Holerite lido (ou digitado): escolhe qual salário atualizar
F.holerite = a => {
  const r = a.r || { itens: [], liquido: 0 }, L = Object.entries(D().lanc).filter(([, l]) => l.t === 'in' && l.rep && l.acc && D().conta[l.acc]?.tipo !== 'vale').map(([id, l]) => {
    const os = Calc.abrir({ ...D(), lanc: { [id]: l } }, Calc.somaMes(mesAtual(), 2)).filter(o => o.d >= Calc.somaDia(hoje(), -20)).sort((x, y) => x.d < y.d ? -1 : 1); return os[0] && { id, l, os }; }).filter(Boolean);
  if (!L.length) return { t: 'Holerite', corpo: h`<p>Antes, anote o salário como um recebimento que se repete. Depois o holerite acerta o valor.</p><div class="bts"><button type="button" class="bt forte larga" data-a="novo" data-t="in">Anotar salário</button></div>` };
  const ops = L.flatMap(x => x.os.slice(0, 3).map(o => ({ k: x.id + ':' + o.i, o, dif: Math.abs(o.v - r.liquido) + (r.quem && (o.quem || '') !== r.quem && !Importar.limpa(o.desc || '').includes(Importar.limpa(nomeP(r.quem))) ? 1e9 : 0) + (o.pago ? 1e8 : 0) }))), sug = [...ops].sort((x, y) => x.dif - y.dif || (x.o.d < y.o.d ? -1 : 1))[0];
  return { t: 'Conferir holerite', bt: 'Salvar', corpo: h`${a.r && (r.liquido ? h`<p class="${r.certo ? 'pos' : 'mut'}">${r.certo ? 'As contas do holerite bateram. Confira e salve.' : 'Achei este valor, mas não consegui conferir a conta toda. Compare com o papel.'}</p>` : h`<p class="neg">Não achei o valor líquido. Digite o que está no papel.</p>`)}
    ${cp('hv', 'Valor líquido', vl('hv', r.liquido))}${cp('hq', 'Qual recebimento é este?', sl('hq', ops.map(x => [x.k, `${x.o.desc || cat(x.o.cat).nome}, ${dm(x.o.d)} (${reais(x.o.v)})`]), sug.k))}
    ${lig('hpg', 'O dinheiro já caiu na conta', false)}${lig('hsempre', 'Usar este valor nos próximos meses também', false)}
    ${r.itens.length > 0 && h`<h3 style="margin-top:20px">O que está no holerite</h3>${lista(r.itens.map((x, k) => h`<li><div class="li" style="min-height:48px"><label class="lig" style="margin:0;flex:1"><input type="checkbox" name="hi" value="${k}" checked><span class="tx">${x.n}</span></label><span class="num ${x.d ? 'neg' : 'pos'}">${x.d ? '−' : '+'} ${reais(x.v)}</span></div></li>`))}<p class="mut leg">Desmarque o que não fizer sentido.</p>`}`,
    salvar(f) {
      const v = lerDin(f.hv.value); if (!(v > 0)) return 'Digite o valor líquido.'; const j = f.hq.value.lastIndexOf(':'), id = f.hq.value.slice(0, j), i = +f.hq.value.slice(j + 1), b = D().lanc[id];
      const hol = { itens: [...f.querySelectorAll('[name=hi]:checked')].map(x => r.itens[+x.value]), mes: r.mes || null }, e = { ...b.ex?.[i], v, hol, ...(f.hpg.checked ? { pago: true } : {}) };
      const nome = b.desc || cat(b.cat).nome; let n = { ...b, ex: { ...b.ex, [i]: e } };
      if (f.hsempre.checked) { // o que já passou guarda o valor antigo; daqui para a frente vale o novo
        const ex = { ...n.ex }; for (const o of Calc.abrir({ ...D(), lanc: { [id]: b } }, Calc.somaMes(mesAtual(), 1))) if (o.i < i && ex[o.i]?.v === undefined) ex[o.i] = { ...ex[o.i], v: o.v }; n = { ...n, v, x0: 0, ex }; }
      fechar(`${nome}: ${reais(v)}.`, Loja.salvar([['lanc', id, n]])); if (vista() === 'holerite') scrollTo(0, 0);
    } };
};
const mudaDatas = f => { const j = JSON.parse(JSON.stringify(D().config.datas || {})); j.l ||= {}; j.plano ||= {}; f(j); return ['config', 'datas', j]; };
F.data = a => {
  const x = a.id && D().config.datas?.l?.[a.id] || { tipo: 'niver', dia: hoje().slice(5) };
  return { t: a.id ? 'Editar data' : 'Nova data', bt: 'Salvar', corpo: h`${cp('ft', 'O que é?', sl('ft', [['niver', 'Aniversário'], ['casamento', 'Aniversário de casamento'], ['outra', 'Outra data']], x.tipo))}<div id="cxfn">${cp('fn', 'De quem, ou nome da data', tx('fn', x.nome, 'maxlength="40"'))}</div><div class="dois">${cp('fd', 'Dia', sl('fd', Array.from({ length: 31 }, (_, i) => [String(i + 1).padStart(2, '0'), i + 1]), x.dia.slice(3)))}${cp('fm', 'Mês', sl('fm', MESES.map((m, i) => [String(i + 1).padStart(2, '0'), Maiu(m)]), x.dia.slice(0, 2)))}</div>`,
    depois(f) { const g = () => { $('#cxfn').hidden = f.ft.value === 'casamento'; }; g(); f.addEventListener('input', g); },
    apagar: a.id && (() => fechar('Data apagada.', Loja.salvar([mudaDatas(j => { delete j.l[a.id]; })]))),
    salvar(f) { const t = f.ft.value, n = f.fn.value.trim(), m = +f.fm.value, d = +f.fd.value; if (t !== 'casamento' && !n) return 'Diga de quem é.'; if (d > new Date(2024, m, 0).getDate()) return 'Esse mês não tem esse dia.'; fechar('Data salva.', Loja.salvar([mudaDatas(j => { j.l[a.id || novoId().slice(0, 8)] = { tipo: t, nome: t === 'casamento' ? '' : n, dia: `${f.fm.value}-${f.fd.value}` }; })])); } };
};
// Quanto vai custar e de qual pagamento sai. Entra em "A pagar" como qualquer conta.
F.planejar = a => {
  const d = [...Festas.proximas(D().config.datas?.l, hoje()), ...Festas.comFeriados(hoje())].find(x => x.id === a.id); if (!d) return null; if (!contas(c => c.tipo !== 'invest').length) return F.fatura({ id: '', m: mesAtual() });
  const pl = (D().config.datas?.plano?.[Festas.chave(d)] || []).map(id => [id, D().lanc[id]]).filter(x => x[1]), pr = pl.find(x => x[1].fest !== 'festa'), fe = pl.find(x => x[1].fest === 'festa'), pagos = pl.some(x => x[1].pago);
  const ps = [...new Set(Array.from({ length: 14 }, (_, i) => diasPagar().map(x => Calc.proxPagar(x, Calc.somaMes(mesAtual(), i) + '-01'))).flat())].filter(x => x > hoje() && x <= d.quando).sort(), at = pl[0]?.[1].d || ps[ps.length - 1] || Calc.somaDia(d.quando, d.falta > 7 ? -7 : 0), ops = [...new Set([...ps.slice(-4), at])].sort();
  const nome = d.tipo === 'casamento' ? 'aniversário de casamento' : d.nome;
  return { t: Festas.titulo(d), bt: 'Salvar', corpo: h`<p class="mut">${Maiu(quantoFalta(d))}. O valor entra em “A pagar” e só sai do saldo quando vocês derem o ok.</p>${cp('gp', d.tipo === 'feriado' ? 'Quanto para presentes?' : 'Quanto para o presente?', vl('gp', pr?.[1].v))}${cp('gf', 'E para a festa?', vl('gf', fe?.[1].v), 'Se não for ter, deixe em branco')}${cp('gd', 'Sai de qual pagamento?', sl('gd', ops.map(x => [x, Maiu(quando(x))]), at))}${pagos && h`<p class="mut">O que já foi pago não muda.</p>`}`,
    salvar(f) {
      const ops = [], ids = [], põe = (v, x, tipo, desc, c) => { if (x?.[1].pago) return ids.push(x[0]); if (!(v > 0)) { if (x) ops.push(['lanc', x[0], null]); return; } const id = x?.[0] || novoId(); ids.push(id); ops.push(['lanc', id, { ...(x?.[1] || { t: 'out', acc: contaUsual('out').startsWith('c-') ? contaUsual('out').slice(2) : contaUsual('in').slice(2), por: eu(), em: Date.now(), pago: false, cat: c, desc, fest: tipo }), v, d: f.gd.value }]); };
      põe(lerDin(f.gp.value), pr, 'presente', `Presente: ${nome}`, 'presentes'); põe(lerDin(f.gf.value), fe, 'festa', `Festa: ${nome}`, 'lazer');
      if (!ops.length && !ids.length) return 'Digite o valor do presente ou da festa.'; ops.push(mudaDatas(j => { j.plano[Festas.chave(d)] = ids; })); fechar(ids.length ? 'Planejado! Já está em “A pagar”.' : 'Plano apagado.', Loja.salvar(ops));
    } };
};
// Presente surpresa: entra no Extrato sem dizer o que é nem para quem
F.presente = a => {
  const m = D().meta[a.id]; if (!m?.res || m.res.p !== eu()) return null; const dono = nomeP(m.quem);
  if (m.res.ok) return { t: 'Entregou o presente?', bt: 'Já entreguei', corpo: h`<p>${m.nome} sai da lista de ${dono}, que vai ver que foi presente seu.</p>`, salvar() { fechar('Que legal! Presente entregue.', Loja.salvar([['meta', a.id, { ...m, res: null, feito: { d: hoje(), v: m.res.v || m.alvo, n: 1, de: eu() } }]])); } };
  if (!contas(c => c.tipo !== 'invest').length) return F.fatura({ id: '', m: mesAtual() });
  return { t: 'Comprou o presente?', bt: 'Salvar', corpo: h`<p class="mut">No Extrato vai aparecer só “Presente surpresa”, para ${dono} não descobrir.</p>${cp('cv', 'Quanto custou?', vl('cv', m.alvo))}<div class="dois">${cp('cacc', 'Saiu de onde?', h`<select class="in" id="cacc" name="cacc">${opcoesConta(contaUsual('in'), true)}</select>`)}${datas('cd', hoje(), 'Dia')}</div>`,
    salvar(f) { const v = lerDin(f.cv.value), d = f.cd.value, card = f.cacc.value[0] === 'k' && f.cacc.value.slice(2); if (!(v > 0)) return 'Digite quanto custou.'; if (!d) return 'Escolha o dia.';
      const l = { t: 'out', v, d, desc: 'Presente surpresa', cat: 'presentes', por: eu(), quem: eu(), em: Date.now(), pago: !card && d <= hoje(), ...(card ? { card, inv: Calc.faturaDe(D().cartao[card], d) } : { acc: f.cacc.value.slice(2) }) };
      fechar('Anotado em segredo.', Loja.salvar([['lanc', novoId(), l], ['meta', a.id, { ...m, res: { ...m.res, ok: true, v } }]])); } };
};
F.desafio = a => {
  const x = a.id ? Jogo.desafios(D())[a.id] : { castigo: 0 }, ms = Object.entries(D().meta); if (!x) return null;
  return { t: a.id ? 'Editar desafio' : 'Novo desafio', bt: 'Salvar', corpo: h`${cp('dcat', 'Gastar menos com o quê?', sl('dcat', cats('out').map(c => [c.id, c.nome]), x.cat))}${cp('dquem', 'De quem é o desafio?', sl('dquem', [['', 'Da casa toda'], ...pessoas().map(p => [p.id, p.nome])], x.quem))}${cp('dv', 'Limite por mês', vl('dv', x.v))}
    <h3 style="margin-top:22px">Se passar do limite</h3>${cp('dcas', 'Castigo', vl('dcas', x.castigo), 'Opcional. Além do castigo, vocês perdem 20 pontos.')}${ms.length > 0 && cp('dmeta', 'O castigo vai para', sl('dmeta', [['', 'Nenhuma meta'], ...ms.map(([id, m]) => [id, m.nome])], x.meta))}`,
    apagar: a.id && (() => fechar('Desafio apagado.', Loja.salvar([mudaJogo(j => { delete j.des[a.id]; })]))),
    salvar(f) { const v = lerDin(f.dv.value); if (!(v > 0)) return 'Digite o limite do mês.'; fechar('Desafio valendo!', Loja.salvar([mudaJogo(j => { j.des[a.id || novoId().slice(0, 8)] = { cat: f.dcat.value, quem: f.dquem.value || null, v, castigo: lerDin(f.dcas.value) || 0, meta: f.dmeta?.value || null, desde: x.desde || mesAtual() }; })])); } };
};
F.conquista = a => { const l = Jogo.MEDALHAS.filter(x => a.ids.includes(x.id)), r = recado(occ()); return { t: l.length === 1 ? 'Conquista nova!' : `${l.length} conquistas novas!`, corpo: h`<ul class="medalhas festa">${l.map(x => h`<li class="on"><span class="ic">${ic(x.icone)}</span><b>${x.nome}</b><small>+20 pontos</small></li>`)}</ul>${r?.bom && h`<p style="text-align:center">${r.t}</p>`}<div class="bts"><button type="button" class="bt forte larga" data-a="verconquistas">Ver todas</button></div>` }; };
F.guardar = a => { const m = D().meta[a.id]; return { t: m.nome, bt: 'Salvar', corpo: h`${cp('gv', 'Quanto guardaram?', vl('gv', 0), 'Tirou dinheiro da meta? Comece com -')}`,
  salvar(f) { const v = lerDin(f.gv.value); if (!v) return 'Digite o valor.'; if (guardado(a.id) + v < 0) return 'A meta não tem tudo isso.'; fechar(guardado(a.id) + v >= m.alvo ? 'Meta alcançada!' : 'Anotado.', Loja.salvar([['meta', a.id, { ...m, dep: [...(m.dep || []), { d: hoje(), v, p: eu() }] }]])); } }; };
F.mesada = a => { const l = pessoas().filter(p => !D().mesada[p.id]); if (!a.id && !l.length) return { t: 'Mesada', corpo: h`<p>Todo mundo já tem mesada. Para um filho, cadastre a pessoa primeiro.</p>` };
  return { t: a.id ? 'Mesada: ' + nomeP(a.id) : 'Nova mesada', bt: 'Salvar', corpo: h`${!a.id && cp('mp', 'De quem?', sl('mp', l.map(p => [p.id, p.nome])))}${cp('mv', 'Quanto por mês?', vl('mv', D().mesada[a.id]?.v))}`,
    apagar: a.id && (() => fechar('Mesada apagada.', Loja.salvar([['mesada', a.id, null]]))),
    salvar(f) { const v = lerDin(f.mv.value); if (!(v > 0)) return 'Digite o valor.'; fechar('Mesada salva.', Loja.salvar([['mesada', a.id || f.mp.value, { v }]])); } }; };
F.acerto = a => ({ t: 'Acertar as contas', bt: 'Anotar acerto', corpo: h`<p>${nomeP(a.de)} pagou ${nomeP(a.para)}.</p>${cp('av', 'Valor', vl('av', +a.v))}<p class="mut" style="font-size:15px;margin-top:8px">Zera a dívida entre vocês. Não mexe no saldo das contas.</p>`,
  salvar(f) { const v = lerDin(f.av.value); if (!(v > 0)) return 'Digite o valor.'; fechar('Acerto anotado.', Loja.salvar([['lanc', novoId(), { t: 'ac', v, d: hoje(), de: a.de, para: a.para, desc: 'Acerto', por: eu(), em: Date.now() }]])); } });

/* Dívidas */
F.divida = a => {
  const d = a.id && D().divida[a.id];
  if (d) {
    const f0 = Calc.dividaFalta(D(), occ(), a.id), dev = d.dir === 'devo', temS = Object.values(D().lanc).some(l => l.divida === a.id && l.rep);
    return { t: d.nome, corpo: h`${d.quem && d.quem !== d.nome && h`<p class="mut" style="margin-bottom:10px">${dev ? 'Para' : 'De'} ${d.quem}</p>`}<div class="par2"><div><span>${dev ? 'Falta pagar' : 'Falta receber'}</span><b class="num">${din(f0)}</b></div><div><span>${dev ? 'Já pagaram' : 'Já receberam'}</span><b class="num">${din(d.total - f0)}</b></div></div>${barrinha(d.total ? (d.total - f0) / d.total * 100 : 0)}${d.nota && h`<p style="margin-top:12px">${d.nota}</p>`}${temS ? h`<p class="mut" style="margin-top:14px">As parcelas aparecem no extrato e em “A pagar”. Toque em “${dev ? 'Paguei' : 'Recebi'}” quando acontecer.</p>${dev && f0 > 0 && Object.entries(D().lanc).filter(([k, l]) => l.divida === a.id && l.rep?.k === 'p' && !l.card && abertas(k).length).map(([k]) => h`<div class="bts"><button type="button" class="bt larga" data-a="folha" data-f="antecipar" data-id="${k}">Antecipar parcelas</button></div>`)}` : f0 > 0 && h`<div class="bts"><button type="button" class="bt forte larga" data-a="folha" data-f="pagardivida" data-id="${a.id}">${dev ? 'Paguei' : 'Recebi'}</button>${dev && h`<button type="button" class="bt larga" data-a="folha" data-f="parcelar" data-id="${a.id}">Combinei parcelas</button>`}</div>`}`,
      apagar: () => { const ops = [['divida', a.id, null]]; for (const [id, l] of Object.entries(D().lanc)) if (l.divida === a.id) { // guarda o que já foi pago, tira o que ainda viria
          const pg = l.rep ? Object.entries(l.ex || {}).filter(([, e]) => e.pago).map(([k]) => +k).concat(l.pago && l.ex?.[0]?.pago !== false ? [0] : []) : l.pago ? [0] : [], ult = Math.max(-1, ...pg);
          if (ult < 0) ops.push(['lanc', id, null]); else if (l.rep) { const ex = { ...l.ex }; for (let k = 0; k < ult; k++) if (!pg.includes(k)) ex[k] = { del: true }; for (const k in ex) if (+k > ult) delete ex[k]; ops.push(['lanc', id, { ...l, divida: null, ex, rep: { ...l.rep, n: ult + 1 } }]); } else ops.push(['lanc', id, { ...l, divida: null }]); }
        fechar('Dívida apagada. O que já foi pago continua no extrato.', Loja.salvar(ops)); } };
  }
  const rec = a.dir === 'receber', radar = a.modo === 'radar', parc = a.modo === 'parc';
  return { t: radar ? 'Dívida no radar' : parc ? 'Dívida com parcelas' : 'Dívida ou empréstimo', bt: 'Salvar', corpo: h`${radar && h`<p class="mut">Fica só anotada. Não desconta do orçamento até vocês tocarem em “Paguei”.</p>`}<div class="seg" ${cru(radar || parc ? 'hidden' : '')}><label><input type="radio" name="dir" value="devo" ${cru(rec ? '' : 'checked')}>Nós devemos</label><label><input type="radio" name="dir" value="receber" ${cru(rec ? 'checked' : '')}>Devem a nós</label></div>${cp('dq', 'Com quem?', tx('dq', '', 'maxlength="60" placeholder="Nome da pessoa, loja ou banco"'))}${cp('nome', 'Para quê? (opcional)', tx('nome', '', 'maxlength="60" placeholder="Ex.: Geladeira"'))}${cp('total', 'Quanto falta no total?', vl('total', 0))}<div class="dois" ${cru(radar ? 'hidden' : '')}>${cp('dn', 'Em quantas vezes?', h`<input class="in" id="dn" name="dn" type="number" inputmode="numeric" min="0" max="600" value="${parc ? 2 : 0}">`, parc ? '' : '0 se não tem parcela')}${datas('dd', proxDia(), 'Próxima, paga em')}</div><p class="mut" id="dvd" style="font-size:15px;margin-top:6px"></p>${contas(c => c.tipo !== 'invest').length > 0 && !radar && h`${cp('dacc', 'Conta', selConta('dacc', contaUsual('in').slice(2)))}${lig('mexe', h`<span id="mexer"></span>`, false, 'Muda o saldo sem contar como gasto nem recebimento')}`}`,
    depois(f) { const m = () => { if ($('#mexer')) $('#mexer').textContent = f.dir.value === 'devo' ? 'O dinheiro entrou na conta hoje' : 'O dinheiro saiu da conta hoje'; }; m(); f.addEventListener('input', () => { m(); const n = +f.dn.value, v = lerDin(f.total.value); $('#dvd').textContent = n > 0 && v ? `${n} de ${reais(Math.floor(v / n))}` : ''; }); },
    salvar(f) {
      const n = Math.round(+f.dn.value || 0), total = lerDin(f.total.value), dq = f.dq.value.trim(), nome = f.nome.value.trim() || dq, dir = f.dir.value, id = novoId();
      if (!nome) return 'Diga com quem é.'; if (!(total > 0)) return 'Digite quanto falta.'; if (n < 0 || n > 600) return 'São até 600 parcelas.'; if (n && !f.dd.value) return 'Quando vence a próxima?'; if (n && !f.dacc) return 'Cadastre uma conta antes.'; if (n && Math.floor(total / n) < 1) return 'O valor é pequeno demais para tantas parcelas.';
      const ops = [['divida', id, { nome, dir, total, d: hoje(), quem: dq || null }]];
      if (f.mexe?.checked) ops.push(['lanc', novoId(), { t: 'aj', v: dir === 'devo' ? total : -total, d: hoje(), acc: f.dacc.value.slice(2), desc: `Empréstimo: ${nome}`, por: eu(), em: Date.now() }]);
      if (n) { const v = Math.floor(total / n); ops.push(['lanc', novoId(), { t: dir === 'devo' ? 'out' : 'in', v, x0: total - v * n, d: f.dd.value, desc: nome, cat: dir === 'devo' ? 'dividas' : 'outrosin', acc: f.dacc.value.slice(2), pago: false, por: eu(), em: Date.now(), divida: id, rep: { k: 'p', n, off: 0, tot: n } }]); }
      fechar(n || dir !== 'devo' ? 'Dívida anotada.' : 'Anotada no radar. Não mexe no orçamento.', Loja.salvar(ops));
    } };
};
// Parcelas que ainda não foram pagas, da primeira para a última
const abertas = id => Calc.abrir({ ...D(), lanc: { [id]: D().lanc[id] } }, '2099-12').filter(o => !o.pago).sort((a, b) => a.i - b.i);
// Antecipar: quita as últimas parcelas de uma vez, quase sempre com desconto
F.antecipar = a => {
  const b = D().lanc[a.id], l = b ? abertas(a.id) : []; if (!l.length) return null;
  const tirar = n => l.slice(-n), soma = n => tirar(n).reduce((t, o) => t + o.v, 0);
  return { t: 'Antecipar parcelas', bt: 'Paguei', corpo: h`<p>${b.desc || 'Compra'}: ${l.length === 1 ? 'falta 1 parcela' : `faltam ${l.length} parcelas`}, ${reais(soma(l.length))} no total.</p>
    ${cp('an', 'Quantas vão antecipar?', h`<input class="in" id="an" name="an" type="number" inputmode="numeric" min="1" max="${l.length}" value="${l.length}" required>`, 'Saem as últimas do carnê. Para quitar tudo, deixe o número inteiro.')}${cp('av', 'Quanto pagaram, já com o desconto?', vl('av', 0))}<p class="pos" id="aeco" role="status" style="font-weight:600;min-height:24px;margin:8px 0 0"></p>
    <div class="dois">${cp('aacc', 'Saiu de', selConta('aacc', b.acc))}${datas('ad', hoje(), 'Dia')}</div>`,
    depois(f) { const m = () => { const n = Math.min(l.length, Math.max(1, Math.round(+f.an.value || 1))), v = lerDin(f.av.value), e = soma(n) - v; $('#aeco').textContent = !v ? `Sem desconto seriam ${reais(soma(n))}.` : e > 0 ? `Economia de ${reais(e)}!` : ''; }; m(); f.addEventListener('input', m); },
    salvar(f) {
      const n = Math.round(+f.an.value), v = lerDin(f.av.value); if (!(n >= 1 && n <= l.length)) return `Escolha de 1 a ${l.length} parcelas.`; if (!(v > 0)) return 'Digite quanto pagaram.'; if (!f.ad.value) return 'Escolha o dia.';
      const ex = { ...b.ex }, e = soma(n) - v; for (const o of tirar(n)) ex[o.i] = { del: true };
      const ops = [['lanc', a.id, { ...b, ex }], ['lanc', novoId(), { t: 'out', v, d: f.ad.value, desc: `${b.desc || 'Compra'}, ${n === 1 ? '1 parcela antecipada' : `${n} parcelas antecipadas`}`, cat: b.cat, acc: f.aacc.value.slice(2), pago: true, por: eu(), em: Date.now(), ...(b.divida ? { divida: b.divida } : {}) }]];
      if (b.divida && D().divida[b.divida]) ops.push(['divida', b.divida, { ...D().divida[b.divida], total: D().divida[b.divida].total - e }]);
      fechar(e > 0 ? `Pronto! Vocês economizaram ${reais(e)}.` : 'Parcelas antecipadas.', Loja.salvar(ops));
    } };
};
F.pagardivida = a => { const d = D().divida[a.id], dev = d.dir === 'devo', f0 = Calc.dividaFalta(D(), occ(), a.id); if (!contas(c => c.tipo !== 'invest').length) return F.fatura({ id: '', m: mesAtual() }); return { t: d.nome, bt: 'Salvar', corpo: h`${cp('dv', dev ? 'Quanto pagaram?' : 'Quanto receberam?', vl('dv', f0), `Falta ${reais(f0)}. Pagou só uma parte? Mude o valor.`)}<div class="dois">${cp('dacc', dev ? 'Saiu de' : 'Entrou em', selConta('dacc', contaUsual('in').slice(2)))}${datas('dd', hoje(), 'Dia')}</div>`,
  salvar(f) { const v = lerDin(f.dv.value); if (!(v > 0)) return 'Digite o valor.'; if (!f.dd.value) return 'Escolha o dia.'; fechar('Anotado.', Loja.salvar([['lanc', novoId(), { t: dev ? 'out' : 'in', v, d: f.dd.value, desc: d.nome, cat: dev ? 'dividas' : 'outrosin', acc: f.dacc.value.slice(2), pago: true, por: eu(), em: Date.now(), divida: a.id }]])); } }; };

// Uma dívida do radar que virou acordo: passa a ter data e entra na previsão
F.parcelar = a => { const d = D().divida[a.id], f0 = Calc.dividaFalta(D(), occ(), a.id); if (!contas(c => c.tipo !== 'invest').length) return F.fatura({ id: '', m: mesAtual() }); return { t: 'Combinei parcelas', bt: 'Salvar', corpo: h`<p class="mut">${d.nome}: faltam ${reais(f0)}. As parcelas passam a entrar na previsão, e cada uma só sai do saldo com o ok de vocês.</p><div class="dois">${cp('pn', 'Quantas?', h`<input class="in" id="pn" name="pn" type="number" inputmode="numeric" min="1" max="600" value="2">`)}${datas('pd', proxDia(), 'Primeira, paga em')}</div>${cp('pv', 'Valor de cada uma', vl('pv', Math.floor(f0 / 2)))}${cp('pacc', 'Conta', selConta('pacc', contaUsual('in').slice(2)))}`,
  depois(f) { f.pn.addEventListener('input', () => { const n = +f.pn.value; if (n > 0) f.pv.value = semR(Math.floor(f0 / n)); }); },
  salvar(f) { const n = Math.round(+f.pn.value), v = lerDin(f.pv.value); if (!(n >= 1 && n <= 600)) return 'São de 1 a 600 parcelas.'; if (!(v > 0)) return 'Digite o valor da parcela.'; if (!f.pd.value) return 'Quando vence a primeira?';
    const resto = Math.floor(f0 / n) === v ? f0 - v * n : 0; // centavos que não dividem certo; valor diferente quer dizer juros ou desconto
    fechar('Acordo anotado. Entrou na previsão.', Loja.salvar([['divida', a.id, { ...d, total: d.total - f0 + v * n + resto }], ['lanc', novoId(), { t: 'out', v, x0: resto, d: f.pd.value, desc: d.nome, cat: 'dividas', acc: f.pacc.value.slice(2), pago: false, por: eu(), em: Date.now(), divida: a.id, rep: { k: 'p', n, off: 0, tot: n } }]])); } }; };

/* Pessoas, categorias, acesso */
F.pessoa = a => {
  const p = a.id ? D().pessoa[a.id] : { cor: pessoas().length, peso: 1 }, usada = a.id && Object.values(D().lanc).some(l => [l.quem, l.por, l.de, l.para].includes(a.id) || l.div?.some(x => x.p === a.id) || Object.values(l.ex || {}).some(e => e.quem === a.id));
  return { t: a.id ? p.nome : 'Nova pessoa', bt: 'Salvar', corpo: h`${cp('nome', 'Nome', tx('nome', p.nome, 'required maxlength="40"'))}${paleta(p.cor)}<details style="margin-top:10px"><summary>${ic('baixo')}Divisão desigual</summary>${cp('peso', 'Peso nas divisões', h`<input class="in" id="peso" name="peso" type="number" inputmode="decimal" min="0.1" max="100" step="0.1" value="${p.peso || 1}">`, 'Todos com 1 dividem igual. Se uma pessoa tem 2 e a outra 1, a primeira paga dois terços.')}</details>${a.id && Loja.eu.admin && !Loja.demo && a.id !== eu() && h`<div class="bts"><button type="button" class="bt" data-a="convidar" data-id="${a.id}">${ic('link')}${p.login ? 'Link para trocar a senha' : 'Convidar'}</button>${p.login && h`<button type="button" class="bt perigo" data-a="tiraracesso" data-id="${a.id}">Remover acesso</button>`}</div>`}`,
    apagar: a.id && a.id !== eu() && (() => p.login ? 'Remova o acesso desta pessoa antes.' : usada ? 'Esta pessoa aparece em lançamentos, então precisa continuar aqui.' : fechar('Pessoa apagada.', Loja.salvar([['mesada', a.id, null], ['pessoa', a.id, null]]))),
    salvar(f) { const n = f.nome.value.trim(), w = +f.peso.value; if (!n) return 'Escreva o nome.'; if (!(w > 0 && w <= 100)) return 'O peso precisa ser maior que zero.'; fechar('Salvo.', Loja.salvar([['pessoa', a.id || novoId(), { ...p, nome: n, cor: +f.cor.value, peso: w }]])); } };
};
const ICC = [['outros', 'Formas'], ['coracao', 'Coração'], ['cafe', 'Café'], ['livro', 'Livro'], ['ferramenta', 'Reparo'], ['academia', 'Treino'], ['pet', 'Pet'], ['onibus', 'Ônibus'], ['fone', 'Celular'], ['viagem', 'Viagem'], ['presente', 'Presente'], ['trabalho', 'Trabalho']];
F.categoria = a => { const c = a.id ? D().categoria[a.id] : { tipo: 'out', icone: 'outros' }, usada = a.id && Object.values(D().lanc).some(l => l.cat === a.id || Object.values(l.ex || {}).some(e => e.cat === a.id)); return { t: a.id ? 'Editar categoria' : 'Nova categoria', bt: 'Salvar',
  corpo: h`${cp('nome', 'Nome', tx('nome', c.nome, 'required maxlength="40"'))}${!a.id && h`<div class="seg" style="margin-top:14px"><label><input type="radio" name="tipo" value="out" checked>Gasto</label><label><input type="radio" name="tipo" value="in">Recebido</label></div>`}${icones(ICC, c.icone)}`,
  apagar: a.id && (() => usada ? 'Esta categoria está em uso. Mude esses lançamentos antes.' : fechar('Categoria apagada.', Loja.salvar([['orcamento', a.id, null], ['categoria', a.id, null]]))),
  salvar(f) { const n = f.nome.value.trim(); if (!n) return 'Dê um nome.'; fechar('Categoria salva.', Loja.salvar([['categoria', a.id || novoId(), { nome: n, tipo: a.id ? c.tipo : f.tipo.value, icone: f.icone.value }]])); } }; };
F.convite = a => ({ t: 'Convite para ' + nomeP(a.id), corpo: h`<p>Mande este link só para ${nomeP(a.id)}. Ele vale 7 dias e funciona uma vez.</p><code class="cod" id="copiar">${a.link}</code><div class="bts"><button type="button" class="bt forte larga" data-a="copiar">Copiar link</button></div>` });
F.senha = () => ({ t: 'Trocar senha', bt: 'Trocar', corpo: h`${cp('sa', 'Senha atual', h`<input class="in" id="sa" name="sa" type="password" autocomplete="current-password" required>`)}${cp('sn', 'Senha nova', h`<input class="in" id="sn" name="sn" type="password" autocomplete="new-password" minlength="8" required>`, 'Pelo menos 8 caracteres. Os outros aparelhos vão pedir a senha de novo.')}`,
  async salvar(f) { try { await Loja.pedir('senha', { atual: f.sa.value, nova: f.sn.value }); } catch (e) { return e.message; } fechar('Senha trocada.'); } });
F.chave = a => { const e = a.endereco; return { t: 'Chave do Muse', corpo: h`<p>Copie agora: por segurança, a chave não aparece de novo.</p><code class="cod" id="copiar">${a.chave}</code><div class="bts"><button type="button" class="bt forte" data-a="copiar">Copiar chave</button></div>
  <h3 style="margin-top:22px">Como ligar no Muse</h3><p class="mut" style="margin-top:6px">Peça a ele para criar um conector próprio com o texto abaixo. Quando ele pedir a chave, cole no campo seguro, não na conversa.</p><code class="cod" id="copiar2">Crie um conector chamado Juntin.
Servidor MCP: ${a.mcp || e + '/mcp.php'}
Autenticação: cabeçalho Authorization: Bearer (vou informar a chave no campo seguro)
Se preferir API comum, a descrição OpenAPI está em ${a.api || e + '/muse.php?acao=openapi'}
Use para registrar gastos e recebimentos da família, em reais.</code><div class="bts"><button type="button" class="bt" data-a="copiar" data-de="copiar2">Copiar texto</button></div>` }; };
F.instalar = () => {
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1), and = /Android/.test(navigator.userAgent);
  const passos = l => h`<ol style="margin:10px 0 0;padding-left:22px;line-height:1.9">${l.map(x => h`<li>${x}</li>`)}</ol>`;
  const i = passos([h`Abra este endereço no <b>Safari</b>`, h`Toque em <b>Compartilhar</b>, o quadrado com a seta para cima`, h`Toque em <b>Adicionar à Tela de Início</b> e em <b>Adicionar</b>`]);
  const a = passos([h`Abra este endereço no <b>Chrome</b>`, h`Toque nos <b>três pontinhos</b>, no alto da tela`, h`Toque em <b>Adicionar à tela inicial</b> e em <b>Instalar</b>`]);
  return { t: 'Baixar no celular', corpo: h`<p>O Juntin fica com o próprio ícone, junto dos outros apps, e abre em tela cheia.</p>${!and && h`<h3 style="margin-top:18px">No iPhone</h3>${i}`}${!ios && h`<h3 style="margin-top:18px">No Android</h3>${a}`}<p class="mut" style="margin-top:16px">Na primeira vez, ele pode pedir seu e-mail e sua senha de novo.</p>` };
};
F.confirma = a => ({ t: a.t, bt: a.bt, perigo: true, corpo: h`<p>${a.p}</p>`, salvar: () => CONF[a.f](a) });

// Link para outra família criar a própria casa
F.familia = a => ({ t: 'Chamar outra família', corpo: h`<p>Mande este link para uma pessoa da família. Ela cria a casa, com nome e senha dela, e depois chama quem quiser.</p><code class="cod" id="copiar">${a.link}</code><div class="bts">${navigator.share && h`<button type="button" class="bt forte larga" data-a="mandar" data-de="copiar" data-txt="Crie a casa da sua família no Juntin:">Mandar por mensagem</button>`}<button type="button" class="bt larga ${!navigator.share && 'forte'}" data-a="copiar">Copiar link</button></div><p class="mut leg">Vale 7 dias e funciona uma vez. Os dados ficam separados, mas no mesmo banco que você administra. Avise a família disso.</p>` });

// Passo a passo: o que fazer em cada situação, com pedaços das próprias telas como desenho
const TOUR = [
  { i: 'casa', t: 'Bem-vindos ao Juntin!', p: 'Aqui a casa inteira cuida do dinheiro no mesmo lugar. O que um anota, o outro vê na hora. São 7 passos rápidos.', d: () => h`<div style="display:grid;place-items:center;padding:18px 0;color:var(--tit);font-size:44px">${cru(LOGO)}</div>` },
  { i: 'carteira', t: '1. Diga quanto vocês têm', p: 'Em Carteira, crie a conta e o valor de hoje. Tem voucher de alimentação? Crie também: ele fica separado e só paga comida.', d: () => mk(lin('carteira', 'Conta da casa', 'Conta corrente', 'R$ 1.200,00'), lin('comida', 'Voucher', 'Mercado e restaurante', 'R$ 600,00')) },
  { i: 'calendario', t: '2. Escolha os dias de pagar', p: 'Diga em que dias o dinheiro entra, como o 5º dia útil e o dia 20. O Juntin separa as contas por pagamento e avisa se não for dar.', d: () => mk(h`<h3 class="grupo"><button type="button" tabindex="-1">${ic('baixo')}<span>Sexta, dia 5<small>4 itens</small></span><b class="num">R$ 1.850,00</b></button></h3><p class="mut fecho" style="margin:8px 0">Recebem R$ 3.000,00 · sobram <b class="pos">R$ 1.150,00</b></p>`) },
  { i: 'repete', t: '3. Anote o que se repete', p: 'Salário, aluguel, luz, parcelas: anote uma vez, em “Mais opções”, e escolha em “Repete?”. Ele aparece sozinho todo mês.', d: () => mk(lin('trabalho', 'Salário', 'Todo 5º dia útil', '+ R$ 3.000,00'), lin('casa', 'Aluguel', 'Todo mês, vence dia 10', 'R$ 1.100,00')) },
  { i: 'desce', t: '4. No dia a dia, toque em Gastei', p: 'Digite o valor, escolha a categoria e salve. O gasto é da casa. Só escolha um nome se for pessoal, como um almoço.', d: () => mk(h`<div class="verbos" style="margin:0"><button type="button" tabindex="-1">${ic('desce')}Gastei</button><button type="button" tabindex="-1">${ic('sobe')}Recebi</button><button type="button" tabindex="-1">${ic('troca')}Transferi</button></div>`) },
  { i: 'ok', t: '5. Pagou? Toque em Paguei', p: 'Nada sai do saldo sem o ok de vocês. Quando pagarem uma conta, toquem em Paguei. Quando o salário cair, em Recebi.', d: () => mk(lin('luz', 'Energia', 'vence dia 10', 'R$ 180,00', 'Paguei')) },
  { i: 'lapis', t: '6. Mudou o valor? Atualize', p: 'Toque no valor da conta e digite o novo, só para este mês ou para os próximos. Se o saldo não bater com o banco, vá em Carteira, toque na conta e em “Corrigir saldo”.', d: () => mk(h`<div class="li pg" style="border:0"><span class="tx"><b>Energia</b><small>toque no valor para mudar</small></span><span class="num vale" style="text-decoration:underline dotted;text-underline-offset:5px">R$ 180,00</span></div>`) },
  { i: 'pessoas', t: '7. Chame quem mora com você', p: 'Em Mais, abra Pessoas e toque em Convidar. Cada um entra com a própria senha. Aproveite e ligue os Avisos: o Juntin lembra das contas e dos gastos do dia.', d: () => mk(lin('pessoas', 'Quem mora com você', 'Sem acesso ao app', '', 'Convidar'), lin('sino', 'Avisos', 'Contas, gastos e datas especiais', '')) },
];
const mk = (...l) => h`<div class="mock" aria-hidden="true">${l}</div>`, lin = (i, t, s, v, b) => h`<div class="li" style="border:0"><span class="ic">${ic(i)}</span><span class="tx"><b>${t}</b><small>${s}</small></span>${v && h`<span class="num">${v}</span>`}${b && h`<span class="bt">${b}</span>`}</div>`;
F.tour = a => { const n = TOUR.length, i = Math.max(0, Math.min(n - 1, a.i || 0)), x = TOUR[i], fim = i === n - 1; return { t: x.t, corpo: h`${x.d()}<p style="font-size:17px">${x.p}</p><div class="pontos" role="img" aria-label="Tela ${i + 1} de ${n}">${TOUR.map((_, k) => h`<i class="${k === i && 'on'}"></i>`)}</div><div class="bts">${i > 0 && h`<button type="button" class="bt" data-a="tour" data-i="${i - 1}">Voltar</button>`}<button type="button" class="bt forte" style="flex:1" data-a="${fim ? 'tourfim' : 'tour'}" data-i="${i + 1}">${fim ? 'Começar a usar' : 'Próximo'}</button></div>${!fim && h`<button type="button" class="lk" data-a="tourfim" style="margin:4px auto 0">Pular</button>`}` }; };
