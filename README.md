<img src="img/logo.svg" alt="Juntin" width="260">

Finanças da casa, para um casal ou uma família. As telas ficam no GitHub Pages; os dados ficam no Supabase, atrás de login.

Este repositório é público: **não coloque aqui a base de dados da família, a senha do banco nem a chave `sb_secret_`**.

## Colocar no ar

Siga nesta ordem.

1. **Banco.** No Supabase, abra **SQL Editor**, cole tudo de `supabase/banco.sql` e clique em **Run**.
2. **Login sem e-mail de confirmação.** Em **Authentication > Sign In / Providers > Email**, desligue **Confirm email** e salve.
3. **Endereço e chave.** Confira o `config.js`: a Project URL e a chave `sb_publishable_`.
4. **Site.** No GitHub, em **Settings > Pages**, escolha **Deploy from a branch**, `main`, `/ (root)`, e salve. O endereço aparece ali em um ou dois minutos.
5. **Primeira pessoa.** Abra o endereço logo em seguida e crie a casa: quem chega primeiro é quem administra. Se já existe uma base pronta, escolha o arquivo nessa tela.
6. **As outras pessoas.** Em **Mais > Pessoas > Convidar**, mande o link. Depois que a casa existe, o banco só aceita quem tem convite.

No celular, abra o endereço e use **Adicionar à tela de início**.

## Outras famílias

Quem criou a primeira casa vê, em **Mais**, a opção **Chamar outra família**. O link vale 7 dias, funciona uma vez e cria uma casa separada. As famílias não veem os dados umas das outras, mas todas usam o mesmo banco: quem administra o Supabase tem acesso técnico a tudo.

## Avisos no celular e Muse

Os dois usam a mesma função. Em **Edge Functions**, crie uma função chamada `muse`, cole tudo de `supabase/functions/muse/index.ts`, publique e desligue **Verify JWT** nas configurações dela. A função confere a própria chave. Os avisos ficam em **Mais > Avisos**, e cada pessoa liga no próprio celular. Para o Muse, vá em **Mais > Muse** e crie a chave.

Quem já tinha o Juntin no ar roda o `supabase/banco.sql` de novo: ele só acrescenta o que falta.

## Bom saber

- No plano grátis, o Supabase pausa projetos parados por cerca de uma semana. Para voltar, clique em **Restore** no painel dele.
- O plano grátis não faz cópia automática. De vez em quando, use **Mais > Baixar** e guarde o arquivo em um lugar particular.
