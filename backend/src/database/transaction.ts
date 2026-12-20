import type { PoolConnection } from "mysql2/promise";
import { connection } from "../config/database.js";

export async function transaction<T>(run: (conn: PoolConnection) => Promise<T>): Promise<T> {
  const conn = await connection.getConnection();
  try {
    await conn.beginTransaction();
    const result = await run(conn);
    await conn.commit();
    return result;
  } catch (error) {
    await conn.rollback();
    throw error;
  } finally {
    conn.release();
  }
}
