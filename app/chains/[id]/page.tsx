'use client'

import { useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import CollaborationLog from '@/components/CollaborationLog'

export default function ChainDetailPage() {
  const params = useParams()
  const [chain, setChain] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [message, setMessage] = useState('')
  const [running, setRunning] = useState(false)
  const [result, setResult] = useState<any>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    fetch(`/api/chains/${params.id}`)
      .then(r => r.json())
      .then(data => { setChain(data); setLoading(false) })
      .catch(() => setLoading(false))
  }, [params.id])

  async function handleRun() {
    setRunning(true); setError(''); setResult(null)
    try {
      const r = await fetch(`/api/chains/${params.id}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message })
      })
      const data = await r.json()
      if (!r.ok) throw new Error(data.error || 'Failed to run chain')
      setResult(data)
    } catch (e: any) { setError(e.message) }
    setRunning(false)
  }

  if (loading) return <div className="container section"><p className="text-muted font-mono">Loading...</p></div>
  if (!chain) return <div className="container section"><p className="text-danger font-mono">Chain not found</p></div>

  return (
    <div className="container section">
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 48, alignItems: 'start' }}>
        <div>
          <h1 style={{ fontSize: 32, fontWeight: 800, marginBottom: 8 }}>{chain.name}</h1>
          <span className="badge badge-cyan" style={{ marginBottom: 16, display: 'inline-block' }}>{chain.category}</span>
          <p className="text-muted" style={{ fontSize: 14, marginBottom: 32 }}>{chain.description}</p>

          <h3 style={{ fontSize: 14, fontWeight: 700, marginBottom: 16 }}>Pipeline Steps</h3>
          <div style={{ display: 'grid', gap: 12 }}>
            {chain.steps?.map((step: any, i: number) => (
              <div key={step.id} style={{ display: 'flex', alignItems: 'start', gap: 12 }}>
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                  <div className="badge badge-cyan" style={{ width: 28, height: 28, display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: '50%' }}>
                    {i + 1}
                  </div>
                  {i < (chain.steps?.length || 0) - 1 && (
                    <div className="timeline-connector" style={{ height: 24, marginTop: 4 }} />
                  )}
                </div>
                <div className="card" style={{ padding: 12, flex: 1 }}>
                  <p className="font-mono" style={{ fontSize: 13, fontWeight: 700 }}>{step.agent?.name || step.agentName}</p>
                  <p className="text-muted" style={{ fontSize: 12, marginTop: 4 }}>{step.instruction}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="font-mono text-muted" style={{ fontSize: 11, marginTop: 16 }}>
            {chain.totalRuns || 0} total runs
          </div>
        </div>

        <div>
          <div className="card" style={{ padding: 24 }}>
            <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 16 }}>Run Pipeline</h3>
            <textarea
              className="textarea"
              placeholder="Enter your task..."
              value={message}
              onChange={e => setMessage(e.target.value)}
              rows={5}
              style={{ marginBottom: 16 }}
            />
            <button className="btn-primary" onClick={handleRun} disabled={running || !message} style={{ width: '100%' }}>
              {running ? 'Running Pipeline...' : 'Run Pipeline'}
            </button>
            {error && <p className="text-danger font-mono" style={{ fontSize: 12, marginTop: 12 }}>{error}</p>}
          </div>

          {result && (
            <div style={{ marginTop: 24 }}>
              <CollaborationLog steps={result.steps || []} totalCost={result.totalCost || 0} totalMs={result.totalMs || 0} />
            </div>
          )}
        </div>
      </div>
    </div>
  )
}