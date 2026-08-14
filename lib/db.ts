import mysql from 'mysql2/promise';
import { mockQuery } from './mockDb';

let pool: mysql.Pool | null = null;
let useMock = false;

// Read DB credentials from env
const DB_HOST = process.env.DB_HOST || 'localhost';
const DB_PORT = parseInt(process.env.DB_PORT || '3306');
const DB_USER = process.env.DB_USER || 'root';
const DB_PASSWORD = process.env.DB_PASSWORD || '';
const DB_NAME = process.env.DB_NAME || 'library_past_papers';

export function getDbPool() {
  if (useMock) return null;
  if (!pool) {
    try {
      pool = mysql.createPool({
        host: DB_HOST,
        port: DB_PORT,
        user: DB_USER,
        password: DB_PASSWORD,
        database: DB_NAME,
        connectionLimit: 10,
        waitForConnections: true,
        queueLimit: 0,
      });
    } catch (e) {
      console.warn('Failed to initialize database pool, falling back to Mock DB.');
      useMock = true;
      return null;
    }
  }
  return pool;
}

export async function query(sql: string, params: any[] = []): Promise<any> {
  // Check if mock is forced or pool setup failed
  if (useMock) {
    return mockQuery(sql, params);
  }

  const dbPool = getDbPool();
  if (!dbPool) {
    return mockQuery(sql, params);
  }

  try {
    const [results] = await dbPool.execute(sql, params);
    return results;
  } catch (error: any) {
    // If connection is refused, database doesn't exist, or access is denied,
    // fallback gracefully to mock DB to prevent system crash and enable testing.
    const isConnectionError = [
      'ECONNREFUSED',
      'ENOTFOUND',
      'ER_ACCESS_DENIED_ERROR',
      'ER_BAD_DB_ERROR',
      'PROTOCOL_CONNECTION_LOST'
    ].includes(error.code);

    if (isConnectionError) {
      console.warn(`Database connection error (${error.code}). Falling back to mock database:`, error.message);
      useMock = true;
      return mockQuery(sql, params);
    }
    throw error;
  }
}
