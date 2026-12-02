/* ==========================================================================
   MODESHAHR — Arcane 24fps Cinematic Runway Engine (v6 — Lag-Free Optimized)
   - Zero-Allocation 3D Near-Plane Clipping (Sutherland-Hodgman)
   - Pre-Computed Architectural Hall & Side-Wall Arched Niches (Zero Frame GC)
   - Pre-Baked Offscreen Radial Glow & Shadow Textures (Zero Radial Gradients/Frame)
   - Adaptive DPR & Smooth C² Camera Rig for Locked 60fps Transitions
   - Interactive Mouse Hover (Desktop) & Horizontal Finger Drag (Touch) 3D Orbit
   ========================================================================== */
(function () {
  'use strict';

  const canvas = document.getElementById('runwayCanvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d', { alpha: false, desynchronized: true }) || canvas.getContext('2d', { alpha: false });
  if (!ctx) return;

  const siteNavbar = document.getElementById('siteNavbar');
  const navStepBadge = document.getElementById('navStepBadge');
  const navButtons = Array.from(document.querySelectorAll('.nav-step-btn[data-jump-step]'));
  const stepDots = Array.from(document.querySelectorAll('.step-dot[data-jump-step]'));
  const jumpButtons = Array.from(document.querySelectorAll('[data-jump-step]'));
  const stageIntroOverlay = document.getElementById('stageIntroOverlay');
  const stageScrollCue = document.getElementById('stageScrollCue');
  const garmentBlurWidget = document.getElementById('garmentBlurWidget');
  const garmentBlurTrigger = document.getElementById('garmentBlurTrigger');
  const garmentPanelCode = document.getElementById('garmentPanelCode');
  const garmentPanelClose = document.getElementById('garmentPanelClose');
  const garmentDetailItems = Array.from(document.querySelectorAll('[data-look-detail]'));
  const siteFooter = document.getElementById('siteFooter');
  const footerBackTopBtn = document.getElementById('footerBackTopBtn');

  // --------------------------------------------------------------------------
  // 1. Model Catalog (4 Arcane 24fps Animated Models)
  // --------------------------------------------------------------------------
  const MODELS = [
    {
      index: 0,
      code: 'LOOK 01 / 04',
      walkSheetSrc: 'assets/runway/model_1_walk24.webp',
      toPoseSheetSrc: 'assets/runway/model_1_topose12.webp',
      poseHiSrc: 'assets/runway/model_1_pose.webp',
      backSheetSrc: 'assets/runway/model_1_back12.webp',
      walkSheet: null, toPoseSheet: null, poseHi: null, backSheet: null,
      poseShiftX: 0.014, poseTilt: -0.010
    },
    {
      index: 1,
      code: 'LOOK 02 / 04',
      walkSheetSrc: 'assets/runway/model_2_walk24.webp',
      toPoseSheetSrc: 'assets/runway/model_2_topose12.webp',
      poseHiSrc: 'assets/runway/model_2_pose.webp',
      backSheetSrc: 'assets/runway/model_2_back12.webp',
      walkSheet: null, toPoseSheet: null, poseHi: null, backSheet: null,
      poseShiftX: -0.018, poseTilt: 0.012
    },
    {
      index: 2,
      code: 'LOOK 03 / 04',
      walkSheetSrc: 'assets/runway/model_3_walk24.webp',
      toPoseSheetSrc: 'assets/runway/model_3_topose12.webp',
      poseHiSrc: 'assets/runway/model_3_pose.webp',
      backSheetSrc: 'assets/runway/model_3_back12.webp',
      walkSheet: null, toPoseSheet: null, poseHi: null, backSheet: null,
      poseShiftX: 0.016, poseTilt: -0.008
    },
    {
      index: 3,
      code: 'LOOK 04 / 04',
      walkSheetSrc: 'assets/runway/model_4_walk24.webp',
      toPoseSheetSrc: 'assets/runway/model_4_topose12.webp',
      poseHiSrc: 'assets/runway/model_4_pose.webp',
      backSheetSrc: 'assets/runway/model_4_back12.webp',
      walkSheet: null, toPoseSheet: null, poseHi: null, backSheet: null,
      poseShiftX: -0.016, poseTilt: 0.010
    }
  ];

  // --------------------------------------------------------------------------
  // 2. Architectural & Choreography Constants
  // --------------------------------------------------------------------------
  const MAX_STEP = 6;
  const NEAR_Z = 0.16;
  const WHEEL_QUIET_MS = 150;
  const WHEEL_THRESHOLD = 28;
  const TOUCH_THRESHOLD = 30;
  const SETTLE_LOCK_MS = 200;
  const REDUCED_MOTION = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const BG_COLOR = '#101415';
  const RUNWAY_HALF_W = 1.72;
  const RUNWAY_LEN = 11.4;
  const RUNWAY_H = 0.46;
  const HALL_HALF_W = 6.9;
  const HALL_H = 6.4;
  const MODEL_HEIGHT = 1.78;
  const ARCH_Z = 0.0;
  const ARCH_DEPTH = 2.6;
  const READY_Z = 1.45;
  const POSE_Z = 9.3;
  const EXIT_Z = 0.35;
  const EXIT_LANE_X = -0.82;
  const ENTER_LANE_X = 0.56;

  const STEP_DURATIONS = {
    '0->1': 1700, '1->0': 1250,
    '1->2': 2250, '2->1': 1300,
    '2->3': 2450, '3->2': 1500,
    '3->4': 2450, '4->3': 1500,
    '4->5': 2450, '5->4': 1500,
    '5->6': 1700, '6->5': 1300
  };

  // Atmospheric dust motes inside cinema spotlight beam
  const DUST_MOTES = [];
  for (let i = 0; i < 24; i++) {
    const s1 = Math.sin(i * 12.9898) * 43758.5453;
    const s2 = Math.sin(i * 78.233) * 19283.123;
    const r1 = s1 - Math.floor(s1);
    const r2 = s2 - Math.floor(s2);
    DUST_MOTES.push({
      xNorm: (r1 - 0.5) * 0.56,
      yNorm: r2,
      depth: 0.4 + (i % 4) * 0.25,
      speed: 0.011 + (i % 5) * 0.0045,
      size: 1.0 + (i % 3) * 0.65,
      phase: r1 * Math.PI * 2
    });
  }

  // --------------------------------------------------------------------------
  // 3. Pre-Baked Offscreen Textures (Eliminates Per-Frame Radial Gradients!)
  // --------------------------------------------------------------------------
  function bakeRadialTexture(size, stops, scaleY) {
    const c = document.createElement('canvas');
    c.width = size;
    c.height = Math.round(size * (scaleY || 1));
    const gctx = c.getContext('2d');
    const r = size * 0.5;
    gctx.save();
    gctx.translate(r, c.height * 0.5);
    if (scaleY && scaleY !== 1) gctx.scale(1, scaleY);
    const grad = gctx.createRadialGradient(0, 0, r * 0.04, 0, 0, r);
    for (let i = 0; i < stops.length; i++) grad.addColorStop(stops[i][0], stops[i][1]);
    gctx.fillStyle = grad;
    gctx.beginPath();
    gctx.arc(0, 0, r, 0, Math.PI * 2);
    gctx.fill();
    gctx.restore();
    return c;
  }

  const TEX_ARCH_GLOW = bakeRadialTexture(256, [
    [0.00, 'rgba(36, 152, 148, 0.55)'],
    [0.45, 'rgba(24, 90, 89, 0.34)'],
    [0.80, 'rgba(212, 175, 55, 0.09)'],
    [1.00, 'rgba(16, 20, 21, 0)']
  ]);

  const TEX_SPOT_BEAM = bakeRadialTexture(256, [
    [0.00, 'rgba(250, 240, 214, 0.38)'],
    [0.52, 'rgba(232, 218, 190, 0.14)'],
    [1.00, 'rgba(16, 20, 21, 0)']
  ]);

  const TEX_SPOT_HALO = bakeRadialTexture(256, [
    [0.00, 'rgba(252, 240, 210, 0.28)'],
    [0.45, 'rgba(24, 98, 96, 0.15)'],
    [1.00, 'rgba(16, 20, 21, 0)']
  ]);

  const TEX_SHADOW = bakeRadialTexture(128, [
    [0.00, 'rgba(0, 0, 0, 0.68)'],
    [0.55, 'rgba(0, 0, 0, 0.30)'],
    [1.00, 'rgba(0, 0, 0, 0)']
  ], 0.35);

  // --------------------------------------------------------------------------
  // 4. Pre-Computed Static 3D Geometry (Zero Allocations Inside Render Loop!)
  // --------------------------------------------------------------------------
  function buildFibonacciGoldenRoots() {
    const arcs = [];
    const baseHW = 2.38, baseSH = 2.32, baseAR = 2.12;
    const ringCount = 8, spacing = 0.46, steps = 56;
    const maxX = HALL_HALF_W - 0.14, maxY = HALL_H - 0.14;

    for (let k = 1; k <= ringCount; k++) {
      const offset = k * spacing;
      const hw = baseHW + offset;
      const ar = baseAR + offset;
      const leftPts = [];
      const rightPts = [];

      if (hw <= maxX) {
        for (let i = 0; i <= 8; i++) leftPts.push([-hw, (i / 8) * baseSH]);
      }
      for (let i = 1; i <= steps / 2; i++) {
        const a = Math.PI - (i / (steps / 2)) * (Math.PI * 0.5);
        const x = Math.cos(a) * hw;
        const y = baseSH + Math.sin(a) * ar;
        if (Math.abs(x) <= maxX && y <= maxY) leftPts.push([x, y]);
      }

      if (hw <= maxX) {
        for (let i = 0; i <= 8; i++) rightPts.push([hw, (i / 8) * baseSH]);
      }
      for (let i = 1; i <= steps / 2; i++) {
        const a = (i / (steps / 2)) * (Math.PI * 0.5);
        const x = Math.cos(a) * hw;
        const y = baseSH + Math.sin(a) * ar;
        if (Math.abs(x) <= maxX && y <= maxY) rightPts.push([x, y]);
      }

      const t0 = (k - 1) * 0.08;
      const t1 = Math.min(1.0, t0 + 0.52);
      const lw = Math.max(1.25, 2.35 - (k - 1) * 0.14);
      const alpha = Math.max(0.34, 0.88 - (k - 1) * 0.07);

      if (leftPts.length >= 2) arcs.push({ pts: leftPts, t0: t0, t1: t1, lineWidth: lw, alpha: alpha });
      if (rightPts.length >= 2) arcs.push({ pts: rightPts, t0: t0, t1: t1, lineWidth: lw, alpha: alpha });
    }
    return arcs;
  }

  const FIBONACCI_ROOTS = buildFibonacciGoldenRoots();

  function archProfilePoints(halfW, straightH, archR, steps) {
    const pts = [[-halfW, 0], [-halfW, straightH]];
    for (let i = 1; i < steps; i++) {
      const a = Math.PI - (i / steps) * Math.PI;
      pts.push([Math.cos(a) * halfW, straightH + Math.sin(a) * archR]);
    }
    pts.push([halfW, straightH], [halfW, 0]);
    return pts;
  }

  const ARCH_LAYERS = [
    { hw: 2.38, sh: 2.32, ar: 2.12, zFront: 0.00, zBack: -0.60, face: '#1E2528', reveal: '#161C1E', stroke: 'rgba(212, 175, 55, 0.36)', lw: 1.1 },
    { hw: 2.14, sh: 2.24, ar: 1.90, zFront: -0.60, zBack: -1.24, face: '#192023', reveal: '#13181A', stroke: 'rgba(212, 175, 55, 0.28)', lw: 1.1 },
    { hw: 1.90, sh: 2.14, ar: 1.68, zFront: -1.24, zBack: -1.94, face: '#151D1F', reveal: '#0E1517', stroke: 'rgba(24, 118, 116, 0.55)', lw: 1.1 },
    { hw: 1.66, sh: 2.04, ar: 1.46, zFront: -1.94, zBack: -ARCH_DEPTH, face: '#134645', reveal: '#0B2E2E', stroke: 'rgba(246, 229, 155, 0.65)', lw: 1.8 }
  ];

  // Pre-build every quad of the 3D deep arch once at startup!
  const ARCH_PROFILES = ARCH_LAYERS.map(function (L) { return archProfilePoints(L.hw, L.sh, L.ar, 18); });
  const DEEP_INNER_ARCH_PTS = ARCH_PROFILES[3].map(function (p) { return [p[0], p[1], -ARCH_DEPTH]; });
  const ARCH_BAKED_LAYERS = ARCH_LAYERS.map(function (L, i) {
    const prof = ARCH_PROFILES[i];
    const floorQuad = [[-L.hw, 0, L.zBack], [L.hw, 0, L.zBack], [L.hw, 0, L.zFront], [-L.hw, 0, L.zFront]];
    const revealQuads = [];
    for (let k = 0; k < prof.length - 1; k++) {
      const a = prof[k], b = prof[k + 1];
      const midY = (a[1] + b[1]) * 0.5;
      revealQuads.push({
        pts: [[a[0], a[1], L.zFront], [b[0], b[1], L.zFront], [b[0], b[1], L.zBack], [a[0], a[1], L.zBack]],
        fill: midY > L.sh ? L.face : L.reveal
      });
    }
    const faceQuads = [];
    if (i > 0) {
      const outer = ARCH_LAYERS[i - 1];
      const outerProf = ARCH_PROFILES[i - 1];
      for (let k = 0; k < prof.length - 1; k++) {
        faceQuads.push([
          [outerProf[k][0], outerProf[k][1], L.zFront], [outerProf[k + 1][0], outerProf[k + 1][1], L.zFront],
          [prof[k + 1][0], prof[k + 1][1], L.zFront], [prof[k][0], prof[k][1], L.zFront]
        ]);
      }
      return { L: L, prof: prof, floorQuad: floorQuad, revealQuads: revealQuads, faceQuads: faceQuads, faceColor: outer.face };
    }
    return { L: L, prof: prof, floorQuad: floorQuad, revealQuads: revealQuads, faceQuads: faceQuads, faceColor: null };
  });

  // Pre-build all static hall geometry & side-wall niches once!
  const HALL_FLOOR_QUAD = [[-HALL_HALF_W, -RUNWAY_H, ARCH_Z], [HALL_HALF_W, -RUNWAY_H, ARCH_Z], [HALL_HALF_W, -RUNWAY_H, 18.0], [-HALL_HALF_W, -RUNWAY_H, 18.0]];
  const HALL_FLOOR_LINES = [];
  for (let z = 1.8; z <= 14.4; z += 1.8) HALL_FLOOR_LINES.push([[-HALL_HALF_W, -RUNWAY_H, z], [HALL_HALF_W, -RUNWAY_H, z]]);

  const HALL_CEIL_QUAD = [[-HALL_HALF_W, HALL_H, ARCH_Z], [HALL_HALF_W, HALL_H, ARCH_Z], [HALL_HALF_W, HALL_H, 18.0], [-HALL_HALF_W, HALL_H, 18.0]];
  const HALL_CEIL_BAYS = [];
  for (let z = 2.2; z <= 10.2; z += 2.6) {
    HALL_CEIL_BAYS.push([[-1.35, HALL_H - 0.02, z - 0.14], [1.35, HALL_H - 0.02, z - 0.14], [1.35, HALL_H - 0.02, z + 0.14], [-1.35, HALL_H - 0.02, z + 0.14]]);
  }

  const HALL_SIDE_WALLS = [-1, 1].map(function (side) {
    const wx = side * HALL_HALF_W;
    const niches = [];
    const pilasters = [];
    for (let i = 0; i < 5; i++) {
      const zCenter = 2.1 + i * 2.35;
      const halfZ = 0.72;
      const outer = [[wx, 0.05, zCenter - halfZ], [wx, 3.1, zCenter - halfZ]];
      const inner = [[wx, 0.14, zCenter - halfZ * 0.8], [wx, 3.0, zCenter - halfZ * 0.8]];
      for (let k = 1; k < 10; k++) {
        const a = Math.PI - (k / 10) * Math.PI;
        outer.push([wx, 3.1 + Math.sin(a) * 0.78, zCenter + Math.cos(a) * halfZ]);
        inner.push([wx, 3.0 + Math.sin(a) * 0.62, zCenter + Math.cos(a) * halfZ * 0.8]);
      }
      outer.push([wx, 3.1, zCenter + halfZ], [wx, 0.05, zCenter + halfZ]);
      inner.push([wx, 3.0, zCenter + halfZ * 0.8], [wx, 0.14, zCenter + halfZ * 0.8]);
      niches.push({ outer: outer, inner: inner });
      const pz = zCenter + 1.18;
      pilasters.push([[wx, -RUNWAY_H, pz], [wx, 5.2, pz]]);
    }
    return {
      wallQuad: [[wx, -RUNWAY_H, ARCH_Z], [wx, HALL_H, ARCH_Z], [wx, HALL_H, 18.0], [wx, -RUNWAY_H, 18.0]],
      wallColor: side < 0 ? '#111618' : '#141B1D',
      cornice: [[wx, 5.2, ARCH_Z], [wx, 5.2, 16.5]],
      baseboard: [[wx, -RUNWAY_H + 0.04, ARCH_Z], [wx, -RUNWAY_H + 0.04, 16.5]],
      niches: niches,
      pilasters: pilasters
    };
  });

  const BACK_WALL_QUADS = [
    [[-HALL_HALF_W, -RUNWAY_H, ARCH_Z], [-2.38, -RUNWAY_H, ARCH_Z], [-2.38, HALL_H, ARCH_Z], [-HALL_HALF_W, HALL_H, ARCH_Z]],
    [[2.38, -RUNWAY_H, ARCH_Z], [HALL_HALF_W, -RUNWAY_H, ARCH_Z], [HALL_HALF_W, HALL_H, ARCH_Z], [2.38, HALL_H, ARCH_Z]],
    [[-2.38, 2.32, ARCH_Z], [2.38, 2.32, ARCH_Z], [2.38, HALL_H, ARCH_Z], [-2.38, HALL_H, ARCH_Z]]
  ];

  const CATWALK_LEFT = [[-RUNWAY_HALF_W, -RUNWAY_H, ARCH_Z], [-RUNWAY_HALF_W, 0, ARCH_Z], [-RUNWAY_HALF_W, 0, RUNWAY_LEN], [-RUNWAY_HALF_W, -RUNWAY_H, RUNWAY_LEN]];
  const CATWALK_RIGHT = [[RUNWAY_HALF_W, -RUNWAY_H, ARCH_Z], [RUNWAY_HALF_W, 0, ARCH_Z], [RUNWAY_HALF_W, 0, RUNWAY_LEN], [RUNWAY_HALF_W, -RUNWAY_H, RUNWAY_LEN]];
  const CATWALK_FRONT = [[-RUNWAY_HALF_W, -RUNWAY_H, RUNWAY_LEN], [RUNWAY_HALF_W, -RUNWAY_H, RUNWAY_LEN], [RUNWAY_HALF_W, 0, RUNWAY_LEN], [-RUNWAY_HALF_W, 0, RUNWAY_LEN]];
  const CATWALK_TOP = [[-RUNWAY_HALF_W, 0, ARCH_Z], [RUNWAY_HALF_W, 0, ARCH_Z], [RUNWAY_HALF_W, 0, RUNWAY_LEN], [-RUNWAY_HALF_W, 0, RUNWAY_LEN]];
  const CATWALK_SHEEN = [[-RUNWAY_HALF_W + 0.14, 0.005, ARCH_Z + 0.06], [RUNWAY_HALF_W - 0.14, 0.005, ARCH_Z + 0.06], [RUNWAY_HALF_W - 0.14, 0.005, RUNWAY_LEN - 0.14], [-RUNWAY_HALF_W + 0.14, 0.005, RUNWAY_LEN - 0.14]];
  const CATWALK_SEAMS = [];
  for (let z = 1.9; z < RUNWAY_LEN; z += 1.9) CATWALK_SEAMS.push([[-RUNWAY_HALF_W + 0.12, 0.002, z], [RUNWAY_HALF_W - 0.12, 0.002, z]]);
  const GE = RUNWAY_HALF_W - 0.12;
  const CATWALK_GOLD_STRIPS = [
    [[-GE, 0.004, ARCH_Z + 0.05], [-GE, 0.004, RUNWAY_LEN - 0.12]],
    [[GE, 0.004, ARCH_Z + 0.05], [GE, 0.004, RUNWAY_LEN - 0.12]],
    [[-GE, 0.004, RUNWAY_LEN - 0.12], [GE, 0.004, RUNWAY_LEN - 0.12]]
  ];
  const CATWALK_COVE_LINES = [
    [[-RUNWAY_HALF_W, -RUNWAY_H + 0.03, ARCH_Z + 0.1], [-RUNWAY_HALF_W, -RUNWAY_H + 0.03, RUNWAY_LEN]],
    [[RUNWAY_HALF_W, -RUNWAY_H + 0.03, ARCH_Z + 0.1], [RUNWAY_HALF_W, -RUNWAY_H + 0.03, RUNWAY_LEN]]
  ];

  // --------------------------------------------------------------------------
  // 5. Runtime State (Timeline + Mouse Hover / Touch-Drag 3D Orbit)
  // --------------------------------------------------------------------------
  let viewW = 1280, viewH = 800, dpr = 1;
  let currentPos = 0;
  let targetStep = 0;
  let anim = null;
  let rafId = null;
  let lastFrameTime = 0;
  let idleClock = 0;
  let infoExpanded = false;

  const orbit = {
    targetX: 0,
    targetY: 0,
    currX: 0,
    currY: 0
  };

  function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function smoothstep(e0, e1, x) {
    const t = clamp((x - e0) / (e1 - e0), 0, 1);
    return t * t * (3 - 2 * t);
  }
  function smootherstep(t) {
    const x = clamp(t, 0, 1);
    return x * x * x * (x * (x * 6 - 15) + 10);
  }
  function easeInOutSine(t) {
    const x = clamp(t, 0, 1);
    return -(Math.cos(Math.PI * x) - 1) * 0.5;
  }

  function getSpotlightFocus(pos) {
    if (pos < 1.56 || pos > 5.42) return 0;
    let best = 0;
    for (let s = 2; s <= 5; s++) {
      const w = 1 - smoothstep(0.0, 0.42, Math.abs(pos - s));
      if (w > best) best = w;
    }
    return best;
  }

  // --------------------------------------------------------------------------
  // 6. Zero-Allocation 3D Camera & Sutherland-Hodgman Near-Plane Clipping
  // --------------------------------------------------------------------------
  const _camX = new Float64Array(32);
  const _camY = new Float64Array(32);
  const _camZ = new Float64Array(32);
  const _clipX = new Float64Array(32);
  const _clipY = new Float64Array(32);
  const _clipZ = new Float64Array(32);

  function buildCamera(pos, target, fovDeg, aspect) {
    let fx = target.x - pos.x;
    let fy = target.y - pos.y;
    let fz = target.z - pos.z;
    const fLen = Math.hypot(fx, fy, fz) || 1;
    fx /= fLen; fy /= fLen; fz /= fLen;

    let rx = -fz;
    let rz = fx;
    const rLen = Math.hypot(rx, rz) || 1;
    rx /= rLen; rz /= rLen;

    const ux = -rz * fy;
    const uy = rz * fx - rx * fz;
    const uz = rx * fy;

    const adaptiveFov = aspect < 0.78 ? fovDeg + (0.78 - aspect) * 22 : fovDeg;
    const focal = (viewH * 0.5) / Math.tan((adaptiveFov * Math.PI) / 360);

    return {
      pos: pos,
      target: target,
      fx: fx, fy: fy, fz: fz,
      rx: rx, rz: rz,
      ux: ux, uy: uy, uz: uz,
      focal: focal,
      cx: viewW * 0.5,
      cy: viewH * 0.52
    };
  }

  function project(cam, x, y, z) {
    const dx = x - cam.pos.x;
    const dy = y - cam.pos.y;
    const dz = z - cam.pos.z;
    const cz = dx * cam.fx + dy * cam.fy + dz * cam.fz;
    if (cz <= NEAR_Z) return null;
    const cx = dx * cam.rx + dz * cam.rz;
    const cy = dx * cam.ux + dy * cam.uy + dz * cam.uz;
    const scale = cam.focal / cz;
    return { x: cam.cx + cx * scale, y: cam.cy - cy * scale, z: cz, scale: scale };
  }

  function drawPoly3D(cam, pts, fillStyle, strokeStyle, lineWidth) {
    const n = pts.length;
    if (n < 3) return false;

    const px = cam.pos.x, py = cam.pos.y, pz = cam.pos.z;
    const fx = cam.fx, fy = cam.fy, fz = cam.fz;
    const rx = cam.rx, rz = cam.rz;
    const ux = cam.ux, uy = cam.uy, uz = cam.uz;

    let anyIn = false;
    let allIn = true;
    for (let i = 0; i < n; i++) {
      const pt = pts[i];
      const dx = pt[0] - px, dy = pt[1] - py, dz = pt[2] - pz;
      const cz = dx * fx + dy * fy + dz * fz;
      _camX[i] = dx * rx + dz * rz;
      _camY[i] = dx * ux + dy * uy + dz * uz;
      _camZ[i] = cz;
      if (cz >= NEAR_Z) anyIn = true;
      else allIn = false;
    }
    if (!anyIn) return false;

    let outLen = n;
    let srcX = _camX, srcY = _camY, srcZ = _camZ;

    if (!allIn) {
      outLen = 0;
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n;
        const az = _camZ[i], bz = _camZ[j];
        const aIn = az >= NEAR_Z;
        const bIn = bz >= NEAR_Z;
        if (aIn && bIn) {
          _clipX[outLen] = _camX[j];
          _clipY[outLen] = _camY[j];
          _clipZ[outLen] = bz;
          outLen++;
        } else if (aIn && !bIn) {
          const t = (NEAR_Z - az) / (bz - az);
          _clipX[outLen] = _camX[i] + (_camX[j] - _camX[i]) * t;
          _clipY[outLen] = _camY[i] + (_camY[j] - _camY[i]) * t;
          _clipZ[outLen] = NEAR_Z;
          outLen++;
        } else if (!aIn && bIn) {
          const t = (NEAR_Z - az) / (bz - az);
          _clipX[outLen] = _camX[i] + (_camX[j] - _camX[i]) * t;
          _clipY[outLen] = _camY[i] + (_camY[j] - _camY[i]) * t;
          _clipZ[outLen] = NEAR_Z;
          outLen++;
          _clipX[outLen] = _camX[j];
          _clipY[outLen] = _camY[j];
          _clipZ[outLen] = bz;
          outLen++;
        }
      }
      if (outLen < 3) return false;
      srcX = _clipX; srcY = _clipY; srcZ = _clipZ;
    }

    const focal = cam.focal, cx = cam.cx, cy = cam.cy;
    ctx.beginPath();
    const s0 = focal / srcZ[0];
    ctx.moveTo(cx + srcX[0] * s0, cy - srcY[0] * s0);
    for (let i = 1; i < outLen; i++) {
      const si = focal / srcZ[i];
      ctx.lineTo(cx + srcX[i] * si, cy - srcY[i] * si);
    }
    ctx.closePath();
    if (fillStyle) { ctx.fillStyle = fillStyle; ctx.fill(); }
    if (strokeStyle) { ctx.strokeStyle = strokeStyle; ctx.lineWidth = lineWidth || 1; ctx.stroke(); }
    return true;
  }

  function addLine3DToPath(cam, a, b) {
    const px = cam.pos.x, py = cam.pos.y, pz = cam.pos.z;
    const dax = a[0] - px, day = a[1] - py, daz = a[2] - pz;
    const dbx = b[0] - px, dby = b[1] - py, dbz = b[2] - pz;

    let ax = dax * cam.rx + daz * cam.rz;
    let ay = dax * cam.ux + day * cam.uy + daz * cam.uz;
    let az = dax * cam.fx + day * cam.fy + daz * cam.fz;

    let bx = dbx * cam.rx + dbz * cam.rz;
    let by = dbx * cam.ux + dby * cam.uy + dbz * cam.uz;
    let bz = dbx * cam.fx + dby * cam.fy + dbz * cam.fz;

    if (az < NEAR_Z && bz < NEAR_Z) return;
    if (az < NEAR_Z) {
      const t = (NEAR_Z - az) / (bz - az);
      ax += (bx - ax) * t; ay += (by - ay) * t; az = NEAR_Z;
    } else if (bz < NEAR_Z) {
      const t = (NEAR_Z - bz) / (az - bz);
      bx += (ax - bx) * t; by += (ay - by) * t; bz = NEAR_Z;
    }
    const sa = cam.focal / az;
    const sb = cam.focal / bz;
    ctx.moveTo(cam.cx + ax * sa, cam.cy - ay * sa);
    ctx.lineTo(cam.cx + bx * sb, cam.cy - by * sb);
  }

  function drawLineBatch3D(cam, lines, strokeStyle, lineWidth) {
    ctx.beginPath();
    for (let i = 0; i < lines.length; i++) addLine3DToPath(cam, lines[i][0], lines[i][1]);
    ctx.strokeStyle = strokeStyle;
    ctx.lineWidth = lineWidth || 1;
    ctx.stroke();
  }

  // --------------------------------------------------------------------------
  // 7. Smooth C² Camera Rig (Mouse Hover & Horizontal Finger Drag 3D Orbit)
  // --------------------------------------------------------------------------
  function evaluateCamera(pos) {
    const p = clamp(pos, 0, MAX_STEP);
    const aspect = viewW / Math.max(1, viewH);
    const portraitPull = aspect < 0.78 ? (0.78 - aspect) * 1.45 : 0;

    const overheadPos  = { x: 0.0,  y: 11.4 + portraitPull * 1.15, z: 10.7 + portraitPull * 0.6 };
    const overheadLook = { x: 0.0,  y: 0.0,  z: 5.2 };

    const audiencePos  = { x: 2.05, y: 1.42, z: 14.25 + portraitPull };
    const audienceLook = { x: 0.0,  y: 1.02, z: 4.95 };

    const poseCamZ     = 11.45 + portraitPull * 0.72;
    const poseCamY     = 0.76;
    const poseLookY    = 1.18;
    const poseFov      = 35;

    let camPos, camLook, fov = 40;

    if (p <= 1) {
      const t = smootherstep(p);
      const s = Math.sin(t * Math.PI);
      const arc = s * s;
      camPos = {
        x: lerp(overheadPos.x, audiencePos.x, t) + arc * 2.85,
        y: lerp(overheadPos.y, audiencePos.y, t),
        z: lerp(overheadPos.z, audiencePos.z, t) + arc * 1.05
      };
      camLook = {
        x: 0,
        y: lerp(overheadLook.y, audienceLook.y, t),
        z: lerp(overheadLook.z, audienceLook.z, t)
      };
      fov = lerp(44, 40, t);
    } else if (p <= 2) {
      const t = smootherstep(p - 1);
      const zt = Math.pow(t, 1.35);
      camPos = {
        x: lerp(audiencePos.x, 0.36, t),
        y: lerp(audiencePos.y, poseCamY, zt),
        z: lerp(audiencePos.z, poseCamZ, zt)
      };
      camLook = {
        x: 0,
        y: lerp(audienceLook.y, poseLookY, zt),
        z: lerp(audienceLook.z, POSE_Z, t)
      };
      fov = lerp(40, poseFov, zt);
    } else if (p <= 5) {
      const seg = Math.min(4, Math.floor(p));
      const local = p - seg;
      const xAnchors = [0.36, -0.36, 0.34, -0.34];
      const idxA = clamp(seg - 2, 0, 3);
      const idxB = clamp(idxA + 1, 0, 3);

      const s = Math.sin(local * Math.PI);
      const pull = s * s;
      const t = smootherstep(local);

      const midX = (idxA % 2 === 0) ? -1.15 : 1.15;
      const baseX = lerp(xAnchors[idxA], xAnchors[idxB], t);

      camPos = {
        x: lerp(baseX, midX, pull * 0.45),
        y: lerp(poseCamY, 1.36, pull),
        z: lerp(poseCamZ, 14.15 + portraitPull, pull)
      };
      camLook = {
        x: 0,
        y: lerp(poseLookY, 1.0, pull),
        z: lerp(POSE_Z, 5.8, pull)
      };
      fov = lerp(poseFov, 39.5, pull);
    } else {
      const t = smootherstep(p - 5);
      camPos = {
        x: lerp(-0.34, 0.0, t),
        y: lerp(poseCamY, 2.35, t),
        z: lerp(poseCamZ, 15.6 + portraitPull, t)
      };
      camLook = {
        x: 0,
        y: lerp(poseLookY, 1.28, t),
        z: lerp(POSE_Z, 4.4, t)
      };
      fov = lerp(poseFov, 42, t);
    }

    // Smooth Mouse Hover & Finger Drag 3D Camera Orbit
    const focus = getSpotlightFocus(p);
    const orbitWeight = lerp(0.26, 1.0, focus);
    if (Math.abs(orbit.currX) > 0.0005 || Math.abs(orbit.currY) > 0.0005) {
      const az = orbit.currX * 0.52 * orbitWeight;
      const el = orbit.currY * 0.22 * orbitWeight;
      const dx = camPos.x - camLook.x;
      const dy = camPos.y - camLook.y;
      const dz = camPos.z - camLook.z;
      const horizR = Math.hypot(dx, dz);
      const newAz = Math.atan2(dx, dz) + az;
      camPos.x = camLook.x + Math.sin(newAz) * horizR;
      camPos.z = camLook.z + Math.cos(newAz) * horizR;
      camPos.y = clamp(camLook.y + dy + el * Math.min(horizR, 5.0) * 0.5, 0.42, 13.5);
    }

    return buildCamera(camPos, camLook, fov, aspect);
  }

  // --------------------------------------------------------------------------
  // 8. 24fps Model Animation State Evaluator
  // --------------------------------------------------------------------------
  function evaluateModelState(modelIdx, pos) {
    const poseStep = modelIdx + 2;
    const exitEndStep = poseStep + 1;

    if (modelIdx === 0 && pos < 0.45) return null;
    if (modelIdx > 0 && pos < poseStep - 1 + 0.02) return null;
    if (pos > exitEndStep - 0.01) return null;

    const model = MODELS[modelIdx];
    let x = 0, z = READY_Z, alpha = 1, turnAngle = 0;
    let mode = 'walk';
    let frameIdx = 0;
    let leanAngle = 0;
    let bobY = 0;

    if (modelIdx === 0 && pos <= 1.0) {
      const t = smoothstep(0.45, 1.0, pos);
      z = lerp(0.15, READY_Z, smootherstep(t));
      alpha = smoothstep(0.45, 0.78, pos);
      mode = 'walk';
      frameIdx = Math.floor((t * 24) % 24);
    } else if (pos <= poseStep) {
      const rawT = clamp(pos - (poseStep - 1), 0, 1);
      const moveT = smootherstep(clamp(rawT / 0.80, 0, 1));
      const startZ = modelIdx === 0 ? READY_Z : EXIT_Z;
      z = lerp(startZ, POSE_Z, moveT);

      if (modelIdx > 0) {
        const laneCurve = Math.sin(clamp(rawT / 0.80, 0, 1) * Math.PI);
        const merge = smoothstep(0.52, 0.80, rawT);
        x = lerp(ENTER_LANE_X * (0.42 + 0.58 * laneCurve), 0, merge);
        alpha = smoothstep(0.02, 0.14, rawT);
      }

      if (rawT < 0.72) {
        mode = 'walk';
        const cycles = (rawT / 0.72) * 3.0;
        frameIdx = Math.floor(cycles * 24) % 24;
        const ph = cycles * Math.PI * 2;
        x += Math.sin(ph) * 0.016;
        leanAngle = Math.sin(ph) * 0.010;
      } else if (rawT < 0.96) {
        mode = 'topose';
        const u = clamp((rawT - 0.72) / 0.24, 0, 1);
        frameIdx = clamp(Math.floor(u * 12), 0, 11);
        x += model.poseShiftX * u;
        leanAngle = model.poseTilt * u;
      } else {
        mode = 'pose';
        x += model.poseShiftX;
        leanAngle = model.poseTilt + Math.sin(idleClock * 1.1) * 0.003;
        bobY = Math.sin(idleClock * 1.65) * 0.004;
      }
    } else {
      const rawT = clamp(pos - poseStep, 0, 1);
      const pivotT = smootherstep(clamp((rawT - 0.03) / 0.24, 0, 1));
      turnAngle = pivotT * Math.PI;

      const exitRaw = clamp((rawT - 0.18) / 0.82, 0, 1);
      z = lerp(POSE_Z, EXIT_Z, smootherstep(exitRaw));
      const laneOut = smoothstep(0.10, 0.34, rawT) * (1 - smoothstep(0.84, 1.0, rawT) * 0.55);
      x = EXIT_LANE_X * laneOut + model.poseShiftX * (1 - pivotT);
      alpha = 1 - smoothstep(0.87, 0.995, rawT);

      if (turnAngle <= Math.PI * 0.5) {
        mode = 'pose';
      } else {
        mode = 'back';
        frameIdx = Math.floor((exitRaw * 3.0 * 12) % 12);
      }
    }

    return {
      model: model,
      x: x, y: bobY, z: z,
      alpha: clamp(alpha, 0, 1),
      turnAngle: turnAngle,
      mode: mode,
      frameIdx: frameIdx,
      leanAngle: leanAngle
    };
  }

  // --------------------------------------------------------------------------
  // 9. Fast Pre-Baked Architectural Hall, Deep 3D Arch & Cinema Spotlight
  // --------------------------------------------------------------------------
  function renderDeep3DArch(cam, bgVis) {
    drawPoly3D(cam, DEEP_INNER_ARCH_PTS, '#0C2B2B');

    // Fast pre-baked sanctuary glow blit (zero radial gradient allocation!)
    const breath = 0.92 + 0.08 * Math.sin(idleClock * 1.4);
    const archCenter = project(cam, 0, 1.85, -ARCH_DEPTH + 0.1);
    const archEdge = project(cam, 1.66, 1.85, -ARCH_DEPTH + 0.1);
    if (archCenter && archEdge) {
      const rPx = Math.max(24, Math.abs(archEdge.x - archCenter.x) * 1.65);
      ctx.save();
      ctx.globalAlpha = bgVis * breath;
      ctx.drawImage(TEX_ARCH_GLOW, archCenter.x - rPx, archCenter.y - rPx, rPx * 2, rPx * 2);
      ctx.restore();
    }

    for (let i = ARCH_BAKED_LAYERS.length - 1; i >= 0; i--) {
      const item = ARCH_BAKED_LAYERS[i];
      const L = item.L;
      drawPoly3D(cam, item.floorQuad, '#161C1E');
      const rqs = item.revealQuads;
      for (let k = 0; k < rqs.length; k++) {
        drawPoly3D(cam, rqs[k].pts, rqs[k].fill);
      }
      if (item.faceColor) {
        const fqs = item.faceQuads;
        for (let k = 0; k < fqs.length; k++) drawPoly3D(cam, fqs[k], item.faceColor);
      }
      ctx.beginPath();
      let started = false;
      const prof = item.prof;
      for (let k = 0; k < prof.length; k++) {
        const p = project(cam, prof[k][0], prof[k][1], L.zFront);
        if (!p) continue;
        if (!started) { ctx.moveTo(p.x, p.y); started = true; } else ctx.lineTo(p.x, p.y);
      }
      ctx.strokeStyle = L.stroke;
      ctx.lineWidth = L.lw;
      ctx.stroke();
    }
  }

  function renderFibonacciRoots(cam, growth, bgVis) {
    if (growth <= 0.005 || bgVis <= 0.02) return;
    ctx.save();
    ctx.strokeStyle = '#D4AF37';
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    for (let b = 0; b < FIBONACCI_ROOTS.length; b++) {
      const br = FIBONACCI_ROOTS[b];
      const localG = clamp((growth - br.t0) / Math.max(0.01, br.t1 - br.t0), 0, 1);
      if (localG <= 0.005) continue;

      const totalSegs = br.pts.length - 1;
      const exactIdx = localG * totalSegs;
      const fullSegs = Math.floor(exactIdx);
      const frac = exactIdx - fullSegs;

      ctx.beginPath();
      let started = false;
      for (let i = 0; i <= fullSegs; i++) {
        const p = project(cam, br.pts[i][0], br.pts[i][1], ARCH_Z + 0.02);
        if (!p) continue;
        if (!started) { ctx.moveTo(p.x, p.y); started = true; } else ctx.lineTo(p.x, p.y);
      }
      if (fullSegs < totalSegs && frac > 0.001) {
        const pA = br.pts[fullSegs], pB = br.pts[fullSegs + 1];
        const pTip = project(cam, pA[0] + (pB[0] - pA[0]) * frac, pA[1] + (pB[1] - pA[1]) * frac, ARCH_Z + 0.02);
        if (pTip) {
          if (!started) { ctx.moveTo(pTip.x, pTip.y); started = true; } else ctx.lineTo(pTip.x, pTip.y);
        }
      }
      if (started) {
        ctx.globalAlpha = br.alpha * bgVis;
        ctx.lineWidth = br.lineWidth;
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  function renderHallAndLivingLighting(cam, pos, focus) {
    ctx.fillStyle = BG_COLOR;
    ctx.fillRect(0, 0, viewW, viewH);

    const bgVis = 1 - focus * 0.92;

    if (bgVis > 0.02) {
      ctx.save();
      ctx.globalAlpha = bgVis;

      // 1. Hall Floor + batched grid lines
      drawPoly3D(cam, HALL_FLOOR_QUAD, '#0B0F10');
      drawLineBatch3D(cam, HALL_FLOOR_LINES, 'rgba(212, 175, 55, 0.045)', 1);

      // 2. Smoothly faded vaulted dark ceiling
      const ceilingFade = smoothstep(HALL_H + 1.8, HALL_H - 1.2, cam.pos.y);
      if (ceilingFade > 0.01) {
        ctx.save();
        ctx.globalAlpha = bgVis * ceilingFade;
        drawPoly3D(cam, HALL_CEIL_QUAD, '#0E1315');
        for (let i = 0; i < HALL_CEIL_BAYS.length; i++) {
          drawPoly3D(cam, HALL_CEIL_BAYS[i], 'rgba(246, 236, 210, 0.22)');
        }
        ctx.restore();
      }

      // 3. Pre-baked side walls, niches & batched pilasters
      for (let s = 0; s < HALL_SIDE_WALLS.length; s++) {
        const W = HALL_SIDE_WALLS[s];
        drawPoly3D(cam, W.wallQuad, W.wallColor);
        drawLineBatch3D(cam, [W.cornice], 'rgba(212, 175, 55, 0.18)', 1.2);
        drawLineBatch3D(cam, [W.baseboard], 'rgba(212, 175, 55, 0.14)', 1.2);
        for (let i = 0; i < W.niches.length; i++) {
          drawPoly3D(cam, W.niches[i].outer, '#182022', 'rgba(212, 175, 55, 0.16)', 1);
          drawPoly3D(cam, W.niches[i].inner, '#0D1214');
        }
        drawLineBatch3D(cam, W.pilasters, 'rgba(239, 233, 223, 0.06)', 1.5);
      }

      // 4. Back Wall + Deep 3D Arch + Golden Roots
      for (let i = 0; i < BACK_WALL_QUADS.length; i++) drawPoly3D(cam, BACK_WALL_QUADS[i], '#12181A');
      renderDeep3DArch(cam, bgVis);

      const rootGrowth = smoothstep(0.16, 0.96, pos);
      renderFibonacciRoots(cam, rootGrowth, bgVis);

      // 5. Raised Honed-Obsidian Catwalk Stage
      drawPoly3D(cam, CATWALK_LEFT, '#161D20');
      drawPoly3D(cam, CATWALK_RIGHT, '#1B2326');
      drawPoly3D(cam, CATWALK_FRONT, '#13191B');
      drawLineBatch3D(cam, CATWALK_COVE_LINES, 'rgba(212, 175, 55, 0.42)', 2.0);

      const rBack = project(cam, 0, 0, ARCH_Z);
      const rFront = project(cam, 0, 0, RUNWAY_LEN);
      let runwayGrad = '#1C2427';
      if (rBack && rFront) {
        const g = ctx.createLinearGradient(rBack.x, rBack.y, rFront.x, rFront.y);
        g.addColorStop(0, '#142627');
        g.addColorStop(0.28, '#1B2427');
        g.addColorStop(0.75, '#273134');
        g.addColorStop(1, '#1B2325');
        runwayGrad = g;
      }
      drawPoly3D(cam, CATWALK_TOP, runwayGrad, 'rgba(212, 175, 55, 0.28)', 1);
      drawLineBatch3D(cam, CATWALK_SEAMS, 'rgba(239, 233, 223, 0.055)', 1);
      drawLineBatch3D(cam, [[[0, 0.003, ARCH_Z + 0.3], [0, 0.003, POSE_Z - 0.4]]], 'rgba(212, 175, 55, 0.14)', 1);
      drawLineBatch3D(cam, CATWALK_GOLD_STRIPS, 'rgba(212, 175, 55, 0.80)', 1.6);

      if (rBack && rFront) {
        const pulse = 0.92 + 0.08 * Math.sin(idleClock * 1.3);
        const sheen = ctx.createLinearGradient(rBack.x, rBack.y, rFront.x, rFront.y);
        sheen.addColorStop(0.0, 'rgba(32, 132, 128, ' + (0.09 * pulse).toFixed(3) + ')');
        sheen.addColorStop(0.35, 'rgba(242, 232, 206, ' + (0.05 * pulse).toFixed(3) + ')');
        sheen.addColorStop(0.78, 'rgba(246, 236, 210, ' + (0.085 * pulse).toFixed(3) + ')');
        sheen.addColorStop(1.0, 'rgba(16, 20, 21, 0)');
        drawPoly3D(cam, CATWALK_SHEEN, sheen);
      }
      ctx.restore();
    }

    // 6. Fast Pre-Baked Cinema Spotlight & Depth-Layered Dust Motes (Zero Radial Gradients!)
    if (focus > 0.01) {
      const topP = project(cam, 0.12 + orbit.currX * 0.42, 2.85, POSE_Z);
      const midP = project(cam, 0, 1.16, POSE_Z);
      if (topP && midP) {
        ctx.save();
        const shimmer = 0.94 + 0.06 * Math.sin(idleClock * 1.8);
        const sx = topP.x;
        const mx = midP.x + orbit.currX * 34;
        const my = midP.y + orbit.currY * 16;

        // Single GPU-accelerated pre-baked beam blit
        const rx = Math.max(140, viewW * 0.40);
        const ry = Math.max(260, viewH * 0.88);
        ctx.save();
        ctx.globalAlpha = focus * shimmer;
        ctx.translate(lerp(sx, mx, 0.55), viewH * 0.36);
        ctx.rotate((mx - sx) / Math.max(400, viewH) * -0.45);
        ctx.drawImage(TEX_SPOT_BEAM, -rx, -ry, rx * 2, ry * 2);
        ctx.restore();

        // Warm key + emerald rim halo blit
        const haloR = Math.max(195, Math.min(viewW, viewH) * 0.48);
        ctx.globalAlpha = focus * shimmer;
        ctx.drawImage(TEX_SPOT_HALO, mx - haloR, my - haloR, haloR * 2, haloR * 2);

        // Floating dust motes (batched into single fill per opacity band)
        if (!REDUCED_MOTION) {
          ctx.fillStyle = 'rgba(246, 232, 188, 1)';
          for (let i = 0; i < DUST_MOTES.length; i++) {
            const dm = DUST_MOTES[i];
            const yPos = ((dm.yNorm - idleClock * dm.speed) % 1 + 1) % 1;
            const alpha = Math.sin(yPos * Math.PI) * 0.28 * focus;
            if (alpha > 0.025) {
              const xPos = mx + (dm.xNorm + Math.sin(idleClock * 0.7 + dm.phase) * 0.04) * viewW * 0.42 + orbit.currX * 40 * dm.depth;
              const py = yPos * viewH + orbit.currY * 20 * dm.depth;
              ctx.globalAlpha = alpha;
              ctx.fillRect(xPos - dm.size, py - dm.size, dm.size * 2, dm.size * 2);
            }
          }
        }
        ctx.restore();
      }
    }
  }

  // --------------------------------------------------------------------------
  // 10. 24fps Sprite-Sheet & High-Res Pose Renderer
  // --------------------------------------------------------------------------
  function drawSpriteCell(sheet, cols, rows, idx, footX, footY, drawW, drawH, leanAngle, alpha) {
    if (!sheet || !sheet.complete || sheet.naturalWidth === 0 || alpha <= 0.005) return;
    const cellW = sheet.naturalWidth / cols;
    const cellH = sheet.naturalHeight / rows;
    const col = idx % cols;
    const row = Math.floor(idx / cols);

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(footX, footY);
    ctx.rotate(leanAngle);
    ctx.drawImage(sheet, col * cellW, row * cellH, cellW, cellH, -drawW * 0.5, -drawH, drawW, drawH);
    ctx.restore();
  }

  function renderModel(cam, st, focus) {
    if (!st || st.alpha <= 0.01) return;

    const footP = project(cam, st.x, st.y, st.z);
    const groundP = project(cam, st.x, 0, st.z);
    const headP = project(cam, st.x, st.y + MODEL_HEIGHT, st.z);
    if (!footP || !groundP || !headP) return;

    const drawH = Math.abs(footP.y - headP.y);
    if (drawH < 8 || drawH > viewH * 3.2) return;

    const imgAspect = 2 / 3;
    const cosTurn = Math.abs(Math.cos(st.turnAngle));
    const pivotW = 0.28 + 0.72 * Math.pow(cosTurn, 0.72);
    const orbitScaleW = 1 - Math.abs(orbit.currX) * 0.05 * focus;
    const drawW = drawH * imgAspect * pivotW * orbitScaleW;

    // Pre-baked contact shadow blit (zero radial gradient!)
    if (groundP.y < viewH + 40) {
      const shadowShiftX = -orbit.currX * drawW * 0.08 * focus;
      const sw = drawH * 0.21 * (0.85 + 0.15 * pivotW);
      const sh = sw * 0.35;
      ctx.save();
      ctx.globalAlpha = st.alpha;
      ctx.drawImage(TEX_SHADOW, groundP.x + shadowShiftX - sw, groundP.y - sh, sw * 2, sh * 2);
      ctx.restore();

      const reflAlpha = st.alpha * 0.14 * (1 - focus * 0.72);
      if (reflAlpha > 0.01) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(groundP.x - drawW * 0.65, groundP.y, drawW * 1.3, drawH * 0.24);
        ctx.clip();
        ctx.translate(groundP.x, groundP.y);
        ctx.scale(1, -0.34);
        if (st.mode === 'walk') drawSpriteCell(st.model.walkSheet, 6, 4, st.frameIdx, 0, 0, drawW, drawH, 0, reflAlpha);
        else if (st.mode === 'topose') drawSpriteCell(st.model.toPoseSheet, 4, 3, st.frameIdx, 0, 0, drawW, drawH, 0, reflAlpha);
        else if (st.mode === 'back') drawSpriteCell(st.model.backSheet, 4, 3, st.frameIdx, 0, 0, drawW, drawH, 0, reflAlpha);
        else drawSpriteCell(st.model.poseHi, 1, 1, 0, 0, 0, drawW, drawH, 0, reflAlpha);
        ctx.restore();
      }
    }

    const totalLean = st.leanAngle + orbit.currX * 0.025 * focus;
    if (st.mode === 'walk') {
      drawSpriteCell(st.model.walkSheet, 6, 4, st.frameIdx, footP.x, footP.y, drawW, drawH, totalLean, st.alpha);
    } else if (st.mode === 'topose') {
      drawSpriteCell(st.model.toPoseSheet, 4, 3, st.frameIdx, footP.x, footP.y, drawW, drawH, totalLean, st.alpha);
    } else if (st.mode === 'back') {
      drawSpriteCell(st.model.backSheet, 4, 3, st.frameIdx, footP.x, footP.y, drawW, drawH, totalLean, st.alpha);
    } else {
      drawSpriteCell(st.model.poseHi, 1, 1, 0, footP.x, footP.y, drawW, drawH, totalLean, st.alpha);
    }
  }

  function renderScene() {
    ctx.imageSmoothingQuality = anim ? 'medium' : 'high';
    const focus = getSpotlightFocus(currentPos);
    const cam = evaluateCamera(currentPos);
    renderHallAndLivingLighting(cam, currentPos, focus);

    const activeModels = [];
    for (let i = 0; i < MODELS.length; i++) {
      const st = evaluateModelState(i, currentPos);
      if (st) {
        const p = project(cam, st.x, st.y, st.z);
        if (p) { st._camZ = p.z; activeModels.push(st); }
      }
    }
    if (activeModels.length > 1) {
      activeModels.sort(function (a, b) { return b._camZ - a._camZ; });
    }
    for (let i = 0; i < activeModels.length; i++) {
      renderModel(cam, activeModels[i], focus);
    }
  }

  // --------------------------------------------------------------------------
  // 11. UI Sync & Step Navigation
  // --------------------------------------------------------------------------
  function setInfoExpanded(open) {
    infoExpanded = !!open;
    if (garmentBlurWidget) garmentBlurWidget.classList.toggle('is-expanded', infoExpanded);
    if (garmentBlurTrigger) garmentBlurTrigger.setAttribute('aria-expanded', infoExpanded ? 'true' : 'false');
  }

  function syncUI(step) {
    const clampedStep = clamp(Math.round(step), 0, MAX_STEP);
    if (navStepBadge) navStepBadge.textContent = 'STEP 0' + (clampedStep + 1) + ' / 0' + (MAX_STEP + 1);

    navButtons.forEach(function (btn) {
      const isActive = parseInt(btn.getAttribute('data-jump-step'), 10) === clampedStep;
      btn.classList.toggle('active', isActive);
      if (isActive && btn.scrollIntoView) {
        try { btn.scrollIntoView({ behavior: 'auto', inline: 'center', block: 'nearest' }); } catch (e) {}
      }
    });
    stepDots.forEach(function (dot) {
      dot.classList.toggle('active', parseInt(dot.getAttribute('data-jump-step'), 10) === clampedStep);
    });

    if (stageIntroOverlay) stageIntroOverlay.classList.toggle('is-hidden', clampedStep !== 0);
    setInfoExpanded(false);

    if (garmentBlurWidget) {
      const modelIdx = clampedStep - 2;
      if (modelIdx >= 0 && modelIdx < MODELS.length) {
        if (garmentPanelCode) garmentPanelCode.textContent = MODELS[modelIdx].code;
        garmentDetailItems.forEach(function (el) {
          el.classList.toggle('is-active', parseInt(el.getAttribute('data-look-detail'), 10) === modelIdx);
        });
        garmentBlurWidget.classList.add('is-visible');
        garmentBlurWidget.setAttribute('aria-hidden', 'false');
      } else {
        garmentBlurWidget.classList.remove('is-visible');
        garmentBlurWidget.setAttribute('aria-hidden', 'true');
      }
    }

    if (siteFooter) {
      const isFooter = clampedStep === MAX_STEP;
      siteFooter.classList.toggle('is-open', isFooter);
      siteFooter.setAttribute('aria-hidden', isFooter ? 'false' : 'true');
    }
  }

  function goToStep(nextStep) {
    const dest = clamp(nextStep, 0, MAX_STEP);
    if (dest === targetStep && !anim) return;
    const fromPos = currentPos;
    targetStep = dest;
    syncUI(dest);
    const key = Math.round(fromPos) + '->' + dest;
    const baseDur = STEP_DURATIONS[key] || Math.min(2500, 900 + Math.abs(dest - fromPos) * 480);
    anim = {
      from: fromPos,
      to: dest,
      startTime: performance.now(),
      duration: REDUCED_MOTION ? Math.min(420, baseDur * 0.35) : baseDur
    };
    ensureLoopRunning();
  }

  let settleLockUntil = 0;
  let lastIdleRender = 0;

  function handleScrollCommand(dir) {
    if (dir === 0) return;
    const stepDir = dir > 0 ? 1 : -1;
    const now = performance.now();

    if (anim) {
      const animDir = anim.to >= anim.from ? 1 : -1;
      if (stepDir === animDir) return;
      const backStep = clamp(Math.round(anim.from), 0, MAX_STEP);
      if (backStep !== targetStep) goToStep(backStep);
      return;
    }

    if (now < settleLockUntil) return;
    const next = clamp(targetStep + stepDir, 0, MAX_STEP);
    if (next === targetStep) return;
    ensureModelLoaded(next - 2);
    ensureModelLoaded(next - 1);
    goToStep(next);
  }

  function tick(now) {
    if (document.hidden) { rafId = null; return; }
    const dt = lastFrameTime ? Math.min(0.033, Math.max(0.001, (now - lastFrameTime) / 1000)) : 0.016;
    lastFrameTime = now;
    idleClock += dt;

    const follow = 1 - Math.exp(-dt * 9.5);
    orbit.currX += (orbit.targetX - orbit.currX) * follow;
    orbit.currY += (orbit.targetY - orbit.currY) * follow;

    let needsNext = false;
    if (anim) {
      const rawT = clamp((now - anim.startTime) / anim.duration, 0, 1);
      const easedT = easeInOutSine(rawT);
      currentPos = lerp(anim.from, anim.to, easedT);
      if (rawT >= 1) {
        currentPos = anim.to;
        anim = null;
        settleLockUntil = now + SETTLE_LOCK_MS;
        wheelUsed = true;
        wheelAcc = 0;
        renderScene();
      } else {
        needsNext = true;
      }
    }

    const orbitMoving = Math.abs(orbit.targetX - orbit.currX) > 0.001 || Math.abs(orbit.targetY - orbit.currY) > 0.001;
    const isDynamic = !!anim || orbitMoving;

    if (isDynamic) {
      renderScene();
      lastIdleRender = now;
      needsNext = true;
    } else if (!REDUCED_MOTION) {
      // Lightweight ~20fps ambient breathing when completely idle
      if (now - lastIdleRender >= 50) {
        renderScene();
        lastIdleRender = now;
      }
      needsNext = true;
    }

    rafId = needsNext ? requestAnimationFrame(tick) : null;
  }

  function ensureLoopRunning() {
    if (rafId === null) {
      lastFrameTime = performance.now();
      rafId = requestAnimationFrame(tick);
    }
  }

  // --------------------------------------------------------------------------
  // 12. Mouse Hover (Desktop) & Horizontal Finger Drag (Touch) 3D Parallax
  // --------------------------------------------------------------------------
  window.addEventListener('pointermove', function (e) {
    if (e.pointerType === 'touch') return;
    orbit.targetX = clamp((e.clientX / Math.max(1, viewW)) * 2 - 1, -1, 1);
    orbit.targetY = clamp(((e.clientY - 54) / Math.max(1, viewH)) * 2 - 1, -1, 1);
    ensureLoopRunning();
  }, { passive: true });

  window.addEventListener('pointerleave', function () {
    orbit.targetX = 0;
    orbit.targetY = 0;
    ensureLoopRunning();
  }, { passive: true });

  // --------------------------------------------------------------------------
  // 13. Sticky Scroll, Touch Drag 3D & Keyboard Controls
  // --------------------------------------------------------------------------
  let wheelAcc = 0, lastWheelTime = 0, lastWheelDir = 0, wheelUsed = false;
  function isInsideScrollableOverlay(target, dy) {
    const sc = target && target.closest ? target.closest('.site-footer.is-open, .garment-blur-widget.is-expanded .garment-blur-panel') : null;
    if (!sc || sc.scrollHeight <= sc.clientHeight + 4) return false;
    return (dy > 0 && sc.scrollTop + sc.clientHeight < sc.scrollHeight - 2) || (dy < 0 && sc.scrollTop > 1);
  }

  window.addEventListener('wheel', function (e) {
    if ((e.target && e.target.closest && e.target.closest('[data-nav-more-dropdown]')) || document.querySelector('[data-nav-more-dropdown].is-open')) return;
    const now = performance.now();
    const gap = now - lastWheelTime;
    const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? viewH : 1;
    const dy = e.deltaY * unit;
    const dir = dy > 0 ? 1 : dy < 0 ? -1 : 0;
    if (isInsideScrollableOverlay(e.target, dy)) { lastWheelTime = now; wheelUsed = true; return; }
    e.preventDefault();
    lastWheelTime = now;
    if (gap > WHEEL_QUIET_MS || (dir !== 0 && lastWheelDir !== 0 && dir !== lastWheelDir && Math.abs(dy) >= 12)) {
      wheelUsed = false; wheelAcc = 0;
    }
    if (dir !== 0) lastWheelDir = dir;
    if (wheelUsed) return;
    wheelAcc += dy;
    if (Math.abs(wheelAcc) >= WHEEL_THRESHOLD) {
      const d = wheelAcc > 0 ? 1 : -1;
      wheelAcc = 0; wheelUsed = true; handleScrollCommand(d);
    }
  }, { passive: false });

  let touchStartY = null, touchStartX = null, touchUsed = false, touchIgnore = false;
  window.addEventListener('touchstart', function (e) {
    touchIgnore = !!(
      (siteNavbar && e.target && siteNavbar.contains(e.target)) ||
      (e.target && e.target.closest && e.target.closest('[data-nav-more-dropdown], .faq-float-btn')) ||
      (garmentBlurWidget && e.target && garmentBlurWidget.contains(e.target))
    );
    if (touchIgnore) return;
    if (e.touches && e.touches.length > 0) {
      touchStartY = e.touches[0].clientY;
      touchStartX = e.touches[0].clientX;
      touchUsed = false;
    }
  }, { passive: true });

  window.addEventListener('touchmove', function (e) {
    if (touchIgnore || touchStartY === null || !e.touches || e.touches.length === 0) return;
    const dy = touchStartY - e.touches[0].clientY;
    const dx = e.touches[0].clientX - touchStartX;
    if (isInsideScrollableOverlay(e.target, dy)) { touchUsed = true; return; }
    // Horizontal finger drag smoothly orbits the 3D camera
    if (Math.abs(dx) > Math.abs(dy) * 1.2 && Math.abs(dx) > 8) {
      e.preventDefault();
      orbit.targetX = clamp(dx / (viewW * 0.36), -1, 1);
      orbit.targetY = clamp(-dy / (viewH * 0.45), -0.5, 0.5);
      ensureLoopRunning();
      return;
    }
    e.preventDefault();
    if (touchUsed) return;
    if (Math.abs(dy) >= TOUCH_THRESHOLD) { touchUsed = true; handleScrollCommand(dy > 0 ? 1 : -1); }
  }, { passive: false });

  window.addEventListener('touchend', function () {
    orbit.targetX = 0;
    orbit.targetY = 0;
    ensureLoopRunning();
  }, { passive: true });

  window.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && infoExpanded) { e.preventDefault(); setInfoExpanded(false); return; }
    if (e.key === 'ArrowDown' || e.key === 'PageDown' || e.key === ' ') { e.preventDefault(); if (!e.repeat) handleScrollCommand(1); }
    else if (e.key === 'ArrowUp' || e.key === 'PageUp') { e.preventDefault(); if (!e.repeat) handleScrollCommand(-1); }
    else if (e.key === 'Home') { e.preventDefault(); goToStep(0); }
    else if (e.key === 'End') { e.preventDefault(); goToStep(MAX_STEP); }
  });

  if (garmentBlurTrigger) garmentBlurTrigger.addEventListener('click', function () { setInfoExpanded(!infoExpanded); });
  if (garmentPanelClose) garmentPanelClose.addEventListener('click', function () { setInfoExpanded(false); });

  function jumpToStepDirect(nextStep) {
    const dest = clamp(nextStep, 0, MAX_STEP);
    ensureModelLoaded(dest - 2);
    ensureModelLoaded(dest - 1);
    anim = null;
    settleLockUntil = 0;
    currentPos = dest;
    targetStep = dest;
    syncUI(dest);
    renderScene();
    ensureLoopRunning();
  }

  jumpButtons.forEach(function (btn) {
    btn.addEventListener('click', function () {
      const s = parseInt(btn.getAttribute('data-jump-step'), 10);
      if (!isNaN(s)) jumpToStepDirect(s);
    });
  });
  if (stageScrollCue) {
    stageScrollCue.addEventListener('click', function () { goToStep(1); });
    stageScrollCue.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); goToStep(1); } });
  }
  if (footerBackTopBtn) footerBackTopBtn.addEventListener('click', function (e) { e.preventDefault(); jumpToStepDirect(0); });
  document.addEventListener('visibilitychange', function () { if (!document.hidden) ensureLoopRunning(); });

  function resizeCanvas() {
    const rect = canvas.parentElement.getBoundingClientRect();
    viewW = Math.max(320, Math.round(rect.width));
    viewH = Math.max(320, Math.round(rect.height));
    // Adaptive DPR cap keeps fill-rate crisp yet lag-free on high-DPI phones & laptops
    const maxDpr = viewW <= 900 ? 1.25 : 1.5;
    dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
    canvas.width = Math.round(viewW * dpr);
    canvas.height = Math.round(viewH * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    renderScene();
  }
  let resizeTimer = null;
  window.addEventListener('resize', function () { clearTimeout(resizeTimer); resizeTimer = setTimeout(resizeCanvas, 80); });
  window.addEventListener('orientationchange', function () { clearTimeout(resizeTimer); resizeTimer = setTimeout(resizeCanvas, 80); });

  function ensureModelLoaded(idx) {
    if (idx < 0 || idx >= MODELS.length) return;
    const m = MODELS[idx];
    if (m._loadingStarted) return;
    m._loadingStarted = true;
    const imgs = [
      ['poseHi', m.poseHiSrc],
      ['walkSheet', m.walkSheetSrc],
      ['toPoseSheet', m.toPoseSheetSrc],
      ['backSheet', m.backSheetSrc]
    ];
    imgs.forEach(function (pair) {
      const im = new Image();
      im.decoding = 'async';
      if (idx === 0) im.fetchPriority = 'high';
      im.onload = function () {
        if (im.decode) im.decode().catch(function () {}).then(renderScene);
        else renderScene();
      };
      im.src = pair[1];
      m[pair[0]] = im;
    });
  }

  function preloadModels() {
    ensureModelLoaded(0);
    const schedule = window.requestIdleCallback || function (cb) { return setTimeout(cb, 100); };
    schedule(function () { ensureModelLoaded(1); });
    setTimeout(function () { ensureModelLoaded(2); }, 200);
    setTimeout(function () { ensureModelLoaded(3); }, 360);
  }

  function init() {
    preloadModels();
    resizeCanvas();
    syncUI(0);
    renderScene();
    ensureLoopRunning();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  window.__runwayTest = {
    setPos: function (p) {
      anim = null;
      currentPos = clamp(p, 0, MAX_STEP);
      targetStep = Math.round(currentPos);
      syncUI(targetStep);
      renderScene();
    },
    setOrbit: function (x, y) {
      orbit.targetX = orbit.currX = clamp(x, -1, 1);
      orbit.targetY = orbit.currY = clamp(y, -1, 1);
      renderScene();
    },
    sampleCameraCurve: function (fromP, toP, samples) {
      const out = [];
      for (let i = 0; i <= samples; i++) {
        const p = fromP + (toP - fromP) * (i / samples);
        const c = evaluateCamera(p);
        out.push({ p: p, eye: [c.pos.x, c.pos.y, c.pos.z], look: [c.target.x, c.target.y, c.target.z] });
      }
      return out;
    },
    benchmarkRender: function (frames) {
      const n = frames || 120;
      const t0 = performance.now();
      for (let i = 0; i < n; i++) {
        currentPos = (i / n) * MAX_STEP;
        renderScene();
      }
      const elapsed = performance.now() - t0;
      currentPos = targetStep;
      renderScene();
      return { frames: n, totalMs: elapsed, avgMsPerFrame: elapsed / n };
    },
    getOrbitState: function () {
      return { currX: orbit.currX, currY: orbit.currY, targetX: orbit.targetX, targetY: orbit.targetY };
    },
    getState: function () {
      const loaded = MODELS.reduce(function (acc, m) {
        return acc
          + (m.walkSheet && m.walkSheet.complete && m.walkSheet.naturalWidth > 0 ? 1 : 0)
          + (m.toPoseSheet && m.toPoseSheet.complete && m.toPoseSheet.naturalWidth > 0 ? 1 : 0)
          + (m.poseHi && m.poseHi.complete && m.poseHi.naturalWidth > 0 ? 1 : 0)
          + (m.backSheet && m.backSheet.complete && m.backSheet.naturalWidth > 0 ? 1 : 0);
      }, 0);
      return {
        currentPos: currentPos,
        targetStep: targetStep,
        loadedAssets: loaded,
        infoExpanded: infoExpanded,
        spotlightFocus: getSpotlightFocus(currentPos),
        isAnimating: !!anim
      };
    },
    triggerScroll: function (dir) { handleScrollCommand(dir); }
  };
})();
