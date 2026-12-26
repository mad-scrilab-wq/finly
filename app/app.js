/* Liga tudo: navegação, toques, formulários e início. */
let atual = null; // folha aberta: { nome, args, spec }

const NAV = [['inicio', 'casa', 'Início'], ['extrato', 'lista', 'Extrato'], null, ['carteira', 'carteira', 'Carteira'], ['mais', 'mais', 'Mais']];
const DENTRO = { fatura: 'carteira' };
const vista = () => { const v = location.hash.slice(1); return T[v] && v !== 'achados' && (v !== 'fatura' || S.cartao) ? v : 'inicio'; };

function desenhar() {
  if (!Loja.D || !Loja.eu) return;
  mudou();
  const v = vista(), pai = DENTRO[v] || (NAV.some(n => n && n[0] === v) ? v : 'mais');
  const foco = document.activeElement, fid = $('#tela').contains(foco) && foco.id, val = fid && foco.value, sel = fid && foco.selectionStart;
  $('#nav').hidden = false;
  $('#nav').innerHTML = h`<span class="marca">${cru(LOGO)}</span>${NAV.map(n => n ? h`<a href="#${n[0]}" ${cru(n[0] === pai ? 'aria-current="page"' : '')}>${ic(n[1])}${n[2]}</a>` : h`<button class="novo" data-a="novo" data-t="out" aria-label="Lançar">${ic('plus')}</button>`)}`.__h;
  $('#tela').innerHTML = h`${Loja.demo && h`<div class="demo"><p>${Loja.aviso}</p>${!SO_EXEMPLO && h`<button class="lk" data-a="sairexemplo">Sair do exemplo</button>`}</div>`}${T[v]()}`.__h;
  if (fid) { const n = document.getElementById(fid); if (n) { if (n.tagName !== 'BUTTON' && n.type !== 'checkbox' && val !== undefined) n.value = val; n.focus({ preventScroll: true }); try { if (sel != null) n.setSelectionRange(sel, sel); } catch { /* nem todo campo tem cursor */ } } }
  $('#dica').hidden = true;
  desenharLinha();
}
function irPara(v) { if (location.hash === '#' + v) desenhar(); else location.hash = v; }
function trocarTema(t, salvar) {
  if (!TEMAS[t]) t = 'azul';
  document.documentElement.dataset.tema = t;
  const mf = $('link[rel=manifest]'); if (mf) mf.href = t === 'azul' ? 'manifest.webmanifest' : `manifest-${t}.webmanifest`; // a barra de baixo do Android segue o tema
  $('meta[name=theme-color]').content = TEMAS[t].barra;
  guarda.por('tema', t);
  const p = Loja.D?.pessoa[Loja.eu?.pessoa];
  if (salvar && p) Loja.salvar([['pessoa', eu(), { ...p, tema: t }]]);
}

/* Folhas */
function folha(nome, args = {}) {
  const s = F[nome](args); if (!s) return;
  const el = $('#folha');
  atual = { nome, args, spec: s };
  el.innerHTML = h`<form data-f="folha" novalidate class="${s.cls}"><div class="fh"><h2 id="folha-t">${s.t}</h2><button type="button" class="ib" data-a="fechar" aria-label="Fechar">${ic('x')}</button></div><div class="fc">${s.corpo}</div>
  ${(s.bt || s.apagar) && h`<div class="ff"><p class="erro" id="erro" role="alert"></p>${s.teclado && h`<div class="teclas" aria-hidden="true">${['1', '2', '3', '4', '5', '6', '7', '8', '9', '00', '0'].map(k => h`<button type="button" tabindex="-1" data-k="${k}">${k}</button>`)}<button type="button" tabindex="-1" data-k="<">${ic('apaga')}</button></div>`}${s.bt && h`<button class="bt larga forte" ${cru(s.perigo ? 'style="background:var(--neg);color:var(--bg)"' : '')}>${s.bt}</button>`}${s.apagar && h`<button type="button" class="bt perigo" data-a="apagar" style="background:none">${ic('lixo')}Apagar</button>`}</div>`}</form>`.__h;
  s.depois?.(el.querySelector('form')); larguraV();
  for (const i of el.querySelectorAll('[data-foto]')) Promise.resolve(Loja.urlFoto(i.dataset.foto)).then(u => { u ? i.src = u : i.hidden = true; }).catch(() => { i.hidden = true; });
  if (!el.open) el.showModal();
  const p = s.teclado && !args.id ? $('#v') : null; if (p) p.focus(); else $('#folha-t').focus?.();
}
function fechar(msg, desfaz) { if ($('#folha').open) $('#folha').close(); if (msg) avisar(msg, desfaz); }
$('#folha').addEventListener('close', () => { atual = null; $('#folha').innerHTML = ''; });
$('#folha').addEventListener('click', e => { if (e.target === e.currentTarget && !formMexido) fechar(); });
let formMexido = false;

const errar = t => { const e = $('#erro') || $('#erroporta'); if (e) e.textContent = t || ''; };
const CONF = {
  async sair() { try { await Loja.enviar(); if (Loja.fila.length) return 'Há mudanças que ainda não foram salvas. Espere a internet voltar.'; await Loja.pedir('sair', {}); } catch (e) { return e.message; } location.hash = ''; location.reload(); },
  async tiraracesso(a) { try { await Loja.pedir('acesso-remover', { pessoa: a.id }); } catch (e) { return e.message; } fechar('Acesso removido.'); Loja.atualizar(); },
  async chavedel(a) { try { await Loja.pedir('chave-apagar', { id: +a.id }); } catch (e) { return e.message; } fechar('Chave apagada.'); verAcessos(); },
  async copia() { const ops = S.copia, tot = ops.length; for (let i = 0; i < tot; i += 400) Loja.salvar(ops.slice(i, i + 400)); S.copia = null; irPara('inicio'); fechar(`Cópia restaurada: ${tot} itens.`); },
};
async function verAcessos() { try { S.acessos = await Loja.pedir('acessos'); if (vista() === 'muse') desenhar(); } catch (e) { avisar(e.message); } }

