# raushanpathak — Portfolio

**Live site: https://hashraushan.github.io/raushanpathak/**

The portfolio of **Raushan Kumar Pathak** — MBA student at Lovely Professional University specialising in Marketing as my major and Operations as my minor. Six months of site leadership on the BWSSB project in Bengaluru, projects in WACC estimation, dividend-policy and financial-inclusion research, and 21 certifications.

A warm, tactile, single-page site in the editorial spirit of therishithakor.com: greige paper and charcoal dark mode, one arched door per project, and physics where it counts.

Every fact, number and sentence of content on this site is taken directly from the original portfolio (https://hashraushan.github.io/RAUSHAN-PORTFOLIO/) — nothing is invented and nothing is decorated. The design is new; the content is Raushan's own.

## What's inside

| Section | What it does |
| --- | --- |
| **Loader** | Four colours (navy, plum, sage, rust) stack up while the page *actually* loads — fonts first, then images — then slide away like doors to open the site. Fail-open at 9 s. |
| **Hero** | Line-masked headline, a flip calendar cycling Raushan's target areas (Marketing → Brand Strategy → Business Development → Operations), the cut-out portrait — black & white, colour revealed under your cursor — magnetic spring buttons, live local time. |
| **The doors** | One door per project — Bharti Airtel WACC, JMP Manufacturing and Campus Notes. Hover cracks one open (the others step back, the wall describes what's inside), a click swings it wide and walks you through — the whole wall scales up around the lit gap until the room fills the screen. On phones the wall pins in place and scrolling walks you along it, one door at a time. |
| **The rooms** | Bharti Airtel (the approach, the animated WACC chart, peer benchmarking), JMP Manufacturing (the 14 study topics, the shop floor, the seven-photo record) and Campus Notes (the product, the positioning statement, STP, brand identity, substitutes and go-to-market) — no page reloads, Back-button aware. |
| **About + The story** | The About copy and the hero quote from the old portfolio, then a timeline scrolled naturally: a rolling split-flap year, a chapter meter, and a glowing dot riding the line. MBA @ Lovely Professional University (expected 2028), 21 certificates, five coursework research papers, BBA @ Sarvepalli Radhakrishnan University Bhopal (77.67%), Site In-Charge @ Megha Engineering (BWSSB, Bengaluru, Jan–Jul 2025), Class 12 @ Marwari College Ranchi (2023). |
| **Experience, Research, Certifications, Skills, Leadership, Profiles, Growth** | The old portfolio's sections, complete: the full Site In-Charge card, all five coursework research papers (with the HR App UX/UI report PDF), the 21 certificates with an issuer-filterable gallery and lightbox, the four skill groups, the three leadership cards, both profile cards and the five-item growth roadmap. |
| **Footer** | The name fitted edge-to-edge behind the links, a pulsing availability light, live local time, and a back-to-top button with a scroll-progress ring. |
| **The pull cord** | A real rope on a canvas: grab it, drag it, fling it. Pull past the click point to switch the site between light and dark (one GPU crossfade via View Transitions). It sleeps when it hangs still. |
| **Contact** | The same contact rows as the old portfolio — phone, email with a copy button, LinkedIn and location — in a modal, plus the resume download and the evidence folder. Nothing is sent from, or stored on, the page. |

## The stack

- **TypeScript** — every behaviour is typed source in `src/`, compiled and bundled to a single `js/app.js` with Bun (`bun run build`). No runtime dependencies, no frameworks — the same hand-built approach as the site that inspired it.
- **Modern CSS** — custom properties for a full light/dark token system, container-query units (`cqi`) for the doors, `clip-path` light spills, `backdrop-filter` panels, an adaptive rem grid that scales with the viewport, and `prefers-reduced-motion` honoured throughout.
- **A hand-built animation engine** — semi-implicit Euler springs behind every magnetic hover (`data-h="s 1 1.04"`), a verlet rope for the pull cord, canvas radial-gradient reveals for the portrait, sticky-pinned scroll sections, and real-progress loading.
- **Onest** — self-hosted variable font (latin + latin-ext).
- **Icons** — Lucide icon paths (ISC licence), inlined as SVG.

## Development

```bash
bun install        # dev tooling only (typescript)
bun run build      # src/main.ts -> js/app.js (bundled + minified)
bun run watch      # rebuild on change
```

Then open `index.html` — or serve the folder (`bunx serve .`).

## Deployment

GitHub Pages serves this repository's `main` branch directly. The site is static: `index.html`, `css/`, `js/`, `assets/`. Every deploy is a full snapshot of the built site.

## Honesty rules this site follows

Every line of content comes from Raushan's original portfolio, verbatim: the Site In-Charge role at Megha Engineering on the BWSSB project (Jan–Jul 2025, 30–40 workers); the three projects (Bharti Airtel WACC for FINM542, the JMP Manufacturing visit for OPRM639, Campus Notes for MKTM503 with ₹15,000+ revenue in the first month); the five unpublished coursework research papers; the 21 certificates (10 LinkedIn Learning + 11 Ernst & Young Associates LLP); BBA 77.67% at Sarvepalli Radhakrishnan University; Class 12 at Marwari College, Ranchi. Nothing is invented — no phantom employers, no invented metrics, no stock testimonials, and no role titles Raushan has not held.

## Credits

- Design language and animation systems inspired by therishithakor.com — re-implemented from scratch, for Raushan's content.
- Onest by Google Fonts (OFL).
- Icons by Lucide (ISC).
