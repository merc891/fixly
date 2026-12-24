import { Button } from '@/components/ui/button'
import { KeyValueTable } from '@/components/ui/table'
import { formatDateTime } from '@/lib/date-format'
import { isFlowSnippetMissing, type FlowConnection } from './flows-data'
import { FlowCopyAddress } from './webhook-field-mapping'

export function snippetCode(flowId: string) {
  return `<script defer src="https://fixly.example/site/${flowId}.js"></script>`
}

function snippetTotals(visits: FlowConnection['snippetVisits']) {
  const since = Date.now() - 30 * 24 * 60 * 60 * 1000
  return {
    leads: visits?.outcomes.reduce((sum, row) => sum + row.leads, 0),
    spam: visits?.outcomes.reduce((sum, row) => sum + (row.at >= since ? row.spam : 0), 0),
  }
}

export function SnippetStatus({connection, code, onCopy, onInstall, onSimulateLoss}: {
  connection: FlowConnection
  code: string
  onCopy: () => void
  onInstall: (additionalSite: boolean) => void
  onSimulateLoss: () => void
}) {
  const visits = connection.snippetVisits
  const missing = isFlowSnippetMissing(connection)
  const domains = visits?.domains ?? (connection.snippetSite ? [connection.snippetSite] : [])
  const {leads, spam} = snippetTotals(visits)
  return <div className="flow-snippet-connected flow-detail-stack">
    <div className="flow-snippet-status-intro flow-detail-stack">
      <header className="flex flex-wrap items-baseline justify-between gap-(--space-8)">
        <h3 className="flow-channel-step-title">{missing ? 'Верните сниппет на сайт' : 'JS-сниппет подключён'}</h3>
        {!missing && <details className="supporting-text ms-auto text-end">
          <summary>Сценарий демо</summary>
          <Button variant="link" size="sm" onClick={onSimulateLoss}>Три дня без визитов</Button>
        </details>}
      </header>
      <div className="grid min-w-0 gap-(--space-8)">
        {missing && visits && <p role="alert" className="text-muted-foreground">Последний визит — {formatDateTime(visits.last)}. Проверьте код после обновления сайта. Вставьте его в &lt;head&gt;, опубликуйте страницы и откройте одну из них</p>}
        <FlowCopyAddress value={code} connected={!missing} copyLabel="Скопировать код" onCopy={onCopy}/>
      </div>
    </div>
    {!missing && <section className="webhook-mapping-panel flow-detail-stack">
      <h4 className="flow-channel-step-title">Активность сниппета</h4>
      <div className="rounded-(--radius-card) bg-card px-(--space-16)">
        <KeyValueTable aria-label="Активность сниппета" rows={[
          ['Первый визит', visits ? formatDateTime(visits.first) : 'Нет данных'],
          ['Последний визит', visits ? formatDateTime(visits.last) : 'Нет данных'],
          ['Заявки со сниппетом', leads ?? 'Нет данных'],
          ['Отклонено как спам за 30 дней', spam ?? 'Нет данных'],
          ['Домены', domains.length ? domains.map(domain => <div key={domain}>{domain}</div>) : 'Нет данных'],
        ]}/>
      </div>
    </section>}
    <div className="flow-detail-inline">
      <Button size={missing ? 'default' : 'sm'} onClick={() => onInstall(!missing)}>
        {missing ? 'Восстановить сниппет' : 'Настроить ещё один сайт'}
      </Button>
    </div>
  </div>
}
