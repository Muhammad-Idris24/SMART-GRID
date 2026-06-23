import { useMemo } from 'react'
import { useGridStore } from '../store/useGridStore'
import GridNode from './GridNode'
import PowerLine from './PowerLine'
import Ground from './Ground'

export default function City() {
  const snapshot = useGridStore((state) => state.snapshot)
  const nodes = useMemo(() => snapshot?.nodes ?? [], [snapshot?.nodes])
  const edges = snapshot?.edges ?? []

  const nodesById = useMemo(() => new Map(nodes.map((node) => [node.id, node])), [nodes])

  return (
    <group>
      <Ground />
      <CityBlocks />
      {edges.map((edge) => (
        <PowerLine
          key={edge.id}
          line={edge}
          fromNode={nodesById.get(edge.from)}
          toNode={nodesById.get(edge.to)}
        />
      ))}
      {nodes.map((node) => (
        <GridNode key={node.id} node={node} />
      ))}
    </group>
  )
}

function CityBlocks() {
  const blocks = [
    [-10, -5, 1.4, 2.2, 1.7],
    [-7, -1, 1.8, 1.6, 1.2],
    [-3, 6, 1.2, 2.7, 1.4],
    [2, -7, 2.4, 1.4, 1.1],
    [6, -2, 1.3, 2.8, 1.5],
    [10, 4, 2.1, 1.5, 1.3],
    [7, 9, 1.7, 2.3, 1.6],
    [-12, 7, 1.3, 1.6, 1.2]
  ]

  return blocks.map(([x, z, w, d, h], index) => (
    <mesh key={index} position={[x, h / 2, z]} castShadow receiveShadow>
      <boxGeometry args={[w, h, d]} />
      <meshStandardMaterial color="#172033" roughness={0.8} metalness={0.12} />
    </mesh>
  ))
}