// Dá o ok em vários lançamentos de uma vez
function darOk(l) {
  const novo = {}, tot = l.reduce((t, o) => t + o.v, 0);
  for (const o of l) { const b = novo[o.id] || D().lanc[o.id]; novo[o.id] = b.rep ? { ...b, ex: { ...b.ex, [o.i]: { ...b.ex?.[o.i], pago: true } } } : { ...b, pago: true }; }
  const volta = Loja.salvar(Object.entries(novo).map(([id, b]) => ['lanc', id, b]));
  avisar(new Set(l.map(o => o.desc)).size === 1 ? `${l[0].desc || cat(l[0].cat).nome}: ${reais(tot)}, pago.` : `Ok em ${l.length} lançamentos.`, volta);
}

/* Toques */
const A = {
  folha: d => folha(d.f, { ...d }),
  novo: d => folha('lanc', { t: d.t, acc: d.acc }),
  salario: () => { folha('lanc', { t: 'in', pre: { rep: 'm', cat: 'salario' } }); $('#maisop').open = true; },
  fixa: () => { folha('lanc', { t: 'out', pre: { rep: 'm' } }); $('#maisop').open = true; },
  fechar: () => fechar(), recarregar: () => location.reload(),
  apagar: async () => errar(await atual.spec.apagar()),
  apagarl: d => apagarLanc(d.id, +d.i, d.e),
  desfazer: () => { const f = avisar.volta; $('#aviso').innerHTML = ''; f?.(); avisar('Desfeito.'); },
  lanc: d => { const o = D().lanc[d.id]; if (!o) return; o.t === 'pag' ? folha('fatura', { pag: d.id }) : o.t === 'aj' || o.t === 'ac' ? folha('ajuste', { id: d.id }) : folha('lanc', { id: d.id, i: +d.i }); },
  pago: d => { const b = D().lanc[d.id], o = acheOcc(d.id, d.i); if (b.varia) return folha('valor', { id: d.id, i: d.i, pagar: 1 }); const n = b.rep ? { ...b, ex: { ...b.ex, [d.i]: { ...b.ex?.[d.i], pago: true } } } : { ...b, pago: true }; avisar(`${o.desc || cat(o.cat).nome}: ${o.t === 'in' ? 'recebido' : 'pago'}.`, Loja.salvar([['lanc', d.id, n]])); },
  definir: d => definirDia(d.id, d.v, $('#odia')?.value),
  pagogrupo: d => darOk(d.l.split(' ').map(c => { const k = c.lastIndexOf(':'); return acheOcc(c.slice(0, k), c.slice(k + 1)); })),
  vezes: d => folha('vezes', { l: d.l }),
  oktudo: () => darOk(aVencer(occ())),
  conferido: d => { const l = d.id ? [d.id] : Object.keys(D().lanc).filter(i => D().lanc[i].conf); avisar(l.length > 1 ? 'Tudo conferido.' : 'Conferido.', Loja.salvar(l.map(i => ['lanc', i, { ...D().lanc[i], conf: false }]))); },
  olho: () => { S.oculto = !S.oculto; guarda.por('oculto', S.oculto || null); desenhar(); },
  mes: d => { S.mes = +d.n ? Calc.somaMes(S.mes, +d.n) : mesAtual(); S.tudo = false; S.mostrar = 60; desenhar(); },
  filtro: d => { S.filtro = d.v; S.mostrar = 60; desenhar(); },
  quem: d => { S.quem = S.quem === d.v ? '' : d.v; desenhar(); },
  buscatudo: () => { S.tudo = !S.tudo; desenhar(); },
  maisitens: () => { S.mostrar += 100; desenhar(); },
  pendentes: () => { S.filtro = 'falta'; S.mes = mesAtual(); S.busca = ''; S.quem = ''; irPara('extrato'); },
  vercat: d => { if (vista() === 'inicio') S.mes = mesAtual(); S.filtro = 'cat:' + d.id; S.busca = ''; S.quem = ''; fechar(); irPara('extrato'); },
  verconta: d => { S.filtro = 'acc:' + d.id; S.busca = ''; S.quem = ''; fechar(); irPara('extrato'); },
  verfatura: d => { S.cartao = d.id; S.mes = d.m; irPara('fatura'); },
  aplicar: d => { const c = contas(c => c.tipo !== 'invest')[0] || contas(c => c.id !== d.id)[0]; folha('lanc', d.s > 0 ? { t: 'tr', acc: 'c-' + c.id, to: d.id } : { t: 'tr', acc: 'c-' + d.id, to: c.id }); },
  depdel: d => { const m = D().meta[d.id]; const volta = Loja.salvar([['meta', d.id, { ...m, dep: m.dep.filter((_, k) => k !== +d.k) }]]); folha('meta', { id: d.id }); avisar('Apagado.', volta); },
  compradel: d => avisar('Tirado da lista.', Loja.salvar([['compra', d.id, null]])),
  fecharcompra: () => { const l = Object.entries(D().compra).filter(([, c]) => c.ok); folha('lanc', { t: 'out', compras: l.map(x => x[0]), pre: { cat: 'mercado', desc: 'Mercado', nota: l.map(x => x[1].nome).join(', ').slice(0, 500) } }); },
  prev: d => { if (!d.v) return; S.prev = d.v; if (vista() !== 'previsao') return irPara('previsao'); desenhar(); scrollTo({ top: 0, behavior: 'smooth' }); },
  verprev: d => { S.mes = d.v; S.filtro = 'tudo'; S.busca = ''; S.quem = ''; irPara('extrato'); },
  rel: d => { S.rel = d.v; desenhar(); }, reltipo: d => { S.relTipo = d.v; desenhar(); },
  tema: d => { trocarTema(d.v, true); desenhar(); },
  sempassos: () => { guarda.por('sem-passos', 1); desenhar(); },
  instalar: async () => { if (!_instalar) return folha('instalar'); const e = _instalar; _instalar = null; e.prompt(); await e.userChoice.catch(() => {}); desenhar(); },
  avligar: async () => { try { await Loja.avisos.ligar(); guarda.por('sem-avisos', null); S.avTeste = ''; avisar('Avisos ligados neste celular.'); } catch (e) { avisar(e.message); } await verAvisos(); },
  avdesligar: async () => { try { await Loja.avisos.desligar(); guarda.por('sem-avisos', 1); } catch (e) { avisar(e.message); } await verAvisos(); },
  avdepois: () => { guarda.por('sem-avisos', 1); desenhar(); avisar('Tudo bem. Para ligar depois, abra Mais e Avisos.'); },
  avtestar: async () => { try { await Loja.avisos.testar(); S.avTeste = 'Mandei. Deve chegar em alguns segundos.'; clearTimeout(_avEspera); _avEspera = setTimeout(() => { S.avTeste = 'Ainda não chegou. Tente de novo; se continuar, falta terminar os avisos no Supabase.'; if (vista() === 'avisos') desenhar(); }, 25000); } catch (e) { avisar(e.message); } desenhar(); },
  lista: d => { S.lista = d.id || ''; if (d.ir) irPara(d.ir); else desenhar(); },
  reservar: d => { const m = D().meta[d.id], tira = m.res?.p === eu(); if ($('#folha').open) $('#folha').close(); avisar(tira ? 'Presente cancelado.' : `Combinado! ${nomeP(m.quem)} não vai saber pelo app.`, Loja.salvar([['meta', d.id, { ...m, res: tira ? null : { p: eu(), em: Date.now() } }]])); },
  minhacor: d => Loja.salvar([['pessoa', eu(), { ...D().pessoa[eu()], cor: +d.n }]]),
  semfoto: () => avisar('Foto retirada.', Loja.salvar([['pessoa', eu(), { ...D().pessoa[eu()], foto: null }]])),
  comprei: (d, b) => { b.checked = false; folha('comprei', { id: d.id }); },
  naocomprei: d => { const m = D().meta[d.id]; avisar('Voltou para a lista. O lançamento da compra continua no Extrato.', Loja.salvar([['meta', d.id, { ...m, feito: null }]])); },
  cen: d => { S.cen = +d.n ? Math.max(-24, Math.min(12, (S.cen || 0) + +d.n)) : 0; desenhar(); },
  familia: async () => { try { folha('familia', await Loja.pedir('familia-convidar', {})); } catch (e) { avisar(e.message); } },
  tour: d => folha('tour', { i: +d.i || 0 }),
  tourfim: () => { fechar(); irPara('inicio'); scrollTo(0, 0); },
  mandar: async d => { const t = document.getElementById(d.de).textContent; try { await navigator.share({ text: `${d.txt} ${t}` }); } catch (e) { if (e.name !== 'AbortError') avisar('Copie o link e mande por mensagem.'); } },
  castigo: d => { const x = Jogo.desafio(D(), occ(), d.id, d.m, hoje()), m = x.meta && D().meta[x.meta], ops = [mudaJogo(j => { j.pg[d.id + ':' + d.m] = true; })]; if (m) ops.push(['meta', x.meta, { ...m, dep: [...(m.dep || []), { d: hoje(), v: x.castigo, p: x.quem || eu() }] }]); avisar(m ? `${reais(x.castigo)} para ${m.nome}.` : 'Castigo pago.', Loja.salvar(ops)); },
  verconquistas: () => { fechar(); irPara('conquistas'); },
  grupo: d => { const g = guarda.ler('grupos') || {}, novo = {}; for (const k in g) if (k >= hoje()) novo[k] = g[k]; novo[d.k] = !d.on; guarda.por('grupos', novo); desenhar(); },
  exemplo: () => { Loja.comecarExemplo(); trocarTema(document.documentElement.dataset.tema); irPara('inicio'); scrollTo(0, 0); },
  sairexemplo: async () => { try { await Loja.carregar(); irPara('inicio'); } catch (e) { avisar(e.message); } },
  sair: () => folha('confirma', { t: 'Sair do app?', p: 'Para voltar, você vai precisar do e-mail e da senha.', bt: 'Sair', f: 'sair' }),
  tiraracesso: d => folha('confirma', { t: 'Remover acesso?', p: `${nomeP(d.id)} não vai mais conseguir entrar. Os lançamentos continuam.`, bt: 'Remover', f: 'tiraracesso', id: d.id }),
  chavedel: d => folha('confirma', { t: 'Apagar esta chave?', p: 'O Muse para de conseguir lançar com ela na mesma hora.', bt: 'Apagar', f: 'chavedel', id: d.id }),
  convidar: async d => { if (Loja.demo) return avisar('No exemplo não dá para convidar.'); try { folha('convite', { id: d.id, ...await Loja.pedir('convite-criar', { pessoa: d.id }) }); } catch (e) { avisar(e.message); } },
  chavenova: async () => { try { const r = await Loja.pedir('chave-criar', { nome: 'Muse' }); folha('chave', r); verAcessos(); } catch (e) { avisar(e.message); } },
  copiar: async (d, b) => { const el = document.getElementById(d.de || 'copiar'); try { await navigator.clipboard.writeText(el.textContent); b.textContent = 'Copiado'; } catch { getSelection().selectAllChildren(el); b.textContent = 'Selecionado: copie pelo menu'; } },
  fotox: () => { $('#foto').value = ''; $('#fotov').hidden = true; $('#fotox').hidden = true; $('#fotor').textContent = 'Foto do comprovante'; },
  impsai: () => { S.imp = null; desenhar(); },
  impvira: () => { for (const i of S.imp.itens) { i.v = -i.v; i.cat = null; } prepararImp(); desenhar(); },
  imptraz: () => trazer(),
  baixarcsv: () => { const L = [['Data', 'Tipo', 'Descrição', 'Categoria', 'Conta', 'Quem', 'Situação', 'Valor', 'Observação']], nt = { in: 'Recebido', out: 'Gasto', tr: 'Transferência', pag: 'Pagamento de fatura', aj: 'Ajuste', ac: 'Acerto' };
    for (const o of occ().filter(o => o.d <= Calc.fimMes(mesAtual())).reverse()) L.push([o.d.split('-').reverse().join('/'), nt[o.t], o.desc || '', o.cat ? cat(o.cat).nome : '', o.t === 'tr' ? `${nomeC(o.acc)} → ${nomeC(o.to)}` : o.t === 'ac' ? '' : o.card && o.t === 'out' ? D().cartao[o.card]?.nome || '' : nomeC(o.acc), o.t === 'ac' ? `${nomeP(o.de)} → ${nomeP(o.para)}` : o.quem ? nomeP(o.quem) : o.t === 'out' || o.t === 'in' ? 'Da casa' : '', o.card && o.t === 'out' ? 'No cartão' : o.t === 'ac' || Calc.feito(o) ? 'Feito' : 'Pendente', semR(o.t === 'out' || o.t === 'pag' ? -o.v : o.v), o.nota || '']);
    // Texto que começa com = + - @ viraria fórmula na planilha
    baixar(`juntin-${hoje()}.csv`, '\ufeff' + L.map((l, n) => l.map((c, k) => `"${(n && k !== 7 && /^[=+\-@\t]/.test(c) ? "'" : '') + String(c).replace(/"/g, '""')}"`).join(';')).join('\r\n'), 'text/csv'); },
  baixarcopia: () => baixar(`juntin-copia-${hoje()}.json`, JSON.stringify({ app: 'casa-em-dia', versao: 1, dia: hoje(), dados: D() }), 'application/json'),
};
function baixar(nome, txt, tipo) {
  if (SO_EXEMPLO) return avisar('Nesta prévia não dá para baixar. No app instalado funciona.');
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([txt], { type: tipo })); a.download = nome; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 9000);
}

