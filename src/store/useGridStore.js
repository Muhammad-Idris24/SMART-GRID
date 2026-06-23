import { create } from 'zustand'
import { BrowserSimulationEngine } from '../simulation/browserEngine'

const runtimePreference = new URLSearchParams(window.location.search).get('runtime')
const shouldUseServerRuntime = runtimePreference === 'server' || import.meta.env.VITE_SIM_RUNTIME === 'server'

const initialState = {
  snapshot: null,
  connected: false,
  loading: true,
  error: null,
  runtime: shouldUseServerRuntime ? 'server' : 'browser',
  selectedNodeId: null,
  selectedLineId: null,
  eventSource: null,
  browserEngine: null,
  browserUnsubscribe: null
}

async function postJson(path, body) {
  const response = await fetch(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  })

  if (!response.ok) {
    const payload = await response.json().catch(() => ({}))
    throw new Error(payload.error || `Request failed: ${response.status}`)
  }

  return response.json()
}

function createBrowserRuntime(set, get) {
  let engine = get().browserEngine
  if (!engine) {
    engine = new BrowserSimulationEngine()
    const unsubscribe = engine.subscribe((snapshot) => {
      set({
        snapshot,
        connected: true,
        loading: false,
        error: null,
        runtime: 'browser'
      })
    })
    set({ browserEngine: engine, browserUnsubscribe: unsubscribe })
  }
  engine.start()
  return engine
}

export const useGridStore = create((set, get) => ({
  ...initialState,

  connect: () => {
    if (!shouldUseServerRuntime) {
      createBrowserRuntime(set, get)
      return
    }

    if (get().eventSource) return

    const eventSource = new EventSource('/api/stream')

    eventSource.addEventListener('snapshot', (event) => {
      set({
        snapshot: JSON.parse(event.data),
        connected: true,
        loading: false,
        error: null,
        runtime: 'server'
      })
    })

    eventSource.onerror = () => {
      eventSource.close()
      set({ eventSource: null, connected: false, error: 'Server stream unavailable. Switching to browser simulation.' })
      createBrowserRuntime(set, get)
    }

    set({ eventSource })
  },

  fetchState: async () => {
    if (!shouldUseServerRuntime) {
      const engine = createBrowserRuntime(set, get)
      set({ snapshot: engine.snapshot(), loading: false, error: null, runtime: 'browser' })
      return
    }

    try {
      const response = await fetch('/api/state')
      if (!response.ok) throw new Error(`State request failed: ${response.status}`)
      const snapshot = await response.json()
      set({ snapshot, loading: false, error: null, runtime: 'server' })
    } catch {
      const engine = createBrowserRuntime(set, get)
      set({ snapshot: engine.snapshot(), loading: false, error: null, runtime: 'browser' })
    }
  },

  selectNode: (selectedNodeId) => set({ selectedNodeId, selectedLineId: null }),
  selectLine: (selectedLineId) => set({ selectedLineId, selectedNodeId: null }),

  applyAction: async (action) => {
    if (get().runtime === 'browser') {
      try {
        const snapshot = get().browserEngine.applyAction(action)
        set({ snapshot, error: null })
      } catch (error) {
        set({ error: error.message })
      }
      return
    }

    try {
      const snapshot = await postJson('/api/action', action)
      set({ snapshot, error: null })
    } catch (error) {
      set({ error: error.message })
    }
  },

  triggerScenario: async (id) => {
    if (get().runtime === 'browser') {
      try {
        const engine = get().browserEngine
        engine.triggerScenario(id)
        set({ snapshot: engine.snapshot(), error: null })
      } catch (error) {
        set({ error: error.message })
      }
      return
    }

    try {
      const payload = await postJson('/api/scenario', { id })
      set({ snapshot: payload.state, error: null })
    } catch (error) {
      set({ error: error.message })
    }
  },

  setDemoMode: async (enabled) => {
    if (get().runtime === 'browser') {
      get().browserEngine.setDemoMode(enabled)
      set({ snapshot: get().browserEngine.snapshot(), error: null })
      return
    }

    try {
      await postJson('/api/demo', { enabled })
      set({ error: null })
    } catch (error) {
      set({ error: error.message })
    }
  },

  reset: async () => {
    await get().applyAction({ type: 'reset' })
  }
}))

export function mapPosition(node) {
  return [((node.x ?? 50) - 50) / 3.2, 0, ((node.y ?? 50) - 50) / 3.2]
}

export function nodeOperationalStatus(node) {
  if (!node.online) return 'offline'
  if (node.status) return node.status
  if (node.type === 'generator') return node.outputMw > 0 ? 'stable' : 'offline'
  return 'stable'
}

export function statusTone(status) {
  if (status === 'failed' || status === 'overloaded') return 'critical'
  if (status === 'stressed' || status === 'shed') return 'warning'
  if (status === 'offline') return 'offline'
  return 'stable'
}
