import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import prisma from '@/lib/prisma'
import { authOptions } from '@/lib/auth'

function errRes(error: string, code: string, status: number) {
  return NextResponse.json({ error, code }, { status })
}

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) return errRes('Authentication required', 'UNAUTHORIZED', 401)

    const { searchParams } = new URL(req.url)
    const from = searchParams.get('from')
    const to = searchParams.get('to')
    const agentId = searchParams.get('agentId')
    const format = searchParams.get('format') ?? 'json'

    if (!from || !to) {
      return errRes('Missing required query params: from, to', 'VALIDATION_ERROR', 400)
    }

    const fromDate = new Date(from)
    const toDate = new Date(to)
    if (isNaN(fromDate.getTime()) || isNaN(toDate.getTime())) {
      return errRes('Invalid date format for from/to', 'VALIDATION_ERROR', 400)
    }

    // Get user's agent IDs
    const userAgents = await prisma.agent.findMany({
      where: { ownerId: session.user.id },
      select: { id: true },
    })
    const userAgentIds = userAgents.map(a => a.id)

    const where: any = {
      createdAt: { gte: fromDate, lte: toDate },
      agentId: { in: userAgentIds },
    }
    if (agentId) {
      if (!userAgentIds.includes(agentId)) {
        return errRes('Agent not found or not owned by you', 'FORBIDDEN', 403)
      }
      where.agentId = agentId
    }

    const calls = await prisma.agentCall.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: {
        agent: { select: { name: true, category: true } },
        policyEvents: {
          select: { trigger: true, action: true, resolved: true },
        },
      },
    })

    if (format === 'csv') {
      const header = 'id,agentId,agentName,callerType,message,tokensUsed,costUsd,durationMs,success,paymentType,sellerEarning,platformFee,usedMemory,policyTriggers,createdAt'
      const rows = calls.map(c => {
        const policyTriggers = c.policyEvents.map(p => p.trigger).join(';')
        const msg = c.message.replace(/"/g, '""').replace(/\n/g, ' ')
        return `"${c.id}","${c.agentId}","${c.agent.name}","${c.callerType}","${msg}",${c.tokensUsed},${c.costUsd},${c.durationMs},${c.success},"${c.paymentType}",${c.sellerEarning},${c.platformFee},${c.usedMemory},"${policyTriggers}","${c.createdAt.toISOString()}"`
      })
      const csv = [header, ...rows].join('\n')

      return new NextResponse(csv, {
        status: 200,
        headers: {
          'Content-Type': 'text/csv',
          'Content-Disposition': `attachment; filename="compliance-report-${from}-to-${to}.csv"`,
        },
      })
    }

    // JSON format
    const result = calls.map(c => ({
      id: c.id,
      agentId: c.agentId,
      agentName: c.agent.name,
      agentCategory: c.agent.category,
      callerType: c.callerType,
      tokensUsed: c.tokensUsed,
      costUsd: c.costUsd,
      durationMs: c.durationMs,
      success: c.success,
      paymentType: c.paymentType,
      sellerEarning: c.sellerEarning,
      platformFee: c.platformFee,
      usedMemory: c.usedMemory,
      policyEvents: c.policyEvents,
      createdAt: c.createdAt,
    }))

    return NextResponse.json({
      calls: result,
      count: result.length,
      from: fromDate.toISOString(),
      to: toDate.toISOString(),
    })
  } catch (err: any) {
    console.error('[GET /api/governance/compliance]', err)
    return errRes(err.message ?? 'Internal error', 'INTERNAL_ERROR', 500)
  }
}
