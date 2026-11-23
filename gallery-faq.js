/* ==========================================================================
   MODESHAHR — Flow Pages Engine (courses, advantages, students, faq)
   1. Exact index.html Fading-Glow Golden SVG Line (NO tip dot!)
      - On courses.html & advantages.html: mathematically exact outer perimeter
        for every v1 3D shape (arch, octagon, teardrop, medallion) + clean
        connecting curves between shapes (no M teleport jump!).
      - Each shape's full 360° perimeter draws smoothly in sync with its
        viewport position so no shape is ever left half-outlined.
      - On students.html & faq.html: graceful continuous golden wave starting
        cleanly below the hero gold rule.
      - Auto-rebuilds on font load, resize, and layout changes (ResizeObserver).
   2. Instant Section Jump on Navbar & Footer Click (dynamic navbar height)
   3. Student Gallery Lightbox & Multi-AI View Toggle
   ========================================================================== */
(function () {
  "use strict";

  const SVG_NS = "http://www.w3.org/2000/svg";

  /* Outward normal offset of a convex clockwise polygon (screen coords, y-down) */
  function offsetConvexPolygon(verts, pad) {
    const n = verts.length;
    const lines = [];
    for (let i = 0; i < n; i++) {
      const a = verts[i];
      const b = verts[(i + 1) % n];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const len = Math.hypot(dx, dy) || 1;
      // Outward unit normal for clockwise polygon in y-down coords: (dy/len, -dx/len)
      const nx = dy / len;
      const ny = -dx / len;
      lines.push({
        x: a.x + nx * pad,
        y: a.y + ny * pad,
        dx: dx / len,
        dy: dy / len,
      });
    }
    const out = [];
    for (let i = 0; i < n; i++) {
      const l1 = lines[(i - 1 + n) % n];
      const l2 = lines[i];
      const det = l1.dx * l2.dy - l1.dy * l2.dx;
      if (Math.abs(det) < 1e-6) {
        out.push({ x: l2.x, y: l2.y });
      } else {
        const t = ((l2.x - l1.x) * l2.dy - (l2.y - l1.y) * l2.dx) / det;
        out.push({ x: l1.x + l1.dx * t, y: l1.y + l1.dy * t });
      }
    }
    return out;
  }

  /* Build mathematically exact outer perimeter SVG path for each .sp-v1-mold shape */
  function buildShapePerimeter(el, mainRect) {
    const r = el.getBoundingClientRect();
    const pad = 2.5;
    const x0 = r.left - mainRect.left;
    const y0 = r.top - mainRect.top;
    const w0 = r.width;
    const h0 = r.height;

    const x = x0 - pad;
    const y = y0 - pad;
    const w = w0 + pad * 2;
    const h = h0 + pad * 2;
    const cx = x0 + w0 * 0.5;
    const right = x + w;
    const bottom = y + h;

    if (el.classList.contains("sp-v1-octagon")) {
      // Exact CSS clip-path: polygon(16% 0%, 84% 0%, 100% 14%, 100% 86%, 84% 100%, 16% 100%, 0% 86%, 0% 14%)
      const baseVerts = [
        { x: x0 + w0 * 0.16, y: y0 },
        { x: x0 + w0 * 0.84, y: y0 },
        { x: x0 + w0, y: y0 + h0 * 0.14 },
        { x: x0 + w0, y: y0 + h0 * 0.86 },
        { x: x0 + w0 * 0.84, y: y0 + h0 },
        { x: x0 + w0 * 0.16, y: y0 + h0 },
        { x: x0, y: y0 + h0 * 0.86 },
        { x: x0, y: y0 + h0 * 0.14 },
      ];
      const v = offsetConvexPolygon(baseVerts, pad);
      // Start at top-center, trace clockwise all 8 vertices back to top-center
      const loopD =
        `M ${cx.toFixed(1)} ${v[0].y.toFixed(1)}` +
        ` L ${v[1].x.toFixed(1)} ${v[1].y.toFixed(1)}` +
        ` L ${v[2].x.toFixed(1)} ${v[2].y.toFixed(1)}` +
        ` L ${v[3].x.toFixed(1)} ${v[3].y.toFixed(1)}` +
        ` L ${v[4].x.toFixed(1)} ${v[4].y.toFixed(1)}` +
        ` L ${v[5].x.toFixed(1)} ${v[5].y.toFixed(1)}` +
        ` L ${v[6].x.toFixed(1)} ${v[6].y.toFixed(1)}` +
        ` L ${v[7].x.toFixed(1)} ${v[7].y.toFixed(1)}` +
        ` L ${v[0].x.toFixed(1)} ${v[0].y.toFixed(1)}` +
        ` L ${cx.toFixed(1)} ${v[0].y.toFixed(1)}`;
      return {
        enterX: cx,
        enterY: v[0].y,
        exitX: cx,
        exitY: v[4].y,
        midY: y0 + h0 * 0.5,
        loopD,
      };
    }

    if (el.classList.contains("sp-v1-arch")) {
      // Exact CSS border-radius: 210px 210px 26px 26px with CSS Backgrounds L3 §5.5 scaling
      const f = Math.min(1, w0 / (210 + 210), w0 / (26 + 26), h0 / (210 + 26));
      const rTop = 210 * f + pad;
      const rBot = 26 * f + pad;
      const loopD =
        `M ${cx.toFixed(1)} ${y.toFixed(1)}` +
        ` L ${(right - rTop).toFixed(1)} ${y.toFixed(1)}` +
        ` A ${rTop.toFixed(2)} ${rTop.toFixed(2)} 0 0 1 ${right.toFixed(1)} ${(y + rTop).toFixed(1)}` +
        ` L ${right.toFixed(1)} ${(bottom - rBot).toFixed(1)}` +
        ` A ${rBot.toFixed(2)} ${rBot.toFixed(2)} 0 0 1 ${(right - rBot).toFixed(1)} ${bottom.toFixed(1)}` +
        ` L ${(x + rBot).toFixed(1)} ${bottom.toFixed(1)}` +
        ` A ${rBot.toFixed(2)} ${rBot.toFixed(2)} 0 0 1 ${x.toFixed(1)} ${(bottom - rBot).toFixed(1)}` +
        ` L ${x.toFixed(1)} ${(y + rTop).toFixed(1)}` +
        ` A ${rTop.toFixed(2)} ${rTop.toFixed(2)} 0 0 1 ${(x + rTop).toFixed(1)} ${y.toFixed(1)}` +
        ` L ${cx.toFixed(1)} ${y.toFixed(1)}`;
      return { enterX: cx, enterY: y, exitX: cx, exitY: bottom, midY: y0 + h0 * 0.5, loopD };
    }

    if (el.classList.contains("sp-v1-teardrop")) {
      // Exact CSS border-radius: 50% 50% 50% 18% / 44% 44% 56% 18%
      // Outward parallel ellipses: (rx + pad, ry + pad)
      const rx50 = w0 * 0.5 + pad;
      const ry44 = h0 * 0.44 + pad;
      const ry56 = h0 * 0.56 + pad;
      const rx18 = w0 * 0.18 + pad;
      const ry18 = h0 * 0.18 + pad;
      const loopD =
        `M ${cx.toFixed(1)} ${y.toFixed(1)}` +
        ` A ${rx50.toFixed(2)} ${ry44.toFixed(2)} 0 0 1 ${right.toFixed(1)} ${(y + ry44).toFixed(1)}` +
        ` A ${rx50.toFixed(2)} ${ry56.toFixed(2)} 0 0 1 ${cx.toFixed(1)} ${bottom.toFixed(1)}` +
        ` L ${(x + rx18).toFixed(1)} ${bottom.toFixed(1)}` +
        ` A ${rx18.toFixed(2)} ${ry18.toFixed(2)} 0 0 1 ${x.toFixed(1)} ${(bottom - ry18).toFixed(1)}` +
        ` L ${x.toFixed(1)} ${(y + ry44).toFixed(1)}` +
        ` A ${rx50.toFixed(2)} ${ry44.toFixed(2)} 0 0 1 ${cx.toFixed(1)} ${y.toFixed(1)}`;
      return { enterX: cx, enterY: y, exitX: cx, exitY: bottom, midY: y0 + h0 * 0.5, loopD };
    }

    // Exact CSS border-radius: 46px 14px 46px 14px (TL=46, TR=14, BR=46, BL=14)
    const f = Math.min(1, w0 / 60, h0 / 60);
    const rTL = 46 * f + pad;
    const rTR = 14 * f + pad;
    const rBR = 46 * f + pad;
    const rBL = 14 * f + pad;
    const loopD =
      `M ${cx.toFixed(1)} ${y.toFixed(1)}` +
      ` L ${(right - rTR).toFixed(1)} ${y.toFixed(1)}` +
      ` A ${rTR.toFixed(2)} ${rTR.toFixed(2)} 0 0 1 ${right.toFixed(1)} ${(y + rTR).toFixed(1)}` +
      ` L ${right.toFixed(1)} ${(bottom - rBR).toFixed(1)}` +
      ` A ${rBR.toFixed(2)} ${rBR.toFixed(2)} 0 0 1 ${(right - rBR).toFixed(1)} ${bottom.toFixed(1)}` +
      ` L ${(x + rBL).toFixed(1)} ${bottom.toFixed(1)}` +
      ` A ${rBL.toFixed(2)} ${rBL.toFixed(2)} 0 0 1 ${x.toFixed(1)} ${(bottom - rBL).toFixed(1)}` +
      ` L ${x.toFixed(1)} ${(y + rTL).toFixed(1)}` +
      ` A ${rTL.toFixed(2)} ${rTL.toFixed(2)} 0 0 1 ${(x + rTL).toFixed(1)} ${y.toFixed(1)}` +
      ` L ${cx.toFixed(1)} ${y.toFixed(1)}`;
    return { enterX: cx, enterY: y, exitX: cx, exitY: bottom, midY: y0 + h0 * 0.5, loopD };
  }

  /* 1. Fading-Glow Golden Line (EXACT shader logic from index.html — NO dot!) */
  function initFadingGoldenLine() {
    const main = document.querySelector(".flow-main");
    const svg = document.getElementById("flowGoldSvg");
    const basePath = document.getElementById("flowGoldBase");
    const shineGroup = document.getElementById("flowShineGroup");
    const tipTrail = document.getElementById("flowTipTrail");
    if (!main || !svg || !basePath || !shineGroup || !tipTrail) return;

    const SHINE_LAYERS = [
      { length: 220, width: 11.5, opacity: 0.14, color: "#FFE89A" },
      { length: 165, width: 8.8, opacity: 0.22, color: "#FFF0B8" },
      { length: 118, width: 6.8, opacity: 0.34, color: "#FFF5D1" },
      { length: 78, width: 5.2, opacity: 0.50, color: "#FFFAE6" },
      { length: 44, width: 4.2, opacity: 0.72, color: "#FFFDF5" },
    ];

    function makeLineElements(parent) {
      const base = document.createElementNS(SVG_NS, "path");
      base.setAttribute("class", "gold-wave-base");
      parent.appendChild(base);

      const shines = SHINE_LAYERS.map((cfg) => {
        const p = document.createElementNS(SVG_NS, "path");
        p.setAttribute("class", "shine-segment");
        p.setAttribute("stroke", cfg.color);
        p.setAttribute("stroke-width", String(cfg.width));
        p.setAttribute("stroke-opacity", String(cfg.opacity));
        parent.appendChild(p);
        return { el: p, cfg };
      });

      const tip = document.createElementNS(SVG_NS, "path");
      tip.setAttribute("class", "gold-tip-trail");
      parent.appendChild(tip);

      return { base, shines, tip, totalLen: 0, startY: 0, endY: 0 };
    }

    function applyLineProgress(item, ratio) {
      const len = item.totalLen;
      if (!len) return;
      const r = Math.min(1, Math.max(0, ratio));
      const drawn = len * r;

      if (drawn <= 0.5) {
        item.base.style.strokeDasharray = `0 ${len + 40}`;
        item.base.style.strokeDashoffset = "0";
        item.shines.forEach(({ el }) => {
          el.style.strokeDasharray = `0 ${len + 40}`;
          el.style.strokeDashoffset = "0";
        });
        item.tip.style.strokeDasharray = `0 ${len + 40}`;
        item.tip.style.strokeDashoffset = "0";
        return;
      }

      item.base.style.strokeDasharray = `${len}`;
      item.base.style.strokeDashoffset = `${Math.max(0, len - drawn)}`;

      // Fade glow smoothly once a closed loop completes at 100%
      const glowFade = r >= 0.995 ? 0 : 1;
      item.shines.forEach(({ el, cfg }) => {
        const segLen = Math.min(cfg.length, drawn) * glowFade;
        const startPos = Math.max(0, drawn - segLen);
        el.style.strokeDasharray = `${segLen} ${len + 40}`;
        el.style.strokeDashoffset = `${-startPos}`;
      });

      const tipLen = Math.min(28, drawn) * glowFade;
      const tipStart = Math.max(0, drawn - tipLen);
      item.tip.style.strokeDasharray = `${tipLen} ${len + 40}`;
      item.tip.style.strokeDashoffset = `${-tipStart}`;
    }

    // Dynamic group for multi-segment shape pages (courses & advantages)
    let dynamicGroup = svg.querySelector("#flowDynamicGoldGroup");
    if (!dynamicGroup) {
      dynamicGroup = document.createElementNS(SVG_NS, "g");
      dynamicGroup.setAttribute("id", "flowDynamicGoldGroup");
      svg.appendChild(dynamicGroup);
    }

    // Legacy single-wave shine elements for non-shape pages (students & faq)
    shineGroup.innerHTML = "";
    const waveShineEls = SHINE_LAYERS.map((cfg) => {
      const p = document.createElementNS(SVG_NS, "path");
      p.setAttribute("class", "shine-segment");
      p.setAttribute("stroke", cfg.color);
      p.setAttribute("stroke-width", String(cfg.width));
      p.setAttribute("stroke-opacity", String(cfg.opacity));
      shineGroup.appendChild(p);
      return { el: p, cfg };
    });

    let waveTotalLen = 0;
    let segments = []; // Ordered list of { ...lineObj, startY, endY, isLoop }

    function buildPath() {
      const w = main.clientWidth;
      const h = Math.max(main.scrollHeight, window.innerHeight);
      if (w < 10 || h < 10) return;
      svg.setAttribute("viewBox", `0 0 ${w} ${h}`);

      const shapes = Array.from(main.querySelectorAll(".sp-v1-mold"));
      const mainRect = main.getBoundingClientRect();
      const rule = main.querySelector(".flow-gold-rule");
      const startY = rule
        ? Math.max(32, rule.getBoundingClientRect().bottom - mainRect.top + 10)
        : 48;

      if (shapes.length > 0) {
        // Hide single-wave elements and render clean per-connector + per-shape loops
        basePath.setAttribute("d", "");
        tipTrail.setAttribute("d", "");
        waveShineEls.forEach(({ el }) => el.setAttribute("d", ""));
        waveTotalLen = 0;

        dynamicGroup.innerHTML = "";
        segments = [];

        let curX = w * 0.5;
        let curY = startY;

        shapes.forEach((shape) => {
          const perim = buildShapePerimeter(shape, mainRect);

          // 1) Connector curve from previous anchor to this shape's top-center
          const connMidY = (curY + perim.enterY) * 0.5;
          const connD = `M ${curX.toFixed(1)} ${curY.toFixed(1)} C ${curX.toFixed(1)} ${connMidY.toFixed(1)}, ${perim.enterX.toFixed(1)} ${connMidY.toFixed(1)}, ${perim.enterX.toFixed(1)} ${perim.enterY.toFixed(1)}`;
          const connItem = makeLineElements(dynamicGroup);
          connItem.base.setAttribute("d", connD);
          connItem.tip.setAttribute("d", connD);
          connItem.shines.forEach(({ el }) => el.setAttribute("d", connD));
          connItem.totalLen = connItem.base.getTotalLength();
          connItem.startY = curY;
          connItem.endY = perim.enterY;
          connItem.isLoop = false;
          segments.push(connItem);

          // 2) Full closed 360° perimeter loop hugging the exact shape contour
          const loopItem = makeLineElements(dynamicGroup);
          loopItem.base.setAttribute("d", perim.loopD);
          loopItem.tip.setAttribute("d", perim.loopD);
          loopItem.shines.forEach(({ el }) => el.setAttribute("d", perim.loopD));
          loopItem.totalLen = loopItem.base.getTotalLength();
          loopItem.startY = perim.enterY;
          loopItem.endY = perim.exitY;
          loopItem.isLoop = true;
          segments.push(loopItem);

          curX = perim.exitX;
          curY = perim.exitY;
        });

        // Final exit curve to bottom-center
        const endX = w * 0.5;
        const endY = h - 10;
        const endMidY = (curY + endY) * 0.5;
        const tailD = `M ${curX.toFixed(1)} ${curY.toFixed(1)} C ${curX.toFixed(1)} ${endMidY.toFixed(1)}, ${endX.toFixed(1)} ${endMidY.toFixed(1)}, ${endX.toFixed(1)} ${endY.toFixed(1)}`;
        const tailItem = makeLineElements(dynamicGroup);
        tailItem.base.setAttribute("d", tailD);
        tailItem.tip.setAttribute("d", tailD);
        tailItem.shines.forEach(({ el }) => el.setAttribute("d", tailD));
        tailItem.totalLen = tailItem.base.getTotalLength();
        tailItem.startY = curY;
        tailItem.endY = endY;
        tailItem.isLoop = false;
        segments.push(tailItem);
      } else {
        // Non-shape pages (students & faq): start gracefully below .flow-gold-rule
        dynamicGroup.innerHTML = "";
        segments = [];

        const cx = w * 0.5;
        const amp = Math.min(w * 0.3, 340);
        const spanH = Math.max(300, h - startY - 12);
        const segs = Math.max(4, Math.round(spanH / 540));
        const stepY = spanH / segs;

        let d = `M ${cx.toFixed(1)} ${startY.toFixed(1)}`;
        for (let i = 0; i < segs; i++) {
          const y1 = startY + i * stepY;
          const y2 = startY + (i + 1) * stepY;
          const dir = i % 2 === 0 ? 1 : -1;
          const c1x = cx + dir * amp;
          const c2x = cx - dir * amp * 0.55;
          d += ` C ${c1x.toFixed(1)} ${(y1 + stepY * 0.35).toFixed(1)}, ${c2x.toFixed(1)} ${(y1 + stepY * 0.68).toFixed(1)}, ${cx.toFixed(1)} ${y2.toFixed(1)}`;
        }

        basePath.setAttribute("d", d);
        tipTrail.setAttribute("d", d);
        waveShineEls.forEach(({ el }) => el.setAttribute("d", d));
        waveTotalLen = basePath.getTotalLength();
      }

      updateScroll();
    }

    function updateScroll() {
      const vh = window.innerHeight || 800;
      const scrollY = window.scrollY || window.pageYOffset || 0;
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - vh);

      if (segments.length > 0) {
        // Map drawing frontier to viewport vertical coordinate so every shape in view
        // finishes drawing its full 360° perimeter cleanly as it sits in the viewport!
        const atBottom = scrollY >= maxScroll - 8;
        const frontierY = atBottom ? Infinity : scrollY + vh * 0.88;

        segments.forEach((seg) => {
          if (atBottom) {
            applyLineProgress(seg, 1);
            return;
          }
          if (seg.isLoop) {
            // Complete the full 360° shape outline between top entering lower viewport
            // and the shape reaching comfortable viewing position
            const triggerStart = seg.startY - vh * 0.08;
            const triggerEnd = seg.startY + (seg.endY - seg.startY) * 0.62;
            const span = Math.max(60, triggerEnd - triggerStart);
            const ratio = (frontierY - triggerStart) / span;
            applyLineProgress(seg, ratio);
          } else {
            const span = Math.max(40, seg.endY - seg.startY);
            const ratio = (frontierY - seg.startY) / span;
            applyLineProgress(seg, ratio);
          }
        });
        return;
      }

      if (!waveTotalLen) return;
      const ratio = Math.min(1, Math.max(0.04, scrollY / maxScroll));
      const drawn = waveTotalLen * ratio;

      basePath.style.strokeDasharray = `${waveTotalLen}`;
      basePath.style.strokeDashoffset = `${Math.max(0, waveTotalLen - drawn)}`;

      waveShineEls.forEach(({ el, cfg }) => {
        const segLen = Math.min(cfg.length, drawn);
        const startPos = Math.max(0, drawn - segLen);
        el.style.strokeDasharray = `${segLen} ${waveTotalLen + 40}`;
        el.style.strokeDashoffset = `${-startPos}`;
      });

      const tipLen = Math.min(28, drawn);
      const tipStart = Math.max(0, drawn - tipLen);
      tipTrail.style.strokeDasharray = `${tipLen} ${waveTotalLen + 40}`;
      tipTrail.style.strokeDashoffset = `${-tipStart}`;
    }

    let scrollRafId = null;
    function onScroll() {
      if (scrollRafId) return;
      scrollRafId = window.requestAnimationFrame(() => {
        updateScroll();
        scrollRafId = null;
      });
    }

    let rebuildRafId = null;
    function scheduleRebuild() {
      if (rebuildRafId) return;
      rebuildRafId = window.requestAnimationFrame(() => {
        rebuildRafId = null;
        buildPath();
      });
    }

    buildPath();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", scheduleRebuild, { passive: true });
    window.addEventListener("load", scheduleRebuild);
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(scheduleRebuild);
    }
    if ("ResizeObserver" in window) {
      const ro = new ResizeObserver(scheduleRebuild);
      ro.observe(main);
    }
  }

  /* 2. Instant Section Jump (ignores scroll animation completely) */
  function initInstantNavJumps() {
    const navBtns = Array.from(document.querySelectorAll("[data-instant-jump]"));
    if (!navBtns.length) return;

    function getNavOffset() {
      const nav = document.getElementById("siteNavbar") || document.querySelector(".site-navbar");
      return nav ? Math.round(nav.getBoundingClientRect().height + 16) : 74;
    }

    navBtns.forEach((btn) => {
      btn.addEventListener("click", (e) => {
        const sel = btn.getAttribute("data-instant-jump");
        if (!sel) return;
        e.preventDefault();
        if (sel === "#top") {
          window.scrollTo({ top: 0, behavior: "instant" });
        } else {
          const el = document.querySelector(sel);
          if (el) {
            const y = Math.max(0, el.getBoundingClientRect().top + window.scrollY - getNavOffset());
            window.scrollTo({ top: y, behavior: "instant" });
          }
        }
        const topBtns = document.querySelectorAll(".navbar-links [data-instant-jump]");
        topBtns.forEach((b) => b.classList.toggle("active", b.getAttribute("data-instant-jump") === sel));
      });
    });

    const topNavBtns = Array.from(document.querySelectorAll(".navbar-links [data-instant-jump]"));
    const targets = topNavBtns
      .map((btn) => ({ btn, sel: btn.getAttribute("data-instant-jump") }))
      .filter((x) => x.sel && x.sel !== "#top");

    window.addEventListener(
      "scroll",
      () => {
        const y = window.scrollY + getNavOffset() + 60;
        let activeBtn = topNavBtns[0];
        targets.forEach(({ btn, sel }) => {
          const el = document.querySelector(sel);
          if (el && el.offsetTop <= y) {
            activeBtn = btn;
          }
        });
        topNavBtns.forEach((b) => b.classList.toggle("active", b === activeBtn));
      },
      { passive: true }
    );
  }

  /* 3. Student Gallery Lightbox & Multi-AI View Switcher */
  function initGalleryInteractions() {
    document.querySelectorAll("[data-ai-swap-target]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const card = btn.closest(".student-work-card");
        const newSrc = btn.getAttribute("data-ai-src");
        const newAlt = btn.getAttribute("data-ai-alt");
        const newLabel = btn.getAttribute("data-ai-label");
        if (!card || !newSrc) return;

        card
          .querySelectorAll("[data-ai-swap-target]")
          .forEach((b) => b.classList.toggle("is-active", b === btn));
        const aiImg = card.querySelector("[data-ai-main-img]");
        const aiBadge = card.querySelector("[data-ai-badge]");
        if (aiImg) {
          aiImg.src = newSrc;
          if (newAlt) aiImg.alt = newAlt;
        }
        if (aiBadge && newLabel) aiBadge.textContent = newLabel;
      });
    });

    const lb = document.getElementById("spLightbox");
    const lbImg = document.getElementById("spLightboxImg");
    const lbTitle = document.getElementById("spLightboxTitle");
    const lbDesc = document.getElementById("spLightboxDesc");
    const lbClose = document.getElementById("spLightboxClose");
    if (!lb || !lbImg) return;

    function closeLb() {
      lb.classList.remove("is-open");
      lb.setAttribute("aria-hidden", "true");
    }

    document.querySelectorAll("[data-zoom-pane]").forEach((pane) => {
      pane.addEventListener("click", () => {
        const img = pane.querySelector("img");
        if (!img) return;
        lbImg.src = img.src;
        lbImg.alt = img.alt;
        if (lbTitle) lbTitle.textContent = pane.getAttribute("data-zoom-title") || img.alt;
        if (lbDesc) lbDesc.textContent = pane.getAttribute("data-zoom-desc") || "";
        lb.classList.add("is-open");
        lb.setAttribute("aria-hidden", "false");
      });
    });

    if (lbClose) lbClose.addEventListener("click", closeLb);
    lb.addEventListener("click", (e) => {
      if (e.target === lb) closeLb();
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && lb.classList.contains("is-open")) closeLb();
    });
  }

  function boot() {
    initFadingGoldenLine();
    initInstantNavJumps();
    initGalleryInteractions();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
