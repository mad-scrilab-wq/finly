/* Dados na tela + conversa com o servidor.
   Toda mudança aparece na hora e vai para uma fila; sem internet, a fila espera e tenta de novo.
   No exemplo, nada sai do aparelho. */
const TIPOS = ['pessoa', 'conta', 'cartao', 'categoria', 'orcamento', 'meta', 'divida', 'mesada', 'compra', 'config', 'lanc'];
const novoId = () => { const b = crypto.getRandomValues(new Uint8Array(12)); return [...b].map(x => x.toString(16).padStart(2, '0')).join(''); };
const guarda = { // localStorage pode faltar ou recusar
  ler(k) { try { return JSON.parse(localStorage.getItem('ced-' + k)); } catch { return null; } },
  por(k, v) { try { v == null ? localStorage.removeItem('ced-' + k) : localStorage.setItem('ced-' + k, JSON.stringify(v)); } catch { /* segue sem guardar */ } },
};

const Loja = {
  D: null, eu: null, rev: 0, demo: false, fila: [], enviando: false, semRede: false, fotosDemo: {},
  aoMudar() {}, aoAvisar() {}, aoSair() {},

  vazia() { return Object.fromEntries(TIPOS.map(t => [t, {}])); },

  async pedir(r, corpo, opc = {}) {
    let x;
    try {
      x = await fetch('api.php?r=' + r, corpo === undefined ? { credentials: 'same-origin' } : {
        method: 'POST', credentials: 'same-origin',
        headers: { 'X-Casa-Em-Dia': '1', ...(corpo instanceof FormData ? {} : { 'Content-Type': 'application/json' }) },
        body: corpo instanceof FormData ? corpo : JSON.stringify(corpo),
      });
    } catch { throw Object.assign(new Error('Sem internet. Tente de novo em instantes.'), { rede: true }); }
    let j;
    try { j = await x.json(); } catch { throw Object.assign(new Error('O servidor não respondeu direito. Tente de novo.'), { rede: x.status >= 500 || x.ok, http: x.status }); }
    if (!x.ok) {
      if (x.status === 401 && !opc.quieto) this.aoSair();
      throw Object.assign(new Error(j.erro || 'Algo deu errado.'), { http: x.status, rede: x.status >= 500 || x.status === 429 });
    }
    return j;
  },

  async carregar() {
    const j = await this.pedir('dados');
    this.demo = false; this.D = this.vazia(); this.eu = j.eu; this.rev = j.rev;
    for (const x of j.itens) this.D[x.t][x.i] = x.d;
    this.fila = guarda.ler('fila-' + this.eu.id) || [];
    for (const o of this.fila) this.aplicar(o);
    this.enviar();
  },
  comecarExemplo() { this.demo = true; this.fila = []; Object.assign(this, montarExemplo(Calc.hoje())); this.rev = 0; },

  aplicar(o) { if (o.op === 'put') this.D[o.tipo][o.id] = o.dados; else delete this.D[o.tipo][o.id]; },

  // mudancas: [tipo, id, dados | null]. Devolve uma função que desfaz tudo.
  salvar(mudancas) {
    const volta = mudancas.map(([t, id]) => [t, id, this.D[t][id] || null]);
    for (const [tipo, id, dados] of mudancas) {
      const o = dados ? { op: 'put', tipo, id, dados: JSON.parse(JSON.stringify(dados)) } : { op: 'del', tipo, id };
      this.aplicar(o);
      if (!this.demo) this.fila.push(o);
    }
    if (!this.demo) { this.guardarFila(); this.enviar(); }
    this.aoMudar();
    return () => this.salvar(volta);
  },
  guardarFila() { guarda.por('fila-' + this.eu.id, this.fila.length ? this.fila : null); },

  async enviar() {
    if (this.enviando || this.demo || !this.fila.length) return;
    this.enviando = true;
    try {
      while (this.fila.length) {
        const lote = this.fila.slice(0, 200);
        await this.pedir('salvar', { ops: lote });
        this.fila.splice(0, lote.length); this.guardarFila();
        if (this.semRede) { this.semRede = false; this.aoAvisar('Pronto, tudo salvo.'); }
      }
    } catch (e) {
      if (e.rede) { if (!this.semRede) { this.semRede = true; this.aoAvisar('Sem internet. Assim que voltar, eu salvo.'); } }
      else if (e.http !== 401) { // o servidor recusou: descarta e volta ao que está salvo
        this.fila = []; this.guardarFila(); this.aoAvisar('Não deu para salvar: ' + e.message);
        this.enviando = false;
        try { await this.carregar(); this.aoMudar(); } catch { /* tenta na próxima */ }
      }
    }
    this.enviando = false;
  },

  // Busca o que a outra pessoa mudou
  async atualizar() {
    if (this.demo || !this.eu) return;
    if (this.fila.length) return this.enviar();
    try {
      const j = await this.pedir('dados&desde=' + this.rev);
      if (this.fila.length || this.demo) return;
      this.rev = j.rev; if (j.eu) this.eu = j.eu;
      for (const x of j.itens) if (x.x) delete this.D[x.t][x.i]; else this.D[x.t][x.i] = x.d;
      if (j.itens.length) this.aoMudar();
    } catch { /* tenta de novo na próxima volta */ }
  },

  async enviarFoto(blob) {
    if (this.demo) { const id = novoId(); this.fotosDemo[id] = URL.createObjectURL(blob); return id; }
    const f = new FormData(); f.append('foto', blob, 'foto.jpg');
    return (await this.pedir('foto', f)).id;
  },
  urlFoto(id) { return this.demo ? this.fotosDemo[id] || '' : 'api.php?r=foto&id=' + encodeURIComponent(id); },
};
