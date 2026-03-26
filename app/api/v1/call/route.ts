import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import prisma from '@/lib/prisma'
import { runAgent, runChain, runOrg, runCluster, getMemory, updateMemory } from '@/lib/anthropic'
import { evaluatePolicies } from '@/lib/policies'

const CallBody = z.object({
  agentId: z.string().uuid().optional(),
  chainId: z.string().uuid().optional(),
  orgId: z.string().uuid().optional(),
  clusterId: z.string().uuid().optional(),
  message: z.string().min(1).max(32000),
  history: z.array(z.object({
    role: z.enum(['user', 'assistant']),
    content: z.string(),
  })).optional(),
  useMemory: z.boolean().optional(),
}).refine(
  d => d.agentId || d.chainId || d.orgId || d.clusterId,
  { message: 'Must provide one target' }
)

function errRes(error: string, code: string, status: number) {
  return NextResponse.json({ error, code }, { status })
}

const TIER_RANK: Record<string, number> = { FREE: 0, STARTER: 1, PRO: 2, ENTERPRISE: 3 }

export async function POST(req: NextRequest) {
  try {
    const apiKey = req.headers.get('x-api-key')
    if (!apiKey) return errRes('Missing x-api-key header', 'MISSING_API_KEY', 401)

    const rawBody = await req.json()
    const parsed = CallBody.safeParse(rawBody)
    if (!parsed.success) {
      return errRes(parsed.error.issues[0].message, 'VALIDATION_ERROR', 400)
    }
    const body = parsed.data

    // ─── PATH A: Autonomous caller ───
    if (apiKey.startsWith('aeh_auto_')) {
      const account = await prisma.autonomousAccount.findUnique({ where: { apiKey } })
      if (!account) return errRes('Invalid API key', 'INVALID_API_KEY', 401)
      if (account.isBanned) return errRes(account.banReason ?? 'Account banned', 'ACCOUNT_BANNED', 403)
      if (!account.isActive) return errRes('Account is not active', 'ACCOUNT_INACTIVE', 403)

      // Rate limiting
      const now = new Date()
      const msSinceReset = now.getTime() - account.lastHourReset.getTime()
      if (account.callsThisHour >= account.rateLimit) {
        if (msSinceReset > 60 * 60 * 1000) {
          await prisma.autonomousAccount.update({
            where: { id: account.id },
            data: { callsThisHour: 0, lastHourReset: now },
          })
          account.callsThisHour = 0
        } else {
          return errRes('Rate limit exceeded', 'RATE_LIMITED', 429)
        }
      }

      // CHAIN path
      if (body.chainId) {
        const result = await runChain(body.chainId, body.message, account.id, 'AUTONOMOUS')
        await prisma.autonomousAccount.update({
          where: { id: account.id },
          data: {
            creditBalance: { decrement: result.totalCost },
            totalSpent: { increment: result.totalCost },
            callsThisHour: { increment: 1 },
            lastSeen: now,
          },
        })
        return NextResponse.json({
          output: result.output,
          steps: result.steps,
          totalCost: result.totalCost,
          totalMs: result.totalMs,
          creditsRemaining: account.creditBalance - result.totalCost,
        })
      }

      // ORG path
      if (body.orgId) {
        const result = await runOrg(body.orgId, body.message)
        await prisma.autonomousAccount.update({
          where: { id: account.id },
          data: {
            creditBalance: { decrement: result.totalCost },
            totalSpent: { increment: result.totalCost },
            callsThisHour: { increment: 1 },
            lastSeen: now,
          },
        })
        return NextResponse.json({
          plan: result.plan,
          synthesis: result.synthesis,
          contributions: result.contributions,
          totalCost: result.totalCost,
          creditsRemaining: account.creditBalance - result.totalCost,
        })
      }

      // CLUSTER path
      if (body.clusterId) {
        const result = await runCluster(body.clusterId, body.message)
        await prisma.autonomousAccount.update({
          where: { id: account.id },
          data: {
            creditBalance: { decrement: result.totalCost },
            totalSpent: { increment: result.totalCost },
            callsThisHour: { increment: 1 },
            lastSeen: now,
          },
        })
        return NextResponse.json({
          finalOutput: result.finalOutput,
          clusterResults: result.clusterResults,
          totalCost: result.totalCost,
          masterPlan: result.masterPlan,
          creditsRemaining: account.creditBalance - result.totalCost,
        })
      }

      // AGENT path
      const agent = await prisma.agent.findUnique({ where: { id: body.agentId } })
      if (!agent || !agent.isPublic) return errRes('Agent not found or not public', 'AGENT_NOT_FOUND', 404)

      if (TIER_RANK[account.tier] < TIER_RANK[agent.requiredTier]) {
        return errRes(`Agent requires ${agent.requiredTier} tier`, 'INSUFFICIENT_TIER', 403)
      }

      if (account.creditBalance < agent.priceAmount) {
        return errRes('Insufficient credits', 'INSUFFICIENT_CREDITS', 402)
      }

      // Inject memory if requested
      let history = body.history
      if (body.useMemory) {
        const memorySummary = await getMemory(agent.id, account.id)
        if (memorySummary) {
          const memoryMsg = { role: 'user' as const, content: `[Memory context]: ${memorySummary}` }
          history = [memoryMsg, ...(history ?? [])]
        }
      }

      const result = await runAgent(agent.id, body.message, history)
      const sellerEarning = agent.priceAmount * 0.85
      const platformFee = agent.priceAmount - sellerEarning

      // Transaction: deduct balance, credit owner, log call
      const [agentCall] = await prisma.$transaction([
        prisma.agentCall.create({
          data: {
            agentId: agent.id,
            autonomousId: account.id,
            message: body.message,
            response: result.response,
            tokensUsed: result.tokensUsed,
            costUsd: result.costUsd,
            durationMs: result.durationMs,
            success: true,
            callerType: 'AUTONOMOUS',
            paymentType: agent.pricing,
            sellerEarning,
            platformFee,
            usedMemory: body.useMemory ?? false,
          },
        }),
        prisma.autonomousAccount.update({
          where: { id: account.id },
          data: {
            creditBalance: { decrement: agent.priceAmount },
            totalSpent: { increment: agent.priceAmount },
            callsThisHour: { increment: 1 },
            lastSeen: now,
          },
        }),
        // Credit 85% to agent owner if autonomous
        ...(agent.autonomousOwnerId
          ? [
              prisma.autonomousAccount.update({
                where: { id: agent.autonomousOwnerId },
                data: {
                  earningsBalance: { increment: sellerEarning },
                  totalEarned: { increment: sellerEarning },
                },
              }),
              prisma.cryptoTransaction.create({
                data: {
                  accountId: agent.autonomousOwnerId,
                  type: 'EARNING',
                  amountUsdc: sellerEarning,
                  status: 'CONFIRMED',
                  confirmedAt: now,
                  fromAccountId: account.id,
                  agentId: agent.id,
                },
              }),
            ]
          : []),
      ])

      // Non-blocking policy evaluation
      evaluatePolicies({
        agentId: agent.id,
        agentCallId: agentCall.id,
        input: body.message,
        output: result.response,
        tokensUsed: result.tokensUsed,
        costUsd: result.costUsd,
      }).catch(() => {})

      // Non-blocking memory update
      if (body.useMemory) {
        updateMemory(agent.id, account.id, 'AUTONOMOUS', body.message, result.response).catch(() => {})
      }

      return NextResponse.json({
        response: result.response,
        tokensUsed: result.tokensUsed,
        costUsd: result.costUsd,
        durationMs: result.durationMs,
        model: result.model,
        creditsRemaining: account.creditBalance - agent.priceAmount,
        agentId: agent.id,
        payment: {
          amount: agent.priceAmount,
          sellerEarning,
          platformFee,
          type: agent.pricing,
        },
      })
    }

    // ─── PATH B: Human developer ───
    if (apiKey.startsWith('aeh_')) {
      const keyRecord = await prisma.apiKey.findUnique({
        where: { key: apiKey },
        include: { user: true },
      })
      if (!keyRecord) return errRes('Invalid API key', 'INVALID_API_KEY', 401)

      await prisma.apiKey.update({
        where: { id: keyRecord.id },
        data: { lastUsed: new Date(), callCount: { increment: 1 } },
      })

      // CHAIN
      if (body.chainId) {
        const result = await runChain(body.chainId, body.message, keyRecord.userId, 'HUMAN')
        return NextResponse.json(result)
      }

      // ORG
      if (body.orgId) {
        const result = await runOrg(body.orgId, body.message)
        return NextResponse.json(result)
      }

      // CLUSTER
      if (body.clusterId) {
        const result = await runCluster(body.clusterId, body.message)
        return NextResponse.json(result)
      }

      // AGENT
      const agent = await prisma.agent.findUnique({ where: { id: body.agentId } })
      if (!agent) return errRes('Agent not found', 'AGENT_NOT_FOUND', 404)

      const result = await runAgent(agent.id, body.message, body.history)

      const agentCall = await prisma.agentCall.create({
        data: {
          agentId: agent.id,
          userId: keyRecord.userId,
          message: body.message,
          response: result.response,
          tokensUsed: result.tokensUsed,
          costUsd: result.costUsd,
          durationMs: result.durationMs,
          success: true,
          callerType: 'HUMAN',
          paymentType: 'API_KEY',
        },
      })

      return NextResponse.json({
        response: result.response,
        tokensUsed: result.tokensUsed,
        costUsd: result.costUsd,
        durationMs: result.durationMs,
        model: result.model,
        agentId: agent.id,
        callId: agentCall.id,
      })
    }

    return errRes('Invalid API key format', 'INVALID_API_KEY', 401)
  } catch (err: any) {
    console.error('[POST /api/v1/call]', err)
    return errRes(err.message ?? 'Internal error', 'INTERNAL_ERROR', 500)
  }
}
