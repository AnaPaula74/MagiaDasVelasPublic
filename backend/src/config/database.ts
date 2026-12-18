import mysql from "mysql2/promise";
import type {
  Pool,
  PoolConnection,
  PoolOptions,
} from "mysql2/promise";

import { logger } from "../utils/logger.js";
import { env, isTest } from "./env.js";

const testConnection = {
  query: async () => [[], []],

  getConnection: async () => ({
    query: async () => [[], []],
    beginTransaction: async () => {},
    commit: async () => {},
    rollback: async () => {},
    release: () => {},
  }),

  end: async () => {},
} as unknown as Pool;

const shouldUseSsl =
  env.DB_HOST.includes("aivencloud.com") ||
  env.DB_SSL === "true";

const poolConfig: PoolOptions = {
  host: env.DB_HOST,
  port: env.DB_PORT,
  user: env.DB_USER,
  password: env.DB_PASSWORD,
  database: env.DB_NAME,
  waitForConnections: true,
  connectionLimit: 10,
};

if (shouldUseSsl) {
  poolConfig.ssl = {
    rejectUnauthorized: false,
  };
}

export const connection = isTest
  ? testConnection
  : mysql.createPool(poolConfig);

export async function connectDatabase() {
  if (isTest) {
    logger.info("Banco mockado no ambiente de testes");
    return;
  }

  try {
    const conn: PoolConnection = await connection.getConnection();

    logger.info(
      `Conexão com o banco ${env.DB_NAME} estabelecida usando usuário ${env.DB_USER}`
    );

    conn.release();
  } catch (err) {
    if (
      err &&
      typeof err === "object" &&
      "code" in err &&
      err.code === "ENOTFOUND"
    ) {
      logger.error(
        "Host do banco não foi encontrado no DNS. Confira DB_HOST no ambiente de produção; use apenas o hostname informado pela Aiven, sem protocolo, porta, usuário ou caminho.",
        {
          dbHost: env.DB_HOST,
          error: err,
        }
      );
    }

    logger.error("Erro ao conectar ao banco", {
      error: err,
    });

    throw err;
  }
}
