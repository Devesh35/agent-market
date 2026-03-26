'use client'

import { useEffect, useState } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'

type Tab = 'overview' | 'policies' | 'escalations' | 'compliance'

export default function GovernancePage() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [tab, setTab] = useState<Tab>('overview')
  const [overview, setOverview] = useState<any>(null)
  const [policies, setPolicies] = useState<any[]>([])
  const [escalations, setEscalations] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  // Policy form
  const [pName, setPName] = useState('')
  const [pTrigger, setPTrigger] = useState('COST_EXCEEDS')
  const [pAction, setPAction] = useState('LOG_ONLY')
  const [pThreshold, setPThreshold] = useState('')
  const [pKeywords, setPKeywords] = useState('')
  const [pCreating, setPCreating] = useState(false)

  // Compliance
  const [cFrom, setCFrom] = useState('')
  const [cTo, setCTo] = useState('')
  const [complianceData, setComplianceData] = useState<any[]>([])

  useEffect(() => {
    if (status === 'unauthenticated') router.push('/login')
  }, [status, router])

  useEffect(() => {
    if (status !== 'authenticated') return
    setLoading(true)
    if (tab === 'overview') {
      fetch('/api/governance/overview').then(r => r.json()).then(d => { setOverview(d); setLoading(false) }).catch(() => setLoading(false))
    } else if (tab === 'policies') {
      fetch('/api/governance/policies').then(r => r.json()).then(d => { setPolicies(Array.isArray(d) ? d : []); setLoading(false) }).catch(() => setLoading(false))
    } else if (tab === 'escalations') {
      fetch('/api/governance/escalations').then(r => r.json()).then(d => { setEscalations(Array.isArray(d) ? d : []); setLoading(false) }).catch(() => setLoading(false))
    } else {
      setLoading(false)
    }
  }, [tab, status])

  async function createPolicy() {
    setPCreating(true)
    try {
      const body: any = { name: pName, trigger: pTrigger, action: pAction }
      if (pThreshold) body.threshold = parseFloat(pThreshold)
      if (pKeywords) body.keywords = pKeywords.split(',').map(k => k.trim())
      const r = await fetch('/api/governance/policies', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body)
      })
      if (r.ok) {
        const p = await r.json()
        setPolicies([p, ...policies])
        setPName(''); setPThreshold(''); setPKeywords('')
      }
    } catch {}
    setPCreating(false)
  }

  async function resolveEscalation(id: string, decision: string, notes: string) {
    try {
      await fetch('/api/governance/escalations', {
        method: 'PUT', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, decision, notes })
      })
      setEscalations(escalations.filter(e => e.id !== id))
    } catch {}
  }

  async function fetchCompliance() {
    if (!cFrom || !cTo) return
    try {
      const r = await fetch(`/api/governance/compliance?from=${cFrom}&to=${cTo}&format=json`)
      const data = await r.json()
      setComplianceData(Array.isArray(data) ? data : [])
    } catch {}
  }

  function exportCSV() {
    if (!cFrom || !cTo) return
    window.open(`/api/governance/compliance?from=${cFrom}&to=${cTo}&format=csv`, '_blank')
  }

  if (status === 'loading') return <div className="container section"><p className="text-muted font-mono">Loading...</p></div>
  if (status === 'unauthenticated') return null

  const tabs: { key: Tab; label: string }[] = [
    { key: 'overview', label: 'Overview' },
    { key: 'policies', label: 'Policies' },
    { key: 'escalations', label: 'Escalations' },
    { key: 'compliance', label: 'Compliance' },
  ]

  return (
    <div className="container section">
      <h1 style={{ fontSize: 36, fontWeight: 800, marginBottom: 32 }}>Governance Console</h1>

      <div style={{ display: 'flex', gap: 8, marginBottom: 32 }}>
        {tabs.map(t => (
          <button key={t.key} onClick={() => setTab(t.key)}
            className={tab === t.key ? 'btn-primary' : 'btn-secondary'}
            style={{ fontSize: 12, padding: '8px 20px' }}>
            {t.label}
            {t.key === 'escalations' && escalations.length > 0 && (
              <span className="badge badge-red" style={{ marginLeft: 8 }}>{escalations.length}</span>
            )}
          </button>
        ))}
      </div>

      {loading && <p className="text-muted font-mono">Loading...</p>}

      {/* OVERVIEW TAB */}
      {tab === 'overview' && overview && !loading && (
        <div style={{ display: 'grid', gap: 24 }}>
          {/* Agent Fleet */}
          <div className="card" style={{ padding: 24 }}>
            <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 16 }}>Agent Fleet</h3>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--border)' }}>
                    {['Name', 'Category', 'Total Ops', 'Success Rate', 'Public'].map(h => (
                      <th key={h} className="font-mono text-muted" style={{ fontSize: 11, padding: '8px 12px', textAlign: 'left' }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {overview.agentFleet?.map((a: any) => (
                    <tr key={a.id} style={{ borderBottom: '1px solid var(--border)' }}>
                      <td style={{ padding: '8px 12px', fontSize: 13 }}>{a.name}</td>
                      <td><span className="badge badge-gray">{a.category}</span></td>
                      <td className="font-mono" style={{ padding: '8px 12px', fontSize: 12 }}>{a.totalOps}</td>
                      <td className="font-mono text-success" style={{ padding: '8px 12px', fontSize: 12 }}>{a.successRate}%</td>
                      <td style={{ padding: '8px 12px' }}>
                        <span className={`badge ${a.isPublic ? 'badge-green' : 'badge-gray'}`}>{a.isPublic ? 'Yes' : 'No'}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Recent Calls */}
          <div className="card" style={{ padding: 24 }}>
            <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 16 }}>Recent Calls</h3>
            <div style={{ display: 'grid', gap: 8 }}>
              {overview.recentCalls?.map((call: any) => (
                <div key={call.id} style={{ display: 'flex', gap: 12, alignItems: 'center', padding: '8px 0', borderBottom: '1px solid var(--border)' }}>
                  <span className="font-mono text-muted" style={{ fontSize: 10, minWidth: 80 }}>
                    {new Date(call.createdAt).toLocaleTimeString()}
                  </span>
                  <span style={{ fontSize: 13, minWidth: 120 }}>{call.agentName}</span>
                  <span className="text-muted" style={{ fontSize: 12, flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {call.inputPreview}
                  </span>
                  <span className="font-mono" style={{ fontSize: 11 }}>${call.costUsd?.toFixed(4)}</span>
                  <span className={`badge ${call.success ? 'badge-green' : 'badge-red'}`}>
                    {call.success ? 'OK' : 'FAIL'}
                  </span>
                </div>
              ))}
              {(!overview.recentCalls || overview.recentCalls.length === 0) && (
                <p className="text-muted font-mono" style={{ fontSize: 12 }}>No recent calls</p>
              )}
            </div>
          </div>

          {/* Cost by Day */}
          {overview.costByDay?.length > 0 && (
            <div className="card" style={{ padding: 24 }}>
              <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 16 }}>Cost (Last 7 Days)</h3>
              <div style={{ display: 'flex', alignItems: 'end', gap: 8, height: 120 }}>
                {overview.costByDay.map((d: any) => {
                  const max = Math.max(...overview.costByDay.map((x: any) => x.totalCost || 0), 0.001)
                  const h = Math.max(((d.totalCost || 0) / max) * 100, 4)
                  return (
                    <div key={d.date} style={{ flex: 1, textAlign: 'center' }}>
                      <div style={{ background: 'var(--accent)', height: `${h}px`, borderRadius: 2, marginBottom: 4 }} />
                      <span className="font-mono text-muted" style={{ fontSize: 9 }}>
                        {new Date(d.date).toLocaleDateString('en', { weekday: 'short' })}
                      </span>
                    </div>
                  )
                })}
              </div>
            </div>
          )}

          {/* Stats */}
          <div style={{ display: 'flex', gap: 16 }}>
            <div className="card" style={{ padding: 16, flex: 1 }}>
              <span className="label">Pending Escalations</span>
              <p className="font-mono text-warning" style={{ fontSize: 24 }}>{overview.pendingEscalations || 0}</p>
            </div>
            <div className="card" style={{ padding: 16, flex: 1 }}>
              <span className="label">Total Cost (All Time)</span>
              <p className="font-mono text-accent" style={{ fontSize: 24 }}>${(overview.totalCostAllTime || 0).toFixed(2)}</p>
            </div>
          </div>
        </div>
      )}

      {/* POLICIES TAB */}
      {tab === 'policies' && !loading && (
        <div style={{ display: 'grid', gap: 24 }}>
          <div className="card" style={{ padding: 24 }}>
            <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 16 }}>Create Policy</h3>
            <div style={{ display: 'grid', gap: 12 }}>
              <input className="input" placeholder="Policy name" value={pName} onChange={e => setPName(e.target.value)} />
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div>
                  <label className="label">Trigger</label>
                  <select className="select" value={pTrigger} onChange={e => setPTrigger(e.target.value)}>
                    <option value="COST_EXCEEDS">Cost per call exceeds $X</option>
                    <option value="TOKEN_EXCEEDS">Token count exceeds X</option>
                    <option value="KEYWORD_IN_INPUT">Input contains keyword</option>
                    <option value="KEYWORD_IN_OUTPUT">Output contains keyword</option>
                    <option value="PII_DETECTED">PII detected in output</option>
                    <option value="PROMPT_INJECTION_SUSPECTED">Prompt injection suspected</option>
                  </select>
                </div>
                <div>
                  <label className="label">Action</label>
                  <select className="select" value={pAction} onChange={e => setPAction(e.target.value)}>
                    <option value="LOG_ONLY">Log Only</option>
                    <option value="ALERT">Alert</option>
                    <option value="ESCALATE">Escalate</option>
                    <option value="BLOCK">Block</option>
                  </select>
                </div>
              </div>
              {(pTrigger === 'COST_EXCEEDS' || pTrigger === 'TOKEN_EXCEEDS') && (
                <input className="input" type="number" placeholder="Threshold value" value={pThreshold} onChange={e => setPThreshold(e.target.value)} />
              )}
              {(pTrigger === 'KEYWORD_IN_INPUT' || pTrigger === 'KEYWORD_IN_OUTPUT') && (
                <input className="input" placeholder="Keywords (comma-separated)" value={pKeywords} onChange={e => setPKeywords(e.target.value)} />
              )}
              <button className="btn-primary" onClick={createPolicy} disabled={pCreating || !pName} style={{ justifySelf: 'start' }}>
                {pCreating ? 'Creating...' : 'Create Policy'}
              </button>
            </div>
          </div>

          <div style={{ display: 'grid', gap: 12 }}>
            {policies.map(p => (
              <div key={p.id} className="card" style={{ padding: 16, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <p style={{ fontSize: 14, fontWeight: 700 }}>{p.name}</p>
                  <div style={{ display: 'flex', gap: 8, marginTop: 4 }}>
                    <span className="badge badge-cyan">{p.trigger}</span>
                    <span className={`badge ${p.action === 'BLOCK' ? 'badge-red' : p.action === 'ESCALATE' ? 'badge-amber' : 'badge-gray'}`}>
                      {p.action}
                    </span>
                  </div>
                </div>
                <span className={`badge ${p.isActive ? 'badge-green' : 'badge-gray'}`}>
                  {p.isActive ? 'Active' : 'Inactive'}
                </span>
              </div>
            ))}
            {policies.length === 0 && <p className="text-muted font-mono" style={{ fontSize: 12 }}>No policies yet</p>}
          </div>
        </div>
      )}

      {/* ESCALATIONS TAB */}
      {tab === 'escalations' && !loading && (
        <div style={{ display: 'grid', gap: 16 }}>
          {escalations.map(esc => (
            <EscalationCard key={esc.id} esc={esc} onResolve={resolveEscalation} />
          ))}
          {escalations.length === 0 && <p className="text-muted font-mono" style={{ fontSize: 12 }}>No pending escalations</p>}
        </div>
      )}

      {/* COMPLIANCE TAB */}
      {tab === 'compliance' && !loading && (
        <div style={{ display: 'grid', gap: 24 }}>
          <div className="card" style={{ padding: 24 }}>
            <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 16 }}>Compliance Report</h3>
            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginBottom: 16 }}>
              <div>
                <label className="label">From</label>
                <input className="input" type="date" value={cFrom} onChange={e => setCFrom(e.target.value)} />
              </div>
              <div>
                <label className="label">To</label>
                <input className="input" type="date" value={cTo} onChange={e => setCTo(e.target.value)} />
              </div>
              <div style={{ display: 'flex', gap: 8, alignItems: 'end' }}>
                <button className="btn-primary" onClick={fetchCompliance} style={{ fontSize: 12, padding: '10px 20px' }}>Preview</button>
                <button className="btn-secondary" onClick={exportCSV} style={{ fontSize: 12, padding: '10px 20px' }}>Export CSV</button>
              </div>
            </div>
            <p className="text-muted font-mono" style={{ fontSize: 11 }}>Full audit trail for regulatory requirements.</p>
          </div>

          {complianceData.length > 0 && (
            <div className="card" style={{ padding: 24, overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--border)' }}>
                    {['Time', 'Agent', 'Type', 'Tokens', 'Cost', 'Status'].map(h => (
                      <th key={h} className="font-mono text-muted" style={{ fontSize: 10, padding: '6px 8px', textAlign: 'left' }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {complianceData.slice(0, 50).map((row: any) => (
                    <tr key={row.id} style={{ borderBottom: '1px solid var(--border)' }}>
                      <td className="font-mono" style={{ fontSize: 11, padding: '6px 8px' }}>
                        {new Date(row.createdAt).toLocaleString()}
                      </td>
                      <td style={{ fontSize: 12, padding: '6px 8px' }}>{row.agent?.name}</td>
                      <td style={{ padding: '6px 8px' }}><span className="badge badge-gray">{row.callerType}</span></td>
                      <td className="font-mono" style={{ fontSize: 11, padding: '6px 8px' }}>{row.tokensUsed}</td>
                      <td className="font-mono" style={{ fontSize: 11, padding: '6px 8px' }}>${row.costUsd?.toFixed(4)}</td>
                      <td style={{ padding: '6px 8px' }}>
                        <span className={`badge ${row.success ? 'badge-green' : 'badge-red'}`}>{row.success ? 'OK' : 'FAIL'}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

function EscalationCard({ esc, onResolve }: { esc: any; onResolve: (id: string, decision: string, notes: string) => void }) {
  const [notes, setNotes] = useState('')
  const [expanded, setExpanded] = useState(false)

  return (
    <div className="card" style={{ padding: 20 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
        <span style={{ fontSize: 14, fontWeight: 700 }}>Agent: {esc.agentId?.substring(0, 8)}...</span>
        <span className="font-mono text-muted" style={{ fontSize: 11 }}>
          {new Date(esc.createdAt).toLocaleString()}
        </span>
      </div>
      <p className="text-muted" style={{ fontSize: 12, marginBottom: 8 }}>Policy: {esc.policyId?.substring(0, 8)}...</p>
      {esc.context && (
        <>
          <button onClick={() => setExpanded(!expanded)} className="font-mono text-accent" style={{ fontSize: 11, background: 'none', border: 'none', cursor: 'pointer', marginBottom: 8 }}>
            {expanded ? 'Hide details ▲' : 'Show details ▼'}
          </button>
          {expanded && (
            <pre className="code-block" style={{ fontSize: 11, marginBottom: 12 }}>
              {JSON.stringify(esc.context, null, 2)}
            </pre>
          )}
        </>
      )}
      <textarea className="textarea" placeholder="Notes..." value={notes} onChange={e => setNotes(e.target.value)} rows={2} style={{ marginBottom: 12, fontSize: 12 }} />
      <div style={{ display: 'flex', gap: 8 }}>
        <button className="btn-primary" onClick={() => onResolve(esc.id, 'APPROVED', notes)} style={{ fontSize: 11, padding: '6px 16px', background: 'var(--success)' }}>
          Approve
        </button>
        <button className="btn-danger" onClick={() => onResolve(esc.id, 'REJECTED', notes)} style={{ fontSize: 11, padding: '6px 16px' }}>
          Reject
        </button>
      </div>
    </div>
  )
}
