# Bruno's Mods

Site estático para publicar meus mods, separado por jogo. Cada mod tem avaliação por estrelas e formulário de reporte de bugs.

## Como adicionar mods / jogos
Edite `js/data.js`. Cada jogo tem uma lista `mods`; copie um bloco e preencha (nome, versão, descrição, imagem, link de download...).
Imagens dos jogos ficam em `assets/games/`.

## Como funciona
- **Estrelas e comentários:** o visitante escolhe as estrelas, escreve um comentário (opcional) e clica em *Enviar avaliação*. Tudo vai para um Google Forms seu, e as respostas aparecem na planilha do formulário. A nota também fica salva no navegador dele.
- **Reportar bug:** o report também vai para o Google Forms, na mesma planilha. A linha fica com a Nota vazia e o Comentário começando com "🐞 BUG".

## Notas e comentários (Google Forms)
1. Entre no Google Forms com a conta que vai receber as respostas e crie um formulário com **5 perguntas de "Resposta curta"**, nesta ordem: **Jogo**, **Mod**, **Nota**, **Comentário**, **Nome**. Não marque nenhuma como obrigatória e não peça e-mail nem login.
2. Em **Respostas → Vincular ao Planilhas**, crie a planilha onde as respostas vão cair.
3. Pegue os IDs: menu **⋮ → Gerar link preenchido automaticamente**, escreva qualquer coisa em cada pergunta e clique em **Gerar link → Copiar link**. O link tem a forma
   `https://docs.google.com/forms/d/e/CODIGO/viewform?usp=pp_url&entry.111=...&entry.222=...`
4. Em `js/data.js`, no bloco `SITE.googleForm`, cole o `CODIGO` em `formId` e cada `entry.NÚMERO` na pergunta certa.

Enquanto isso não estiver preenchido, o botão de enviar fica desativado.

### Mostrar a média e os comentários no site
1. Suba o arquivo `Planilha Bruno's Mods.xlsx` no Google Drive e abra como Planilha Google (**Arquivo → Salvar como Planilhas Google**).
2. No Forms, em **Respostas → ⋮ → Selecionar o destino das respostas**, escolha essa planilha. O Forms cria uma aba com as respostas.
3. Na aba **Config**, confira se a célula amarela tem o nome exato dessa aba.
4. **Arquivo → Compartilhar → Publicar na Web**: escolha só a aba **Publico** (ela não tem os reports de bug), formato **CSV**, e clique em **Publicar**.
5. Cole o link gerado em `ratingsCsv`, no `js/data.js`.

O Google atualiza o CSV publicado a cada poucos minutos, então uma avaliação nova demora um pouco para aparecer.

## Publicar
Funciona direto no **GitHub Pages**: Settings → Pages → Branch `main` / pasta raiz.

Para testar localmente: `python3 -m http.server` e abra http://localhost:8000
