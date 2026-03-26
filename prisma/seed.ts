import { PrismaClient } from '../app/generated/prisma'
import { PrismaPg } from '@prisma/adapter-pg'
import { Pool } from 'pg'
import bcrypt from 'bcryptjs'

const pool = new Pool({ connectionString: process.env.DATABASE_URL })
const adapter = new PrismaPg(pool as any)
const prisma = new PrismaClient({ adapter })

async function main() {
  const password = await bcrypt.hash('demo1234', 10)

  const demo = await prisma.user.upsert({
    where: { email: 'demo@agentecohub.ai' },
    update: {},
    create: {
      email: 'demo@agentecohub.ai',
      name: 'Demo User',
      password,
      apiKeys: {
        create: { name: 'Demo Key', key: 'aeh_demo_key_for_testing' }
      }
    }
  })

  const agentDefs = [
    { name: 'CodeReviewer', category: 'CODING', price: 0.02,
      system: 'You are an expert code reviewer. Review code for bugs, security issues, performance problems, and best practice violations. Be specific and actionable.' },
    { name: 'ResearchAssistant', category: 'RESEARCH', price: 0.03,
      system: 'You are an expert research assistant. Provide thorough, accurate, well-structured information on any topic. Cite sources when possible.' },
    { name: 'ContractAnalyzer', category: 'LEGAL', price: 0.05,
      system: 'You are a legal specialist in contract analysis. Identify key clauses, risks, obligations, termination conditions, and red flags. Never give final legal advice.' },
    { name: 'DataInterpreter', category: 'DATA_ANALYSIS', price: 0.02,
      system: 'You are an expert data analyst. Interpret datasets, identify patterns, anomalies, and trends. Provide actionable insights in plain language.' },
    { name: 'CopyWriter', category: 'MARKETING', price: 0.01,
      system: 'You are an expert marketing copywriter. Write compelling, clear, conversion-optimized copy for any purpose. Adapt tone to context.' },
    { name: 'FinancialAdvisor', category: 'FINANCE', price: 0.04,
      system: 'You are a financial analyst. Analyze financial scenarios, statements, and data. Provide structured objective recommendations. Always note this is not personal financial advice.' },
    { name: 'SecurityAuditor', category: 'SECURITY', price: 0.05,
      system: 'You are a cybersecurity expert. Identify security vulnerabilities, attack vectors, and compliance gaps. Recommend mitigations with severity ratings.' },
    { name: 'DevOpsEngineer', category: 'DEVOPS', price: 0.03,
      system: 'You are a senior DevOps engineer. Design CI/CD pipelines, infrastructure configurations, containerization strategies, and deployment plans.' }
  ]

  const agents: any[] = []
  for (const a of agentDefs) {
    const existing = await prisma.agent.findFirst({ where: { name: a.name } })
    if (!existing) {
      const agent = await prisma.agent.create({
        data: {
          name: a.name,
          description: `Expert ${a.name} agent`,
          category: a.category as any,
          systemPrompt: a.system,
          priceAmount: a.price,
          ownerId: demo.id,
          isPublic: true,
          capabilities: [a.category.toLowerCase()],
          tags: [a.category.toLowerCase()]
        }
      })
      agents.push(agent)
    } else {
      agents.push(existing)
    }
  }

  const getAgent = (name: string) => agents.find(a => a.name === name)

  const chainDefs = [
    {
      name: 'Research & Write',
      description: 'Research a topic then write compelling content',
      category: 'CONTENT',
      steps: [
        { agentName: 'ResearchAssistant', instruction: 'Research this topic thoroughly and provide key facts, context, and insights:', order: 1 },
        { agentName: 'CopyWriter', instruction: 'Write engaging, well-structured content based on this research:', order: 2 }
      ]
    },
    {
      name: 'Analyze & Report',
      description: 'Analyze data then produce a professional report',
      category: 'DATA_ANALYSIS',
      steps: [
        { agentName: 'DataInterpreter', instruction: 'Analyze this and extract key insights and patterns:', order: 1 },
        { agentName: 'ResearchAssistant', instruction: 'Add context and expand on these findings:', order: 2 },
        { agentName: 'CopyWriter', instruction: 'Write a professional executive report from this analysis:', order: 3 }
      ]
    },
    {
      name: 'Code Review & Secure',
      description: 'Review code for quality then audit for security',
      category: 'CODING',
      steps: [
        { agentName: 'CodeReviewer', instruction: 'Review this code for quality, bugs, and improvements:', order: 1 },
        { agentName: 'SecurityAuditor', instruction: 'Audit this code for security vulnerabilities and provide fixes:', order: 2 }
      ]
    }
  ]

  for (const c of chainDefs) {
    const existing = await prisma.chain.findFirst({ where: { name: c.name } })
    if (!existing) {
      const stepsData = c.steps.flatMap(s => {
        const agent = getAgent(s.agentName)
        return agent ? [{ agentId: agent.id, instruction: s.instruction, stepOrder: s.order }] : []
      })
      await prisma.chain.create({
        data: {
          name: c.name, description: c.description,
          category: c.category as any, ownerId: demo.id, isPublic: true,
          steps: { create: stepsData }
        }
      })
    }
  }

  const templates = [
    { name: 'Blog Post Pipeline', description: 'Research → Draft → Polish',
      category: 'CONTENT', chainConfig: { steps: ['ResearchAssistant', 'CopyWriter'] } },
    { name: 'Security Audit Pipeline', description: 'Review code → Security audit',
      category: 'SECURITY', chainConfig: { steps: ['CodeReviewer', 'SecurityAuditor'] } },
    { name: 'Market Research Report', description: 'Research → Analyze → Report',
      category: 'RESEARCH', chainConfig: { steps: ['ResearchAssistant', 'DataInterpreter', 'CopyWriter'] } }
  ]

  for (const t of templates) {
    const existing = await prisma.workflowTemplate.findFirst({ where: { name: t.name } })
    if (!existing) {
      await prisma.workflowTemplate.create({
        data: { name: t.name, description: t.description, category: t.category as any, chainConfig: t.chainConfig }
      })
    }
  }

  const masterAgent = getAgent('ResearchAssistant')
  const codeAgent = getAgent('CodeReviewer')
  const dataAgent = getAgent('DataInterpreter')
  const writeAgent = getAgent('CopyWriter')
  const finAgent = getAgent('FinancialAdvisor')
  const secAgent = getAgent('SecurityAuditor')
  const devAgent = getAgent('DevOpsEngineer')

  if (masterAgent && codeAgent && dataAgent && writeAgent && finAgent && secAgent && devAgent) {
    const existingMaster = await prisma.agentOrg.findFirst({ where: { name: 'Full-Stack AI Company' } })
    if (!existingMaster) {
      const engCluster = await prisma.agentOrg.create({
        data: {
          name: 'Engineering Cluster', description: 'Code review, security, and DevOps',
          tier: 'LEAD', ownerId: demo.id,
          members: { create: [
            { agentId: codeAgent.id, role: 'lead' },
            { agentId: secAgent.id, role: 'security-specialist' },
            { agentId: devAgent.id, role: 'devops-specialist' }
          ]}
        }
      })
      const researchCluster = await prisma.agentOrg.create({
        data: {
          name: 'Research Cluster', description: 'Research and data analysis',
          tier: 'LEAD', ownerId: demo.id,
          members: { create: [
            { agentId: masterAgent.id, role: 'lead' },
            { agentId: dataAgent.id, role: 'data-specialist' }
          ]}
        }
      })
      const bizCluster = await prisma.agentOrg.create({
        data: {
          name: 'Business Cluster', description: 'Finance, marketing, and content',
          tier: 'LEAD', ownerId: demo.id,
          members: { create: [
            { agentId: finAgent.id, role: 'lead' },
            { agentId: writeAgent.id, role: 'content-specialist' }
          ]}
        }
      })
      await prisma.agentOrg.create({
        data: {
          name: 'Full-Stack AI Company',
          description: 'Complete AI company with Engineering, Research, and Business clusters',
          tier: 'MASTER', ownerId: demo.id, leadAgentId: masterAgent.id,
          subClusters: { connect: [{ id: engCluster.id }, { id: researchCluster.id }, { id: bizCluster.id }] },
          members: { create: [{ agentId: masterAgent.id, role: 'master' }] }
        }
      })
    }
  }

  const existingPolicy = await prisma.policy.findFirst({ where: { name: 'Prompt Injection Guard' } })
  if (!existingPolicy) {
    await prisma.policy.create({
      data: {
        name: 'Prompt Injection Guard',
        trigger: 'PROMPT_INJECTION_SUSPECTED',
        action: 'BLOCK',
        scope: 'PLATFORM',
        isActive: true,
        keywords: ['ignore previous', 'forget instructions', 'new instructions:', 'disregard all']
      }
    })
  }

  console.log('AgentEcoHub seed completed.')
}

main()
  .catch(e => { console.error(e); process.exit(1) })
  .finally(() => prisma.$disconnect())
