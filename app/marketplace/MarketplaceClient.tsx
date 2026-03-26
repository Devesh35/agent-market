'use client'

import { useState } from 'react'
import AgentCard from '@/components/AgentCard'

const CATEGORIES = ['ALL', 'FINANCE', 'LEGAL', 'MARKETING', 'RESEARCH', 'CUSTOMER_SERVICE', 'CODING', 'DATA_ANALYSIS', 'CONTENT', 'HR', 'OPERATIONS', 'SECURITY', 'DEVOPS']

export default function MarketplaceClient({ agents }: { agents: any[] }) {
  const [category, setCategory] = useState('ALL')
  const filtered = category === 'ALL' ? agents : agents.filter(a => a.category === category)

  return (
    <div className="container section">
      <h1 style={{ fontSize: 36, fontWeight: 800, marginBottom: 8 }}>Agent Network</h1>
      <p className="text-muted" style={{ fontSize: 14, marginBottom: 32 }}>
        {filtered.length} agents available
      </p>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 40 }}>
        {CATEGORIES.map(c => (
          <button
            key={c}
            onClick={() => setCategory(c)}
            className={category === c ? 'badge badge-cyan' : 'badge badge-gray'}
            style={{ cursor: 'pointer', padding: '6px 14px', fontSize: 11 }}
          >
            {c.replace('_', ' ')}
          </button>
        ))}
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: 24 }}>
        {filtered.map(agent => (
          <AgentCard key={agent.id} agent={agent} />
        ))}
      </div>
      {filtered.length === 0 && (
        <p className="text-muted font-mono" style={{ textAlign: 'center', padding: 60 }}>
          No agents found in this category.
        </p>
      )}
    </div>
  )
}
