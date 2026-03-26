import Anthropic from '@anthropic-ai/sdk'
import prisma from './prisma'

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })

const MODEL_COSTS: Record<string, { input: number; output: number }> = {
  'claude-opus-4-6':          { input: 15,   output: 75   },
  'claude-sonnet-4-20250514': { input: 3,    output: 15   },
  'claude-haiku-4-5-20251001':{ input: 0.25, output: 1.25 }
}

const isMock = () =>
  !process.env.ANTHROPIC_API_KEY ||
  process.env.ANTHROPIC_API_KEY === 'sk-ant-mock' ||
  process.env.ANTHROPIC_API_KEY === 'your-key-here'

export async function runAgent(
  agentId: string,
  message: string,
  history?: { role: 'user' | 'assistant'; content: string }[]
): Promise<{ response: string; tokensUsed: number; costUsd: number; durationMs: number; model: string }> {
  const start = Date.now()
  const agent = await prisma.agent.findUniqueOrThrow({ where: { id: agentId } })

  if (isMock()) {
    return {
      response: `[Mock response from ${agent.name}] You said: "${message.substring(0, 100)}"`,
      tokensUsed: 150, costUsd: 0.001, durationMs: 300, model: agent.model
    }
  }

  const messages = [...(history || []), { role: 'user' as const, content: message }]
  const resp = await anthropic.messages.create({
    model: agent.model,
    max_tokens: 2048,
    system: agent.systemPrompt,
    messages
  })

  const durationMs = Date.now() - start
  const inputTokens = resp.usage.input_tokens
  const outputTokens = resp.usage.output_tokens
  const costs = MODEL_COSTS[agent.model] ?? MODEL_COSTS['claude-sonnet-4-20250514']
  const costUsd = (inputTokens / 1_000_000) * costs.input + (outputTokens / 1_000_000) * costs.output
  const text = resp.content.filter(b => b.type === 'text').map(b => (b as Anthropic.TextBlock).text).join('')

  await prisma.agent.update({ where: { id: agentId }, data: { totalOps: { increment: 1 } } })

  return { response: text, tokensUsed: inputTokens + outputTokens, costUsd, durationMs, model: agent.model }
}

export async function getMemory(agentId: string, callerId: string): Promise<string> {
  const mem = await prisma.agentMemory.findUnique({
    where: { agentId_callerId: { agentId, callerId } }
  })
  return mem?.summary ?? ''
}

export async function updateMemory(
  agentId: string, callerId: string, callerType: string,
  userMessage: string, agentResponse: string
): Promise<void> {
  const existing = await prisma.agentMemory.findUnique({
    where: { agentId_callerId: { agentId, callerId } }
  })
  const ctx = existing?.summary
    ? `Previous:\n${existing.summary}\n\nNew exchange:\nUser: ${userMessage}\nAgent: ${agentResponse}`
    : `User: ${userMessage}\nAgent: ${agentResponse}`

  let summaryText = ctx.substring(0, 300)
  if (!isMock()) {
    const r = await anthropic.messages.create({
      model: 'claude-haiku-4-5-20251001', max_tokens: 200,
      system: 'Summarize this conversation in 2 sentences preserving key facts.',
      messages: [{ role: 'user', content: ctx }]
    })
    summaryText = r.content.filter(b => b.type === 'text').map(b => (b as Anthropic.TextBlock).text).join('')
  }

  await prisma.agentMemory.upsert({
    where: { agentId_callerId: { agentId, callerId } },
    create: { agentId, callerId, callerType, summary: summaryText, turnCount: 1 },
    update: { summary: summaryText, turnCount: { increment: 1 }, lastUpdated: new Date() }
  })
}

export async function runChain(
  chainId: string, input: string, callerId: string, callerType: string
): Promise<{ output: string; steps: any[]; totalCost: number; totalMs: number }> {
  const chain = await prisma.chain.findUniqueOrThrow({
    where: { id: chainId },
    include: { steps: { include: { agent: true }, orderBy: { stepOrder: 'asc' } } }
  })

  const steps: any[] = []
  let current = input
  let totalCost = 0
  const start = Date.now()

  for (const step of chain.steps) {
    const msg = step.instruction ? `${step.instruction}\n\nInput: ${current}` : current
    const result = await runAgent(step.agentId, msg)
    steps.push({
      agentId: step.agentId, agentName: step.agent.name,
      input: msg, output: result.response,
      tokensUsed: result.tokensUsed, costUsd: result.costUsd,
      durationMs: result.durationMs, success: true, stepOrder: steps.length + 1
    })
    totalCost += result.costUsd
    current = result.response
  }

  const totalMs = Date.now() - start
  await prisma.chainRun.create({
    data: {
      chainId, input, output: current, totalCost, totalMs,
      success: true, callerId, callerType,
      steps: { create: steps }
    }
  })
  await prisma.chain.update({ where: { id: chainId }, data: { totalRuns: { increment: 1 } } })
  return { output: current, steps, totalCost, totalMs }
}

