(() => {
  "use strict";

  const app = document.getElementById("app");
  const modal = document.getElementById("modal");
  const modalBody = document.getElementById("modalBody");
  const toastEl = document.getElementById("toast");

  document.getElementById("brandName").textContent = SITE.title;
  document.getElementById("year").textContent = new Date().getFullYear();

  // ---------- Utilidades ----------
  const esc = (s) =>
    String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  const store = {
    get(key, fallback) {
      try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; }
    },
    set(key, value) {
      try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* sem espaço / modo privado */ }
    },
  };

  const ratingKey = (gameId, modId) => `rating:${gameId}:${modId}`;
  const bugsKey = (gameId, modId) => `bugs:${gameId}:${modId}`;

  const getRating = (g, m) => store.get(ratingKey(g, m), 0);
  const formatDate = (iso) => {
    if (!iso) return "";
    const d = new Date(iso + "T00:00:00");
    return isNaN(d) ? iso : d.toLocaleDateString("pt-BR");
  };

  function starsHTML(value) {
    let out = '<span class="stars" aria-label="' + value.toFixed(1) + ' de 5 estrelas">';
    for (let i = 1; i <= 5; i++) {
      const cls = value >= i ? "on" : value >= i - 0.5 ? "half" : "";
      out += `<span class="s ${cls}">★</span>`;
    }
    return out + "</span>";
  }

  let toastTimer;
  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove("show"), 2600);
  }

  // ---------- Rotas ----------
  function route() {
    closeModal(true);
    const parts = location.hash.replace(/^#\/?/, "").split("/").filter(Boolean);
    if (parts[0] === "game" && parts[1]) {
      const game = GAMES.find((g) => g.id === parts[1]);
      if (game) {
        renderGame(game);
        if (parts[2]) {
          const mod = game.mods.find((m) => m.id === parts[2]);
          if (mod) openMod(game, mod, false);
        }
        return;
      }
    }
    renderHome();
  }

  // ---------- Home ----------
  function renderHome() {
    document.title = SITE.title;
    const cards = GAMES.map(
      (g, i) => `
      <a class="game-card" href="#/game/${esc(g.id)}" style="--i:${i}" aria-label="Abrir mods de ${esc(g.name)}">
        <img src="${esc(g.cover)}" alt="${esc(g.name)}" loading="lazy" />
        <div class="game-overlay">
          <div>
            <h3>${esc(g.name)}</h3>
            <small>${g.mods.length} ${g.mods.length === 1 ? "mod" : "mods"}</small>
          </div>
          <span class="open-pill">Ver mods →</span>
        </div>
      </a>`
    ).join("");

    app.innerHTML = `
      <section class="view">
        <div class="hero">
          <h1>Meus Mods <span class="wave">✨</span></h1>
          <p>Escolha um jogo para ver todos os mods, avaliar com estrelas e reportar bugs.</p>
        </div>
        <h2 class="section-title">Jogos</h2>
        <div class="games-grid">
          ${cards}
          <div class="coming-soon" style="--i:${GAMES.length}"><div><span>🎮</span>Mais jogos em breve</div></div>
        </div>
      </section>`;
    window.scrollTo({ top: 0, behavior: "instant" in window ? "instant" : "auto" });
  }

  // ---------- Página do jogo ----------
  function renderGame(game) {
    document.title = `${game.name} · ${SITE.title}`;
    const allTags = [...new Set(game.mods.flatMap((m) => m.tags || []))].sort();

    app.innerHTML = `
      <section class="view">
        <div class="game-banner">
          <img src="${esc(game.cover)}" alt="" />
          <a href="#/" class="back-link">← Jogos</a>
          <div class="banner-info">
            <h1>${esc(game.name)}</h1>
            <p>${esc(game.tagline || "")}</p>
          </div>
        </div>

        <div class="toolbar">
          <label class="search">🔎<input type="search" id="q" placeholder="Buscar mod..." aria-label="Buscar mod" /></label>
          <button class="chip active" data-tag="">Todos</button>
          ${allTags.map((t) => `<button class="chip" data-tag="${esc(t)}">${esc(t)}</button>`).join("")}
          <select class="chip" id="sort" aria-label="Ordenar">
            <option value="recent">Mais recentes</option>
            <option value="rating">Melhor avaliados</option>
            <option value="name">Nome (A-Z)</option>
          </select>
        </div>

        <div class="mods-grid" id="modsGrid"></div>
      </section>`;

    const state = { q: "", tag: "", sort: "recent" };
    const grid = document.getElementById("modsGrid");

    function draw() {
      let list = game.mods.filter((m) => {
        const text = `${m.name} ${m.summary} ${(m.tags || []).join(" ")}`.toLowerCase();
        return (!state.q || text.includes(state.q)) && (!state.tag || (m.tags || []).includes(state.tag));
      });
      list.sort((a, b) => {
        if (state.sort === "name") return a.name.localeCompare(b.name);
        if (state.sort === "rating") return getRating(game.id, b.id) - getRating(game.id, a.id);
        return (b.updated || "").localeCompare(a.updated || "");
      });

      grid.innerHTML = list.length
        ? list.map((m, i) => modCardHTML(game, m, i)).join("")
        : `<p class="empty">Nenhum mod encontrado 😢</p>`;
    }

    grid.addEventListener("click", (e) => {
      const card = e.target.closest(".mod-card");
      if (card) location.hash = `#/game/${game.id}/${card.dataset.id}`;
    });
    grid.addEventListener("keydown", (e) => {
      const card = e.target.closest(".mod-card");
      if (card && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); card.click(); }
    });
    document.getElementById("q").addEventListener("input", (e) => { state.q = e.target.value.trim().toLowerCase(); draw(); });
    document.getElementById("sort").addEventListener("change", (e) => { state.sort = e.target.value; draw(); });
    app.querySelectorAll(".chip[data-tag]").forEach((chip) =>
      chip.addEventListener("click", () => {
        app.querySelectorAll(".chip[data-tag]").forEach((c) => c.classList.remove("active"));
        chip.classList.add("active");
        state.tag = chip.dataset.tag;
        draw();
      })
    );

    game._redraw = draw;
    draw();
    window.scrollTo({ top: 0 });
  }

  function modThumbHTML(m) {
    return m.image
      ? `<img src="${esc(m.image)}" alt="" loading="lazy" />`
      : `<span class="initial">${esc((m.name || "?").replace(/^Mod de Exemplo — /, "").charAt(0))}</span>`;
  }

  function modCardHTML(game, m, i) {
    const r = getRating(game.id, m.id);
    return `
      <article class="mod-card" tabindex="0" data-id="${esc(m.id)}" style="--i:${i}">
        <div class="mod-thumb">
          ${modThumbHTML(m)}
          <span class="version-badge">v${esc(m.version)}</span>
        </div>
        <div class="mod-body">
          <h3>${esc(m.name)}</h3>
          <div class="tags">${(m.tags || []).map((t) => `<span class="tag">${esc(t)}</span>`).join("")}</div>
          <p>${esc(m.summary)}</p>
          <div class="mod-footer">
            <span class="rating-mini">${starsHTML(r)} ${r ? r + "/5" : "Sem nota"}</span>
            <span class="btn btn-primary btn-small">Abrir</span>
          </div>
        </div>
      </article>`;
  }

  // ---------- Modal do mod ----------
  function openMod(game, mod, push = true) {
    if (push) location.hash = `#/game/${game.id}/${mod.id}`;
    const r = getRating(game.id, mod.id);

    modalBody.innerHTML = `
      <div class="modal-hero">${modThumbHTML(mod)}</div>
      <div class="modal-content">
        <h2 id="modalTitle">${esc(mod.name)}</h2>
        <div class="meta">
          <span>🎮 ${esc(game.name)}</span>
          <span>🏷️ v${esc(mod.version)}</span>
          ${mod.updated ? `<span>📅 ${formatDate(mod.updated)}</span>` : ""}
        </div>
        <div class="tags">${(mod.tags || []).map((t) => `<span class="tag">${esc(t)}</span>`).join("")}</div>
        <p>${esc(mod.description || mod.summary)}</p>

        <div class="modal-actions">
          <a class="btn btn-primary" href="${esc(mod.download || "#")}" target="_blank" rel="noopener">⬇️ Baixar mod</a>
          <button class="btn btn-ghost" id="toBug">🐞 Reportar bug</button>
        </div>

        <div class="panel">
          <h4>⭐ Avalie este mod</h4>
          <div class="rate-row">
            <div class="star-input" id="starInput" role="radiogroup" aria-label="Sua avaliação">
              ${[5, 4, 3, 2, 1].map((n) => `<button type="button" data-v="${n}" class="${n <= r ? "on" : ""}" aria-label="${n} estrela${n > 1 ? "s" : ""}" role="radio" aria-checked="${n === r}">★</button>`).join("")}
            </div>
            <div class="rate-summary" id="rateSummary">${rateSummaryHTML(r)}</div>
          </div>
          <form class="bug-form feedback-form" id="feedbackForm">
            <label>Comentário (opcional)
              <textarea name="comment" maxlength="2000" placeholder="O que achou do mod?"></textarea>
            </label>
            <label>Seu nome (opcional)
              <input name="name" maxlength="60" placeholder="Como quer aparecer" />
            </label>
            <button class="btn btn-primary" type="submit">Enviar avaliação</button>
          </form>
          <p class="rate-hint" id="feedbackHint"></p>
        </div>

        ${mod.changelog && mod.changelog.length ? `
        <div class="panel">
          <h4>📝 Changelog</h4>
          <ul class="changelog">${mod.changelog.map((c) => `<li>${esc(c)}</li>`).join("")}</ul>
        </div>` : ""}

        <div class="panel" id="bugPanel">
          <h4>🐞 Reportar bug</h4>
          <form class="bug-form" id="bugForm">
            <label>Título do problema
              <input name="title" required maxlength="120" placeholder="Ex: O jogo trava ao abrir o menu" />
            </label>
            <div class="form-row">
              <label>Gravidade
                <select name="severity">
                  <option>Baixa</option>
                  <option selected>Média</option>
                  <option>Alta</option>
                  <option>Crítica (jogo trava)</option>
                </select>
              </label>
              <label>Versão do jogo
                <input name="gameVersion" maxlength="40" placeholder="Ex: 1.0.2" />
              </label>
            </div>
            <label>O que aconteceu? Como reproduzir?
              <textarea name="details" required maxlength="3000" placeholder="1. Fui em...&#10;2. Cliquei em...&#10;3. Aconteceu..."></textarea>
            </label>
            <label>Seu nome / contato (opcional)
              <input name="contact" maxlength="80" placeholder="Discord, e-mail..." />
            </label>
            <button class="btn btn-primary" type="submit">Enviar report</button>
          </form>
          <ul class="bug-list" id="bugList"></ul>
        </div>
      </div>`;

    modal.hidden = false;
    modal.classList.remove("closing");
    document.body.style.overflow = "hidden";
    modal.querySelector(".modal").scrollTop = 0;

    // Estrelas
    const starInput = document.getElementById("starInput");
    starInput.addEventListener("click", (e) => {
      const btn = e.target.closest("button[data-v]");
      if (!btn) return;
      const v = Number(btn.dataset.v);
      store.set(ratingKey(game.id, mod.id), v);
      starInput.querySelectorAll("button").forEach((b) => {
        const n = Number(b.dataset.v);
        b.classList.toggle("on", n <= v);
        b.setAttribute("aria-checked", String(n === v));
        b.classList.remove("pop");
        if (n <= v) { void b.offsetWidth; b.classList.add("pop"); }
      });
      document.getElementById("rateSummary").innerHTML = rateSummaryHTML(v);
      toast(`Você deu ${v} estrela${v > 1 ? "s" : ""} ⭐ Clique em enviar para mandar sua avaliação.`);
      game._redraw && game._redraw();
    });

    setupFeedback(game, mod);

    // Bugs
    document.getElementById("toBug").addEventListener("click", () =>
      document.getElementById("bugPanel").scrollIntoView({ behavior: "smooth", block: "start" })
    );
    drawBugs(game, mod);
    document.getElementById("bugForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const data = Object.fromEntries(new FormData(e.target).entries());
      const report = { ...data, mod: mod.name, modVersion: mod.version, date: new Date().toISOString() };
      const list = store.get(bugsKey(game.id, mod.id), []);
      list.unshift(report);
      store.set(bugsKey(game.id, mod.id), list.slice(0, 20));
      drawBugs(game, mod);
      e.target.reset();

      if (formReady()) {
        const text =
          `🐞 BUG [${data.severity}] ${data.title}\n` +
          (data.gameVersion ? `Versão do jogo: ${data.gameVersion}\n` : "") +
          (data.contact ? `Contato: ${data.contact}\n` : "") +
          `\n${data.details}`;
        sendToForm(game, mod, "", text, "")
          .then(() => toast("Bug reportado! Obrigado 🐞"))
          .catch(() => toast("Não deu para enviar agora. Tente de novo 😢"));
      } else if (SITE.githubRepo) {
        const body =
          `**Mod:** ${mod.name} (v${mod.version})\n` +
          `**Jogo:** ${game.name}${data.gameVersion ? " " + data.gameVersion : ""}\n` +
          `**Gravidade:** ${data.severity}\n` +
          (data.contact ? `**Contato:** ${data.contact}\n` : "") +
          `\n### Descrição\n${data.details}\n`;
        const url =
          `https://github.com/${SITE.githubRepo}/issues/new?` +
          new URLSearchParams({ title: `[${game.name}] [${mod.name}] ${data.title}`, body, labels: "bug" });
        window.open(url, "_blank", "noopener");
        toast("Report pronto! Confirme o envio na aba do GitHub 🐞");
      } else {
        toast("Bug reportado! Obrigado 🐞");
      }
    });
  }

  // ---------- Notas e comentários (Google Forms) ----------
  const formReady = () => {
    const f = SITE.googleForm || {};
    const ok = (id) => /^entry\.\d+$/.test(id || "");
    return !!f.formId && ["game", "mod", "rating", "comment"].every((k) => ok((f.fields || {})[k]));
  };

  // Envia uma resposta para o Google Forms (o Google não deixa ler a resposta: modo no-cors).
  function sendToForm(game, mod, rating, comment, name) {
    const { formId, fields } = SITE.googleForm;
    const body = new URLSearchParams({
      [fields.game]: game.name,
      [fields.mod]: `${mod.name} (v${mod.version})`,
      [fields.rating]: rating ? String(rating) : "",
      [fields.comment]: comment,
    });
    if (/^entry\.\d+$/.test(fields.name || "")) body.set(fields.name, name || "");
    return fetch(`https://docs.google.com/forms/d/e/${formId}/formResponse`, { method: "POST", mode: "no-cors", body });
  }

  function setupFeedback(game, mod) {
    const form = document.getElementById("feedbackForm");
    const hint = document.getElementById("feedbackHint");
    const btn = form.querySelector("button");
    const sentKey = `sent:${game.id}:${mod.id}`;

    if (!formReady()) {
      btn.disabled = true;
      hint.textContent = "O envio de avaliações ainda não foi configurado. Sua nota fica salva só neste navegador.";
      return;
    }
    if (!/^entry\.\d+$/.test(SITE.googleForm.fields.name || "")) form.querySelector('input[name="name"]').closest("label").remove();
    hint.textContent = store.get(sentKey, false)
      ? "Você já enviou uma avaliação deste mod. Pode enviar outra se quiser."
      : "Escolha as estrelas e clique em enviar.";

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const rating = getRating(game.id, mod.id);
      const data = new FormData(form);
      const comment = String(data.get("comment") || "").trim();
      if (!rating && !comment) return toast("Dê uma nota ou escreva um comentário 🙂");

      btn.disabled = true;
      try {
        await sendToForm(game, mod, rating, comment, String(data.get("name") || "").trim());
        store.set(sentKey, true);
        form.reset();
        hint.textContent = "Avaliação enviada. Obrigado! 💙";
        toast("Avaliação enviada! Obrigado 💙");
      } catch {
        toast("Não deu para enviar agora. Tente de novo 😢");
      } finally {
        btn.disabled = false;
      }
    });
  }

  function rateSummaryHTML(r) {
    return r
      ? `<strong>${r}.0</strong>${starsHTML(r)}<span>sua nota</span>`
      : `<span style="color:var(--muted)">Clique nas estrelas para avaliar</span>`;
  }

  function drawBugs(game, mod) {
    const list = store.get(bugsKey(game.id, mod.id), []);
    document.getElementById("bugList").innerHTML = list.length
      ? `<li style="border:0;background:none;padding:0"><small>Seus reports enviados:</small></li>` +
        list.map((b) => `<li><strong>${esc(b.title)}</strong><span class="sev">${esc(b.severity)}</span><br><small>${new Date(b.date).toLocaleString("pt-BR")}</small></li>`).join("")
      : "";
  }

  function closeModal(silent = false) {
    if (modal.hidden) return;
    const finish = () => { modal.hidden = true; modal.classList.remove("closing"); document.body.style.overflow = ""; };
    if (silent) return finish();
    modal.classList.add("closing");
    setTimeout(() => {
      finish();
      const parts = location.hash.split("/");
      if (parts.length > 3) history.replaceState(null, "", parts.slice(0, 3).join("/"));
    }, 240);
  }

  document.getElementById("modalClose").addEventListener("click", () => closeModal());
  modal.addEventListener("click", (e) => { if (e.target === modal) closeModal(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeModal(); });

  // Abrir um mod sem re-renderizar a lista inteira
  let lastGameId = null;
  window.addEventListener("hashchange", () => {
    const parts = location.hash.replace(/^#\/?/, "").split("/").filter(Boolean);
    if (parts[0] === "game" && parts[1] === lastGameId && parts[2]) {
      const game = GAMES.find((g) => g.id === parts[1]);
      const mod = game && game.mods.find((m) => m.id === parts[2]);
      if (mod) return openMod(game, mod, false);
    }
    if (parts[0] === "game" && parts[1] === lastGameId && !parts[2]) return closeModal();
    lastGameId = parts[0] === "game" ? parts[1] : null;
    route();
  });

  lastGameId = (location.hash.match(/^#\/game\/([^/]+)/) || [])[1] || null;
  route();
})();
