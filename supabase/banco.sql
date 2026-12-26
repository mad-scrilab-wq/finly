-- Juntin: cole tudo no SQL Editor do Supabase e clique em Run. Pode rodar de novo sem perder dados.
-- As tabelas ficam trancadas. O app só entra pelas funções abaixo, e cada pessoa só alcança a própria casa.

create table if not exists public.ced_casas (
  id uuid primary key default gen_random_uuid(), nome text not null, rev bigint not null default 0, criado timestamptz not null default now());
create table if not exists public.ced_membros (
  usuario uuid primary key references auth.users(id) on delete cascade, casa uuid not null references public.ced_casas(id) on delete cascade,
  pessoa text not null, admin boolean not null default false, unique (casa, pessoa));
create table if not exists public.ced_itens (
  casa uuid not null references public.ced_casas(id) on delete cascade, tipo text not null, id text not null,
  dados jsonb not null, rev bigint not null, excluido boolean not null default false, mudou timestamptz not null default now(), primary key (casa, tipo, id));
create index if not exists ced_itens_rev on public.ced_itens (casa, rev);
create table if not exists public.ced_convites (
  codigo text primary key, casa uuid not null references public.ced_casas(id) on delete cascade, pessoa text not null, expira timestamptz not null);
create table if not exists public.ced_chaves (
  id bigint generated always as identity primary key, casa uuid not null references public.ced_casas(id) on delete cascade,
  codigo text not null unique, nome text not null, pessoa text not null, criado timestamptz not null default now(), usado timestamptz);
create table if not exists public.ced_fotos (
  id uuid primary key default gen_random_uuid(), casa uuid not null references public.ced_casas(id) on delete cascade, dados bytea not null, criado timestamptz not null default now());

-- Outras famílias: cada uma tem a própria casa. Só quem cuida do app (a primeira casa) gera o link de entrada.
alter table public.ced_casas add column if not exists principal boolean not null default false;
update public.ced_casas set principal = true where id = (select id from public.ced_casas order by criado limit 1) and not exists (select 1 from public.ced_casas where principal);
create table if not exists public.ced_familias (
  codigo text primary key, de uuid not null references public.ced_casas(id) on delete cascade, quem text not null, expira timestamptz not null);

-- Tranca: sem nenhuma política, ninguém lê nem grava direto nas tabelas
do $$ declare t text; begin
  foreach t in array array['ced_casas','ced_membros','ced_itens','ced_convites','ced_chaves','ced_fotos','ced_familias'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated, public', t);
  end loop; end $$;

-- Erro com recado para a pessoa; o número vira o código HTTP
create or replace function public.ced_aviso(http int, recado text) returns void language plpgsql set search_path = '' as $$
begin raise sqlstate 'PT422' using message = recado, detail = http::text; end $$;
create or replace function public.ced_hash(x text) returns text language sql immutable set search_path = '' as $$ select encode(sha256(convert_to(x, 'UTF8')), 'hex') $$;
create or replace function public.ced_sortear() returns text language sql volatile set search_path = '' as $$ select replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '') $$;

create or replace function public.ced_membro() returns public.ced_membros language plpgsql stable security definer set search_path = '' as $$
declare m public.ced_membros; begin
  select * into m from public.ced_membros where usuario = (select auth.uid());
  if m.usuario is null then perform public.ced_aviso(401, 'Entre de novo para continuar.'); end if;
  return m;
end $$;
create or replace function public.ced_admin() returns public.ced_membros language plpgsql stable security definer set search_path = '' as $$
declare m public.ced_membros := public.ced_membro(); begin
  if not m.admin then perform public.ced_aviso(403, 'Só quem criou a casa pode fazer isso.'); end if;
  return m;
end $$;