document.addEventListener('click', e => {
  const k = e.target.closest('[data-k].teclas button, .teclas [data-k]');
  if (k) { const v = $('#v'), n = v.dataset.novo ? '' : v.value.replace(/\D/g, ''); delete v.dataset.novo; // ao mudar um valor, o primeiro número apaga o antigo
 v.value = k.dataset.k === '<' ? n.slice(0, -1) : n + k.dataset.k; mascara(v); v.dispatchEvent(new Event('input', { bubbles: true })); return; }
  if (e.target.closest('#maisop>summary')) e.target.closest('form').classList.remove('digitando');
  const b = e.target.closest('[data-a]'); if (!b || b.matches('input,select')) return;
  A[b.dataset.a]?.(b.dataset, b);
});
function mascara(i) { const neg = /-/.test(i.value) && i.id !== 'v', d = i.value.replace(/\D/g, '').slice(0, 11); i.value = d ? semR(Number(d) * (neg ? -1 : 1)) : neg ? '-' : ''; if (neg && d && !Number(d)) i.value = '-'; larguraV(); }
// O campo de valor cresce com o número, para ficar sempre no meio
function larguraV() { const v = $('#v'); if (v) v.style.width = Math.max(4, v.value.length) + .4 - (v.value.match(/[.,]/g) || []).length * .5 + 'ch'; }

