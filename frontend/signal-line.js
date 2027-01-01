/**
 * Realistic ECG Heartbeat Pulse Line for Footer Divider
 * Renders a subtle horizontal baseline with an oscilloscope sweep tracing
 * realistic P-Q-R-S-T cardiac waveforms, phosphor fade trail, and glowing lead tip.
 */
(function () {
  const canvas = document.getElementById("footer-pulse-canvas");
  if (!canvas) return;

  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const footer = canvas.closest(".site-footer") || canvas;
  const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  let isReducedMotion = reducedMotionQuery.matches;
  let isVisible = true;
  let width = 0;
  let height = 0;
  let dpr = 1;
  let rafId = null;

  function getPalette() {
    const isLight = document.documentElement.getAttribute("data-theme") === "light";
    return isLight
      ? {
          baseLine: "rgba(15, 23, 42, 0.1)",
          glow: "rgba(2, 132, 199, 0.35)",
          stroke: "#0284c7",
          strokeAccent: "#059669",
          tipCore: "#ffffff",
          tipHalo: "rgba(2, 132, 199, 0.55)"
        }
      : {
          baseLine: "rgba(148, 210, 255, 0.14)",
          glow: "rgba(56, 189, 248, 0.55)",
          stroke: "#38bdf8",
          strokeAccent: "#34d399",
          tipCore: "#ffffff",
          tipHalo: "rgba(52, 211, 153, 0.65)"
        };
  }

  function resize() {
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = rect.width;
    height = rect.height;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  // Realistic P-Q-R-S-T ECG waveform value (-1 to +1, where negative is upward spike on canvas)
  function sampleEcg(localPhase) {
    // Gaussian helper for smooth physiological curves
    const gauss = (x, mu, sigma) => Math.exp(-0.5 * Math.pow((x - mu) / sigma, 2));

    // P wave (small upward bump)
    const pWave = -0.18 * gauss(localPhase, 0.18, 0.032);
    // Q dip (sharp small downward dip)
    const qDip = 0.2 * gauss(localPhase, 0.295, 0.011);
    // R peak (tall sharp upward spike)
    const rPeak = -1.0 * gauss(localPhase, 0.33, 0.013);
    // S dip (sharp downward overshoot)
    const sDip = 0.42 * gauss(localPhase, 0.365, 0.012);
    // T wave (smooth broader recovery bump)
    const tWave = -0.26 * gauss(localPhase, 0.52, 0.048);

    return pWave + qDip + rPeak + sDip + tWave;
  }

  function getWaveY(x, midY, amp, beatSpacing) {
    const cyclePos = (x % beatSpacing) / beatSpacing;
    // Concentrate ECG complex inside [0.22 .. 0.72] of each beat cycle, flat baseline elsewhere
    const val = sampleEcg(cyclePos);
    return midY + val * amp;
  }

  function renderFrame(timeMs) {
    if (!width || !height) return;
    const t = timeMs * 0.001;
    const palette = getPalette();
    const midY = height * 0.54;
    const amp = height * 0.4;
    const beatSpacing = Math.max(240, Math.min(340, width / 4.2));

    ctx.clearRect(0, 0, width, height);

    // 1. Subtle resting baseline across full width
    ctx.beginPath();
    ctx.moveTo(0, midY);
    ctx.lineTo(width, midY);
    ctx.strokeStyle = palette.baseLine;
    ctx.lineWidth = 1;
    ctx.stroke();

    if (isReducedMotion) {
      // Static crisp ECG wave across center
      ctx.beginPath();
      for (let x = 0; x <= width; x += 2) {
        const y = getWaveY(x, midY, amp, beatSpacing);
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = palette.stroke;
      ctx.lineWidth = 1.6;
      ctx.stroke();
      return;
    }

    // 2. Oscilloscope sweep head + fading phosphor trail
    const sweepSpeed = 210; // px per second
    const trailLength = Math.min(360, width * 0.42);
    const totalCycle = width + trailLength * 0.35;
    const headX = (t * sweepSpeed) % totalCycle;
    const tailStart = headX - trailLength;

    const startX = Math.max(0, Math.floor(tailStart));
    const endX = Math.min(width, Math.ceil(headX));

    if (endX > startX + 2) {
      // Draw glowing phosphor trail segment by segment for smooth alpha fade
      ctx.save();
      ctx.lineCap = "round";
      ctx.lineJoin = "round";

      const step = 2;
      let prevX = startX;
      let prevY = getWaveY(prevX, midY, amp, beatSpacing);

      for (let x = startX + step; x <= endX; x += step) {
        const y = getWaveY(x, midY, amp, beatSpacing);
        const progress = Math.max(0, Math.min(1, (x - tailStart) / trailLength));
        const alpha = Math.pow(progress, 1.8);

        ctx.beginPath();
        ctx.moveTo(prevX, prevY);
        ctx.lineTo(x, y);
        ctx.strokeStyle = progress > 0.72 ? palette.strokeAccent : palette.stroke;
        ctx.globalAlpha = alpha * 0.95;
        ctx.lineWidth = 1.1 + progress * 1.3;
        ctx.shadowColor = palette.glow;
        ctx.shadowBlur = progress > 0.55 ? 8 : 0;
        ctx.stroke();

        prevX = x;
        prevY = y;
      }
      ctx.restore();

      // 3. Glowing lead pulse spark at the active tip
      if (headX >= 0 && headX <= width) {
        const tipY = getWaveY(headX, midY, amp, beatSpacing);
        const halo = ctx.createRadialGradient(headX, tipY, 0, headX, tipY, 13);
        halo.addColorStop(0, palette.tipCore);
        halo.addColorStop(0.28, palette.tipHalo);
        halo.addColorStop(1, "transparent");

        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(headX, tipY, 13, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = palette.tipCore;
        ctx.beginPath();
        ctx.arc(headX, tipY, 2.3, 0, Math.PI * 2);
        ctx.fill();
      }
    }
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

  resize();
  start();

  window.addEventListener("resize", () => {
    resize();
    if (isReducedMotion) renderFrame(0);
  });

  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          isVisible = entry.isIntersecting;
          if (isVisible) start();
        });
      },
      { threshold: 0.01 }
    );
    observer.observe(footer);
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
