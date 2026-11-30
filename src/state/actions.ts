import gsap from 'gsap'
import { cam, fx, player } from './engine'
import { nextBanner, useStore } from './store'
import { Vector3 } from 'three'
import { itemById, SPAWN, zoneCenter, zones } from '../world/layout'
import { KIND_HUE, KIND_LABEL, nextKind, travel, type TravelKind } from './travel'
import { panels } from '../data/content'
import { initAudio, setWorldAudio, setZoneAudio, sfx } from './audio'
import { isUnlocked, portals, spawnPos, unlockHint, worlds } from '../world/universe'

export function openPanel(id: string) {
  if (!panels[id]) return
  sfx.open()
  useStore.setState({ panelId: id })
  useStore.getState().markVisited(id)
}
export function closePanel() {
  if (useStore.getState().panelId) sfx.close()
  useStore.setState({ panelId: null })
}

export function tryOpen(id: string) {
  const it = itemById.get(id)
  if (!it) return
  const d = Math.hypot(player.pos.x - it.x, player.pos.z - it.z)
  if (d > it.r + 6) {
    useStore.getState().showToast(`Walk closer to inspect “${it.label}”.`)
    return
  }
  openPanel(id)
}

export function inspectNearest() {
  const { nearId, panelId } = useStore.getState()
  if (nearId && !panelId) openPanel(nearId)
}

export function showBanner(zone: number) {
  useStore.setState({ banner: { zone, n: nextBanner() } })
}

export function placeInZone(zone: number) {
  const [cx, cz] = zoneCenter(zone)
  player.pos.set(cx + SPAWN[0], 0, cz + SPAWN[1])
  player.vel.set(0, 0, 0)
  player.vy = 0
  player.grounded = true
  player.heading = Math.PI
  cam.yaw = 0
}

function warpFade(zone: number) {
  const s = useStore.getState()
  if (s.warping || s.mode !== 'play' || s.cinematic) return
  useStore.setState({ warping: true, panelId: null, logOpen: false })
  player.cooldownUntil = performance.now() + 2500
  sfx.warp()
  const el = document.getElementById('warp-fade')
  const calm = s.reduced
  const tl = gsap.timeline({ onComplete: () => useStore.setState({ warping: false }) })
  tl.to(fx, { fov: calm ? 55 : 105, duration: 0.55, ease: 'power2.in' }, 0)
  if (!calm) tl.to(fx, { ca: 0.014, duration: 0.55, ease: 'power2.in' }, 0)
  if (el) tl.to(el, { opacity: 1, duration: 0.55, ease: 'power2.in' }, 0)
  tl.add(() => {
    placeInZone(zone)
    useStore.setState({ nearId: null, world: null })
    useStore.getState().enterZone(zone)
    setZoneAudio(zone)
    setWorldAudio(null)
  })
  tl.to(fx, { fov: 55, ca: 0.0007, duration: 1, ease: 'power3.out' })
  if (el) tl.to(el, { opacity: 0, duration: 0.8, ease: 'power1.out' }, '<0.1')
}

/** Boot → world. Plays the story intro (frozen player, orbiting camera) until beginMission(). */
export function enterWorld() {
  initAudio()
  sfx.open()
  const s = useStore.getState()
  s.setMode('play')
  placeInZone(0)
  useStore.setState({ zone: 0, cinematic: true })
  setZoneAudio(0)
  cam.extraDist = s.reduced ? 10 : 26
  cam.extraPitch = s.reduced ? 0.1 : 0.5
  cam.extraYaw = 0
  if (!s.reduced) gsap.to(cam, { extraYaw: 1.6, duration: 24, ease: 'none' })
}

export function beginMission() {
  gsap.killTweensOf(cam)
  const s = useStore.getState()
  useStore.setState({ cinematic: false, intro: true })
  useStore.getState().enterZone(0)
  if (s.reduced) { cam.extraDist = 0; cam.extraPitch = 0; cam.extraYaw = 0; return }
  gsap.to(cam, { extraDist: 0, extraPitch: 0, extraYaw: 0, duration: 3.2, ease: 'power3.inOut' })
}

export function replayStory() {
  useStore.getState().setMode('boot')
  gsap.killTweensOf(cam)
  cam.extraDist = cam.extraPitch = cam.extraYaw = 0
}