document.addEventListener('input', e => {
  const i = e.target, f = i.form;
  if (i.closest('#folha')) formMexido = true;
  if (i.dataset.din !== undefined) { mascara(i); if (i.id === 'v') delete i.dataset.novo; }
  if (i.id === 'busca') { S.busca = i.value; S.mostrar = 60; $('#achados').innerHTML = T.achados().__h; }
  if (i.id === 'colado') S.colado = i.value;
  if (atual?.nome === 'lanc' && i.closest('#folha')) {
    errar('');
    if (i.name === 't') { if (!f.dataset.catManual) f.dataset.cat = ''; f.elements.acc.dataset.v = contaUsual(i.value); f.elements.acc.innerHTML = ''; return lancSinc(f, true); }
    if (i.name === 'cat') { if (i.value === '+') { f.dataset.todas = f.t.value; lancSinc(f, true); return; } f.dataset.cat = i.value; f.dataset.catManual = '1'; if (lerDin(f.elements.v.value) > 0) f.classList.remove('digitando'); }
    if (i.name === 'desc' && !f.dataset.catManual && !atual.args.id) { const c = Importar.categoria(i.value, f.t.value, cats(), D().lanc); if (c && c !== f.dataset.cat) { f.dataset.cat = c; lancSinc(f, true); } }
    if (i.name === 'qd') f.dataset.tocouDia = '1';
    if (i.name === 'pago') f.dataset.tocouPago = '1'; if (i.name === 'mes') f.dataset.tocouMes = '1';
    lancSinc(f);
  }
});
document.addEventListener('focusin', e => { const f = e.target.form; if (atual?.spec.teclado && f && (e.target.matches('#v,.in,textarea') || e.target.type === 'file')) f.classList.toggle('digitando', e.target.id === 'v'); });
document.addEventListener('change', async e => {
  const i = e.target, a = i.dataset.a, f0 = i.files?.[0];
  if (i.id === 'arqperfil') { try { const foto = await fotoPerfil(f0); avisar('Foto salva.', Loja.salvar([['pessoa', eu(), { ...D().pessoa[eu()], foto }]])); } catch (x) { $('#perro').textContent = x.message; } i.value = ''; return; }
  if (i.id === 'arqhol') {
    const p = $('#holp'), bar = p.querySelector('i'), st = p.querySelector('p'), er = $('#holerro'); er.textContent = ''; p.hidden = false; $('#holr').textContent = 'Lendo…'; i.disabled = true; st.textContent = 'Abrindo o leitor. Na primeira vez demora um pouco.';
    try { const r = await Holerite.ler(f0, pessoas(), q => { bar.style.width = q * 100 + '%'; st.textContent = `Lendo… ${Math.round(q * 100)}%`; }); if (vista() === 'holerite') folha('holerite', { r }); } catch (x) { er.textContent = x.message; }
    if ($('#holp')) { $('#holp').hidden = true; $('#holr').textContent = 'Escolher holerite'; i.disabled = false; i.value = ''; } return;
  }
  if (a === 'comprei' || a === 'naocomprei') return A[a](i.dataset, i);
  if (a === 'compraok') Loja.salvar([['compra', i.dataset.id, { ...D().compra[i.dataset.id], ok: i.checked }]]);
  if (a === 'impok') { S.imp.itens[i.dataset.k].ok = i.checked; desenhar(); }
  if (a === 'impcat') S.imp.itens[i.dataset.k].cat = i.value;
  if (a === 'impacc') { const era = S.imp.acc[0]; S.imp.acc = i.value; if (era !== i.value[0] && S.imp.tipo === 'csv') acertarSinal(); prepararImp(); desenhar(); }
  if (!f0) return;
  if (i.id === 'arqfoto') { try { $('#fotor').textContent = 'Enviando…'; const id = await Loja.enviarFoto(await encolher(f0)); if (!$('#foto')) return; $('#foto').value = id; $('#fotov').src = await Loja.urlFoto(id); $('#fotov').hidden = false; $('#fotox').hidden = false; $('#fotor').textContent = 'Trocar foto'; } catch (x) { if ($('#fotor')) $('#fotor').textContent = 'Foto do comprovante'; errar(x.message || 'Não consegui abrir essa foto.'); } i.value = ''; }
  if (i.id === 'arqext') { const b = new Uint8Array(await f0.arrayBuffer()); let t; try { t = new TextDecoder('utf-8', { fatal: true }).decode(b); } catch { t = new TextDecoder('windows-1252').decode(b); } lerTexto(t); i.value = ''; }
  if (i.id === 'arqbase') { // base pronta: em vez de escrever o nome, a pessoa diz quem é
    const f = i.form; i.base = null; let ps = [];
    try { const j = JSON.parse(await f0.text()); ps = Object.entries(j.dados?.pessoa || {}); if (j.app !== 'casa-em-dia' || !ps.length) throw 0; i.base = { app: j.app, dados: j.dados }; errar(''); } catch { i.value = ''; errar('Esse arquivo não é uma base do Juntin.'); }
    $('#cxnome').hidden = !!i.base; $('#cxquem').hidden = !i.base; f.quem.innerHTML = junta(ps.map(([id, p]) => h`<option value="${id}">${p.nome}</option>`));
    $('#baseok').textContent = i.base ? `Base carregada: ${TIPOS.reduce((t, k) => t + Object.keys(i.base.dados[k] || {}).length, 0)} itens.` : ''; return;
  }
  if (i.id === 'arqcopia') {
    try { const j = JSON.parse(await f0.text()); if (j.app !== 'casa-em-dia') throw 0; S.copia = TIPOS.flatMap(t => Object.entries(j.dados[t] || {}).map(([id, d]) => [t, id, d])); folha('confirma', { t: 'Voltar esta cópia?', p: `São ${S.copia.length} itens. O que já existe com o mesmo código volta a ser como na cópia; o que foi criado depois continua.`, bt: 'Restaurar', f: 'copia' }); } catch { avisar('Esse arquivo não é uma cópia do Juntin.'); } i.value = '';
  }
});
// Foto do perfil: recorta no meio e deixa pequena, para ir junto com os dados
async function fotoPerfil(arq) {
  let img; try { img = await createImageBitmap(arq, { imageOrientation: 'from-image' }); } catch { throw new Error('Não consegui abrir essa foto. Tente em JPG.'); }
  const n = Math.min(img.width, img.height), c = document.createElement('canvas'); c.width = c.height = 240; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 240, 240); x.imageSmoothingQuality = 'high';
  x.drawImage(img, (img.width - n) / 2, Math.max(0, (img.height - n) * .4), n, n, 0, 0, 240, 240); return c.toDataURL('image/jpeg', .8);
}
async function encolher(arq) {
  let img; try { img = await createImageBitmap(arq); } catch { throw new Error('Não consegui abrir essa foto. Tente em JPG.'); }
  const k = Math.min(1, 1600 / Math.max(img.width, img.height)), c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
  const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height);
  return new Promise((ok, no) => c.toBlob(b => b ? ok(b) : no(new Error('Não consegui preparar a foto.')), 'image/jpeg', .82));
}

