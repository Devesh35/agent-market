'use client'

import { useEffect, useState } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'

export default function DashboardPage() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [agents, setAgents] = useState<any[]>([])
  const [apiKeys, setApiKeys] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  // New agent form
  const [showForm, setShowForm] = useState(false)
  const [aName, setAName] = useState('')
  const [aDesc, setADesc] = useState('')
  const [aCat, setACat] = useState('CODING')
  const [aPrompt, setAPrompt] = useState('')
  const [aPrice, setAPrice] = useState('0.01')
  const [creating, setCreating] = useState(false)

  // New key
  const [keyName, setKeyName] = useState('')
  const [newKey, setNewKey] = useState('')
  const [creatingKey, setCreatingKey] = useState(false)

  useEffect(() => {
    if (status === 'unauthenticated') router.push('/login')
  }, [status, router])

  useEffect(() => {
    if (status !== 'authenticated') return
    Promise.all([
      fetch('/api/agents').then(r => r.json()),
      fetch('/api/apikeys').then(r => r.json()),
    ]).then(([agentData, keyData]) => {
      setAgents(Array.isArray(agentData) ? agentData : [])
      setApiKeys(Array.isArray(keyData) ? keyData : [])
      setLoading(false)
    }).catch(() => setLoading(false))
  }, [status])

  async function createAgent() {
    setCreating(true)
    try {
      const r = await fetch('/api/agents', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: aName, description: aDesc, category: aCat,
          systemPrompt: aPrompt, priceAmount: parseFloat(aPrice),
        })
      })
      if (r.ok) {
        const a = await r.json()
        setAgents([a, ...agents])
        setShowForm(false)
        setAName(''); setADesc(''); setAPrompt('')
      }
    } catch {}
    setCreating(false)
  }

  async function createApiKey() {
    setCreatingKey(true)
    try {
      const r = await fetch('/api/apikeys', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: keyName || 'My Key' })
      })
      if (r.ok) {
        const data = await r.json()
        setNewKey(data.key)
        setApiKeys([data, ...apiKeys])
        setKeyName('')
      }
    } catch {}
    setCreatingKey(false)
  }

  async function revokeKey(id: string) {
    try {
      await fetch(`/api/apikeys?id=${id}`, { method: 'DELETE' })
      setApiKeys(apiKeys.filter(k => k.id !== id))
    } catch {}
  }

  if (status === 'loading' || loading) return <div className="container section"><p className="text-muted font-mono">Loading...</p></div>
  if (status === 'unauthenticated') return null

  const categories = ['FINANCE', 'LEGAL', 'MARKETING', 'RESEARCH', 'CUSTOMER_SERVICE', 'CODING', 'DATA_ANALYSIS', 'CONTENT', 'HR', 'OPERATIONS', 'SECURITY', 'DEVOPS']

  return (
    <div className="container section">
      <h1 style={{ fontSize: 36, fontWeight: 800, marginBottom: 8 }}>Dashboard</h1>
      <p className="text-muted" style={{ fontSize: 14, marginBottom: 32 }}>
        Welcome back, {session?.user?.name}
      </p>

      {/* Stats Row */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16, marginBottom: 40 }}>
        <div className="card" style={{ padding: 16, textAlign: 'center' }}>
          <span className="label">My Agents</span>
          <p className="font-mono text-accent" style={{ fontSize: 28 }}>{agents.length}</p>
        </div>
        <div className="card" style={{ padding: 16, textAlign: 'center' }}>
          <span className="label">API Keys</span>
          <p className="font-mono text-accent" style={{ fontSize: 28 }}>{apiKeys.length}</p>
        </div>
        <div className="card" style={{ padding: 16, textAlign: 'center' }}>
          <span className="label">Total Calls</span>
          <p className="font-mono text-accent" style={{ fontSize: 28 }}>
            {agents.reduce((sum, a) => sum + (a.totalOps || 0), 0)}
          </p>
        </div>
        <Link href="/governance" style={{ textDecoration: 'none' }}>
          <div className="card card-hover" style={{ padding: 16, textAlign: 'center', height: '100%' }}>
            <span className="label">Governance</span>
            <p className="font-mono text-warning" style={{ fontSize: 14, marginTop: 8 }}>Open Console →</p>
          </div>
        </Link>
      </div>

      {/* Agents Section */}
      <div style={{ marginBottom: 40 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <h2 style={{ fontSize: 20, fontWeight: 700 }}>My Agents</h2>
          <button className="btn-primary" onClick={() => setShowForm(!showForm)} style={{ fontSize: 12, padding: '8px 20px' }}>
            {showForm ? 'Cancel' : 'List New Agent'}
          </button>
        </div>

        {showForm && (
          <div className="card" style={{ padding: 24, marginBottom: 16 }}>
            <div style={{ display: 'grid', gap: 12 }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div>
                  <label className="label">Name</label>
                  <input className="input" value={aName} onChange={e => setAName(e.target.value)} />
                </div>
                <div>
                  <label className="label">Category</label>
                  <select className="select" value={aCat} onChange={e => setACat(e.target.value)}>
                    {categories.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
              </div>
              <div>
                <label className="label">Description</label>
                <input className="input" value={aDesc} onChange={e => setADesc(e.target.value)} />
              </div>
              <div>
                <label className="label">System Prompt</label>
                <textarea className="textarea" value={aPrompt} onChange={e => setAPrompt(e.target.value)} rows={4} />
              </div>
              <div style={{ display: 'flex', gap: 12, alignItems: 'end' }}>
                <div>
                  <label className="label">Price per Call ($)</label>
                  <input className="input" type="number" step="0.01" value={aPrice} onChange={e => setAPrice(e.target.value)} style={{ width: 120 }} />
                </div>
                <button className="btn-primary" onClick={createAgent} disabled={creating || !aName || !aPrompt}>
                  {creating ? 'Creating...' : 'Create Agent'}
                </button>
              </div>
            </div>
          </div>
        )}

        <div style={{ display: 'grid', gap: 8 }}>
          {agents.map(a => (
            <div key={a.id} className="card" style={{ padding: 16, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                <span style={{ fontSize: 14, fontWeight: 700 }}>{a.name}</span>
                <span className="badge badge-cyan">{a.category}</span>
                <span className="font-mono text-muted" style={{ fontSize: 11 }}>${a.priceAmount}</span>
              </div>
              <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                <span className="font-mono text-muted" style={{ fontSize: 11 }}>{a.totalOps || 0} calls</span>
                <span className={`badge ${a.isPublic ? 'badge-green' : 'badge-gray'}`}>{a.isPublic ? 'Public' : 'Private'}</span>
              </div>
            </div>
          ))}
          {agents.length === 0 && <p className="text-muted font-mono" style={{ fontSize: 12 }}>No agents yet. Create your first!</p>}
        </div>
      </div>

      {/* API Keys Section */}
      <div>
        <h2 style={{ fontSize: 20, fontWeight: 700, marginBottom: 16 }}>API Keys</h2>

        <div style={{ display: 'flex', gap: 12, marginBottom: 16 }}>
          <input className="input" placeholder="Key name" value={keyName} onChange={e => setKeyName(e.target.value)} style={{ maxWidth: 250 }} />
          <button className="btn-primary" onClick={createApiKey} disabled={creatingKey} style={{ fontSize: 12, padding: '8px 20px' }}>
            {creatingKey ? 'Creating...' : 'Create Key'}
          </button>
        </div>

        {newKey && (
          <div className="card" style={{ padding: 16, marginBottom: 16, borderColor: 'var(--warning)' }}>
            <p className="font-mono text-warning" style={{ fontSize: 12, marginBottom: 4 }}>Save this key — it won&apos;t be shown again:</p>
            <code className="font-mono text-accent" style={{ fontSize: 13, wordBreak: 'break-all' }}>{newKey}</code>
          </div>
        )}

        <div style={{ display: 'grid', gap: 8 }}>
          {apiKeys.map(k => (
            <div key={k.id} className="card" style={{ padding: 12, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <span style={{ fontSize: 13 }}>{k.name}</span>
                <code className="font-mono text-muted" style={{ fontSize: 11, marginLeft: 12 }}>{k.maskedKey || k.key}</code>
              </div>
              <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                <span className="font-mono text-muted" style={{ fontSize: 10 }}>{k.callCount || 0} calls</span>
                <button className="btn-danger" onClick={() => revokeKey(k.id)} style={{ fontSize: 10, padding: '4px 12px' }}>Revoke</button>
              </div>
            </div>
          ))}
          {apiKeys.length === 0 && <p className="text-muted font-mono" style={{ fontSize: 12 }}>No API keys</p>}
        </div>
      </div>
    </div>
  )
}
