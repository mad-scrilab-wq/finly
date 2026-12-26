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
