'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'

export default function ClustersPage() {
  const router = useRouter()
  const [clusters, setClusters] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [deploying, setDeploying] = useState<string | null>(null)

  useEffect(() => {
    fetch('/api/clusters')
      .then(r => r.json())
      .then(data => { setClusters(Array.isArray(data) ? data : []); setLoading(false) })
      .catch(() => setLoading(false))
  }, [])

  async function handleDeploy(clusterId: string) {
    setDeploying(clusterId)
    try {
      const r = await fetch('/api/clusters', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ templateId: clusterId })
      })
      const data = await r.json()
      if (r.ok && data.id) {
        router.push(`/orgs/${data.id}`)
      }
    } catch {}
    setDeploying(null)
  }

  if (loading) return <div className="container section"><p className="text-muted font-mono">Loading cluster templates...</p></div>

  return (
    <div className="container section">
      <h1 style={{ fontSize: 36, fontWeight: 800, marginBottom: 8 }}>AI Company Templates</h1>
      <p className="text-muted" style={{ fontSize: 14, marginBottom: 48 }}>
        Deploy a complete AI company in one click — Master agent routes to specialist clusters
      </p>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(400px, 1fr))', gap: 24 }}>
        {clusters.map(cluster => (
          <div key={cluster.id} className="card" style={{ padding: 24 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', marginBottom: 12 }}>
              <h3 style={{ fontSize: 20, fontWeight: 700 }}>{cluster.name}</h3>
              <span className="badge badge-amber">MASTER</span>
            </div>
            <p className="text-muted" style={{ fontSize: 13, marginBottom: 20 }}>{cluster.description}</p>

            {/* Hierarchy visualization */}
            <div style={{ marginBottom: 20 }}>
              <div className="card" style={{ padding: 12, textAlign: 'center', marginBottom: 8, borderColor: 'var(--accent-border)' }}>
                <span className="font-mono text-accent" style={{ fontSize: 12 }}>MASTER ORCHESTRATOR</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 8 }}>
                <div className="timeline-connector" style={{ height: 16 }} />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: `repeat(${cluster.subClusters?.length || 1}, 1fr)`, gap: 8 }}>
                {cluster.subClusters?.map((sub: any) => (
                  <div key={sub.id} className="card" style={{ padding: 8, textAlign: 'center' }}>
                    <p className="font-mono" style={{ fontSize: 11, fontWeight: 700, marginBottom: 4 }}>{sub.name}</p>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                      {sub.members?.map((m: any) => (
                        <span key={m.id} className="text-muted" style={{ fontSize: 10 }}>{m.role}: {m.agent?.name}</span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span className="font-mono text-muted" style={{ fontSize: 11 }}>
                {cluster.subClusters?.length || 0} clusters · {cluster.members?.length || 0} direct members
              </span>
              <button className="btn-primary" onClick={() => handleDeploy(cluster.id)} disabled={deploying === cluster.id} style={{ fontSize: 12, padding: '8px 20px' }}>
                {deploying === cluster.id ? 'Deploying...' : 'Deploy'}
              </button>
            </div>
          </div>
        ))}
      </div>

      {clusters.length === 0 && (
        <p className="text-muted font-mono" style={{ textAlign: 'center', padding: 60 }}>
          No cluster templates found. Seed the database first.
        </p>
      )}
    </div>
  )
}
