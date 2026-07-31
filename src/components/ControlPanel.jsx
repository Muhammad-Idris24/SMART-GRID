import { useEffect, useState } from 'react'
import { useGridStore } from '../store/useGridStore'
import { buildLearningModel } from '../lib/learning'
import { createReportDownload, evaluateTask, labTasks } from '../lib/taskFlow'

const taskIndexKey = 'gridguard-task-index'
const completedKey = 'gridguard-completed-tasks'

export default function ControlPanel() {
  const snapshot = useGridStore((state) => state.snapshot)
  const selectedNodeId = useGridStore((state) => state.selectedNodeId)
  const selectedLineId = useGridStore((state) => state.selectedLineId)
  const applyAction = useGridStore((state) => state.applyAction)
  const triggerScenario = useGridStore((state) => state.triggerScenario)
  const reset = useGridStore((state) => state.reset)

  const [currentTaskIndex, setCurrentTaskIndex] = useState(() => readNumber(taskIndexKey, 0))
  const currentTask = labTasks[Math.min(currentTaskIndex, labTasks.length - 1)]
  const [taskStarted, setTaskStarted] = useState(false)
  const [busy, setBusy] = useState(false)
  const [reportText, setReportText] = useState(() => readText(reportKey(currentTask.id)))
  const [completedTasks, setCompletedTasks] = useState(() => readJson(completedKey, []))

  useEffect(() => {
    localStorage.setItem(taskIndexKey, String(currentTaskIndex))
    setReportText(readText(reportKey(currentTask.id)))
    setTaskStarted(false)
  }, [currentTask.id, currentTaskIndex])

  useEffect(() => {
    localStorage.setItem(reportKey(currentTask.id), reportText)
  }, [currentTask.id, reportText])

  useEffect(() => {
    localStorage.setItem(completedKey, JSON.stringify(completedTasks))
  }, [completedTasks])

  if (!snapshot) {
    return (
      <div className="h-full p-5 text-sm text-slate-300">
        Waiting for simulation state from the engine...
      </div>
    )
  }

  const nodes = snapshot.nodes ?? []
  const edges = snapshot.edges ?? []
  const metrics = snapshot.metrics ?? {}
  const loads = nodes.filter((node) => node.type === 'load')
  const backup = nodes.find((node) => node.id === 'gen-backup')
  const selectedNode = nodes.find((node) => node.id === selectedNodeId)
  const selectedLine = edges.find((edge) => edge.id === selectedLineId)
  const selectedAsset = selectedNode || selectedLine
  const learning = buildLearningModel(snapshot)
  const wordTotal = countWords(reportText)
  const taskState = evaluateTask(currentTask, snapshot, {
    hasSelectedAsset: Boolean(selectedAsset),
    hasStartedTask: taskStarted || Boolean(snapshot.activeScenario),
    reportText
  })
  const taskDone = completedTasks.includes(currentTask.id)
  const passportScore = completedTasks.length * 250 + Math.round((metrics.stabilityScore ?? 0) / 2)
  const timeline = getTimeline(snapshot).slice(0, 5)

  async function startTask() {
    setBusy(true)
    await reset()
    setTaskStarted(true)
    if (currentTask.scenarioId) await triggerScenario(currentTask.scenarioId)
    setBusy(false)
  }

  async function resetTask() {
    setBusy(true)
    await reset()
    setTaskStarted(false)
    setBusy(false)
  }

  function submitReport() {
    if (!taskState.canSubmit) return
    const nextCompleted = Array.from(new Set([...completedTasks, currentTask.id]))
    setCompletedTasks(nextCompleted)
    downloadMarkdown(`${currentTask.id}-report.md`, createReportDownload(currentTask, snapshot, reportText))
  }

  function goToTask(index) {
    setCurrentTaskIndex(Math.max(0, Math.min(index, labTasks.length - 1)))
  }

  const primaryRecommendation = snapshot.recommendations?.[0]

  return (
    <div className="h-full overflow-y-auto p-5 space-y-5">
      <section className="rounded-md border border-cyan-400/25 bg-slate-900/80 p-4 shadow-[0_0_28px_rgba(34,211,238,0.08)]">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-[0.2em] text-cyan-300">GridGuard Lab</div>
            <h2 className="mt-1 text-lg font-black text-slate-50">{currentTask.title}</h2>
            <p className="mt-2 text-xs leading-5 text-slate-300">{currentTask.briefing}</p>
          </div>
          <span className={`shrink-0 rounded border px-2 py-1 text-[11px] font-black uppercase ${taskDone ? 'border-emerald-400/30 bg-emerald-400/10 text-emerald-200' : 'border-amber-400/30 bg-amber-400/10 text-amber-100'}`}>
            {taskDone ? 'Submitted' : currentTask.estimatedTime}
          </span>
        </div>

        <TaskStepper currentTaskIndex={currentTaskIndex} completedTasks={completedTasks} goToTask={goToTask} />

        <div className="mt-4 rounded border border-slate-700 bg-slate-950/60 p-3">
          <div className="text-xs font-bold text-emerald-300">Learning target</div>
          <p className="mt-1 text-xs leading-5 text-slate-300">{currentTask.learningOutcome}</p>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2">
          <button className="control-button bg-cyan-500/15 text-cyan-100 hover:bg-cyan-500/25" disabled={busy} onClick={startTask}>
            {taskStarted || snapshot.activeScenario ? 'Restart Task' : 'Start Task'}
          </button>
          <button className="control-button bg-slate-800 text-slate-100 hover:bg-slate-700" disabled={busy} onClick={resetTask}>
            Reset Grid
          </button>
        </div>
        <a
          href="/gridguard-student-guide.md"
          target="_blank"
          rel="noreferrer"
          className="mt-3 block rounded border border-cyan-400/20 bg-cyan-950/20 px-3 py-2 text-center text-xs font-bold text-cyan-100 transition hover:bg-cyan-500/15"
        >
          Open student guide
        </a>
      </section>

      <section className="rounded-md border border-cyan-400/15 bg-slate-900/70 p-4">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-sm font-bold text-cyan-100">Live Objectives</h2>
          <span className={`rounded px-2 py-1 text-[11px] font-bold uppercase ${taskState.complete ? 'bg-emerald-500/20 text-emerald-100' : 'bg-amber-500/20 text-amber-100'}`}>
            {taskState.complete ? 'Ready to report' : 'In progress'}
          </span>
        </div>
        <div className="mt-3 space-y-2">
          {currentTask.actions.map((action, index) => (
            <ChecklistItem key={action} action={action} index={index} complete={objectiveLooksComplete(currentTask, snapshot, selectedAsset, taskStarted, action)} />
          ))}
        </div>
        <div className="mt-3 rounded border border-amber-400/20 bg-amber-950/10 p-3">
          <div className="text-xs font-bold text-amber-200">Mentor hint</div>
          <p className="mt-1 text-xs leading-5 text-slate-300">{primaryRecommendation?.reason ?? currentTask.mentorHint}</p>
        </div>
      </section>

      <section className="grid grid-cols-2 gap-3">
        <Metric label="Frequency" value={`${(snapshot.frequencyHz ?? 60).toFixed(2)} Hz`} tone={(snapshot.frequencyHz ?? 60) >= 59.75 ? 'text-emerald-300' : 'text-rose-300'} />
        <Metric label="Stability" value={`${Math.round(metrics.stabilityScore ?? 0)}`} tone={(metrics.stabilityScore ?? 0) >= 75 ? 'text-emerald-300' : 'text-amber-300'} />
        <Metric label="Hospital" value={`${Math.round(metrics.criticalLoadServedPct ?? metrics.hospitalUptimePct ?? 100)}%`} tone={(metrics.criticalLoadServedPct ?? 100) >= 98 ? 'text-emerald-300' : 'text-rose-300'} />
        <Metric label="Outage" value={`${Math.round(metrics.outageMw ?? 0)} MW`} tone={(metrics.outageMw ?? 0) > 0 ? 'text-rose-300' : 'text-emerald-300'} />
        <Metric label="Renewables" value={`${Math.round(metrics.renewableSharePct ?? 0)}%`} tone="text-cyan-100" />
        <Metric label="Carbon" value={`${Math.round(metrics.carbonIntensityKgMwh ?? 0)}`} tone={(metrics.carbonIntensityKgMwh ?? 0) > 500 ? 'text-amber-300' : 'text-cyan-100'} />
      </section>

      <section className="rounded-md border border-cyan-400/15 bg-slate-900/70 p-4">
        <h2 className="text-sm font-bold text-cyan-100">Operator Actions</h2>
        <p className="mt-1 text-xs leading-5 text-slate-400">Use actions to change the grid, then use telemetry as evidence in the report.</p>
        <div className="mt-4 grid grid-cols-2 gap-2">
          <button className="control-button bg-emerald-500/15 text-emerald-100 hover:bg-emerald-500/25" onClick={() => applyAction({ type: 'activate_backup', nodeId: 'gen-backup' })}>
            {backup?.online ? 'Backup Online' : 'Activate Backup'}
          </button>
          <button className="control-button bg-rose-500/15 text-rose-100 hover:bg-rose-500/25" onClick={() => applyAction({ type: 'prioritize_hospital' })}>
            Prioritize Hospital
          </button>
        </div>
        <div className="mt-4 space-y-2">
          {loads.map((node) => (
            <LoadRow key={node.id} node={node} applyAction={applyAction} />
          ))}
        </div>
      </section>

      <section className="rounded-md border border-cyan-400/15 bg-slate-900/70 p-4">
        <h2 className="text-sm font-bold text-cyan-100">Academic Report</h2>
        <p className="mt-1 text-xs leading-5 text-slate-400">{currentTask.reportPrompt}</p>
        <textarea
          value={reportText}
          onChange={(event) => setReportText(event.target.value)}
          className="mt-3 min-h-40 w-full resize-y rounded border border-slate-700 bg-slate-950/80 p-3 text-sm leading-6 text-slate-100 outline-none transition placeholder:text-slate-600 focus:border-cyan-400/70"
          placeholder="Explain your diagnosis, actions, trade-offs, and evidence from the live metrics..."
        />
        <div className="mt-3 flex items-center justify-between gap-3 text-xs">
          <span className={wordTotal >= 80 ? 'font-bold text-emerald-300' : 'text-slate-400'}>
            {wordTotal} / 80 words
          </span>
          <span className={taskState.reportReady ? 'text-emerald-300' : 'text-amber-300'}>{taskState.reportMessage}</span>
        </div>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <button className="control-button bg-cyan-500/15 text-cyan-100 hover:bg-cyan-500/25" disabled={!taskState.canSubmit} onClick={submitReport}>
            Submit Report
          </button>
          <button
            className="control-button bg-emerald-500/15 text-emerald-100 hover:bg-emerald-500/25"
            disabled={!taskDone || currentTaskIndex >= labTasks.length - 1}
            onClick={() => goToTask(currentTaskIndex + 1)}
          >
            Next Task
          </button>
        </div>
      </section>

      <section className="rounded-md border border-emerald-400/20 bg-emerald-950/10 p-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-bold text-emerald-100">Competency Passport</h2>
            <p className="mt-1 text-xs text-slate-400">Earned by completing tasks and submitting evidence.</p>
          </div>
          <div className="text-right">
            <div className="text-[10px] uppercase tracking-[0.16em] text-slate-500">Lab score</div>
            <div className="text-xl font-black text-emerald-300">{passportScore}</div>
          </div>
        </div>
        <div className="mt-3 grid grid-cols-2 gap-2">
          {labTasks.map((task, index) => (
            <PassportBadge key={task.id} task={task} index={index} earned={completedTasks.includes(task.id)} active={index === currentTaskIndex} />
          ))}
        </div>
      </section>

      <section className="rounded-md border border-cyan-400/15 bg-slate-900/70 p-4">
        <h2 className="text-sm font-bold text-cyan-100">Decision Feedback</h2>
        <p className="mt-1 text-xs leading-5 text-slate-400">{learning.quality.summary}</p>
        <div className="mt-3 space-y-3">
          <MiniMeter label="Resilience" value={learning.quality.resilience} tone="bg-emerald-400" />
          <MiniMeter label="Efficiency" value={learning.quality.efficiency} tone="bg-cyan-400" />
          <MiniMeter label="Learning Gain" value={learning.quality.learningGain} tone="bg-amber-400" />
        </div>
      </section>

      <section className="rounded-md border border-cyan-400/15 bg-slate-900/70 p-4">
        <h2 className="text-sm font-bold text-cyan-100">Transmission Lines</h2>
        <div className="mt-3 max-h-44 space-y-2 overflow-y-auto pr-1">
          {edges.map((edge) => (
            <LineRow key={edge.id} edge={edge} applyAction={applyAction} />
          ))}
        </div>
      </section>

      <section className="rounded-md border border-cyan-400/15 bg-slate-900/70 p-4">
        <h2 className="text-sm font-bold text-cyan-100">Selected Asset</h2>
        <SelectedAsset node={selectedNode} line={selectedLine} />
      </section>

      <section className="rounded-md border border-cyan-400/15 bg-slate-900/70 p-4">
        <h2 className="text-sm font-bold text-cyan-100">Action Log</h2>
        <div className="mt-3 space-y-2">
          {timeline.length === 0 && <p className="text-xs text-slate-400">Start a task to generate evidence.</p>}
          {timeline.map((item, index) => (
            <div key={`${item.id ?? item.type}-${index}`} className="border-l-2 border-cyan-400/40 pl-3 text-xs text-slate-300">
              <div className="flex items-center justify-between gap-3">
                <span className="font-semibold text-slate-100">{item.name ?? item.label}</span>
                <span className={`rounded px-1.5 py-0.5 text-[10px] font-bold uppercase ${item.kind === 'action' ? 'bg-emerald-400/10 text-emerald-200' : 'bg-rose-400/10 text-rose-200'}`}>
                  {item.kind}
                </span>
              </div>
              <div className="text-slate-500">{Math.round(item.atSeconds ?? 0)}s - {item.message ?? item.type}</div>
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}

function PassportBadge({ task, index, earned, active }) {
  return (
    <div className={`rounded border p-3 ${earned ? 'border-emerald-400/35 bg-emerald-400/10' : active ? 'border-cyan-400/35 bg-cyan-400/10' : 'border-slate-700 bg-slate-950/60'}`}>
      <div className="flex items-center justify-between gap-2">
        <span className={`text-xs font-black ${earned ? 'text-emerald-200' : active ? 'text-cyan-100' : 'text-slate-500'}`}>Badge {index + 1}</span>
        <span className={`rounded px-1.5 py-0.5 text-[10px] font-bold uppercase ${earned ? 'bg-emerald-400 text-slate-950' : 'bg-slate-800 text-slate-400'}`}>
          {earned ? 'Earned' : 'Locked'}
        </span>
      </div>
      <div className="mt-1 text-[11px] leading-4 text-slate-300">{task.learningOutcome.split('.')[0]}.</div>
    </div>
  )
}

function TaskStepper({ currentTaskIndex, completedTasks, goToTask }) {
  return (
    <div className="mt-4 grid grid-cols-4 gap-2">
      {labTasks.map((task, index) => {
        const active = index === currentTaskIndex
        const complete = completedTasks.includes(task.id)
        return (
          <button
            key={task.id}
            onClick={() => goToTask(index)}
            className={`rounded border px-2 py-2 text-left transition ${active ? 'border-cyan-300 bg-cyan-400/10' : complete ? 'border-emerald-400/30 bg-emerald-400/10' : 'border-slate-700 bg-slate-950/60 hover:border-cyan-400/40'}`}
            title={task.title}
          >
            <div className={`text-xs font-black ${active ? 'text-cyan-100' : complete ? 'text-emerald-200' : 'text-slate-400'}`}>T{index + 1}</div>
            <div className="mt-0.5 truncate text-[10px] text-slate-400">{complete ? 'Done' : 'Lab'}</div>
          </button>
        )
      })}
    </div>
  )
}

function ChecklistItem({ action, index, complete }) {
  return (
    <div className="flex items-start gap-3 rounded border border-slate-700 bg-slate-950/60 p-3">
      <span className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded text-[11px] font-black ${complete ? 'bg-emerald-400 text-slate-950' : 'bg-slate-800 text-slate-400'}`}>
        {complete ? '✓' : index + 1}
      </span>
      <span className="text-xs leading-5 text-slate-300">{action}</span>
    </div>
  )
}

function Metric({ label, value, tone = 'text-cyan-100' }) {
  return (
    <div className="rounded-md border border-cyan-400/15 bg-slate-900/70 p-3">
      <div className="text-[11px] uppercase tracking-[0.16em] text-slate-500">{label}</div>
      <div className={`mt-1 text-xl font-black ${tone}`}>{value}</div>
    </div>
  )
}

function MiniMeter({ label, value, tone }) {
  return (
    <div>
      <div className="flex items-center justify-between text-xs">
        <span className="font-semibold text-slate-300">{label}</span>
        <span className="font-black text-slate-100">{value}%</span>
      </div>
      <div className="mt-1 h-2 overflow-hidden rounded bg-slate-800">
        <div className={`h-full ${tone}`} style={{ width: `${Math.max(0, Math.min(100, value))}%` }} />
      </div>
    </div>
  )
}

function LoadRow({ node, applyAction }) {
  const servedPct = node.demandMw > 0 ? Math.min(100, (node.servedMw / node.demandMw) * 100) : 100

  return (
    <div className="rounded border border-slate-700 bg-slate-950/60 p-3">
      <div className="flex items-center justify-between gap-3">
        <div>
          <div className="text-sm font-semibold text-slate-100">{node.name}</div>
          <div className="text-xs text-slate-500">{Math.round(node.servedMw)} / {Math.round(node.demandMw)} MW served</div>
        </div>
        <button
          className={`rounded px-3 py-1.5 text-xs font-bold ${node.shed ? 'bg-slate-700 text-slate-200' : 'bg-amber-500/15 text-amber-100 hover:bg-amber-500/25'}`}
          onClick={() => applyAction({ type: node.shed ? 'restore_load' : 'shed_load', nodeId: node.id })}
        >
          {node.shed ? 'Restore' : 'Shed'}
        </button>
      </div>
      <div className="mt-3 h-1.5 overflow-hidden rounded bg-slate-800">
        <div className={`h-full ${servedPct > 96 ? 'bg-emerald-400' : servedPct > 40 ? 'bg-amber-400' : 'bg-rose-400'}`} style={{ width: `${servedPct}%` }} />
      </div>
    </div>
  )
}

function LineRow({ edge, applyAction }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded border border-slate-700 bg-slate-950/60 px-3 py-2">
      <div className="min-w-0">
        <div className="truncate text-xs font-semibold text-slate-100">{edge.id}</div>
        <div className="text-[11px] text-slate-500">{Math.round(edge.flowMw ?? 0)} / {edge.capacityMw} MW - {edge.status ?? 'stable'}</div>
      </div>
      <button
        className={`rounded px-3 py-1.5 text-xs font-bold ${edge.enabled && !edge.failed ? 'bg-slate-800 text-slate-200 hover:bg-slate-700' : 'bg-emerald-500/15 text-emerald-100 hover:bg-emerald-500/25'}`}
        onClick={() => applyAction({ type: 'toggle_line', edgeId: edge.id, enabled: !(edge.enabled && !edge.failed) })}
      >
        {edge.enabled && !edge.failed ? 'Open' : 'Close'}
      </button>
    </div>
  )
}

function SelectedAsset({ node, line }) {
  if (!node && !line) {
    return <p className="mt-3 text-xs leading-5 text-slate-400">Select a 3D node or glowing line to inspect telemetry for your report evidence.</p>
  }

  if (node) {
    return (
      <div className="mt-3 text-xs text-slate-300">
        <div className="text-sm font-bold text-slate-100">{node.name}</div>
        <div className="mt-2 grid grid-cols-2 gap-2">
          <span>Type: {node.critical ? 'hospital' : node.type}</span>
          <span>Status: {node.status ?? (node.online ? 'online' : 'offline')}</span>
          {'outputMw' in node && <span>Output: {Math.round(node.outputMw)} MW</span>}
          {'demandMw' in node && <span>Demand: {Math.round(node.demandMw)} MW</span>}
          {'servedMw' in node && <span>Served: {Math.round(node.servedMw)} MW</span>}
          <span>Priority: {node.priority}</span>
        </div>
      </div>
    )
  }

  return (
    <div className="mt-3 text-xs text-slate-300">
      <div className="text-sm font-bold text-slate-100">{line.id}</div>
      <div className="mt-2 grid grid-cols-2 gap-2">
        <span>From: {line.from}</span>
        <span>To: {line.to}</span>
        <span>Flow: {Math.round(line.flowMw ?? 0)} MW</span>
        <span>Capacity: {line.capacityMw} MW</span>
        <span>Status: {line.failed ? 'failed' : line.status}</span>
        <span>Loading: {Math.round(line.loadingPct ?? 0)}%</span>
      </div>
    </div>
  )
}

function objectiveLooksComplete(task, snapshot, selectedAsset, taskStarted, action) {
  const metrics = snapshot.metrics ?? {}
  const backup = snapshot.nodes?.find((node) => node.id === 'gen-backup')
  const shedLoads = snapshot.nodes?.filter((node) => node.type === 'load' && node.shed).length ?? 0

  if (action.includes('Select')) return Boolean(selectedAsset)
  if (action.includes('Start')) return taskStarted || Boolean(snapshot.activeScenario)
  if (action.includes('Dispatch') || action.includes('backup')) return Boolean(backup?.online)
  if (action.includes('Prioritize')) return (metrics.criticalLoadServedPct ?? 0) >= 98
  if (action.includes('hospital')) return (metrics.criticalLoadServedPct ?? 0) >= 95
  if (action.includes('Shed') || action.includes('shedding')) return shedLoads > 0
  if (action.includes('failed feeders')) return (metrics.failedLines ?? 0) <= 2
  if (action.includes('frequency')) return (snapshot.frequencyHz ?? 60) >= 59.75
  if (action.includes('renewable') || action.includes('carbon')) return taskStarted || task.id === 'orientation'
  if (action.includes('Write')) return true
  return task.isComplete(snapshot, { hasSelectedAsset: Boolean(selectedAsset), hasStartedTask: taskStarted, reportText: 'placeholder '.repeat(80) })
}

function getTimeline(snapshot) {
  const scenarios = (snapshot.scenarioLog ?? []).map((item) => ({ ...item, kind: 'event' }))
  const actions = (snapshot.actionLog ?? []).map((item) => ({ ...item, kind: 'action' }))
  return [...scenarios, ...actions].sort((a, b) => (b.atSeconds ?? 0) - (a.atSeconds ?? 0))
}

function countWords(text) {
  return text.trim().split(/\s+/).filter(Boolean).length
}

function downloadMarkdown(filename, content) {
  const blob = new Blob([content], { type: 'text/markdown;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}

function readNumber(key, fallback) {
  const value = Number(localStorage.getItem(key))
  return Number.isFinite(value) ? value : fallback
}

function readJson(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback
  } catch {
    return fallback
  }
}

function readText(key) {
  return localStorage.getItem(key) ?? ''
}

function reportKey(taskId) {
  return `gridguard-report-${taskId}`
}
