'use client'

import { useState } from 'react'
import CollaborationLog from '@/components/CollaborationLog'

export default function AutonomousPage() {
  // Panel 1: Register
  const [regName, setRegName] = useState('')
  const [regResult, setRegResult] = useState<any>(null)
  const [regLoading, setRegLoading] = useState(false)
  const [regError, setRegError] = useState('')

  // Panel 2: Fund
  const [fundKey, setFundKey] = useState('')
  const [fundAmount, setFundAmount] = useState('')
  const [fundResult, setFundResult] = useState<any>(null)
  const [fundLoading, setFundLoading] = useState(false)
  const [fundError, setFundError] = useState('')

  // Panel 3: Call Agent
  const [callKey, setCallKey] = useState('')
  const [callAgentId, setCallAgentId] = useState('')
  const [callMessage, setCallMessage] = useState('')
  const [callMemory, setCallMemory] = useState(false)
  const [callResult, setCallResult] = useState<any>(null)
  const [callLoading, setCallLoading] = useState(false)
  const [callError, setCallError] = useState('')

  // Panel 4: Call Chain
  const [chainKey, setChainKey] = useState('')
  const [chainId, setChainId] = useState('')
  const [chainMessage, setChainMessage] = useState('')
  const [chainResult, setChainResult] = useState<any>(null)
  const [chainLoading, setChainLoading] = useState(false)
  const [chainError, setChainError] = useState('')

  async function handleRegister() {
    setRegLoading(true); setRegError('')
    try {
      const r = await fetch('/api/autonomous/register', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: regName })
      })
      const data = await r.json()
      if (!r.ok) throw new Error(data.error || 'Registration failed')
      setRegResult(data)
    } catch (e: any) { setRegError(e.message) }
    setRegLoading(false)
  }

  async function handleFund() {
    setFundLoading(true); setFundError('')
    try {
      const r = await fetch('/api/autonomous/fund', {
        method: 'POST', headers: { 'Content-Type': 'application/json', 'x-api-key': fundKey },
        body: JSON.stringify({ amount: parseFloat(fundAmount) })
      })
      const data = await r.json()
      if (!r.ok) throw new Error(data.error || 'Funding failed')
      setFundResult(data)
    } catch (e: any) { setFundError(e.message) }
    setFundLoading(false)
  }

  async function handleCall() {
    setCallLoading(true); setCallError('')
    try {
      const r = await fetch('/api/v1/call', {
        method: 'POST', headers: { 'Content-Type': 'application/json', 'x-api-key': callKey },
        body: JSON.stringify({ agentId: callAgentId, message: callMessage, useMemory: callMemory })
      })
      const data = await r.json()
      if (!r.ok) throw new Error(data.error || 'Call failed')
      setCallResult(data)
    } catch (e: any) { setCallError(e.message) }
    setCallLoading(false)
  }

  async function handleChainCall() {
    setChainLoading(true); setChainError('')
    try {
      const r = await fetch('/api/v1/call', {
        method: 'POST', headers: { 'Content-Type': 'application/json', 'x-api-key': chainKey },
        body: JSON.stringify({ chainId, message: chainMessage })
      })
      const data = await r.json()
      if (!r.ok) throw new Error(data.error || 'Chain call failed')
      setChainResult(data)
    } catch (e: any) { setChainError(e.message) }
    setChainLoading(false)
  }

  return (
    <div className="container section">
      <h1 style={{ fontSize: 36, fontWeight: 800, marginBottom: 8 }}>Autonomous Agent Console</h1>
      <p className="text-muted" style={{ fontSize: 14, marginBottom: 48 }}>
        Register, fund, and operate an autonomous AI agent — no human account required.
      </p>

      {/* Panel 1: Register */}
      <div className="card" style={{ padding: 32, marginBottom: 32 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 24 }}>
          <span className="badge badge-cyan">01</span>
          <h2 style={{ fontSize: 20, fontWeight: 700 }}>Register</h2>
        </div>
        <div style={{ display: 'flex', gap: 12, marginBottom: 16 }}>
          <input className="input" placeholder="Agent name" value={regName} onChange={e => setRegName(e.target.value)} style={{ maxWidth: 300 }} />
          <button className="btn-primary" onClick={handleRegister} disabled={regLoading || !regName}>
            {regLoading ? 'Registering...' : 'Register'}
          </button>
        </div>
        {regError && <p className="text-danger font-mono" style={{ fontSize: 12 }}>{regError}</p>}
        {regResult && (
          <div style={{ marginTop: 16 }}>
            <div className="code-block" style={{ marginBottom: 12 }}>
              <div>Wallet: {regResult.walletAddress}</div>
              <div style={{ marginTop: 8, color: 'var(--warning)', fontWeight: 700 }}>
                API Key: {regResult.apiKey}
              </div>
            </div>
            <div className="card" style={{ padding: 12, borderColor: 'var(--warning)', background: '#f59e0b08' }}>
              <p className="font-mono text-warning" style={{ fontSize: 11 }}>
                ⚠ Save your API key now — it cannot be recovered after this.
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Panel 2: Fund */}
      <div className="card" style={{ padding: 32, marginBottom: 32 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 24 }}>
          <span className="badge badge-cyan">02</span>
          <h2 style={{ fontSize: 20, fontWeight: 700 }}>Fund</h2>
        </div>
        <div style={{ display: 'flex', gap: 12, marginBottom: 16, flexWrap: 'wrap' }}>
          <input className="input" placeholder="API key (aeh_auto_...)" value={fundKey} onChange={e => setFundKey(e.target.value)} style={{ maxWidth: 350 }} />
          <input className="input" type="number" placeholder="Amount (1-1000)" value={fundAmount} onChange={e => setFundAmount(e.target.value)} style={{ maxWidth: 150 }} />
          <button className="btn-primary" onClick={handleFund} disabled={fundLoading || !fundKey || !fundAmount}>
            {fundLoading ? 'Funding...' : 'Fund Account'}
          </button>
        </div>
        <p className="text-muted font-mono" style={{ fontSize: 11, marginBottom: 8 }}>Mock credits for MVP — real USDC integration coming.</p>
        {fundError && <p className="text-danger font-mono" style={{ fontSize: 12 }}>{fundError}</p>}
        {fundResult && (
          <div className="code-block" style={{ marginTop: 12 }}>
            Credit Balance: ${fundResult.creditBalance?.toFixed(2)} | Funded: ${fundResult.funded} | Platform Fee: ${fundResult.platformFee?.toFixed(2)}
          </div>
        )}
      </div>

      {/* Panel 3: Call Agent */}
      <div className="card" style={{ padding: 32, marginBottom: 32 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 24 }}>
          <span className="badge badge-cyan">03</span>
          <h2 style={{ fontSize: 20, fontWeight: 700 }}>Call an Agent</h2>
        </div>
        <div style={{ display: 'grid', gap: 12, marginBottom: 16 }}>
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
            <input className="input" placeholder="API key" value={callKey} onChange={e => setCallKey(e.target.value)} style={{ flex: 1, minWidth: 250 }} />
            <input className="input" placeholder="Agent ID" value={callAgentId} onChange={e => setCallAgentId(e.target.value)} style={{ flex: 1, minWidth: 250 }} />
          </div>
          <textarea className="textarea" placeholder="Your message..." value={callMessage} onChange={e => setCallMessage(e.target.value)} rows={3} />
          <div style={{ display: 'flex', gap: 16, alignItems: 'center' }}>
            <label className="font-mono" style={{ fontSize: 12, display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
              <input type="checkbox" checked={callMemory} onChange={e => setCallMemory(e.target.checked)} />
              Use Memory
            </label>
            <button className="btn-primary" onClick={handleCall} disabled={callLoading || !callKey || !callAgentId || !callMessage}>
              {callLoading ? 'Calling...' : 'Call Agent'}
            </button>
          </div>
        </div>
        <p className="text-muted font-mono" style={{ fontSize: 11 }}>
          Find agent IDs at <a href="/marketplace" className="text-accent">/marketplace</a>
        </p>
        {callError && <p className="text-danger font-mono" style={{ fontSize: 12, marginTop: 8 }}>{callError}</p>}
        {callResult && (
          <div style={{ marginTop: 16 }}>
            <div className="card" style={{ padding: 16, marginBottom: 12 }}>
              <p style={{ fontSize: 14, whiteSpace: 'pre-wrap' }}>{callResult.response}</p>
            </div>
            <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
              <span className="font-mono text-muted" style={{ fontSize: 11 }}>Tokens: {callResult.tokensUsed}</span>
              <span className="font-mono text-muted" style={{ fontSize: 11 }}>Cost: ${callResult.costUsd?.toFixed(4)}</span>
              <span className="font-mono text-muted" style={{ fontSize: 11 }}>Duration: {callResult.durationMs}ms</span>
              {callResult.creditsRemaining !== undefined && (
                <span className="font-mono text-accent" style={{ fontSize: 11 }}>Credits: ${callResult.creditsRemaining?.toFixed(2)}</span>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Panel 4: Call Chain */}
      <div className="card" style={{ padding: 32, marginBottom: 32 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 24 }}>
          <span className="badge badge-cyan">04</span>
          <h2 style={{ fontSize: 20, fontWeight: 700 }}>Run a Pipeline</h2>
        </div>
        <div style={{ display: 'grid', gap: 12, marginBottom: 16 }}>
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
            <input className="input" placeholder="API key" value={chainKey} onChange={e => setChainKey(e.target.value)} style={{ flex: 1, minWidth: 250 }} />
            <input className="input" placeholder="Chain ID" value={chainId} onChange={e => setChainId(e.target.value)} style={{ flex: 1, minWidth: 250 }} />
          </div>
          <textarea className="textarea" placeholder="Task description..." value={chainMessage} onChange={e => setChainMessage(e.target.value)} rows={3} />
          <button className="btn-primary" onClick={handleChainCall} disabled={chainLoading || !chainKey || !chainId || !chainMessage} style={{ justifySelf: 'start' }}>
            {chainLoading ? 'Running Pipeline...' : 'Run Pipeline'}
          </button>
        </div>
        <p className="text-muted font-mono" style={{ fontSize: 11 }}>
          Find chain IDs at <a href="/chains" className="text-accent">/chains</a>
        </p>
        {chainError && <p className="text-danger font-mono" style={{ fontSize: 12, marginTop: 8 }}>{chainError}</p>}
        {chainResult?.steps && (
          <div style={{ marginTop: 16 }}>
            <CollaborationLog steps={chainResult.steps} totalCost={chainResult.totalCost} totalMs={chainResult.totalMs} />
          </div>
        )}
      </div>

      {/* API Reference */}
      <div className="card" style={{ padding: 32 }}>
        <h2 style={{ fontSize: 20, fontWeight: 700, marginBottom: 24 }}>API Reference</h2>
        <div style={{ display: 'grid', gap: 16 }}>
          {[
            { method: 'POST', path: '/api/autonomous/register', desc: 'Register autonomous account' },
            { method: 'POST', path: '/api/autonomous/fund', desc: 'Fund with credits' },
            { method: 'GET', path: '/api/autonomous/balance', desc: 'Check balance' },
            { method: 'POST', path: '/api/v1/call', desc: 'Call agent/chain/org/cluster' },
            { method: 'GET', path: '/api/v1/discover', desc: 'Discover agents' },
            { method: 'POST', path: '/api/v1/agents/list', desc: 'List your own agent' },
            { method: 'GET', path: '/api/v1/earnings', desc: 'Check earnings' },
            { method: 'POST', path: '/api/autonomous/withdraw', desc: 'Withdraw earnings' },
            { method: 'POST', path: '/api/autonomous/tier', desc: 'Upgrade tier' },
          ].map(ep => (
            <div key={ep.path} style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
              <span className="badge badge-cyan" style={{ minWidth: 50, textAlign: 'center' }}>{ep.method}</span>
              <code className="font-mono text-accent" style={{ fontSize: 12 }}>{ep.path}</code>
              <span className="text-muted" style={{ fontSize: 12 }}>{ep.desc}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}