-- Grava uma lista de mudanças: ou entra tudo, ou não entra nada
create or replace function public.ced_gravar(c uuid, quem text, ops jsonb) returns bigint language plpgsql security definer set search_path = '' as $$
declare r bigint; o jsonb; t text; i text; d jsonb; antes jsonb; begin
  if jsonb_typeof(ops) is distinct from 'array' or jsonb_array_length(ops) = 0 then perform public.ced_aviso(422, 'Nada para salvar.'); end if;
  if jsonb_array_length(ops) > 500 then perform public.ced_aviso(413, 'Mudanças demais de uma vez.'); end if;
  update public.ced_casas set rev = rev + 1 where id = c returning rev into r; -- também põe na fila quem gravar ao mesmo tempo
  for o in select * from jsonb_array_elements(ops) loop
    t := o->>'tipo'; i := o->>'id';
    if t is null or i is null or i !~ '^[A-Za-z0-9_-]{1,64}$'
       or t <> all (array['pessoa','conta','cartao','categoria','orcamento','meta','divida','mesada','compra','config','lanc']) then perform public.ced_aviso(422, 'Mudança inválida.'); end if;
    if o->>'op' = 'del' then
      if t = 'pessoa' and exists (select 1 from public.ced_membros where casa = c and pessoa = i) then perform public.ced_aviso(422, 'Essa pessoa tem acesso ao app. Remova o acesso antes.'); end if;
      update public.ced_itens set excluido = true, dados = '{}', rev = r, mudou = now() where casa = c and tipo = t and id = i;
      continue;
    end if;
    d := o->'dados';
    if o->>'op' is distinct from 'put' or jsonb_typeof(d) is distinct from 'object' then perform public.ced_aviso(422, 'Mudança inválida.'); end if;
    if length(d::text) > 200000 then perform public.ced_aviso(413, 'Esse item ficou grande demais.'); end if;
    d := jsonb_strip_nulls(d - 'ex') || case when jsonb_typeof(d->'ex') = 'object' then jsonb_build_object('ex', d->'ex') else '{}'::jsonb end; -- em "ex", vazio quer dizer "tirou"
    if t = 'pessoa' then d := d || jsonb_build_object('login', exists (select 1 from public.ced_membros where casa = c and pessoa = i)); end if;
    if t = 'lanc' then
      if coalesce(d->>'t', '') <> all (array['in','out','tr','pag','aj','ac']) or jsonb_typeof(d->'v') is distinct from 'number' or (d->>'v') !~ '^-?[0-9]{1,11}$'
         or (d->>'t' <> 'aj' and (d->>'v')::bigint < 0) or coalesce(d->>'d', '') !~ '^(19|20)[0-9]{2}-(0[1-9]|1[0-2])-(0[1-9]|[12][0-9]|3[01])$' then perform public.ced_aviso(422, 'Confira o valor e a data.'); end if;
      select dados into antes from public.ced_itens where casa = c and tipo = 'lanc' and id = i and not excluido; -- quem registrou não muda depois
      d := d || jsonb_build_object('por', coalesce(antes->>'por', d->>'por', quem)); antes := null;
    end if;
    insert into public.ced_itens (casa, tipo, id, dados, rev) values (c, t, i, d, r)
      on conflict (casa, tipo, id) do update set dados = excluded.dados, rev = excluded.rev, excluido = false, mudou = now();
  end loop;
  return r;
end $$;

create or replace function public.ced_eu(m public.ced_membros) returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('id', m.usuario, 'pessoa', m.pessoa, 'admin', m.admin, 'dono', m.admin and exists (select 1 from public.ced_casas where id = m.casa and principal), 'email', (select email from auth.users where id = m.usuario), 'casa', (select nome from public.ced_casas where id = m.casa)) $$;

-- Porteiro: depois que a casa existe, só cria acesso quem está com um convite valendo
create or replace function public.ced_porteiro() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from public.ced_casas) and not exists (select 1 from public.ced_convites where expira > now()) and not exists (select 1 from public.ced_familias where expira > now()) then raise exception 'Cadastro fechado: peça um convite.'; end if;
  return new;
end $$;
drop trigger if exists ced_porteiro on auth.users;
create trigger ced_porteiro before insert on auth.users for each row execute function public.ced_porteiro();

-- ===== O que o app chama =====
create or replace function public.inicio() returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare m public.ced_membros; begin
  if (select auth.uid()) is not null then select * into m from public.ced_membros where usuario = (select auth.uid()); end if;
  return jsonb_build_object('instalado', true, 'novo', not exists (select 1 from public.ced_casas), 'eu', case when m.usuario is null then null else public.ced_eu(m) end);
end $$;

