import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { getServerSession } from 'next-auth'
import prisma from '@/lib/prisma'
import { authOptions } from '@/lib/auth'
import { OrgTier } from '@/app/generated/prisma'

const CreateOrgBody = z.object({
  name: z.string().min(1).max(200),
  description: z.string().min(1).max(2000),
  tier: z.nativeEnum(OrgTier).optional(),
  members: z.array(z.object({
    agentId: z.string().uuid(),
    role: z.string().min(1).max(100),
  })).min(1),
})

function errRes(error: string, code: string, status: number) {
  return NextResponse.json({ error, code }, { status })
}

export async function GET() {
  try {
    const orgs = await prisma.agentOrg.findMany({
      where: { isPublic: true },
      include: {
        members: {
          include: { agent: { select: { id: true, name: true, category: true } } },
        },
      },
      orderBy: { totalRuns: 'desc' },
      take: 50,
    })

    const result = orgs.map(o => ({
      id: o.id,
      name: o.name,
      description: o.description,
      tier: o.tier,
      isPublic: o.isPublic,
      totalRuns: o.totalRuns,
      memberCount: o.members.length,
      roles: o.members.map(m => ({ role: m.role, agentName: m.agent.name })),
      createdAt: o.createdAt,
    }))

    return NextResponse.json({ orgs: result })
  } catch (err: any) {
    console.error('[GET /api/orgs]', err)
    return errRes(err.message ?? 'Internal error', 'INTERNAL_ERROR', 500)
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) return errRes('Authentication required', 'UNAUTHORIZED', 401)

    const rawBody = await req.json()
    const parsed = CreateOrgBody.safeParse(rawBody)
    if (!parsed.success) {
      return errRes(parsed.error.issues[0].message, 'VALIDATION_ERROR', 400)
    }
    const body = parsed.data

    // Verify all agents exist
    const agentIds = body.members.map(m => m.agentId)
    const agents = await prisma.agent.findMany({ where: { id: { in: agentIds } } })
    if (agents.length !== new Set(agentIds).size) {
      return errRes('One or more agents not found', 'AGENT_NOT_FOUND', 404)
    }

    const org = await prisma.agentOrg.create({
      data: {
        name: body.name,
        description: body.description,
        tier: body.tier ?? 'STANDARD',
        ownerId: session.user.id,
        members: {
          create: body.members.map(m => ({
            agentId: m.agentId,
            role: m.role,
          })),
        },
      },
      include: {
        members: {
          include: { agent: { select: { id: true, name: true } } },
        },
      },
    })

    return NextResponse.json({
      id: org.id,
      name: org.name,
      description: org.description,
      tier: org.tier,
      members: org.members.map(m => ({
        agentId: m.agentId,
        agentName: m.agent.name,
        role: m.role,
      })),
      createdAt: org.createdAt,
    }, { status: 201 })
  } catch (err: any) {
    console.error('[POST /api/orgs]', err)
    return errRes(err.message ?? 'Internal error', 'INTERNAL_ERROR', 500)
  }
}
