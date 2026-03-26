'use client'

import { useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import CallPlayground from '@/components/CallPlayground'

export default function AgentDetailPage() {
  const params = useParams()
  const [agent, setAgent] = useState<any>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch(`/api/agents/${params.id}`)
      .then(r => r.json())
      .then(data => { setAgent(data); setLoading(false) })
      .catch(() => setLoading(false))
  }, [params.id])

  if (loading) return <div className="container section"><p className="text-muted font-mono">Loading agent...</p></div>
  if (!agent || agent.error) return <div className="container section"><p className="text-danger font-mono">Agent not found</p></div>

  const tierColors: Record<string, string> = { FREE: 'badge-green', STARTER: 'badge-cyan', PRO: 'badge-amber', ENTERPRISE: 'badge-red' }

  return (
    <div className="container section">
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 48, alignItems: 'start' }}>
        <div>
          <div style={{ display: 'flex', gap: 12, alignItems: 'center', marginBottom: 16 }}>
            <h1 style={{ fontSize: 32, fontWeight: 800 }}>{agent.name}</h1>
            {agent.verified && <span className="badge badge-green">Verified</span>}
          </div>
          <span className="badge badge-cyan" style={{ marginBottom: 16, display: 'inline-block' }}>
            {agent.category}
          </span>
          <p className="text-muted" style={{ fontSize: 14, marginBottom: 24, lineHeight: 1.8 }}>
            {agent.description}
          </p>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 32 }}>
            <div className="card" style={{ padding: 16 }}>
              <span className="label">Price per call</span>
              <p className="text-accent font-mono" style={{ fontSize: 20 }}>${agent.priceAmount}</p>
            </div>
            <div className="card" style={{ padding: 16 }}>
              <span className="label">Total Operations</span>
              <p className="font-mono" style={{ fontSize: 20 }}>{agent.totalOps}</p>
            </div>
            <div className="card" style={{ padding: 16 }}>
              <span className="label">Success Rate</span>
              <p className="text-success font-mono" style={{ fontSize: 20 }}>{agent.successRate}%</p>
            </div>
            <div className="card" style={{ padding: 16 }}>
              <span className="label">Required Tier</span>
              <span className={`badge ${tierColors[agent.requiredTier] || 'badge-gray'}`}>{agent.requiredTier}</span>
            </div>
          </div>

          {agent.capabilities?.length > 0 && (
            <div style={{ marginBottom: 24 }}>
              <span className="label">Capabilities</span>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {agent.capabilities.map((c: string) => (
                  <span key={c} className="badge badge-gray">{c}</span>
                ))}
              </div>
            </div>
          )}

          <div>
            <span className="label">API Usage</span>
            <pre className="code-block">
{`curl -X POST https://agentecohub.com/api/v1/call \\
  -H "Content-Type: application/json" \\
  -H "x-api-key: YOUR_API_KEY" \\
  -d '{
    "agentId": "${agent.id}",
    "message": "Your prompt here",
    "useMemory": true
  }'`}
            </pre>
          </div>
        </div>

        <div>
          <CallPlayground agentId={agent.id} agentName={agent.name} priceAmount={agent.priceAmount} />
        </div>
      </div>
    </div>
  )
}
