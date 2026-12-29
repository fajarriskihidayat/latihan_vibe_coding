import 'dotenv/config'
import { Elysia } from 'elysia'
import { node } from '@elysiajs/node'
import { baseRoutes } from './routes/index.js'
import { usersRoute } from './routes/users-route.js'

const port = Number(process.env.PORT) || 3000

const app = new Elysia({ adapter: node() })
  .use(baseRoutes)
  .use(usersRoute)
  .listen(port)

console.log(`Server running at http://localhost:${port}`)

export type App = typeof app
