// ─────────────────────────────────────────────────────────────
//  Edit everything about "you" here.
// ─────────────────────────────────────────────────────────────

export const profile = {
  name: "Mikk Küttim",
  handle: "kuttim",
  title: "Software engineer · idea to production",
  /** Short role shown under your name in the nav. */
  role: "Software engineer",
  // Wrap a word in *asterisks* to highlight it. Each item fades in separately.
  tagline: ["I *design* the interface,", "*write* the code behind it,", "and *build* weird little things nobody asked for."],
  email: "hello@mikk.fyi",
  location: "Viljandi, Estonia",
  timezone: "Europe/Tallinn",
  socials: [
    { label: "GitHub", href: "https://github.com/kuttim" },
    { label: "LinkedIn", href: "https://linkedin.com/in/kuttim" },
  ],
};

export type Job = {
  dir: string;
  role: string;
  period: string;
  notes: string[];
};

// Newest first. The footer line ("since …") reads the start year of the LAST item.
export const experience: Job[] = [
  {
    dir: "licenseledger/",
    role: "Designed, built & shipped a production SaaS",
    period: "in production",
    notes: [
      "License, insurance & certification tracker for electricians, plumbers, HVAC techs and contractors",
      "Sends email reminders 90, 60, 30, 7 and 1 days before anything lapses",
      "Free tier and paid plans, state-by-state guides, free tools and docs",
    ],
  },
  {
    dir: "open-source/",
    role: "Developer tools, in public",
    period: "2023 — now",
    notes: [
      "why-did-you-fetch: catches duplicate and needlessly sequential network requests in dev. On npm, 9 stars",
    ],
  },
  {
    dir: "school/",
    role: "Jagame, a school project",
    period: "2026",
    notes: [
      "Web app for splitting shared expenses between friends and travel companions, in Estonian",
      "Deployed on Vercel, with a public development diary",
    ],
  },
  {
    dir: "side-projects/",
    role: "Things nobody asked for",
    period: "2026",
    notes: [
      "Claude Usage Bar: a SwiftUI menu bar app for your Claude limits",
      "Guess the Number: a terminal game in Bun",
    ],
  },
  {
    dir: "early-days/",
    role: "React Native & GraphQL",
    period: "2019",
    notes: ["Built a Shopify mobile storefront app in React Native and GraphQL"],
  },
];

export type Cover = "orbits" | "grid" | "blob" | "bars" | "type" | "waves" | "dots";

export type Project = {
  title: string;
  org: string;
  kind: "case" | "oss" | "school" | "lab";
  year: string;
  blurb: string;
  /** Real screenshot in /public/shots. Falls back to animated art if omitted. */
  image?: string;
  /** "cover" fills the card; "contain" shows the whole image on a flat background. */
  fit?: "cover" | "contain";
  bg?: string;
  cover?: Cover;
  /** Live site / main link. The whole card opens this. */
  href?: string;
  /** Public source code. If set, the card shows a GitHub icon; otherwise it shows the domain. */
  repo?: string;
};

export const projects: Project[] = [
  {
    title: "LicenseLedger",
    org: "production app · SaaS",
    kind: "case",
    year: "live",
    blurb: "A ledger for contractors’ licenses, insurance and certifications, with emails before anything lapses.",
    image: "/shots/licenseledger.jpg",
    href: "https://licenseledger.app",
  },
  {
    title: "Jagame",
    org: "school project · web app",
    kind: "school",
    year: "2026",
    blurb: "Split shared costs on trips and in flats. Add expenses, see who pays whom. Estonian-language, with a public dev diary.",
    image: "/shots/jagame.jpg",
    href: "https://jagame.vercel.app",
    repo: "https://github.com/kuttim/jagame",
  },
  {
    title: "why-did-you-fetch",
    org: "open source · npm",
    kind: "oss",
    year: "2026",
    blurb: "Spots duplicate and needlessly sequential network requests while you develop, with warnings pointing at the call site.",
    image: "/shots/why-did-you-fetch.jpg",
    href: "https://kuttim.github.io/why-did-you-fetch/",
    repo: "https://github.com/kuttim/why-did-you-fetch",
  },
  {
    title: "Claude Usage Bar",
    org: "macOS · Swift",
    kind: "lab",
    year: "2026",
    blurb: "A menu bar app with live progress bars for your Claude 5-hour and weekly limits. Built with SwiftUI, it sits in the menu bar and shows how much of each limit you have used at a glance.",
    image: "/shots/claude-popover-dark.png",
    fit: "contain",
    bg: "#1b1a19",
    href: "https://github.com/kuttim/claude-usage-bar",
    repo: "https://github.com/kuttim/claude-usage-bar",
  },
  {
    title: "Guess the Number",
    org: "terminal game · Bun",
    kind: "lab",
    year: "2026",
    blurb: "A small terminal game. The computer picks a number, you guess, and it says higher or lower. Fewer misses means a better score, kept on a leaderboard.",
    image: "/shots/guess-the-number.png",
    href: "https://github.com/kuttim/bun-game",
    repo: "https://github.com/kuttim/bun-game",
  },
];

