# Portfolio 2027 — Chinonso Xavier

A physics-driven portfolio: one cast of objects — the hero's own typography — is
recycled through every section of the site. The hero's letters detach and collapse
into rubble, the rubble accretes into twelve spheres (one per skill), the spheres
queue on a slope, release through a gate one by one onto a second slope that
steepens as you scroll, cascade into a corner pocket — then park there for the
rest of the site, docking onto the about timeline and finally merging into a
single core at the contact section.

Built with Next.js, React Three Fiber, and the Rapier 2D physics engine.

## How it works

The whole physics story is **precomputed once** in a Web Worker at load
(~300–400 ms): Rapier simulates 1,735 frames and records every object's
transform per frame into typed arrays. Scroll position then just scrubs the
recording — playback is perfectly deterministic, reversible, and costs almost
nothing per frame. The Three.js canvas runs `frameloop="demand"` and only
re-renders when the scroll director says something changed.

```
content/design.ts        phase timeline + stage geometry (the "beat map")
content/site.ts           all copy: hero, skills, projects, about, contact
lib/stage-sim.ts         the choreography: weightless → slam → accretion →
                          ramp one → gate release → steepen → pocket
lib/stage-sim.worker.ts  worker wrapper (keeps Rapier off the main thread)
lib/ramp-physics.ts      world builders — ramps, gate, funnel, guard walls
lib/hero-measure.ts       measures the live hero DOM → physics pieces
lib/scroll-director.ts   scroll → frame, HUD, overlay, docking, convergence
components/StageCanvas    the R3F renderer (one fixed canvas behind the DOM)
```

### The hero handoff

The hero is real HTML. On scroll it splits into words, each word's on-screen
rect is measured, and a canvas textured with the *actual rendered word* is
spawned in the 3D scene at that exact position; the DOM text hides the same
frame. The letters you watch fall are the letters you were just reading.

### Fallbacks

- `prefers-reduced-motion` or no WebGL → the canvas never mounts; the site is
  a clean, fully readable static portfolio.
- Mobile → fewer physics pieces, narrower stage geometry, capped DPR.
- No post-processing, no realtime shadows — the premium look comes from
  materials and a procedural environment map only.

## Run it

```bash
npm install
npm run dev      # http://localhost:3000
npm run build     # production build
```

Set `NEXT_PUBLIC_SITE_URL` to the deployed origin for correct canonical URLs,
sitemap, and robots.

## Structure of the story

| Scroll | Beat |
| --- | --- |
| 0.00–0.03 | Hero holds — normal website |
| 0.03–0.07 | Gravity off — everything loosens and drifts up |
| 0.07–0.14 | Gravity slams back on — rubble piles and settles |
| 0.14–0.27 | Accretion — rubble is pulled into twelve growing spheres |
| 0.27–0.31 | The spheres drain and re-emerge on slope one |
| 0.31–0.49 | Skills — balls pile against the gate, index list beside them |
| 0.49–0.77 | Release — one ball at a time onto slope two |
| 0.77–0.93 | Steepen — slope two tilts, everything cascades to the pocket |
| 0.93–1.00 | Basin — the cast parks; sections flow as normal HTML |

After the track: the twelve balls persist — they dock as the about-section
timeline markers, then converge and merge into one core at contact.
