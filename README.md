# Ops queue

Run `npm ci` and `npm run dev`, then open http://localhost:3000.

For a production build, run `npm run build` followed by `npm start`.

![Queue with the nine initial requests](queue.png)

## API

- `GET /api/agents` lists agents, skills and total capacity.
- `GET /api/requests` lists requests with their assigned agent ID or reason.
- `POST /api/requests` accepts a JSON object with title, priority, skill and effortPoints. The server sets the ID and creation time.
- `POST /api/assignment` returns the number of new assignments and the IDs still waiting.

## Design notes

Agent skills and capacity are fixed in seed.json. The app copies the initial requests into queue.sqlite on first use. A new request stays pending until someone runs assignment.

Each run subtracts existing work from each agent’s capacity. It considers pending requests by priority, then oldest first, then lowest request ID. The qualified agent with the most free capacity gets the request. The lowest agent ID breaks a tie.

The whole run uses one SQLite transaction so two coordinators cannot spend the same capacity twice. With more time, a useful addition would be a view of each agent’s remaining points.

Automated tests are not included because I ran out of time.
# quickops
