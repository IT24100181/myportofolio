/**
 * Recognizable 3D Cyber World Globe + Scroll-Linked Motion
 * Renders real simplified vector continent coastlines, translucent cyber landmass fills,
 * meridian/parallel gridlines, global hub network arcs with traveling data packets,
 * and smooth scroll-driven rotation, scale, and parallax.
 */
(function () {
  const canvas = document.getElementById("ambient-world-canvas");
  if (!canvas) return;

  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  let isReducedMotion = reducedMotionQuery.matches;
  let width = 0;
  let height = 0;
  let dpr = 1;
  let rafId = null;

  const scrollState = { target: 0, current: 0, velocity: 0 };

  function getScrollRatio() {
    const scrollTop = window.scrollY || document.documentElement.scrollTop || 0;
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    return Math.min(1, Math.max(0, scrollTop / maxScroll));
  }

  window.addEventListener(
    "scroll",
    () => {
      scrollState.target = getScrollRatio();
    },
    { passive: true }
  );
  scrollState.target = getScrollRatio();
  scrollState.current = scrollState.target;

  function getPalette() {
    const isLight = document.documentElement.getAttribute("data-theme") === "light";
    return isLight
      ? {
          atmosphere: "rgba(2, 132, 199, 0.14)",
          sphereFill: "rgba(224, 242, 254, 0.25)",
          sphereRim: "rgba(2, 132, 199, 0.28)",
          grid: "rgba(2, 132, 199, 0.14)",
          landFill: "rgba(2, 132, 199, 0.16)",
          landStroke: "rgba(2, 132, 199, 0.58)",
          landBackStroke: "rgba(79, 70, 229, 0.16)",
          arc: "rgba(79, 70, 229, 0.42)",
          packet: "#059669",
          hub: "#0284c7",
          bit: "rgba(2, 132, 199, 0.32)"
        }
      : {
          atmosphere: "rgba(56, 189, 248, 0.2)",
          sphereFill: "rgba(8, 22, 46, 0.34)",
          sphereRim: "rgba(103, 232, 249, 0.34)",
          grid: "rgba(103, 232, 249, 0.13)",
          landFill: "rgba(56, 189, 248, 0.18)",
          landStroke: "rgba(103, 232, 249, 0.68)",
          landBackStroke: "rgba(129, 140, 248, 0.18)",
          arc: "rgba(129, 140, 248, 0.5)",
          packet: "#34d399",
          hub: "#67e8f9",
          bit: "rgba(103, 232, 249, 0.42)"
        };
  }

  // Simplified geographic coastline polygons [lat, lon] in degrees
  const continentPolygons = [
    // North & Central America
    [
      [70, -162], [71, -140], [68, -110], [62, -92], [58, -78], [52, -56], [45, -62],
      [41, -70], [35, -75], [25, -80], [29, -85], [28, -96], [21, -97], [21, -87],
      [15, -84], [9, -79], [8, -82], [14, -92], [19, -104], [24, -110], [32, -117],
      [38, -123], [48, -125], [58, -137], [60, -150], [64, -165]
    ],
    // Greenland
    [
      [82, -32], [78, -18], [70, -22], [60, -44], [66, -54], [76, -68], [81, -55]
    ],
    // South America
    [
      [11, -74], [10, -62], [5, -52], [0, -50], [-6, -35], [-13, -38], [-23, -42],
      [-33, -53], [-42, -64], [-54, -68], [-52, -74], [-40, -73], [-24, -70], [-14, -76],
      [-5, -81], [4, -77]
    ],
    // Europe
    [
      [36, -9], [43, -9], [44, -2], [48, -5], [51, 2], [54, 8], [58, 5], [64, 10],
      [70, 20], [70, 31], [66, 40], [60, 30], [55, 21], [54, 14], [47, 14], [44, 12],
      [40, 18], [38, 15], [38, 24], [41, 29], [46, 31], [44, 40], [42, 28], [37, 22],
      [38, 12], [43, 5], [38, 0]
    ],
    // UK & Ireland
    [
      [58, -5], [57, -2], [53, 1], [51, 1], [50, -5], [54, -6]
    ],
    // Africa
    [
      [36, -6], [37, 10], [32, 15], [31, 32], [22, 37], [12, 44], [11, 51], [2, 45],
      [-10, 40], [-25, 33], [-34, 26], [-34, 18], [-22, 14], [-6, 12], [4, 9],
      [5, 2], [5, -8], [14, -17], [22, -17], [31, -10]
    ],
    // Madagascar
    [
      [-12, 49], [-18, 50], [-25, 47], [-24, 44], [-16, 45]
    ],
    // Asia (Middle East, India, East & SE Asia)
    [
      [42, 28], [41, 41], [46, 48], [55, 60], [68, 60], [73, 82], [75, 105], [70, 138],
      [66, 172], [58, 162], [54, 140], [43, 133], [39, 128], [35, 129], [38, 122],
      [31, 122], [23, 117], [20, 106], [12, 109], [9, 105], [13, 100], [2, 103],
      [7, 98], [16, 97], [22, 91], [16, 81], [8, 77], [19, 73], [24, 67], [25, 57],
      [29, 48], [24, 55], [16, 54], [13, 45], [29, 35], [36, 36], [38, 27]
    ],
    // Sri Lanka
    [
      [9.6, 80.1], [8.1, 81.6], [6.1, 81.1], [6.0, 80.2], [7.8, 79.8]
    ],
    // Japan
    [
      [44, 145], [40, 142], [35, 140], [32, 131], [35, 133], [38, 139], [43, 141]
    ],
    // Borneo & Sumatra / Java
    [
      [6, 117], [1, 118], [-3, 115], [-3, 110], [2, 109]
    ],
    [
      [5, 95], [-1, 103], [-6, 106], [-6, 103], [1, 98]
    ],
    // Australia
    [
      [-12, 131], [-12, 136], [-16, 138], [-11, 142], [-20, 149], [-28, 153],
      [-37, 150], [-38, 141], [-32, 132], [-34, 115], [-22, 114], [-15, 125]
    ],
    // New Zealand
    [
      [-35, 173], [-39, 178], [-46, 168], [-44, 167], [-39, 174]
    ]
  ];

  function latLonToVec(latDeg, lonDeg, radius = 1) {
    const lat = (latDeg * Math.PI) / 180;
    const lon = (lonDeg * Math.PI) / 180;
    return {
      x: radius * Math.cos(lat) * Math.cos(lon),
      y: -radius * Math.sin(lat),
      z: radius * Math.cos(lat) * Math.sin(lon)
    };
  }

  // Pre-densify polygon segments so sphere curvature stays smooth
  const continentVectors = continentPolygons.map((poly) => {
    const dense = [];
    for (let i = 0; i < poly.length; i += 1) {
      const [lat1, lon1] = poly[i];
      const [lat2, lon2] = poly[(i + 1) % poly.length];
      const steps = Math.max(1, Math.ceil(Math.hypot(lat2 - lat1, lon2 - lon1) / 4));
      for (let s = 0; s < steps; s += 1) {
        const f = s / steps;
        dense.push(latLonToVec(lat1 + (lat2 - lat1) * f, lon1 + (lon2 - lon1) * f));
      }
    }
    return dense;
  });

  // Global cyber hubs & great-circle network arcs
  const hubs = [
    { name: "Colombo", lat: 6.9, lon: 79.8 },
    { name: "London", lat: 51.5, lon: -0.1 },
    { name: "New York", lat: 40.7, lon: -74.0 },
    { name: "Singapore", lat: 1.3, lon: 103.8 },
    { name: "Tokyo", lat: 35.7, lon: 139.7 },
    { name: "Dubai", lat: 25.2, lon: 55.3 },
    { name: "Sydney", lat: -33.8, lon: 151.2 },
    { name: "Sao Paulo", lat: -23.5, lon: -46.6 }
  ].map((h) => ({ ...h, vec: latLonToVec(h.lat, h.lon) }));

  const arcPairs = [
    [0, 3], [0, 5], [5, 1], [1, 2], [2, 7], [3, 4], [3, 6], [4, 2], [1, 7]
  ];

  const dataArcs = arcPairs.map(([iA, iB], idx) => {
    const a = hubs[iA].vec;
    const b = hubs[iB].vec;
    const segments = 32;
    const pts = [];
    for (let s = 0; s <= segments; s += 1) {
      const f = s / segments;
      const lx = a.x + (b.x - a.x) * f;
      const ly = a.y + (b.y - a.y) * f;
      const lz = a.z + (b.z - a.z) * f;
      const len = Math.hypot(lx, ly, lz) || 1;
      const lift = 1 + Math.sin(f * Math.PI) * 0.22;
      pts.push({ x: (lx / len) * lift, y: (ly / len) * lift, z: (lz / len) * lift });
    }
    return { pts, speed: 0.26 + (idx % 3) * 0.08, offset: idx * 0.31 };
  });

  const cyberBits = Array.from({ length: 30 }, (_, i) => ({
    xNorm: ((i * 67) % 100) / 100,
    yNorm: ((i * 43) % 100) / 100,
    depth: 0.3 + (i % 5) * 0.16,
    size: 1.2 + (i % 3) * 0.8
  }));

  function rotateVec(v, tiltX, yawY) {
    const cy = Math.cos(yawY);
    const sy = Math.sin(yawY);
    const x1 = v.x * cy + v.z * sy;
    const z1 = -v.x * sy + v.z * cy;

    const cx = Math.cos(tiltX);
    const sx = Math.sin(tiltX);
    const y2 = v.y * cx - z1 * sx;
    const z2 = v.y * sx + z1 * cx;

    return { x: x1, y: y2, z: z2 };
  }

  function resize() {
    width = window.innerWidth;
    height = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 1.75);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function renderFrame(timeMs) {
    if (!width || !height) return;
    const t = timeMs * 0.001;
    const palette = getPalette();

    scrollState.current += (scrollState.target - scrollState.current) * 0.085;
    const s = scrollState.current;

    ctx.clearRect(0, 0, width, height);

    // Balanced centered-right framing on desktop so globe is clearly visible behind hero & all sections
    const globeScale = Math.min(width, height) * (0.43 + s * 0.07);
    const centerX = width * (width > 920 ? 0.56 - s * 0.1 : 0.5);
    const centerY = height * (0.52 - (s - 0.5) * 0.12);

    // Start facing Eurasia/Sri Lanka + Africa + Americas cleanly, then rotate with time + scroll
    const yaw = -1.15 + (isReducedMotion ? 0 : t * 0.11) + s * Math.PI * 1.5;
    const tiltX = 0.24 + s * 0.22;
    const fov = 3.5;

    const projectPt = (v) => {
      const factor = fov / Math.max(0.9, fov - v.z);
      return {
        x: centerX + v.x * globeScale * factor,
        y: centerY + v.y * globeScale * factor,
        z: v.z,
        scale: factor
      };
    };

    // 1. Atmospheric globe backdrop & rim
    const sphereScreenRadius = globeScale * (fov / Math.sqrt(fov * fov - 1));
    const halo = ctx.createRadialGradient(
      centerX,
      centerY,
      sphereScreenRadius * 0.55,
      centerX,
      centerY,
      sphereScreenRadius * 1.45
    );
    halo.addColorStop(0, palette.atmosphere);
    halo.addColorStop(1, "transparent");
    ctx.fillStyle = halo;
    ctx.fillRect(0, 0, width, height);

    ctx.beginPath();
    ctx.arc(centerX, centerY, sphereScreenRadius, 0, Math.PI * 2);
    ctx.fillStyle = palette.sphereFill;
    ctx.fill();
    ctx.strokeStyle = palette.sphereRim;
    ctx.lineWidth = 1.25;
    ctx.stroke();

    // 2. Latitude & Longitude gridlines clipped inside the globe sphere
    ctx.save();
    ctx.beginPath();
    ctx.arc(centerX, centerY, sphereScreenRadius, 0, Math.PI * 2);
    ctx.clip();

    ctx.strokeStyle = palette.grid;
    ctx.lineWidth = 0.85;

    // Meridians
    for (let m = 0; m < 12; m += 1) {
      const lonOffset = (m / 12) * Math.PI;
      ctx.beginPath();
      let started = false;
      for (let step = 0; step <= 48; step += 1) {
        const lat = (step / 48) * Math.PI * 2;
        const r = rotateVec(
          { x: Math.cos(lat) * Math.cos(lonOffset), y: Math.sin(lat), z: Math.cos(lat) * Math.sin(lonOffset) },
          tiltX,
          yaw
        );
        if (r.z < 0) {
          started = false;
          continue;
        }
        const p = projectPt(r);
        if (!started) {
          ctx.moveTo(p.x, p.y);
          started = true;
        } else {
          ctx.lineTo(p.x, p.y);
        }
      }
      ctx.stroke();
    }

    // Parallels
    [-60, -30, 0, 30, 60].forEach((latDeg) => {
      const lat = (latDeg * Math.PI) / 180;
      const latR = Math.cos(lat);
      const latY = -Math.sin(lat);
      ctx.beginPath();
      let started = false;
      for (let step = 0; step <= 64; step += 1) {
        const ang = (step / 64) * Math.PI * 2;
        const r = rotateVec({ x: Math.cos(ang) * latR, y: latY, z: Math.sin(ang) * latR }, tiltX, yaw);
        if (r.z < 0) {
          started = false;
          continue;
        }
        const p = projectPt(r);
        if (!started) {
          ctx.moveTo(p.x, p.y);
          started = true;
        } else {
          ctx.lineTo(p.x, p.y);
        }
      }
      ctx.stroke();
    });

    // 3. Back-hemisphere faint continent outlines for 3D glass depth
    ctx.strokeStyle = palette.landBackStroke;
    ctx.lineWidth = 1;
    continentVectors.forEach((poly) => {
      ctx.beginPath();
      let started = false;
      for (let i = 0; i <= poly.length; i += 1) {
        const r = rotateVec(poly[i % poly.length], tiltX, yaw);
        if (r.z >= 0) {
          started = false;
          continue;
        }
        const p = projectPt(r);
        if (!started) {
          ctx.moveTo(p.x, p.y);
          started = true;
        } else {
          ctx.lineTo(p.x, p.y);
        }
      }
      ctx.stroke();
    });

    // 4. Front-hemisphere crisp continent fills & glowing vector coastlines
    continentVectors.forEach((poly) => {
      // Filled landmass segments visible on front hemisphere (clamped to horizon z = 0)
      const projectedFront = [];
      let hasFront = false;
      for (let i = 0; i < poly.length; i += 1) {
        const r = rotateVec(poly[i], tiltX, yaw);
        if (r.z > 0) hasFront = true;
        // Clamp slightly behind horizon onto sphere rim so shapes stay continuous cleanly
        let clamped = r;
        if (r.z < 0) {
          const rimLen = Math.hypot(r.x, r.y) || 1;
          clamped = { x: r.x / rimLen, y: r.y / rimLen, z: 0 };
        }
        projectedFront.push(projectPt(clamped));
      }

      if (hasFront && projectedFront.length > 2) {
        ctx.beginPath();
        ctx.moveTo(projectedFront[0].x, projectedFront[0].y);
        for (let i = 1; i < projectedFront.length; i += 1) {
          ctx.lineTo(projectedFront[i].x, projectedFront[i].y);
        }
        ctx.closePath();
        ctx.fillStyle = palette.landFill;
        ctx.fill();
      }

      // Crisp front coastline stroke
      ctx.beginPath();
      let started = false;
      for (let i = 0; i <= poly.length; i += 1) {
        const r = rotateVec(poly[i % poly.length], tiltX, yaw);
        if (r.z < 0) {
          started = false;
          continue;
        }
        const p = projectPt(r);
        if (!started) {
          ctx.moveTo(p.x, p.y);
          started = true;
        } else {
          ctx.lineTo(p.x, p.y);
        }
      }
      ctx.strokeStyle = palette.landStroke;
      ctx.lineWidth = 1.45;
      ctx.stroke();
    });

    ctx.restore();

    // 5. Global cyber data arcs + traveling signal packets
    dataArcs.forEach((arc) => {
      ctx.beginPath();
      let started = false;
      const projectedPts = [];
      for (let i = 0; i < arc.pts.length; i += 1) {
        const r = rotateVec(arc.pts[i], tiltX, yaw);
        const p = projectPt(r);
        projectedPts.push({ r, p });
        if (r.z < 0) {
          started = false;
          continue;
        }
        if (!started) {
          ctx.moveTo(p.x, p.y);
          started = true;
        } else {
          ctx.lineTo(p.x, p.y);
        }
      }
      ctx.strokeStyle = palette.arc;
      ctx.lineWidth = 1.4;
      ctx.stroke();

      if (!isReducedMotion) {
        const progress = (t * arc.speed + arc.offset) % 1;
        const idx = Math.min(projectedPts.length - 1, Math.floor(progress * (projectedPts.length - 1)));
        const sample = projectedPts[idx];
        if (sample && sample.r.z > 0) {
          ctx.beginPath();
          ctx.arc(sample.p.x, sample.p.y, 3.1 * sample.p.scale, 0, Math.PI * 2);
          ctx.fillStyle = palette.packet;
          ctx.fill();
        }
      }
    });

    // 6. Pulsing global hub beacons
    hubs.forEach((hub, idx) => {
      const r = rotateVec(hub.vec, tiltX, yaw);
      if (r.z < 0) return;
      const p = projectPt(r);
      const pulse = isReducedMotion ? 1 : 0.65 + 0.35 * Math.sin(t * 2.5 + idx);
      ctx.beginPath();
      ctx.arc(p.x, p.y, 5.5 * p.scale, 0, Math.PI * 2);
      ctx.strokeStyle = palette.hub;
      ctx.globalAlpha = 0.4 * pulse;
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(p.x, p.y, 2.5 * p.scale, 0, Math.PI * 2);
      ctx.fillStyle = palette.hub;
      ctx.globalAlpha = 0.9;
      ctx.fill();
      ctx.globalAlpha = 1;
    });

    // 7. Scroll-parallax background data motes
    cyberBits.forEach((bit) => {
      const drift = isReducedMotion ? 0 : (t * 0.014 * bit.depth) % 1;
      const px = bit.xNorm * width;
      const py = ((bit.yNorm + drift - s * bit.depth * 0.45 + 2) % 1) * height;
      ctx.beginPath();
      ctx.arc(px, py, bit.size, 0, Math.PI * 2);
      ctx.fillStyle = palette.bit;
      ctx.fill();
    });
  }

  function loop(now) {
    if (document.hidden) {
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

  resize();
  start();

  window.addEventListener("resize", () => {
    resize();
    if (isReducedMotion) renderFrame(0);
  });

  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) start();
  });

  window.addEventListener("portfolio:theme", () => {
    if (isReducedMotion || !rafId) renderFrame(performance.now());
  });

  reducedMotionQuery.addEventListener("change", (event) => {
    isReducedMotion = event.matches;
    if (isReducedMotion && rafId) {
      window.cancelAnimationFrame(rafId);
      rafId = null;
      renderFrame(0);
    } else if (!isReducedMotion) {
      start();
    }
  });
})();
