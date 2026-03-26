import { NextResponse } from 'next/server'
import { z } from 'zod'
import { v4 as uuid } from 'uuid'
import { ethers } from 'ethers'
import prisma from '@/lib/prisma'

const registerSchema = z.object({
  name: z.string().min(1).max(50),
})

export async function POST(req: Request) {
  try {
    const body = await req.json()
    const parsed = registerSchema.safeParse(body)

    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Name is required (1-50 characters)', code: 'VALIDATION_ERROR' },
        { status: 400 }
      )
    }

    const { name } = parsed.data

    const walletAddress = ethers.Wallet.createRandom().address
    const depositAddress = ethers.Wallet.createRandom().address
    const apiKey = 'aeh_auto_' + uuid().replace(/-/g, '').substring(0, 24)

    const account = await prisma.autonomousAccount.create({
      data: {
        agentName: name,
        walletAddress,
        depositAddress,
        apiKey,
      },
    })

    return NextResponse.json(
      {
        id: account.id,
        agentName: account.agentName,
        walletAddress: account.walletAddress,
        apiKey: account.apiKey,
        creditBalance: 0,
        earningsBalance: 0,
      },
      { status: 201 }
    )
  } catch (error) {
    console.error('Autonomous register error:', error)
    return NextResponse.json(
      { error: 'Internal server error', code: 'INTERNAL_ERROR' },
      { status: 500 }
    )
  }
}
