import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'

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
      id: account.id,
      agentName: account.agentName,
      creditBalance: account.creditBalance,
      earningsBalance: account.earningsBalance,
      totalSpent: account.totalSpent,
      totalEarned: account.totalEarned,
      tier: account.tier,
      callsThisHour: account.callsThisHour,
      isActive: account.isActive,
    })
  } catch (error) {
    console.error('Balance check error:', error)
    return NextResponse.json(
      { error: 'Internal server error', code: 'INTERNAL_ERROR' },
      { status: 500 }
    )
  }
}
