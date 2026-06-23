import { useEffect } from 'react'
import CityScene from './components/CityScene'
import ControlPanel from './components/ControlPanel'
import Header from './components/Header'
import { useGridStore } from './store/useGridStore'

function App() {
  const connect = useGridStore((state) => state.connect)
  const fetchState = useGridStore((state) => state.fetchState)

  useEffect(() => {
    fetchState()
    connect()
  }, [connect, fetchState])

  return (
    <div className="w-full h-screen bg-slate-950 text-white overflow-hidden">
      <Header />
      <div className="flex flex-col xl:flex-row h-[calc(100%-72px)]">
        <main className="flex-1 relative min-h-[48vh] xl:min-h-0">
          <CityScene />
        </main>
        <aside className="w-full xl:w-[390px] bg-slate-950/95 border-t xl:border-t-0 xl:border-l border-cyan-400/15">
          <ControlPanel />
        </aside>
      </div>
    </div>
  )
}

export default App