export async function runOrg(
  orgId: string, input: string
): Promise<{ plan: string; synthesis: string; contributions: any[]; totalCost: number }> {
  const org = await prisma.agentOrg.findUniqueOrThrow({
    where: { id: orgId },
    include: { members: { include: { agent: true } } }
  })

  let totalCost = 0
  const contributions: any[] = []
  const planner = org.members.find(m => m.role === 'planner' || m.role === 'lead') ?? org.members[0]

  const planResult = await runAgent(planner.agentId,
    `You manage a specialist team. Break this task for each specialist:\nTask: ${input}\nTeam: ${org.members.map(m => `${m.role}: ${m.agent.name}`).join(', ')}\nReturn a clear action plan.`)
  totalCost += planResult.costUsd

  for (const m of org.members.filter(m => m.role !== 'planner' && m.role !== 'lead' && m.role !== 'synthesizer' && m.role !== 'master')) {
    const r = await runAgent(m.agentId,
      `Original task: ${input}\nPlan: ${planResult.response}\nYour role: ${m.role}. Execute your specific contribution.`)
    totalCost += r.costUsd
    contributions.push({ role: m.role, agentName: m.agent.name, output: r.response })
  }

  const synth = org.members.find(m => m.role === 'synthesizer') ?? org.members[org.members.length - 1]
  const synthResult = await runAgent(synth.agentId,
    `Task: ${input}\nContributions:\n${contributions.map(c => `${c.role}:\n${c.output}`).join('\n---\n')}\nSynthesize into one comprehensive final output.`)
  totalCost += synthResult.costUsd

  await prisma.agentOrg.update({ where: { id: orgId }, data: { totalRuns: { increment: 1 } } })
  return { plan: planResult.response, synthesis: synthResult.response, contributions, totalCost }
}

export async function runCluster(
  masterId: string, task: string
): Promise<{ finalOutput: string; clusterResults: any[]; totalCost: number; masterPlan: string }> {
  const masterOrg = await prisma.agentOrg.findUniqueOrThrow({
    where: { id: masterId },
    include: {
      members: { include: { agent: true } },
      subClusters: { include: { members: { include: { agent: true } } } }
    }
  })

  const masterMember = masterOrg.members.find(m => m.role === 'master') ?? masterOrg.members[0]
  const clusterList = masterOrg.subClusters.map(c => c.name).join(', ')

  const routingResult = await runAgent(masterMember.agentId,
    `You are master orchestrator. Route this task to relevant clusters.\nTask: ${task}\nAvailable clusters: ${clusterList}\nReturn JSON only: {"assignments":[{"cluster":"name","subtask":"specific work"}],"synthesisInstructions":"how to combine"}`)
  let totalCost = routingResult.costUsd

  let routing: any = { assignments: [], synthesisInstructions: 'Combine all outputs' }
  try {
    const match = routingResult.response.match(/\{[\s\S]*\}/)
    if (match) routing = JSON.parse(match[0])
  } catch (_) { /* use default */ }

  const clusterResults: any[] = []
  for (const assignment of routing.assignments) {
    const cluster = masterOrg.subClusters.find(c =>
      c.name.toLowerCase().includes(assignment.cluster?.toLowerCase() ?? ''))
    if (!cluster) continue
    const lead = cluster.members.find(m => m.role === 'lead') ?? cluster.members[0]
    if (!lead) continue
    const specialists = cluster.members.filter(m => m.role !== 'lead')
    const specOutputs: any[] = []
    for (const spec of specialists) {
      const r = await runAgent(spec.agentId,
        `Cluster task: ${assignment.subtask}\nYour specialty: ${spec.role}. Execute your part.`)
      totalCost += r.costUsd
      specOutputs.push({ role: spec.role, output: r.response })
    }
    const leadResult = await runAgent(lead.agentId,
      `Task: ${assignment.subtask}\nSpecialist outputs:\n${specOutputs.map(s => `${s.role}: ${s.output}`).join('\n')}\nSynthesize into cluster output.`)
    totalCost += leadResult.costUsd
    clusterResults.push({ cluster: cluster.name, subtask: assignment.subtask, output: leadResult.response })
  }

  const finalResult = await runAgent(masterMember.agentId,
    `Original task: ${task}\n${routing.synthesisInstructions}\nCluster outputs:\n${clusterResults.map(c => `${c.cluster}:\n${c.output}`).join('\n---\n')}\nDeliver the final comprehensive output.`)
  totalCost += finalResult.costUsd

  return { finalOutput: finalResult.response, clusterResults, totalCost, masterPlan: routingResult.response }
}
