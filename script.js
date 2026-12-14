/* ==========================================================
   Consultorio de Enfermería — motor de animación (sin librerías)
   ========================================================== */
"use strict";

/* Único lugar donde vive el número de WhatsApp (formato 52 + 10 dígitos) */
const WHATSAPP = "527224264666";
const TEL2 = "7224437323";

(function () {
  const doc = document.documentElement;
  const $ = (s, c) => (c || document).querySelector(s);
  const $$ = (s, c) => Array.from((c || document).querySelectorAll(s));
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const reducido = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const tactil = matchMedia("(hover: none)").matches;
  const ESCRITORIO = () => innerWidth >= 1100;
  const waURL = (msg) => "https://wa.me/" + WHATSAPP + "?text=" + encodeURIComponent(msg || "");

  /* ---------- WhatsApp: enlaces, botón flotante y respaldo si no hay número ---------- */
  function configurarWA() {
    const els = $$("[data-wa]");
    if (!WHATSAPP) {
      els.forEach((a) => a.classList.add("sin-wa"));
      const w = $("#waWrap"); if (w) w.classList.add("sin-sin-wa", "sin-wa");
      const f = $("#fEnviar"); if (f) f.classList.add("sin-wa");
      return;
    }
    els.forEach((a) => {
      a.href = waURL(a.dataset.wa);
      a.target = "_blank";
      a.rel = "noopener";
    });
    const b = $("#waBurbuja");
    if (b && !reducido) {
      setTimeout(() => { b.classList.add("on"); setTimeout(() => b.classList.remove("on"), 5000); }, 6000);
    }
  }

  /* ---------- Hora de México ---------- */
  function ahoraMX() {
    try {
      const partes = new Intl.DateTimeFormat("en-US", { timeZone: "America/Mexico_City", weekday: "short", hour: "numeric", minute: "numeric", hour12: false }).formatToParts(new Date());
      const o = {}; partes.forEach((p) => (o[p.type] = p.value));
      const dias = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
      return { dow: dias[o.weekday], min: (parseInt(o.hour, 10) % 24) * 60 + parseInt(o.minute, 10) };
    } catch (e) {
      const d = new Date(); return { dow: d.getDay(), min: d.getHours() * 60 + d.getMinutes() };
    }
  }
  function estadoVivo() {
    const t = ahoraMX();
    /* Sábado 8:00–20:00 · domingo 10:00–19:00 · entre semana, con cita previa */
    const hor = t.dow === 6 ? { ini: 480, fin: 1200, cierra: "8:00 pm" } : t.dow === 0 ? { ini: 600, fin: 1140, cierra: "7:00 pm" } : null;
    const p = $("#estado"), txt = $("#estadoTxt");
    if (p && txt) {
      p.classList.remove("abierto", "cita");
      if (hor && t.min >= hor.ini && t.min < hor.fin) { p.classList.add("abierto"); txt.textContent = "Abierto ahora · hasta las " + hor.cierra; }
      else if (!hor) { p.classList.add("cita"); txt.textContent = "Hoy atendemos con cita previa"; }
      else txt.textContent = "Fuera de horario · agenda tu cita";
    }
    $$("#reloj .reloj-fila").forEach((fila) => {
      const ag = $(".aguja", fila), hoyEs = Number(fila.dataset.dow) === t.dow;
      if (!ag) return;
      ag.hidden = !hoyEs;
      if (hoyEs) ag.style.left = (t.min / 1440 * 100) + "%";
    });
    const dm = { 1: 0, 2: 1, 3: 2, 4: 3, 5: 4, 6: 5, 0: 6 };
    const lis = $$("#dias .dia"); lis.forEach((l, i) => l.classList.toggle("hoy", i === dm[t.dow]));
  }

  /* ---------- Cargador ---------- */
  function cargador() {
    const c = $("#cargador"); if (!c) { doc.classList.add("listo"); return; }
    const arco = $("#cargArco"), pct = $("#cargPct");
    const t0 = performance.now(); let cargado = document.readyState === "complete", cerrado = false;
    addEventListener("load", () => (cargado = true));
    function paso(now) {
      const t = now - t0;
      const p = clamp(t / 1300, 0, 1), e = 1 - Math.pow(1 - p, 2);
      const v = Math.round(e * 100);
      if (arco) arco.style.strokeDashoffset = 100 - v;
      if (pct) pct.textContent = v + " %";
      if (!cerrado && ((cargado && t >= 1000) || t >= 1500)) { cerrar(); return; }
      if (!cerrado) requestAnimationFrame(paso);
    }
    function cerrar() {
      cerrado = true;
      if (arco) arco.style.strokeDashoffset = 0;
      if (pct) pct.textContent = "100 %";
      setTimeout(() => {
        c.classList.add("abre");
        doc.classList.add("listo");
      }, 180);
      setTimeout(() => c.remove(), 1000);
    }
    requestAnimationFrame(paso);
  }

  /* ---------- Revelados con IO + respaldo por geometría ---------- */
  function revelados() {
    const els = $$(".rv, .tk");
    const mostrar = (el) => { if (el.classList.contains("in")) return; el.classList.add("in"); io && io.unobserve(el); onRevelado(el); };
    let io = null;
    if ("IntersectionObserver" in window) {
      io = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && mostrar(e.target)), { threshold: 0.08, rootMargin: "0px 0px -6% 0px" });
      els.forEach((el) => io.observe(el));
    }
    function geometria() {
      const vh = innerHeight;
      els.forEach((el) => {
        if (el.classList.contains("in")) return;
        const r = el.getBoundingClientRect();
        if (r.top < vh * 0.96 && r.bottom > 0) mostrar(el);
      });
    }
    let raf = 0;
    const pedir = () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; geometria(); }); };
    addEventListener("scroll", pedir, { passive: true });
    addEventListener("resize", pedir);
    setTimeout(geometria, 2000);
    setTimeout(geometria, 4000);
    geometria();
  }
  function onRevelado(el) {
    $$("[data-count]", el).forEach(contar);
    if (el.matches && el.matches("[data-count]")) contar(el);
    if (el.classList.contains("paso")) el.classList.add("visto");
  }
  function contar(el) {
    if (el.dataset.hecho) return; el.dataset.hecho = "1";
    const fin = parseFloat(el.dataset.count); if (reducido) return;
    const t0 = performance.now(), dur = 1400;
    (function tick(n) {
      const p = clamp((n - t0) / dur, 0, 1), e = 1 - Math.pow(1 - p, 3);
      el.textContent = Math.round(fin * e);
      if (p < 1) requestAnimationFrame(tick); else el.textContent = fin;
    })(t0);
  }

  /* ---------- Menú móvil ---------- */
  function menu() {
    const b = $("#burger"), m = $("#menu"); if (!b || !m) return;
    const cerrar = () => { b.setAttribute("aria-expanded", "false"); m.classList.remove("abierto"); m.setAttribute("aria-hidden", "true"); document.body.classList.remove("bloqueado"); };
    b.addEventListener("click", () => {
      const abre = b.getAttribute("aria-expanded") !== "true";
      b.setAttribute("aria-expanded", abre); m.classList.toggle("abierto", abre); m.setAttribute("aria-hidden", !abre);
      document.body.classList.toggle("bloqueado", abre);
      b.setAttribute("aria-label", abre ? "Cerrar menú" : "Abrir menú");
    });
    $$("a", m).forEach((a) => a.addEventListener("click", cerrar));
    addEventListener("keydown", (e) => e.key === "Escape" && cerrar());
  }

  /* ---------- Manifiesto: separar en palabras ---------- */
  const palabras = [];
  function prepararManifiesto() {
    const p = $("#maniTxt"); if (!p) return;
    function envolver(nodo) {
      Array.from(nodo.childNodes).forEach((n) => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach((tk) => {
            if (!tk) return;
            if (/^\s+$/.test(tk)) frag.appendChild(document.createTextNode(" "));
            else { const s = document.createElement("span"); s.className = "pw"; s.textContent = tk; frag.appendChild(s); palabras.push(s); }
          });
          nodo.replaceChild(frag, n);
        } else if (n.nodeType === 1 && !n.classList.contains("pw")) {
          if (n.classList.contains("sub-m")) {
            const s = document.createElement("span"); s.className = "pw"; s.textContent = n.textContent; n.textContent = ""; n.appendChild(s); palabras.push(s);
          } else envolver(n);
        }
      });
    }
    envolver(p);
  }

  /* ---------- Brasas (canvas) ---------- */
  function crearBrasas(canvas, ancla, cantidad) {
    if (!canvas) return { activo: () => {} };
    const ctx = canvas.getContext("2d"); if (!ctx) return { activo: () => {} };
    let W = 0, H = 0, dpr = 1, vivas = [], visible = true, corriendo = false, ultimo = 0;
    function medir() {
      dpr = Math.min(devicePixelRatio || 1, 2);
      const r = canvas.getBoundingClientRect(); W = r.width; H = r.height;
      canvas.width = Math.max(1, W * dpr); canvas.height = Math.max(1, H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (reducido) estaticas();
    }
    function origen() {
      const a = $(ancla), c = canvas.getBoundingClientRect();
      if (!a) return { x: W / 2, y: H / 2 };
      const r = a.getBoundingClientRect(); return { x: r.left - c.left, y: r.top - c.top };
    }
    function nueva(o, aleatoria) {
      const vida = 2 + Math.random() * 2;
      return { x: o.x + (Math.random() - 0.5) * 14, y: o.y + (Math.random() - 0.5) * 8, vy: -(26 + Math.random() * 46), amp: 8 + Math.random() * 22, fase: Math.random() * 6.28, fr: 1 + Math.random() * 1.6, vida, edad: aleatoria ? Math.random() * vida : 0, r: 1.2 + Math.random() * 2.6, x0: 0 };
    }
    function estaticas() {
      ctx.clearRect(0, 0, W, H); const o = origen(); ctx.globalCompositeOperation = "lighter";
      for (let i = 0; i < 12; i++) {
        ctx.fillStyle = "rgba(241,208,100," + (0.25 + Math.random() * 0.4) + ")";
        ctx.beginPath(); ctx.arc(o.x + (Math.random() - 0.5) * 80, o.y - 20 - Math.random() * 160, 1 + Math.random() * 2.4, 0, 6.28); ctx.fill();
      }
    }
    function frame(now) {
      if (!corriendo) return;
      const dt = Math.min(0.05, (now - ultimo) / 1000 || 0.016); ultimo = now;
      ctx.clearRect(0, 0, W, H); ctx.globalCompositeOperation = "lighter";
      const o = origen();
      while (vivas.length < cantidad) { const p = nueva(o, vivas.length < cantidad * 0.5 && !p0); vivas.push(p); }
      p0 = true;
      for (let i = vivas.length - 1; i >= 0; i--) {
        const p = vivas[i]; p.edad += dt;
        if (p.edad >= p.vida) { vivas[i] = nueva(o, false); continue; }
        const k = p.edad / p.vida;
        p.y += p.vy * dt; p.x += Math.sin(p.edad * p.fr + p.fase) * p.amp * dt;
        const a = Math.sin(Math.PI * Math.min(1, k * 1.15)) * 0.9, r = p.r * (1 - k * 0.75);
        ctx.fillStyle = "rgba(241,208,100," + (a * 0.22) + ")"; ctx.beginPath(); ctx.arc(p.x, p.y, r * 3.6, 0, 6.28); ctx.fill();
        ctx.fillStyle = "rgba(255,226,140," + a + ")"; ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, 6.28); ctx.fill();
      }
      requestAnimationFrame(frame);
    }
    let p0 = false;
    function activo(v) {
      if (reducido) return;
      visible = v;
      const debe = visible && !document.hidden;
      if (debe && !corriendo) { corriendo = true; ultimo = performance.now(); requestAnimationFrame(frame); }
      else if (!debe) corriendo = false;
    }
    medir(); addEventListener("resize", medir);
    if ("IntersectionObserver" in window) new IntersectionObserver((es) => activo(es[0].isIntersecting)).observe(canvas); else activo(true);
    document.addEventListener("visibilitychange", () => activo(visible));
    return { activo };
  }

  /* ---------- Hero: inclinación 3D / vaivén ---------- */
  function heroInteraccion() {
    const hero = $("#hero"), tilt = $("#medTilt"); if (!hero || !tilt || reducido) return;
    let tx = 0, ty = 0, cx = 0, cy = 0, visible = true, auto = tactil, corre = false;
    if (!tactil) hero.addEventListener("pointermove", (e) => {
      const r = hero.getBoundingClientRect();
      tx = ((e.clientX - r.left) / r.width - 0.5) * 2; ty = ((e.clientY - r.top) / r.height - 0.5) * 2;
    });
    hero.addEventListener("pointerleave", () => { tx = 0; ty = 0; });
    const capas = $$(".flota", hero), aur = $$(".mancha", hero);
    function loop(t) {
      if (!corre) return;
      if (auto) { tx = Math.sin(t / 2600) * 0.8; ty = Math.cos(t / 3400) * 0.5; }
      cx += (tx - cx) * 0.06; cy += (ty - cy) * 0.06;
      tilt.style.setProperty("--ry", (cx * 9).toFixed(2) + "deg");
      tilt.style.setProperty("--rx", (-cy * 9).toFixed(2) + "deg");
      capas.forEach((c, i) => { c.style.translate = (cx * (10 + i * 6)).toFixed(1) + "px " + (cy * (8 + i * 5)).toFixed(1) + "px"; });
      aur.forEach((c, i) => { c.style.translate = (cx * -22 * (i + 1)).toFixed(1) + "px " + (cy * -16 * (i + 1)).toFixed(1) + "px"; });
      requestAnimationFrame(loop);
    }
    function set() { const d = visible && !document.hidden; if (d && !corre) { corre = true; requestAnimationFrame(loop); } else if (!d) corre = false; }
    if ("IntersectionObserver" in window) new IntersectionObserver((es) => { visible = es[0].isIntersecting; set(); }).observe(hero);
    document.addEventListener("visibilitychange", set); set();
  }

  /* ---------- Bucle de scroll único ---------- */
  function scrollMotor(brasasContacto) {
    const barra = $("#progreso"), cab = $("#cabecera"), hero = $("#hero"), heroTexto = $("#heroTexto");
    const mani = $("#manifiesto"), maniCont = $(".mani-cont"), maniFin = $("#maniFin");
    const cards = $$(".card"), gal = $("#carteles"), galPin = $("#galPin"), pista = $("#pista"), wrap = $("#pistaWrap"), cartelesEls = $$(".cartel");
    const proc = $("#proceso"), pasos = $$(".paso"), pasosOl = $("#pasos"), procArco = $("#procArco"), procPct = $("#procPct"), procLamp = $("#procLamp");
    const cont = $("#contacto"), contLamp = $("#contLamp"), contGlow = $("#contGlow");
    const subs = $$(".sub-m");
    let linea = null;
    if (pasosOl) { linea = document.createElement("div"); linea.className = "linea-fill"; pasosOl.appendChild(linea); }
    let anchoPista = 0, pend = false;

    function medirGaleria() {
      if (!pista || !gal) return;
      anchoPista = pista.scrollWidth;
      if (ESCRITORIO() && !reducido) {
        gal.style.setProperty("--galH", Math.round(innerHeight + Math.max(0, anchoPista - innerWidth)) + "px");
      } else { gal.style.removeProperty("--galH"); pista.style.transform = ""; }
    }
    pista && $$("img", pista).forEach((i) => { if (!i.complete) i.addEventListener("load", () => { medirGaleria(); pedir(); }); });
    addEventListener("load", () => { medirGaleria(); pedir(); });

    function frame() {
      pend = false;
      const y = scrollY, vh = innerHeight, vw = innerWidth, esc = ESCRITORIO();
      const max = doc.scrollHeight - vh;
      if (barra) barra.style.transform = "scaleX(" + (max > 0 ? clamp(y / max, 0, 1) : 0) + ")";
      if (cab && hero) cab.classList.toggle("solida", hero.getBoundingClientRect().bottom < 90);

      /* Hero */
      if (hero) {
        const r = hero.getBoundingClientRect();
        const hp = clamp(-r.top / (r.height * 0.9), 0, 1);
        hero.style.setProperty("--hp", hp.toFixed(3));
      }

      /* Manifiesto */
      if (mani && doc.classList.contains("js") && !reducido) {
        const r = mani.getBoundingClientRect();
        const p = clamp(-r.top / Math.max(1, r.height - vh), 0, 1);
        mani.style.setProperty("--p", p.toFixed(4));
        const n = palabras.length;
        palabras.forEach((w, i) => {
          const ini = 0.06 + (i / n) * 0.7;
          w.style.opacity = (0.18 + 0.82 * clamp((p - ini) / 0.07, 0, 1)).toFixed(2);
        });
        const t = clamp((p - 0.27) / 0.1, 0, 1);
        const col = "rgb(" + Math.round(255 + (11 - 255) * t) + "," + Math.round(255 + (27 - 255) * t) + "," + Math.round(255 + (58 - 255) * t) + ")";
        if (maniCont) maniCont.style.color = col;
        mani.classList.toggle("mani-dia", p > 0.32);
        subs.forEach((s) => s.style.setProperty("--u", p > 0.82 ? 1 : 0));
        if (maniFin) maniFin.classList.toggle("on", p > 0.9);
      } else if (mani && reducido) {
        subs.forEach((s) => s.style.setProperty("--u", 1)); palabras.forEach((w) => (w.style.opacity = 1));
      }

      /* Tarjetas apiladas (solo escritorio) */
      if (cards.length) {
        cards.forEach((c, i) => {
          if (!esc || reducido) { c.style.transform = ""; c.style.filter = ""; return; }
          const sig = cards[i + 1];
          if (!sig) { c.style.transform = ""; c.style.filter = ""; return; }
          const stick = 92 + i * 16, h = c.offsetHeight;
          const k = clamp(1 - (sig.getBoundingClientRect().top - stick) / (h + 40), 0, 1);
          c.style.transform = k > 0 ? "scale(" + (1 - 0.06 * k).toFixed(4) + ")" : "";
          c.style.filter = k > 0 ? "brightness(" + (1 - 0.4 * k).toFixed(3) + ")" : "";
        });
      }

      /* Galería de carteles */
      if (gal && pista) {
        if (esc && !reducido) {
          const r = gal.getBoundingClientRect();
          const rec = Math.max(0, anchoPista - vw);
          const p = clamp(-r.top / Math.max(1, gal.offsetHeight - vh), 0, 1);
          pista.style.transform = "translate3d(" + (-p * rec).toFixed(1) + "px,0,0)";
        }
        cartelesEls.forEach((c) => {
          const r = c.getBoundingClientRect();
          if (r.right < -200 || r.left > vw + 200) return;
          const d = clamp(((r.left + r.width / 2) - vw / 2) / (vw / 2), -1.4, 1.4);
          const ry = reducido ? 0 : -d * 22, sc = 1 - 0.12 * Math.min(Math.abs(d), 1);
          const el = c.firstElementChild;
          el.style.setProperty("--ry", ry.toFixed(2) + "deg"); el.style.setProperty("--sc", (reducido ? 1 : sc).toFixed(3));
        });
      }

      /* Proceso */
      if (proc && pasosOl) {
        const r = proc.getBoundingClientRect();
        const lo = pasosOl.getBoundingClientRect();
        const ref = vh * 0.6;
        const top = lo.top + 14, tot = Math.max(1, lo.height - 28);
        const lh = clamp(ref - top, 0, tot);
        linea.style.setProperty("--lh", lh + "px");
        const prog = clamp(lh / tot, 0, 1);
        pasos.forEach((p) => { const nd = $(".nodo", p).getBoundingClientRect(); p.classList.toggle("on", nd.top + 12 < ref); });
        if (procArco) procArco.style.strokeDashoffset = (100 - prog * 100).toFixed(1);
        if (procPct) procPct.textContent = Math.round(prog * 100) + " %";
        if (procLamp) procLamp.classList.toggle("on", prog > 0.97);
      }

      /* Contacto */
      if (cont) {
        const r = cont.getBoundingClientRect();
        if (contLamp && !reducido) contLamp.style.setProperty("--py", clamp((vh - r.top) * -0.08 + 40, -40, 40).toFixed(1) + "px");
        if (contGlow && r.top < vh * 0.7) contGlow.classList.add("on");
      }
    }
    function pedir() { if (!pend) { pend = true; requestAnimationFrame(frame); } }
    addEventListener("scroll", pedir, { passive: true });
    addEventListener("resize", () => { medirGaleria(); pedir(); });
    if (wrap) wrap.addEventListener("scroll", pedir, { passive: true });
    medirGaleria(); frame();
    setTimeout(() => { medirGaleria(); frame(); }, 800);
    return { medirGaleria };
  }

  /* ---------- Visor de carteles (FLIP) ---------- */
  function visor() {
    const dlg = $("#visor"), img = $("#visorImg"), cta = $("#visorCta"); if (!dlg) return;
    const cs = $$(".cartel"); let idx = 0;
    function poner(i) {
      idx = (i + cs.length) % cs.length;
      const src = $("img", cs[idx]);
      img.src = src.currentSrc || src.src; img.alt = src.alt;
      cta.dataset.wa = "Hola, me interesa: " + cs[idx].dataset.nombre + ".";
      if (WHATSAPP) cta.href = waURL(cta.dataset.wa);
      cta.target = "_blank"; cta.rel = "noopener";
    }
    function abrir(i) {
      poner(i);
      if (dlg.showModal) dlg.showModal(); else dlg.setAttribute("open", "");
      document.body.classList.add("bloqueado");
      const thumb = $("img", cs[idx]);
      const go = () => {
        if (reducido || !img.animate) return;
        const a = thumb.getBoundingClientRect(), b = img.getBoundingClientRect();
        if (!b.width) return;
        img.animate([{ transform: "translate(" + (a.left - b.left) + "px," + (a.top - b.top) + "px) scale(" + (a.width / b.width) + "," + (a.height / b.height) + ")", transformOrigin: "0 0" }, { transform: "none", transformOrigin: "0 0" }], { duration: 520, easing: "cubic-bezier(.2,.8,.2,1)" });
      };
      (img.decode ? img.decode().catch(() => {}) : Promise.resolve()).then(() => requestAnimationFrame(go));
    }
    function cerrar() { if (dlg.close) dlg.close(); else dlg.removeAttribute("open"); }
    function mover(d) {
      poner(idx + d);
      if (!reducido && img.animate) img.animate([{ opacity: 0, transform: "translateX(" + (d * 40) + "px)" }, { opacity: 1, transform: "none" }], { duration: 360, easing: "cubic-bezier(.2,.8,.2,1)" });
    }
    cs.forEach((c, i) => c.addEventListener("click", () => abrir(i)));
    $("#visorX").addEventListener("click", cerrar);
    $("#visorPrev").addEventListener("click", () => mover(-1));
    $("#visorNext").addEventListener("click", () => mover(1));
    dlg.addEventListener("click", (e) => { if (e.target === dlg) cerrar(); });
    dlg.addEventListener("close", () => document.body.classList.remove("bloqueado"));
    addEventListener("keydown", (e) => { if (!dlg.open) return; if (e.key === "ArrowRight") mover(1); if (e.key === "ArrowLeft") mover(-1); });
    let sy = null, sx = null;
    dlg.addEventListener("pointerdown", (e) => { sy = e.clientY; sx = e.clientX; });
    dlg.addEventListener("pointerup", (e) => {
      if (sy === null) return; const dy = e.clientY - sy, dx = e.clientX - sx; sy = sx = null;
      if (dy > 90 && Math.abs(dy) > Math.abs(dx)) cerrar();
      else if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy)) mover(dx < 0 ? 1 : -1);
    });
  }

  /* ---------- Boletos: inclinación 3D con reflejo ---------- */
  function boletos() {
    if (tactil || reducido) return;
    $$(".tk").forEach((t) => {
      const inn = $(".tk-in", t);
      t.addEventListener("pointermove", (e) => {
        const r = t.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        inn.style.setProperty("--ry", ((x - 0.5) * 14).toFixed(2) + "deg");
        inn.style.setProperty("--rx", ((0.5 - y) * 12).toFixed(2) + "deg");
        inn.style.setProperty("--gx", (x * 100) + "%"); inn.style.setProperty("--gy", (y * 100) + "%");
      });
      t.addEventListener("pointerleave", () => { inn.style.setProperty("--ry", "0deg"); inn.style.setProperty("--rx", "0deg"); });
    });
  }

  /* ---------- Foco de luz que sigue al puntero ---------- */
  function focos() {
    if (tactil) return;
    $$(".spot").forEach((s) => s.addEventListener("pointermove", (e) => {
      const r = s.getBoundingClientRect(); s.style.setProperty("--mx", (e.clientX - r.left) + "px"); s.style.setProperty("--my", (e.clientY - r.top) + "px");
    }));
  }

  /* ---------- Teléfono 3D: ciclo de pantallas y pasos iluminados ---------- */
  function ciclos() {
    const est = $$("#telefono .est"); let i = 0;
    if (est.length && !reducido) setInterval(() => { est[i].classList.remove("on"); i = (i + 1) % est.length; est[i].classList.add("on"); }, 2400);
    const pl = $$("#pasosLinea li"); let j = 0;
    if (pl.length && !reducido) setInterval(() => { pl.forEach((l) => l.classList.remove("act")); pl[j].classList.add("act"); j = (j + 1) % pl.length; }, 1800);
  }

  /* ---------- Formulario de contacto → WhatsApp ---------- */
  function formulario() {
    const f = $("#form"); if (!f) return;
    const err = $("#formErr");
    f.addEventListener("submit", (e) => {
      e.preventDefault();
      const n = $("#fNombre").value.trim(), s = $("#fServicio").value, h = $("#fHorario").value, m = $("#fMensaje").value.trim();
      if (!n || !s || !h) { err.hidden = false; (!n ? $("#fNombre") : !s ? $("#fServicio") : $("#fHorario")).focus(); return; }
      err.hidden = true;
      if (!WHATSAPP) return;
      const msg = "Hola, soy " + n + ". Me interesa: " + s + ". Me viene bien: " + h + "." + (m ? " " + m : "");
      window.open(waURL(msg), "_blank", "noopener");
    });
    const mg = $(".magnet");
    if (mg && !tactil && !reducido) {
      mg.addEventListener("pointermove", (e) => { const r = mg.getBoundingClientRect(); mg.style.transform = "translate(" + ((e.clientX - r.left - r.width / 2) * 0.12).toFixed(1) + "px," + ((e.clientY - r.top - r.height / 2) * 0.25).toFixed(1) + "px)"; });
      mg.addEventListener("pointerleave", () => (mg.style.transform = ""));
    }
  }

  /* ---------- FAQ: cerrar las demás al abrir una ---------- */
  function faq() {
    const ds = $$(".faq details");
    ds.forEach((d) => d.addEventListener("toggle", () => { if (d.open) ds.forEach((o) => o !== d && (o.open = false)); }));
  }

  /* ---------- Arranque ---------- */
  function iniciar() {
    configurarWA();
    estadoVivo(); setInterval(estadoVivo, 60000);
    cargador();
    menu();
    prepararManifiesto();
    revelados();
    crearBrasas($("#brasas"), "#llama", matchMedia("(min-width:768px)").matches ? 130 : 60);
    crearBrasas($("#brasas2"), "#llama2", 40);
    heroInteraccion();
    scrollMotor();
    visor(); boletos(); focos(); ciclos(); formulario(); faq();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", iniciar); else iniciar();
})();
