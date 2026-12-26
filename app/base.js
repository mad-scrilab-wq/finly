/* Peças usadas por todas as telas: HTML seguro, dinheiro, datas e consultas aos dados. */
// h`...` escapa tudo que entra, menos outro h`...`
const cru = s => ({ __h: s });
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const junta = v => v == null || v === false || v === true ? '' : Array.isArray(v) ? v.map(junta).join('') : v.__h !== undefined ? v.__h : esc(v);
const h = (s, ...v) => cru(s.reduce((a, x, i) => a + x + (i < v.length ? junta(v[i]) : ''), ''));
const $ = s => document.querySelector(s);
const ic = n => cru(`<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${ICONES[n] || ICONES.outros}</svg>`);

// Estado da tela
const S = { mes: Calc.mesDe(Calc.hoje()), oculto: !!guarda.ler('oculto'), filtro: 'tudo', quem: '', busca: '', tudo: false, cartao: null, rel: 'cat', relTipo: 'out', prev: null, mostrar: 60 };
const D = () => Loja.D;
const hoje = () => Calc.hoje();
const mesAtual = () => Calc.mesDe(hoje());

// Ocorrências calculadas uma vez por mudança
let _occ = null, _chave = '';
const mudou = () => { _occ = null; };
function occ(ate) {
  const m = [ate || S.mes, Calc.somaMes(mesAtual(), 1), S.mes].sort().pop(), c = m + hoje();
  if (!_occ || _chave !== c) { _occ = Calc.abrir(D(), m); _chave = c; }
  return _occ;
}
const acheOcc = (id, i) => { const o = occ().find(x => x.id === id && x.i === +i); if (o?.v0) return { ...o, v: o.v0 }; if (o || !D().lanc[id]) return o; return Calc.abrir({ ...D(), lanc: { [id]: D().lanc[id] } }, '2099-12').find(x => x.i === +i); };

// Dinheiro
const _r = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const reais = c => _r.format(c / 100);
const din = c => S.oculto ? 'R$ ••••' : reais(c);
const semR = c => (c < 0 ? '-' : '') + (Math.abs(c) / 100).toLocaleString('pt-BR', { minimumFractionDigits: 2 });
const curto = c => { const v = Math.abs(c / 100), s = c < 0 ? '-' : ''; return S.oculto ? '••' : s + (v >= 1e6 ? (v / 1e6).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + ' mi' : v >= 1e4 ? (v / 1e3).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + ' mil' : v.toLocaleString('pt-BR', { maximumFractionDigits: 0 })); };
const lerDin = t => { const d = String(t).replace(/\D/g, '').slice(0, 11); return d ? Number(d) * (/-/.test(t) ? -1 : 1) : 0; };

// Datas
const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const SEM = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
const nomeMes = m => { const [a, b] = m.split('-'); return MESES[b - 1] + (a === hoje().slice(0, 4) ? '' : ' de ' + a); };
const mesCurto = m => MESES[m.slice(5, 7) - 1].slice(0, 3);
const Maiu = s => s ? s[0].toUpperCase() + s.slice(1) : s;
// O ano só aparece quando a data está longe
const dm = d => `${+d.slice(8)}/${d.slice(5, 7)}${Math.abs(new Date(d) - new Date(hoje())) < 200 * 864e5 ? '' : '/' + d.slice(0, 4)}`;
function quando(d) {
  const t = hoje();
  if (d === t) return 'hoje'; if (d === Calc.somaDia(t, -1)) return 'ontem'; if (d === Calc.somaDia(t, 1)) return 'amanhã';
  const [a, b, c] = d.split('-').map(Number), n = SEM[new Date(a, b - 1, c).getDay()];
  return `${n}, ${dm(d)}`;
}

// Consultas
const cats = t => [...CATEGORIAS, ...Object.entries(D().categoria).map(([id, c]) => ({ id, ...c }))].filter(c => !t || c.tipo === t);
const cat = id => cats().find(c => c.id === id) || { nome: 'Sem categoria', icone: 'outros' };
// Gasto sem dono é da casa: o dinheiro é de todos, não importa quem pagou
const nomeP = id => id === 'casa' ? 'Da casa' : D().pessoa[id]?.nome || 'Alguém';
const pessoas = () => Object.entries(D().pessoa).map(([id, p]) => ({ id, ...p }));
const eu = () => Loja.eu.pessoa;
const nomeC = id => D().conta[id]?.nome || 'Conta apagada';
const investe = id => D().conta[id]?.tipo === 'invest';
const contas = f => Object.entries(D().conta).map(([id, c]) => ({ id, ...c })).filter(f || (() => true));
const cartoes = () => Object.entries(D().cartao).map(([id, c]) => ({ id, ...c }));
// As cores de contas, cartões e pessoas ficam em temas.css (--c0 a --c7), para cada tema poder suavizar
const CORES = [0, 1, 2, 3, 4, 5, 6, 7].map(i => `var(--c${i})`);
const cor = n => CORES[(n || 0) % CORES.length] || CORES[0];
// A foto do perfil é pequena e vai junto com os dados da pessoa
const FOTO = /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/;
const bola = id => { if (id === 'casa') return h`<span class="bola" style="background:var(--cx);color:var(--lnk)">${ic('casa')}</span>`; const p = D().pessoa[id]; if (FOTO.test(p?.foto || '')) return h`<img class="bola" src="${p.foto}" alt="" style="border-color:${cor(p.cor)}">`; return h`<span class="bola" style="background:${cor(p?.cor)}" aria-hidden="true">${(p?.nome || '?')[0].toUpperCase()}</span>`; };
// Dias em que a família recebe e paga as contas
const diasPagar = () => (D().config.casa?.pagar || '').split(',').filter(x => x === 'u' || (+x >= 1 && +x <= 31));
const nomeDia = x => x === 'u' ? '5º dia útil' : `dia ${x}`;
const periodos = n => { const ds = diasPagar(); return ds.length ? Calc.periodos(D(), occ(Calc.somaMes(mesAtual(), Math.ceil(n / ds.length) + 1)), hoje(), ds, n) : []; };
const TIPO_CONTA = { corrente: ['Conta no banco', 'banco'], poupanca: ['Poupança', 'poup'], dinheiro: ['Dinheiro vivo', 'dinheiro'], vale: ['Voucher ou vale', 'comida'], invest: ['Investimento', 'rende'] };

