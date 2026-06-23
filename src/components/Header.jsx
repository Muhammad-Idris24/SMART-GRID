import { useGridStore } from '../store/useGridStore'

export default function Header() {
  const snapshot = useGridStore((state) => state.snapshot)
  const connected = useGridStore((state) => state.connected)
  const runtime = useGridStore((state) => state.runtime)
  const metrics = snapshot?.metrics

  return (
    <header className="h-[72px] bg-slate-950/95 border-b border-cyan-400/15 flex items-center justify-between px-5 lg:px-7">
      <div className="min-w-0">
        <div className="text-lg lg:text-xl font-black tracking-wide text-cyan-200">GridGuard Metaverse Crisis Lab</div>
        <div className="text-xs text-slate-400">Interactive smart-grid resilience training for IEEE Metaverse Grand Challenge</div>
      </div>
      <div className="hidden md:flex items-center gap-5">
        <Metric label="Stability" value={Math.round(metrics?.stabilityScore ?? 100)} tone="text-emerald-300" />
        <Metric label="Frequency" value={`${(snapshot?.frequencyHz ?? 60).toFixed(2)} Hz`} tone="text-cyan-200" />
        <Metric label="Hospital" value={`${Math.round(metrics?.criticalLoadServedPct ?? metrics?.hospitalUptimePct ?? 100)}%`} tone="text-rose-200" />
        <div className="flex items-center gap-2 text-xs text-slate-300">
          <span className={`h-2.5 w-2.5 rounded-full ${connected ? 'bg-emerald-400' : 'bg-amber-400'}`} />
          {connected ? `Live ${runtime}` : 'Starting'}
        </div>
      </div>
    </header>
  )
}

function Metric({ label, value, tone }) {
  return (
    <div className="text-right">
      <div className="text-[11px] uppercase tracking-[0.18em] text-slate-500">{label}</div>
      <div className={`text-2xl font-black ${tone}`}>{value}</div>
    </div>
  )
}
