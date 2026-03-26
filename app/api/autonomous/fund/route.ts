import { NextResponse } from 'next/server'
import { z } from 'zod'
import prisma from '@/lib/prisma'

const fundSchema = z.object({
  amount: z.number().min(1).max(1000),
})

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
    const parsed = fundSchema.safeParse(body)

    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Amount must be between 1 and 1000', code: 'VALIDATION_ERROR' },
        { status: 400 }
      )
    }

    const { amount } = parsed.data

    const account = await prisma.autonomousAccount.findUnique({
      where: { apiKey },
    })

    if (!account) {
      return NextResponse.json(
        { error: 'Account not found', code: 'NOT_FOUND' },
        { status: 404 }
      )
    }

    const platformFee = amount * 0.15
    const credited = amount * 0.85

    const updatedAccount = await prisma.autonomousAccount.update({
      where: { id: account.id },
      data: {
        creditBalance: { increment: credited },
        totalDeposited: { increment: amount },
      },
    })

    await prisma.cryptoTransaction.create({
      data: {
        accountId: account.id,
        type: 'DEPOSIT',
        amountUsdc: amount,
        status: 'CONFIRMED',
        confirmedAt: new Date(),
      },
    })

    return NextResponse.json({
      creditBalance: updatedAccount.creditBalance,
      funded: amount,
      platformFee,
      message: 'Credits added (mock)',
    })
  } catch (error) {
    console.error('Fund error:', error)
    return NextResponse.json(
      { error: 'Internal server error', code: 'INTERNAL_ERROR' },
      { status: 500 }
    )
  }
}
