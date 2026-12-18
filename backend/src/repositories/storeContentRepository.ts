import { connection } from "../config/database.js";
import type { ResultSetHeader, RowDataPacket } from "mysql2";

export interface StoreContentRow extends RowDataPacket {
  id: number;
  hero_slides: string;
  home_section_eyebrow: string;
  home_section_title: string;
  home_section_description: string;
  updated_by_user_id: number | null;
  created_at: Date;
  updated_at: Date;
}

export interface StoreContentUpdateData {
  heroSlides: string;
  homeSectionEyebrow: string;
  homeSectionTitle: string;
  homeSectionDescription: string;
  updatedByUserId: number;
}

export default class StoreContentRepository {
  private async ensureTable() {
    await connection.query(`CREATE TABLE IF NOT EXISTS store_content (
      id INT PRIMARY KEY DEFAULT 1,
      hero_slides JSON NOT NULL,
      home_section_eyebrow VARCHAR(120) NOT NULL DEFAULT 'Seleção lunar',
      home_section_title VARCHAR(180) NOT NULL DEFAULT 'Ofertas em destaque',
      home_section_description TEXT NOT NULL,
      updated_by_user_id INT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    )`);
  }

  async get(): Promise<StoreContentRow | null> {
    await this.ensureTable();

    const [rows] = (await connection.query(
      `SELECT id,
              hero_slides,
              home_section_eyebrow,
              home_section_title,
              home_section_description,
              updated_by_user_id,
              created_at,
              updated_at
       FROM store_content
       WHERE id = 1
       LIMIT 1`
    )) as [StoreContentRow[], unknown];

    return rows[0] ?? null;
  }

  async upsert(data: StoreContentUpdateData): Promise<ResultSetHeader> {
    await this.ensureTable();

    const [result] = (await connection.query(
      `INSERT INTO store_content (
         id,
         hero_slides,
         home_section_eyebrow,
         home_section_title,
         home_section_description,
         updated_by_user_id
       )
       VALUES (1, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         hero_slides = VALUES(hero_slides),
         home_section_eyebrow = VALUES(home_section_eyebrow),
         home_section_title = VALUES(home_section_title),
         home_section_description = VALUES(home_section_description),
         updated_by_user_id = VALUES(updated_by_user_id)`,
      [
        data.heroSlides,
        data.homeSectionEyebrow,
        data.homeSectionTitle,
        data.homeSectionDescription,
        data.updatedByUserId,
      ]
    )) as [ResultSetHeader, unknown];

    return result;
  }
}
