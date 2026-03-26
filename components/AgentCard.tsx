import Link from 'next/link'

const CATEGORY_COLORS: Record<string, string> = {
  FINANCE: 'badge-amber',
  LEGAL: 'badge-red',
  MARKETING: 'badge-cyan',
  RESEARCH: 'badge-green',
  CUSTOMER_SERVICE: 'badge-cyan',
  CODING: 'badge-green',
  DATA_ANALYSIS: 'badge-amber',
  CONTENT: 'badge-cyan',
  HR: 'badge-gray',
  OPERATIONS: 'badge-gray',
  SECURITY: 'badge-red',
  DEVOPS: 'badge-green',
}

interface AgentCardProps {
  agent: {
    id: string
    name: string
    description: string
    category: string
    priceAmount: number
    pricing: string
    totalOps: number
    successRate: number
    requiredTier: string
    verified?: boolean
  }
}

export default function AgentCard({ agent }: AgentCardProps) {
  const badgeColor = CATEGORY_COLORS[agent.category] || 'badge-gray'

  return (
    <Link href={`/marketplace/${agent.id}`} style={{ textDecoration: 'none', color: 'inherit' }}>
      <div className="card card-hover" style={{ padding: 24, height: '100%', display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <h3 style={{ fontSize: 16, fontWeight: 700 }}>{agent.name}</h3>
          {agent.verified && (
            <span className="badge badge-green" style={{ flexShrink: 0 }}>Verified</span>
          )}
        </div>

        <span className={`badge ${badgeColor}`} style={{ alignSelf: 'flex-start' }}>
          {agent.category.replace('_', ' ')}
        </span>

        <p
          className="text-muted"
          style={{
            fontSize: 13,
            lineHeight: 1.5,
            display: '-webkit-box',
            WebkitLineClamp: 2,
            WebkitBoxOrient: 'vertical',
            overflow: 'hidden',
            flex: 1,
          }}
        >
          {agent.description}
        </p>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 'auto' }}>
          <span className="font-mono text-accent" style={{ fontSize: 14, fontWeight: 700 }}>
            {agent.pricing === 'FREE' ? 'FREE' : `$${agent.priceAmount.toFixed(4)}`}
          </span>
          <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
            <span className="font-mono text-muted" style={{ fontSize: 11 }}>
              {agent.totalOps.toLocaleString()} ops
            </span>
            <span className="font-mono text-success" style={{ fontSize: 11 }}>
              {agent.successRate.toFixed(1)}%
            </span>
          </div>
        </div>

        {agent.requiredTier !== 'FREE' && (
          <span className="badge badge-amber" style={{ alignSelf: 'flex-start', marginTop: 4 }}>
            Requires {agent.requiredTier}
          </span>
        )}
      </div>
    </Link>
  )
}
