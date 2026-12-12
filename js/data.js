/*
 * ============================================================
 *  DADOS DO SITE — edite este arquivo para adicionar jogos e mods
 * ============================================================
 *
 *  Para adicionar um JOGO: copie um bloco dentro de GAMES e mude os campos.
 *  Para adicionar um MOD: copie um bloco dentro de "mods" do jogo e preencha.
 *
 *  Campos de um mod:
 *    id          -> identificador único, sem espaços (ex: "cozy-kitchen")
 *    name        -> nome do mod
 *    version     -> versão atual
 *    updated     -> data da última atualização (AAAA-MM-DD)
 *    summary     -> descrição curta (aparece no card)
 *    description -> descrição completa (aparece ao abrir o mod)
 *    tags        -> lista de categorias
 *    image       -> (opcional) caminho/URL de uma imagem do mod
 *    download    -> link de download do mod
 *    changelog   -> (opcional) lista de mudanças
 */

const SITE = {
  author: "Bruno Campos",
  title: "Bruno's Mods",
  // Notas e comentários vão para um Google Forms (respostas numa planilha sua).
  // Veja o README ("Notas e comentários") para pegar estes valores.
  // Enquanto "formId" estiver vazio, o botão de enviar fica desativado.
  googleForm: {
    formId: "1FAIpQLScn_MSFeTr4cuJQwBGtX8gjJcMdQwIOxCoDyNqNiye62qJruw", // o código entre /d/e/ e /viewform no link do formulário
    fields: {
      game: "entry.1162524647",    // pergunta "Jogo"
      mod: "entry.733460680",     // pergunta "Mod"
      rating: "entry.1152839112",  // pergunta "Nota"
      comment: "entry.887587736", // pergunta "Comentário"
      name: "",          // pergunta "Nome" (opcional: deixe "" para não enviar)
    },
  },
  // Link CSV da planilha de respostas publicada (Arquivo → Compartilhar → Publicar na Web → CSV).
  // Com ele o site mostra a média de estrelas e os comentários de todo mundo. Deixe "" para desligar.
  // Colunas esperadas, nesta ordem: Data/hora, Jogo, Mod, Nota, Comentário.
  ratingsCsv: "https://docs.google.com/spreadsheets/d/e/2PACX-1vQzeSZzxCdEPnYNKjuBJdZdrura1r4zStwC_vV1LwmVQHUoQnZZpbcAQTl0Ey2K2cOS95KlhFBBIC9l/pub?gid=182587525&single=true&output=csv",
};

const GAMES = [
  {
    id: "paralives",
    name: "Paralives",
    tagline: "Mods para deixar sua vida em Paralives ainda mais aconchegante.",
    cover: "assets/games/paralives.webp",
    accent: "#2bb8f0",
    mods: [
      // ⚠️ Mods de EXEMPLO — substitua pelos seus mods reais.
      {
        id: "exemplo-mod-1",
        name: "Mod de Exemplo — Cozinha Aconchegante",
        version: "1.0.0",
        updated: "2026-12-01",
        summary: "Exemplo de card de mod. Troque este texto pela descrição do seu mod.",
        description:
          "Este é um mod de exemplo para mostrar como o site funciona. " +
          "Edite o arquivo js/data.js para colocar o nome, descrição, imagem e link de download do seu mod real.",
        tags: ["Objetos", "Decoração"],
        image: "",
        download: "#",
        changelog: ["1.0.0 — Lançamento inicial"],
      },
      {
        id: "exemplo-mod-2",
        name: "Mod de Exemplo — Mais Traços",
        version: "0.3.2",
        updated: "2026-11-20",
        summary: "Outro exemplo. Cada mod tem avaliação por estrelas e botão de reportar bugs.",
        description:
          "Exemplo de mod de gameplay. Os visitantes podem avaliar com estrelas e reportar bugs diretamente na página do mod.",
        tags: ["Gameplay"],
        image: "",
        download: "#",
        changelog: ["0.3.2 — Correções", "0.3.0 — Novos traços", "0.1.0 — Primeira versão"],
      },
      {
        id: "exemplo-mod-3",
        name: "Mod de Exemplo — Interface Limpa",
        version: "2.1.0",
        updated: "2026-10-05",
        summary: "Exemplo de mod de interface. Apague ou substitua quando quiser.",
        description: "Exemplo de mod de interface (UI).",
        tags: ["Interface"],
        image: "",
        download: "#",
        changelog: ["2.1.0 — Compatível com a versão mais recente do jogo"],
      },
    ],
  },
];
