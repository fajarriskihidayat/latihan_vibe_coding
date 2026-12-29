import { drizzle } from 'drizzle-orm/mysql2'
import mysql from 'mysql2/promise'
import * as schema from './schema.js'

const databaseUrl = process.env.DATABASE_URL

export const pool = mysql.createPool(databaseUrl ?? '')

export const db = drizzle(pool, { schema, mode: 'default' })

export async function checkDatabaseConnection(): Promise<{
  connected: boolean
  error?: string
}> {
  if (!databaseUrl) {
    return {
      connected: false,
      error: 'DATABASE_URL is not configured',
    }
  }

  try {
    await pool.query('SELECT 1')
    return { connected: true }
  } catch (err) {
    return {
      connected: false,
      error: err instanceof Error ? err.message : 'Unknown database error',
    }
  }
}
