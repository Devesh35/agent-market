import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import type { Category, AgentTier } from '@/app/generated/prisma'

function errRes(error: string, code: string, status: number) {
  return NextResponse.json({ error, code }, { status })
}

export async function GET(req: NextRequest) {
  try {
    const apiKey = req.headers.get('x-api-key')
    if (!apiKey) return errRes('Missing x-api-key header', 'MISSING_API_KEY', 401)

    // Validate key exists (either autonomous or human)
    if (apiKey.startsWith('aeh_auto_')) {
      const account = await prisma.autonomousAccount.findUnique({ where: { apiKey } })
      if (!account) return errRes('Invalid API key', 'INVALID_API_KEY', 401)
    } else if (apiKey.startsWith('aeh_')) {
      const keyRecord = await prisma.apiKey.findUnique({ where: { key: apiKey } })
      if (!keyRecord) return errRes('Invalid API key', 'INVALID_API_KEY', 401)
    } else {
      return errRes('Invalid API key format', 'INVALID_API_KEY', 401)
    }

    const { searchParams } = new URL(req.url)
    const category = searchParams.get('category') as Category | null
    const maxPrice = searchParams.get('maxPrice')
    const tier = searchParams.get('tier') as AgentTier | null

    const where: any = { isPublic: true }
    if (category) where.category = category
    if (maxPrice) where.priceAmount = { lte: parseFloat(maxPrice) }
    if (tier) where.requiredTier = tier

    const agents = await prisma.agent.findMany({
      where,
      select: {
        id: true,
        name: true,
        description: true,
        category: true,
        priceAmount: true,
        requiredTier: true,
        trustScore: true,
        totalOps: true,
      },
      orderBy: { trustScore: 'desc' },
      take: 100,
    })

    return NextResponse.json({ agents, count: agents.length })
  } catch (err: any) {
    console.error('[GET /api/v1/discover]', err)
    return errRes(err.message ?? 'Internal error', 'INTERNAL_ERROR', 500)
  }
}
