import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useAnimationControls } from "motion/react";
import { sound } from "../lib/sound";

const LINES = [
  "beep boop 👋",
  "hi! I'm Bit.",
  "Mikk built me in an afternoon.",
  "scroll down, the good stuff is there",
  "have you tried the fader?",
  "careful, I'm ticklish",
  "ok that's enough boops",
  "…",
  "fine. one more.",
  "I'm telling Mikk.",
];

/** A little robot whose eyes follow the cursor. Click to boop. */
export function Mascot() {
  const ref = useRef<SVGSVGElement>(null);
  const [eye, setEye] = useState({ x: 0, y: 0 });
  const [blink, setBlink] = useState(false);
  const [boops, setBoops] = useState(0);
  const [line, setLine] = useState<string | null>(null);
  const body = useAnimationControls();
  const hideRef = useRef<number>(0);

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      const r = ref.current?.getBoundingClientRect();
      if (!r) return;
      const dx = e.clientX - (r.left + r.width / 2);
      const dy = e.clientY - (r.top + r.height * 0.45);
      const d = Math.hypot(dx, dy) || 1;
      const m = Math.min(1, d / 300) * 6;
      setEye({ x: (dx / d) * m, y: (dy / d) * m });
    };
    addEventListener("pointermove", onMove);
    let t: number;
    const loop = () => {
      t = window.setTimeout(() => {
        setBlink(true);
        setTimeout(() => setBlink(false), 140);
        loop();
      }, 2200 + Math.random() * 3000);
    };
    loop();
    return () => { removeEventListener("pointermove", onMove); clearTimeout(t); };
  }, []);

  const boop = () => {
    sound.play("boop");
    const n = boops + 1;
    setBoops(n);
    setLine(LINES[Math.min(n - 1, LINES.length - 1)]);
    clearTimeout(hideRef.current);
    hideRef.current = window.setTimeout(() => setLine(null), 2600);
    void body.start({
      scaleX: [1, 1.18, 0.92, 1.04, 1],
      scaleY: [1, 0.82, 1.1, 0.97, 1],
      transition: { duration: 0.55, ease: "easeOut" },
    });
  };

  const happy = boops > 0 && boops < 6;

  return (
    <div className="mascot">
      <AnimatePresence>
        {line && (
          <motion.div
            key={line}
            className="mascot__bubble"
            initial={{ opacity: 0, y: 8, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.95 }}
          >
            {line}
          </motion.div>
        )}
      </AnimatePresence>
      <motion.button
        className="mascot__btn"
        onClick={boop}
        aria-label="Boop Bit the robot"
        animate={{ y: [0, -6, 0] }}
        transition={{ duration: 3.2, repeat: Infinity, ease: "easeInOut" }}
      >
        <motion.svg ref={ref} viewBox="0 0 140 150" width="140" height="150" animate={body} style={{ originY: 1 }}>
          {/* antenna */}
          <line x1="70" y1="22" x2="70" y2="6" stroke="#2a2724" strokeWidth="3" strokeLinecap="round" />
          <motion.circle cx="70" cy="6" r="5" fill="#ff6b2c"
            animate={{ opacity: [1, 0.3, 1] }} transition={{ duration: 1.2, repeat: Infinity }} />
          {/* head */}
          <rect x="14" y="22" width="112" height="86" rx="26" fill="#ede6d6" stroke="#2a2724" strokeWidth="3" />
          <rect x="26" y="34" width="88" height="60" rx="16" fill="#1b1a19" />
          {/* eyes */}
          {[50, 90].map((cx) => (
            <g key={cx} transform={`translate(${eye.x} ${eye.y})`}>
              {blink ? (
                <rect x={cx - 9} y={62} width="18" height="3" rx="1.5" fill="#c6ff3d" />
              ) : happy ? (
                <path d={`M${cx - 9} 67 Q${cx} 54 ${cx + 9} 67`} stroke="#c6ff3d" strokeWidth="4" fill="none" strokeLinecap="round" />
              ) : (
                <rect x={cx - 7} y={54} width="14" height="18" rx="7" fill="#c6ff3d" />
              )}
            </g>
          ))}
          {/* cheeks */}
          <circle cx="36" cy="84" r="5" fill="#ff6b2c" opacity={happy ? 0.9 : 0.35} />
          <circle cx="104" cy="84" r="5" fill="#ff6b2c" opacity={happy ? 0.9 : 0.35} />
          {/* body */}
          <rect x="44" y="108" width="52" height="30" rx="10" fill="#ff6b2c" stroke="#2a2724" strokeWidth="3" />
          <circle cx="60" cy="123" r="3.5" fill="#2a2724" />
          <circle cx="80" cy="123" r="3.5" fill="#2a2724" />
        </motion.svg>
      </motion.button>
      <span className="mascot__hint">{boops === 0 ? "↑ boop me" : `${boops} boop${boops > 1 ? "s" : ""}`}</span>
    </div>
  );
}
