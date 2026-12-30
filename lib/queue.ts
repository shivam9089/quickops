export const skills = ["api", "ui", "data", "security"]

export type Agent = {
  id: string
  name: string
  skills: string[]
  capacityPoints: number
}

export type NewRequest = {
  title: string
  priority: number
  skill: string
  effortPoints: number
}

export type QueueRequest = NewRequest & {
  id: string
  createdAt: string
  agentId: string | null
  reason: "no_matching_skill" | "no_capacity" | null
}

export function validateRequest(input: unknown): NewRequest | string {
  if (!input || typeof input !== "object") return "Enter request details."
  const { title: rawTitle, priority, skill, effortPoints } = input as Partial<NewRequest>
  const title = typeof rawTitle === "string" ? rawTitle.trim() : ""
  if (title.length < 3 || title.length > 120)
    return "Use 3 to 120 characters for the title."
  if (typeof priority !== "number" || ![1, 2, 3].includes(priority))
    return "Choose priority 1, 2 or 3."
  if (typeof skill !== "string" || !skills.includes(skill))
    return "Choose API, UI, data or security."
  if (typeof effortPoints !== "number" || !Number.isInteger(effortPoints) || effortPoints < 1 || effortPoints > 5)
    return "Effort must be a whole number from 1 to 5."
  return { title, priority, skill, effortPoints }
}

export function assignRequests(agents: Agent[], requests: QueueRequest[]): QueueRequest[] {
  const available = agents.map(agent => ({ ...agent, remaining: agent.capacityPoints }))
  const pending: QueueRequest[] = []

  for (const request of requests) {
    if (!request.agentId) {
      pending.push(request)
      continue
    }
    const owner = available.find(agent => agent.id === request.agentId)
    if (owner) owner.remaining -= request.effortPoints
  }

  pending.sort((a, b) =>
    a.priority - b.priority ||
    Date.parse(a.createdAt) - Date.parse(b.createdAt) ||
    a.id.localeCompare(b.id)
  )

  return pending.map(request => {
    const matches = available.filter(agent => agent.skills.includes(request.skill))
    if (!matches.length) return { ...request, reason: "no_matching_skill" }

    matches.sort((a, b) => b.remaining - a.remaining || a.id.localeCompare(b.id))
    const best = matches[0]
    if (best.remaining < request.effortPoints) return { ...request, reason: "no_capacity" }

    best.remaining -= request.effortPoints
    return { ...request, agentId: best.id, reason: null }
  })
}
