import { PerformanceMonitor } from '@react-three/drei'
import Effects from './Effects'
import Player from './Player'
import Sky from './Sky'
import TravelFX from './TravelFX'
import World from './World'
import { useStore } from '../state/store'

export default function Scene() {
  const locked = typeof location !== 'undefined' && location.search.includes('fx=')
  return (
    <>
      <Sky />
      <World />
      <Player />
      <TravelFX />
      <Effects />
      {/* auto-degrade on sustained low FPS (disabled when ?fx= is set) */}
      {!locked && <PerformanceMonitor ms={300} iterations={6} threshold={0.7} bounds={() => [26, 120]} onDecline={() => useStore.getState().degradeQuality()} />}
    </>
  )
}