/* Trazer extrato */
function lerTexto(t) {
  const r = Importar.ler(t, hoje());
  if (!r.itens.length) return avisar('Não achei lançamentos aí. Confira se cada linha tem um valor.');
  if (r.itens.length > 1000) return avisar('São mais de 1.000 linhas. Divida em arquivos menores.');
  // No texto, o nome de alguém da casa marca o gasto como pessoal: "uber 23,90 Ana"
  if (r.tipo === 'texto') for (const i of r.itens) { const ds = pessoas().filter(p => new RegExp(`(^|[^a-z])${Importar.limpa(p.nome).replace(/[^a-z0-9 ]/g, '.')}([^a-z]|$)`).test(Importar.limpa(i.linha))); if (ds.length === 1) { i.quem = ds[0].id; const n = i.desc.split(' '), k = n.filter(w => Importar.limpa(w) !== Importar.limpa(ds[0].nome)).join(' ').replace(/\s+(d[aoe]|pr[ao]|para|com|e)$/i, '').trim(); i.desc = Maiu(k) || i.desc; } }
  S.imp = { tipo: r.tipo, itens: r.itens, acc: contaUsual('out') }; if (r.tipo === 'csv') acertarSinal(); prepararImp(); desenhar(); scrollTo(0, 0);
}
// Extrato de cartão costuma trazer compras como número positivo
function acertarSinal() { const pos = S.imp.itens.filter(i => i.v > 0).length > S.imp.itens.length / 2; if (S.imp.acc[0] === 'k' && pos) for (const i of S.imp.itens) { i.v = -i.v; i.cat = null; } }
function prepararImp() {
  const ja = new Set(), ext = new Set(), acc = S.imp.acc;
  for (const l of Object.values(D().lanc)) if (l.ext) ext.add(l.ext);
  for (const o of occ()) if ((o.t === 'in' || o.t === 'out') && (o.card ? 'k-' + o.card : 'c-' + o.acc) === acc) ja.add(o.d + (o.t === 'in' ? 1 : -1) * o.v);
  for (const i of S.imp.itens) { const t = i.v < 0 ? 'out' : 'in'; i.rep = !!(i.ext && ext.has(i.ext)) || ja.has(i.d + i.v); i.ok = !i.rep; i.cat ||= Importar.categoria(i.desc, t, cats(), D().lanc) || (t === 'out' ? 'outros' : 'outrosin'); if (!cats(t).some(c => c.id === i.cat)) i.cat = t === 'out' ? 'outros' : 'outrosin'; }
}
function trazer() {
  const x = S.imp, ops = []; let acc = x.acc, em = Date.now();
  if (!acc) { const id = novoId(); ops.push(['conta', id, { nome: 'Conta principal', tipo: 'corrente', ini: 0, cor: 0 }]); acc = 'c-' + id; }
  const l = x.itens.filter(i => i.ok), conta1 = contas()[0];
  for (const i of l) {
    const t = i.v < 0 ? 'out' : 'in', v = Math.abs(i.v), o = { t, v, d: i.d, desc: i.desc || null, cat: i.cat, quem: i.quem || null, por: eu(), em: em++, orig: x.tipo, ext: i.ext || null };
    if (acc[0] === 'k' && t === 'out') { o.card = acc.slice(2); o.inv = Calc.faturaDe(D().cartao[o.card], i.d); }
    else { o.acc = acc[0] === 'k' ? D().cartao[acc.slice(2)].acc || conta1?.id : acc.slice(2); o.pago = i.d <= hoje(); if (!o.acc) continue; }
    if (i.n && t === 'out') { o.v = Math.floor(v / i.n); o.x0 = v - o.v * i.n; o.rep = { k: 'p', n: i.n, off: 0, tot: i.n }; }
    ops.push(['lanc', novoId(), o]);
  }
  S.imp = null; S.colado = ''; S.filtro = 'tudo'; S.mes = l.map(i => i.d).sort().pop().slice(0, 7);
  const n = ops.filter(o => o[0] === 'lanc').length;
  avisar(n === 1 ? '1 lançamento trazido.' : `${n} lançamentos trazidos.`, Loja.salvar(ops)); irPara('extrato');
}

