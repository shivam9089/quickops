import { agents, listRequests } from "../lib/db"
import Queue from "./queue"

export const dynamic = "force-dynamic"

export default function Page() {
  return <Queue agents={agents} requests={listRequests()} />
}
