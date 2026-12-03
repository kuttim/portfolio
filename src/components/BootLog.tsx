import * as THREE from "three";

export type BootLine = { text: string; status?: "ok" | "warn"; gap?: number; spaceBefore?: boolean };

// Made-up boot log drawn onto the laptop screen. One line at a time, ms between lines in `gap`.
export const BOOT_LINES: BootLine[] = [
  { text: "MIKK-BIOS v2.6.1  (c) 2026", gap: 470 },
  { text: "cpu0: coffee-powered @ 3.2GHz", status: "ok", gap: 570 },
  { text: "mounting /dev/work", status: "ok", gap: 450 },
  { text: "mounting /dev/experience", status: "ok", gap: 450 },
  { text: "starting desk-lamp.service", status: "ok", gap: 450 },
  { text: "starting plant-watering.service (overdue)", status: "warn", gap: 570 },
  { text: "net: licenseledger.app", status: "ok", gap: 450 },
  { text: "warming up cursor", status: "ok", gap: 510 },
  { text: "welcome, visitor.", gap: 570, spaceBefore: true },
  { text: "$ ./portfolio --open", gap: 570 },
];

const HEIGHT = 1440; // canvas px, so the screen stays sharp when the camera fills the window with it
const STATUS_COL = 46; // characters from the left where [ ok ] lines up

/** A canvas texture for the laptop screen that redraws as lines are revealed. */
export function makeBootScreen() {
  const canvas = document.createElement("canvas");
  canvas.width = 2304;
  canvas.height = HEIGHT;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;

  let shown = 0;
  let cursorOn = true;

  const draw = () => {
    const ctx = canvas.getContext("2d")!;
    const w = canvas.width;
    const h = canvas.height;
    const f = h * 0.034;
    ctx.fillStyle = "#050705";
    ctx.fillRect(0, 0, w, h);

    ctx.textBaseline = "top";
    const base = `"JetBrains Mono", ui-monospace, monospace`;
    ctx.font = `500 ${f}px ${base}`;
    const cw = ctx.measureText("M").width;
    const x0 = w * 0.05;
    const lh = f * 1.5;
    let y = h * 0.07;

    ctx.shadowColor = "rgba(125, 255, 138, 0.45)";
    ctx.shadowBlur = f * 0.3;
    for (let i = 0; i < shown; i++) {
      const l = BOOT_LINES[i];
      if (l.spaceBefore) y += lh; // blank row, so the cursor never sits alone on an empty line
      const cmd = l.text.startsWith("$");
      ctx.font = `${cmd ? 700 : 500} ${f}px ${base}`;
      ctx.fillStyle = cmd ? "#e6ffe9" : "#b9f5c0";
      ctx.fillText(l.text, x0, y);
      if (l.status) {
        ctx.fillStyle = l.status === "ok" ? "#7dff8a" : "#ffd166";
        ctx.fillText(l.status === "ok" ? "[ ok ]" : "[warn]", x0 + cw * STATUS_COL, y);
      }
      if (i === shown - 1 && cursorOn) {
        ctx.fillStyle = "#7dff8a";
        const endX = x0 + cw * (cmd || !l.status ? l.text.length + 1 : STATUS_COL + 7);
        ctx.fillRect(endX, y + f * 0.05, cw * 0.8, f * 1.1);
      }
      y += lh;
    }
    ctx.shadowBlur = 0;

    // faint scanlines
    ctx.fillStyle = "rgba(0, 0, 0, 0.16)";
    const step = Math.round(h / 240);
    for (let sy = 0; sy < h; sy += step) ctx.fillRect(0, sy, w, Math.max(1, step / 3));

    texture.needsUpdate = true;
  };

  draw();
  void document.fonts?.load(`500 40px "JetBrains Mono"`).then(draw);

  return {
    texture,
    draw,
    /** Match the screen's aspect so text isn't stretched. */
    setAspect(aspect: number) {
      const w = Math.round(HEIGHT * aspect);
      if (canvas.width !== w) {
        canvas.width = w;
        draw();
      }
    },
    show(n: number) { shown = n; cursorOn = true; draw(); },
    blink() { cursorOn = !cursorOn; draw(); },
    dispose() { texture.dispose(); },
  };
}
