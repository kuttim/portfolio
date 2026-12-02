import { lazy, Suspense, useCallback, useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Field } from "./components/Field";
import { Nav } from "./components/Nav";
import { Hero } from "./components/Hero";
import { Projects } from "./components/Projects";
import { Experience } from "./components/Experience";
import { profile } from "./data";

// The 3D intro (three.js) is code-split so the main site stays light.
const DeskIntro = lazy(() => import("./components/DeskIntro"));

// Show the intro once per browser session (add ?nointro to the URL to skip it)
const shouldShowIntro = () =>
  !sessionStorage.getItem("seen-intro") && !new URLSearchParams(location.search).has("nointro");

export default function App() {
  const [intro, setIntro] = useState(shouldShowIntro);
  // The real site mounts as soon as the portal opens, so the portal reveals the live page.
  const [siteOn, setSiteOn] = useState(() => !shouldShowIntro());

  // true when the page was reached by zooming into the laptop: its entrance already played on the screen
  const [fromDesk, setFromDesk] = useState(false);

  const openPortal = useCallback(() => {
    setFromDesk(true);
    setSiteOn(true);
  }, []);
  const done = useCallback(() => {
    sessionStorage.setItem("seen-intro", "1");
    setSiteOn(true);
    setIntro(false);
  }, []);

  // No scrolling the page hiding behind the intro
  useEffect(() => {
    document.documentElement.style.overflow = intro ? "hidden" : "";
    return () => { document.documentElement.style.overflow = ""; };
  }, [intro]);

  return (
    <>
      <div className="grain" aria-hidden />
      <AnimatePresence>
        {intro && (
          <motion.div
            key="intro"
            className="intro-shell"
            exit={{ opacity: 0 }}
            transition={{ duration: 0.45, ease: "easeOut" }}
          >
            <Suspense fallback={<div className="intro-loading">setting up the desk…</div>}>
              <DeskIntro onDone={done} onPortal={openPortal} />
            </Suspense>
          </motion.div>
        )}
      </AnimatePresence>
      {siteOn && (
        <>
          <Field />
          <Nav />
          <main>
            <Hero instant={fromDesk} />
            <Projects />
            <Experience />
          </main>
          <footer className="footer">
            <span>© {new Date().getFullYear()} {profile.name}</span>
            <span>built with react, three.js, motion &amp; too many tokens</span>
            <button onClick={() => { sessionStorage.removeItem("seen-intro"); location.reload(); }}>replay intro ↺</button>
          </footer>
        </>
      )}
    </>
  );
}
