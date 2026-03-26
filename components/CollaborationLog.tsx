'use client'

import { useState } from 'react'

interface Step {
  agentName: string
  input: string
  output: string
  tokensUsed: number
  costUsd: number
  durationMs: number
  success: boolean
  stepOrder?: number
}

interface CollaborationLogProps {
  steps: Step[]
  totalCost: number
  totalMs: number
}

function StepCard({ step, index }: { step: Step; index: number }) {
  const [expanded, setExpanded] = useState(false)

  return (
    <div style={{ display: 'flex', gap: 16 }}>
      {/* Timeline dot + connector */}
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', minWidth: 24 }}>
        <div
          style={{
            width: 12,
            height: 12,
            borderRadius: '50%',
            background: step.success ? 'var(--accent)' : 'var(--danger)',
            border: `2px solid ${step.success ? 'var(--accent-border)' : '#ef444440'}`,
            flexShrink: 0,
            marginTop: 6,
          }}
        />
        <div
          className={`timeline-connector ${step.success ? 'timeline-connector-active' : ''}`}
          style={{ flex: 1, minHeight: 20 }}
        />
      </div>

      {/* Step content */}
      <div className="card" style={{ padding: 16, flex: 1, marginBottom: 12 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span className="font-mono text-accent" style={{ fontSize: 12 }}>STEP {index + 1}</span>
            <span style={{ fontSize: 14, fontWeight: 700 }}>{step.agentName}</span>
          </div>
          <span className={`badge ${step.success ? 'badge-green' : 'badge-red'}`}>
            {step.success ? 'Success' : 'Failed'}
          </span>
        </div>

        <button
          onClick={() => setExpanded(!expanded)}
          style={{
            background: 'none',
            border: 'none',
            color: 'var(--text-muted)',
            fontFamily: 'var(--font-mono)',
            fontSize: 11,
            cursor: 'pointer',
            padding: 0,
            marginBottom: expanded ? 12 : 0,
          }}
        >
          {expanded ? '[-] Collapse' : '[+] Expand I/O'}
        </button>

        {expanded && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div>
              <span className="label">Input</span>
              <div className="code-block" style={{ whiteSpace: 'pre-wrap', maxHeight: 150, overflowY: 'auto' }}>
                {step.input}
              </div>
            </div>
            <div>
              <span className="label">Output</span>
              <div className="code-block" style={{ whiteSpace: 'pre-wrap', maxHeight: 150, overflowY: 'auto' }}>
                {step.output}
              </div>
            </div>
          </div>
        )}

        <div style={{ display: 'flex', gap: 16, marginTop: 8 }}>
          <span className="font-mono text-muted" style={{ fontSize: 11 }}>
            {step.tokensUsed.toLocaleString()} tokens
          </span>
          <span className="font-mono text-accent" style={{ fontSize: 11 }}>
            ${step.costUsd.toFixed(6)}
          </span>
          <span className="font-mono text-muted" style={{ fontSize: 11 }}>
            {step.durationMs}ms
          </span>
        </div>
      </div>
    </div>
  )
}

export default function CollaborationLog({ steps, totalCost, totalMs }: CollaborationLogProps) {
  return (
    <div>
      <h4 className="font-mono" style={{ fontSize: 12, color: 'var(--accent)', marginBottom: 16, letterSpacing: '0.08em' }}>
        COLLABORATION LOG
      </h4>

      {steps.map((step, i) => (
        <StepCard key={i} step={step} index={i} />
      ))}

      {/* Footer totals */}
      <div
        className="card"
        style={{
          padding: 16,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginTop: 8,
          borderColor: 'var(--accent-border)',
        }}
      >
        <span className="font-mono" style={{ fontSize: 12, color: 'var(--text-muted)' }}>
          {steps.length} steps completed
        </span>
        <div style={{ display: 'flex', gap: 24 }}>
          <span className="font-mono text-accent" style={{ fontSize: 13, fontWeight: 700 }}>
            ${totalCost.toFixed(6)} total
          </span>
          <span className="font-mono text-muted" style={{ fontSize: 13 }}>
            {totalMs}ms
          </span>
        </div>
      </div>
    </div>
  )
}
