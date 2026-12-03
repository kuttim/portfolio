import { useState, type FormEvent } from "react";
import { profile } from "../data";
import { sound } from "../lib/sound";

type Status = "idle" | "sending" | "sent" | "error";

export function Contact() {
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState("");

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    if (data.get("botcheck")) return; // honeypot: bots fill the hidden field

    setStatus("sending");
    sound.play("click");
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          name: data.get("name"),
          email: data.get("email"),
          message: data.get("message"),
          botcheck: data.get("botcheck"),
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.ok) throw new Error(json.error || "Something went wrong.");
      form.reset();
      setStatus("sent");
      sound.play("toggle");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send the message.");
      setStatus("error");
    }
  };

  return (
    <section className="section" id="contact">
      <p className="cmd"><span>$</span> mail -s "hello" "{profile.name}"</p>
      <div className="mail">
        <h2>Got something in mind? I’d love to hear about it.</h2>

        {status === "sent" ? (
          <p className="mail__done" role="status">
            <b>✓ message sent.</b> Thanks for writing.{" "}
            <button className="mail__again" onClick={() => setStatus("idle")}>send another</button>
          </p>
        ) : (
          <form className="form" onSubmit={submit}>
            <label className="form__field">
              <span>name:</span>
              <input name="name" type="text" required autoComplete="name" maxLength={100} />
            </label>
            <label className="form__field">
              <span>email:</span>
              <input name="email" type="email" required autoComplete="email" maxLength={200} />
            </label>
            <label className="form__field form__field--wide">
              <span>message:</span>
              <textarea name="message" required rows={5} maxLength={4000} />
            </label>
            {/* honeypot, hidden from people */}
            <input name="botcheck" type="checkbox" tabIndex={-1} autoComplete="off" className="form__trap" aria-hidden />
            <div className="form__actions">
              <button className="btn btn--solid" type="submit" disabled={status === "sending"}>
                {status === "sending" ? "sending…" : "./send.sh"}
              </button>
              {status === "error" && <p className="form__error" role="alert">✗ {error}</p>}
            </div>
          </form>
        )}

        <div className="hero__cta">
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
