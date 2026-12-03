import { useEffect, useState } from "react";
import { profile } from "../data";
import { sound } from "../lib/sound";

const reduceMotion = typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Types `text` out one character at a time, then calls onDone. */
function Typed({ text, instant, onDone }: { text: string; instant: boolean; onDone: () => void }) {
  const [n, setN] = useState(instant ? text.length : 0);
  useEffect(() => {
    if (instant) { onDone(); return; }
    if (n >= text.length) {
      const t = setTimeout(onDone, 260);
      return () => clearTimeout(t);
    }
    const t = setTimeout(() => setN(n + 1), 38);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [n, instant]);
  return <>{text.slice(0, n)}</>;
}

const COMMANDS = ["whoami", "cat role.txt", "echo $LOCATION"];

/** instant: the visitor already watched this page animate on the laptop screen, so don't replay it. */
export function Hero({ instant = false }: { instant?: boolean }) {
  const skip = instant || reduceMotion;
  const [stage, setStage] = useState(skip ? COMMANDS.length : 0);
  const next = () => setStage((s) => s + 1);

  const line = (i: number) =>
    stage >= i && (
      <p className="cmd">
        <span>$</span>{" "}
        {stage === i ? <Typed text={COMMANDS[i]} instant={false} onDone={next} /> : COMMANDS[i]}
        {stage === i && <i className="cursor" />}
      </p>
    );

  return (
    <section className="hero" id="top">
      {line(0)}
      {stage > 0 && <h1 className="hero__name">{profile.name}{stage >= COMMANDS.length && <i className="cursor" />}</h1>}

      {line(1)}
      {stage > 1 && <p className="hero__role">{profile.title}. {profile.tagline.join(" ").replace(/\*/g, "")}</p>}

      {line(2)}
      {stage > 2 && <p>{profile.location}</p>}

      {stage >= COMMANDS.length && (
        <div className="hero__cta">
          <a className="btn btn--solid" href="#work" onClick={() => sound.play("click")}>./view-work.sh</a>
          {profile.socials.map((s) => (
            <a key={s.label} className="btn" href={s.href} target="_blank" rel="noreferrer" onClick={() => sound.play("click")}>
              {s.label.toLowerCase()} ↗
            </a>
          ))}
        </div>
      )}
    </section>
  );
}
