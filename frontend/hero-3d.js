/**
 * Realistic Dual-Layer 3D Hero Engine
 * - Back canvas (#hero-3d-canvas): Volumetric aura, shaded 3D geodesic crystal,
 *   wireframe energy pulses, back orbital arcs, and depth-of-field bokeh particles.
 * - Front canvas (#hero-3d-front-canvas): Front orbital arcs wrapping in front of
 *   the portrait sphere, luminous comet trails, specular 3D satellites, and lens dust.
 * - Synchronized organic spring physics for portrait dome and floating glass panels.
 */
(function () {
  const backCanvas = document.getElementById("hero-3d-canvas");
  const frontCanvas = document.getElementById("hero-3d-front-canvas");
  if (!backCanvas) return;

  const backCtx = backCanvas.getContext("2d");
  const frontCtx = frontCanvas ? frontCanvas.getContext("2d") : null;
  if (!backCtx) return;

  const stage = backCanvas.closest(".hero-stage") || document.body;
  const portraitDome = document.querySelector("[data-portrait-dome]");
  const portraitImg = portraitDome ? portraitDome.querySelector("img") : null;
  const floatPanels = Array.from(document.querySelectorAll("[data-float-depth]"));

  const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  let isReducedMotion = reducedMotionQuery.matches;
  let isVisible = true;
  let rafId = null;

  const backSize = { w: 0, h: 0, dpr: 1 };
  const frontSize = { w: 0, h: 0, dpr: 1 };

  // Smooth spring-damped pointer state
  const pointer = { x: 0, y: 0, vx: 0, vy: 0, tx: 0, ty: 0 };

  function getPalette() {
    const isLight = document.documentElement.getAttribute("data-theme") === "light";
    return isLight
      ? {
          isLight: true,
          auraCore: "rgba(2, 132, 199, 0.16)",
          auraOuter: "rgba(79, 70, 229, 0.08)",
          edge: "rgba(2, 132, 199, ",
          edgeAlt: "rgba(79, 70, 229, ",
          facetBase: [2, 132, 199],
          facetSpec: [255, 255, 255],
          orbitBack: "rgba(2, 132, 199, 0.14)",
          orbitFront: "rgba(2, 132, 199, 0.42)",
          pulse: "#0ea5e9",
          satCore: "#ffffff",
          satMid: "#0284c7",
          satAlt: "#4f46e5",
          particle: "rgba(2, 132, 199, ",
          particleAlt: "rgba(79, 70, 229, "
        }
      : {
          isLight: false,
          auraCore: "rgba(56, 189, 248, 0.24)",
          auraOuter: "rgba(129, 140, 248, 0.14)",
          edge: "rgba(103, 232, 249, ",
          edgeAlt: "rgba(129, 140, 248, ",
          facetBase: [56, 189, 248],
          facetSpec: [186, 230, 253],
          orbitBack: "rgba(103, 232, 249, 0.12)",
          orbitFront: "rgba(103, 232, 249, 0.46)",
          pulse: "#67e8f9",
          satCore: "#ffffff",
          satMid: "#38bdf8",
          satAlt: "#818cf8",
          particle: "rgba(103, 232, 249, ",
          particleAlt: "rgba(129, 140, 248, "
        };
  }

  // Normalized icosahedron
  const phi = (1 + Math.sqrt(5)) / 2;
  const icoVertices = [
    [-1, phi, 0], [1, phi, 0], [-1, -phi, 0], [1, -phi, 0],
    [0, -1, phi], [0, 1, phi], [0, -1, -phi], [0, 1, -phi],
    [phi, 0, -1], [phi, 0, 1], [-phi, 0, -1], [-phi, 0, 1]
  ].map(([x, y, z]) => {
    const len = Math.hypot(x, y, z);
    return { x: x / len, y: y / len, z: z / len };
  });

  const icoFaces = [
    [0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11],
    [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8],
    [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9],
    [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]
  ];

  const edgeSet = new Set();
  const icoEdges = [];
  icoFaces.forEach(([a, b, c]) => {
    [[a, b], [b, c], [c, a]].forEach(([u, v]) => {
      const key = u < v ? `${u}-${v}` : `${v}-${u}`;
      if (!edgeSet.has(key)) {
        edgeSet.add(key);
        icoEdges.push([u, v]);
      }
    });
  });

  // Wireframe signal pulses traveling along edges
  const edgePulses = icoEdges.slice(0, 8).map((edge, i) => ({
    edge,
    offset: i * 0.37,
    speed: 0.28 + (i % 3) * 0.11
  }));

  // Three distinct tilted 3D orbital rings wrapping around the portrait sphere
  const orbits = [
    { radius: 1.08, tiltX: 1.18, tiltY: 0.32, tiltZ: 0.15, speed: 0.55, phase: 0.4, satSize: 5.4, alt: false },
    { radius: 1.24, tiltX: -0.94, tiltY: 0.62, tiltZ: -0.22, speed: -0.42, phase: 2.3, satSize: 4.5, alt: true },
    { radius: 1.38, tiltX: 1.34, tiltY: -0.48, tiltZ: 0.28, speed: 0.31, phase: 4.1, satSize: 3.8, alt: false }
  ];

  // 3D particle constellation (split into deep bg & foreground lens motes)
  const particles = Array.from({ length: 52 }, (_, i) => {
    const theta = i * 2.39996; // Golden angle distribution
    const r = 0.95 + (i % 9) * 0.11;
    return {
      x: Math.cos(theta) * r,
      y: ((i / 52) - 0.5) * 2.1,
      z: Math.sin(theta) * r,
      size: 1.1 + (i % 4) * 0.65,
      speed: 0.16 + (i % 5) * 0.05,
      foreground: i % 5 === 0
    };
  });

  function rotatePoint(p, ax, ay, az) {
    const cosX = Math.cos(ax), sinX = Math.sin(ax);
    const y1 = p.y * cosX - p.z * sinX;
    const z1 = p.y * sinX + p.z * cosX;

    const cosY = Math.cos(ay), sinY = Math.sin(ay);
    const x2 = p.x * cosY + z1 * sinY;
    const z2 = -p.x * sinY + z1 * cosY;

    const cosZ = Math.cos(az), sinZ = Math.sin(az);
    return {
      x: x2 * cosZ - y1 * sinZ,
      y: x2 * sinZ + y1 * cosZ,
      z: z2
    };
  }

  function project(p, sizeObj, scale, fov = 3.8) {
    const factor = fov / Math.max(0.8, fov - p.z);
    return {
      x: sizeObj.w / 2 + p.x * scale * factor,
      y: sizeObj.h / 2 + p.y * scale * factor,
      z: p.z,
      scale: factor
    };
  }

  function resizeCanvas(canvas, ctx, sizeObj) {
    if (!canvas || !ctx) return;
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    sizeObj.dpr = Math.min(window.devicePixelRatio || 1, 2);
    sizeObj.w = rect.width;
    sizeObj.h = rect.height;
    canvas.width = Math.round(rect.width * sizeObj.dpr);
    canvas.height = Math.round(rect.height * sizeObj.dpr);
    ctx.setTransform(sizeObj.dpr, 0, 0, sizeObj.dpr, 0, 0);
  }

  function resizeAll() {
    resizeCanvas(backCanvas, backCtx, backSize);
    resizeCanvas(frontCanvas, frontCtx, frontSize);
  }

  function drawLitSphere(ctx, x, y, radius, coreColor, midColor, alpha) {
    if (radius <= 0.3) return;
    ctx.save();
    ctx.globalAlpha = alpha;

    // Outer bloom halo
    const bloom = ctx.createRadialGradient(x, y, 0, x, y, radius * 3.4);
    bloom.addColorStop(0, midColor);
    bloom.addColorStop(1, "transparent");
    ctx.fillStyle = bloom;
    ctx.beginPath();
    ctx.arc(x, y, radius * 3.4, 0, Math.PI * 2);
    ctx.fill();

    // Specular 3D shaded sphere body
    const body = ctx.createRadialGradient(
      x - radius * 0.35,
      y - radius * 0.35,
      radius * 0.1,
      x,
      y,
      radius
    );
    body.addColorStop(0, coreColor);
    body.addColorStop(0.55, midColor);
    body.addColorStop(1, "rgba(15, 23, 42, 0.45)");
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawOrbitArcs(t, palette, baseScale, isFrontPass) {
    const ctx = isFrontPass ? frontCtx : backCtx;
    const sizeObj = isFrontPass ? frontSize : backSize;
    if (!ctx || !sizeObj.w) return;

    const steps = 96;
    orbits.forEach((orbit) => {
      const tx = orbit.tiltX + pointer.y * 0.22;
      const ty = orbit.tiltY + pointer.x * 0.26;
      const tz = orbit.tiltZ;

      const pts = [];
      for (let i = 0; i <= steps; i += 1) {
        const theta = (i / steps) * Math.PI * 2;
        const world = rotatePoint(
          { x: Math.cos(theta) * orbit.radius, y: 0, z: Math.sin(theta) * orbit.radius },
          tx,
          ty,
          tz
        );
        pts.push({ world, screen: project(world, sizeObj, baseScale) });
      }

      // Draw only the half belonging to this depth pass (z > 0 front, z <= 0 back)
      ctx.save();
      ctx.lineCap = "round";
      for (let i = 0; i < steps; i += 1) {
        const a = pts[i];
        const b = pts[i + 1];
        const midZ = (a.world.z + b.world.z) * 0.5;
        if (isFrontPass ? midZ <= 0 : midZ > 0) continue;

        const depthFactor = Math.max(0.15, Math.min(1, (midZ + 1.4) / 2.6));
        ctx.beginPath();
        ctx.moveTo(a.screen.x, a.screen.y);
        ctx.lineTo(b.screen.x, b.screen.y);
        ctx.strokeStyle = isFrontPass ? palette.orbitFront : palette.orbitBack;
        ctx.globalAlpha = isFrontPass ? 0.35 + depthFactor * 0.55 : 0.22 + depthFactor * 0.3;
        ctx.lineWidth = isFrontPass ? 1.0 + depthFactor * 0.85 : 0.9;
        ctx.stroke();
      }
      ctx.restore();

      // Orbiting satellite + tapered comet trail
      const satAngle = orbit.phase + (isReducedMotion ? 0 : t * orbit.speed);
      const satWorld = rotatePoint(
        { x: Math.cos(satAngle) * orbit.radius, y: 0, z: Math.sin(satAngle) * orbit.radius },
        tx,
        ty,
        tz
      );
      const satInPass = isFrontPass ? satWorld.z > 0 : satWorld.z <= 0;

      if (satInPass) {
        const trailLen = 14;
        const dir = orbit.speed >= 0 ? -1 : 1;
        for (let k = trailLen; k >= 1; k -= 1) {
          const a1 = satAngle + dir * (k - 1) * 0.032;
          const a2 = satAngle + dir * k * 0.032;
          const w1 = rotatePoint(
            { x: Math.cos(a1) * orbit.radius, y: 0, z: Math.sin(a1) * orbit.radius },
            tx,
            ty,
            tz
          );
          const w2 = rotatePoint(
            { x: Math.cos(a2) * orbit.radius, y: 0, z: Math.sin(a2) * orbit.radius },
            tx,
            ty,
            tz
          );
          const s1 = project(w1, sizeObj, baseScale);
          const s2 = project(w2, sizeObj, baseScale);
          const fade = 1 - k / (trailLen + 1);
          ctx.beginPath();
          ctx.moveTo(s1.x, s1.y);
          ctx.lineTo(s2.x, s2.y);
          ctx.strokeStyle = orbit.alt ? palette.satAlt : palette.satMid;
          ctx.globalAlpha = fade * (isFrontPass ? 0.72 : 0.3);
          ctx.lineWidth = Math.max(0.8, fade * 3.2 * s1.scale);
          ctx.stroke();
        }
        ctx.globalAlpha = 1;

        const satProj = project(satWorld, sizeObj, baseScale);
        const satAlpha = isFrontPass ? 0.96 : 0.38;
        drawLitSphere(
          ctx,
          satProj.x,
          satProj.y,
          orbit.satSize * satProj.scale,
          palette.satCore,
          orbit.alt ? palette.satAlt : palette.satMid,
          satAlpha
        );
      }
    });
  }

  function updateDomPhysics(t) {
    // Organic breathing + pointer parallax for the dome, portrait, and floating glass chips
    const breatheY = isReducedMotion ? 0 : Math.sin(t * 1.15) * 6;
    const tiltX = pointer.y * -6.5;
    const tiltY = pointer.x * 6.5;

    if (portraitDome) {
      portraitDome.style.transform = `translate3d(${(pointer.x * 6).toFixed(2)}px, ${(breatheY + pointer.y * 6).toFixed(2)}px, 0) rotateX(${tiltX.toFixed(2)}deg) rotateY(${tiltY.toFixed(2)}deg)`;
    }

    if (portraitImg) {
      portraitImg.style.transform = `translate3d(${(pointer.x * 7).toFixed(2)}px, calc(7% + ${(pointer.y * 4).toFixed(2)}px), 28px)`;
    }

    floatPanels.forEach((panel, index) => {
      const depth = Number(panel.dataset.floatDepth || 1.2);
      const phase = index * 1.9;
      const floatY = isReducedMotion ? 0 : Math.sin(t * 1.35 + phase) * (5 + index * 1.5);
      const floatX = isReducedMotion ? 0 : Math.cos(t * 0.9 + phase) * 3;
      const px = pointer.x * 12 * depth + floatX;
      const py = pointer.y * 10 * depth + floatY;
      panel.style.transform = `translate3d(${px.toFixed(2)}px, ${py.toFixed(2)}px, ${(depth * 24).toFixed(0)}px)`;
    });
  }

  function renderFrame(timeMs) {
    if (!backSize.w || !backSize.h) return;
    const t = timeMs * 0.001;
    const palette = getPalette();

    // Spring-damper physics toward target pointer
    const stiffness = 0.085;
    const damping = 0.78;
    pointer.vx = (pointer.vx + (pointer.tx - pointer.x) * stiffness) * damping;
    pointer.vy = (pointer.vy + (pointer.ty - pointer.y) * stiffness) * damping;
    pointer.x += pointer.vx;
    pointer.y += pointer.vy;

    // Update synchronized DOM parallax
    updateDomPhysics(t);

    backCtx.clearRect(0, 0, backSize.w, backSize.h);
    if (frontCtx) frontCtx.clearRect(0, 0, frontSize.w, frontSize.h);

    const baseScale = Math.min(backSize.w, backSize.h) * 0.34;
    const frontScale = frontSize.w ? Math.min(frontSize.w, frontSize.h) * 0.295 : baseScale;

    // 1. Volumetric studio aura on back canvas
    const aura = backCtx.createRadialGradient(
      backSize.w * 0.5 + pointer.x * 18,
      backSize.h * 0.46 + pointer.y * 14,
      baseScale * 0.1,
      backSize.w * 0.5,
      backSize.h * 0.5,
      baseScale * 1.75
    );
    aura.addColorStop(0, palette.auraCore);
    aura.addColorStop(0.5, palette.auraOuter);
    aura.addColorStop(1, "transparent");
    backCtx.fillStyle = aura;
    backCtx.fillRect(0, 0, backSize.w, backSize.h);

    // 2. Geodesic 3D crystal with Lambertian + Fresnel facet shading
    const ax = 0.32 + pointer.y * 0.42 + (isReducedMotion ? 0 : Math.sin(t * 0.38) * 0.15);
    const ay = 0.45 + pointer.x * 0.52 + (isReducedMotion ? 0 : t * 0.2);
    const az = 0.1 + (isReducedMotion ? 0 : Math.cos(t * 0.28) * 0.08);

    const transformed = icoVertices.map((v) => {
      const world = rotatePoint(v, ax, ay, az);
      return { world, screen: project(world, backSize, baseScale * 1.06) };
    });

    const lightDir = { x: -0.45, y: -0.65, z: 0.61 };
    const sortedFaces = icoFaces
      .map((face) => {
        const a = transformed[face[0]].world;
        const b = transformed[face[1]].world;
        const c = transformed[face[2]].world;
        const avgZ = (a.z + b.z + c.z) / 3;

        // Compute face normal for realistic directional shading
        const ux = b.x - a.x, uy = b.y - a.y, uz = b.z - a.z;
        const vx = c.x - a.x, vy = c.y - a.y, vz = c.z - a.z;
        const nx = uy * vz - uz * vy;
        const ny = uz * vx - ux * vz;
        const nz = ux * vy - uy * vx;
        const nLen = Math.hypot(nx, ny, nz) || 1;
        const ndotl = Math.max(0, (nx * lightDir.x + ny * lightDir.y + nz * lightDir.z) / nLen);

        return { face, avgZ, ndotl };
      })
      .sort((a, b) => a.avgZ - b.avgZ);

    sortedFaces.forEach(({ face, avgZ, ndotl }) => {
      const p0 = transformed[face[0]].screen;
      const p1 = transformed[face[1]].screen;
      const p2 = transformed[face[2]].screen;
      const spec = Math.pow(ndotl, 3);
      const r = Math.round(palette.facetBase[0] + (palette.facetSpec[0] - palette.facetBase[0]) * spec);
      const g = Math.round(palette.facetBase[1] + (palette.facetSpec[1] - palette.facetBase[1]) * spec);
      const b = Math.round(palette.facetBase[2] + (palette.facetSpec[2] - palette.facetBase[2]) * spec);
      const alpha = Math.max(0.015, Math.min(0.11, 0.02 + ndotl * 0.055 + (avgZ + 1) * 0.012));

      backCtx.beginPath();
      backCtx.moveTo(p0.x, p0.y);
      backCtx.lineTo(p1.x, p1.y);
      backCtx.lineTo(p2.x, p2.y);
      backCtx.closePath();
      backCtx.fillStyle = `rgba(${r}, ${g}, ${b}, ${alpha.toFixed(3)})`;
      backCtx.fill();
    });

    // Wireframe edges with depth attenuation
    icoEdges.forEach(([u, v]) => {
      const a = transformed[u];
      const b = transformed[v];
      const depth = Math.max(0, Math.min(1, ((a.world.z + b.world.z) * 0.5 + 1) * 0.5));
      const alpha = 0.1 + depth * 0.44;
      backCtx.beginPath();
      backCtx.moveTo(a.screen.x, a.screen.y);
      backCtx.lineTo(b.screen.x, b.screen.y);
      backCtx.strokeStyle = `${palette.edge}${alpha.toFixed(3)})`;
      backCtx.lineWidth = 0.8 + depth * 0.75;
      backCtx.stroke();
    });

    // Flowing signal pulses along geodesic wireframe edges
    if (!isReducedMotion) {
      edgePulses.forEach((pulse) => {
        const progress = (t * pulse.speed + pulse.offset) % 1;
        const a = transformed[pulse.edge[0]];
        const b = transformed[pulse.edge[1]];
        const x = a.screen.x + (b.screen.x - a.screen.x) * progress;
        const y = a.screen.y + (b.screen.y - a.screen.y) * progress;
        const z = a.world.z + (b.world.z - a.world.z) * progress;
        const depth = Math.max(0.2, Math.min(1, (z + 1) * 0.5));
        drawLitSphere(backCtx, x, y, 2.2 * depth, "#ffffff", palette.pulse, depth * 0.85);
      });
    }

    // Geodesic vertex nodes with soft specular glow
    transformed.forEach(({ world, screen }) => {
      const depth = Math.max(0.15, Math.min(1, (world.z + 1) * 0.5));
      drawLitSphere(
        backCtx,
        screen.x,
        screen.y,
        (1.6 + depth * 1.9) * screen.scale,
        palette.satCore,
        palette.satMid,
        0.25 + depth * 0.68
      );
    });

    // 3. Back orbital arcs (behind the portrait dome)
    drawOrbitArcs(t, palette, baseScale, false);

    // 4. Depth-of-field particles (split across rear & front canvases)
    particles.forEach((p, idx) => {
      const spin = isReducedMotion ? 0 : t * p.speed * 0.25;
      const world = rotatePoint(p, ax * 0.35 + spin * 0.15, ay * 0.45 + spin, az * 0.2);

      if (p.foreground && world.z > 0.35 && frontCtx) {
        const proj = project(world, frontSize, frontScale);
        const depth = Math.max(0.2, Math.min(0.9, (world.z + 0.6) * 0.5));
        drawLitSphere(
          frontCtx,
          proj.x,
          proj.y,
          p.size * proj.scale * 0.72,
          palette.satCore,
          idx % 2 === 0 ? palette.satMid : palette.satAlt,
          depth * 0.55
        );
      } else {
        const proj = project(world, backSize, baseScale);
        const depth = Math.max(0.12, Math.min(0.75, (world.z + 1.4) * 0.32));
        backCtx.beginPath();
        backCtx.arc(proj.x, proj.y, p.size * proj.scale * 0.85, 0, Math.PI * 2);
        backCtx.fillStyle = `${idx % 3 === 0 ? palette.particleAlt : palette.particle}${depth.toFixed(2)})`;
        backCtx.fill();
      }
    });

    // 5. Front orbital arcs & satellites wrapping IN FRONT OF the portrait dome
    drawOrbitArcs(t, palette, frontScale, true);
  }

  function loop(now) {
    if (!isVisible) {
      rafId = null;
      return;
    }
    renderFrame(now);
    if (!isReducedMotion) {
      rafId = window.requestAnimationFrame(loop);
    } else {
      rafId = null;
    }
  }

  function start() {
    if (rafId !== null) return;
    if (isReducedMotion) {
      renderFrame(0);
      return;
    }
    rafId = window.requestAnimationFrame(loop);
  }

  resizeAll();
  start();

  window.addEventListener("resize", () => {
    resizeAll();
    if (isReducedMotion) renderFrame(0);
  });

  window.addEventListener(
    "pointermove",
    (event) => {
      if (event.pointerType !== "mouse") return;
      const rect = stage.getBoundingClientRect();
      const nx = ((event.clientX - rect.left) / Math.max(1, rect.width) - 0.5) * 2;
      const ny = ((event.clientY - rect.top) / Math.max(1, rect.height) - 0.5) * 2;
      pointer.tx = Math.max(-1.1, Math.min(1.1, nx));
      pointer.ty = Math.max(-1.1, Math.min(1.1, ny));
    },
    { passive: true }
  );

  stage.addEventListener("pointerleave", () => {
    pointer.tx = 0;
    pointer.ty = 0;
  });

  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          isVisible = entry.isIntersecting;
          if (isVisible) start();
        });
      },
      { threshold: 0.05 }
    );
    observer.observe(stage);
  }

  window.addEventListener("portfolio:theme", () => {
    if (isReducedMotion || !rafId) renderFrame(performance.now());
  });

  reducedMotionQuery.addEventListener("change", (event) => {
    isReducedMotion = event.matches;
    if (isReducedMotion && rafId) {
      window.cancelAnimationFrame(rafId);
      rafId = null;
      renderFrame(0);
    } else if (!isReducedMotion && isVisible) {
      start();
    }
  });
})();
