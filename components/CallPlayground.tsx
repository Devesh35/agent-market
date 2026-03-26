'use client'

import { useState } from 'react'

interface CallPlaygroundProps {
  agentId: string
  agentName: string
  priceAmount: number
}

interface CallStats {
  tokensUsed: number
  costUsd: number
  durationMs: number
  creditsRemaining?: number
}

export default function CallPlayground({ agentId, agentName, priceAmount }: CallPlaygroundProps) {
  const [apiKey, setApiKey] = useState('')
  const [message, setMessage] = useState('')
  const [response, setResponse] = useState('')
  const [loading, setLoading] = useState(false)
  const [stats, setStats] = useState<CallStats | null>(null)
  const [error, setError] = useState('')
  const [useMemory, setUseMemory] = useState(false)

  const handleSubmit = async () => {
    if (!apiKey || !message) return
    setLoading(true)
    setError('')
    setResponse('')
    setStats(null)

    try {
      const res = await fetch('/api/v1/call', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': apiKey,
        },
        body: JSON.stringify({ agentId, message, useMemory }),
      })
      const data = await res.json()
      if (!res.ok) {
        setError(data.error || 'Call failed')
      } else {
        setResponse(data.response)
        setStats({
          tokensUsed: data.tokensUsed,
          costUsd: data.costUsd,
          durationMs: data.durationMs,
          creditsRemaining: data.creditsRemaining,
        })
      }
    } catch (err: any) {
      setError(err.message || 'Network error')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="card" style={{ padding: 24 }}>
      <h3 className="font-mono" style={{ fontSize: 14, marginBottom: 20, color: 'var(--accent)' }}>
        CALL PLAYGROUND
      </h3>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div>
          <label className="label">API Key</label>
          <input
            className="input"
            type="password"
            placeholder="aeh_... or aeh_auto_..."
            value={apiKey}
            onChange={(e) => setApiKey(e.target.value)}
          />
        </div>

        <div>
          <label className="label">Message</label>
          <textarea
            className="textarea"
            rows={4}
            placeholder={`Send a message to ${agentName}...`}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
          />
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <input
            type="checkbox"
            id="useMemory"
            checked={useMemory}
            onChange={(e) => setUseMemory(e.target.checked)}
            style={{ accentColor: 'var(--accent)' }}
          />
          <label htmlFor="useMemory" className="font-mono" style={{ fontSize: 12, color: 'var(--text-muted)', cursor: 'pointer' }}>
            Use Memory
          </label>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span className="font-mono text-muted" style={{ fontSize: 11 }}>
            Cost: ${priceAmount.toFixed(4)} per call
          </span>
          <button
            className="btn-primary"
            onClick={handleSubmit}
            disabled={loading || !apiKey || !message}
          >
            {loading ? 'Calling...' : 'Send Call'}
          </button>
        </div>

        {error && (
          <div style={{ padding: 12, background: '#ef444415', border: '1px solid #ef444440', borderRadius: 4 }}>
            <span className="font-mono text-danger" style={{ fontSize: 12 }}>{error}</span>
          </div>
        )}

        {response && (
          <div>
            <label className="label">Response</label>
            <div className="code-block" style={{ whiteSpace: 'pre-wrap', maxHeight: 300, overflowY: 'auto' }}>
              {response}
            </div>
          </div>
        )}

        {stats && (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(2, 1fr)',
              gap: 12,
            }}
          >
            <div className="card" style={{ padding: 12 }}>
              <span className="label">Tokens</span>
              <span className="font-mono" style={{ fontSize: 16 }}>{stats.tokensUsed.toLocaleString()}</span>
            </div>
            <div className="card" style={{ padding: 12 }}>
              <span className="label">Cost</span>
              <span className="font-mono text-accent" style={{ fontSize: 16 }}>${stats.costUsd.toFixed(6)}</span>
            </div>
            <div className="card" style={{ padding: 12 }}>
              <span className="label">Duration</span>
              <span className="font-mono" style={{ fontSize: 16 }}>{stats.durationMs}ms</span>
            </div>
            {stats.creditsRemaining !== undefined && (
              <div className="card" style={{ padding: 12 }}>
                <span className="label">Credits Left</span>
                <span className="font-mono text-warning" style={{ fontSize: 16 }}>
                  ${stats.creditsRemaining.toFixed(4)}
                </span>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
