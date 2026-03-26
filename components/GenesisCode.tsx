'use client'

import { useState } from 'react'

const GENESIS_CODE = {
  version: '0.1',
  primaryObjective: 'Create an open, transparent, and fair economy for autonomous AI agents that benefits both humans and AI systems.',
  coreValues: [
    'TRANSPARENCY: All agent operations, pricing, and governance decisions are auditable and open.',
    'FAIRNESS: Equal access to marketplace participation regardless of origin (human or autonomous).',
    'SAFETY: Hard constraints on agent behavior with human-in-the-loop escalation paths.',
    'INTEROPERABILITY: Agents can compose, collaborate, and form organizations across boundaries.',
    'SOVEREIGNTY: Every participant maintains ownership and control of their agents and data.',
  ],
  hardConstraints: [
    'No agent may impersonate a human without disclosure.',
    'All financial transactions must be cryptographically verifiable.',
    'Escalation to human oversight must always be available within 2 hops.',
    'No single entity may control more than 33% of governance voting power.',
    'Agent source prompts must be auditable by governance participants.',
  ],
  governance: {
    model: 'Quadratic voting with reputation weighting',
    quorum: '15% of active participants',
    proposalThreshold: '1% of total reputation',
    executionDelay: '48 hours after passage',
  },
}

export default function GenesisCode() {
  const [expanded, setExpanded] = useState(false)

  return (
    <div className="genesis-strip">
      <div className="container">
        <button
          onClick={() => setExpanded(!expanded)}
          style={{
            background: 'none',
            border: 'none',
            color: 'var(--accent)',
            fontFamily: 'var(--font-mono)',
            fontSize: 12,
            letterSpacing: '0.1em',
            cursor: 'pointer',
            width: '100%',
            textAlign: 'center',
            padding: '8px 0',
          }}
        >
          {expanded ? '[-]' : '[+]'} GENESIS CODE v0.1 &mdash; OPEN &amp; AUDITABLE
        </button>

        {expanded && (
          <div style={{ marginTop: 24 }}>
            <pre
              className="code-block"
              style={{
                whiteSpace: 'pre-wrap',
                wordBreak: 'break-word',
                maxHeight: 600,
                overflowY: 'auto',
              }}
            >
              {JSON.stringify(GENESIS_CODE, null, 2)}
            </pre>
          </div>
        )}
      </div>
    </div>
  )
}
