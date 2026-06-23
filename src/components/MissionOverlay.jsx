import { useState } from 'react'
import { buildLearningModel } from '../lib/learning'
import { useGridStore } from '../store/useGridStore'

export default function MissionOverlay() {
  const [expanded, setExpanded] = useState(false)
  const snapshot = useGridStore((state) => state.snapshot)
  const triggerScenario = useGridStore((state) => state.triggerScenario)
  const applyAction = useGridStore((state) => state.applyAction)
  const setDemoMode = useGridStore((state) => state.setDemoMode)

  if (!snapshot) return null

  const learning = buildLearningModel(snapshot)
  const primaryAction = getPrimaryAction(snapshot)

  return (
    <div className="pointer-events-none absolute bottom-4 left-4 z-10 hidden w-[280px] md:block">
      <section className={`pointer-events-auto rounded-md border bg-slate-950/78 p-2.5 shadow-2xl backdrop-blur-md ${chapterBorder(learning.chapter.tone)}`}>
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="text-[9px] font-bold uppercase tracking-[0.18em] text-cyan-300">Mission HUD</div>
            <h1 className="mt-0.5 truncate text-sm font-black text-slate-50">{learning.chapter.title}</h1>
            {expanded && <p className="mt-1 text-xs leading-5 text-slate-300">{learning.chapter.subtitle}</p>}
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <div className="rounded border border-cyan-400/20 bg-cyan-400/10 px-2 py-1 text-center">
              <div className="text-[9px] uppercase tracking-[0.16em] text-cyan-200">{learning.elapsedLabel}</div>
            </div>
            <div className="rounded border border-emerald-400/20 bg-emerald-400/10 px-2 py-1 text-xs font-black text-white">{learning.grade}</div>
          </div>
        </div>

        {expanded ? (
          <div className="mt-3 grid gap-2">
            {learning.objectives.map((objective) => (
              <div key={objective.label} className="flex items-start gap-2 rounded border border-slate-700/80 bg-slate-900/70 p-2">
                <span className={`mt-1 h-2 w-2 rounded-full ${objective.complete ? 'bg-emerald-400' : objective.urgent ? 'bg-rose-400' : 'bg-amber-400'}`} />
                <div>
                  <div className="text-[11px] font-bold text-slate-100">{objective.label}</div>
                  <div className="text-[10px] text-slate-400">{objective.detail}</div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="mt-2 flex items-center gap-1.5">
            {learning.objectives.map((objective) => (
              <span
                key={objective.label}
                title={`${objective.label}: ${objective.detail}`}
                className={`h-2 w-2 rounded-full ${objective.complete ? 'bg-emerald-400' : objective.urgent ? 'bg-rose-400' : 'bg-amber-400'}`}
              />
            ))}
            <span className="text-[10px] text-slate-400">Objectives</span>
          </div>
        )}

        <div className="mt-2 grid grid-cols-[1fr_auto] gap-2">
          <button className="control-button py-1.5 bg-cyan-500/20 text-cyan-100 hover:bg-cyan-500/30" onClick={() => primaryAction.run({ triggerScenario, applyAction })}>
            {primaryAction.label}
          </button>
          <button className="control-button py-1.5 bg-slate-800 text-slate-200 hover:bg-slate-700" onClick={() => setExpanded((value) => !value)}>
            {expanded ? 'Hide' : 'Details'}
          </button>
        </div>
        {expanded && (
          <button className="control-button mt-2 w-full bg-amber-500/15 text-amber-100 hover:bg-amber-500/25" onClick={() => setDemoMode(!snapshot.demoRunning)}>
            {snapshot.demoRunning ? 'Stop Presenter Demo' : 'Run Presenter Demo'}
          </button>
        )}
      </section>
    </div>
  )
}

function getPrimaryAction(snapshot) {
  const backup = snapshot.nodes?.find((node) => node.id === 'gen-backup')
  const hospital = snapshot.nodes?.find((node) => node.id === 'load-hospital')
  const hospitalServedPct = hospital?.demandMw > 0 ? (hospital.servedMw / hospital.demandMw) * 100 : 100

  if (!snapshot.activeScenario) {
    return {
      label: 'Trigger Transformer Failure',
      run: ({ triggerScenario }) => triggerScenario('transformer_failure')
    }
  }

  if (!backup?.online) {
    return {
      label: 'Dispatch Backup Generation',
      run: ({ applyAction }) => applyAction({ type: 'activate_backup', nodeId: 'gen-backup' })
    }
  }

  if (hospitalServedPct < 98) {
    return {
      label: 'Prioritize Hospital Load',
      run: ({ applyAction }) => applyAction({ type: 'prioritize_hospital' })
    }
  }

  return {
    label: 'Shed Industrial Load',
    run: ({ applyAction }) => applyAction({ type: 'shed_load', nodeId: 'load-ind' })
  }
}

function chapterBorder(tone) {
  if (tone === 'critical') return 'border-rose-400/35'
  if (tone === 'warning') return 'border-amber-400/35'
  return 'border-cyan-400/25'
}
