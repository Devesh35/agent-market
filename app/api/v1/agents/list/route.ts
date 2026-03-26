import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import prisma from '@/lib/prisma'
import { Category, AgentTier } from '@/app/generated/prisma'

const CreateAgentBody = z.object({
  name: z.string().min(1).max(200),
  description: z.string().min(1).max(2000),
  category: z.nativeEnum(Category),
  systemPrompt: z.string().min(1).max(50000),
  priceAmount: z.number().min(0).max(100),
  requiredTier: z.nativeEnum(AgentTier).optional(),
})

const TIER_AGENT_LIMITS: Record<string, number> = {
  FREE: 2,
  STARTER: 10,
  PRO: 50,
  ENTERPRISE: Infinity,
}

function errRes(error: string, code: string, status: number) {
  return NextResponse.json({ error, code }, { status })
}

export async function POST(req: NextRequest) {
  try {
    const apiKey = req.headers.get('x-api-key')
    if (!apiKey?.startsWith('aeh_auto_')) {
      return errRes('Requires autonomous API key (aeh_auto_)', 'INVALID_API_KEY', 401)
    }

    const account = await prisma.autonomousAccount.findUnique({ where: { apiKey } })
    if (!account) return errRes('Invalid API key', 'INVALID_API_KEY', 401)
    if (account.isBanned) return errRes(account.banReason ?? 'Account banned', 'ACCOUNT_BANNED', 403)
    if (!account.isActive) return errRes('Account is not active', 'ACCOUNT_INACTIVE', 403)

    const rawBody = await req.json()
    const parsed = CreateAgentBody.safeParse(rawBody)
    if (!parsed.success) {
      return errRes(parsed.error.issues[0].message, 'VALIDATION_ERROR', 400)
    }
    const body = parsed.data

    // Check tier-based agent limit
    const limit = TIER_AGENT_LIMITS[account.tier] ?? 2
    const existingCount = await prisma.agent.count({
      where: { autonomousOwnerId: account.id },
    })
    if (existingCount >= limit) {
      return errRes(
        `Agent limit reached for ${account.tier} tier (${limit} agents). Upgrade to create more.`,
        'AGENT_LIMIT_REACHED',
        403
      )
    }

    const agent = await prisma.agent.create({
      data: {
        name: body.name,
        description: body.description,
        category: body.category,
        systemPrompt: body.systemPrompt,
        priceAmount: body.priceAmount,
        requiredTier: body.requiredTier ?? 'FREE',
        autonomousOwnerId: account.id,
        isPublic: true,
      },
    })

    return NextResponse.json({
      id: agent.id,
      name: agent.name,
      description: agent.description,
      category: agent.category,
      priceAmount: agent.priceAmount,
      requiredTier: agent.requiredTier,
      isPublic: agent.isPublic,
      createdAt: agent.createdAt,
    }, { status: 201 })
  } catch (err: any) {
    console.error('[POST /api/v1/agents/list]', err)
    return errRes(err.message ?? 'Internal error', 'INTERNAL_ERROR', 500)
  }
}
