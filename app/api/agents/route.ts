import { agents } from "../../../lib/db"

export function GET() {
  return Response.json(agents)
}
