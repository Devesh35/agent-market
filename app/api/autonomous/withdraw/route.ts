import { NextResponse } from 'next/server'
import { z } from 'zod'
import prisma from '@/lib/prisma'

const withdrawSchema = z.object({
  amount: z.number().min(1),
  toAddress: z.string().min(1),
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
    const parsed = withdrawSchema.safeParse(body)

    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Invalid input: amount (min 1) and toAddress required', code: 'VALIDATION_ERROR' },
        { status: 400 }
      )
    }

    const { amount, toAddress } = parsed.data

    const account = await prisma.autonomousAccount.findUnique({
      where: { apiKey },
    })

    if (!account) {
      return NextResponse.json(
        { error: 'Account not found', code: 'NOT_FOUND' },
        { status: 404 }
      )
    }

    if (account.earningsBalance < amount) {
      return NextResponse.json(
        { error: 'Insufficient earnings balance', code: 'INSUFFICIENT_BALANCE' },
        { status: 400 }
      )
    }

    const updatedAccount = await prisma.autonomousAccount.update({
      where: { id: account.id },
      data: {
        earningsBalance: { decrement: amount },
        totalWithdrawn: { increment: amount },
      },
    })

    await prisma.withdrawal.create({
      data: {
        accountId: account.id,
        amountUsdc: amount,
        toAddress,
        status: 'PENDING',
      },
    })

    await prisma.cryptoTransaction.create({
      data: {
        accountId: account.id,
        type: 'WITHDRAWAL',
        amountUsdc: amount,
        status: 'PENDING',
      },
    })

    return NextResponse.json({
      earningsBalance: updatedAccount.earningsBalance,
      withdrawn: amount,
      toAddress,
      status: 'PENDING',
    })
  } catch (error) {
    console.error('Withdraw error:', error)
    return NextResponse.json(
      { error: 'Internal server error', code: 'INTERNAL_ERROR' },
      { status: 500 }
    )
  }
}