export function startTour() {
  useStore.setState({ tour: 0, panelId: null })
  warpTo(0)
}
export function tourStep(delta: number) {
  const s = useStore.getState()
  if (s.tour === null || s.warping) return
  const n = s.tour + delta
  if (n < 0) return
  if (n > 5) { useStore.setState({ tour: null }); return }
  useStore.setState({ tour: n })
  warpTo(n)
}
export function endTour() {
  useStore.setState({ tour: null })
}

function travelFade(w: number | null) {
  const s = useStore.getState()
  if (s.warping || s.mode !== 'play' || s.cinematic) return
  if (w !== null && !isUnlocked(w, s.orbs, s.collected.length)) {
    sfx.locked()
    s.showToast(unlockHint(w), 'info')
    player.cooldownUntil = performance.now() + 1500
    return
  }
  const back = s.world
  useStore.setState({ warping: true, panelId: null, logOpen: false })
  player.cooldownUntil = performance.now() + 4500
  sfx.travel()
  const el = document.getElementById('warp-fade')
  const calm = s.reduced
  const tl = gsap.timeline({ onComplete: () => useStore.setState({ warping: false }) })
  tl.to(fx, { fov: calm ? 58 : 120, duration: 1.1, ease: 'power3.in' }, 0)
  if (!calm) { tl.to(fx, { ca: 0.02, duration: 1.1, ease: 'power3.in' }, 0); tl.to(cam, { extraDist: 8, duration: 1.1, ease: 'power2.in' }, 0) }
  if (el) tl.to(el, { opacity: 1, duration: 1.0, ease: 'power2.in' }, 0.15)
  tl.add(() => {
    if (w === null) {
      const p = portals.find((x) => x.world === (back ?? 0)) ?? portals[0]
      player.pos.set(p.rx, 0, p.rz)
      player.heading = Math.atan2(-p.rx, -p.rz)
    } else {
      const [x, z] = spawnPos(w)
      player.pos.set(x, 0, z)
      player.heading = Math.PI
    }
    player.vel.set(0, 0, 0); player.vy = 0; player.grounded = true
    cam.yaw = 0
    useStore.setState({ world: w, nearId: null })
    if (w === null) { useStore.getState().enterZone(0); setZoneAudio(0) }
    setWorldAudio(w)
    useStore.setState({ banner: { zone: 0, n: nextBanner() } })
    useStore.getState().showToast(w === null ? 'Back at the Nexus.' : `${worlds[w].name} — ${worlds[w].sub}. Find the 6 orbs; one is hidden up high.`, 'info')
  })
  tl.to(fx, { fov: 55, ca: 0.0007, duration: 1.4, ease: 'power3.out' })
  if (!calm) tl.to(cam, { extraDist: 0, duration: 1.4, ease: 'power3.out' }, '<')
  if (el) tl.to(el, { opacity: 0, duration: 1.0, ease: 'power1.out' }, '<0.1')
}

/* ───────── 3D travel cinematics ─────────
 * The explorer physically flies between zones / worlds: shot out of a blaster, swinging on grapple
 * ropes, climbing a rope up to the sky, or racing through a hyperspace tunnel between worlds.
 * Reduced-motion users (and very short hops) keep the calm fade transition. */
let capN = 0
interface Flight { kind: TravelKind; to: Vector3; dur: number; hue?: string; caption: string; onMid: () => void; onLand: () => void; flash?: boolean }

