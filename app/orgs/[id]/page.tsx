'use client'

import { useEffect, useState } from 'react'
import { useParams } from 'next/navigation'

export default function OrgDetailPage() {
  const params = useParams()
  const [org, setOrg] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [message, setMessage] = useState('')
  const [running, setRunning] = useState(false)
  const [result, setResult] = useState<any>(null)
  const [error, setError] = useState('')
  const [showPlan, setShowPlan] = useState(false)

  useEffect(() => {
    fetch(`/api/orgs/${params.id}`)
      .then(r => r.json())
      .then(data => { setOrg(data); setLoading(false) })
      .catch(() => setLoading(false))
  }, [params.id])

  async function handleRun() {
    setRunning(true); setError(''); setResult(null)
    try {
      const r = await fetch(`/api/orgs/${params.id}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message })
      })
      const data = await r.json()
      if (!r.ok) throw new Error(data.error || 'Failed')
      setResult(data)
    } catch (e: any) { setError(e.message) }
    setRunning(false)
  }

  if (loading) return <div className="container section"><p className="text-muted font-mono">Loading...</p></div>
  if (!org) return <div className="container section"><p className="text-danger font-mono">Organization not found</p></div>

  return (
    <div className="container section">
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 48, alignItems: 'start' }}>
        <div>
          <h1 style={{ fontSize: 32, fontWeight: 800, marginBottom: 8 }}>{org.name}</h1>
          <span className={`badge ${org.tier === 'MASTER' ? 'badge-amber' : 'badge-cyan'}`} style={{ marginBottom: 16, display: 'inline-block' }}>
            {org.tier}
          </span>
          <p className="text-muted" style={{ fontSize: 14, marginBottom: 32 }}>{org.description}</p>

          <h3 style={{ fontSize: 14, fontWeight: 700, marginBottom: 16 }}>Team Members</h3>
          <div style={{ display: 'grid', gap: 8 }}>
            {org.members?.map((m: any) => (
              <div key={m.id} className="card" style={{ padding: 12, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: 14 }}>{m.agent?.name}</span>
                <span className="badge badge-cyan">{m.role}</span>
              </div>
            ))}
          </div>

          {org.subClusters?.length > 0 && (
            <div style={{ marginTop: 24 }}>
              <h3 style={{ fontSize: 14, fontWeight: 700, marginBottom: 12 }}>Sub-Clusters</h3>
              {org.subClusters.map((c: any) => (
                <div key={c.id} className="card" style={{ padding: 12, marginBottom: 8 }}>
                  <p className="font-mono" style={{ fontSize: 13, fontWeight: 700 }}>{c.name}</p>
                  <p className="text-muted" style={{ fontSize: 11 }}>{c.description}</p>
                </div>
              ))}
            </div>
          )}

          <div className="font-mono text-muted" style={{ fontSize: 11, marginTop: 16 }}>
            {org.totalRuns || 0} total runs
          </div>
        </div>

        <div>
          <div className="card" style={{ padding: 24 }}>
            <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 16 }}>Run Organization</h3>
            <textarea className="textarea" placeholder="Enter your task..." value={message} onChange={e => setMessage(e.target.value)} rows={5} style={{ marginBottom: 16 }} />
            <button className="btn-primary" onClick={handleRun} disabled={running || !message} style={{ width: '100%' }}>
              {running ? 'Running Organization...' : 'Run Organization'}
            </button>
            {error && <p className="text-danger font-mono" style={{ fontSize: 12, marginTop: 12 }}>{error}</p>}
          </div>

          {result && (
            <div style={{ marginTop: 24 }}>
              {result.plan && (
                <div className="card" style={{ padding: 16, marginBottom: 16 }}>
                  <button onClick={() => setShowPlan(!showPlan)} className="font-mono" style={{ fontSize: 13, fontWeight: 700, background: 'none', border: 'none', color: 'var(--text)', cursor: 'pointer', width: '100%', textAlign: 'left' }}>
                    Plan {showPlan ? '▲' : '▼'}
                  </button>
                  {showPlan && <p className="text-muted" style={{ fontSize: 13, marginTop: 12, whiteSpace: 'pre-wrap' }}>{result.plan}</p>}
                </div>
              )}

              {result.contributions?.map((c: any, i: number) => (
                <div key={i} className="card" style={{ padding: 16, marginBottom: 12 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                    <span className="font-mono" style={{ fontSize: 13, fontWeight: 700 }}>{c.agentName}</span>
                    <span className="badge badge-gray">{c.role}</span>
                  </div>
                  <p className="text-muted" style={{ fontSize: 13, whiteSpace: 'pre-wrap' }}>{c.output}</p>
                </div>
              ))}

              {result.synthesis && (
                <div className="card" style={{ padding: 16, borderColor: 'var(--accent-border)' }}>
                  <h4 className="text-accent font-mono" style={{ fontSize: 13, marginBottom: 8 }}>SYNTHESIS</h4>
                  <p style={{ fontSize: 14, whiteSpace: 'pre-wrap' }}>{result.synthesis}</p>
                </div>
              )}

              {result.totalCost !== undefined && (
                <p className="font-mono text-muted" style={{ fontSize: 11, marginTop: 12 }}>
                  Total cost: ${result.totalCost?.toFixed(4)}
                </p>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
