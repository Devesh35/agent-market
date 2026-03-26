import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import prisma from '@/lib/prisma'
import { authOptions } from '@/lib/auth'

function errRes(error: string, code: string, status: number) {
  return NextResponse.json({ error, code }, { status })
}

export async function GET() {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) return errRes('Authentication required', 'UNAUTHORIZED', 401)

    const userId = session.user.id

    // Agent fleet owned by user
    const agentFleet = await prisma.agent.findMany({
      where: { ownerId: userId },
      select: {
        id: true,
        name: true,
        category: true,
        totalOps: true,
        trustScore: true,
        successRate: true,
        isPublic: true,
      },
    })

    // Recent calls for user's agents
    const agentIds = agentFleet.map(a => a.id)
    const recentCalls = await prisma.agentCall.findMany({
      where: { agentId: { in: agentIds } },
      orderBy: { createdAt: 'desc' },
      take: 20,
      select: {
        id: true,
        agentId: true,
        callerType: true,
        tokensUsed: true,
        costUsd: true,
        durationMs: true,
        success: true,
        usedMemory: true,
        createdAt: true,
      },
    })

    // Cost by day (last 7 days)
    const sevenDaysAgo = new Date()
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7)

    const callsLast7Days = await prisma.agentCall.findMany({
      where: {
        agentId: { in: agentIds },
        createdAt: { gte: sevenDaysAgo },
      },
      select: { costUsd: true, createdAt: true },
    })

    const costByDay: Record<string, number> = {}
    for (let i = 0; i < 7; i++) {
      const d = new Date()
      d.setDate(d.getDate() - i)
      costByDay[d.toISOString().split('T')[0]] = 0
    }
    for (const call of callsLast7Days) {
      const day = call.createdAt.toISOString().split('T')[0]
      if (costByDay[day] !== undefined) {
        costByDay[day] += call.costUsd
      }
    }

    // Pending escalations count
    const pendingEscalations = await prisma.escalation.count({
      where: {
        agentId: { in: agentIds },
        status: 'PENDING',
      },
    })

    // Recent policy events
    const recentPolicyEvents = await prisma.policyEvent.findMany({
      where: {
        agentCall: { agentId: { in: agentIds } },
      },
      orderBy: { createdAt: 'desc' },
      take: 10,
      select: {
        id: true,
        trigger: true,
        action: true,
        details: true,
        resolved: true,
        createdAt: true,
      },
    })

    // Total cost all time
    const allCalls = await prisma.agentCall.aggregate({
      where: { agentId: { in: agentIds } },
      _sum: { costUsd: true },
    })

    return NextResponse.json({
      agentFleet,
      recentCalls,
      costByDay,
      pendingEscalations,
      recentPolicyEvents,
      totalCostAllTime: allCalls._sum.costUsd ?? 0,
    })
  } catch (err: any) {
    console.error('[GET /api/governance/overview]', err)
    return errRes(err.message ?? 'Internal error', 'INTERNAL_ERROR', 500)
  }
}
