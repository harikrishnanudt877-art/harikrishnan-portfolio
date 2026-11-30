# HK Development Handover — Cinematic Recruiter Experience (v3)

Project root: `hk-ai-universe/` (inside `HK-Cinematic-Recruiter-Experience-v3.zip`)
Stack: React 19 · Vite 8 · TypeScript (strict) · three 0.187 · @react-three/fiber 9 · @react-three/drei 10 · @react-three/postprocessing 3 · framer-motion · zustand · Tailwind 4
Status when this file was written: **Phase 1 complete, builds clean (`npm run build` passes: `tsc --noEmit` + `vite build`).** No files are half-edited.

> Note on the original brief: the prompt text was cut off in section 3 ("Floating objects atlast if the project is about IMPORTANT…").
> Everything up to "Floating objects" was implemented. Anything the truncated part may have asked for is listed under *Open questions*.

---

## 1. What exists (unchanged from before — do not remove)

The playable 3D universe (6 zones, 5 extra worlds, missions, mini-games, audio, HUD) and the original **DOM "Classic" recruiter profile** are untouched. Only small, additive hooks were added (see §4).

## 2. What was built (Phase 1)

A new **scroll-driven cinematic recruiter experience** with a live R3F canvas, opened by **"Skip game · Cinematic profile"** on the boot screen (`mode === 'recruiter'`). The old profile is still reachable through the **Classic profile** button, and the classic page has a **✦ Cinematic 3D** button back.

