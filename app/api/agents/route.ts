import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { z } from 'zod'
import prisma from '@/lib/prisma'
import { authOptions } from '@/lib/auth'
import { Category, Pricing } from '@/app/generated/prisma'

const createAgentSchema = z.object({
  name: z.string().min(1).max(100),
  description: z.string().min(1).max(1000),
  capabilities: z.array(z.string()).default([]),
  category: z.nativeEnum(Category),
  model: z.string().default('claude-sonnet-4-20250514'),
  systemPrompt: z.string().min(1),
  tools: z.any().default([]),
  pricing: z.nativeEnum(Pricing).default('PER_CALL'),
  priceAmount: z.number().min(0).default(0.01),
  tags: z.array(z.string()).default([]),
  isPublic: z.boolean().default(true),
})

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url)
    const category = searchParams.get('category')

    const where: Record<string, unknown> = { isPublic: true }
    if (category) {
      where.category = category
    }

    const agents = await prisma.agent.findMany({
      where,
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
      orderBy: { createdAt: 'desc' },
    })

    return NextResponse.json(agents)
  } catch (error) {
    console.error('Agents GET error:', error)
    return NextResponse.json(
      { error: 'Internal server error', code: 'INTERNAL_ERROR' },
      { status: 500 }
    )
  }
}

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions)

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Authentication required', code: 'UNAUTHORIZED' },
        { status: 401 }
      )
    }

    const body = await req.json()
    const parsed = createAgentSchema.safeParse(body)

    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Invalid input', code: 'VALIDATION_ERROR', details: parsed.error.flatten() },
        { status: 400 }
      )
    }

    const data = parsed.data

    const agent = await prisma.agent.create({
      data: {
        name: data.name,
        description: data.description,
        capabilities: data.capabilities,
        category: data.category,
        model: data.model,
        systemPrompt: data.systemPrompt,
        tools: data.tools,
        pricing: data.pricing,
        priceAmount: data.priceAmount,
        tags: data.tags,
        isPublic: data.isPublic,
        ownerId: session.user.id,
      },
    })

    // Return agent without systemPrompt
    const { systemPrompt: _, ...agentWithoutPrompt } = agent

    return NextResponse.json(agentWithoutPrompt, { status: 201 })
  } catch (error) {
    console.error('Agent create error:', error)
    return NextResponse.json(
      { error: 'Internal server error', code: 'INTERNAL_ERROR' },
      { status: 500 }
    )
  }
}
