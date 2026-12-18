import { connection } from "../config/database.js";
import type { ResultSetHeader, RowDataPacket } from "mysql2";

export interface RegistrationInviteRow extends RowDataPacket {
  id: number;
  email: string;
  role: "user" | "admin" | "cashier";
  token_hash: string;
  expires_at: Date;
  used_at: Date | null;
  created_by_user_id: number | null;
  created_at: Date;
}

export default class RegistrationInviteRepository {
  async create(
    email: string,
    role: "user" | "admin" | "cashier",
    tokenHash: string,
    expiresAt: Date,
    createdByUserId: number
  ): Promise<ResultSetHeader> {
    const [result] = (await connection.query(
      `INSERT INTO registration_invites
        (email, role, token_hash, expires_at, created_by_user_id)
       VALUES (?, ?, ?, ?, ?)`,
      [email, role, tokenHash, expiresAt, createdByUserId]
    )) as [ResultSetHeader, unknown];

    return result;
  }

  async findValidByHash(tokenHash: string): Promise<RegistrationInviteRow | null> {
    const [rows] = (await connection.query(
      `SELECT *
       FROM registration_invites
       WHERE token_hash = ?
         AND used_at IS NULL
         AND expires_at > NOW()
       LIMIT 1`,
      [tokenHash]
    )) as [RegistrationInviteRow[], unknown];

    return rows[0] ?? null;
  }

  async markAsUsed(id: number): Promise<ResultSetHeader> {
    const [result] = (await connection.query(
      `UPDATE registration_invites
       SET used_at = NOW()
       WHERE id = ?`,
      [id]
    )) as [ResultSetHeader, unknown];

    return result;
  }

  async deletePendingByEmail(email: string): Promise<ResultSetHeader> {
    const [result] = (await connection.query(
      `DELETE FROM registration_invites
       WHERE email = ?
         AND used_at IS NULL`,
      [email]
    )) as [ResultSetHeader, unknown];

    return result;
  }
}
