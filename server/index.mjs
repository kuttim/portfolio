// Contact form backend. Receives POST /api/contact (proxied by nginx) and emails it via SMTP.
// Config comes from environment variables (see .env.example); nothing secret lives in the repo.
import http from "node:http";
import nodemailer from "nodemailer";

const {
  PORT = "3001",
  SMTP_HOST,
  SMTP_PORT = "587",
  SMTP_USER,
  SMTP_PASS,
  MAIL_FROM, // an address your SMTP account is allowed to send as
  MAIL_TO, // where messages should arrive
} = process.env;

const configured = Boolean(SMTP_HOST && SMTP_USER && SMTP_PASS && MAIL_FROM && MAIL_TO);
const transporter = configured
  ? nodemailer.createTransport({
      host: SMTP_HOST,
      port: Number(SMTP_PORT),
      secure: Number(SMTP_PORT) === 465, // 465 = implicit TLS, 587 = STARTTLS
      auth: { user: SMTP_USER, pass: SMTP_PASS },
    })
  : null;

const MAX_BODY = 16 * 1024;
const LIMIT = { count: 5, windowMs: 60 * 60 * 1000 }; // 5 messages per IP per hour
const hits = new Map(); // ip -> timestamps

function rateLimited(ip) {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < LIMIT.windowMs);
  if (recent.length >= LIMIT.count) {
    hits.set(ip, recent);
    return true;
  }
  recent.push(now);
  hits.set(ip, recent);
  return false;
}
setInterval(() => {
  const now = Date.now();
  for (const [ip, ts] of hits) if (ts.every((t) => now - t >= LIMIT.windowMs)) hits.delete(ip);
}, 10 * 60 * 1000).unref();

const oneLine = (s) => String(s ?? "").replace(/[\r\n]+/g, " ").trim();
const validEmail = (s) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s) && s.length <= 200;

function send(res, status, body) {
  res.writeHead(status, { "Content-Type": "application/json", "Cache-Control": "no-store" });
  res.end(JSON.stringify(body));
}

function readJson(req) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on("data", (c) => {
      size += c.length;
      if (size > MAX_BODY) {
        reject(Object.assign(new Error("too large"), { status: 413 }));
        req.destroy();
        return;
      }
      chunks.push(c);
    });
    req.on("end", () => {
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString("utf8")));
      } catch {
        reject(Object.assign(new Error("bad json"), { status: 400 }));
      }
    });
    req.on("error", reject);
  });
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url ?? "/", "http://localhost");

  if (url.pathname === "/api/health") return send(res, 200, { ok: true, configured });
  if (url.pathname !== "/api/contact") return send(res, 404, { ok: false, error: "Not found." });
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return send(res, 405, { ok: false, error: "Method not allowed." });
  }

  // nginx sets X-Real-IP; this server only listens on localhost
  const ip = String(req.headers["x-real-ip"] ?? req.socket.remoteAddress ?? "unknown");

  try {
    const body = await readJson(req);
    if (body.botcheck) return send(res, 200, { ok: true }); // honeypot: pretend success

    const name = oneLine(body.name).slice(0, 100);
    const email = oneLine(body.email);
    const message = String(body.message ?? "").trim().slice(0, 4000);

    if (!name || !validEmail(email) || !message) {
      return send(res, 400, { ok: false, error: "Please fill in your name, a valid email and a message." });
    }
    if (!transporter) return send(res, 503, { ok: false, error: "The contact form is not set up yet." });
    if (rateLimited(ip)) return send(res, 429, { ok: false, error: "Too many messages. Please try again later." });

    await transporter.sendMail({
      from: `"Portfolio contact form" <${MAIL_FROM}>`,
      to: MAIL_TO,
      replyTo: `"${name.replace(/"/g, "'")}" <${email}>`,
      subject: `Portfolio message from ${name}`,
      text: `From: ${name} <${email}>\n\n${message}\n`,
    });
    console.log(`sent message from ${email}`);
    return send(res, 200, { ok: true });
  } catch (err) {
    if (err.status) return send(res, err.status, { ok: false, error: err.status === 413 ? "Message too large." : "Bad request." });
    console.error("send failed:", err.message);
    return send(res, 502, { ok: false, error: "Could not send the message. Please try again later." });
  }
});

server.listen(Number(PORT), "127.0.0.1", () => {
  console.log(`contact api on 127.0.0.1:${PORT} (smtp ${configured ? "configured" : "NOT configured"})`);
});
