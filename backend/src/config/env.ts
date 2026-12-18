import dotenv from "dotenv";
import { z } from "zod";

dotenv.config();

const envSchema = z.object({
  NODE_ENV: z.string().default("development"),
  PORT: z.coerce.number().default(3000),

  DB_HOST: z
    .string()
    .trim()
    .min(1, "DB_HOST não configurado")
    .refine(
      (host) => !host.includes("/") && !host.includes("@"),
      "DB_HOST deve conter apenas o hostname, sem protocolo, usuário, senha ou caminho"
    )
    .default("127.0.0.1"),
  DB_PORT: z.coerce.number().default(3306),
  DB_USER: z.string().default("root"),
  DB_PASSWORD: z.string().default(""),
  DB_NAME: z.string().default("magia_das_velas"),
  DB_SSL: z.enum(["true", "false"]).default("false"),

  JWT_SECRET: z.string().min(1, "JWT_SECRET não configurado"),
  JWT_REFRESH_SECRET: z.string().min(1, "JWT_REFRESH_SECRET não configurado"),

  FRONTEND_URL: z.string().default("http://localhost:5173"),
  FRONTEND_URLS: z.string().optional(),
  APP_URL: z.string().default("http://localhost:5173"),
  API_PUBLIC_URL: z.string().url().optional(),

  SMTP_HOST: z.string().optional(),
  SMTP_PORT: z.coerce.number().optional(),
  SMTP_USER: z.string().optional(),
  SMTP_PASS: z.string().optional(),
  WEBHOOK_ORDERS_URL: z.string().url().optional(),

  MERCADO_PAGO_ACCESS_TOKEN: z.string().optional(),
  MERCADO_PAGO_WEBHOOK_SECRET: z.string().optional(),
  STORE_WHATSAPP_PHONE: z.string().optional(),
  INFINITEPAY_HANDLE: z.string().trim().optional(),
});

export const env = envSchema.parse(process.env);

export const isProduction = env.NODE_ENV === "production";
export const isTest = env.NODE_ENV === "test";
