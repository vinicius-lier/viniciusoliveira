(() => {
  const S = window.SITE || {};
  const raiz = document.documentElement;
  const reduzir = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const celular = matchMedia("(max-width: 760px)").matches;

  /* ── Rolagem que toca o filme de cada mundo ─────────────────────────────── */
  const filmes = {};

  function criarFilme(cine) {
    const cfg = (S.mundos || {})[cine.dataset.cine] || (S.filmes || {})[cine.dataset.cine];
    const canvas = cine.querySelector(".cine-canvas");
    if (!cfg || !canvas) return null;
    const ctx = canvas.getContext("2d");
    const total = cfg.frames.total;
    const padrao = celular ? cfg.frames.mobile : cfg.frames.desktop;
    const src = (i) => padrao.replace("{n}", String(i + 1).padStart(4, "0"));
    const quadros = new Array(total);
    const momentos = [...cine.querySelectorAll(".momento")];
    let atual = 0, desenhado = -1, ligado = false, fila = null;

    const carregar = (i) => {
      if (quadros[i]) return quadros[i];
      const img = new Image();
      img.decoding = "async";
      img.src = src(i);
      img.onload = () => { if (Math.round(atual) === i || desenhado === -1) desenhar(i, true); };
      return (quadros[i] = img);
    };

    // Carrega em passadas (1 a cada 8, depois 1 a cada 4…) para cobrir o filme inteiro cedo
    const carregarTudo = () => {
      if (fila) return;
      fila = [];
      for (const passo of [8, 4, 2, 1]) for (let i = 0; i < total; i += passo) if (!fila.includes(i)) fila.push(i);
      let k = 0;
      const lote = () => { for (let n = 0; n < 6 && k < fila.length; n++) carregar(fila[k++]); if (k < fila.length) setTimeout(lote, 40); };
      lote();
    };

    const pronto = (i) => quadros[i] && quadros[i].complete && quadros[i].naturalWidth;
    const maisProximo = (i) => {
      for (let d = 0; d < total; d++) {
        if (pronto(i - d)) return i - d;
        if (pronto(i + d)) return i + d;
      }
      return -1;
    };

    function desenhar(i, forcar) {
      const j = maisProximo(i);
      if (j < 0 || (j === desenhado && !forcar)) return;
      const img = quadros[j];
      const cw = canvas.width, ch = canvas.height;
      if (!cw || !ch) return;
      const escala = Math.max(cw / img.naturalWidth, ch / img.naturalHeight); // "cover"
      const w = img.naturalWidth * escala, h = img.naturalHeight * escala;
      // No celular o recorte acompanha o assunto: começa no centro do corredor e termina na pessoa.
      const p = j / (total - 1);
      const f0 = cfg.focoInicio ?? 0.5;
      const foco = f0 + ((cfg.foco ?? 0.5) - f0) * Math.min(1, Math.max(0, (p - 0.45) / 0.45));
      const x = Math.min(0, Math.max(cw - w, cw / 2 - w * foco));
      // focoY: 0 = topo do quadro, 0.5 = centro. Em telas largas evita cortar o rosto.
      ctx.drawImage(img, x, (ch - h) * (cfg.focoY ?? 0.5), w, h);
      desenhado = j;
    }

    const ajustar = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(canvas.clientWidth * dpr);
      canvas.height = Math.round(canvas.clientHeight * dpr);
      desenhado = -1;
      desenhar(Math.round(atual), true);
    };

    const progresso = () => {
      const r = cine.getBoundingClientRect();
      const curso = cine.offsetHeight - innerHeight;
      return Math.min(1, Math.max(0, -r.top / (curso || 1)));
    };

    const atualizarMomentos = (p) => {
      for (const m of momentos) {
        const de = parseFloat(m.dataset.de || 0), ate = parseFloat(m.dataset.ate || 1);
        m.classList.toggle("ativo", p >= de && (p < ate || (ate >= 1 && p >= 1)));
      }
      cine.classList.toggle("andou", p > 0.02);
    };

    const quadro = () => {
      if (!ligado) return;
      const alvo = progresso() * (total - 1);
      atual += (alvo - atual) * 0.18; // suaviza: sensação de filme, não de slide
      if (Math.abs(alvo - atual) < 0.05) atual = alvo;
      desenhar(Math.round(atual));
      atualizarMomentos(atual / (total - 1));
      requestAnimationFrame(quadro);
    };

    return {
      ligar() {
        if (ligado) return;
        ligado = true;
        carregar(0);
        if (reduzir) {
          carregar(total - 1);
          atual = 0;
          ajustar();
          atualizarMomentos(0);
          return;
        }
        carregarTudo();
        ajustar();
        requestAnimationFrame(quadro);
      },
      desligar() { ligado = false; },
      ajustar,
    };
  }

  document.querySelectorAll(".cine[data-cine]:not([data-interno])").forEach((c) => { filmes[c.dataset.cine] = criarFilme(c); });
  // Travessias internas (rack, arena, corredor): ligam perto da tela e desligam longe dela.
  const internos = [];
  const ioFilmes = "IntersectionObserver" in window && new IntersectionObserver((es) => es.forEach((e) => {
    const f = e.target._filme;
    if (f) e.isIntersecting ? f.ligar() : f.desligar();
  }), { rootMargin: "100% 0px" });
  document.querySelectorAll(".cine[data-interno]").forEach((c) => {
    const f = criarFilme(c);
    if (!f) return;
    c._filme = f;
    internos.push(f);
    ioFilmes ? ioFilmes.observe(c) : f.ligar();
  });
  addEventListener("resize", () => [...Object.values(filmes), ...internos].forEach((f) => f && f.ajustar()));

  /* ── Troca de mundo (clique; não por rolagem) ───────────────────────────── */
  const botoesMundo = [...document.querySelectorAll("[data-ir-mundo]")];
  function definirMundo(m, { rolar = false, historico = true } = {}) {
    if (!filmes[m]) m = "ti";
    const mudou = raiz.dataset.mundo !== m;
    raiz.dataset.mundo = m;
    document.querySelector('meta[name="theme-color"]').content = m === "judo" ? "#0e0b0a" : "#070b16";
    botoesMundo.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.irMundo === m)));
    Object.entries(filmes).forEach(([k, f]) => f && (k === m ? f.ligar() : f.desligar()));
    if (historico && mudou) history.replaceState(null, "", m === "judo" ? "#judo" : "#tecnologia");
    if (rolar && !reduzir) {
      // A porta escolhida começa a abrir: avança um trecho do filme para mostrar a travessia.
      const cine = document.querySelector(`.cine[data-cine="${m}"]`);
      const curso = cine.offsetHeight - innerHeight;
      scrollTo({ top: Math.max(scrollY, cine.offsetTop + curso * 0.3), behavior: "smooth" });
    }
  }
  botoesMundo.forEach((b) => b.addEventListener("click", () => {
    const m = b.dataset.irMundo;
    const vindoDeOutro = raiz.dataset.mundo !== m;
    if (vindoDeOutro && !b.hasAttribute("data-rolar")) scrollTo({ top: 0 });
    definirMundo(m, { rolar: b.hasAttribute("data-rolar") });
  }));
  const donoDoHash = () => {
    if (/^#(judo|tecnologia)$/.test(location.hash)) return location.hash === "#judo" ? "judo" : "ti";
    let alvo = null;
    try { if (location.hash.length > 1) alvo = document.querySelector(location.hash); } catch {}
    return alvo?.closest("[data-so]")?.dataset.so || null;
  };
  const inicial = donoDoHash();
  definirMundo(inicial || "ti", { historico: false });
  if (inicial && !/^#(judo|tecnologia)$/.test(location.hash)) requestAnimationFrame(() => document.querySelector(location.hash).scrollIntoView({ behavior: "instant" }));
  // Âncoras de um mundo levam a ele (ex.: #historia abre o judô)
  addEventListener("hashchange", () => {
    if (/^#(judo|tecnologia)$/.test(location.hash)) return definirMundo(location.hash === "#judo" ? "judo" : "ti", { historico: false });
    const m = donoDoHash();
    if (m && m !== raiz.dataset.mundo) { definirMundo(m, { historico: false }); document.querySelector(location.hash).scrollIntoView(); }
  });

  /* ── Parallax leve nas artes ──────────────────────────────────────────── */
  const artes = reduzir ? [] : [...document.querySelectorAll(".arte")];
  if (artes.length) {
    const mover = () => {
      for (const a of artes) {
        const r = a.parentElement.getBoundingClientRect();
        if (r.bottom < 0 || r.top > innerHeight || !r.height) continue;
        const c = (r.top + r.height / 2 - innerHeight / 2) / innerHeight;
        a.style.transform = `translate3d(0, ${(c * -60).toFixed(1)}px, 0) scale(1.08)`;
      }
    };
    addEventListener("scroll", () => requestAnimationFrame(mover), { passive: true });
    mover();
  }

  /* ── Topo, botão flutuante, revelar e ano ─────────────────────────────── */
  const topo = document.querySelector(".topo");
  const whats = document.querySelector(".whats");
  let formNaTela = false; // o botão flutuante se recolhe para não cobrir o botão do formulário
  const aoRolar = () => {
    topo && topo.classList.toggle("rolou", scrollY > 40);
    whats && whats.classList.toggle("visivel", scrollY > innerHeight * 0.6 && !formNaTela);
  };
  const formEl = document.querySelector(".form");
  if (formEl) new IntersectionObserver(([e]) => { formNaTela = e.isIntersecting; aoRolar(); }).observe(formEl);
  addEventListener("scroll", aoRolar, { passive: true });
  aoRolar();

  const io = new IntersectionObserver((es) => es.forEach((e) => {
    if (e.isIntersecting) { e.target.classList.add("visto"); io.unobserve(e.target); }
  }), { threshold: 0.12 });
  document.querySelectorAll(".revelar").forEach((el) => io.observe(el));
  document.querySelectorAll("[data-ano]").forEach((el) => (el.textContent = new Date().getFullYear()));

  if (whats && S.whatsapp) {
    const num = String(S.whatsapp.numero || "").replace(/\D/g, "");
    whats.href = `https://wa.me/${num}?text=${encodeURIComponent(S.whatsapp.mensagem || "")}`;
  }

  /* ── História: capítulo em tela cheia guiado pela rolagem ─────────────── */
  const historia = document.querySelector(".historia-rolo");
  if (historia) {
    const palco = historia.querySelector(".historia-palco");
    const cenas = [...historia.querySelectorAll("[data-cena]")];
    const pontos = [...historia.querySelectorAll("[data-cena-ir]")];
    let k = -1;
    const curso = () => historia.offsetHeight - innerHeight;
    const marcar = (n) => {
      if (n === k) return;
      k = n;
      cenas.forEach((c, i) => { c.classList.toggle("ativa", i === k); c.classList.toggle("saiu", i < k); c.setAttribute("aria-hidden", String(i !== k)); });
      pontos.forEach((b, i) => b.setAttribute("aria-current", String(i === k)));
    };
    let rolar = () => {
      const r = historia.getBoundingClientRect();
      if (r.bottom < 0 || r.top > innerHeight) return;
      const p = Math.min(1, Math.max(0, -r.top / (curso() || 1)));
      palco.style.setProperty("--p", p.toFixed(4));
      marcar(Math.min(cenas.length - 1, Math.floor(p * cenas.length)));
    };
    // Cumprimento (ritsurei) no fundo: um quadro por posição de rolagem
    const tv = historia.querySelector(".historia-video");
    let desenharFundo = () => {};
    if (tv) {
      const n = Number(tv.dataset.quadros), padrao = (celular && tv.dataset.srcMobile) || tv.dataset.src, foco = Number(tv.dataset.foco || 0.5);
      const imgs = [], tctx = tv.getContext("2d");
      let carregado = false, ultimo = -1;
      const pronto = (i) => imgs[i] && imgs[i].complete && imgs[i].naturalWidth;
      const carregarFundo = () => {
        if (carregado) return; carregado = true;
        for (let i = 0; i < n; i++) { const im = new Image(); im.decoding = "async"; im.src = padrao.replace("{n}", String(i + 1).padStart(4, "0")); im.onload = () => { if (ultimo < 0 || i === ultimo) desenharFundo(null, true); }; imgs[i] = im; }
      };
      let alvoFundo = 0;
      desenharFundo = (p, forcar) => {
        if (p != null) alvoFundo = Math.round(p * (n - 1));
        let i = alvoFundo;
        for (let d = 0; d < n && !pronto(i); d++) i = pronto(alvoFundo - d) ? alvoFundo - d : alvoFundo + d;
        if (!pronto(i) || (i === ultimo && !forcar)) return;
        const dpr = Math.min(devicePixelRatio || 1, 2), cw = Math.round(tv.clientWidth * dpr), ch = Math.round(tv.clientHeight * dpr);
        if (!cw || !ch) return;
        if (tv.width !== cw || tv.height !== ch) { tv.width = cw; tv.height = ch; }
        // desktop: aproxima um pouco e leva os atletas (≈60% do quadro) para o terço direito, longe do texto
        const zoom = celular ? 1 : 1.2;
        const im = imgs[i], e = Math.max(cw / im.naturalWidth, ch / im.naturalHeight) * zoom, w = im.naturalWidth * e, h = im.naturalHeight * e;
        const x = celular ? cw / 2 - w * foco : cw * 0.72 - w * 0.6;
        tctx.drawImage(im, Math.min(0, Math.max(cw - w, x)), (ch - h) * 0.2, w, h);
        ultimo = i;
      };
      new IntersectionObserver(([e]) => { if (e.isIntersecting) { carregarFundo(); desenharFundo(null, true); } }, { rootMargin: "100% 0px" }).observe(historia);
      addEventListener("resize", () => desenharFundo(null, true));
    }
    const rolarOriginal = rolar;
    rolar = () => {
      rolarOriginal();
      const v = parseFloat(palco.style.getPropertyValue("--p") || 0);
      // o golpe acontece entre 10% e 90% do capítulo; antes e depois fica parado no início/fim
      desenharFundo(Math.min(1, Math.max(0, (v - 0.08) / 0.84)));
    };
    if (reduzir) { cenas.forEach((c) => c.classList.add("ativa")); desenharFundo(0.55); }
    else { addEventListener("scroll", () => requestAnimationFrame(rolar), { passive: true }); rolar(); }
    pontos.forEach((b) => b.addEventListener("click", () => {
      const n = Number(b.dataset.cenaIr);
      scrollTo({ top: historia.offsetTop + curso() * ((n + 0.5) / cenas.length), behavior: reduzir ? "auto" : "smooth" });
    }));

    // Pétalas de cerejeira vermelhas caindo sobre a cena (só enquanto visível)
    const tela = historia.querySelector(".petalas");
    if (tela && !reduzir) {
      const ctx = tela.getContext("2d");
      const cores = ["#c8102e", "#e0303c", "#a50d22", "#f0525c"];
      let ps = [], vivo = false, w = 0, h = 0, dpr = 1;
      const nova = (topo) => ({
        x: Math.random() * w, y: topo ? -20 - Math.random() * h * 0.3 : Math.random() * h,
        r: 8 + Math.random() * 11, vy: 0.35 + Math.random() * 0.7, vx: -0.25 - Math.random() * 0.5,
        a: Math.random() * Math.PI * 2, va: (Math.random() - 0.5) * 0.03, f: Math.random() * Math.PI * 2,
        cor: cores[(Math.random() * cores.length) | 0], o: 0.55 + Math.random() * 0.4,
      });
      const medir = () => {
        dpr = Math.min(devicePixelRatio || 1, 2);
        w = tela.clientWidth; h = tela.clientHeight;
        tela.width = w * dpr; tela.height = h * dpr;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        const n = Math.round(Math.min(42, Math.max(16, w / 34)));
        ps = Array.from({ length: n }, () => nova(false));
      };
      const petala = (q) => {
        ctx.save();
        ctx.translate(q.x, q.y); ctx.rotate(q.a);
        ctx.scale(1, 0.55 + 0.45 * Math.abs(Math.sin(q.f))); // vira no ar
        ctx.globalAlpha = q.o; ctx.fillStyle = q.cor;
        ctx.beginPath();
        ctx.moveTo(0, -q.r);
        ctx.bezierCurveTo(q.r * 0.9, -q.r * 0.6, q.r * 0.7, q.r * 0.7, 0, q.r);
        ctx.bezierCurveTo(-q.r * 0.7, q.r * 0.7, -q.r * 0.9, -q.r * 0.6, 0, -q.r);
        ctx.fill();
        ctx.restore();
      };
      const passo = () => {
        if (!vivo) return;
        ctx.clearRect(0, 0, w, h);
        for (const q of ps) {
          q.f += 0.03; q.a += q.va;
          q.x += q.vx + Math.sin(q.f) * 0.6; q.y += q.vy;
          if (q.y > h + 20 || q.x < -30) Object.assign(q, nova(true));
          petala(q);
        }
        requestAnimationFrame(passo);
      };
      new IntersectionObserver(([e]) => {
        const era = vivo; vivo = e.isIntersecting;
        if (vivo && !era) { if (!w) medir(); requestAnimationFrame(passo); }
      }).observe(historia);
      addEventListener("resize", () => { if (w) medir(); });
    }
  }

  /* ── Formulário → abre a conversa no WhatsApp (nada é armazenado) ─────── */
  const form = document.querySelector(".form");
  if (form && S.whatsapp) {
    form.addEventListener("submit", (ev) => {
      ev.preventDefault();
      let valido = true;
      form.querySelectorAll("[required]").forEach((c) => {
        const ok = c.value.trim().length > 1;
        c.closest(".campo").classList.toggle("erro", !ok);
        if (!ok) valido = false;
      });
      if (!valido) return;
      const d = Object.fromEntries(new FormData(form));
      const texto = `Olá, Vinícius! Sou ${d.nome.trim()}.\nAssunto: ${d.assunto}\n\n${d.mensagem.trim()}`;
      const num = String(S.whatsapp.numero).replace(/\D/g, "");
      window.open(`https://wa.me/${num}?text=${encodeURIComponent(texto)}`, "_blank", "noopener");
    });
  }
  /* ── Galeria do acervo (carrega só perto da tela) ──────────────────────── */
  const galeria = document.querySelector("[data-galeria]");
  if (galeria) {
    const secao = galeria.closest("section");
    const mais = secao.querySelector(".galeria-mais");
    const conta = secao.querySelector(".galeria-conta");
    const luz = secao.querySelector(".galeria-luz");
    const grande = luz.querySelector("img");
    const legenda = luz.querySelector("figcaption");
    const base = galeria.dataset.galeria.replace(/[^/]*$/, "galeria/");
    const passo = matchMedia("(max-width: 640px)").matches ? 16 : 24;
    let fotos = [], mostradas = 0, atual = 0, volta = null, pedindo = false;
    const nome = (i) => `Registro ${i + 1} do acervo de judô de Vinícius`;
    const mostrarMais = () => {
      const frag = document.createDocumentFragment();
      fotos.slice(mostradas, mostradas + passo).forEach(([n, w, h], k) => {
        const i = mostradas + k;
        const b = document.createElement("button");
        b.type = "button"; b.className = "nova"; b.dataset.foto = i;
        b.setAttribute("aria-label", `Abrir foto ${i + 1} de ${fotos.length}`);
        const img = new Image(w, h);
        img.src = `${base}thumb/${n}.webp`; img.alt = nome(i); img.loading = "lazy"; img.decoding = "async";
        b.append(img); frag.append(b);
      });
      galeria.append(frag);
      mostradas = Math.min(mostradas + passo, fotos.length);
      conta.textContent = `${mostradas} de ${fotos.length} fotos`;
      mais.hidden = mostradas >= fotos.length;
    };
    const carregar = async () => {
      if (fotos.length || pedindo) return;
      pedindo = true;
      try {
        const r = await fetch(galeria.dataset.galeria);
        if (!r.ok) throw new Error(r.status);
        fotos = await r.json();
        mostrarMais();
      } catch { conta.textContent = "Não foi possível carregar o acervo agora."; }
      pedindo = false;
    };
    const abrir = (i) => {
      atual = (i + fotos.length) % fotos.length;
      grande.src = `${base}full/${fotos[atual][0]}.webp`;
      grande.alt = nome(atual);
      legenda.textContent = `${atual + 1} / ${fotos.length}`;
      const vizinha = new Image(); vizinha.src = `${base}full/${fotos[(atual + 1) % fotos.length][0]}.webp`;
    };
    mais.addEventListener("click", mostrarMais);
    galeria.addEventListener("click", (e) => {
      const b = e.target.closest("[data-foto]");
      if (!b) return;
      volta = b; abrir(+b.dataset.foto); luz.showModal();
    });
    luz.querySelector(".luz-fechar").addEventListener("click", () => luz.close());
    luz.querySelector(".luz-ant").addEventListener("click", () => abrir(atual - 1));
    luz.querySelector(".luz-prox").addEventListener("click", () => abrir(atual + 1));
    luz.addEventListener("keydown", (e) => {
      if (e.key === "ArrowLeft") { e.preventDefault(); abrir(atual - 1); }
      if (e.key === "ArrowRight") { e.preventDefault(); abrir(atual + 1); }
    });
    luz.addEventListener("click", (e) => { if (e.target === luz || e.target.tagName === "FIGURE") luz.close(); });
    let x0 = null;
    luz.addEventListener("touchstart", (e) => { x0 = e.touches[0].clientX; }, { passive: true });
    luz.addEventListener("touchend", (e) => {
      if (x0 === null) return;
      const dx = e.changedTouches[0].clientX - x0; x0 = null;
      if (Math.abs(dx) > 50) abrir(atual + (dx < 0 ? 1 : -1));
    });
    luz.addEventListener("close", () => { if (volta?.isConnected) volta.focus({ preventScroll: true }); });
    if ("IntersectionObserver" in window) {
      const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { io.disconnect(); carregar(); } }, { rootMargin: "120% 0px" });
      io.observe(secao);
    } else carregar();
  }
})();
