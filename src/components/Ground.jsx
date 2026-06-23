import { Grid } from '@react-three/drei'

export default function Ground() {
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[42, 42]} />
        <meshStandardMaterial color="#07111f" roughness={0.95} />
      </mesh>
      <Grid
        args={[42, 42]}
        cellSize={1}
        cellThickness={0.35}
        cellColor="#164e63"
        sectionSize={6}
        sectionThickness={1.2}
        sectionColor="#22d3ee"
        fadeDistance={34}
        followCamera={false}
        infiniteGrid={false}
      />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, 0]}>
        <ringGeometry args={[13.6, 13.8, 96]} />
        <meshBasicMaterial color="#0e7490" transparent opacity={0.22} />
      </mesh>
    </group>
  )
}
