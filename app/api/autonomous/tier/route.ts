import { NextResponse } from 'next/server'
import { z } from 'zod'
import prisma from '@/lib/prisma'
import { AgentTier } from '@/app/generated/prisma'

const TIER_PRICES: Record<string, number> = {
  STARTER: 25,
  PRO: 85,
  ENTERPRISE: 425,
}

const TIER_RATE_LIMITS: Record<string, number> = {
  FREE: 100,
  STARTER: 500,
  PRO: 5000,
  ENTERPRISE: 50000,
}

const tierSchema = z.object({
  tier: z.enum(['STARTER', 'PRO', 'ENTERPRISE']),
})

export async function GET(req: Request) {
  try {
    const apiKey = req.headers.get('x-api-key')

    if (!apiKey || !apiKey.startsWith('aeh_auto_')) {
      return NextResponse.json(
        { error: 'Valid x-api-key header required', code: 'UNAUTHORIZED' },
        { status: 401 }
      )
    }

    const account = await prisma.autonomousAccount.findUnique({
      where: { apiKey },
    })

    if (!account) {
      return NextResponse.json(
        { error: 'Account not found', code: 'NOT_FOUND' },
        { status: 404 }
      )
    }

    return NextResponse.json({
      currentTier: account.tier,
      tierExpiresAt: account.tierExpiresAt,
      rateLimit: account.rateLimit,
      availableTiers: [
        { tier: 'STARTER', price: 25, rateLimit: 500 },
        { tier: 'PRO', price: 85, rateLimit: 5000 },
        { tier: 'ENTERPRISE', price: 425, rateLimit: 50000 },
      ],
    })
  } catch (error) {
    console.error('Tier GET error:', error)
    return NextResponse.json(
      { error: 'Internal server error', code: 'INTERNAL_ERROR' },
      { status: 500 }
    )
  }
}

export async function POST(req: Request) {
  try {
    const apiKey = req.headers.get('x-api-key')

    if (!apiKey || !apiKey.startsWith('aeh_auto_')) {
      return NextResponse.json(
        { error: 'Valid x-api-key header required', code: 'UNAUTHORIZED' },
        { status: 401 }
      )
    }

    const body = await req.json()
    const parsed = tierSchema.safeParse(body)

    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Tier must be STARTER, PRO, or ENTERPRISE', code: 'VALIDATION_ERROR' },
        { status: 400 }
      )
    }

    const { tier } = parsed.data

    const account = await prisma.autonomousAccount.findUnique({
      where: { apiKey },
    })

    if (!account) {
      return NextResponse.json(
        { error: 'Account not found', code: 'NOT_FOUND' },
        { status: 404 }
      )
    }

    const price = TIER_PRICES[tier]

    if (account.creditBalance < price) {
      return NextResponse.json(
        { error: `Insufficient balance. ${tier} costs ${price} credits`, code: 'INSUFFICIENT_BALANCE' },
        { status: 400 }
      )
    }

    const expiresAt = new Date()
    expiresAt.setDate(expiresAt.getDate() + 30)

    const updatedAccount = await prisma.autonomousAccount.update({
      where: { id: account.id },
      data: {
        creditBalance: { decrement: price },
        totalSpent: { increment: price },
        tier: tier as AgentTier,
        rateLimit: TIER_RATE_LIMITS[tier],
        tierExpiresAt: expiresAt,
      },
    })

    await prisma.cryptoTransaction.create({
      data: {
        accountId: account.id,
        type: 'TIER_PAYMENT',
        amountUsdc: price,
        status: 'CONFIRMED',
        confirmedAt: new Date(),
      },
    })

    return NextResponse.json({
      tier: updatedAccount.tier,
      rateLimit: updatedAccount.rateLimit,
      tierExpiresAt: updatedAccount.tierExpiresAt,
      creditBalance: updatedAccount.creditBalance,
      charged: price,
    })
  } catch (error) {
    console.error('Tier POST error:', error)
    return NextResponse.json(
      { error: 'Internal server error', code: 'INTERNAL_ERROR' },
      { status: 500 }
    )
  }
}