document.addEventListener('submit', async e => {
  e.preventDefault(); const f = e.target, bt = f.querySelector('button:not([type=button])');
  if (bt?.disabled) return;
  if (f.dataset.f === 'folha') { if (bt) bt.disabled = true; const r = await atual.spec.salvar?.(f); if (bt) bt.disabled = false; if (typeof r === 'string') errar(r); return; }
  if (f.dataset.f === 'compra') { const n = f.nome.value.trim(); if (n) { f.nome.value = ''; Loja.salvar([['compra', novoId(), { nome: n, ok: false, em: Date.now(), por: eu() }]]); } $('#novacompra').focus(); return; }
  if (f.dataset.f === 'colar') return lerTexto(f.t.value);
  bt.disabled = true;
  try {
    if (f.dataset.f === 'entrar') await Loja.pedir('entrar', { email: f.email.value, senha: f.senha.value }, { quieto: true });
    if (f.dataset.f === 'criar') { const b = f.arqbase?.base; await Loja.pedir('criar', { codigo: f.dataset.c || null, email: f.email.value, senha: f.senha.value, casa: f.casa.value, nome: f.nome.value, ...(b ? { base: b, quem: f.quem.value } : {}) }, { quieto: true }); if (f.dataset.c) history.replaceState(null, '', location.pathname); _tour = !b; }
    if (f.dataset.f === 'aceitar') { await Loja.pedir('convite-aceitar', { codigo: f.dataset.c, email: f.email.value, senha: f.senha.value }, { quieto: true }); history.replaceState(null, '', location.pathname); _tour = true; }
    await abrirCasa();
  } catch (x) { errar(x.message); bt.disabled = false; }
});

/* Dicas dos gráficos */
const dica = $('#dica');
function mostrarDica(el, x, y) { dica.textContent = el.dataset.dica; dica.hidden = false; const r = dica.getBoundingClientRect(); dica.style.left = Math.max(8, Math.min(innerWidth - r.width - 8, x - r.width / 2)) + 'px'; dica.style.top = Math.max(8, y - r.height - 14) + 'px'; }
document.addEventListener('pointermove', e => { const el = e.target.closest?.('[data-dica]'); el ? mostrarDica(el, e.clientX, e.clientY) : dica.hidden = true; });
document.addEventListener('pointerdown', e => { const el = e.target.closest?.('[data-dica]'); if (el) mostrarDica(el, e.clientX, e.clientY); });
document.addEventListener('focusin', e => { if (e.target.dataset?.dica && e.target.matches(':focus-visible')) { const r = e.target.getBoundingClientRect(); mostrarDica(e.target, r.x + r.width / 2, r.y + 30); } });
addEventListener('scroll', () => { dica.hidden = true; }, { passive: true });
let _lar = innerWidth; addEventListener('resize', () => { if (innerWidth !== _lar) { _lar = innerWidth; desenharLinha(); } });

