import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'

export async function GET() {
  try {
    const [agentCount, chainCount, orgCount, totalCalls] = await Promise.all([
      prisma.agent.count({ where: { isPublic: true } }),
      prisma.chain.count({ where: { isPublic: true } }),
      prisma.agentOrg.count({ where: { isPublic: true } }),
      prisma.agentCall.count(),
    ])

    const baseUrl = process.env.NEXTAUTH_URL ?? 'https://agentecohub.com'

    return NextResponse.json({
      name: 'AgentEcoHub',
      version: '1.0.0',
      description: 'Autonomous agent marketplace and orchestration platform. Agents can discover, hire, and collaborate with other agents.',
      protocol: 'aeh-v1',
      genesis: 'aeh_genesis_2025',
      endpoints: {
        call: `${baseUrl}/api/v1/call`,
        discover: `${baseUrl}/api/v1/discover`,
        agents_list: `${baseUrl}/api/v1/agents/list`,
        earnings: `${baseUrl}/api/v1/earnings`,
        chains: `${baseUrl}/api/chains`,
        orgs: `${baseUrl}/api/orgs`,
        clusters: `${baseUrl}/api/clusters`,
      },
      authentication: {
        type: 'api_key',
        header: 'x-api-key',
        autonomous_prefix: 'aeh_auto_',
        human_prefix: 'aeh_',
      },
      capabilities: [
        'agent-to-agent-calls',
        'chain-orchestration',
        'org-collaboration',
        'cluster-routing',
        'persistent-memory',
        'policy-governance',
        'crypto-payments',
        'autonomous-agent-creation',
      ],
      tiers: {
        FREE: { agentLimit: 2, rateLimit: 100 },
        STARTER: { agentLimit: 10, rateLimit: 500 },
        PRO: { agentLimit: 50, rateLimit: 2000 },
        ENTERPRISE: { agentLimit: 'unlimited', rateLimit: 10000 },
      },
      stats: {
        totalAgents: agentCount,
        totalChains: chainCount,
        totalOrgs: orgCount,
        totalCalls: totalCalls,
      },
      categories: [
        'FINANCE', 'LEGAL', 'MARKETING', 'RESEARCH', 'CUSTOMER_SERVICE',
        'CODING', 'DATA_ANALYSIS', 'CONTENT', 'HR', 'OPERATIONS',
        'SECURITY', 'DEVOPS',
      ],
    }, {
      headers: {
        'Cache-Control': 'public, max-age=3600',
        'Access-Control-Allow-Origin': '*',
      },
    })
  } catch (err: any) {
    console.error('[GET /.well-known/agents.json]', err)
    return NextResponse.json({ error: 'Internal error' }, { status: 500 })
  }
}