-- Link para uma família nova: só quem cuida do app gera
create or replace function public.familia_convidar() returns jsonb language plpgsql security definer set search_path = '' as $$
declare m public.ced_membros := public.ced_admin(); c text := public.ced_sortear(); begin
  if not exists (select 1 from public.ced_casas where id = m.casa and principal) then perform public.ced_aviso(403, 'Só quem cuida do app pode chamar outra família.'); end if;
  if (select count(*) from public.ced_casas) >= 50 then perform public.ced_aviso(422, 'O app já está com 50 famílias.'); end if;
  delete from public.ced_familias f where f.expira < now();
  insert into public.ced_familias values (public.ced_hash(c), m.casa, (select dados->>'nome' from public.ced_itens where casa = m.casa and tipo = 'pessoa' and id = m.pessoa), now() + interval '7 days');
  return jsonb_build_object('codigo', c);
end $$;
create or replace function public.familia_ver(codigo text) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare f public.ced_familias; begin
  select * into f from public.ced_familias x where x.codigo = public.ced_hash(coalesce(familia_ver.codigo, '')) and x.expira > now();
  if f.codigo is null then perform public.ced_aviso(404, 'Este link venceu ou já foi usado. Peça outro.'); end if;
  return jsonb_build_object('de', f.quem);
end $$;

-- A primeira pessoa cria a primeira casa. Depois disso, só cria casa quem tem o link de família.
drop function if exists public.criar_casa(text, text, jsonb, text);
create or replace function public.criar_casa(nome text, casa text, base jsonb default null, quem text default null, codigo text default null) returns jsonb language plpgsql security definer set search_path = '' as $$
declare u uuid := (select auth.uid()); c uuid; p text := 'p1'; ops jsonb; n int; primeira boolean; begin
  if u is null then perform public.ced_aviso(401, 'Entre de novo para continuar.'); end if;
  perform pg_advisory_xact_lock(727001);
  if exists (select 1 from public.ced_membros where usuario = u) then perform public.ced_aviso(422, 'Este e-mail já entra em uma casa. Use outro.'); end if;
  primeira := not exists (select 1 from public.ced_casas);
  if not primeira then
    delete from public.ced_familias f where f.codigo = public.ced_hash(coalesce(criar_casa.codigo, '')) and f.expira > now();
    if not found then perform public.ced_aviso(403, 'Para criar uma casa, peça um link para quem já usa o Juntin.'); end if;
  end if;
  if base is not null then
    if base->>'app' is distinct from 'casa-em-dia' or jsonb_typeof(base->'dados') is distinct from 'object' or (base->'dados'->'pessoa'->(quem)) is null then perform public.ced_aviso(422, 'Esse arquivo não é uma base do Juntin.'); end if;
    p := quem;
  elsif coalesce(trim(nome), '') = '' then perform public.ced_aviso(422, 'Escreva o seu nome.'); end if;
  insert into public.ced_casas (nome, principal) values (left(coalesce(nullif(trim(casa), ''), 'Nossa casa'), 80), primeira) returning id into c;
  insert into public.ced_membros (usuario, casa, pessoa, admin) values (u, c, p, true);
  if base is null then
    perform public.ced_gravar(c, p, jsonb_build_array(jsonb_build_object('op', 'put', 'tipo', 'pessoa', 'id', p, 'dados', jsonb_build_object('nome', left(trim(nome), 40), 'cor', 0, 'peso', 1))));
  else
    select jsonb_agg(jsonb_build_object('op', 'put', 'tipo', t.key, 'id', x.key, 'dados', x.value)) into ops from jsonb_each(base->'dados') t cross join lateral jsonb_each(t.value) x;
    n := jsonb_array_length(ops);
    for k in 0..(n - 1) / 400 loop
      perform public.ced_gravar(c, p, (select jsonb_agg(e) from (select e from jsonb_array_elements(ops) with ordinality q(e, o) where o > k * 400 and o <= (k + 1) * 400) z));
    end loop;
  end if;
  return jsonb_build_object('ok', true);
end $$;

create or replace function public.dados(desde bigint default 0) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare m public.ced_membros := public.ced_membro(); r bigint; begin
  select rev into r from public.ced_casas where id = m.casa;
  if desde = r then return jsonb_build_object('rev', r, 'itens', '[]'::jsonb); end if;
  return jsonb_build_object('rev', r, 'eu', public.ced_eu(m), 'itens', coalesce((select jsonb_agg(case when excluido then jsonb_build_object('t', tipo, 'i', id, 'x', 1) else jsonb_build_object('t', tipo, 'i', id, 'd', dados) end)
    from public.ced_itens where casa = m.casa and rev > desde and (desde > 0 or not excluido)), '[]'::jsonb));
