import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { getServerSession } from 'next-auth'
import prisma from '@/lib/prisma'
import { authOptions } from '@/lib/auth'

const ResolveEscalationBody = z.object({
  escalationId: z.string().uuid(),
  decision: z.string().min(1),
  notes: z.string().optional(),
})

function errRes(error: string, code: string, status: number) {
  return NextResponse.json({ error, code }, { status })
}

export async function GET() {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) return errRes('Authentication required', 'UNAUTHORIZED', 401)

    // Get agent IDs owned by user
    const userAgents = await prisma.agent.findMany({
      where: { ownerId: session.user.id },
      select: { id: true },
    })
    const agentIds = userAgents.map(a => a.id)

    const escalations = await prisma.escalation.findMany({
      where: {
        agentId: { in: agentIds },
        status: 'PENDING',
      },
      orderBy: { createdAt: 'desc' },
    })

    return NextResponse.json({ escalations })
  } catch (err: any) {
    console.error('[GET /api/governance/escalations]', err)
    return errRes(err.message ?? 'Internal error', 'INTERNAL_ERROR', 500)
  }
}

export async function PUT(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) return errRes('Authentication required', 'UNAUTHORIZED', 401)

    const rawBody = await req.json()
    const parsed = ResolveEscalationBody.safeParse(rawBody)
    if (!parsed.success) {
      return errRes(parsed.error.issues[0].message, 'VALIDATION_ERROR', 400)
    }
    const body = parsed.data

    // Verify escalation belongs to user's agent
    const escalation = await prisma.escalation.findUnique({
      where: { id: body.escalationId },
    })
    if (!escalation) return errRes('Escalation not found', 'NOT_FOUND', 404)

    const agent = await prisma.agent.findFirst({
      where: { id: escalation.agentId, ownerId: session.user.id },
    })
    if (!agent) return errRes('Not authorized to resolve this escalation', 'FORBIDDEN', 403)

    const updated = await prisma.escalation.update({
      where: { id: body.escalationId },
      data: {
        status: 'RESOLVED',
        decision: body.decision,
        decidedBy: session.user.id,
        decidedAt: new Date(),
        notes: body.notes,
      },
    })

    return NextResponse.json({ escalation: updated })
  } catch (err: any) {
    console.error('[PUT /api/governance/escalations]', err)
    return errRes(err.message ?? 'Internal error', 'INTERNAL_ERROR', 500)
  }
}
