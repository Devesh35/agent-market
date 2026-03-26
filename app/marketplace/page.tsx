import prisma from '@/lib/prisma'
import MarketplaceClient from './MarketplaceClient'

async function getAgents() {
  try {
    return await prisma.agent.findMany({
      where: { isPublic: true },
      select: {
        id: true, name: true, description: true, category: true,
        priceAmount: true, totalOps: true, successRate: true,
        verified: true, requiredTier: true, tags: true,
      },
      orderBy: { totalOps: 'desc' },
    })
  } catch {
    return []
  }
}

export default async function MarketplacePage() {
  const agents = await getAgents()
  return <MarketplaceClient agents={agents} />
}
