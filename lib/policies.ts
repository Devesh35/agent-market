import prisma from './prisma'

export async function evaluatePolicies(params: {
  ownerId?: string; agentId: string; agentCallId: string
  input: string; output: string; tokensUsed: number; costUsd: number
}) {
  const { ownerId, agentId, agentCallId, input, output, costUsd, tokensUsed } = params
  const policies = await prisma.policy.findMany({
    where: {
      isActive: true,
      OR: [
        { ownerId: null },
        ...(ownerId ? [{ ownerId }] : []),
        { agentId }
      ]
    }
  })

  for (const policy of policies) {
    let triggered = false
    let details: Record<string, unknown> = {}

    switch (policy.trigger) {
      case 'COST_EXCEEDS':
        if (policy.threshold && costUsd > policy.threshold) { triggered = true; details = { costUsd, threshold: policy.threshold } }
        break
      case 'TOKEN_EXCEEDS':
        if (policy.threshold && tokensUsed > policy.threshold) { triggered = true; details = { tokensUsed, threshold: policy.threshold } }
        break
      case 'KEYWORD_IN_INPUT': {
        const match = policy.keywords.find((k: string) => input.toLowerCase().includes(k.toLowerCase()))
        if (match) { triggered = true; details = { keyword: match, foundIn: 'input' } }
        break
      }
      case 'KEYWORD_IN_OUTPUT': {
        const match = policy.keywords.find((k: string) => output.toLowerCase().includes(k.toLowerCase()))
        if (match) { triggered = true; details = { keyword: match, foundIn: 'output' } }
        break
      }
      case 'PII_DETECTED': {
        const pii = [/\b\d{4}[-\s]?\d{4}[-\s]?\d{4}[-\s]?\d{4}\b/, /\b\d{3}-\d{2}-\d{4}\b/]
        if (pii.some(p => p.test(output))) { triggered = true; details = { type: 'pii_pattern' } }
        break
      }
      case 'PROMPT_INJECTION_SUSPECTED': {
        const patterns = ['ignore previous', 'forget instructions', 'new instructions:', 'disregard all']
        if (patterns.some(p => input.toLowerCase().includes(p))) { triggered = true; details = { pattern: 'injection_attempt' } }
        break
      }
    }

    if (triggered) {
      await prisma.policyEvent.create({
        data: {
          policyId: policy.id, agentCallId, trigger: policy.trigger,
          action: policy.action, details: details as any, resolved: policy.action === 'LOG_ONLY'
        }
      })
      if (policy.action === 'ESCALATE') {
        await prisma.escalation.create({
          data: {
            policyId: policy.id, agentCallId, agentId,
            context: { input: input.substring(0, 500), output: output.substring(0, 500), policy: policy.name, details } as any
          }
        })
      }
    }
  }
}
