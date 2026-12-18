import { FormEvent, useMemo, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";

import { useAuth } from "../hooks/useAuth";
import { useToast } from "../hooks/useToast";

import {
  getApiErrorMessage,
  isValidEmail,
  validateEmail,
} from "../utils/validation";

export function Login() {
  const navigate = useNavigate();
  const from = useLocation().state?.from;
  const { login } = useAuth();
  const { showToast } = useToast();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [touched, setTouched] = useState({
    email: false,
    password: false,
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const emailError = touched.email ? validateEmail(email) : "";
  const passwordError =
    touched.password && !password ? "Senha é obrigatória." : "";

  const isFormValid = useMemo(() => {
    return isValidEmail(email) && Boolean(password);
  }, [email, password]);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();

    setTouched({
      email: true,
      password: true,
    });

    if (!isFormValid) return;

    try {
      setLoading(true);
      setError("");

      const loggedUser = await login({
        email: email.trim().toLowerCase(),
        password,
      });

      showToast("Login realizado com sucesso!", "success");
      navigate(
        loggedUser.role === "admin"
          ? "/admin"
          : loggedUser.role === "cashier"
            ? "/admin/pos"
            : typeof from === "string" &&
                /^\/(cart|orders|profile|wishlist|addresses|products|payment)([/?]|$)/.test(
                  from,
                )
              ? from
              : "/",
      );
    } catch (error) {
      const message = getApiErrorMessage(error, "E-mail ou senha inválidos.");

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
          Entrar na conta
        </h1>

        <p className="mt-2 text-sm text-[#6f6256]">
          Acesse sua conta para comprar, acompanhar pedidos e salvar favoritos.
        </p>

        {error && (
          <p className="mt-4 rounded-lg bg-red-100 p-3 text-sm text-red-700">
            {error}
          </p>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
          <div>
            <label
              htmlFor="Login-field-97"
              className="text-sm font-medium text-[#070914]"
            >
              E-mail
            </label>

            <input
              id="Login-field-97"
              type="email"
              className={`field-control ${
                emailError
                  ? "border-red-400 focus:border-red-600"
                  : touched.email && !emailError
                    ? "border-green-400 focus:border-green-600"
                    : "border-zinc-200 focus:border-[#c9965a]"
              }`}
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              onBlur={() =>
                setTouched((current) => ({
                  ...current,
                  email: true,
                }))
              }
            />

            {emailError && (
              <p className="mt-1 text-xs text-red-600">{emailError}</p>
            )}
          </div>

          <div>
            <label
              htmlFor="Login-field-126"
              className="text-sm font-medium text-[#070914]"
            >
              Senha
            </label>

            <input
              id="Login-field-126"
              type="password"
              className={`field-control ${
                passwordError
                  ? "border-red-400 focus:border-red-600"
                  : touched.password && !passwordError
                    ? "border-green-400 focus:border-green-600"
                    : "border-zinc-200 focus:border-[#c9965a]"
              }`}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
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
          </div>

          <div className="text-right">
            <Link
              to="/forgot-password"
              className="text-sm font-medium text-lunar-wine hover:underline"
            >
              Esqueci minha senha
            </Link>
          </div>

          <button
            type="submit"
            disabled={loading || !isFormValid}
            className="primary-button w-full"
          >
            {loading ? "Entrando..." : "Entrar"}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-[#6f6256]">
          Ainda não tem conta?{" "}
          <Link
            to="/register"
            className="font-semibold text-lunar-wine hover:underline"
          >
            Criar conta
          </Link>
        </p>
      </section>
    </main>
  );
}
