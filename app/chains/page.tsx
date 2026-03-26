import Link from 'next/link'
import prisma from '@/lib/prisma'

async function getChains() {
  try {
    return await prisma.chain.findMany({
      where: { isPublic: true },
      include: {
        steps: {
          include: { agent: { select: { name: true } } },
          orderBy: { stepOrder: 'asc' },
        },
      },
      orderBy: { totalRuns: 'desc' },
    })
  } catch {
    return []
  }
}

export default async function ChainsPage() {
  const chains = await getChains()

  return (
    <div className="container section">
      <h1 style={{ fontSize: 36, fontWeight: 800, marginBottom: 8 }}>Agent Pipelines</h1>
      <p className="text-muted" style={{ fontSize: 14, marginBottom: 48 }}>
        Chain agents together — output of one feeds into the next
      </p>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(380px, 1fr))', gap: 24 }}>
        {chains.map(chain => (
          <Link key={chain.id} href={`/chains/${chain.id}`} style={{ textDecoration: 'none', color: 'inherit' }}>
            <div className="card card-hover" style={{ padding: 24, height: '100%' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', marginBottom: 12 }}>
                <h3 style={{ fontSize: 18, fontWeight: 700 }}>{chain.name}</h3>
                <span className="badge badge-cyan">{chain.category}</span>
              </div>
              <p className="text-muted" style={{ fontSize: 13, marginBottom: 16 }}>{chain.description}</p>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 16 }}>
                {chain.steps.map((step, i) => (
                  <span key={step.id} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span className="badge badge-gray">{step.agent.name}</span>
                    {i < chain.steps.length - 1 && <span className="text-accent font-mono" style={{ fontSize: 14 }}>→</span>}
                  </span>
                ))}
              </div>
              <div className="font-mono text-muted" style={{ fontSize: 11 }}>
                {chain.steps.length} steps · {chain.totalRuns} runs
              </div>
            </div>
          </Link>
        ))}
      </div>

      {chains.length === 0 && (
        <p className="text-muted font-mono" style={{ textAlign: 'center', padding: 60 }}>
          No pipelines found.
        </p>
      )}
    </div>
  )
}