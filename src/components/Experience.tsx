import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { experience } from "../data";
import { sound } from "../lib/sound";

export function Experience() {
  const [open, setOpen] = useState<number | null>(0);
  const first = experience[experience.length - 1].period.split("—")[0].trim();

  const toggle = (i: number) => {
    sound.play(open === i ? "close" : "open");
    setOpen(open === i ? null : i);
  };

  return (
    <section className="section exp" id="experience">
      <motion.div
        className="term"
        initial={{ opacity: 0, y: 40 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-80px" }}
        transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
      >
        <div className="term__head">
          <span className="term__prompt">~/experience</span>
          <span className="term__hint">click a folder</span>
        </div>
        <ul className="tree">
          {experience.map((job, i) => {
            const last = i === experience.length - 1;
            const isOpen = open === i;
            return (
              <li key={job.dir}>
                <button className={`tree__row ${isOpen ? "is-open" : ""}`} onClick={() => toggle(i)} aria-expanded={isOpen}>
                  <span className="tree__branch">{i === 0 ? "├─>" : last ? "└──" : "├──"}</span>
                  <span className="tree__dir">{job.dir}</span>
                  <span className="tree__period">{job.period}</span>
                  <motion.span className="tree__toggle" animate={{ rotate: isOpen ? 45 : 0 }}>+</motion.span>
                </button>
                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      className="tree__body"
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                    >
                      <div className="tree__inner">
                        <p className="tree__role">
                          <span className="tree__pipe">{last ? " " : "│"}</span> <b>{job.role}</b>
                        </p>
                        {job.notes.map((n, k) => (
                          <motion.p
                            className="tree__note"
                            key={n}
                            initial={{ opacity: 0, x: -10 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: 0.1 + k * 0.07 }}
                          >
                            <span className="tree__pipe">{last ? " " : "│"}</span><span className="tree__text"><span className="tree__bullet">›</span> {n}</span>
                          </motion.p>
                        ))}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </li>
            );
          })}
        </ul>
        <div className="term__foot">
          {experience.length} stops · since {first}
          <span className="caret" />
        </div>
      </motion.div>
    </section>
  );
}
