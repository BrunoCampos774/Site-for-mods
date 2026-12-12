# Bruno's Mods

Site estático para publicar meus mods, separado por jogo. Cada mod tem avaliação por estrelas e formulário de reporte de bugs.

## Como adicionar mods / jogos
Edite `js/data.js`. Cada jogo tem uma lista `mods`; copie um bloco e preencha (nome, versão, descrição, imagem, link de download...).
Imagens dos jogos ficam em `assets/games/`.

## Como funciona
- **Estrelas:** a nota de cada visitante fica salva no navegador dele (localStorage).
- **Reportar bug:** o formulário abre uma *Issue* pré-preenchida no GitHub (`SITE.githubRepo` em `js/data.js`) e guarda uma cópia local. Deixe `githubRepo` vazio para não usar o GitHub.

## Publicar
Funciona direto no **GitHub Pages**: Settings → Pages → Branch `main` / pasta raiz.

Para testar localmente: `python3 -m http.server` e abra http://localhost:8000
