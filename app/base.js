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
// Logo do Juntin: a palavra segue a cor do texto de cada tema
const LOGO = `<svg class="logo" viewBox="0 0 1737 460" role="img" aria-label="Juntin"><path fill="var(--logob,#011241)" d="M323.1 441L125.7 441C90.4 441 57.2 422.5 34.4 396.8C12.7 372.4 0.5 341.9 0.5 309.2L0.7 128.7C0.7 97 13.4 68.2 33.8 44.8C60.2 14.3 98.6-0.2 138.7-0.2L312.3-0.2C381.3-0.2 439.8 49.8 446.1 118.9L446.1 308.8C445.4 343.8 433 376 408.4 401.3C386.4 423.8 356.3 441 323.1 441"/><path fill="#fafbfd" d="M117.9 303.7L135.5 312.5C156.5 323.1 178.4 328.5 201.9 329.9C231 331.8 259 325.5 285.5 313.2C300.3 306.3 313.1 297.5 326.2 288.1C333 283.2 342.1 284.4 347 290.2C352.6 296.8 351.7 305 346 311.9C309.9 355.5 253.9 379.2 197.3 373.7C160.8 370.2 127.1 355.5 100.8 330.3C95.1 324.8 93.6 316.4 97.7 310C101.8 303.8 110.2 299.8 117.9 303.7"/><path fill="#16eaae" d="M331.8 256.2L309.7 256.8C291.1 257.2 279.5 243.7 279.5 226.1L279.5 108.4C279.5 92.1 287.9 77.5 305.8 76.5L329.8 76.5C342 76.6 353.9 87.6 353.9 100.7L354 231.1C354 243.3 343.6 254.4 331.8 256.2M238 256.4L212.7 256.8C196.6 257 186.7 242.6 186.6 227.2L186.5 140.3C186.5 125.9 194.9 112.8 210.1 111L232.7 110.9C247.3 110.8 260.8 121.1 260.8 136.4L260.7 231.3C260.7 243.5 250.1 254.9 238 256.4M138.4 256.8L118.6 256.7C105.7 256.7 95 246.2 93 233.6L92.7 190.9C92.5 177.5 100.8 163.9 114.9 162.5L143.7 162.3C155.9 162.3 167 173.7 167 186L166.8 232.2C166.7 247 152.9 256.8 138.4 256.8"/><path fill="currentColor" d="M611.2 376.4Q595.1 376.4 581.2 371.8Q567.3 367.3 557 361.2Q546.8 355.1 540.7 349.7Q534.7 344.2 532.9 342.5Q527.3 336.8 523.1 331.4Q519 326 519 319Q519 313.3 522.3 307Q525.5 300.7 531.6 294.2Q538.1 287.7 544 284.4Q549.9 281.2 555.5 281.2Q563.3 281.2 569.2 286Q575.1 290.7 581.6 297.3Q584.2 299 588.6 302Q592.9 305.1 599 307.5Q605.1 309.9 613.3 309.9Q622.9 309.9 630.3 306.6Q637.7 303.3 642.7 297Q647.7 290.7 650.3 282.3Q652.9 273.8 652.9 263.8V105.5Q652.9 96.4 654.7 87.9Q656.4 79.4 663.6 74.2Q670.7 69 686.8 69Q702.5 69 709 73.8Q715.5 78.6 717.3 86.4Q719 94.2 719 102.5V266.8Q719 289.9 711.2 309.9Q703.3 329.9 688.8 344.7Q674.2 359.4 654.4 367.9Q634.7 376.4 611.2 376.4ZM849.9 372.5Q829.9 372.5 812.3 364.7Q794.7 356.8 781.7 342.7Q768.6 328.6 761.4 309.2Q754.3 289.9 754.3 266.8V188.1Q754.3 179.4 756 172Q757.7 164.7 764.5 159.9Q771.2 155.1 787.3 155.1Q803.4 155.1 810.1 159.9Q816.9 164.7 818.4 172.3Q819.9 179.9 819.9 188.6V266.8Q819.9 279.4 824.5 288.8Q829 298.1 838 302.9Q846.9 307.7 859 307.7Q871.7 307.7 880.6 302.7Q889.5 297.7 894.5 288.6Q899.5 279.4 899.5 266.8V187.7Q899.5 179 901.2 171.6Q903 164.2 909.7 159.7Q916.4 155.1 932.5 155.1Q948.6 155.1 955.3 159.9Q962.1 164.7 963.6 172.3Q965.1 179.9 965.1 188.1V341.2Q965.1 349.4 963.6 356.6Q962.1 363.8 955.1 368.1Q948.2 372.5 932.5 372.5Q920.8 372.5 914.3 369.9Q907.7 367.3 904.7 363.3Q901.7 359.4 901 355.1Q900.3 350.7 900.3 347.3L906 342.5Q904.7 344.2 900.3 349Q896 353.8 888.8 359.2Q881.7 364.7 872.1 368.6Q862.5 372.5 849.9 372.5ZM1029.5 372.5Q1013.4 372.5 1006.7 367.9Q1000 363.3 998.4 355.7Q996.9 348.1 996.9 339.9V186.8Q996.9 178.6 998.7 171.4Q1000.4 164.2 1007.1 159.9Q1013.9 155.5 1030 155.5Q1043.9 155.5 1050.4 159.2Q1056.9 162.9 1058.9 168.1Q1060.8 173.3 1060.8 177.9Q1060.8 182.5 1061.7 184.2L1059.1 192.5Q1060 186 1065.8 179.2Q1071.7 172.5 1080.6 167Q1089.5 161.6 1099.7 158.6Q1110 155.5 1120 155.5Q1140.8 155.5 1157.1 163.1Q1173.4 170.7 1184.7 185.1Q1196 199.4 1201.9 218.8Q1207.8 238.1 1207.8 261.2V340.3Q1207.8 348.6 1206.3 356.2Q1204.7 363.8 1198 368.1Q1191.3 372.5 1175.2 372.5Q1158.7 372.5 1151.9 367.9Q1145.2 363.3 1143.4 355.7Q1141.7 348.1 1141.7 339.9V261.2Q1141.7 248.1 1137.3 239Q1133 229.9 1124.3 224.9Q1115.6 219.9 1103 219.9Q1090.4 219.9 1081.3 225.1Q1072.1 230.3 1067.1 239.4Q1062.1 248.6 1062.1 261.2V340.3Q1062.1 348.6 1060.6 356.2Q1059.1 363.8 1052.3 368.1Q1045.6 372.5 1029.5 372.5ZM1350.4 372.9Q1328.3 372.9 1312.4 368.1Q1296.5 363.3 1286.1 353.3Q1275.7 343.3 1270.7 327.9Q1265.7 312.5 1265.7 291.2V114.7Q1265.7 106 1267.2 99Q1268.7 92 1275.7 87.5Q1282.6 82.9 1298.3 82.9Q1313.9 82.9 1320.9 87.7Q1327.8 92.5 1329.3 99.9Q1330.9 107.3 1330.9 116V288.6Q1330.9 295.5 1332 300.1Q1333 304.7 1335.2 306.8Q1337.4 309 1341.3 309.9Q1345.2 310.7 1350.9 310.7Q1360.4 310.7 1367.8 312.5Q1375.2 314.2 1379.3 320.3Q1383.5 326.4 1383.5 340.7Q1383.5 356.4 1378.7 363.3Q1373.9 370.3 1366.3 371.6Q1358.7 372.9 1350.4 372.9ZM1252.2 159H1300L1360 157.3Q1368.3 157.3 1375.7 158.8Q1383 160.3 1387.8 167.3Q1392.6 174.2 1392.6 190.3Q1392.6 205.1 1388 212Q1383.5 219 1376.1 221Q1368.7 222.9 1360 222.9L1303 221.6H1250.4Q1237.8 221.2 1232.8 214Q1227.8 206.8 1227.8 189.9Q1227.8 174.2 1233.9 166.6Q1240 159 1252.2 159ZM1445.3 372.9Q1429.6 372.9 1422.7 368.3Q1415.7 363.8 1414.2 356.2Q1412.7 348.6 1412.7 340.3V188.6Q1412.7 179.9 1414.4 172.5Q1416.1 165.1 1422.9 160.5Q1429.6 156 1445.7 156Q1461.3 156 1468.1 160.7Q1474.8 165.5 1476.3 172.9Q1477.9 180.3 1477.9 189.4V340.7Q1477.9 349 1476.3 356.6Q1474.8 364.2 1468.1 368.6Q1461.3 372.9 1445.3 372.9ZM1541.8 372.5Q1525.7 372.5 1519 367.9Q1512.3 363.3 1510.7 355.7Q1509.2 348.1 1509.2 339.9V186.8Q1509.2 178.6 1511 171.4Q1512.7 164.2 1519.4 159.9Q1526.2 155.5 1542.3 155.5Q1556.2 155.5 1562.7 159.2Q1569.2 162.9 1571.2 168.1Q1573.1 173.3 1573.1 177.9Q1573.1 182.5 1574 184.2L1571.4 192.5Q1572.3 186 1578.1 179.2Q1584 172.5 1592.9 167Q1601.8 161.6 1612 158.6Q1622.3 155.5 1632.3 155.5Q1653.1 155.5 1669.4 163.1Q1685.7 170.7 1697 185.1Q1708.3 199.4 1714.2 218.8Q1720.1 238.1 1720.1 261.2V340.3Q1720.1 348.6 1718.6 356.2Q1717 363.8 1710.3 368.1Q1703.6 372.5 1687.5 372.5Q1671 372.5 1664.2 367.9Q1657.5 363.3 1655.7 355.7Q1654 348.1 1654 339.9V261.2Q1654 248.1 1649.7 239Q1645.3 229.9 1636.6 224.9Q1627.9 219.9 1615.3 219.9Q1602.7 219.9 1593.6 225.1Q1584.4 230.3 1579.4 239.4Q1574.4 248.6 1574.4 261.2V340.3Q1574.4 348.6 1572.9 356.2Q1571.4 363.8 1564.7 368.1Q1557.9 372.5 1541.8 372.5Z"/><circle cx="1445.3" cy="97.5" r="36" fill="#16eaae"/></svg>`;
