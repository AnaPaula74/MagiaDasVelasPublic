import winston from "winston";

function serializeError(error: Error) {
  const serialized: Record<string, unknown> = {};

  for (const key of Object.getOwnPropertyNames(error)) {
    serialized[key] = (error as unknown as Record<string, unknown>)[key];
  }

  serialized.name = error.name;
  serialized.message = error.message;

  if ("cause" in error && error.cause instanceof Error) {
    serialized.cause = serializeError(error.cause);
  }

  return serialized;
}

function serializeErrors(value: unknown): unknown {
  if (value instanceof Error) {
    return serializeError(value);
  }

  if (Array.isArray(value)) {
    return value.map(serializeErrors);
  }

  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value).map(([key, nestedValue]) => [
        key,
        serializeErrors(nestedValue),
      ])
    );
  }

  return value;
}

const errorSerializer = winston.format((info) => serializeErrors(info) as typeof info);

// configuração básica de logs
export const logger = winston.createLogger({
  level: "info",
  format: winston.format.combine(
    errorSerializer(),
    winston.format.errors({ stack: true }),
    winston.format.timestamp(),
    winston.format.json()
  ),
  transports: [
    new winston.transports.Console(),
    new winston.transports.File({ filename: "logs/error.log", level: "error" }),
    new winston.transports.File({ filename: "logs/combined.log" }),
  ],
});
