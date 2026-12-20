type RgbTuple = readonly [number, number, number];

interface ClearZone {
  readonly left: number;
  readonly right: number;
  readonly top: number;
  readonly bottom: number;
}

interface SoftZone {
  readonly cx: number;
  readonly cy: number;
  readonly rx: number;
  readonly ry: number;
}

interface VectorFieldState {
  readonly el: HTMLCanvasElement;
  readonly host: HTMLElement;
  readonly ctx: CanvasRenderingContext2D | null;
  w: number;
  h: number;
  clearZones: ClearZone[];
  softZones: SoftZone[];
  visible: boolean;
  readonly phase: number;
}

interface PointerState {
  x: number;
  y: number;
  active: boolean;
}

function clearAlpha(x: number, y: number, zones: readonly ClearZone[]): number {
  let minA = 1;
  for (let i = 0; i < zones.length; i += 1) {
    const z = zones[i];
    if (!z) continue;
    const dx = x < z.left ? z.left - x : x > z.right ? x - z.right : 0;
    const dy = y < z.top ? z.top - y : y > z.bottom ? y - z.bottom : 0;
    if (dx === 0 && dy === 0) return 0;
    const dist = Math.sqrt(dx * dx + dy * dy);
    if (dist < 42) {
      const a = dist / 42;
      if (a < minA) minA = a;
    }
  }
  return minA;
}

function softFactor(x: number, y: number, zones: readonly SoftZone[]): number {
  let minF = 1;
  for (let i = 0; i < zones.length; i += 1) {
    const z = zones[i];
    if (!z) continue;
    const nx = (x - z.cx) / z.rx;
    const ny = (y - z.cy) / z.ry;
    const d = Math.sqrt(nx * nx + ny * ny);
    if (d < 1.35) {
      const t = Math.max(0, Math.min(1, (d - 0.55) / 0.8));
      const f = 0.24 + 0.76 * (t * t * (3 - 2 * t));
      if (f < minF) minF = f;
    }
  }
  return minF;
}

function lerpRGB(a: RgbTuple, b: RgbTuple, t: number, alpha: number): string {
  const r = Math.round(a[0] + (b[0] - a[0]) * t);
  const g = Math.round(a[1] + (b[1] - a[1]) * t);
  const bl = Math.round(a[2] + (b[2] - a[2]) * t);
  return `rgba(${r},${g},${bl},${alpha.toFixed(2)})`;
}

