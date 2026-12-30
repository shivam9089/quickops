import { createRequest, listRequests } from "../../../lib/db"
import { validateRequest } from "../../../lib/queue"

export function GET() {
  return Response.json(listRequests())
}

export async function POST(request: Request) {
  let body
  try {
    body = await request.json()
  } catch {
    return Response.json({ error: "Invalid JSON." }, { status: 400 })
  }
  const input = validateRequest(body)
  if (typeof input === "string") return Response.json({ error: input }, { status: 400 })
  return Response.json(createRequest(input), { status: 201 })
}