| Chapter | Scroll range (p) | 3D environment | DOM content |
|---|---|---|---|
| 01 Identity | 0 – 0.24 | Extruded metallic **HK** monogram (boxes), counter-rotating arches, light-banded towers, floating shards, reflective floor (high FX), sparkles. Cinematic intro dolly from high/far | Name, role, intro line, college/location, contact CTA |
| 02 The Mind | 0.24 – 0.52 | Neural-network lattice (nodes, edges, travelling signals), 4 orbiting **skill rings** (one per skill group; the active step's ring glows), education monolith | 4 steps: Education → Languages → ML & Vision → Web/Data + Robotics |
| 03 The Builder | 0.52 – 0.88 | Circular arena; **6 project stages**, each its own procedural scene (see below) | Per project: title, subtitle, description, tech stack, GitHub link, optional contribution |
| 04 The Next Chapter | 0.88 – 1.0 | Monumental gate (rotating rings), ascending light beam, pylons, sparkles; camera rises into the beam at the end | 3 steps: Achievements+LeetCode → Certifications (+Resume if set) → Contact / ending |

Project stages (order): **Smart Waste Management** (conveyor, vision boxes, robot arm, bins) · **Driver Drowsiness Detection** (face landmark cloud, eye outlines that close/open, scan ring) · **eSIM** (gold chip + progress arc, labelled *In development*) · **Campus Faculty Resource Reservation** (booking-slot wall) · **AgriNova** (smart field + sensor mast) · **Community Vertical Hydroponic Farming** (vertical towers + falling water).
Each project panel carries the note "Illustrative 3D visual". All 3D is original procedural geometry (no downloaded assets → works offline).

Other behaviour: damped scroll-driven camera with keyframes (`timeline.ts`), FOV punch with scroll speed, mouse parallax, chapter rail + dots navigation, keys `1–4` jump to chapters, progress bar, letterbox intro, reduced-motion support (`store.reduced`), FX quality tiers (`store.quality`: high = reflective floor + more instances; low/off = lighter), WebGL-failure guard (DOM story still works), screen-reader/crawler full-content block (`.hkc-sr`).

Content rules kept: **no invented achievements, stats or certifications.** Everything comes from `src/data/content.ts`.

## 3. Files

**Created**
- `src/data/chapters.ts` — chapter structure, project visual mapping/order, `resumeUrl`, optional per-project `contribution`
- `src/recruiter/timeline.ts` — shared scroll state `tl`, camera keyframes, world anchors, `STATION_*`, `TOTAL_VH`
- `src/recruiter/kit.tsx` — `Metal`, `Glow`, `Mount` (mounts chapter only when near), `Towers`, `Floor`, `Shards`, `Spin`, seeded `rng`
- `src/recruiter/Hero3D.tsx` — Chapter 1 scene
- `src/recruiter/Mind3D.tsx` — Chapter 2 scene
- `src/recruiter/Builder3D.tsx` — Chapter 3 scene + 6 project visuals
- `src/recruiter/Gate3D.tsx` — Chapter 4 scene
- `src/recruiter/RecruiterScene.tsx` — camera rig, environment (procedural Lightformers), lights, stars, chapter mounting, reuses `../world/Effects`
- `src/recruiter/CinematicRecruiter.tsx` — Canvas + scroll container + HUD panels
- `src/recruiter/recruiter.css` — styles (all classes prefixed `hkc-`)
- `HK_DEVELOPMENT_HANDOVER.md` — this file

**Modified (small, additive)**
- `src/state/store.ts` — added `RecruiterView` type, `recruiterView: 'cinematic' | 'classic'` (default `'cinematic'`)
- `src/ui/UI.tsx` — classic `Recruiter()` now renders only when `recruiterView === 'classic'`; effect deps `[mode, view]`; added "✦ Cinematic 3D" button; boot button label → "Skip game · Cinematic profile"
- `src/App.tsx` — lazy-loads `CinematicRecruiter` when `mode === 'recruiter' && recruiterView === 'cinematic'`

## 4. Dependencies

**No new dependencies were installed.** `package.json` / lockfile are unchanged. Existing ones used: three, @react-three/fiber, @react-three/drei (`Environment`, `Lightformer`, `Stars`, `Sparkles`, `Float`, `MeshReflectorMaterial`), @react-three/postprocessing (via existing `Effects`), framer-motion, zustand.
Run: `npm install && npm run dev` (http://localhost:5173) · `npm run build` · `npm run preview`.

## 5. Architecture notes / decisions

- **Kept the old architecture.** The cinematic view is a new lazy chunk; the game Canvas is not mounted in recruiter mode (as before).
- **Scroll model:** `.hkc-scroll` is a fixed scroll container with a sticky 100svh stage (HUD) and a spacer of `TOTAL_VH` svh. `p = scrollTop / (scrollHeight − clientHeight)` → `tl.target`. The R3F `Rig` damps `tl.p` toward it and interpolates `keys[]` (smootherstep per segment → camera *dwells* on each key). **To change pacing, edit `keys` p-values in `timeline.ts` and the `compute()` thresholds in `CinematicRecruiter.tsx` together** (chapter edges 0.24 / 0.52 / 0.88; mind steps every 0.07 from 0.24; stations at 0.575 + i·0.05; end steps at 0.917 / 0.958).
- **Chapter anchors (world space):** Identity at origin · Mind `[0,10,-150]` · Builder `[0,0,-300]` (stations on a radius-34 arc, angles −100°…+100°) · Gate `[0,0,-470]`.
- **Perf:** each chapter is wrapped in `<Mount lo hi>` (mounted only near its scroll range); project stages mount only ±1.7 stations from the camera; heavy extras only when `quality === 'high'`.
- **Desktop framing:** on wide screens the Rig slides the camera sideways so the 3D subject sits right of the text panel (`side` in `RecruiterScene.tsx`). On narrow screens there's no shift (panel is a bottom sheet).
- **Lighting:** no HDR downloads — `Environment` is built from `Lightformer`s plus two directional lights; emissive/bloom materials use `toneMapped={false}`.
- **Honesty:** project visuals are illustrative and labelled; eSIM shown as in development.

## 6. Verification done

- `tsc --noEmit` + `vite build` pass.
- Opened in headless Chromium (software GL, `?fx=low&debug`): no page errors; frames captured for all four chapters and all six stations. Real-GPU performance was **not** measured.

## 7. Known issues / not yet done

1. **Contribution text is empty for every project** — it is not in your data and was not invented. Add `contribution: '…'` per project in `projectExtras` (`src/data/chapters.ts`); the block appears automatically.
2. **Resume:** no resume file/URL exists. Put a PDF in `public/` and set `resumeUrl = '/resume.pdf'` in `src/data/chapters.ts`; buttons appear in Chapter 4.
3. **Tech-stack tags** in `src/data/content.ts` were inferred earlier (README says so). The UI labels them "Technology stack" — please verify per project.
4. **Mobile framing:** panel is a bottom sheet over the canvas; the 3D subject is centred and partly covered. Needs a vertical shift of the camera on narrow screens + touch testing.
5. **Visual polish pending:** ambient sound for the recruiter view is not added; project stages are simple; some scenes look dark in the mid-range (tune Lightformer/directional intensities in `RecruiterScene.tsx`); no real-device FPS check; `MeshReflectorMaterial` floor only in Chapter 1.
6. Bundle: main chunk ~1.44 MB (pre-existing; `chunkSizeWarningLimit` already raised). Consider manual chunks for three/drei.
7. `THREE.Clock` deprecation warning in the console (from a dependency, harmless).

## 8. Exact next steps (in order)

1. `npm install && npm run dev`, open the site → **Skip game · Cinematic profile**; scroll through all four chapters on your GPU. Note any frame-rate drops (use the existing FX auto-degrade or `?fx=low`).
2. Fill `contribution` for each project and set `resumeUrl` (§7.1–7.2).
3. **Next implementation task — Phase 2 "Realism & polish" (detailed):**
   - a) In `Hero3D.tsx` add bevelled letter geometry (`ExtrudeGeometry` from a `Shape` with `bevelEnabled`) to replace the box letters; keep the same group/position so the camera keys still work.
   - b) Add per-chapter ambient audio by reusing helpers in `src/state/audio.ts` (respect `M` mute / store mute state); start on first user scroll/click only.
   - c) Mobile: in `RecruiterScene.tsx` Rig, when `aspect <= 1.15` shift the look/pos **up** (not sideways) so the subject sits above the bottom sheet; verify at 390×844.
   - d) Chapter title cards: short full-screen "CHAPTER 0X" flash (DOM, 1.2 s) when `v.ch` changes.
   - e) Make project stages richer: add falling/rotating detail to eSIM (signal waves), real window-lit buildings in Campus, and a data-HUD ring in Waste. Keep each visual self-contained in `Builder3D.tsx`.
   - f) Performance pass on a mid-range laptop and a phone; lower `Towers` counts or remove the reflector if < 45 FPS.
