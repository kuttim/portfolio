import { motion } from "motion/react";
import { profile } from "../data";
import { Mascot } from "./Mascot";

const ease = [0.22, 1, 0.36, 1] as const;

function BouncyWord({ text, delay = 0, instant = false }: { text: string; delay?: number; instant?: boolean }) {
  return (
    <span className="bouncy" aria-label={text}>
      {[...text].map((ch, i) => (
        <motion.span
          key={i}
          aria-hidden
          initial={instant ? false : { y: "110%" }}
          animate={{ y: 0 }}
          transition={{ duration: 0.9, ease, delay: delay + i * 0.035 }}
          whileHover={{ y: -14, rotate: (i % 2 ? 1 : -1) * 8, color: "#ff6b2c", transition: { type: "spring", stiffness: 500, damping: 12 } }}
        >
          {ch === " " ? " " : ch}
        </motion.span>
      ))}
    </span>
  );
}

/** instant: the visitor already watched this page animate on the laptop screen, so don't replay it. */
export function Hero({ instant = false }: { instant?: boolean }) {
  const [first, ...rest] = profile.name.split(" ");
  return (
    <section className="hero" id="top">

      <Mascot />

      <h1 className="hero__name">
        <BouncyWord text={first} delay={0.1} instant={instant} />
        <BouncyWord text={rest.join(" ")} delay={0.3} instant={instant} />
      </h1>

      <motion.p
        className="hero__title"
        initial={instant ? false : { opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.7, duration: 0.8 }}
      >
        {profile.title}
      </motion.p>

      <p className="hero__tagline">
        {profile.tagline.map((t, i) => (
          <motion.span
            key={t}
            initial={instant ? false : { opacity: 0, y: 14, filter: "blur(6px)" }}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            transition={{ delay: 0.9 + i * 0.15, duration: 0.8, ease }}
          >
            {t.split(/(\*[^*]+\*)/).map((part, k) =>
              part.startsWith("*") ? <mark key={k}>{part.slice(1, -1)}</mark> : part,
            )}{" "}
          </motion.span>
        ))}
      </p>

      <motion.a
        href="#work"
        className="hero__scroll"
        initial={instant ? false : { opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1.6 }}
      >
        <span>scroll</span>
        <motion.i animate={{ y: [0, 8, 0] }} transition={{ duration: 1.6, repeat: Infinity }}>↓</motion.i>
      </motion.a>
    </section>
  );
}
