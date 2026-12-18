import { FormEvent, useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";

import { PasswordChecklist } from "../components/PasswordChecklist";
import { useAuth } from "../hooks/useAuth";
import { useToast } from "../hooks/useToast";

import {
  getApiErrorMessage,
  isPasswordValid,
  isValidEmail,
  validateEmail,
  validateName,
  validatePassword,
} from "../utils/validation";

export function Register() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { register } = useAuth();
  const { showToast } = useToast();
  const inviteToken = searchParams.get("token") ?? "";
  const invitedEmail = searchParams.get("email") ?? "";

  const [name, setName] = useState("");
  const [email, setEmail] = useState(invitedEmail);
  const [password, setPassword] = useState("");

  const [touched, setTouched] = useState({
    name: false,
    email: false,
    password: false,
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const nameError = touched.name ? validateName(name) : "";
  const emailError = touched.email ? validateEmail(email) : "";
  const passwordError = touched.password ? validatePassword(password) : "";

  const isFormValid = useMemo(() => {
    return (
      name.trim().length >= 2 &&
      isValidEmail(email) &&
      isPasswordValid(password)
    );
  }, [name, email, password]);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();

    setTouched({
      name: true,
      email: true,
      password: true,
    });

    if (!isFormValid) {
      const message =
        validateName(name) ||
        validateEmail(email) ||
        validatePassword(password) ||
        "Revise os dados informados.";

      setError(message);
      showToast(message, "error");
      return;
    }

    try {
      setLoading(true);
      setError("");

      await register({
        name: name.trim(),
        email: email.trim().toLowerCase(),
        password,
        inviteToken: inviteToken || undefined,
      });

      showToast("Conta criada com sucesso!", "success");
      navigate("/");
    } catch (error) {
      const message = getApiErrorMessage(
        error,
        "Não foi possível criar a conta. Verifique os dados."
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
          Criar conta
        </h1>

        <p className="mt-2 text-sm text-[#6f6256]">
          {inviteToken
            ? "Complete seu cadastro pelo convite recebido por e-mail."
            : "Cadastre-se para comprar, salvar favoritos e acompanhar pedidos."}
        </p>

        {error && (
          <p className="mt-4 rounded-lg bg-red-100 p-3 text-sm text-red-700">
            {error}
          </p>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
          <div>
            <label htmlFor="Register-field-119" className="text-sm font-medium text-[#070914]">
              Nome
            </label>

            <input id="Register-field-119"
              type="text"
              className={`field-control ${
                nameError
                  ? "border-red-400 focus:border-red-600"
                  : touched.name && !nameError
                    ? "border-green-400 focus:border-green-600"
                    : "border-zinc-200 focus:border-[#c9965a]"
              }`}
              value={name}
              onChange={(event) => setName(event.target.value)}
              onBlur={() =>
                setTouched((current) => ({
                  ...current,
                  name: true,
                }))
              }
            />

            {nameError && (
              <p className="mt-1 text-xs text-red-600">{nameError}</p>
            )}
          </div>

          <div>
            <label htmlFor="Register-field-148" className="text-sm font-medium text-[#070914]">
              E-mail
            </label>

            <input id="Register-field-148"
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
            <label htmlFor="Register-field-177" className="text-sm font-medium text-[#070914]">
              Senha
            </label>

            <input id="Register-field-177"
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

          <button
            type="submit"
            disabled={loading || !isFormValid}
            className="primary-button w-full"
          >
            {loading ? "Criando..." : "Criar conta"}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-[#6f6256]">
          Já tem conta?{" "}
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
