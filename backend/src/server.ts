import { app } from "./app.js";
import { connectDatabase } from "./config/database.js";
import { ensurePosSchema } from "./database/ensurePosSchema.js";
import { env } from "./config/env.js";
import { logger } from "./utils/logger.js";

async function startServer() {
  try {
    await connectDatabase();
    await ensurePosSchema();

    const server = app.listen(env.PORT, () => {
      logger.info(`Servidor rodando na porta ${env.PORT}`);
    });

    server.on("error", (error: NodeJS.ErrnoException) => {
      if (error.code === "EADDRINUSE") {
        logger.error(
          `Porta ${env.PORT} já está em uso. Encerre o processo antigo ou altere PORT no .env.`
        );
        process.exit(1);
      }

      logger.error("Erro no servidor HTTP", { error });
      process.exit(1);
    });
  } catch (error) {
    logger.error("Erro ao iniciar servidor", { error });
    process.exit(1);
  }
}

startServer();
