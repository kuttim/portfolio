import { profile } from "../data";
import { sound } from "../lib/sound";

export function Contact() {
  return (
    <section className="section" id="contact">
      <p className="cmd"><span>$</span> mail -s "hello" {profile.handle}</p>
      <div className="mail">
        <h2>Have something worth building?</h2>
        <div className="hero__cta">
          <a className="btn btn--solid" href={`mailto:${profile.email}`} onClick={() => sound.play("click")}>{profile.email}</a>
          {profile.socials.map((s) => (
            <a key={s.label} className="btn" href={s.href} target="_blank" rel="noreferrer" onClick={() => sound.play("click")}>
              {s.label.toLowerCase()} ↗
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}
