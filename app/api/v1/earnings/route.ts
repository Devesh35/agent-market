import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/prisma'

function errRes(error: string, code: string, status: number) {
  return NextResponse.json({ error, code }, { status })
}

export async function GET(req: NextRequest) {
  try {
    const apiKey = req.headers.get('x-api-key')
    if (!apiKey?.startsWith('aeh_auto_')) {
      return errRes('Requires autonomous API key (aeh_auto_)', 'INVALID_API_KEY', 401)
    }

    const account = await prisma.autonomousAccount.findUnique({ where: { apiKey } })
    if (!account) return errRes('Invalid API key', 'INVALID_API_KEY', 401)

    const recentEarnings = await prisma.cryptoTransaction.findMany({
      where: {
        accountId: account.id,
        type: 'EARNING',
      },
      orderBy: { createdAt: 'desc' },
      take: 10,
      select: {
        id: true,
        amountUsdc: true,
        status: true,
        agentId: true,
        fromAccountId: true,
        confirmedAt: true,
        createdAt: true,
      },
    })

    return NextResponse.json({
      earningsBalance: account.earningsBalance,
      totalEarned: account.totalEarned,
      totalWithdrawn: account.totalWithdrawn,
      recentEarnings,
    })
  } catch (err: any) {
    console.error('[GET /api/v1/earnings]', err)
    return errRes(err.message ?? 'Internal error', 'INTERNAL_ERROR', 500)
  }
}
