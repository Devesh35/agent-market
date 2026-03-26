import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { getServerSession } from 'next-auth'
import prisma from '@/lib/prisma'
import { authOptions } from '@/lib/auth'
import { Category } from '@/app/generated/prisma'

const CreateChainBody = z.object({
  name: z.string().min(1).max(200),
  description: z.string().min(1).max(2000),
  category: z.nativeEnum(Category).optional(),
  steps: z.array(z.object({
    agentId: z.string().uuid(),
    instruction: z.string().min(1),
    stepOrder: z.number().int().min(0),
  })).min(1),
})

function errRes(error: string, code: string, status: number) {
  return NextResponse.json({ error, code }, { status })
}

export async function GET() {
  try {
    const chains = await prisma.chain.findMany({
      where: { isPublic: true },
      include: {
        steps: {
          include: { agent: { select: { id: true, name: true, category: true } } },
          orderBy: { stepOrder: 'asc' },
        },
      },
      orderBy: { totalRuns: 'desc' },
      take: 50,
    })

    const result = chains.map(c => ({
      id: c.id,
      name: c.name,
      description: c.description,
      category: c.category,
      isPublic: c.isPublic,
      totalRuns: c.totalRuns,
      stepCount: c.steps.length,
      agents: c.steps.map(s => ({ name: s.agent.name, role: s.instruction.substring(0, 100) })),
      createdAt: c.createdAt,
    }))

    return NextResponse.json({ chains: result })
  } catch (err: any) {
    console.error('[GET /api/chains]', err)
    return errRes(err.message ?? 'Internal error', 'INTERNAL_ERROR', 500)
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) return errRes('Authentication required', 'UNAUTHORIZED', 401)

    const rawBody = await req.json()
    const parsed = CreateChainBody.safeParse(rawBody)
    if (!parsed.success) {
      return errRes(parsed.error.issues[0].message, 'VALIDATION_ERROR', 400)
    }
    const body = parsed.data

    // Verify all agents exist
    const agentIds = body.steps.map(s => s.agentId)
    const agents = await prisma.agent.findMany({ where: { id: { in: agentIds } } })
    if (agents.length !== new Set(agentIds).size) {
      return errRes('One or more agents not found', 'AGENT_NOT_FOUND', 404)
    }

    const chain = await prisma.chain.create({
      data: {
        name: body.name,
        description: body.description,
        category: body.category ?? 'OPERATIONS',
        ownerId: session.user.id,
        steps: {
          create: body.steps.map(s => ({
            agentId: s.agentId,
            instruction: s.instruction,
            stepOrder: s.stepOrder,
          })),
        },
      },
      include: {
        steps: {
          include: { agent: { select: { id: true, name: true } } },
          orderBy: { stepOrder: 'asc' },
        },
      },
    })

    return NextResponse.json({
      id: chain.id,
      name: chain.name,
      description: chain.description,
      category: chain.category,
      steps: chain.steps.map(s => ({
        stepOrder: s.stepOrder,
        agentId: s.agentId,
        agentName: s.agent.name,
        instruction: s.instruction,
      })),
      createdAt: chain.createdAt,
    }, { status: 201 })
  } catch (err: any) {
    console.error('[POST /api/chains]', err)
    return errRes(err.message ?? 'Internal error', 'INTERNAL_ERROR', 500)
  }
}
