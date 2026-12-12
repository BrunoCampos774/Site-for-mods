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

  // ---------- Avaliações de todo mundo (planilha publicada como CSV) ----------
  const norm = (s) => String(s || "").trim().toLowerCase();
  let REVIEWS = null; // { "jogo|mod": { sum, count, comments: [{ date, rating, text }] } }

  function parseCSV(text) {
    const rows = []; let row = [], cell = "", q = false;
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (q) {
        if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; }
        else if (c === '"') q = false;
        else cell += c;
      } else if (c === '"') q = true;
      else if (c === ",") { row.push(cell); cell = ""; }
      else if (c === "\n" || c === "\r") {
        if (c === "\r" && text[i + 1] === "\n") i++;
        row.push(cell); rows.push(row); row = []; cell = "";
      } else cell += c;
    }
    if (cell || row.length) { row.push(cell); rows.push(row); }
    return rows;
  }

  function buildReviews(rows) {
    const out = {};
    rows.slice(1).forEach(([date, game, mod, rating, comment]) => {
      if (!game || !mod) return;
      const key = norm(game) + "|" + norm(String(mod).replace(/\s*\(v[^)]*\)\s*$/, ""));
      const r = parseInt(rating, 10);
      const text = String(comment || "").trim();
      if (text.startsWith("🐞")) return; // reports de bug não aparecem no site
      const e = (out[key] ||= { sum: 0, count: 0, comments: [] });
      if (r >= 1 && r <= 5) { e.sum += r; e.count++; }
      if (text) e.comments.push({ date: date || "", rating: r >= 1 && r <= 5 ? r : 0, text });
    });
    return out;
  }

  const statsFor = (game, mod) => {
    const s = REVIEWS && REVIEWS[norm(game.name) + "|" + norm(mod.name)];
    return s && s.count ? { avg: s.sum / s.count, count: s.count, comments: s.comments } : s ? { avg: 0, count: 0, comments: s.comments } : null;
  };
  // Nota mostrada nos cards e usada para ordenar: média de todos, ou a sua se a planilha não estiver ligada.
  const displayRating = (game, mod) => {
    if (REVIEWS) { const s = statsFor(game, mod); return s ? s.avg : 0; }
    return getRating(game.id, mod.id);
  };

  let onReviewsLoaded = () => {};
  function loadReviews() {
    if (!SITE.ratingsCsv) return;
    fetch(SITE.ratingsCsv, { cache: "no-store" })
      .then((r) => { if (!r.ok) throw new Error(r.status); return r.text(); })
      .then((t) => { REVIEWS = buildReviews(parseCSV(t)); onReviewsLoaded(); })
      .catch(() => { /* sem internet ou link errado: o site continua com a nota local */ });
  }
  const fmtAvg = (v) => v.toFixed(1).replace(".", ",");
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
    if (parts[0] === "novidades") return renderNews();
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
        if (state.sort === "rating") return displayRating(game, b) - displayRating(game, a);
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
    const r = displayRating(game, m);
    const s = REVIEWS ? statsFor(game, m) : null;
    const label = REVIEWS
      ? (s && s.count ? `${fmtAvg(s.avg)} (${s.count})` : "Sem avaliações")
      : (r ? r + "/5" : "Sem nota");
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
            <span class="rating-mini">${starsHTML(r)} ${label}</span>
            <span class="btn btn-primary btn-small">Abrir</span>
          </div>
        </div>
      </article>`;
  }

  // ---------- Novidades ----------
  const NEW_DAYS = 30; // mods atualizados há menos de 30 dias ganham o selo "Novo"

  function renderNews() {
    document.title = `Novidades · ${SITE.title}`;
    const today = new Date();
    const items = GAMES.flatMap((g) => g.mods.map((m) => ({ g, m })))
      .filter(({ m }) => m.updated)
      .sort((a, b) => b.m.updated.localeCompare(a.m.updated));

    const itemHTML = ({ g, m }, i) => {
      const days = (today - new Date(m.updated + "T00:00:00")) / 86400000;
      const log = m.changelog || [];
      return `
        <article class="news-item" tabindex="0" role="link" data-href="#/game/${esc(g.id)}/${esc(m.id)}" style="--i:${i}">
          <div class="news-thumb">${modThumbHTML(m)}</div>
          <div class="news-body">
            <div class="news-meta">
              <span class="news-date">📅 ${formatDate(m.updated)}</span>
              ${days >= 0 && days <= NEW_DAYS ? '<span class="news-new">Novo</span>' : ""}
              <span>🎮 ${esc(g.name)}</span>
            </div>
            <h3>${esc(m.name)} <span class="news-version">v${esc(m.version)}</span></h3>
            ${log.length ? `<p class="news-latest">${esc(log[0])}</p>` : `<p class="news-latest">${esc(m.summary || "")}</p>`}
            ${log.length > 1 ? `<details class="news-more">
              <summary>Mudanças anteriores (${log.length - 1})</summary>
              <ul class="changelog">${log.slice(1).map((c) => `<li>${esc(c)}</li>`).join("")}</ul>
            </details>` : ""}
          </div>
          <span class="open-pill news-open">Abrir →</span>
        </article>`;
    };

    app.innerHTML = `
      <section class="view">
        <div class="hero">
          <h1>Novidades <span class="wave">📰</span></h1>
          <p>Os mods atualizados mais recentemente, com o que mudou em cada versão.</p>
        </div>
        <div class="news-list">
          ${items.length ? items.map(itemHTML).join("") : '<p class="empty">Nenhuma novidade ainda.</p>'}
        </div>
      </section>`;
    const list = app.querySelector(".news-list");
    const go = (e) => {
      const item = e.target.closest(".news-item");
      if (item && !e.target.closest("details")) location.hash = item.dataset.href;
    };
    list.addEventListener("click", go);
    list.addEventListener("keydown", (e) => { if (e.key === "Enter" && e.target.classList.contains("news-item")) go(e); });
    window.scrollTo({ top: 0 });
  }

  // ---------- Proteção contra spam ----------
  // Tudo roda no navegador: não para um ataque determinado, mas barra robôs simples e envios repetidos.
  const SPAM = {
    minSeconds: 3,        // tempo mínimo entre abrir o mod e enviar (robôs enviam na hora)
    cooldownSeconds: 30,  // espera entre dois envios
    maxPerHour: 8,        // envios por hora (somando todos os mods)
    maxPerModDay: { review: 3, bug: 5 }, // por mod, a cada 24h
    maxLinks: 2,          // links permitidos num texto
  };
  const honeypotHTML = `<label class="hp" aria-hidden="true">Não preencha<input name="website" tabindex="-1" autocomplete="off" /></label>`;
  let modalOpenedAt = 0;

  // Retorna { bot: true } (fingir sucesso), { msg: "..." } (avisar o visitante) ou {} (pode enviar).
  function spamCheck(form, kind, modKey, text) {
    if ((form.elements.website && form.elements.website.value) || Date.now() - modalOpenedAt < SPAM.minSeconds * 1000) return { bot: true };

    const links = (text.match(/https?:\/\/|www\./gi) || []).length;
    if (links > SPAM.maxLinks) return { msg: "Muitos links no texto. Tire alguns e tente de novo 🔗" };

    const now = Date.now();
    const log = store.get("sendLog", []).filter((e) => now - e.t < 86400000);
    const last = log[log.length - 1];
    if (last && now - last.t < SPAM.cooldownSeconds * 1000) {
      const wait = Math.ceil((SPAM.cooldownSeconds * 1000 - (now - last.t)) / 1000);
      return { msg: `Calma! Espere ${wait}s para enviar de novo ⏳` };
    }
    if (log.filter((e) => now - e.t < 3600000).length >= SPAM.maxPerHour) return { msg: "Você enviou muita coisa na última hora. Tente mais tarde ⏳" };
    if (log.filter((e) => e.kind === kind && e.mod === modKey).length >= SPAM.maxPerModDay[kind])
      return { msg: kind === "bug" ? "Você já enviou vários reports deste mod hoje. Obrigado! 🐞" : "Você já avaliou este mod várias vezes hoje 💙" };
    const sig = kind + ":" + modKey + ":" + text.trim().toLowerCase();
    if (log.some((e) => e.sig === sig)) return { msg: "Você já enviou exatamente isso 🙂" };
    return { log, sig };
  }

  function spamRecord(check, kind, modKey) {
    const log = check.log || [];
    log.push({ t: Date.now(), kind, mod: modKey, sig: check.sig });
    store.set("sendLog", log.slice(-50));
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
            ${honeypotHTML}
            <button class="btn btn-primary" type="submit">Enviar avaliação</button>
          </form>
          <p class="rate-hint" id="feedbackHint"></p>
        </div>

        ${SITE.ratingsCsv ? `<div class="panel" id="community">${communityHTML(game, mod)}</div>` : ""}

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
            ${honeypotHTML}
            <button class="btn btn-primary" type="submit">Enviar report</button>
          </form>
          <ul class="bug-list" id="bugList"></ul>
        </div>
      </div>`;

    modal.hidden = false;
    modalOpenedAt = Date.now();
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
      delete data.website;
      const modKey = `${game.id}:${mod.id}`;
      const check = spamCheck(e.target, "bug", modKey, `${data.title}\n${data.details}`);
      if (check.bot) { e.target.reset(); return toast("Bug reportado! Obrigado 🐞"); }
      if (check.msg) return toast(check.msg);
      spamRecord(check, "bug", modKey);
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
      } else {
        toast("Bug salvo só neste navegador (formulário não configurado) 🐞");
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

      const modKey = `${game.id}:${mod.id}`;
      const check = spamCheck(form, "review", modKey, `${rating}|${comment}`);
      if (check.bot) { form.reset(); return toast("Avaliação enviada! Obrigado 💙"); }
      if (check.msg) return toast(check.msg);
      spamRecord(check, "review", modKey);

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

  function communityHTML(game, mod) {
    if (!REVIEWS) return `<h4>💬 Avaliações da galera</h4><p class="rate-hint">Carregando avaliações…</p>`;
    const s = statsFor(game, mod);
    if (!s || (!s.count && !s.comments.length))
      return `<h4>💬 Avaliações da galera</h4><p class="rate-hint">Ninguém avaliou ainda. Seja o primeiro! ⭐</p>`;
    const comments = s.comments.slice(-5).reverse();
    return `
      <h4>💬 Avaliações da galera</h4>
      ${s.count ? `<div class="rate-summary"><strong>${fmtAvg(s.avg)}</strong>${starsHTML(s.avg)}<span>${s.count} ${s.count === 1 ? "avaliação" : "avaliações"}</span></div>` : ""}
      ${comments.length ? `<ul class="reviews">${comments.map((c) => `
        <li>${c.rating ? starsHTML(c.rating) : ""}<p>${esc(c.text)}</p>${c.date ? `<small>${esc(String(c.date).split(" ")[0])}</small>` : ""}</li>`).join("")}</ul>` : ""}
      <p class="rate-hint">Avaliações novas aparecem aqui em alguns minutos.</p>`;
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
  onReviewsLoaded = () => {
    const parts = location.hash.replace(/^#\/?/, "").split("/").filter(Boolean);
    const game = parts[0] === "game" && GAMES.find((g) => g.id === parts[1]);
    if (!game) return;
    game._redraw && game._redraw();
    const mod = parts[2] && game.mods.find((m) => m.id === parts[2]);
    const box = document.getElementById("community");
    if (mod && box && !modal.hidden) box.innerHTML = communityHTML(game, mod);
  };
  route();
  loadReviews();
})();
