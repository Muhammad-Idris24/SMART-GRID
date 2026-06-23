import { createContext, useContext, useState, useCallback } from 'react'

const initialNodes = [
  { id: 'power-plant', name: 'Power Plant', type: 'generator', x: -10, z: -10, powerOut: 100, status: 'normal', priority: 1 },
  { id: 'backup-gen', name: 'Backup Generator', type: 'generator', x: -8, z: -8, powerOut: 50, status: 'offline', priority: 1 },
  { id: 'solar-farm', name: 'Solar Farm', type: 'solar', x: 8, z: -10, powerOut: 40, status: 'normal', priority: 2 },
  { id: 'substation', name: 'Substation', type: 'substation', x: 0, z: 0, status: 'normal', priority: 3 },
  { id: 'hospital', name: 'City Hospital', type: 'hospital', x: -8, z: 8, demand: 60, status: 'normal', priority: 1 },
  { id: 'residential', name: 'Residential Zone', type: 'residential', x: 8, z: 8, demand: 45, status: 'normal', priority: 3, loadShed: false },
  { id: 'commercial', name: 'Commercial District', type: 'commercial', x: 10, z: 0, demand: 35, status: 'normal', priority: 2, loadShed: false },
]

const initialLines = [
  { id: 'line-1', from: 'power-plant', to: 'substation', capacity: 150, active: true, status: 'normal' },
  { id: 'line-2', from: 'solar-farm', to: 'substation', capacity: 80, active: true, status: 'normal' },
  { id: 'line-3', from: 'backup-gen', to: 'substation', capacity: 80, active: false, status: 'offline' },
  { id: 'line-4', from: 'substation', to: 'hospital', capacity: 100, active: true, status: 'normal' },
  { id: 'line-5', from: 'substation', to: 'residential', capacity: 70, active: true, status: 'normal' },
  { id: 'line-6', from: 'substation', to: 'commercial', capacity: 60, active: true, status: 'normal' },
]

const GridContext = createContext()

export function GridProvider({ children }) {
  const [nodes, setNodes] = useState(initialNodes)
  const [lines, setLines] = useState(initialLines)
  const [gamePhase, setGamePhase] = useState('intro')
  const [score, setScore] = useState(0)
  const [time, setTime] = useState(0)
  const [crisisActive, setCrisisActive] = useState(false)

  const toggleLine = useCallback((lineId) => {
    setLines(prev => prev.map(line => {
      if (line.id === lineId) {
        const newActive = !line.active
        return { ...line, active: newActive, status: newActive ? 'normal' : 'offline' }
      }
      return line
    }))
  }, [])

  const toggleBackupGenerator = useCallback(() => {
    setNodes(prev => prev.map(node => {
      if (node.id === 'backup-gen') {
        const newStatus = node.status === 'offline' ? 'normal' : 'offline'
        setLines(lines => lines.map(line => {
          if (line.id === 'line-3') {
            return { ...line, active: newStatus === 'normal', status: newStatus }
          }
          return line
        }))
        return { ...node, status: newStatus }
      }
      return node
    }))
  }, [])

  const toggleLoadShed = useCallback((nodeId) => {
    setNodes(prev => prev.map(node => {
      if (node.id === nodeId) {
        return { ...node, loadShed: !node.loadShed, status: !node.loadShed ? 'warning' : 'normal' }
      }
      return node
    }))
  }, [])

  const triggerCrisis = useCallback(() => {
    setCrisisActive(true)
    setGamePhase('playing')
    setNodes(prev => prev.map(node => {
      if (node.id === 'solar-farm') {
        return { ...node, powerOut: 10, status: 'warning' }
      }
      if (node.id === 'substation') {
        return { ...node, status: 'warning' }
      }
      return node
    }))
    setLines(prev => prev.map(line => {
      if (line.id === 'line-2') {
        return { ...line, status: 'warning' }
      }
      return line
    }))
  }, [])

  const startGame = useCallback(() => {
    setGamePhase('intro')
    setScore(0)
    setTime(0)
    setCrisisActive(false)
    setNodes(initialNodes)
    setLines(initialLines)
  }, [])

  useEffect(() => {
    let timer
    if (gamePhase === 'playing') {
      timer = setInterval(() => {
        setTime(t => t + 1)
        setScore(s => s + (crisisActive ? 2 : 1))
      }, 1000)
    }
    return () => clearInterval(timer)
  }, [gamePhase, crisisActive])

  const value = {
    nodes,
    lines,
    gamePhase,
    score,
    time,
    crisisActive,
    toggleLine,
    toggleBackupGenerator,
    toggleLoadShed,
    triggerCrisis,
    startGame,
    setGamePhase
  }

  return (
    <GridContext.Provider value={value}>
      {children}
    </GridContext.Provider>
  )
}

export function useGrid() {
  const context = useContext(GridContext)
  if (!context) {
    throw new Error('useGrid must be used within GridProvider')
  }
  return context
}
