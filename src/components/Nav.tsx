import { useEffect, useState } from "react";
import { motion, useScroll, useSpring } from "motion/react";
import { profile } from "../data";
import { sound } from "../lib/sound";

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

const LINKS = [
  { id: "work", label: "work" },
  { id: "experience", label: "experience" },
  { id: "contact", label: "contact" },
];

export function Nav() {
  const [soundOn, setSoundOn] = useState(sound.enabled);
  const time = useClock(profile.timezone);
  const active = useActiveSection(["top", ...LINKS.map((l) => l.id)]);

  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 200, damping: 30 });

  useEffect(() => sound.subscribe(setSoundOn), []);

  const toggleSound = () => {
    sound.setEnabled(!soundOn);
    if (!soundOn) sound.play("toggle");
  };
  const tick = () => sound.play("tick");

  return (
    <header className="bar">
      <motion.div className="bar__progress" style={{ scaleX }} aria-hidden />
      <a href="#top" className="bar__prompt" onClick={tick}>
        <b>{profile.handle}@portfolio</b>:~$
      </a>
      <nav className="bar__nav" aria-label="Sections">
        {LINKS.map((l, i) => (
          <a
            key={l.id}
            href={`#${l.id}`}
            className={active === l.id ? "is-active" : ""}
            aria-current={active === l.id ? "true" : undefined}
            onClick={tick}
          >
            [{i + 1}] {l.label}
          </a>
        ))}
      </nav>
      <div className="bar__right">
        <span className="bar__time" title={`Local time in ${profile.location}`}>{time} {profile.location.split(",")[0]}</span>
        <button onClick={toggleSound} aria-pressed={soundOn} aria-label={soundOn ? "Sound on" : "Sound off"}>
          [snd:{soundOn ? "on" : "off"}]
        </button>
      </div>
    </header>
  );
}