/* Entrar */
function porta(corpo) { fechar(); document.body.style.paddingLeft = 0; $('#nav').hidden = true; $('#tela').style.padding = 0; $('#tela').innerHTML = h`<div class="porta"><h1>${cru(LOGO)}</h1><p>O dinheiro da casa, sem complicação.</p>${corpo}${cru(arte(document.documentElement.dataset.tema))}</div>`.__h; }
const entrarHtml = () => h`<form data-f="entrar"><h2>Entrar</h2>${cp('email', 'E-mail', h`<input class="in" id="email" name="email" type="email" autocomplete="username" required>`)}${cp('senha', 'Senha', h`<input class="in" id="senha" name="senha" type="password" autocomplete="current-password" required>`)}<p class="erro" id="erroporta" role="alert"></p><button class="bt forte larga" style="margin-top:14px">Entrar</button><details><summary>${ic('baixo')}Esqueci a senha</summary><p class="mut">Peça para quem instalou o app gerar um link novo em Mais, Pessoas. Se foi você quem instalou, veja o arquivo LEIA-ME.</p></details></form>`;

// Primeira pessoa: cria a casa. Se já existe uma base pronta, ela entra junto.
const criarHtml = fam => h`<form data-f="criar" data-c="${fam?.codigo}"><h2>${fam ? 'Criar a casa da sua família' : 'Criar a casa de vocês'}</h2>${fam ? h`<p class="mut">${fam.de} chamou vocês para o Juntin. A casa de vocês é separada: nenhuma família vê os dados da outra. Quem cuida do servidor do app é ${fam.de}.</p>` : h`<label class="cp" for="arqbase"><span>Já tem um arquivo com a base?</span><input class="in" id="arqbase" name="arqbase" type="file" accept=".json,application/json"><small id="baseok">Opcional. Leva contas, dívidas e tudo o que já foi anotado.</small></label>`}
  <div id="cxnome">${cp('nome', 'Seu nome', h`<input class="in" id="nome" name="nome" maxlength="40" autocomplete="given-name">`)}</div><div id="cxquem" hidden>${cp('quem', 'Quem é você?', h`<select class="in" id="quem" name="quem"></select>`)}</div>
  ${cp('casa', 'Nome da casa', h`<input class="in" id="casa" name="casa" maxlength="80" placeholder="Ex.: Família Souza">`)}${cp('email', 'E-mail para entrar', h`<input class="in" id="email" name="email" type="email" autocomplete="username" required>`)}${cp('senha', 'Crie uma senha', h`<input class="in" id="senha" name="senha" type="password" autocomplete="new-password" minlength="8" required>`, 'Pelo menos 8 caracteres')}<p class="erro" id="erroporta" role="alert"></p><button class="bt forte larga" style="margin-top:14px">Criar e entrar</button></form>`;

// Conquista nova: comemora uma vez em cada aparelho
let _festa, _toque = 0; for (const x of ['pointerdown', 'keydown', 'scroll']) addEventListener(x, () => { _toque = Date.now(); }, { passive: true, capture: true });
function festejar() {
  if (Loja.demo || !Loja.eu) return;
  if (atual || $('#folha').open || vista() !== 'inicio' || Date.now() - _toque < 2500) { clearTimeout(_festa); _festa = setTimeout(festejar, 2500); return; } // não atrapalha quem está mexendo
  const q = Object.keys(Jogo.placar(D(), occ(), hoje()).quando), k = 'medalhas-' + eu(), vi = guarda.ler(k) || [], nova = q.filter(x => !vi.includes(x));
  if (nova.length) { guarda.por(k, [...vi, ...nova]); folha('conquista', { ids: nova }); }
}

let _avEspera;
async function verAvisos() { if (!Loja.avisos || Loja.demo) return; const a = S.avisos; S.avisos = await Loja.avisos.estado().catch(() => 'naoda'); if (Loja.eu && !atual && (a !== S.avisos || vista() === 'avisos')) desenhar(); }
document.addEventListener('change', e => { // o que avisar e a que horas
  const k = e.target.dataset?.av, p = k && D()?.pessoa[eu()]; if (!p) return;
  Loja.salvar([['pessoa', eu(), { ...p, avisos: { ...Avisos.PADRAO, ...p.avisos, [k]: e.target.type === 'checkbox' ? e.target.checked : +e.target.value } }]]);
});
// Tocar em um aviso abre o lugar certo; o aviso de teste confirma que chegou
navigator.serviceWorker?.addEventListener('message', e => { const x = e.data || {}; if (x.chegou === 'teste') { clearTimeout(_avEspera); S.avTeste = 'Chegou! Está funcionando.'; if (vista() === 'avisos' && !atual) desenhar(); } if (x.ir) abrirAviso(x.ir); });
function abrirAviso(ir) { if (!Loja.eu) return; if (ir === 'novo') { irPara('inicio'); setTimeout(() => A.novo({ t: 'out' }), 60); } else irPara(T[ir] ? ir : 'inicio'); }

