# Physics-Driven 2.5D Portfolio: PRD and AI Build Prompts

Chinonso Xavier · Bytenux Studio · Concept stage · 25 December 2026

## 1. The idea

One set of matter, many forms. The hero breaks apart, and its pieces become everything that follows, down to the footer.

It stays a normal 2D website. A persistent 3D layer performs the transformations, with motion locked to a flat plane (2.5D).

Goals: be memorable, show engineering skill, and never make a visitor fight the animation to reach your work.

## 2. The scroll story

| Act | What happens | Done when |
| --- | --- | --- |
| 1. Hero | A normal portfolio hero: name, title, intro, two buttons, social links | It reads fine with no 3D at all |
| 2. Collapse | Past a threshold, the force holding the hero together switches off. Text, images and containers break and drop into rubble | The first 3D frame matches the HTML, with no visible jump |
| 3. Balls | Rubble forms perfectly round balls, one skill per ball | Every label is readable |
| 4. Slope one | Balls line up on a slope. More scrolling forms more balls, which push older ones towards the edge | Pushing comes from real collisions |
| 5. Slope two | Past a threshold, balls fall one by one to a slope slanting the opposite way. Further scrolling makes them roll more and the slope steeper | Each ball drops separately, and the tilt follows scroll |
| 6. Total collapse | Past another threshold, all balls break down together | Their pieces are reused for Projects |
| 7. Projects | Fragments assemble into a structure that frames HTML project cards | Cards stay clickable |
| 8. About | The structure becomes a timeline | Text stays the focus |
| 9. Contact and footer | Pieces converge into an envelope, then settle into the footer line | The form works at any animation state |

Acts 1 to 6 are your original concept. Acts 7 to 9 are proposed extensions, so change them freely.

## 3. Fixes to the earlier drafts

1. HTML can’t shatter. Measure each hero element, spawn a matching textured piece at the same spot in the canvas, then hide the original.
2. Live physics can’t run backwards. A fixed time step alone doesn’t solve this. Simulate once, record every position and rotation, then let scroll play the recording forwards or backwards.
3. Use 2D physics. Rapier 2D drives the motion and React Three Fiber draws it in 3D. It’s simpler and cheaper, and balls can’t drift out of view.
4. Rolling balls flip their labels. Roll the ball’s surface, but keep the label upright.
5. Lost details are back. The drafts didn’t spell out balls falling one by one, and Grok’s dropped the steepening with further scroll.

## 4. Content

Skills: React, Next.js, TypeScript, Tailwind CSS, PHP, MySQL, cPanel, Node.js, NestJS, PostgreSQL, Prisma. Keep only what you’d defend in an interview. Add others only if you’ve used them.

Projects: CristalPoint, Seamailer, Noja360. Show your own contribution, and get permission before showing employer or client work.

Each project card has an image, problem, your role, stack, live link and source link where allowed.

## 5. Design

| Token | Value | Use |
| --- | --- | --- |
| Background | `#080810` | Page |
| Surface | `#11111D` | Cards |
| Primary | `#8B5CF6` | Accent |
| Secondary | `#A78BFA` | Hover |
| Text | `#F5F3FF` | Copy |
| Muted | `#9895A8` | Secondary copy |
| Border | `#29263B` | Dividers |

Type: Geist, with large bold headings. Balls: glossy violet and metal, soft light, minimal shadows.

## 6. Technical design

Stack: Next.js App Router, TypeScript (strict), Tailwind, React Three Fiber, Drei, `@dimforge/rapier2d-compat`, GSAP ScrollTrigger, Zustand, Resend. Use mutually compatible versions.

Layers: HTML holds all content and interaction. One fixed canvas holds the moving pieces and never remounts. It ignores pointer events by default.

Camera: orthographic, with one world unit equal to one CSS pixel on the content plane. Convert to smaller units inside the physics engine.

Pipeline:
1. Measure the hero once fonts and images have loaded.
2. Run the simulation at 60 steps per second in a Web Worker, with scripted gates and ramp angles.
3. Store each body’s x, y and rotation per frame.
4. Map scroll progress to a frame and interpolate.
5. Re-record only when the layout width changes meaningfully.

Shape changes: physics can’t turn rubble into balls. Crossfade and scale each fragment into its ball, using scripted motion for every change of form.

Scrolling: native scroll with pinned sections. No wheel hijacking. Navigation links jump straight to any section, and a “Skip animation” control is always visible.

Stopping the scroll freezes the motion. That is intended.

## 7. Performance, access and SEO

- Aim for 60 FPS on desktop and at least 30 on a mid-range Android phone.
- LCP under 2.5 s, CLS under 0.1, INP under 200 ms. Load the 3D code after the hero is visible.
- About 30 rigid bodies on desktop and 14 on mobile. Cap pixel ratio at 2.
- Reduced motion or no WebGL: show a clean static layout with a plain skills list.
- Keep all text in server-rendered HTML, including every skill. Add keyboard focus states, metadata, Open Graph image and sitemap.
- Protect the contact form with server validation, a honeypot and rate limiting.
- Host on Vercel. A static export on cPanel would need a separate endpoint for the form.

## 8. Build order

Prototype the risk first: 12 plain circles, two slopes, scroll forwards and back. If that feels good on your phone, build the rest. If it doesn’t, you’ve lost days instead of weeks.

## 9. AI build prompts

Use a coding agent that can see your repository. Paste prompt 0 first and keep this document in the repo as `PRD.md`. Run one prompt at a time, test, then commit.

> You are a senior creative front-end engineer. Read PRD.md fully before writing code.
> Rules: Next.js App Router, strict TypeScript, Tailwind. All text lives in HTML, never only in canvas. One persistent canvas. Scroll plays recorded physics; never run live physics from scroll events. No per-frame React state updates. Build only the phase I ask for. Before coding, list your plan and any conflict with the PRD. After coding, run type check, lint and build, and tell me how to test by hand.
