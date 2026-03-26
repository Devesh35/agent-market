import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'

export async function GET() {
  try {
    const [totalAgents, totalCalls, totalAutonomousAgents, totalChains, totalOrgs] =
      await Promise.all([
        prisma.agent.count(),
        prisma.agentCall.count(),
        prisma.autonomousAccount.count(),
        prisma.chain.count(),
        prisma.agentOrg.count(),
      ])

    return NextResponse.json({
      totalAgents,
      totalCalls,
      totalAutonomousAgents,
      totalChains,
      totalOrgs,
    })
  } catch (error) {
    console.error('Stats error:', error)
    return NextResponse.json(
      { error: 'Internal server error', code: 'INTERNAL_ERROR' },
      { status: 500 }
    )
  }
}
