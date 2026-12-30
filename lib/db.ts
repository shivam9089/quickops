import { DatabaseSync } from "node:sqlite"
import seed from "../seed.json" with { type: "json" }
import { assignRequests, type NewRequest, type QueueRequest } from "./queue.ts"

const insertRequest = `INSERT INTO requests (id, title, priority, createdAt, skill, effortPoints)
  VALUES (?, ?, ?, ?, ?, ?)`

let connection: DatabaseSync

function transaction<T>(db: DatabaseSync, work: () => T) {
  db.exec("BEGIN IMMEDIATE")
  try {
    const result = work()
    db.exec("COMMIT")
    return result
  } catch (error) {
    db.exec("ROLLBACK")
    throw error
  }
}

function database() {
  if (connection) return connection
  const db = new DatabaseSync(process.env.QUEUE_DB || "queue.sqlite")
  db.exec("PRAGMA busy_timeout = 5000")
  transaction(db, () => {
    db.exec(`CREATE TABLE IF NOT EXISTS requests (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      priority INTEGER NOT NULL,
      createdAt TEXT NOT NULL,
      skill TEXT NOT NULL,
      effortPoints INTEGER NOT NULL,
      agentId TEXT,
      reason TEXT
    )`)
    if (db.prepare("SELECT 1 FROM requests LIMIT 1").get()) return
    const insert = db.prepare(insertRequest)
    for (const request of seed.requests) {
      insert.run(request.id, request.title, request.priority, request.createdAt, request.skill, request.effortPoints)
    }
  })
  connection = db
  return db
}

export const agents = seed.agents

export function listRequests() {
  const rows = database().prepare("SELECT * FROM requests ORDER BY priority, createdAt, id").all() as QueueRequest[]
  return rows.map(row => ({ ...row }))
}

export function createRequest(input: NewRequest) {
  const db = database()
  return transaction(db, () => {
    const row = db.prepare("SELECT MAX(CAST(substr(id, 2) AS INTEGER)) AS last FROM requests").get()!
    const id = "R" + (Number(row.last) + 1)
    const createdAt = new Date().toISOString()
    db.prepare(insertRequest)
      .run(id, input.title, input.priority, createdAt, input.skill, input.effortPoints)
    return { ...input, id, createdAt, agentId: null, reason: null }
  })
}

export function runAssignment() {
  const db = database()
  return transaction(db, () => {
    const updates = assignRequests(agents, listRequests())
    const save = db.prepare("UPDATE requests SET agentId = ?, reason = ? WHERE id = ?")
    const unassignedIds: string[] = []
    for (const request of updates) {
      save.run(request.agentId, request.reason, request.id)
      if (!request.agentId) unassignedIds.push(request.id)
    }
    return { assignedCount: updates.length - unassignedIds.length, unassignedIds }
  })
}
