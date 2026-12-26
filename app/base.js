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
const bola = id => { if (id === 'casa') return h`<span class="bola" style="background:var(--cx);color:var(--lnk)">${ic('casa')}</span>`; const p = D().pessoa[id]; return h`<span class="bola" style="background:${cor(p?.cor)}" aria-hidden="true">${(p?.nome || '?')[0].toUpperCase()}</span>`; };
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
// Logo do Finly: a palavra segue a cor do texto de cada tema
const LOGO = `<svg class="logo" viewBox="0 0 1414 460" role="img" aria-label="Finly"><path fill="var(--logob,#011241)" d="M323.1 441L125.7 441C90.4 441 57.2 422.5 34.4 396.8C12.7 372.4 0.5 341.9 0.5 309.2L0.7 128.7C0.7 97 13.4 68.2 33.8 44.8C60.2 14.3 98.6-0.2 138.7-0.2L312.3-0.2C381.3-0.2 439.8 49.8 446.1 118.9L446.1 308.8C445.4 343.8 433 376 408.4 401.3C386.4 423.8 356.3 441 323.1 441"/><path fill="#fafbfd" d="M117.9 303.7L135.5 312.5C156.5 323.1 178.4 328.5 201.9 329.9C231 331.8 259 325.5 285.5 313.2C300.3 306.3 313.1 297.5 326.2 288.1C333 283.2 342.1 284.4 347 290.2C352.6 296.8 351.7 305 346 311.9C309.9 355.5 253.9 379.2 197.3 373.7C160.8 370.2 127.1 355.5 100.8 330.3C95.1 324.8 93.6 316.4 97.7 310C101.8 303.8 110.2 299.8 117.9 303.7"/><path fill="#16eaae" d="M331.8 256.2L309.7 256.8C291.1 257.2 279.5 243.7 279.5 226.1L279.5 108.4C279.5 92.1 287.9 77.5 305.8 76.5L329.8 76.5C342 76.6 353.9 87.6 353.9 100.7L354 231.1C354 243.3 343.6 254.4 331.8 256.2M238 256.4L212.7 256.8C196.6 257 186.7 242.6 186.6 227.2L186.5 140.3C186.5 125.9 194.9 112.8 210.1 111L232.7 110.9C247.3 110.8 260.8 121.1 260.8 136.4L260.7 231.3C260.7 243.5 250.1 254.9 238 256.4M138.4 256.8L118.6 256.7C105.7 256.7 95 246.2 93 233.6L92.7 190.9C92.5 177.5 100.8 163.9 114.9 162.5L143.7 162.3C155.9 162.3 167 173.7 167 186L166.8 232.2C166.7 247 152.9 256.8 138.4 256.8"/><path fill="currentColor" d="M704.8 231.3C699.7 246.2 686.8 255.8 671.4 255.8L595.6 255.8L595 336.2C594.9 358.8 571.7 373.1 550.5 369.5C531.5 366.2 519.2 351.3 519.3 332.1L519.6 103.7C519.7 84.2 536.3 68 555.5 67.9L689.4 67.5C708.5 70.3 722.1 85.3 722.2 104.5C720.8 124.1 705.2 138.9 685.4 139L595.4 139L595.6 183.1L671.4 183.3C682.8 183.3 693 190.1 698.9 197.9C706.4 207.6 708.8 219.7 704.8 231.3M964.5 212.6C953.5 197.7 931.4 196 917.9 208C911.2 214 907.9 222.7 907.8 231.8L906.7 338.1C906.5 357.5 886.9 370.2 868.8 370C851.4 369.8 832.1 356.4 832 337.3L831.6 223.5C831.5 209.5 834.5 196.3 839.5 183.6C847.2 164.3 860.8 149.1 879.6 139.7C926 116.3 993.1 120.8 1026.1 162.6C1040 180.1 1048.6 209.7 1048.6 231.9L1048.3 336.7C1048.2 357.6 1028.3 371.8 1008.5 370.7C990 369.7 973.1 355.9 973 337L972.3 239.5C972.2 229.9 970.4 220.7 964.5 212.6M767.7 370.1C748.7 370.7 729.9 356.8 729.8 337.2L728.9 183.6C728.8 161.8 743.1 144.4 765.5 143.5C785.2 143 802.7 156.5 805.2 176.6L805.3 336.2C802.6 355.5 788 369.4 767.7 370.1M1226.5 386.5C1240.2 386.4 1246.5 373.4 1250.6 360.4L1232.6 322.8L1168.7 189.1C1162.7 176.6 1161.7 163.5 1169.5 151.7C1177.8 139.4 1192.1 132.4 1206.9 134C1221.1 135.5 1233.1 145.1 1239.2 158.5L1268.3 222.3L1289.4 270.5L1335 159.6C1344.4 136.5 1369.3 125.9 1391.8 138.1C1407.1 146.1 1415.8 162.8 1411.6 180.1L1375.9 261.4L1314.6 398.4C1310.2 408.3 1305.7 416.8 1299.3 425.4C1280.5 451.2 1248.1 464.8 1216.8 457.7C1198 453.4 1186.7 435.6 1189.1 417.9C1191.6 399.2 1207.2 386.6 1226.5 386.5M1149.2 88.1C1148.9 87.6 1148.3 87.8 1148.2 88.9L1148.2 336C1148.3 337.1 1148.9 337.3 1149 337.7C1149 356.1 1130.9 369.6 1113.1 370C1095.1 370.4 1075 357.2 1075 337.8L1074.7 88.9C1074.6 76.4 1084.1 65.8 1092.4 60.9C1104.1 54 1116.4 53.8 1127.9 59C1139.2 64.1 1149.2 75 1149.2 88.1"/><path fill="#16eaae" d="M805.3 92.2C805.3 113.3 788.2 130.4 767.1 130.4C746 130.4 728.9 113.3 728.9 92.2C728.9 71.2 746 54.1 767.1 54.1C788.2 54.1 805.3 71.2 805.3 92.2"/></svg>`;
