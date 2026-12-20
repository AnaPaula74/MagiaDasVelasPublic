import { FormEvent, useState } from "react";
import { Link } from "react-router-dom";

import { useToast } from "../hooks/useToast";
import { forgotPassword } from "../services/authService";

import {
  getApiErrorMessage,
  validateEmail,
} from "../utils/validation";

export function ForgotPassword() {
  const { showToast } = useToast();

  const [email, setEmail] = useState("");
  const [emailError, setEmailError] = useState("");

  const [loading, setLoading] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");
  const [error, setError] = useState("");

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();

    const currentEmailError = validateEmail(email);
    setEmailError(currentEmailError);

    if (currentEmailError) return;

    try {
      setLoading(true);
      setError("");
      setSuccessMessage("");

      const message = await forgotPassword({
        email: email.trim().toLowerCase(),
      });

      const finalMessage =
        message ||
        "Se o e-mail existir, você receberá as instruções de recuperação.";

      setSuccessMessage(finalMessage);
      showToast(finalMessage, "success");
    } catch (error) {
      const message = getApiErrorMessage(
        error,
        "Não foi possível solicitar a recuperação de senha."
      );

      setError(message);
      showToast(message, "error");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="page-shell flex min-h-[calc(100vh-120px)] items-center justify-center">
      <section className="surface-card w-full max-w-md rounded-lg p-6 sm:p-8">
        <p className="page-eyebrow">Minha conta</p>

        <h1 className="mt-2 text-3xl font-bold text-lunar-ink">
          Recuperar senha
        </h1>

        <p className="mt-2 text-sm text-[#6f6256]">
          Informe seu e-mail para receber as instruções de redefinição.
        </p>

        {error && (
          <p className="mt-4 rounded-lg bg-red-100 p-3 text-sm text-red-700">
            {error}
          </p>
        )}

        {successMessage && (
          <p className="mt-4 rounded-lg bg-green-100 p-3 text-sm text-green-700">
            {successMessage}
          </p>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label htmlFor="ForgotPassword-field-85" className="text-sm font-medium text-[#070914]">
              E-mail
            </label>

            <input id="ForgotPassword-field-85"
              type="email"
              className={`field-control ${
                emailError
                  ? "border-red-400 focus:border-red-600"
                  : email && !emailError
                    ? "border-green-400 focus:border-green-600"
                    : "border-zinc-200 focus:border-[#c9965a]"
              }`}
              value={email}
              onChange={(event) => {
                setEmail(event.target.value);
                setEmailError("");
              }}
              required
            />

            {emailError && (
              <p className="mt-1 text-xs text-red-600">{emailError}</p>
            )}
          </div>

          <button
            type="submit"
            disabled={loading}
            className="primary-button w-full"
          >
            {loading ? "Enviando..." : "Enviar instruções"}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-[#6f6256]">
          Lembrou sua senha?{" "}
          <Link
            to="/login"
            className="font-semibold text-lunar-wine hover:underline"
          >
            Entrar
          </Link>
        </p>
      </section>
    </main>
  );
}
