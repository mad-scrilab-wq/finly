/* Leitura de extratos (OFX, CSV) e de texto colado. Funções puras.
   Cada leitor devolve [{d, v, desc, ext?, n?, conta?}] com v em centavos: negativo é gasto. */
const Importar = (() => {
  const limpa = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();

  // "1.234,56", "1234.56", "R$ 85", "-45,90", "(45,90)" -> centavos
  function valor(t) {
    let s = String(t).replace(/r\$|\s|"/gi, '');
    const neg = /^\(.*\)$/.test(s) || /-/.test(s);
    s = s.replace(/[^\d.,]/g, '');
    if (!/\d/.test(s)) return null;
    const m = s.match(/[.,](\d{1,2})$/);
    const cents = m ? m[1].padEnd(2, '0') : '00', int = (m ? s.slice(0, -m[0].length) : s).replace(/[.,]/g, '') || '0';
    const n = Number(int) * 100 + Number(cents);
    return Number.isSafeInteger(n) ? (neg ? -n : n) : null;
  }
  const existe = (a, m, d) => { const t = new Date(a, m - 1, d); return a > 1990 && a < 2100 && t.getMonth() === m - 1 && t.getDate() === d; };
  const iso = (a, m, d) => existe(+a, +m, +d) ? `${a}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}` : null;
  function data(t, h) {
    let m;
    if (m = String(t).match(/(\d{4})-(\d{1,2})-(\d{1,2})/)) return iso(m[1], m[2], m[3]);
    if (m = String(t).match(/(\d{1,2})[\/.-](\d{1,2})(?:[\/.-](\d{4}|\d{2}))?(?!\d)/)) {
      let a = m[3] ? (m[3].length === 2 ? '20' + m[3] : m[3]) : h.slice(0, 4);
      const r = iso(a, m[2], m[1]);
      return r && !m[3] && r > h.slice(0, 8) + '99' && +m[2] > +h.slice(5, 7) + 1 ? iso(+a - 1, m[2], m[1]) : r;
    }
    return null;
  }

  function ofx(txt) {
    const r = [];
    for (const b of txt.split(/<STMTTRN>/i).slice(1)) {
      const g = k => (b.match(new RegExp(`<${k}>([^<\\r\\n]*)`, 'i')) || [])[1]?.trim() || '';
      const dt = g('DTPOSTED'), d = iso(dt.slice(0, 4), dt.slice(4, 6), dt.slice(6, 8)), v = valor(g('TRNAMT'));
      if (d && v) r.push({ d, v, desc: (g('MEMO') || g('NAME') || 'Sem descrição').replace(/&amp;/g, '&').slice(0, 120), ext: g('FITID').slice(0, 80) || undefined });
    }
    return r;
  }

  function linhas(txt, sep) {
    const L = []; let c = '', l = [], q = false;
    for (let i = 0; i < txt.length; i++) {
      const x = txt[i];
      if (q) { if (x === '"') { if (txt[i + 1] === '"') { c += '"'; i++; } else q = false; } else c += x; }
      else if (x === '"') q = true;
      else if (x === sep) { l.push(c); c = ''; }
      else if (x === '\n') { l.push(c); L.push(l); l = []; c = ''; }
      else if (x !== '\r') c += x;
    }
    l.push(c); L.push(l);
    return L.map(l => l.map(c => c.trim())).filter(l => l.some(Boolean));
  }
  function csv(txt, h) {
    txt = txt.replace(/^\ufeff/, '');
    const cabeca = txt.split('\n').slice(0, 15).join('\n');
    const sep = [';', '\t', ','].map(s => [cabeca.split(s).length, s]).sort((a, b) => b[0] - a[0])[0][1];
    const L = linhas(txt, sep);
    const acha = (l, re) => l.findIndex(c => re.test(limpa(c)));
    let k = L.findIndex(l => acha(l, /^(data|date|dt)/) >= 0 && acha(l, /valor|amount|credito|debito|quantia/) >= 0), cd, cv, cs, cc, ce;
    if (k >= 0) {
      const c = L[k];
      cd = acha(c, /^(data|date|dt)/);
      cv = acha(c, /^(valor|amount|quantia)/);
      cs = acha(c, /descri|title|historico|lancamento|estabelecimento|memo|detalhe/);
      cc = acha(c, /^credito|entrada/); ce = acha(c, /^debito|saida/);
      if (cv < 0 && cc < 0) cv = acha(c, /valor/);
    } else {
      const l = L.find(l => l.some(c => data(c, h)) && l.some(c => !data(c, h) && /^[-(]?\s*(r\$)?\s*-?[\d.]+([.,]\d{1,2})?\)?$/i.test(c)));
      if (!l) return [];
      cd = l.findIndex(c => data(c, h));
      cv = l.findIndex((c, i) => i !== cd && /^[-(]?\s*(r\$)?\s*-?[\d.]+([.,]\d{1,2})?\)?$/i.test(c));
      cs = l.findIndex((c, i) => i !== cd && i !== cv && /[a-z]{2}/i.test(c));
    }
    const r = [];
    for (const l of L.slice(k + 1)) {
      const d = data(l[cd] || '', h);
      let v = cv >= 0 ? valor(l[cv] || '') : null;
      if (v == null && cc >= 0) v = Math.abs(valor(l[cc] || '') || 0) - (ce >= 0 ? Math.abs(valor(l[ce] || '') || 0) : 0);
      if (d && v) r.push({ d, v, desc: (l[cs] || 'Sem descrição').slice(0, 120) });
    }
    return r;
  }

  const ENTROU = /\b(recebi|recebido|recebemos|salario|ganhei|vendi|reembolso|entrou|pix recebido|rendimento)\b/;
  // "mercado 85,00 ontem", "paguei 120 de luz dia 10/12", "tênis 300 em 3x no cartão"
  function texto(txt, h) {
    const r = [];
    for (let l of txt.split(/\n/)) {
      l = l.replace(/^\s*([-*•]|\d+[.)])\s+/, '').trim();
      if (!l) continue;
      const n = limpa(l);
      let s = ' ' + l + ' ', d = h, p = 1;
      const tira = re => { s = s.replace(re, ' '); };
      const dt = l.match(/(\d{4}-\d{1,2}-\d{1,2})|(\d{1,2}\/\d{1,2}(?:\/\d{2,4})?)/);
      if (dt && data(dt[0], h)) { d = data(dt[0], h); s = s.replace(dt[0], ' '); tira(/\s(no )?dia(?=\s)/i); }
      else if (/\banteontem\b/.test(n)) { d = Calc.somaDia(h, -2); tira(/anteontem/i); }
      else if (/\bontem\b/.test(n)) { d = Calc.somaDia(h, -1); tira(/ontem/i); }
      else tira(/\shoje(?=\s)/i);
      const px = s.match(/(?:\bem\s*)?\b(\d{1,2})\s*(?:x|vezes)(?=\s|,|\.|$)/i);
      if (px && +px[1] > 1) { p = +px[1]; s = s.replace(px[0], ' '); }
      const vs = [...s.matchAll(/([-+]?)\s*(r\$)?\s*([-+]?\d[\d.]*(?:,\d{1,2})?)(?![\d/])\s*(reais|real)?/gi)];
      const vm = vs.find(x => x[2] || x[4]) || vs.find(x => /[.,]\d{2}$/.test(x[3])) || vs[vs.length - 1];
      if (!vm) continue;
      let v = Math.abs(valor(vm[3]));
      if (!v) continue;
      s = s.replace(vm[0], ' ');
      const mais = vm[1] === '+' || vm[3][0] === '+';
      tira(/\s(gastei|paguei|comprei|recebi|gasto|recebido|reais|foi|um|uma)(?=\s)/gi);
      s = s.replace(/[;|,]+/g, ' ').replace(/\s+/g, ' ').trim().replace(/^(de|com|no|na|do|da|em|:|-)\s+/i, '').replace(/\s+(de|com|no|na|em|:|-)$/i, '').trim();
      r.push({ d, v: mais || ENTROU.test(n) ? v : -v, desc: (s ? s[0].toUpperCase() + s.slice(1) : '').slice(0, 120), n: p > 1 ? p : undefined, linha: l });
    }
    return r;
  }

  function ler(txt, h) {
    if (/<STMTTRN>/i.test(txt)) return { tipo: 'ofx', itens: ofx(txt) };
    const c = csv(txt, h);
    if (c.length && c.length >= txt.split('\n').filter(x => x.trim()).length * .4) return { tipo: 'csv', itens: c };
    return { tipo: 'texto', itens: texto(txt, h) };
  }

  // Adivinha a categoria: primeiro pelo que a família já usou, depois pelas pistas
  function categoria(desc, tipo, cats, lancs) {
    const n = limpa(desc);
    if (!n) return null;
    let melhor = null;
    for (const id in lancs) { const l = lancs[id]; if (l.t === tipo && l.cat && l.desc && limpa(l.desc) === n && (!melhor || (l.em || 0) > (melhor.em || 0))) melhor = l; }
    if (melhor) return melhor.cat;
    let r = null, tam = 0;
    for (const c of cats) if (c.tipo === tipo) for (const p of [c.nome, ...(c.pistas || '').split(',')]) {
      const q = limpa(p);
      if (q.length > 1 && q.length > tam && new RegExp(`(^|[^a-z0-9])${q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}([^a-z0-9]|$)`).test(n)) { r = c.id; tam = q.length; }
    }
    return r;
  }
  return { ler, ofx, csv, texto, valor, data, categoria, limpa };
})();
if (typeof module !== 'undefined') module.exports = Importar;