// Avisos curtos, com "Desfazer" quando dá
let _av;
function avisar(t, desfazer) {
  clearTimeout(_av);
  $('#aviso').innerHTML = h`<div><p>${t}</p>${desfazer && h`<button data-a="desfazer">Desfazer</button>`}</div>`.__h;
  avisar.volta = desfazer;
  _av = setTimeout(() => { $('#aviso').innerHTML = ''; }, desfazer ? 7000 : 4500);
}
// Logo do Juntin: o nome segue a cor do texto e o pingo do i segue o tema (--lp)
const LOGO = `<svg class="logo" viewBox="0 0 1318 405" role="img" aria-label="Juntin"><path fill="currentColor" d="M11.1 346.5C-4.2 319.2-5.8 281.8 17.6 262.2C28.2 253.4 41.5 249.6 55.3 252.8C66.9 255.5 78 263 84 275C91.2 289.2 105.5 298 122 295.5C137.1 293.1 150.3 280.3 150.4 264L150.8 72.6C150.9 45.9 172.3 25.3 198.2 24.9C223.7 24.6 247 44.4 246.9 70.8L246.8 162.4L246.4 269.2C246.1 348.8 177.4 413.5 97.9 403C61.5 398.2 29.4 378.9 11.1 346.5M494.5 366.1C436.7 424.6 336.9 413.5 290.1 345.6C274.6 323 265.3 296.7 265.2 268.9L264.8 160.4C264.7 138.3 280.1 120.2 301 114.8C316.2 110.9 331.7 114.4 343.8 124.2C355.4 133.6 361.6 147.5 361.6 163.5L361.8 267.2C361.9 283.4 373.2 297 387.6 302C398.7 305.8 409.6 304.6 419.5 298.1C427.6 292.6 434.5 282.7 434.6 271.1L435.1 217.8C435.4 175.3 459.5 139.1 498.4 122.3C539.1 104.6 585.9 104.8 626.6 122.2C650.3 132.3 669.9 147.5 683.9 169C695.4 186.8 703.5 207.6 703.5 229.3L703.3 359.1C703.3 381 684.8 399.2 664.1 403.4C635.2 409.3 606.1 387.7 605.9 358.1L605.2 234.5C605.1 220.5 595.2 209.3 585 203.9C571.6 196.9 557.2 197.5 545.4 205.2C536.4 211.1 531 220.7 530.9 231.4L530.5 281.3C530.3 313.3 517 343.3 494.5 366.1M861.8 305.2C873.9 308.8 884 313.4 891.9 322.5C907.1 339.9 907.4 365.2 891.3 382.3C882.7 391.3 870.7 397.3 857.7 398.4C812.6 402.1 770.5 378.5 748.3 339.2C737.3 319.7 731.2 298.2 731.1 275.6L730.5 191.5C717.4 190 705.8 182.9 699.9 173C692.5 160.9 691.5 147 697.8 134.8C704.2 122.4 716.6 116.1 730.6 114.7L730.7 77.5C730.7 63.1 736.9 50.2 748.2 41.3C768.9 24.9 798.7 28 816.1 47.9C822.8 55.5 827 65.2 827.1 75.5L827.3 114.2L853.9 114.9C870.7 116.8 885.2 127.6 889.7 144C896.2 167.9 879 191.3 854.4 193.4L827.6 193.8L827.9 261.8C828 282.4 841.9 299.1 861.8 305.2M1093.5 375.9C1065.9 402.5 1026.7 411.3 990.2 402.2C972.2 397.7 956.2 390.4 942.8 377.5C925.4 360.8 915.4 337.8 915.5 313.1L915.7 158.6C915.7 139.2 928.8 123 945.9 116.2C961.3 109.9 977.9 111.7 991.6 121.2C1003.9 129.6 1011.6 144.3 1011.6 160.5L1011.6 291.7C1011.6 296.6 1014.9 301.4 1019.4 301.8C1024.5 302.2 1028.4 297.2 1028.4 292.2L1029.2 226.4C1029.6 186 1050.6 150 1085.2 129.3C1128.9 103.2 1187.3 100.9 1234.7 119C1267.3 131.5 1292.9 156.2 1306 188.4C1313.3 206.2 1315.2 224.2 1315.6 243.4L1318.1 348.1C1318.8 377.6 1297.7 401.8 1268.6 402.4C1238.8 402.9 1216.9 379 1216.7 349.1L1216.2 239.4C1216.1 225.7 1207.3 214.1 1196 207.5C1177.3 196.6 1152.9 199.3 1137.1 214.2C1130.8 220.1 1126.8 229 1126.7 237.7L1125.4 300.3C1124.9 328.6 1114.3 355.7 1093.5 375.9"/><path fill="var(--lp,#00e49d)" d="M1015.9 49.6C1015.9 76.9 993.8 98.9 966.6 98.9C939.3 98.9 917.2 76.9 917.2 49.6C917.2 22.4 939.3 0.3 966.6 0.3C993.8 0.3 1015.9 22.4 1015.9 49.6"/></svg>`;