4. Phase 3 (optional): deep links `#mind`, `#builder`, `#next`; share/OG metadata; Lighthouse accessibility pass.

## 9. Open questions for the owner

- The brief was truncated after "Floating objects …". If it listed further environment requirements (e.g. project-specific floating objects), send the missing text so it can be added to Phase 2.
- Preferred contribution wording per project, and resume file.

---

# v4 changes (this update)

**Content**
- Removed the *Robotics* skill group (ROS 2, Gazebo) everywhere: skills data, cinematic profile ("Build and ship" step now shows Web & Data only), classic profile, game tower (`t-robot`), mission text/objectives (now "three skill towers", 15 skills), data-shard facts and the Model Match quiz.
- Removed the **AgriNova** project everywhere: data, 3D pod in the Lab, cinematic Builder stage (now 5 stations — `N_STATIONS` in `recruiter/timeline.ts`, `STATION_STEP` 0.0625), mission text, world fact.
- Role is now **Software Engineering Student** (tagline "Aspiring Software Engineer"). The degree line stays factual: B.E. CSE (AI & ML).
- Smart Waste Management: subtitle/description/tags no longer mention robotics, ROS 2 or Gazebo.

**Cinematic profile — smooth transitions**
- Panels blur-rise in / blur-out, children stagger in, tags pop in, hover lift on rows/tags, kicker line wipe.
- Inertial wheel scrolling (eased) on desktop; native scrolling kept for touch and reduced-motion.
- Full-screen chapter title card (CHAPTER 0X) on every chapter change.

**Game — 3D travel cinematics** (`state/travel.ts`, `world/travelRig.ts`, `world/TravelFX.tsx`, `state/actions.ts`)
- Zone jumps (`warpTo`, portals, keys 1–6, tour) now *physically fly* the explorer and rotate through three styles: **Blaster launch** (muzzle flash, energy bolts, landing shockwave), **Grapple swing** (3 rope-hook swings with glowing rope), **Rope climb** (climb to the sky, traverse, rappel down).
- World jumps and returns from a world use **Hyperspace**: speed-streak tunnel, glowing gates, drifting planets, corkscrew path, flash at the world swap.
- Hero-pose character animation (flight / hanging), FOV punch + chromatic aberration, camera shake on landing, new sfx (`shoot`, `rope`, `climb`), on-screen travel caption.
- `prefers-reduced-motion` and very short hops keep the original calm fade (`warpFade`, `travelFade`).

**Not verified in this environment:** the sandbox had no network, so `npm install`, `npm run build` and a visual run were not possible; the code was syntax-checked only. Run `npm install && npm run build` and play through each jump type. The stale `dist/` folder was removed because it still contained the old build.

## v4.1 — mobile pass
- Cinematic profile: on portrait screens the camera uses a wider FOV and `setViewOffset` shifts the 3D scene up so it sits above the bottom text sheet (`recruiter/RecruiterScene.tsx`); chapter rail becomes horizontal pills under the header; tighter type, 44px tap targets, safe-area insets, landscape-phone layout.
- Touch devices skip blur filters in panel/title-card/travel-caption animations (`lite` in `CinematicRecruiter.tsx`, `@media (pointer: coarse)` in `recruiter.css`).
- Game travel cinematics: camera pulls back and widens on tall screens (`world/travelRig.ts`); caption moves to the top on phones.
- index.html: PWA/iOS meta tags, description updated.
- Still untested on a real device — please test on a phone (iOS Safari + Android Chrome).

## v4.2 — phone HUD + performance (from real-phone screenshot)
- Game HUD on phones/small screens is now a single slim bar (zone · shards · ☰ menu). Zones, worlds, Log, sound, FX, Tour, Help and Skip live in the dropdown (`MobileTop` in `ui/UI.tsx`). Desktop HUD is unchanged.
- Mission tracker starts collapsed on phones; compass/tracker/banner/mission card/toasts/tour card re-positioned so nothing overlaps (`index.css`, bottom block).
- Touch controls: bigger joystick, Jump, Run, Inspect (safe-area aware), drag-anywhere to look, plus a one-time "Touch controls" guide (`TouchHint`) and a touch version of the Help panel.
- Performance: backdrop-filter blur removed on touch (major cause of stutter over WebGL), canvas DPR capped at 1, visual effects default to Off on phones (FX button in the menu turns them back on).
