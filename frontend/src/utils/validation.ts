export interface PasswordRules {
  minLength: boolean;
  uppercase: boolean;
  lowercase: boolean;
  number: boolean;
  symbol: boolean;
}

export function getPasswordRules(password: string): PasswordRules {
  return {
    minLength: password.length >= 8,
    uppercase: /[A-Z]/.test(password),
    lowercase: /[a-z]/.test(password),
    number: /[0-9]/.test(password),
    symbol: /[^A-Za-z0-9]/.test(password),
  };
}

export function isPasswordValid(password: string) {
  return Object.values(getPasswordRules(password)).every(Boolean);
}

export function isValidEmail(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

export function validateName(name: string) {
  if (!name.trim()) return "Nome é obrigatório.";
  if (name.trim().length < 2) return "Nome deve ter pelo menos 2 caracteres.";
  return "";
}

export function validateEmail(email: string) {
  if (!email.trim()) return "E-mail é obrigatório.";
  if (!isValidEmail(email)) return "Digite um e-mail válido.";
  return "";
}

export function validatePassword(password: string) {
  if (!password) return "Senha é obrigatória.";
  if (!isPasswordValid(password)) return "A senha ainda não atende todos os requisitos.";
  return "";
}

export function validateMinLength(value: string, field: string, min: number) {
  if (!value.trim()) return `${field} é obrigatório.`;
  if (value.trim().length < min) return `${field} deve ter pelo menos ${min} caracteres.`;
  return "";
}

export function validateMaxLength(value: string, field: string, max: number) {
  if (value.trim().length > max) return `${field} deve ter no máximo ${max} caracteres.`;
  return "";
}

export function validatePrice(value: string) {
  if (!value.trim()) return "Preço é obrigatório.";
  if (Number.isNaN(Number(value)) || Number(value) <= 0) return "Preço deve ser maior que zero.";
  return "";
}

export function validateStock(value: string) {
  if (!value.trim()) return "Estoque é obrigatório.";
  if (!Number.isInteger(Number(value)) || Number(value) < 0) {
    return "Estoque deve ser um número inteiro maior ou igual a zero.";
  }
  return "";
}

export function validateState(value: string) {
  if (!value.trim()) return "Estado é obrigatório.";
  if (!/^[A-Za-z]{2}$/.test(value.trim())) return "Estado deve ter exatamente 2 letras. Ex: RJ.";
  return "";
}

export function validateZip(value: string) {
  if (!value.trim()) return "CEP é obrigatório.";
  if (!/^\d{5}-?\d{3}$/.test(value.trim())) return "CEP inválido. Use 00000-000 ou 00000000.";
  return "";
}

export function validatePhone(phone: string) {
  if (!phone.trim()) return "";
  if (!/^[0-9\s\-+()]{10,20}$/.test(phone.trim())) {
    return "Telefone inválido. Use apenas números, espaços, +, -, ( ).";
  }
  return "";
}

export function validateImageFile(file: File | null) {
  if (!file) return "";

  const allowedTypes = ["image/jpeg", "image/png", "image/webp"];

  if (!allowedTypes.includes(file.type)) {
    return "Imagem inválida. Use JPG, PNG ou WEBP.";
  }

  if (file.size > 2 * 1024 * 1024) {
    return "Imagem muito grande. O máximo permitido é 2MB.";
  }

  return "";
}

interface ApiErrorDetail {
  field?: string | number;
  message?: string;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object";
}

function getResponseData(error: unknown) {
  if (
    isRecord(error) &&
    "response" in error &&
    isRecord(error.response) &&
    "data" in error.response &&
    isRecord(error.response.data)
  ) {
    return error.response.data;
  }

  return null;
}

export function getApiErrorMessage(error: unknown, fallback: string) {
  const data = getResponseData(error);

  if (data) {
    if (Array.isArray(data.details) && data.details.length > 0) {
      const messages = data.details
        .map((detail: ApiErrorDetail) => detail.message)
        .filter((message: unknown): message is string => Boolean(message));

      if (messages.length > 0) {
        return messages.join(" ");
      }
    }

    if (typeof data.error === "string" && data.error.trim()) {
      return data.error;
    }

    if (typeof data.message === "string" && data.message.trim()) {
      return data.message;
    }
  }

  if (isRecord(error) && "message" in error && typeof error.message === "string") {
    if (error.message === "Network Error") {
      return "Não foi possível conectar à API. Verifique sua internet ou tente novamente em alguns instantes.";
    }

    return error.message;
  }

  return fallback;
}
