import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { getServerSession } from 'next-auth'
import prisma from '@/lib/prisma'
import { authOptions } from '@/lib/auth'

const CreatePolicyBody = z.object({
  name: z.string().min(1).max(200),
  trigger: z.string().min(1),
  action: z.string().min(1),
  threshold: z.number().optional(),
  keywords: z.array(z.string()).optional(),
  agentId: z.string().uuid().optional(),
})

function errRes(error: string, code: string, status: number) {
  return NextResponse.json({ error, code }, { status })
}

export async function GET() {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) return errRes('Authentication required', 'UNAUTHORIZED', 401)

    const policies = await prisma.policy.findMany({
      where: { ownerId: session.user.id },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        name: true,
        isActive: true,
        scope: true,
        trigger: true,
        action: true,
        threshold: true,
        keywords: true,
        agentId: true,
        createdAt: true,
        _count: { select: { events: true } },
      },
    })

    return NextResponse.json({ policies })
  } catch (err: any) {
    console.error('[GET /api/governance/policies]', err)
    return errRes(err.message ?? 'Internal error', 'INTERNAL_ERROR', 500)
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) return errRes('Authentication required', 'UNAUTHORIZED', 401)

    const rawBody = await req.json()
    const parsed = CreatePolicyBody.safeParse(rawBody)
    if (!parsed.success) {
      return errRes(parsed.error.issues[0].message, 'VALIDATION_ERROR', 400)
    }
    const body = parsed.data

    // Verify agent belongs to user if specified
    if (body.agentId) {
      const agent = await prisma.agent.findFirst({
        where: { id: body.agentId, ownerId: session.user.id },
      })
      if (!agent) return errRes('Agent not found or not owned by you', 'AGENT_NOT_FOUND', 404)
    }

    const policy = await prisma.policy.create({
      data: {
        name: body.name,
        ownerId: session.user.id,
        trigger: body.trigger,
        action: body.action,
        threshold: body.threshold,
        keywords: body.keywords ?? [],
        agentId: body.agentId,
      },
    })

    return NextResponse.json({
      id: policy.id,
      name: policy.name,
      trigger: policy.trigger,
      action: policy.action,
      threshold: policy.threshold,
      keywords: policy.keywords,
      agentId: policy.agentId,
      isActive: policy.isActive,
      createdAt: policy.createdAt,
    }, { status: 201 })
  } catch (err: any) {
    console.error('[POST /api/governance/policies]', err)
    return errRes(err.message ?? 'Internal error', 'INTERNAL_ERROR', 500)
  }
}
