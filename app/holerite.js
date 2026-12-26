/* Lê o holerite no próprio aparelho: PDF com texto, PDF escaneado ou foto. Nada é enviado.
   Trabalha com palavras e suas posições: [{ t, x0, x1, y0, y1 }]. Cada empresa faz o seu, então a pessoa sempre confere antes de salvar. */
const Holerite = (() => {
  const simples = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const DIN = /^-?(?:\d{1,3}(?:[.\s]\d{3})+|\d+),\d{2}-?$/, cent = s => Math.abs(Number(s.replace(/\D/g, '')));
  const DESC = /\binss\b|\birrf\b|imposto de renda|\bi\.?r\.?\b|transp|\bvt\b|adiant|refei|aliment|\bvr\b|\bva\b|saude|odont|sindic|contrib|falta|atras|emprest|consign|descont|pensao|copart|farmac|convenio|seguro|mensalid/;
  const PROV = /salario|\bsal\b|hora|dsr|repouso|comiss|gratif|bonus|adicional|ferias|13|noturn|insalub|pericul|premio|abono|ajuda|reembols|dias normais|vencimento base|produtiv|plr/;
  const FORA = /\bbase\b|fgts|faixa|sal\.? ?contr|salario contrib|contribuicao inss|calc|liquido|total|cnpj|cpf|agencia|conta corrente|admiss|salario base|\bcbo\b|\bpis\b/;

  // Junta as palavras em linhas, pela altura
  function linhas(ps) {
    const r = [];
    for (const p of [...ps].sort((a, b) => (a.y0 + a.y1) - (b.y0 + b.y1))) {
      const c = (p.y0 + p.y1) / 2, l = r.find(l => Math.abs(l.c - c) < Math.max(3, (p.y1 - p.y0) * .55));
      if (l) { l.p.push(p); l.c = (l.c * (l.p.length - 1) + c) / l.p.length; } else r.push({ c, p: [p] });
    }
    return r.sort((a, b) => a.c - b.c).map(l => {
      l.p.sort((a, b) => a.x0 - b.x0);
      const p = []; for (const w of l.p) { // "1 . 234 , 56" e "R$ 10,00" às vezes vêm quebrados
        const u = p[p.length - 1]; if (u && /^[\d.,]+$/.test(u.t) && /^[\d.,]+$/.test(w.t) && !DIN.test(u.t) && w.x0 - u.x1 < (w.y1 - w.y0) * .5) { u.t += w.t; u.x1 = w.x1; } else p.push({ ...w });
      }
      return { p, txt: simples(p.map(w => w.t).join(' ')), din: p.filter(w => DIN.test(w.t)).map(w => ({ v: cent(w.t), x: (w.x0 + w.x1) / 2, x0: w.x0 })) };
    });
  }

  function entender(palavras, nomes = []) {
    const L = linhas(palavras), tudo = L.map(l => l.txt).join('\n'), r = { itens: [], liquido: 0, bruto: 0, descontos: 0, mes: null, quem: null, certo: false };
    // colunas "Vencimentos" e "Descontos" do cabeçalho
    let cv, cd; for (const l of L) { const v = l.p.find(w => /^(vencimentos?|proventos?)$/.test(simples(w.t))), d = l.p.find(w => /^descontos?$/.test(simples(w.t))); if (v && d && !/total/.test(l.txt)) { cv = (v.x0 + v.x1) / 2; cd = (d.x0 + d.x1) / 2; break; } }
    const perto = (i, x) => { for (let k = i; k <= i + 2 && L[k]; k++) { const ds = L[k].din.filter(d => k > i || d.x0 > x); if (ds.length) return k > i ? ds.sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x))[0].v : ds[0].v; } return 0; };
    const rotulo = (i, re) => { const w = L[i].p.filter(w => re.test(simples(w.t))).pop(); return w && perto(i, (w.x0 + w.x1) / 2); };
    L.forEach((l, i) => {
      if (/liquid/.test(l.txt) && !/base|fgts/.test(l.txt)) { const v = rotulo(i, /liquid/); if (v) r.liquido = v; }
      if (/total/.test(l.txt)) { if (/vencim|provent/.test(l.txt)) r.bruto ||= rotulo(i, /vencim|provent/) || 0; if (/descont/.test(l.txt)) r.descontos ||= rotulo(i, /descont/) || 0; }
    });
    for (const l of L) {
      if (!l.din.length || FORA.test(l.txt)) continue;
      const ini = l.din[0].x0, nome = l.p.filter(w => w.x1 <= ini + 2 && !/^[\d.,/%:-]+$/.test(w.t)).map(w => w.t).join(' ').replace(/^[^\p{L}]+|[^\p{L}\d.)%]+$/gu, '').trim();
      if (nome.length < 3 || !/\p{L}{3}/u.test(nome) && !/inss/i.test(nome)) continue;
      const d = l.din[l.din.length - 1], s = simples(nome); let desc;
      if (cv !== undefined && Math.abs(d.x - cv) !== Math.abs(d.x - cd)) desc = Math.abs(d.x - cd) < Math.abs(d.x - cv); else if (DESC.test(s)) desc = true; else if (PROV.test(s)) desc = false; else continue;
      if (d.v) r.itens.push({ n: nome.slice(0, 60), v: d.v, d: desc });
    }
    const soma = d => r.itens.filter(x => x.d === d).reduce((t, x) => t + x.v, 0);
    r.bruto ||= soma(false); r.descontos ||= soma(true);
    if (!r.liquido && r.bruto > r.descontos) r.liquido = r.bruto - r.descontos;
    r.certo = r.liquido > 0 && Math.abs(r.bruto - r.descontos - r.liquido) <= 2;
    const MS = ['janeiro', 'fevereiro', 'marco', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
    let m = tudo.match(new RegExp(`(${MS.join('|')})\\s*(?:/|de|-)?\\s*(20\\d\\d)`)); if (m) r.mes = `${m[2]}-${String(MS.indexOf(m[1]) + 1).padStart(2, '0')}`;
    else if (m = tudo.match(/(?:^|[^\d/])(0[1-9]|1[0-2])\/(20\d\d)/)) r.mes = `${m[2]}-${m[1]}`;
    for (const n of nomes) { const s = simples(n.nome).split(' ')[0]; if (s.length > 2 && new RegExp(`(^|[^a-z])${s.replace(/[^a-z]/g, '.')}([^a-z]|$)`).test(tudo)) { r.quem = n.id; break; } }
    return r;
  }

  // ===== Leitura, só carregada quando alguém usa =====
  const script = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => no(new Error('Não consegui abrir o leitor. Confira a internet.')); document.head.append(s); });
  let ocr;
  async function lerImagem(canvas, aviso) {
    if (!window.Tesseract) await script('ler/tesseract.min.js');
    const base = new URL('ler/', location.href).href;
    ocr ||= Tesseract.createWorker('por', 1, { workerPath: base + 'worker.min.js', corePath: base + 'tesseract-core-simd-lstm.wasm.js', langPath: base.replace(/\/$/, ''), workerBlobURL: false, logger: m => m.status === 'recognizing text' && aviso(m.progress) }).then(async w => { await w.setParameters({ tessedit_pageseg_mode: '6', preserve_interword_spaces: '1' }); return w; });
    let w; try { w = await ocr; } catch { ocr = null; throw new Error('O leitor não abriu neste aparelho. Digite o valor.'); }
    const { data } = await w.recognize(canvas, {}, { blocks: true }), ps = [];
    for (const b of data.blocks || []) for (const p of b.paragraphs) for (const l of p.lines) for (const x of l.words) if (x.text.trim()) ps.push({ t: x.text.trim(), x0: x.bbox.x0, x1: x.bbox.x1, y0: x.bbox.y0, y1: x.bbox.y1 });
    return ps;
  }
  // Prepara a foto: tira a sombra, endireita a folha e apaga as linhas da tabela, que atrapalham a leitura
  function limpar(fonte, w, h) {
    const k = Math.min(3, Math.max(.2, 2200 / Math.max(w, h))), W = Math.round(w * k), H = Math.round(h * k), tela = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d', { willReadFrequently: true }); x.fillStyle = '#fff'; x.fillRect(0, 0, W, H); return [c, x]; };
    const cinza = desenha => { // devolve um byte por ponto: 0 é tinta, 255 é papel
      const [c, x] = tela(); desenha(x); const d = x.getImageData(0, 0, W, H).data, g = new Uint8Array(W * H); for (let i = 0; i < g.length; i++) g[i] = d[i * 4] * .3 + d[i * 4 + 1] * .59 + d[i * 4 + 2] * .11;
      const q = 32, pw = Math.ceil(W / q), ph = Math.ceil(H / q), pap = new Float32Array(pw * ph); // papel: o tom claro de cada quadradinho
      for (let b = 0; b < ph; b++) for (let a = 0; a < pw; a++) { const hs = new Uint16Array(32); let n = 0; for (let y = b * q; y < Math.min(H, b * q + q); y += 2) for (let z = a * q; z < Math.min(W, a * q + q); z += 2) { hs[g[y * W + z] >> 3]++; n++; } let t = 0, m = 31; while (m > 0 && (t += hs[m]) < n * .3) m--; pap[b * pw + a] = m * 8 + 4; }
      for (let y = 0; y < H; y++) for (let z = 0; z < W; z++) { // mistura os vizinhos, para não aparecer emenda
        const fx = Math.max(0, Math.min(pw - 1.001, z / q - .5)), fy = Math.max(0, Math.min(ph - 1.001, y / q - .5)), a = fx | 0, b = fy | 0, u = fx - a, v = fy - b, b1 = Math.min(ph - 1, b + 1), a1 = Math.min(pw - 1, a + 1);
        const f = Math.max(50, (pap[b * pw + a] * (1 - u) + pap[b * pw + a1] * u) * (1 - v) + (pap[b1 * pw + a] * (1 - u) + pap[b1 * pw + a1] * u) * v); g[y * W + z] = Math.max(0, Math.min(255, (g[y * W + z] / f - .45) * 560)); }
      return g;
    };
    let g = cinza(x => x.drawImage(fonte, 0, 0, W, H));
    // Inclinação: o ângulo em que as linhas de texto ficam mais separadas umas das outras
    const nota = t => { const r = new Float32Array(H + 1), tg = Math.tan(t); for (let y = 0; y < H; y += 2) for (let z = 0; z < W; z += 3) if (g[y * W + z] < 110) { const l = Math.round(y - (z - W / 2) * tg); if (l >= 0 && l <= H) r[l]++; } let s = 0; for (let i = 2; i <= H; i++) s += (r[i] - r[i - 2]) ** 2; return s; };
    let ang = 0, best = nota(0) * 1.02; const tenta = t => { const n = nota(t); if (n > best) { best = n; ang = t; } }, gr = Math.PI / 180; for (let t = -6; t <= 6; t += .5) tenta(t * gr); const a0 = ang; for (let t = -.4; t <= .4; t += .1) tenta(a0 + t * gr);
    if (Math.abs(ang) > .15 * gr) g = cinza(x => { x.translate(W / 2, H / 2); x.rotate(-ang); x.drawImage(fonte, -W / 2, -H / 2, W, H); });
    // Linhas da tabela: traços escuros compridos demais para serem letra
    const tinta = i => g[i] < 150, som = new Uint8Array(W * H), cH = Math.round(W * .035), cV = Math.round(H * .035);
    const risca = (n, m, pos, min) => { for (let a = 0; a < n; a++) { let ini = -1, falha = 0; for (let b = 0; b <= m; b++) { const on = b < m && tinta(pos(a, b)); if (on) { if (ini < 0) ini = b; falha = 0; } else if (ini >= 0 && (++falha > 2 || b === m)) { if (b - falha - ini >= min) for (let c = ini; c <= b - falha; c++) som[pos(a, c)] = 1; ini = -1; falha = 0; } } } };
    risca(H, W, (a, b) => a * W + b, cH); risca(W, H, (a, b) => b * W + a, cV);
    const [c, x] = tela(), im = x.getImageData(0, 0, W, H), d = im.data;
    for (let y = 0; y < H; y++) for (let z = 0; z < W; z++) { const i = y * W + z, r = som[i] || (z && som[i - 1]) || (z < W - 1 && som[i + 1]) || (y && som[i - W]) || (y < H - 1 && som[i + W]); d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = r ? 255 : g[i]; }
    x.putImageData(im, 0, 0); return c;
  }
  async function ler(arq, nomes, aviso = () => {}) {
    if (arq.type === 'application/pdf' || /\.pdf$/i.test(arq.name)) {
      const base = new URL('ler/', location.href).href, pdf = await import(base + 'pdf.min.mjs'); pdf.GlobalWorkerOptions.workerSrc = base + 'pdf.worker.min.mjs';
      let doc; try { doc = await pdf.getDocument({ data: await arq.arrayBuffer(), isEvalSupported: false }).promise; } catch (e) { throw new Error(e?.name === 'PasswordException' ? 'Este PDF tem senha. Tire um print da tela e envie a imagem.' : 'Não consegui abrir este PDF.'); }
      const pg = await doc.getPage(1), vp = pg.getViewport({ scale: 1 }), t = await pg.getTextContent(), ps = [];
      for (const i of t.items) if (i.str.trim()) { // cada pedaço vira palavras, com a largura dividida pelas letras
        const [, , , , x, y] = i.transform, alt = i.height || 10, cw = i.width / i.str.length; for (const m of i.str.matchAll(/\S+/g)) ps.push({ t: m[0], x0: x + m.index * cw, x1: x + (m.index + m[0].length) * cw, y0: vp.height - y - alt, y1: vp.height - y });
      }
      if (ps.length > 15) return entender(ps, nomes);
      const v2 = pg.getViewport({ scale: 2.5 }), c = document.createElement('canvas'); c.width = v2.width; c.height = v2.height; await pg.render({ canvas: c, canvasContext: c.getContext('2d'), viewport: v2 }).promise;
      return entender(await lerImagem(limpar(c, c.width, c.height), aviso), nomes);
    }
    let b; try { b = await createImageBitmap(arq, { imageOrientation: 'from-image' }); } catch { throw new Error('Não consegui abrir esta imagem.'); }
    return entender(await lerImagem(limpar(b, b.width, b.height), aviso), nomes);
  }
  return { ler, entender };
})();
if (typeof module !== 'undefined' && module) module.exports = Holerite;
