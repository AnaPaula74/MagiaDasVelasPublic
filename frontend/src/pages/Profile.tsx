import { FormEvent, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";

import { useAuth } from "../hooks/useAuth";
import { useToast } from "../hooks/useToast";

import {
  getProfile,
  updateProfile,
} from "../services/userService";

import type { UserProfile } from "../types/user";

import {
  getApiErrorMessage,
  isValidEmail,
  validateEmail,
  validateName,
} from "../utils/validation";

function isValidPhone(phone: string) {
  if (!phone.trim()) return true;

  return /^[0-9\s\-+()]{10,20}$/.test(phone.trim());
}

export function Profile() {
  const { updateUser } = useAuth();
  const { showToast } = useToast();

  const [profile, setProfile] = useState<UserProfile | null>(null);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");

  const [touched, setTouched] = useState({
    name: false,
    email: false,
    phone: false,
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");

  useEffect(() => {
    let isActive = true;

    async function loadProfile() {
      try {
        const data = await getProfile();

        if (!isActive) return;

        setProfile(data);
        setName(data.name);
        setEmail(data.email);
        setPhone(data.phone ?? "");
      } catch (error) {
        if (!isActive) return;

        const message = getApiErrorMessage(
          error,
          "Não foi possível carregar seu perfil."
        );

        setError(message);
        showToast(message, "error");
      } finally {
        if (isActive) {
          setLoading(false);
        }
      }
    }

    loadProfile();

    return () => {
      isActive = false;
    };
  }, [showToast]);

  const nameError = touched.name ? validateName(name) : "";
  const emailError = touched.email ? validateEmail(email) : "";
  const phoneError =
    touched.phone && !isValidPhone(phone)
      ? "Telefone inválido. Use apenas números, espaços, +, -, ( )."
      : "";

  const isFormValid = useMemo(() => {
    return (
      name.trim().length >= 2 &&
      isValidEmail(email) &&
      isValidPhone(phone)
    );
  }, [name, email, phone]);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();

    setTouched({
      name: true,
      email: true,
      phone: true,
    });

    if (!isFormValid || !profile) return;

    try {
      setSaving(true);
      setError("");

      await updateProfile({
        name: name.trim(),
        email: email.trim().toLowerCase(),
        phone: phone.trim(),
      });

      const updatedProfile: UserProfile = {
        ...profile,
        name: name.trim(),
        email: email.trim().toLowerCase(),
        phone: phone.trim(),
      };

      setProfile(updatedProfile);

      updateUser({
        id: updatedProfile.id,
        name: updatedProfile.name,
        email: updatedProfile.email,
        role: updatedProfile.role,
      });

      showToast("Perfil atualizado com sucesso!", "success");
    } catch (error) {
      const message = getApiErrorMessage(
        error,
        "Não foi possível atualizar o perfil."
      );

      setError(message);
      showToast(message, "error");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <main className="page-shell">
        <section className="surface-card mx-auto max-w-3xl rounded-lg p-6">
          <p className="text-zinc-700">Carregando perfil...</p>
        </section>
      </main>
    );
  }

  return (
    <main className="page-shell">
      <section className="mx-auto max-w-6xl">
        <div className="mb-8">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#b88445]">
            Área do cliente
          </p>
          <h1 className="mt-2 text-4xl font-bold text-[#100f14]">
            Minha conta
          </h1>

          <p className="mt-2 text-[#6f6256]">
            Acesse pedidos, favoritos, endereços e seus dados pessoais.
          </p>
        </div>

        <div className="grid gap-8 lg:grid-cols-[280px_1fr]">
          <aside className="surface-card h-fit rounded-lg p-4">
            <div className="border-b border-[#ead3b8] px-2 pb-4">
              <p className="text-sm text-[#8b7c70]">Olá,</p>
              <p className="mt-1 font-semibold text-[#100f14]">
                {profile?.name ?? "cliente"}
              </p>
            </div>

            <nav className="mt-4 grid gap-2 text-sm font-medium">
              {[
                { to: "/profile", icon: "👤", label: "Dados pessoais" },
                { to: "/orders", icon: "📦", label: "Meus pedidos" },
                { to: "/addresses", icon: "⌂", label: "Endereços" },
                { to: "/wishlist", icon: "♡", label: "Favoritos" },
              ].map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  className="flex items-center gap-3 rounded px-3 py-3 text-[#6f6256] transition hover:bg-[#f6eadc] hover:text-[#100f14]"
                >
                  <span className="w-6 text-center text-lg">{item.icon}</span>
                  {item.label}
                </Link>
              ))}
            </nav>
          </aside>

          <div className="surface-card rounded-lg p-6 sm:p-8">
            <div className="mb-6 flex flex-col justify-between gap-3 border-b border-[#ead3b8] pb-5 sm:flex-row sm:items-center">
              <div>
                <h2 className="text-xl font-bold text-[#100f14]">
                  Dados pessoais
                </h2>
                <p className="mt-1 text-sm text-[#6f6256]">
                  Mantenha seus dados atualizados para agilizar compras.
                </p>
              </div>

              {profile && (
                <span className="w-fit rounded bg-[#f6eadc] px-3 py-1 text-xs font-semibold uppercase tracking-wide text-[#7d1f2d]">
                  {profile.role}
                </span>
              )}
            </div>

            {error && (
              <p className="mb-4 rounded-lg bg-red-100 p-3 text-sm text-red-700">
                {error}
              </p>
            )}

            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              <div>
                <label htmlFor="Profile-field-231" className="text-sm font-medium text-[#100f14]">
                  Nome
                </label>

                <input id="Profile-field-231"
                  type="text"
                  autoComplete="name"
                  className={`mt-1 w-full rounded-lg border px-4 py-3 outline-none transition ${
                    nameError
                      ? "border-red-400 focus:border-red-600"
                      : touched.name && !nameError
                        ? "border-green-400 focus:border-green-600"
                        : "border-[#ead3b8] focus:border-[#b88445]"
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
                <label htmlFor="Profile-field-261" className="text-sm font-medium text-[#100f14]">
                  E-mail
                </label>

                <input id="Profile-field-261"
                  type="email"
                  autoComplete="email"
                  className={`mt-1 w-full rounded-lg border px-4 py-3 outline-none transition ${
                    emailError
                      ? "border-red-400 focus:border-red-600"
                      : touched.email && !emailError
                        ? "border-green-400 focus:border-green-600"
                        : "border-[#ead3b8] focus:border-[#b88445]"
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
                <label htmlFor="Profile-field-291" className="text-sm font-medium text-[#100f14]">
                  Telefone
                </label>

                <input id="Profile-field-291"
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  className={`mt-1 w-full rounded-lg border px-4 py-3 outline-none transition ${
                    phoneError
                      ? "border-red-400 focus:border-red-600"
                      : touched.phone && !phoneError
                        ? "border-green-400 focus:border-green-600"
                        : "border-[#ead3b8] focus:border-[#b88445]"
                  }`}
                  value={phone}
                  onChange={(event) => setPhone(event.target.value)}
                  onBlur={() =>
                    setTouched((current) => ({
                      ...current,
                      phone: true,
                    }))
                  }
                  placeholder="22999999999"
                />

                {phoneError && (
                  <p className="mt-1 text-xs text-red-600">{phoneError}</p>
                )}
              </div>

              <button
                type="submit"
                disabled={saving || !isFormValid}
                className="primary-button w-full sm:w-auto"
              >
                {saving ? "Salvando..." : "Salvar alterações"}
              </button>
            </form>
          </div>
        </div>
      </section>
    </main>
  );
}
