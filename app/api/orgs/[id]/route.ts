import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import prisma from '@/lib/prisma'
import { runOrg } from '@/lib/anthropic'

const RunOrgBody = z.object({
  message: z.string().min(1).max(32000),
})

function errRes(error: string, code: string, status: number) {
  return NextResponse.json({ error, code }, { status })
}

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const org = await prisma.agentOrg.findUnique({
      where: { id },
      include: {
        members: {
          include: {
            agent: {
              select: {
                id: true,
                name: true,
                description: true,
                category: true,
                trustScore: true,
                totalOps: true,
              },
            },
          },
        },
        runs: {
          orderBy: { createdAt: 'desc' },
          take: 5,
          select: {
            id: true,
            input: true,
            synthesis: true,
            totalCost: true,
            totalMs: true,
            success: true,
            createdAt: true,
          },
        },
        subClusters: {
          select: { id: true, name: true, tier: true },
        },
      },
    })

    if (!org) return errRes('Organization not found', 'NOT_FOUND', 404)

    return NextResponse.json({
      id: org.id,
      name: org.name,
      description: org.description,
      tier: org.tier,
      isPublic: org.isPublic,
      totalRuns: org.totalRuns,
      leadAgentId: org.leadAgentId,
      parentOrgId: org.parentOrgId,
      members: org.members.map(m => ({
        agentId: m.agentId,
        role: m.role,
        agent: m.agent,
      })),
      subClusters: org.subClusters,
      recentRuns: org.runs,
      createdAt: org.createdAt,
    })
  } catch (err: any) {
    console.error('[GET /api/orgs/[id]]', err)
    return errRes(err.message ?? 'Internal error', 'INTERNAL_ERROR', 500)
  }
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const rawBody = await req.json()
    const parsed = RunOrgBody.safeParse(rawBody)
    if (!parsed.success) {
      return errRes(parsed.error.issues[0].message, 'VALIDATION_ERROR', 400)
    }

    const org = await prisma.agentOrg.findUnique({ where: { id } })
    if (!org) return errRes('Organization not found', 'NOT_FOUND', 404)

    const result = await runOrg(id, parsed.data.message)

    return NextResponse.json({
      plan: result.plan,
      synthesis: result.synthesis,
      contributions: result.contributions,
      totalCost: result.totalCost,
    })
  } catch (err: any) {
    console.error('[POST /api/orgs/[id]]', err)
    return errRes(err.message ?? 'Internal error', 'INTERNAL_ERROR', 500)
  }
}
