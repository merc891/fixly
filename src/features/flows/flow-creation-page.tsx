import { useLayoutEffect, useRef, useState, type MouseEventHandler } from 'react'
import { BackLink } from '@/components/ui/back-link'
import { Badge } from '@/components/ui/badge'
import { Progress, ProgressLabel } from '@/components/ui/progress'
import { Button } from '@/components/ui/button'
import { today } from '@/lib/date-format'
import { BasicFlowCreator } from './connection-preview'
import { FlowConnections, FlowConnectionSetup, type Tool } from './flow-connections'
import { activateFlow, canActivateFlow, flowListTabs, getFlowListTab, nextFlowId, type Flow, type FlowListTab } from './flows-data'

type Props = {
  mode: 'inline' | 'steps'
  flows: Flow[]
  listHref: string
  unfinishedListHref: string
  onNavigate: MouseEventHandler<HTMLAnchorElement>
  saveBasics: (flow: Flow, previous?: Flow) => Flow
  onSave: (flow: Flow) => void
  onExit: (tab?: FlowListTab) => void
  onLaunch: (flow: Flow) => void
}

export function FlowCreationPage({mode, flows, listHref, unfinishedListHref, onNavigate, saveBasics, onSave, onExit, onLaunch}: Props) {
  const [initial] = useState<Flow>(() => ({
    id: nextFlowId(flows), name: '', offer: '', source: '', date: today(), status: 'draft',
  }))
  const [flow, setFlow] = useState<Flow>()
  const [stage, setStage] = useState<'create' | 'connect'>('create')
  const [openChannel,setOpenChannel] = useState<'hook' | 'phone' | null>('hook')
  const [editing,setEditing] = useState({hook:false,phone:false})
  const [tool, setTool] = useState<Tool | null>(null)
  const creation = useRef<HTMLDivElement>(null)
  const connection = useRef<HTMLDivElement>(null)
  const interacted = useRef(false)
  const connecting = stage === 'connect' && Boolean(flow)
  const stepped = mode === 'steps'
  const showCreation = !stepped || !connecting

  useLayoutEffect(() => {
    if (!interacted.current) return
    const target = connecting ? connection.current : creation.current
    target?.focus({preventScroll: true})
    target?.scrollIntoView({block: 'start'})
  }, [connecting])

  function finishCreation(entry: Flow) {
    interacted.current = true
    setFlow(saveBasics(entry, flow))
    setStage('connect')
  }

  function returnToCreation() {
    setTool(null)
    setStage('create')
  }

  function saveConnection(entry: Flow) {
    if (entry.status === 'active') {
      onLaunch(entry)
      return
    }
    onSave(entry)
    setFlow(entry)
  }

  return <section className={stepped ? "flow-detail flow-create-stepped" : "flow-detail"}>
    <header className="flow-detail-header">
      <div className="back-heading">
        <BackLink href={flow ? unfinishedListHref : listHref} label="Назад к потокам" onClick={onNavigate}/>
        <div className="flow-detail-title-line" data-back-heading-title="">
          <h1>{flow?.name ?? 'Новый поток'}</h1>
          {flow && <Badge variant="secondary">{flowListTabs[getFlowListTab(flow)].statusLabel}</Badge>}
          {stepped && <CreationProgress step={connecting ? 2 : 1}/>}
        </div>
      </div>
    </header>
    <div ref={creation} className="flow-create-anchor" tabIndex={-1} hidden={!showCreation}>
      <BasicFlowCreator entry={flow ?? initial} offerId={null} onSave={stepped ? entry=>saveBasics(entry, flow) : onSave} onFinish={finishCreation}
        onExit={onExit} page={{locked:connecting, onEdit:returnToCreation, stepped}}/>
    </div>
    {connecting && flow && <div ref={connection} tabIndex={-1} className="flow-create-anchor">
      <div className="dashboard-setup flow-create-panel">
        {flow.source === 'Авито' ? <>
          <header className="dashboard-setup-header"><h2>Подключение</h2></header>
          <div className="flow-setup-workspace">
            <FlowConnectionSetup flow={flow} flows={flows} onSave={saveConnection} onCopy={value => navigator.clipboard.writeText(value)}
              editing={editing} setEditing={setEditing} openChannel={openChannel} setOpenChannel={setOpenChannel}
              onConnectSnippet={() => setTool('snippet')}/>
            <Button className="justify-self-end" disabled={!canActivateFlow(flow)}
              onClick={() => saveConnection(activateFlow(flow))}>Активировать поток</Button>
          </div>
        </> : <FlowConnections flow={flow} flows={flows} tool={tool} setTool={setTool} heading="Подключение" onSave={saveConnection}/>}
      </div>
      {stepped && <div className="flow-create-return"><Button variant="secondary" onClick={returnToCreation}>Назад к созданию</Button></div>}
    </div>}
  </section>
}

function CreationProgress({step}: {step: 1 | 2}) {
  return <Progress className="flow-create-progress" value={step} max={2} aria-valuetext={`Шаг ${step} из 2`}>
    <ProgressLabel>Шаг {step} из 2</ProgressLabel>
  </Progress>
}