end $$;
create or replace function public.salvar(ops jsonb) returns jsonb language plpgsql security definer set search_path = '' as $$
declare m public.ced_membros := public.ced_membro(); begin return jsonb_build_object('rev', public.ced_gravar(m.casa, m.pessoa, ops)); end $$;

create or replace function public.foto_salvar(foto text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare m public.ced_membros := public.ced_membro(); b bytea; f uuid; begin
  if foto is null or length(foto) > 3000000 then perform public.ced_aviso(413, 'A foto é grande demais.'); end if;
  begin b := decode(foto, 'base64'); exception when others then perform public.ced_aviso(422, 'Esse arquivo não parece uma foto.'); end;
  if substring(b from 1 for 3) <> '\xffd8ff'::bytea then perform public.ced_aviso(422, 'Esse arquivo não parece uma foto.'); end if;
  insert into public.ced_fotos (casa, dados) values (m.casa, b) returning id into f;
  return jsonb_build_object('id', f);
end $$;
create or replace function public.foto_ler(foto uuid) returns text language plpgsql stable security definer set search_path = '' as $$
declare m public.ced_membros := public.ced_membro(); begin return (select replace(encode(dados, 'base64'), E'\n', '') from public.ced_fotos where id = foto and casa = m.casa); end $$;

create or replace function public.acessos() returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare m public.ced_membros := public.ced_admin(); begin
  return jsonb_build_object('pessoas', (select coalesce(jsonb_agg(jsonb_build_object('pessoa', pessoa, 'admin', admin)), '[]') from public.ced_membros where casa = m.casa),
    'chaves', (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'nome', nome, 'usado', usado) order by id), '[]') from public.ced_chaves where casa = m.casa));
