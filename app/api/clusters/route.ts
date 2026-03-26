import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { getServerSession } from 'next-auth'
import prisma from '@/lib/prisma'
import { authOptions } from '@/lib/auth'

const DeployClusterBody = z.object({
  name: z.string().min(1).max(200),
  description: z.string().min(1).max(2000),
  subClusters: z.array(z.object({
    name: z.string().min(1),
    description: z.string().min(1),
    members: z.array(z.object({
      agentId: z.string().uuid(),
      role: z.string().min(1),
    })).min(1),
  })).min(1),
  masterAgentId: z.string().uuid(),
})

function errRes(error: string, code: string, status: number) {
  return NextResponse.json({ error, code }, { status })
}

export async function GET() {
  try {
    const clusters = await prisma.agentOrg.findMany({
      where: { tier: 'MASTER' },
      include: {
        members: {
          include: { agent: { select: { id: true, name: true, category: true } } },
        },
        subClusters: {
          include: {
            members: {
              include: { agent: { select: { id: true, name: true, category: true } } },
            },
          },
        },
      },
      orderBy: { totalRuns: 'desc' },
      take: 20,
    })

    const result = clusters.map(c => ({
      id: c.id,
      name: c.name,
      description: c.description,
      tier: c.tier,
      totalRuns: c.totalRuns,
      masterMembers: c.members.map(m => ({ role: m.role, agentName: m.agent.name })),
      subClusters: c.subClusters.map(sc => ({
        id: sc.id,
        name: sc.name,
        description: sc.description,
        tier: sc.tier,
        members: sc.members.map(m => ({ role: m.role, agentName: m.agent.name })),
      })),
      createdAt: c.createdAt,
    }))

    return NextResponse.json({ clusters: result })
  } catch (err: any) {
    console.error('[GET /api/clusters]', err)
    return errRes(err.message ?? 'Internal error', 'INTERNAL_ERROR', 500)
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    if (!session?.user?.id) return errRes('Authentication required', 'UNAUTHORIZED', 401)

    const rawBody = await req.json()
    const parsed = DeployClusterBody.safeParse(rawBody)
    if (!parsed.success) {
      return errRes(parsed.error.issues[0].message, 'VALIDATION_ERROR', 400)
    }
    const body = parsed.data

    // Verify master agent exists
    const masterAgent = await prisma.agent.findUnique({ where: { id: body.masterAgentId } })
    if (!masterAgent) return errRes('Master agent not found', 'AGENT_NOT_FOUND', 404)

    // Create master org
    const masterOrg = await prisma.agentOrg.create({
      data: {
        name: body.name,
        description: body.description,
        tier: 'MASTER',
        ownerId: session.user.id,
        leadAgentId: body.masterAgentId,
        members: {
          create: [{ agentId: body.masterAgentId, role: 'master' }],
        },
      },
    })

    // Create sub-clusters
    const subClusterResults = []
    for (const sc of body.subClusters) {
      const subCluster = await prisma.agentOrg.create({
        data: {
          name: sc.name,
          description: sc.description,
          tier: 'LEAD',
          ownerId: session.user.id,
          parentOrgId: masterOrg.id,
          members: {
            create: sc.members.map(m => ({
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
      subClusterResults.push({
        id: subCluster.id,
        name: subCluster.name,
        members: subCluster.members.map(m => ({
          agentId: m.agentId,
          agentName: m.agent.name,
          role: m.role,
        })),
      })
    }

    return NextResponse.json({
      id: masterOrg.id,
      name: masterOrg.name,
      description: masterOrg.description,
      tier: masterOrg.tier,
      masterAgentId: body.masterAgentId,
      subClusters: subClusterResults,
      createdAt: masterOrg.createdAt,
    }, { status: 201 })
  } catch (err: any) {
    console.error('[POST /api/clusters]', err)
    return errRes(err.message ?? 'Internal error', 'INTERNAL_ERROR', 500)
  }
}
