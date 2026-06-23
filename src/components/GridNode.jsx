import { Box, Cylinder, Text, Float } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import { mapPosition, nodeOperationalStatus, statusTone, useGridStore } from '../store/useGridStore'

const colors = {
  stable: '#34d399',
  warning: '#fbbf24',
  critical: '#fb7185',
  offline: '#64748b'
}

export default function GridNode({ node }) {
  const selectNode = useGridStore((state) => state.selectNode)
  const selected = useGridStore((state) => state.selectedNodeId === node.id)
  const beacon = useRef()
  const position = mapPosition(node)
  const status = nodeOperationalStatus(node)
  const tone = statusTone(status)
  const color = colors[tone]
  const height = getHeight(node)
  const width = getWidth(node)

  useFrame(({ clock }) => {
    if (!beacon.current) return
    const pulse = 0.65 + Math.sin(clock.elapsedTime * (tone === 'critical' ? 7 : 3)) * 0.25
    beacon.current.material.opacity = tone === 'offline' ? 0.18 : pulse
  })

  return (
    <group position={position} onClick={(event) => { event.stopPropagation(); selectNode(node.id) }}>
      <Float speed={tone === 'critical' ? 4.8 : tone === 'warning' ? 2.8 : 1.2} rotationIntensity={0.09} floatIntensity={0.12}>
        <NodeShape node={node} color={color} height={height} width={width} />
        <Cylinder args={[0.18, 0.24, 0.34]} position={[0, 0.18, 0]}>
          <meshStandardMaterial color={color} emissive={color} emissiveIntensity={1.2} />
        </Cylinder>
        <mesh ref={beacon} position={[0, 0.04, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[width * 0.72, width * 0.92, 48]} />
          <meshBasicMaterial color={color} transparent opacity={0.65} />
        </mesh>
        {selected && (
          <mesh position={[0, 0.07, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[width * 1.05, width * 1.16, 64]} />
            <meshBasicMaterial color="#e0f2fe" transparent opacity={0.9} />
          </mesh>
        )}
        <Text position={[0, height + 0.72, 0]} fontSize={0.46} color="#e0f2fe" anchorX="center" anchorY="middle" outlineWidth={0.025} outlineColor="#020617">
          {node.name}
        </Text>
        <Text position={[0, height + 0.18, 0]} fontSize={0.28} color={color} anchorX="center" anchorY="middle" outlineWidth={0.02} outlineColor="#020617">
          {statusLabel(node)}
        </Text>
      </Float>
    </group>
  )
}

function NodeShape({ node, color, height, width }) {
  if (node.id === 'gen-solar') {
    return (
      <group>
        <Box args={[3.5, 0.16, 2.6]} position={[0, 0.62, 0]} rotation={[0, -0.25, 0]}>
          <meshStandardMaterial color="#075985" emissive={color} emissiveIntensity={0.45} metalness={0.25} roughness={0.32} />
        </Box>
        <Cylinder args={[0.12, 0.16, 0.9]} position={[0, 0.34, 0]}>
          <meshStandardMaterial color="#94a3b8" />
        </Cylinder>
      </group>
    )
  }

  if (node.type === 'generator') {
    return (
      <group>
        <Cylinder args={[width * 0.45, width * 0.55, height, 8]} position={[0, height / 2, 0]} castShadow>
          <meshStandardMaterial color="#1d4ed8" emissive={color} emissiveIntensity={0.22} roughness={0.46} metalness={0.18} />
        </Cylinder>
        <Cylinder args={[0.18, 0.24, height * 1.35, 10]} position={[0.65, height * 0.72, -0.55]} castShadow>
          <meshStandardMaterial color="#334155" emissive={color} emissiveIntensity={0.12} />
        </Cylinder>
      </group>
    )
  }

  return (
    <Box args={[width, height, width]} position={[0, height / 2, 0]} castShadow receiveShadow>
      <meshStandardMaterial
        color={node.critical ? '#7f1d1d' : node.type === 'substation' ? '#334155' : '#243244'}
        emissive={color}
        emissiveIntensity={node.critical ? 0.38 : 0.24}
        roughness={0.62}
        metalness={0.08}
      />
    </Box>
  )
}

function getHeight(node) {
  if (node.critical) return 3.4
  if (node.type === 'generator') return node.backup ? 1.8 : 3
  if (node.type === 'substation') return 2.15
  return node.id === 'load-ind' ? 3.2 : 2.35
}

function getWidth(node) {
  if (node.id === 'gen-solar') return 2.3
  if (node.critical) return 2.1
  if (node.type === 'substation') return 1.75
  return 1.65
}

function statusLabel(node) {
  if (node.type === 'generator') return node.online ? `${Math.round(node.outputMw)} MW` : 'OFFLINE'
  if (node.type === 'load') return node.shed ? 'LOAD SHED' : `${Math.round(node.servedMw ?? 0)}/${Math.round(node.demandMw ?? 0)} MW`
  return node.status?.toUpperCase() ?? 'ONLINE'
}
