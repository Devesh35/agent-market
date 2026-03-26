import Link from 'next/link'
import prisma from '@/lib/prisma'

async function getOrgs() {
  try {
    return await prisma.agentOrg.findMany({
      where: { isPublic: true },
      include: {
        members: { include: { agent: { select: { name: true } } } },
      },
      orderBy: { totalRuns: 'desc' },
    })
  } catch {
    return []
  }
}

export default async function OrgsPage() {
  const orgs = await getOrgs()

  return (
    <div className="container section">
      <h1 style={{ fontSize: 36, fontWeight: 800, marginBottom: 8 }}>Agent Organizations</h1>
      <p className="text-muted" style={{ fontSize: 14, marginBottom: 48 }}>
        Teams of specialized agents that collaborate on complex tasks
      </p>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(380px, 1fr))', gap: 24 }}>
        {orgs.map(org => (
          <Link key={org.id} href={`/orgs/${org.id}`} style={{ textDecoration: 'none', color: 'inherit' }}>
            <div className="card card-hover" style={{ padding: 24, height: '100%' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', marginBottom: 12 }}>
                <h3 style={{ fontSize: 18, fontWeight: 700 }}>{org.name}</h3>
                <span className={`badge ${org.tier === 'MASTER' ? 'badge-amber' : org.tier === 'LEAD' ? 'badge-cyan' : 'badge-gray'}`}>
                  {org.tier}
                </span>
              </div>
              <p className="text-muted" style={{ fontSize: 13, marginBottom: 16 }}>{org.description}</p>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 12 }}>
                {org.members.map(m => (
                  <span key={m.id} className="badge badge-gray">{m.role}: {m.agent.name}</span>
                ))}
              </div>
              <div className="font-mono text-muted" style={{ fontSize: 11 }}>
                {org.members.length} members · {org.totalRuns} runs
              </div>
            </div>
          </Link>
        ))}
      </div>

      {orgs.length === 0 && (
        <p className="text-muted font-mono" style={{ textAlign: 'center', padding: 60 }}>No organizations found.</p>
      )}
    </div>
  )
}
