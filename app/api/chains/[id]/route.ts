import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import prisma from '@/lib/prisma'
import { runChain } from '@/lib/anthropic'

const RunChainBody = z.object({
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
    const chain = await prisma.chain.findUnique({
      where: { id },
      include: {
        steps: {
          include: { agent: { select: { id: true, name: true, description: true, category: true } } },
          orderBy: { stepOrder: 'asc' },
        },
        runs: {
          orderBy: { createdAt: 'desc' },
          take: 5,
          select: {
            id: true,
            input: true,
            output: true,
            totalCost: true,
            totalMs: true,
            success: true,
            createdAt: true,
          },
        },
      },
    })

    if (!chain) return errRes('Chain not found', 'NOT_FOUND', 404)

    return NextResponse.json({
      id: chain.id,
      name: chain.name,
      description: chain.description,
      category: chain.category,
      isPublic: chain.isPublic,
      totalRuns: chain.totalRuns,
      steps: chain.steps.map(s => ({
        stepOrder: s.stepOrder,
        agentId: s.agentId,
        agentName: s.agent.name,
        agentDescription: s.agent.description,
        agentCategory: s.agent.category,
        instruction: s.instruction,
      })),
      recentRuns: chain.runs,
      createdAt: chain.createdAt,
    })
  } catch (err: any) {
    console.error('[GET /api/chains/[id]]', err)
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
    const parsed = RunChainBody.safeParse(rawBody)
    if (!parsed.success) {
      return errRes(parsed.error.issues[0].message, 'VALIDATION_ERROR', 400)
    }

    const chain = await prisma.chain.findUnique({ where: { id } })
    if (!chain) return errRes('Chain not found', 'NOT_FOUND', 404)

    const result = await runChain(id, parsed.data.message, 'anonymous', 'API')

    return NextResponse.json({
      output: result.output,
      steps: result.steps.map((s: any) => ({
        stepOrder: s.stepOrder,
        agentName: s.agentName,
        output: s.output,
        tokensUsed: s.tokensUsed,
        costUsd: s.costUsd,
        durationMs: s.durationMs,
      })),
      totalCost: result.totalCost,
      totalMs: result.totalMs,
    })
  } catch (err: any) {
    console.error('[POST /api/chains/[id]]', err)
    return errRes(err.message ?? 'Internal error', 'INTERNAL_ERROR', 500)
  }
}
