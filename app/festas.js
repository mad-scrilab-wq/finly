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
