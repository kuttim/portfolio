import { useEffect, useRef, useState, type ReactNode } from "react";
import { motion, useMotionValue, useScroll, useSpring, useTransform, type MotionValue } from "motion/react";
import { profile } from "../data";
import { sound } from "../lib/sound";

/* ───────── tiny inline icons ───────── */

const Home = () => (
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden><path d="M3 11.2 12 3l9 8.2V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" /></svg>
);
const Grid = () => (
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden>
    <rect x="3" y="3" width="8" height="8" rx="2.2" /><rect x="13" y="3" width="8" height="8" rx="2.2" />
    <rect x="3" y="13" width="8" height="8" rx="2.2" /><rect x="13" y="13" width="8" height="8" rx="2.2" />
  </svg>
);
const Terminal = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="M5 7l6 5-6 5" /><path d="M13 18h7" />
  </svg>
);
const GitHub = () => (
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden>
    <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" />
  </svg>
);
const LinkedIn = () => (
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden>
    <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
  </svg>
);
const Speaker = ({ on }: { on: boolean }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5H4z" fill="currentColor" />
    {on ? (
      <>
        <path d="M15.5 9a4 4 0 0 1 0 6" />
        <path d="M18.2 6.5a7.5 7.5 0 0 1 0 11" />
      </>
    ) : (
      <path d="M16 9.5l5 5M21 9.5l-5 5" />
    )}
  </svg>
);

/* ───────── hooks ───────── */

function useClock(tz: string) {
  const fmt = () =>
    new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: tz }).format(new Date());
  const [t, setT] = useState(fmt);
  useEffect(() => {
    const id = setInterval(() => setT(fmt()), 15_000);
    return () => clearInterval(id);
  });
  return t;
}

/** Which section is under the middle of the viewport. */
function useActiveSection(ids: string[]) {
  const [active, setActive] = useState(ids[0]);
  useEffect(() => {
    const obs = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && setActive(e.target.id)),
      { rootMargin: "-45% 0px -50% 0px" },
    );
    ids.forEach((id) => {
      const el = document.getElementById(id);
      if (el) obs.observe(el);
    });
    return () => obs.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return active;
}

/* ───────── dock ───────── */

const small = typeof innerWidth !== "undefined" && innerWidth < 560;
const BASE = small ? 42 : 48;
const PEAK = small ? 52 : 76;
const reduceMotion = typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;

function DockItem({ mouseX, label, children, active, href, external, onClick, pressed }: {
  mouseX: MotionValue<number>;
  label: string;
  children: ReactNode;
  active?: boolean;
  href?: string;
  external?: boolean;
  onClick?: () => void;
  pressed?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  // distance from the pointer to this tile's centre -> how much it grows (macOS dock style)
  const distance = useTransform(mouseX, (x) => {
    const r = ref.current?.getBoundingClientRect();
    return r ? x - (r.left + r.width / 2) : Infinity;
  });
  const target = useTransform(distance, [-150, 0, 150], [BASE, PEAK, BASE]);
  const size = useSpring(target, { mass: 0.12, stiffness: 220, damping: 15 });

  return (
    <motion.div className="dock__slot" ref={ref} style={{ width: size, height: size }}>
      {href ? (
        <a
          className={`dock__tile ${active ? "is-active" : ""}`}
          href={href}
          target={external ? "_blank" : undefined}
          rel={external ? "noreferrer" : undefined}
          aria-label={label}
          aria-current={active ? "true" : undefined}
          onClick={onClick}
        >
          {children}
        </a>
      ) : (
        <button className={`dock__tile ${pressed ? "is-on" : ""}`} onClick={onClick} aria-label={label} aria-pressed={pressed}>
          {children}
        </button>
      )}
      <span className="dock__tip">{label}</span>
      {active && <i className="dock__dot" />}
    </motion.div>
  );
}

const SECTIONS = [
  { id: "top", label: "Intro", icon: <Home /> },
  { id: "work", label: "Work", icon: <Grid /> },
  { id: "experience", label: "Experience", icon: <Terminal /> },
];

export function Nav() {
  const mouseX = useMotionValue(Infinity);
  const [soundOn, setSoundOn] = useState(sound.enabled);
  const time = useClock(profile.timezone);
  const active = useActiveSection(SECTIONS.map((s) => s.id));
  const github = profile.socials.find((s) => s.label === "GitHub");
  const linkedin = profile.socials.find((s) => s.label === "LinkedIn");

  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 200, damping: 30 });

  useEffect(() => sound.subscribe(setSoundOn), []);

  const toggleSound = () => {
    sound.setEnabled(!soundOn);
    if (!soundOn) sound.play("toggle");
  };
  const tick = () => sound.play("tick");

  const initials = profile.name.split(" ").map((w) => w[0]).join("");

  return (
    <>
      <motion.div className="progress" style={{ scaleX }} />

      <a href="#top" className="brand" onClick={tick} aria-label={`${profile.name}, back to top`}>
        <span className="brand__mark">{initials}</span>
        <span className="brand__who">
          <b>{profile.name}</b>
          <small>{profile.role}</small>
        </span>
      </a>

      <div className="clock" title={`Local time in ${profile.location}`}>
        <i /> {time} <span>{profile.location.split(",")[0]}</span>
      </div>

      <motion.nav
        className="dock"
        aria-label="Sections and links"
        initial={{ y: 90, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.2, duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
        onMouseMove={(e) => { if (!reduceMotion) mouseX.set(e.clientX); }}
        onMouseLeave={() => mouseX.set(Infinity)}
      >
        {SECTIONS.map((s) => (
          <DockItem key={s.id} mouseX={mouseX} label={s.label} href={`#${s.id}`} active={active === s.id} onClick={tick}>
            {s.icon}
          </DockItem>
        ))}
        <span className="dock__sep" />
        {github && (
          <DockItem mouseX={mouseX} label="GitHub" href={github.href} external onClick={() => sound.play("click")}>
            <GitHub />
          </DockItem>
        )}
        {linkedin && (
          <DockItem mouseX={mouseX} label="LinkedIn" href={linkedin.href} external onClick={() => sound.play("click")}>
            <LinkedIn />
          </DockItem>
        )}
        <span className="dock__sep" />
        <DockItem mouseX={mouseX} label={soundOn ? "Sound on" : "Sound off"} onClick={toggleSound} pressed={soundOn}>
          <Speaker on={soundOn} />
        </DockItem>
      </motion.nav>
    </>
  );
}
