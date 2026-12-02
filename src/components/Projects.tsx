import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { animate, motion, useMotionValue, useMotionValueEvent, useSpring, useTransform } from "motion/react";
import { moreWork, projects, type Cover, type Project } from "../data";
import { sound } from "../lib/sound";

function CoverArt({ kind }: { kind: Cover }) {
  switch (kind) {
    case "orbits":
      return <div className="art art--orbits"><i /><i /><i /><b /></div>;
    case "waves":
      return (
        <div className="art art--waves">
          <svg viewBox="0 0 200 120" preserveAspectRatio="none">
            {[0, 1, 2, 3, 4].map((k) => (
              <path key={k} d={`M0 ${40 + k * 12} Q 25 ${28 + k * 12} 50 ${40 + k * 12} T 100 ${40 + k * 12} T 150 ${40 + k * 12} T 200 ${40 + k * 12} T 250 ${40 + k * 12}`} style={{ animationDelay: `${-k * 0.4}s` }} />
            ))}
          </svg>
        </div>
      );
    case "bars":
      return <div className="art art--bars">{Array.from({ length: 7 }, (_, i) => <i key={i} style={{ animationDelay: `${-i * 0.3}s` }} />)}</div>;
    case "type":
      return <div className="art art--type">Aa</div>;
    case "blob":
      return <div className="art art--blob"><i /></div>;
    case "grid":
      return <div className="art art--grid"><i /></div>;
    case "dots":
      return <div className="art art--dots">{Array.from({ length: 64 }, (_, i) => <i key={i} style={{ animationDelay: `${((i * 37) % 64) * -0.05}s` }} />)}</div>;
  }
}

/** Hardware-style fader with detents. `value` is a 0..1 MotionValue. */
function Fader({ value, stops, onStep }: { value: ReturnType<typeof useMotionValue<number>>; stops: number; onStep: (i: number) => void }) {
  const railRef = useRef<HTMLDivElement>(null);
  const left = useTransform(value, (v) => `${v * 100}%`);
  const lastStop = useRef(0);

  const nearest = (v: number) => Math.round(v * (stops - 1));
  const snapTo = (i: number) => {
    const idx = Math.max(0, Math.min(stops - 1, i));
    void animate(value, idx / (stops - 1), { type: "spring", stiffness: 300, damping: 30 });
  };

  useMotionValueEvent(value, "change", (v) => {
    const s = nearest(v);
    if (s !== lastStop.current) {
      lastStop.current = s;
      sound.play("tick");
      onStep(s);
    }
  });

  const setFromX = (clientX: number) => {
    const r = railRef.current!.getBoundingClientRect();
    value.set(Math.max(0, Math.min(1, (clientX - r.left) / r.width)));
  };

  const onDown = (e: React.PointerEvent) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    setFromX(e.clientX);
    sound.play("click");
  };
  const onMove = (e: React.PointerEvent) => {
    if (e.currentTarget.hasPointerCapture(e.pointerId)) setFromX(e.clientX);
  };
  const onUp = () => snapTo(nearest(value.get()));

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowRight") { e.preventDefault(); snapTo(nearest(value.get()) + 1); }
    if (e.key === "ArrowLeft") { e.preventDefault(); snapTo(nearest(value.get()) - 1); }
  };

  return (
    <div
      className="fader"
      role="slider"
      tabIndex={0}
      aria-label="Scroll through projects"
      aria-valuemin={1}
      aria-valuemax={stops}
      aria-valuenow={lastStop.current + 1}
      onPointerDown={onDown}
      onPointerMove={onMove}
      onPointerUp={onUp}
      onPointerCancel={onUp}
      onKeyDown={onKey}
    >
      <div className="fader__well">
        <div className="fader__rail" ref={railRef}>
          {Array.from({ length: stops }, (_, i) => (
            <span key={i} className="fader__stop" style={{ left: `${(i / (stops - 1)) * 100}%` }} />
          ))}
          <motion.div className="fader__knob" style={{ left }}>
            <i /><i /><i />
          </motion.div>
        </div>
      </div>
      <div className="fader__labels">
        {Array.from({ length: stops }, (_, i) => (
          <button key={i} onPointerDown={(e) => e.stopPropagation()} onClick={() => { sound.play("click"); snapTo(i); }}>
            {String(i + 1).padStart(2, "0")}
          </button>
        ))}
      </div>
    </div>
  );
}

const TAGS: Record<Project["kind"], string> = {
  case: "in production",
  oss: "open source",
  school: "school project",
  lab: "side project",
};

export function Projects() {
  const viewport = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const [maxShift, setMaxShift] = useState(0);
  const [active, setActive] = useState(0);
  const progress = useMotionValue(0);
  const smooth = useSpring(progress, { stiffness: 120, damping: 22, mass: 0.6 });
  const x = useTransform(smooth, (v) => -v * maxShift);

  useLayoutEffect(() => {
    const measure = () => {
      if (!viewport.current || !track.current) return;
      const cs = getComputedStyle(viewport.current);
      const pad = parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight);
      // the track starts after the left padding, and should stop before the right padding
      setMaxShift(Math.max(0, track.current.scrollWidth + pad - viewport.current.clientWidth));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(viewport.current!);
    return () => ro.disconnect();
  }, []);

  // Horizontal trackpad swipes over the strip move the fader too
  useEffect(() => {
    const el = viewport.current!;
    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY) || maxShift === 0) return;
      e.preventDefault();
      progress.set(Math.max(0, Math.min(1, progress.get() + e.deltaX / maxShift)));
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [maxShift, progress]);

  return (
    <section className="section work" id="work">
      <div className="section__head">
        <h2>Selected work <span>real products, school projects &amp; open source</span></h2>
        <p className="work__count">
          <b>{String(active + 1).padStart(2, "0")}</b> / {String(projects.length).padStart(2, "0")}
        </p>
      </div>

      <div className="work__viewport" ref={viewport}>
        <motion.div className="work__track" ref={track} style={{ x }}>
          {projects.map((p, i) => (
            <motion.a
              key={p.title}
              href={p.href ?? "#work"}
              target={p.href ? "_blank" : undefined}
              rel="noreferrer"
              className={`card ${i === active ? "is-active" : ""}`}
              initial={{ opacity: 0, y: 60 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.06, duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
              whileHover={{ y: -10, rotate: i % 2 ? 1 : -1 }}
              onClick={(e) => { if (!p.href) e.preventDefault(); sound.play("click"); }}
              draggable={false}
            >
              <div className="card__cover" style={p.bg ? { background: p.bg } : undefined}>
                {p.image ? (
                  <img className={`card__img card__img--${p.fit ?? "cover"}`} src={p.image} alt={`${p.title} screenshot`} loading="lazy" draggable={false} />
                ) : (
                  p.cover && <CoverArt kind={p.cover} />
                )}
              </div>
              <div className="card__body">
                <div className="card__meta">
                  <span className={`tag tag--${p.kind}`}>{TAGS[p.kind]}</span>
                  <span>{p.year}</span>
                </div>
                <h3>{p.title}</h3>
                <p className="card__org">{p.org}</p>
                <p className="card__blurb">{p.blurb}</p>
              </div>
            </motion.a>
          ))}
        </motion.div>
      </div>

      <Fader value={progress} stops={projects.length} onStep={setActive} />

      <p className="more">
        <span>also on GitHub</span>
        {moreWork.map((m) => (
          <a key={m.title} href={m.href} target="_blank" rel="noreferrer">
            {m.title} <small>{m.note}</small>
          </a>
        ))}
      </p>
    </section>
  );
}
