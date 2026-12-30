"use client"

import { useState, useTransition, type FormEvent } from "react"
import { useRouter } from "next/navigation"
import { skills, type Agent, type QueueRequest } from "../lib/queue"

const skillLabels: Record<string, string> = { api: "API", ui: "UI", data: "Data", security: "Security" }
const priorities = ["1 · High", "2 · Medium", "3 · Low"]

function assignmentLabel(request: QueueRequest, agents: Agent[]) {
  if (request.agentId) return agents.find(agent => agent.id === request.agentId)?.name
  if (request.reason === "no_matching_skill") return "No matching skill"
  if (request.reason === "no_capacity") return "Not enough capacity"
  return "Pending"
}

export default function Queue({ agents, requests }: { agents: Agent[], requests: QueueRequest[] }) {
  const router = useRouter()
  const [priority, setPriority] = useState("")
  const [assignmentFilter, setAssignmentFilter] = useState("")
  const [busy, startTransition] = useTransition()
  const [message, setMessage] = useState("")

  const visible = requests.filter(request => {
    if (priority && request.priority !== Number(priority)) return false
    if (assignmentFilter === "assigned") return !!request.agentId
    if (assignmentFilter === "unassigned") return !request.agentId
    return true
  })

  function save(url: string, body?: string, form?: HTMLFormElement) {
    startTransition(async () => {
      try {
        const response = await fetch(url, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body
        })
        const result = await response.json().catch(() => null)
        if (!response.ok || !result) {
          setMessage(result?.error || "Could not save changes. Reload to check the queue.")
          return
        }

        form?.reset()
        setPriority("")
        setAssignmentFilter("")
        setMessage(result.id
          ? `${result.id} added.`
          : `${result.assignedCount} newly assigned. ${result.unassignedIds.length} still unassigned.`)
        router.refresh()
      } catch {
        setMessage("Connection failed. Reload to check the queue.")
      }
    })
  }

  function addRequest(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const data = new FormData(form)
    setMessage("Adding request…")
    save("/api/requests", JSON.stringify({
      title: data.get("title"),
      priority: Number(data.get("priority")),
      skill: data.get("skill"),
      effortPoints: Number(data.get("effortPoints"))
    }), form)
  }

  function runAssignment() {
    setMessage("Assigning requests…")
    save("/api/assignment")
  }

  return (
    <main>
      <h1>Ops queue</h1>
      <form onSubmit={addRequest}>
        <label className="title">Request title
          <input name="title" required minLength={3} maxLength={120} />
        </label>
        <label>Priority
          <select name="priority" defaultValue="2">
            {priorities.map((label, i) => <option key={label} value={i + 1}>{label}</option>)}
          </select>
        </label>
        <label>Skill
          <select name="skill">
            {skills.map(skill => <option key={skill} value={skill}>{skillLabels[skill]}</option>)}
          </select>
        </label>
        <label>Effort
          <input name="effortPoints" type="number" min="1" max="5" defaultValue="1" required />
        </label>
        <button disabled={busy}>Add request</button>
      </form>
      <div className="filters">
        <label>Priority
          <select value={priority} onChange={e => setPriority(e.target.value)}>
            <option value="">All priorities</option>
            {priorities.map((label, i) => <option key={label} value={i + 1}>{label}</option>)}
          </select>
        </label>
        <label>Assignment
          <select value={assignmentFilter} onChange={e => setAssignmentFilter(e.target.value)}>
            <option value="">All requests</option>
            <option value="assigned">Assigned</option>
            <option value="unassigned">Unassigned</option>
          </select>
        </label>
        <button disabled={busy} onClick={runAssignment}>Run assignment</button>
      </div>
      <p role="status">{message || visible.length + " requests"}</p>
      <table>
        <thead><tr><th>Request</th><th>Priority</th><th>Skill</th><th>Effort</th><th>Assignment</th></tr></thead>
        <tbody>
          {visible.map(request => (
            <tr key={request.id}>
              <td><span>{request.id}</span> {request.title}</td>
              <td>{priorities[request.priority - 1]}</td>
              <td>{skillLabels[request.skill]}</td>
              <td>{request.effortPoints} pt</td>
              <td>{assignmentLabel(request, agents)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {!visible.length && <p>No requests match these filters.</p>}
    </main>
  )
}
