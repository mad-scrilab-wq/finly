/* Liga o app ao Supabase: troca só a conversa com o servidor, o resto do app é o mesmo. */
{
  const base = () => CONFIG.url.replace(/\/+$/, '');
  let ses = guarda.ler('sessao'), renovando = null;
  const guardar = s => { ses = s ? { a: s.access_token, r: s.refresh_token, ate: Date.now() + (s.expires_in || 3600) * 1000 } : null; guarda.por('sessao', ses); };
  const erro = (m, http, rede) => Object.assign(new Error(m), { http, rede: !!rede });

  async function http(cam, corpo, { token, metodo = 'POST' } = {}) {
    let x, j = null;
    try { x = await fetch(base() + cam, { method: metodo, headers: { apikey: CONFIG.chave, 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) }, body: JSON.stringify(corpo || {}) }); }
    catch { throw erro('Sem internet. Tente de novo em instantes.', 0, true); }
    const t = await x.text(); try { j = t ? JSON.parse(t) : null; } catch { /* resposta que não é JSON */ }
    if (x.ok) return j;
    const e = erro('Algo deu errado. Tente de novo.', x.status, x.status >= 500 || x.status === 429);
    e.cod = j?.error_code || j?.code || '';
    if (e.cod === 'PT422') { e.message = j.message; e.http = +j.details || 422; } // recado escrito em banco.sql
    if (e.cod === 'PGRST202') e.message = 'Falta atualizar o banco no Supabase. O passo a passo está no guia.';
    throw e;
  }
  // Troca o passe antes de vencer. Outra aba pode já ter trocado: olha o que está guardado.
  async function passe() {
    ses = guarda.ler('sessao') || ses; if (!ses) return null;
    if (ses.ate - Date.now() > 60000) return ses.a;
    renovando ||= http('/auth/v1/token?grant_type=refresh_token', { refresh_token: ses.r }).then(s => { guardar(s); return ses.a; })
      .catch(e => { if (e.rede) throw e; guardar(null); return null; }).finally(() => { renovando = null; });
    return renovando;
  }
  const rpc = async (f, a, aberto) => { const token = await passe(); if (!token && !aberto) throw erro('Entre de novo para continuar.', 401); return http('/rest/v1/rpc/' + f, a, { token }); };

  const FALA = { invalid_credentials: 'E-mail ou senha não conferem.', user_already_exists: 'Já existe um acesso com esse e-mail.', email_exists: 'Já existe um acesso com esse e-mail.', weak_password: 'Escolha uma senha mais forte, com pelo menos 8 caracteres.', over_request_rate_limit: 'Muitas tentativas. Espere alguns minutos.', email_address_invalid: 'Confira o e-mail.', validation_failed: 'Confira o e-mail e a senha.', signup_disabled: 'A criação de acessos está desligada no Supabase (Authentication, Sign In / Providers).', email_not_confirmed: 'Este acesso espera confirmação por e-mail. No Supabase, desligue “Confirm email”.', same_password: 'A senha nova é igual à atual.' };
  const auth = (cam, c, o) => http('/auth/v1/' + cam, c, o).catch(e => { if (FALA[e.cod]) e.message = FALA[e.cod]; throw e; });
  const entrar = async (email, password) => guardar(await auth('token?grant_type=password', { email, password }));
  async function cadastrar(email, password) {
    if ((password || '').length < 8) throw erro('A senha precisa ter pelo menos 8 caracteres.', 422);
    let s; try { s = await auth('signup', { email, password }); } catch (e) { if (!/exists/.test(e.cod)) throw e; return entrar(email, password); } // já cadastrado: tenta entrar com a senha
    if (!s.access_token) throw erro(FALA.email_not_confirmed, 422);
    guardar(s);
  }
  const endereco = () => location.origin + location.pathname.replace(/[^/]*$/, '');
  const emBase64 = b => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result.split(',')[1]); r.onerror = () => no(new Error('Não consegui ler a foto.')); r.readAsDataURL(b); });

  const FAZ = {
    async inicio() { if (!CONFIG.url || !CONFIG.chave) return { instalado: false }; const r = await rpc('inicio', {}, true); return { ...r, semcasa: !!ses && !r.eu }; },
    entrar: c => entrar(c.email, c.senha),
    async criar(c) { await cadastrar(c.email, c.senha); return rpc('criar_casa', { nome: c.nome, casa: c.casa, base: c.base || null, quem: c.quem || null, codigo: c.codigo || null }); },
    'familia-ver': c => rpc('familia_ver', c, true),
    'familia-convidar': async () => ({ link: endereco() + '#familia-' + (await rpc('familia_convidar')).codigo }),
    'convite-ver': c => rpc('convite_ver', c, true),
    async 'convite-aceitar'(c) {
      const v = await rpc('convite_ver', { codigo: c.codigo }, true);
      if (v.email) { await http('/rest/v1/rpc/convite_trocar_senha', { codigo: c.codigo, senha: c.senha }); return entrar(v.email, c.senha); }
      await cadastrar(c.email, c.senha); return rpc('convite_aceitar', { codigo: c.codigo });
    },
    dados: (c, desde) => rpc('dados', { desde: +desde || 0 }),
    salvar: c => rpc('salvar', c),
    acessos: async () => ({ ...await rpc('acessos'), endereco: endereco() }),
    'convite-criar': async c => ({ link: endereco() + '#convite-' + (await rpc('convite_criar', c)).codigo }),
    'acesso-remover': c => rpc('acesso_remover', c),
    'chave-criar': async c => ({ ...await rpc('chave_criar', c), mcp: base() + '/functions/v1/muse/mcp', api: base() + '/functions/v1/muse/openapi' }),
    'chave-apagar': c => rpc('chave_apagar', c),
    async senha(c) { const { email } = Loja.eu; try { await entrar(email, c.atual); } catch (e) { throw e.rede ? e : erro('A senha atual não confere.', 422); } if ((c.nova || '').length < 8) throw erro('A senha precisa ter pelo menos 8 caracteres.', 422); await auth('user', { password: c.nova }, { token: ses.a, metodo: 'PUT' }); },
    async sair() { await Loja.avisos.desligar().catch(() => {}); const t = ses?.a; guardar(null); if (t) await http('/auth/v1/logout', {}, { token: t }).catch(() => {}); },
  };
  // Avisos no celular (Web Push)
  const b64 = b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const bytes = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
  const iphone = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const app = () => navigator.standalone || matchMedia('(display-mode: standalone)').matches;
  const inscricao = async () => (await navigator.serviceWorker.getRegistration())?.pushManager.getSubscription();
  Loja.avisos = {
    async estado() {
      if (iphone() && !app()) return 'baixar';
      if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) return 'naoda';
      if (Notification.permission === 'denied') return 'bloqueado';
      const i = Notification.permission === 'granted' && await inscricao(); if (!i) return 'desligado';
      return (await rpc('avisos_estado', { endpoint: i.endpoint })).ligado ? 'ligado' : 'desligado';
    },
    async ligar() {
      if (await Notification.requestPermission() !== 'granted') throw erro('Sem a permissão do celular, não consigo avisar.', 422);
      const reg = await navigator.serviceWorker.ready; let { publica } = await rpc('avisos_estado', { endpoint: '' });
      if (!publica) { // primeira vez na casa: cria a assinatura que identifica os avisos do Juntin
        const par = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']), k = await crypto.subtle.exportKey('jwk', par.privateKey);
        publica = (await rpc('avisos_chaves', { publica: b64(await crypto.subtle.exportKey('raw', par.publicKey)), privada: { kty: k.kty, crv: k.crv, x: k.x, y: k.y, d: k.d } })).publica;
      }
      let i = await reg.pushManager.getSubscription();
      if (i?.options?.applicationServerKey && b64(i.options.applicationServerKey) !== publica) { await i.unsubscribe(); i = null; }
      try { i ||= await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes(publica) }); } catch { throw erro('O celular não deixou ligar os avisos. Tente de novo.', 422); }
      const j = i.toJSON(); await rpc('avisos_ligar', { endpoint: j.endpoint, p256dh: j.keys.p256dh, auth: j.keys.auth, funcao: base() + '/functions/v1/muse/avisos', site: endereco() });
    },
    async desligar() { const i = await inscricao(); if (i) { await rpc('avisos_desligar', { endpoint: i.endpoint }); await i.unsubscribe(); } },
    async testar() { const i = await inscricao(); await rpc('avisos_testar', { endpoint: i?.endpoint || '' }); },
  };
  Loja.pedir = async function (r, corpo, opc = {}) {
    const [acao, desde] = r.split('&desde=');
    try { return await FAZ[acao](corpo, desde) ?? {}; }
    catch (e) { if (e.http === 401 && !opc.quieto) { guardar(null); this.aoSair(); } throw e; }
  };
  Loja.enviarFoto = async function (blob) { if (this.demo) { const id = novoId(); this.fotosDemo[id] = URL.createObjectURL(blob); return id; } return (await rpc('foto_salvar', { foto: await emBase64(blob) })).id; };
  Loja.urlFoto = async function (id) { if (this.fotosDemo[id]) return this.fotosDemo[id]; const b = await rpc('foto_ler', { foto: id }); return this.fotosDemo[id] = b ? 'data:image/jpeg;base64,' + b : ''; };
}
