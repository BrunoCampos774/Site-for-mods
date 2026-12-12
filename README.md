# Bruno's Mods

Site estático para publicar meus mods, separado por jogo. Cada mod tem avaliação por estrelas e formulário de reporte de bugs.

## Como adicionar mods / jogos
Edite `js/data.js`. Cada jogo tem uma lista `mods`; copie um bloco e preencha (nome, versão, descrição, imagem, link de download...).
Imagens dos jogos ficam em `assets/games/`.

## Como funciona
- **Estrelas:** a nota de cada visitante fica salva no navegador dele (localStorage).
- **Reportar bug:** o formulário abre uma *Issue* pré-preenchida no GitHub (`SITE.githubRepo` em `js/data.js`) e guarda uma cópia local. Deixe `githubRepo` vazio para não usar o GitHub.

## Comentários (Giscus)
Os comentários de cada mod ficam salvos nas **Discussions** deste repositório (cada mod tem a sua conversa, com o título `jogo/id-do-mod`). Para comentar, o visitante entra com a conta do GitHub. Você modera tudo pela aba Discussions.

Para ativar:
1. Em **Settings → General → Features**, marque **Discussions**.
2. Na aba **Discussions**, crie a categoria **Comentários dos mods** com o formato **Announcement** (assim só o Giscus cria as conversas).
3. Instale o app do Giscus no repositório: https://github.com/apps/giscus
4. Abra https://giscus.app, informe `brunocampos774/site-for-mods` e escolha a categoria. Copie o valor de `data-category-id` e cole em `SITE.giscus.categoryId` no arquivo `js/data.js`.

> Não mude o `id` de um mod depois de publicado: é ele que liga o mod aos seus comentários.

## Publicar
Funciona direto no **GitHub Pages**: Settings → Pages → Branch `main` / pasta raiz.

Para testar localmente: `python3 -m http.server` e abra http://localhost:8000
