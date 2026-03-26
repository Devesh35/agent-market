import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { z } from 'zod'
import { v4 as uuid } from 'uuid'
import prisma from '@/lib/prisma'
import { authOptions } from '@/lib/auth'

const createKeySchema = z.object({
  name: z.string().min(1).max(100),
})

export async function GET() {
  try {
    const session = await getServerSession(authOptions)

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Authentication required', code: 'UNAUTHORIZED' },
        { status: 401 }
      )
    }

    const keys = await prisma.apiKey.findMany({
      where: { userId: session.user.id },
      orderBy: { createdAt: 'desc' },
    })

    const maskedKeys = keys.map((key) => ({
      id: key.id,
      name: key.name,
      key: 'aeh_****' + key.key.slice(-6),
      lastUsed: key.lastUsed,
      callCount: key.callCount,
      createdAt: key.createdAt,
    }))

    return NextResponse.json(maskedKeys)
  } catch (error) {
    console.error('API keys GET error:', error)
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
    const parsed = createKeySchema.safeParse(body)

    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Name is required', code: 'VALIDATION_ERROR' },
        { status: 400 }
      )
    }

    const { name } = parsed.data
    const key = 'aeh_' + uuid()

    const apiKey = await prisma.apiKey.create({
      data: {
        key,
        name,
        userId: session.user.id,
      },
    })

    // Return the FULL key only once at creation time
    return NextResponse.json(
      {
        id: apiKey.id,
        name: apiKey.name,
        key: apiKey.key,
        createdAt: apiKey.createdAt,
      },
      { status: 201 }
    )
  } catch (error) {
    console.error('API key create error:', error)
    return NextResponse.json(
      { error: 'Internal server error', code: 'INTERNAL_ERROR' },
      { status: 500 }
    )
  }
}

export async function DELETE(req: Request) {
  try {
    const session = await getServerSession(authOptions)

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Authentication required', code: 'UNAUTHORIZED' },
        { status: 401 }
      )
    }

    const { searchParams } = new URL(req.url)
    const id = searchParams.get('id')

    if (!id) {
      return NextResponse.json(
        { error: 'Key ID required as query parameter', code: 'VALIDATION_ERROR' },
        { status: 400 }
      )
    }

    const existing = await prisma.apiKey.findUnique({ where: { id } })

    if (!existing) {
      return NextResponse.json(
        { error: 'API key not found', code: 'NOT_FOUND' },
        { status: 404 }
      )
    }

    if (existing.userId !== session.user.id) {
      return NextResponse.json(
        { error: 'Not authorized to delete this key', code: 'FORBIDDEN' },
        { status: 403 }
      )
    }

    await prisma.apiKey.delete({ where: { id } })

    return NextResponse.json({ message: 'API key deleted' })
  } catch (error) {
    console.error('API key delete error:', error)
    return NextResponse.json(
      { error: 'Internal server error', code: 'INTERNAL_ERROR' },
      { status: 500 }
    )
  }
}
