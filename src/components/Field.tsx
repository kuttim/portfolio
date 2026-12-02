import { useEffect, useRef } from "react";

/** Full-screen dot grid that bulges away from the cursor and ripples on click. */
export function Field() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext("2d")!;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const GAP = 30;
    const mouse = { x: -9999, y: -9999, sx: -9999, sy: -9999 };
    const ripples: { x: number; y: number; t: number }[] = [];
    let w = 0, h = 0, dpr = 1, raf = 0;

    const resize = () => {
      dpr = Math.min(devicePixelRatio || 1, 2);
      w = innerWidth;
      h = innerHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    const onMove = (e: PointerEvent) => { mouse.x = e.clientX; mouse.y = e.clientY; };
    const onLeave = () => { mouse.x = mouse.y = -9999; };
    const onDown = (e: PointerEvent) => {
      if ((e.target as HTMLElement).closest("button, a, [role=slider], .card")) return;
      ripples.push({ x: e.clientX, y: e.clientY, t: performance.now() });
    };

    const draw = (now: number) => {
      mouse.sx += (mouse.x - mouse.sx) * 0.15;
      mouse.sy += (mouse.y - mouse.sy) * 0.15;
      ctx.clearRect(0, 0, w, h);
      while (ripples.length && now - ripples[0].t > 2200) ripples.shift();

      const offY = -(scrollY % GAP);
      for (let y = offY; y < h + GAP; y += GAP) {
        for (let x = GAP / 2; x < w; x += GAP) {
          let dx = 0, dy = 0, glow = 0;
          // cursor bulge
          const mx = x - mouse.sx, my = y - mouse.sy;
          const md = Math.hypot(mx, my);
          if (md < 170 && md > 0.01) {
            const f = (1 - md / 170) ** 2;
            dx += (mx / md) * f * 22;
            dy += (my / md) * f * 22;
            glow = Math.max(glow, f);
          }
          // click ripples
          for (const r of ripples) {
            const age = (now - r.t) / 1000;
            const radius = age * 520;
            const rx = x - r.x, ry = y - r.y;
            const rd = Math.hypot(rx, ry) || 1;
            const band = 1 - Math.min(1, Math.abs(rd - radius) / 50);
            if (band > 0) {
              const amp = band * (1 - age / 2.2) * 14;
              dx += (rx / rd) * amp;
              dy += (ry / rd) * amp;
              glow = Math.max(glow, band * (1 - age / 2.2));
            }
          }
          const size = 1.1 + glow * 2.4;
          ctx.fillStyle = glow > 0.05
            ? `rgba(255, ${Math.round(107 + (1 - glow) * 120)}, 44, ${0.25 + glow * 0.75})`
            : "rgba(237, 230, 214, 0.16)";
          ctx.fillRect(x + dx - size / 2, y + dy - size / 2, size, size);
        }
      }
      raf = requestAnimationFrame(draw);
    };

    resize();
    addEventListener("resize", resize);
    addEventListener("pointermove", onMove);
    document.addEventListener("pointerleave", onLeave);
    addEventListener("pointerdown", onDown);
    if (reduce) draw(performance.now()), cancelAnimationFrame(raf);
    else raf = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(raf);
      removeEventListener("resize", resize);
      removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerleave", onLeave);
      removeEventListener("pointerdown", onDown);
    };
  }, []);

  return <canvas ref={ref} className="field" aria-hidden />;
}