let _volta;
// O iPhone ignora a trava de zoom do cabeçalho da página, então a pinça é barrada aqui
for (const g of ['gesturestart', 'gesturechange']) document.addEventListener(g, e => e.preventDefault(), { passive: false });
document.addEventListener('touchmove', e => { if (e.touches.length > 1 && e.cancelable) e.preventDefault(); }, { passive: false });
// No Android o navegador deixa instalar com um toque; no iPhone, mostramos o caminho
let _instalar = null;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); _instalar = e; });
addEventListener('appinstalled', () => { _instalar = null; avisar('Pronto! O Juntin está junto dos seus apps.'); });
const podeInstalar = () => !SO_EXEMPLO && !navigator.standalone && !matchMedia('(display-mode: standalone)').matches;
let _tour = false; // mostra o passo a passo para quem acabou de entrar
async function abrirCasa() {
  await Loja.carregar();
  document.body.style.paddingLeft = ''; $('#tela').style.padding = '';
  const t = D().pessoa[eu()]?.tema; if (t && t !== document.documentElement.dataset.tema) trocarTema(t);
  const ir = location.hash === '#novo' && 'novo'; desenhar(); scrollTo(0, 0); if (ir) abrirAviso(ir);
  if (_tour && !guarda.ler('sem-tour')) folha('tour', { i: 0 }); _tour = false;
  verAvisos(); clearTimeout(_festa); _festa = setTimeout(festejar, 1200);
  clearInterval(_volta); _volta = setInterval(() => { if (!document.hidden) Loja.atualizar(); }, 15000);
}
Loja.aoMudar = () => { mudou(); desenhar(); clearTimeout(_festa); _festa = setTimeout(festejar, 900); };
Loja.aoAvisar = t => avisar(t);
Loja.aoSair = () => { Loja.eu = null; clearInterval(_volta); porta(entrarHtml()); };
addEventListener('online', () => Loja.enviar());
document.addEventListener('visibilitychange', () => { if (!document.hidden) Loja.atualizar(); });
let _dia = hoje(); setInterval(() => { if (hoje() !== _dia) { _dia = hoje(); if (!atual) desenhar(); } }, 60000);
addEventListener('hashchange', () => {
  if (/^#(convite|familia)-/.test(location.hash)) return iniciar();
  if (!Loja.D || !Loja.eu) return;
  const v = vista(); if (!['fatura', 'extrato', 'relatorios', 'orcamento', 'mesadas'].includes(v)) { S.mes = mesAtual(); } if (v !== 'extrato') { S.filtro = 'tudo'; S.busca = ''; S.tudo = false; S.quem = ''; }
  if (v === 'muse' && !Loja.demo && Loja.eu.admin) verAcessos();
  if (v === 'avisos') verAvisos(); S.cen = 0;
  if ($('#folha').open) $('#folha').close();
  desenhar(); scrollTo(0, 0); $('#tela').focus({ preventScroll: true });
});
$('#folha').addEventListener('toggle', () => { formMexido = false; });

const SO_EXEMPLO = $('meta[name=modo]').content === 'exemplo';
async function iniciar(guardado) {
  trocarTema(guardado?.tema || guarda.ler('tema') || 'azul');
  if (SO_EXEMPLO) {
    Loja.comecarExemplo(); const mesma = guardado?.D && guardado.base === Loja.base; if (mesma) Loja.D = guardado.D; // só vale para o mesmo exemplo
    desenhar();
    if (mesma && guardado.folha && F[guardado.folha.nome]) { try { folha(guardado.folha.nome, guardado.folha.args); const f = $('#folha form'); for (const [k, v] of guardado.folha.campos) { const c = f.querySelector(`#${CSS.escape(k)}`); if (c) c.type === 'checkbox' || c.type === 'radio' ? c.checked = v : c.value = v; } if (guardado.folha.nome === 'lanc') { f.dataset.cat = guardado.folha.cat || ''; lancSinc(f, true); } } catch { fechar(); } }
    return;
  }
  try {
    const c = location.hash.match(/^#convite-([A-Za-z0-9_-]+)$/);
    const r = await Loja.pedir('inicio');
    if (!r.instalado) return porta(h`<div class="faixa"><h2>Quase lá</h2><p style="margin:8px 0 14px">Falta ligar o app ao banco de dados. Leva dois minutos.</p>${typeof CONFIG === 'undefined' ? h`<a class="bt forte larga" href="instalar.php">Instalar</a>` : h`<p>Preencha o endereço e a chave no arquivo config.js. O passo a passo está no README.</p>`}</div>`);
    if (c) {
      const i = await Loja.pedir('convite-ver', { codigo: c[1] });
      return porta(h`<form data-f="aceitar" data-c="${c[1]}"><h2>Olá, ${i.nome}!</h2><p class="mut">${i.email ? 'Escolha uma senha nova para entrar.' : `Convite para cuidar das contas em “${i.casa}”.`}</p>${cp('email', 'Seu e-mail', h`<input class="in" id="email" name="email" type="email" autocomplete="username" value="${i.email || ''}" ${cru(i.email ? 'readonly' : '')} required>`)}${cp('senha', 'Crie uma senha', h`<input class="in" id="senha" name="senha" type="password" autocomplete="new-password" minlength="8" required>`, 'Pelo menos 8 caracteres')}<p class="erro" id="erroporta" role="alert"></p><button class="bt forte larga" style="margin-top:14px">Entrar na casa</button></form>`);
    }
    const fa = location.hash.match(/^#familia-([A-Za-z0-9_-]+)$/); if (fa) return porta(criarHtml({ codigo: fa[1], ...await Loja.pedir('familia-ver', { codigo: fa[1] }) }));
    if (r.novo) return porta(criarHtml());
    if (!r.eu) return porta(entrarHtml());
    await abrirCasa();
  } catch (e) { porta(h`<div class="faixa"><h2>Não deu para abrir</h2><p style="margin:8px 0 14px">${e.message}</p><button class="bt forte" data-a="recarregar">Tentar de novo</button></div>`); }
}
// Na prévia, guarda o que a pessoa fazia quando a página é atualizada
const hot = window.claude?.hot;
hot?.snapshot?.(() => SO_EXEMPLO && Loja.D ? { base: Loja.base, D: JSON.parse(JSON.stringify(Loja.D)), tema: document.documentElement.dataset.tema, folha: atual && $('#folha form') ? { nome: atual.nome, args: JSON.parse(JSON.stringify(atual.args)), cat: $('#folha form').dataset.cat, campos: [...$('#folha form').querySelectorAll('input[id]:not([type=file]):not([type=password]),select[id],textarea[id]')].map(e => [e.id, /checkbox|radio/.test(e.type) ? e.checked : e.value]) } : null } : {});
hot?.ready ? hot.ready(iniciar) : iniciar(hot?.data);
if ('serviceWorker' in navigator && !SO_EXEMPLO) {
  // Versão nova no ar: procura ao voltar para o app e troca sozinho, sem interromper quem está lançando algo
  let reg, tinha = !!navigator.serviceWorker.controller, nova = false; const troca = () => { if (nova && !atual && !$('#folha').open && !Loja.fila.length) { nova = false; location.reload(); } };
  navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(r => { reg = r; }).catch(() => {});
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (tinha) { nova = true; troca(); } tinha = true; });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { reg?.update().catch(() => {}); troca(); } }); setInterval(troca, 5000);
}
