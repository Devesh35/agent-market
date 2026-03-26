'use client'

import { useEffect, useState } from 'react'

interface StatsBarProps {
  agents: number
  calls: number
  autonomous: number
  chains: number
  orgs: number
}

function useCountUp(target: number, duration: number = 1500) {
  const [value, setValue] = useState(0)

  useEffect(() => {
    if (target === 0) return
    const start = Date.now()
    const tick = () => {
      const elapsed = Date.now() - start
      const progress = Math.min(elapsed / duration, 1)
      const eased = 1 - Math.pow(1 - progress, 3)
      setValue(Math.floor(eased * target))
      if (progress < 1) requestAnimationFrame(tick)
    }
    requestAnimationFrame(tick)
  }, [target, duration])

  return value
}

export default function StatsBar({ agents, calls, autonomous, chains, orgs }: StatsBarProps) {
  const animAgents = useCountUp(agents)
  const animCalls = useCountUp(calls)
  const animAutonomous = useCountUp(autonomous)
  const animChains = useCountUp(chains)
  const animOrgs = useCountUp(orgs)

  const stats = [
    { label: 'AGENTS', value: animAgents },
    { label: 'API CALLS', value: animCalls },
    { label: 'AUTONOMOUS', value: animAutonomous },
    { label: 'CHAINS', value: animChains },
    { label: 'ORGANIZATIONS', value: animOrgs },
  ]

  return (
    <div
      style={{
        display: 'flex',
        justifyContent: 'center',
        gap: 48,
        flexWrap: 'wrap',
      }}
    >
      {stats.map((stat) => (
        <div key={stat.label} style={{ textAlign: 'center' }}>
          <div
            className="font-mono text-accent"
            style={{ fontSize: 28, fontWeight: 700, lineHeight: 1.2 }}
          >
            {stat.value.toLocaleString()}
          </div>
          <div
            className="font-mono text-muted"
            style={{ fontSize: 10, letterSpacing: '0.12em', marginTop: 4 }}
          >
            {stat.label}
          </div>
        </div>
      ))}
    </div>
  )
}
