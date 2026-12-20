import { FormEvent, useEffect, useMemo, useState } from "react";
import {
  Link,
  useNavigate,
  useSearchParams,
} from "react-router-dom";

import { PasswordChecklist } from "../components/PasswordChecklist";
import { useToast } from "../hooks/useToast";
import { resetPassword } from "../services/authService";

import {
  getApiErrorMessage,
  isPasswordValid,
  validatePassword,
} from "../utils/validation";

export function ResetPassword() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { showToast } = useToast();

  const [token, setToken] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [touched, setTouched] = useState({
    token: false,
    password: false,
    confirmPassword: false,
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const tokenFromUrl = searchParams.get("token");

    if (tokenFromUrl) {
      setToken(tokenFromUrl);
    }
  }, [searchParams]);

  const tokenError =
    touched.token && !token.trim() ? "Token é obrigatório." : "";

  const passwordError = touched.password ? validatePassword(password) : "";

  const confirmPasswordError =
    touched.confirmPassword && password !== confirmPassword
      ? "As senhas não conferem."
      : "";

  const isFormValid = useMemo(() => {
    return (
      Boolean(token.trim()) &&
      isPasswordValid(password) &&
      password === confirmPassword
    );
  }, [token, password, confirmPassword]);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();

    setTouched({
      token: true,
      password: true,
      confirmPassword: true,
    });

    if (!isFormValid) return;

    try {
      setLoading(true);
      setError("");

      const message = await resetPassword({
        token: token.trim(),
        password,
      });

      showToast(message || "Senha redefinida com sucesso!", "success");

      setTimeout(() => {
        navigate("/login");
      }, 1200);
    } catch (error) {
      const message = getApiErrorMessage(
        error,
        "Não foi possível redefinir a senha. Verifique o token."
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
          Redefinir senha
        </h1>

        <p className="mt-2 text-sm text-[#6f6256]">
          Informe o token recebido e escolha uma nova senha.
        </p>

        {error && (
          <p className="mt-4 rounded-lg bg-red-100 p-3 text-sm text-red-700">
            {error}
          </p>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
          <div>
            <label htmlFor="ResetPassword-field-121" className="text-sm font-medium text-[#070914]">
              Token
            </label>

            <input id="ResetPassword-field-121"
              type="text"
              className={`field-control ${
                tokenError
                  ? "border-red-400 focus:border-red-600"
                  : touched.token && !tokenError
                    ? "border-green-400 focus:border-green-600"
                    : "border-zinc-200 focus:border-[#c9965a]"
              }`}
              value={token}
              onChange={(event) => setToken(event.target.value)}
              onBlur={() =>
                setTouched((current) => ({
                  ...current,
                  token: true,
                }))
              }
            />

            {tokenError && (
              <p className="mt-1 text-xs text-red-600">{tokenError}</p>
            )}
          </div>

          <div>
            <label htmlFor="ResetPassword-field-150" className="text-sm font-medium text-[#070914]">
              Nova senha
            </label>

            <input id="ResetPassword-field-150"
              type="password"
              className={`field-control ${
                passwordError
                  ? "border-red-400 focus:border-red-600"
                  : touched.password && !passwordError
                    ? "border-green-400 focus:border-green-600"
                    : "border-zinc-200 focus:border-[#c9965a]"
              }`}
              value={password}
              onChange={(event) => {
                setPassword(event.target.value);
                setTouched((current) => ({
                  ...current,
                  password: true,
                }));
              }}
              onBlur={() =>
                setTouched((current) => ({
                  ...current,
                  password: true,
                }))
              }
            />

            {passwordError && (
              <p className="mt-1 text-xs text-red-600">{passwordError}</p>
            )}

            <PasswordChecklist password={password} />
          </div>

          <div>
            <label htmlFor="ResetPassword-field-187" className="text-sm font-medium text-[#070914]">
              Confirmar senha
            </label>

            <input id="ResetPassword-field-187"
              type="password"
              className={`field-control ${
                confirmPasswordError
                  ? "border-red-400 focus:border-red-600"
                  : touched.confirmPassword && !confirmPasswordError
                    ? "border-green-400 focus:border-green-600"
                    : "border-zinc-200 focus:border-[#c9965a]"
              }`}
              value={confirmPassword}
              onChange={(event) => {
                setConfirmPassword(event.target.value);
                setTouched((current) => ({
                  ...current,
                  confirmPassword: true,
                }));
              }}
              onBlur={() =>
                setTouched((current) => ({
                  ...current,
                  confirmPassword: true,
                }))
              }
            />

            {confirmPasswordError && (
              <p className="mt-1 text-xs text-red-600">
                {confirmPasswordError}
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={loading || !isFormValid}
            className="primary-button w-full"
          >
            {loading ? "Redefinindo..." : "Redefinir senha"}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-[#6f6256]">
          Voltar para{" "}
          <Link
            to="/login"
            className="font-semibold text-lunar-wine hover:underline"
          >
            login
          </Link>
        </p>
      </section>
    </main>
  );
}
