import { Canvas } from '@react-three/fiber'
import { OrbitControls, Stars } from '@react-three/drei'
import City from './City'
import MissionOverlay from './MissionOverlay'
import { useGridStore } from '../store/useGridStore'

export default function CityScene() {
  const loading = useGridStore((state) => state.loading)
  const error = useGridStore((state) => state.error)

  return (
    <div className="w-full h-full relative">
      <Canvas camera={{ position: [18, 18, 20], fov: 45 }} shadows dpr={[1, 1.75]}>
        <color attach="background" args={['#020617']} />
        <fog attach="fog" args={['#020617', 34, 70]} />
        <ambientLight intensity={0.42} />
        <hemisphereLight args={['#67e8f9', '#0f172a', 0.85]} />
        <directionalLight position={[12, 18, 8]} intensity={1.35} castShadow shadow-mapSize={[2048, 2048]} />
        <pointLight position={[-13, 9, -10]} intensity={2.2} color="#22d3ee" />
        <pointLight position={[12, 7, 12]} intensity={1.3} color="#f59e0b" />
        <Stars radius={90} depth={45} count={1800} factor={3} saturation={0} fade speed={0.45} />
        <OrbitControls
          minDistance={10}
          maxDistance={42}
          minPolarAngle={0.2}
          maxPolarAngle={Math.PI / 2.12}
          target={[1, 0, 2]}
          enableDamping
        />
        <City />
      </Canvas>

      {(loading || error) && (
        <div className="absolute left-5 top-5 rounded-md border border-cyan-400/20 bg-slate-950/85 px-4 py-3 text-sm text-slate-200 backdrop-blur">
          {loading ? 'Connecting to simulation engine...' : error}
        </div>
      )}
      <MissionOverlay />
    </div>
  )
}