export function initVectorFields(prefersReduced: boolean): () => void {
  const canvases = Array.from(document.querySelectorAll<HTMLCanvasElement>('.vf-canvas'));
  if (!canvases.length) {
    return () => {};
  }

  const pointer: PointerState = { x: -9999, y: -9999, active: false };
  window.addEventListener(
    'pointermove',
    (e: PointerEvent) => {
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      pointer.active = true;
    },
    { passive: true },
  );
  window.addEventListener('pointerleave', () => {
    pointer.active = false;
  });

  const fields: VectorFieldState[] = [];
  canvases.forEach((canvas, idx) => {
    const host = canvas.parentElement;
    if (!host) return;
    fields.push({
      el: canvas,
      host,
      ctx: canvas.getContext('2d'),
      w: 0,
      h: 0,
      clearZones: [],
      softZones: [],
      visible: true,
      phase: idx * 1.15,
    });
  });

  function measure(): void {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    fields.forEach((f) => {
      const hostRect = f.host.getBoundingClientRect();
      f.w = Math.max(1, Math.round(hostRect.width));
      f.h = Math.max(1, Math.round(hostRect.height));
      f.el.width = Math.round(f.w * dpr);
      f.el.height = Math.round(f.h * dpr);
      if (f.ctx) f.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const clears = f.host.querySelectorAll<HTMLElement>('[data-vf-clear]');
      f.clearZones = Array.from(clears).map((el) => {
        const r = el.getBoundingClientRect();
        return {
          left: r.left - hostRect.left - 18,
          right: r.right - hostRect.left + 18,
          top: r.top - hostRect.top - 14,
          bottom: r.bottom - hostRect.top + 14,
        };
      });

      const softs = f.host.querySelectorAll<HTMLElement>('[data-vf-soft]');
      f.softZones = Array.from(softs).map((el) => {
        const r = el.getBoundingClientRect();
        return {
          cx: (r.left + r.right) * 0.5 - hostRect.left,
          cy: (r.top + r.bottom) * 0.5 - hostRect.top,
          rx: Math.max(1, r.width * 0.5 + 28),
          ry: Math.max(1, r.height * 0.5 + 22),
        };
      });
    });
  }

  function drawField(f: VectorFieldState, timeSec: number): void {
    const ctx = f.ctx;
    if (!ctx || !f.w || !f.h) return;

    const dark = document.documentElement.getAttribute('data-theme') === 'dark';

    const grayRGB: RgbTuple = dark ? [46, 51, 48] : [204, 208, 205];
    const blackRGB: RgbTuple = dark ? [136, 144, 139] : [22, 26, 23];
    const deepGreenRGB: RgbTuple = dark ? [36, 150, 92] : [18, 92, 52];
    const greenRGB: RgbTuple = dark ? [67, 217, 140] : [22, 138, 73];
    const peakGreenRGB: RgbTuple = dark ? [98, 232, 162] : [26, 158, 86];

    ctx.clearRect(0, 0, f.w, f.h);
    ctx.lineWidth = 1.25;
    ctx.lineCap = 'round';

    const stepX = 18;
    const stepY = 18;
    const halfLen = 4.6;
    const rect = f.el.getBoundingClientRect();
    const localPx = pointer.x - rect.left;
    const localPy = pointer.y - rect.top;

    for (let y = 10; y < f.h; y += stepY) {
      const ny = y / f.h;
      for (let x = 10; x < f.w; x += stepX) {
        let alpha = f.clearZones.length ? clearAlpha(x, y, f.clearZones) : 1;
        if (alpha <= 0.04) continue;
        const soft = f.softZones.length ? softFactor(x, y, f.softZones) : 1;
        alpha *= soft;

        const nx = x / f.w;
        const diag = nx * 1.15 + ny * 0.85 - 1.04;
        const wave = Math.sin(nx * 3.0 - ny * 2.2 + timeSec * 0.42 + f.phase) * 0.22;
        const distBand = Math.abs(diag + wave);
        let band = Math.max(0, 1 - distBand * 3.0);
        band = band * band;

        let pInfluence = 0;
        let pAngle = 0;
        if (
          pointer.active &&
          localPx > -180 &&
          localPx < f.w + 180 &&
          localPy > -180 &&
          localPy < f.h + 180
        ) {
          const dx = x - localPx;
          const dy = y - localPy;
          const d2 = dx * dx + dy * dy;
          if (d2 < 32400) {
            pInfluence = Math.pow(1 - Math.sqrt(d2) / 180, 2);
            pAngle = Math.atan2(dy, dx) * 0.52;
          }
        }

        const energy = Math.min(1, band + pInfluence * 0.72) * soft;
        const angle = energy * 1.12 + pAngle * pInfluence;

        if (energy < 0.05) {
          ctx.strokeStyle = lerpRGB(grayRGB, grayRGB, 0, alpha);
        } else if (energy < 0.24) {
          ctx.strokeStyle = lerpRGB(grayRGB, blackRGB, (energy - 0.05) / 0.19, alpha);
        } else if (energy < 0.42) {
          ctx.strokeStyle = lerpRGB(blackRGB, deepGreenRGB, (energy - 0.24) / 0.18, alpha);
        } else if (energy < 0.78) {
          ctx.strokeStyle = lerpRGB(deepGreenRGB, greenRGB, (energy - 0.42) / 0.36, alpha);
        } else {
          ctx.strokeStyle = lerpRGB(greenRGB, peakGreenRGB, (energy - 0.78) / 0.22, alpha);
        }

        const sinA = Math.sin(angle);
        const cosA = Math.cos(angle);
        const dxL = sinA * halfLen;
        const dyL = cosA * halfLen;

        ctx.beginPath();
        ctx.moveTo(x - dxL, y - dyL);
        ctx.lineTo(x + dxL, y + dyL);
        ctx.stroke();
      }
    }
  }

  measure();
  window.addEventListener('resize', () => {
    measure();
    fields.forEach((f) => drawField(f, 0.8));
  });

  const start = performance.now();
  const redrawAll = (): void => {
    const t = (performance.now() - start) / 1000;
    fields.forEach((f) => drawField(f, prefersReduced ? 0.8 : t));
  };

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => {
      measure();
      redrawAll();
    });
  }

  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          fields.forEach((f) => {
            if (f.el === entry.target) f.visible = entry.isIntersecting;
          });
        });
      },
      { rootMargin: '80px' },
    );
    fields.forEach((f) => io.observe(f.el));
  }

  if (prefersReduced) {
    fields.forEach((f) => drawField(f, 0.8));
    return redrawAll;
  }

  let lastFrame = 0;
  function loop(now: number): void {
    if (now - lastFrame > 42) {
      lastFrame = now;
      const t = (now - start) / 1000;
      fields.forEach((f) => {
        if (f.visible) drawField(f, t);
      });
    }
    window.requestAnimationFrame(loop);
  }
  window.requestAnimationFrame(loop);

  return redrawAll;
}