end $$;
create or replace function public.convite_criar(pessoa text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare m public.ced_membros := public.ced_admin(); c text := public.ced_sortear(); begin
  if not exists (select 1 from public.ced_itens i where i.casa = m.casa and i.tipo = 'pessoa' and i.id = convite_criar.pessoa and not i.excluido) then perform public.ced_aviso(404, 'Pessoa não encontrada.'); end if;
  delete from public.ced_convites v where (v.casa = m.casa and v.pessoa = convite_criar.pessoa) or v.expira < now();
  insert into public.ced_convites values (public.ced_hash(c), m.casa, convite_criar.pessoa, now() + interval '7 days');
  return jsonb_build_object('codigo', c);
end $$;
create or replace function public.ced_convite(codigo text) returns public.ced_convites language plpgsql stable security definer set search_path = '' as $$
declare v public.ced_convites; begin
  select * into v from public.ced_convites x where x.codigo = public.ced_hash(coalesce(ced_convite.codigo, '')) and x.expira > now();
  if v.codigo is null then perform public.ced_aviso(404, 'Este convite venceu ou já foi usado. Peça outro.'); end if;
  return v;
end $$;
create or replace function public.convite_ver(codigo text) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare v public.ced_convites := public.ced_convite(codigo); begin
  return jsonb_build_object('casa', (select nome from public.ced_casas where id = v.casa), 'nome', (select dados->>'nome' from public.ced_itens where casa = v.casa and tipo = 'pessoa' and id = v.pessoa),
    'email', (select u.email from public.ced_membros m join auth.users u on u.id = m.usuario where m.casa = v.casa and m.pessoa = v.pessoa)); -- preenchido: o link é para trocar a senha
end $$;
create or replace function public.convite_aceitar(codigo text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare v public.ced_convites := public.ced_convite(codigo); u uuid := (select auth.uid()); d jsonb; begin
  if u is null then perform public.ced_aviso(401, 'Entre de novo para continuar.'); end if;
  if exists (select 1 from public.ced_membros where usuario = u) then perform public.ced_aviso(422, 'Este e-mail já entra em uma casa.'); end if;
  if exists (select 1 from public.ced_membros where casa = v.casa and pessoa = v.pessoa) then perform public.ced_aviso(422, 'Essa pessoa já tem acesso.'); end if;
  delete from public.ced_convites x where x.codigo = v.codigo; if not found then perform public.ced_aviso(404, 'Este convite já foi usado.'); end if;
  insert into public.ced_membros (usuario, casa, pessoa) values (u, v.casa, v.pessoa);
  select dados into d from public.ced_itens where casa = v.casa and tipo = 'pessoa' and id = v.pessoa;
  perform public.ced_gravar(v.casa, v.pessoa, jsonb_build_array(jsonb_build_object('op', 'put', 'tipo', 'pessoa', 'id', v.pessoa, 'dados', d)));
  return jsonb_build_object('ok', true);
end $$;
-- Senha esquecida: quem criou a casa gera um link novo para a pessoa, e ela escolhe outra senha
create or replace function public.convite_trocar_senha(codigo text, senha text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare v public.ced_convites := public.ced_convite(codigo); u uuid; begin
  if length(coalesce(senha, '')) < 8 or length(senha) > 72 then perform public.ced_aviso(422, 'A senha precisa ter pelo menos 8 caracteres.'); end if;
  select usuario into u from public.ced_membros where casa = v.casa and pessoa = v.pessoa;
  if u is null then perform public.ced_aviso(404, 'Pessoa não encontrada.'); end if;
  delete from public.ced_convites x where x.codigo = v.codigo;
  update auth.users set encrypted_password = extensions.crypt(senha, extensions.gen_salt('bf', 10)), updated_at = now() where id = u;
  delete from auth.sessions where user_id = u;
  return jsonb_build_object('ok', true);
end $$;
create or replace function public.acesso_remover(pessoa text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare m public.ced_membros := public.ced_admin(); d jsonb; begin
  if acesso_remover.pessoa = m.pessoa then perform public.ced_aviso(422, 'Você não pode remover o próprio acesso.'); end if;
  delete from public.ced_membros x where x.casa = m.casa and x.pessoa = acesso_remover.pessoa;
  delete from public.ced_convites x where x.casa = m.casa and x.pessoa = acesso_remover.pessoa;
  select dados into d from public.ced_itens i where i.casa = m.casa and i.tipo = 'pessoa' and i.id = acesso_remover.pessoa and not i.excluido;
  if d is not null then perform public.ced_gravar(m.casa, m.pessoa, jsonb_build_array(jsonb_build_object('op', 'put', 'tipo', 'pessoa', 'id', acesso_remover.pessoa, 'dados', d))); end if;
  return jsonb_build_object('ok', true);
end $$;

-- ===== Muse: entra com uma chave própria, sem senha de ninguém =====
create or replace function public.chave_criar(nome text default 'Muse') returns jsonb language plpgsql security definer set search_path = '' as $$
declare m public.ced_membros := public.ced_admin(); c text := 'ced_' || public.ced_sortear(); begin
  insert into public.ced_chaves (casa, codigo, nome, pessoa) values (m.casa, public.ced_hash(c), left(coalesce(nullif(trim(chave_criar.nome), ''), 'Muse'), 60), m.pessoa);
  return jsonb_build_object('chave', c);
end $$;
create or replace function public.chave_apagar(id bigint) returns jsonb language plpgsql security definer set search_path = '' as $$
declare m public.ced_membros := public.ced_admin(); begin delete from public.ced_chaves k where k.casa = m.casa and k.id = chave_apagar.id; return jsonb_build_object('ok', true); end $$;
create or replace function public.ced_chave(chave text) returns public.ced_chaves language plpgsql security definer set search_path = '' as $$
declare k public.ced_chaves; begin
  update public.ced_chaves x set usado = now() where x.codigo = public.ced_hash(coalesce(chave, '')) returning * into k;
  if k.id is null then perform public.ced_aviso(401, 'Chave ausente ou inválida.'); end if;
  return k;
end $$;
create or replace function public.muse_dados(chave text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare k public.ced_chaves := public.ced_chave(chave); begin
  return jsonb_build_object('pessoa', k.pessoa, 'chave', k.id, 'dados', (select coalesce(jsonb_object_agg(tipo, x), '{}') from (select tipo, jsonb_object_agg(id, dados) x from public.ced_itens where casa = k.casa and not excluido group by tipo) t));
end $$;
create or replace function public.muse_salvar(chave text, ops jsonb) returns jsonb language plpgsql security definer set search_path = '' as $$
declare k public.ced_chaves := public.ced_chave(chave); o jsonb; begin
  -- a chave só cria lançamentos, compras e dívidas, e só apaga lançamentos que ela mesma fez
  for o in select * from jsonb_array_elements(ops) loop
    if o->>'op' = 'del' then
      if o->>'tipo' <> 'lanc' or not exists (select 1 from public.ced_itens where casa = k.casa and tipo = 'lanc' and id = o->>'id' and dados->>'orig' = 'muse' and not excluido) then perform public.ced_aviso(403, 'A chave só apaga o que ela mesma lançou.'); end if;
    elsif o->>'tipo' <> all (array['lanc','compra','divida']) or exists (select 1 from public.ced_itens where casa = k.casa and tipo = o->>'tipo' and id = o->>'id' and not excluido) then perform public.ced_aviso(403, 'A chave só cria itens novos.'); end if;
  end loop;
  return jsonb_build_object('rev', public.ced_gravar(k.casa, k.pessoa, ops));
end $$;

-- ===== Avisos no celular =====
create extension if not exists pg_cron;
create extension if not exists pg_net;
create table if not exists public.ced_avisos (
  id bigint generated always as identity primary key, usuario uuid not null references public.ced_membros(usuario) on delete cascade,
  endpoint text not null unique, p256dh text not null, auth text not null, criado timestamptz not null default now());
create table if not exists public.ced_avisos_conf (
  um boolean primary key default true check (um), segredo text not null default public.ced_sortear(), publica text, privada jsonb, funcao text, site text, ultimo timestamptz);
insert into public.ced_avisos_conf default values on conflict do nothing;
do $$ declare t text; begin
  foreach t in array array['ced_avisos','ced_avisos_conf'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated, public', t);
  end loop; end $$;

create or replace function public.avisos_estado(endpoint text) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare m public.ced_membros := public.ced_membro(); begin
  return jsonb_build_object('publica', (select publica from public.ced_avisos_conf), 'ligado', exists (select 1 from public.ced_avisos a where a.usuario = m.usuario and a.endpoint = avisos_estado.endpoint));
end $$;
-- A assinatura dos avisos nasce no primeiro celular que liga e não muda mais
create or replace function public.avisos_chaves(publica text, privada jsonb) returns jsonb language plpgsql security definer set search_path = '' as $$
declare m public.ced_membros := public.ced_membro(); begin
  if coalesce(avisos_chaves.publica, '') !~ '^[A-Za-z0-9_-]{87}$' or privada->>'d' is null then perform public.ced_aviso(422, 'Não deu para ligar os avisos.'); end if;
  update public.ced_avisos_conf c set publica = avisos_chaves.publica, privada = avisos_chaves.privada where c.publica is null;
  return jsonb_build_object('publica', (select c.publica from public.ced_avisos_conf c));
end $$;
create or replace function public.avisos_ligar(endpoint text, p256dh text, auth text, funcao text, site text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare m public.ced_membros := public.ced_membro(); begin
  -- só os serviços de aviso dos navegadores: o servidor não chama nenhum outro endereço
  if length(coalesce(avisos_ligar.endpoint, '')) > 1000 or coalesce(avisos_ligar.endpoint, '') !~ '^https://(fcm\.googleapis\.com|jmt17\.google\.com|web\.push\.apple\.com|[a-z0-9.-]+\.push\.services\.mozilla\.com|[a-z0-9.-]+\.notify\.windows\.com)/'
     or coalesce(avisos_ligar.p256dh, '') !~ '^[A-Za-z0-9_-]{87}=?$' or coalesce(avisos_ligar.auth, '') !~ '^[A-Za-z0-9_-]{22}(==)?$' then perform public.ced_aviso(422, 'Este navegador não recebe avisos. Use o Chrome.'); end if;
  -- o endereço que recebe o segredo só muda pela casa que cuida do app: ele abre os avisos de todas as famílias
  if (m.admin and exists (select 1 from public.ced_casas where id = m.casa and principal)) or (select c.funcao is null from public.ced_avisos_conf c) then
    if avisos_ligar.funcao !~ '^https://[a-z0-9]+\.supabase\.co/functions/v1/muse/avisos$' or avisos_ligar.site !~ '^https://[^\s]{4,200}$' then perform public.ced_aviso(422, 'Endereço inválido.'); end if;
    update public.ced_avisos_conf set funcao = avisos_ligar.funcao, site = avisos_ligar.site where um;
  end if;
  insert into public.ced_avisos (usuario, endpoint, p256dh, auth) values (m.usuario, avisos_ligar.endpoint, avisos_ligar.p256dh, avisos_ligar.auth)
    on conflict on constraint ced_avisos_endpoint_key do update set usuario = excluded.usuario, p256dh = excluded.p256dh, auth = excluded.auth;
  delete from public.ced_avisos a where a.usuario = m.usuario and a.id not in (select x.id from public.ced_avisos x where x.usuario = m.usuario order by x.id desc limit 6);
  return jsonb_build_object('ok', true);
end $$;
create or replace function public.avisos_desligar(endpoint text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare m public.ced_membros := public.ced_membro(); begin delete from public.ced_avisos a where a.usuario = m.usuario and a.endpoint = avisos_desligar.endpoint; return jsonb_build_object('ok', true); end $$;

-- O relógio do banco chama a função do servidor, que monta e manda os avisos
create or replace function public.ced_avisos_disparar(teste bigint default null) returns void language plpgsql security definer set search_path = '' as $$
declare c public.ced_avisos_conf; begin
  select * into c from public.ced_avisos_conf;
  if c.funcao is null or c.publica is null or not exists (select 1 from public.ced_avisos) then return; end if;
  perform net.http_post(url := c.funcao, body := jsonb_build_object('segredo', c.segredo, 'teste', teste), headers := '{"Content-Type":"application/json"}'::jsonb, timeout_milliseconds := 20000);
end $$;
create or replace function public.avisos_testar(endpoint text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare m public.ced_membros := public.ced_membro(); i bigint; begin
  select a.id into i from public.ced_avisos a where a.usuario = m.usuario and a.endpoint = avisos_testar.endpoint;
  if i is null then perform public.ced_aviso(422, 'Ligue os avisos neste celular primeiro.'); end if;
  perform public.ced_avisos_disparar(i); return jsonb_build_object('ok', true);
end $$;
create or replace function public.avisos_pegar(segredo text, teste bigint default null) returns jsonb language plpgsql security definer set search_path = '' as $$
declare c public.ced_avisos_conf; begin
  select * into c from public.ced_avisos_conf x where x.segredo = avisos_pegar.segredo for update;
  if c.segredo is null then perform public.ced_aviso(401, 'Chamada não autorizada.'); end if;
  if teste is null then -- no máximo uma vez por hora, mesmo que o relógio repita
    if c.ultimo is not null and date_trunc('hour', c.ultimo) = date_trunc('hour', now()) then return jsonb_build_object('gente', '[]'::jsonb); end if;
    update public.ced_avisos_conf set ultimo = now() where um;
  end if;
  return jsonb_build_object('publica', c.publica, 'privada', c.privada, 'site', c.site,
    'gente', (select coalesce(jsonb_agg(jsonb_build_object('id', a.id, 'pessoa', m.pessoa, 'casa', m.casa, 'endpoint', a.endpoint, 'p256dh', a.p256dh, 'auth', a.auth)), '[]') from public.ced_avisos a join public.ced_membros m on m.usuario = a.usuario where teste is null or a.id = teste),
    'casas', case when teste is null then (select coalesce(jsonb_object_agg(casa, dados), '{}') from (select casa, jsonb_object_agg(tipo, x) dados from (select casa, tipo, jsonb_object_agg(id, dados) x from public.ced_itens where not excluido group by casa, tipo) t group by casa) y) else '{}'::jsonb end);
end $$;
-- Celular que desinstalou ou bloqueou: para de tentar
create or replace function public.avisos_limpar(segredo text, ids bigint[]) returns void language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.ced_avisos_conf c where c.segredo = avisos_limpar.segredo) then perform public.ced_aviso(401, 'Chamada não autorizada.'); end if;
  delete from public.ced_avisos where id = any (ids);
end $$;
select cron.schedule('finly-avisos', '1 * * * *', 'select public.ced_avisos_disparar()');

-- Quem pode chamar cada função: o resto fica fechado
do $$ declare f record; begin
  for f in select p.oid::regprocedure as nome, p.proname from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and (p.proname like 'ced\_%' or p.proname like 'avisos\_%' or p.proname in ('inicio','criar_casa','familia_convidar','familia_ver','dados','salvar','foto_salvar','foto_ler','acessos','convite_criar','convite_ver','convite_aceitar','convite_trocar_senha','acesso_remover','chave_criar','chave_apagar','muse_dados','muse_salvar')) loop
    execute format('revoke all on function %s from public, anon, authenticated', f.nome);
    if f.proname not like 'ced\_%' then execute format('grant execute on function %s to authenticated', f.nome); end if;
    if f.proname in ('inicio','familia_ver','convite_ver','convite_trocar_senha','muse_dados','muse_salvar','avisos_pegar','avisos_limpar') then execute format('grant execute on function %s to anon', f.nome); end if;
  end loop; end $$;
notify pgrst, 'reload schema';
