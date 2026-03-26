import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params

    const agent = await prisma.agent.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        description: true,
        capabilities: true,
        category: true,
        model: true,
        tools: true,
        pricing: true,
        priceAmount: true,
        verified: true,
        trustScore: true,
        totalOps: true,
        successRate: true,
        avgLatencyMs: true,
        tags: true,
        isPublic: true,
        requiredTier: true,
        ownerId: true,
        autonomousOwnerId: true,
        createdAt: true,
        updatedAt: true,
        // systemPrompt is NEVER included
      },
    })

    if (!agent) {
      return NextResponse.json(
        { error: 'Agent not found', code: 'NOT_FOUND' },
        { status: 404 }
      )
    }

    return NextResponse.json(agent)
  } catch (error) {
    console.error('Agent GET error:', error)
    return NextResponse.json(
      { error: 'Internal server error', code: 'INTERNAL_ERROR' },
      { status: 500 }
    )
  }
}
