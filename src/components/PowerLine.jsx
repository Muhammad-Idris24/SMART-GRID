import { Line } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { mapPosition, statusTone, useGridStore } from '../store/useGridStore'

const colors = {
  stable: '#22c55e',
  warning: '#f59e0b',
  critical: '#ef4444',
  offline: '#475569'
}

export default function PowerLine({ line, fromNode, toNode }) {
  const selectLine = useGridStore((state) => state.selectLine)
  const selected = useGridStore((state) => state.selectedLineId === line.id)
  const core = useRef()
  const halo = useRef()
  const pulse = useRef()
  const tone = statusTone(line.failed ? 'failed' : line.status || (line.enabled ? 'stable' : 'offline'))
  const color = colors[tone]
  const active = line.enabled && !line.failed

  const points = useMemo(() => {
    if (!fromNode || !toNode) return []
    const from = mapPosition(fromNode)
    const to = mapPosition(toNode)
    return [
      [from[0], 1.05, from[2]],
      [(from[0] + to[0]) / 2, 2.9, (from[2] + to[2]) / 2],
      [to[0], 1.05, to[2]]
    ]
  }, [fromNode, toNode])

  const curve = useMemo(() => {
    if (!points.length) return null
    return new THREE.CatmullRomCurve3(points.map((point) => new THREE.Vector3(...point)))
  }, [points])

  useFrame(({ clock }) => {
    if (!core.current || !halo.current) return
    const pulseAmount = 0.52 + Math.sin(clock.elapsedTime * 5 + (line.flowMw ?? 0) * 0.08) * 0.22
    core.current.material.opacity = active ? Math.max(0.36, pulseAmount) : 0.2
    halo.current.material.opacity = active ? (selected ? 0.56 : 0.25) : 0.08
    if (curve && active && pulse.current) {
      const speed = 0.08 + Math.min(0.22, (line.flowMw ?? 0) / Math.max(1, line.capacityMw) * 0.14)
      const point = curve.getPoint((clock.elapsedTime * speed + line.id.length * 0.07) % 1)
      pulse.current.position.copy(point)
      pulse.current.visible = true
      pulse.current.material.opacity = tone === 'critical' ? 0.95 : 0.72
    } else if (pulse.current) {
      pulse.current.visible = false
    }
  })

  if (!points.length) return null

  return (
    <group onClick={(event) => { event.stopPropagation(); selectLine(line.id) }}>
      <Line ref={halo} points={points} color={selected ? '#e0f2fe' : color} lineWidth={selected ? 13 : 9} transparent opacity={0.28} />
      <Line ref={core} points={points} color={color} lineWidth={selected ? 4.5 : 3.2} transparent opacity={active ? 0.9 : 0.22} />
      <mesh ref={pulse}>
        <sphereGeometry args={[0.12, 16, 16]} />
        <meshBasicMaterial color={color} transparent opacity={0.72} />
      </mesh>
    </group>
  )
}