function fly(o: Flight) {
  travel.kind = o.kind
  travel.from.copy(player.pos)
  travel.to.copy(o.to)
  travel.t = 0
  travel.dur = o.dur
  travel.hue = o.hue ?? KIND_HUE[o.kind]
  travel.rush = 0
  travel.active = true
  player.cooldownUntil = performance.now() + o.dur * 1000 + 1500
  useStore.setState({
    warping: true, panelId: null, logOpen: false, nearId: null,
    travelCap: { kind: o.kind, label: KIND_LABEL[o.kind], to: o.caption, hue: travel.hue, n: ++capN },
  })
  if (o.kind === 'shoot') sfx.shoot()
  else if (o.kind === 'glide') sfx.rope()
  else if (o.kind === 'climb') sfx.climb()
  else sfx.travel()
  if (o.kind !== 'universe') window.setTimeout(() => sfx.warp(), o.dur * 380)

  const el = document.getElementById('warp-fade')
  const mid = o.dur * 0.55
  const peak = o.kind === 'universe' ? 118 : o.kind === 'shoot' ? 100 : 84
  const tl = gsap.timeline({
    onComplete: () => {
      travel.t = 1
      travel.active = false
      o.onLand()
      sfx.land()
      cam.shake = o.kind === 'shoot' ? 0.35 : 0.22
      useStore.setState({ warping: false, travelCap: null })
    },
  })
  tl.to(travel, { t: 1, duration: o.dur, ease: 'none' }, 0)
  tl.to(fx, { fov: peak, ca: 0.016, duration: o.dur * 0.4, ease: 'power2.in' }, o.dur * 0.08)
  tl.to(fx, { fov: 55, ca: 0.0007, duration: o.dur * 0.35, ease: 'power3.out' }, o.dur * 0.68)
  tl.add(o.onMid, mid)
  if (o.flash && el) {
    tl.to(el, { opacity: 1, duration: 0.3, ease: 'power2.in' }, mid - 0.3)
    tl.to(el, { opacity: 0, duration: 0.8, ease: 'power1.out' }, mid + 0.05)
  }
}

/** Fly to one of the six Nexus zones. */
export function warpTo(zone: number) {
  const s = useStore.getState()
  if (s.warping || s.mode !== 'play' || s.cinematic) return
  const [cx, cz] = zoneCenter(zone)
  const to = new Vector3(cx + SPAWN[0], 0, cz + SPAWN[1])
  const dist = player.pos.distanceTo(to)
  if (s.reduced || dist < 25) { warpFade(zone); return }
  const far = s.world !== null || dist > 260 // coming back from another world → hyperspace
  const kind: TravelKind = far ? 'universe' : nextKind()
  const dur = far ? Math.min(4.4, Math.max(3, 2.6 + dist / 250)) : kind === 'climb' ? 3.5 : kind === 'glide' ? 3.3 : 2.8
  fly({
    kind, to, dur, flash: far, caption: zones[zone].name,
    onMid: () => {
      useStore.setState({ world: null, nearId: null })
      useStore.getState().enterZone(zone)
      setZoneAudio(zone)
      setWorldAudio(null)
    },
    onLand: () => placeInZone(zone),
  })
}

/** Cinematic hyperspace jump to one of the five worlds (or back to the Nexus with null). */
export function travelWorld(w: number | null) {
  const s = useStore.getState()
  if (s.warping || s.mode !== 'play' || s.cinematic) return
  if (w !== null && !isUnlocked(w, s.orbs, s.collected.length)) {
    sfx.locked()
    s.showToast(unlockHint(w), 'info')
    player.cooldownUntil = performance.now() + 1500
    return
  }
  if (s.reduced) { travelFade(w); return }
  const back = s.world
  const p = portals.find((x) => x.world === (back ?? 0)) ?? portals[0]
  const to = new Vector3()
  let heading = Math.PI
  if (w === null) { to.set(p.rx, 0, p.rz); heading = Math.atan2(-p.rx, -p.rz) } else { const [x, z] = spawnPos(w); to.set(x, 0, z) }
  fly({
    kind: 'universe', to, dur: 4.4, flash: true, hue: w === null ? '#22d3ee' : worlds[w].color,
    caption: w === null ? 'The Nexus' : worlds[w].name,
    onMid: () => {
      useStore.setState({ world: w, nearId: null })
      if (w === null) { useStore.getState().enterZone(0); setZoneAudio(0) }
      setWorldAudio(w)
      useStore.setState({ banner: { zone: 0, n: nextBanner() } })
      useStore.getState().showToast(w === null ? 'Back at the Nexus.' : `${worlds[w].name} — ${worlds[w].sub}. Find the 6 orbs; one is hidden up high.`, 'info')
    },
    onLand: () => {
      player.pos.copy(to)
      player.vel.set(0, 0, 0); player.vy = 0; player.grounded = true
      player.heading = heading
      cam.yaw = 0
    },
  })
}
