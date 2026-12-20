import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";

import { useToast } from "../hooks/useToast";
import {
  createAddress,
  deleteAddress,
  getAddresses,
  updateAddress,
} from "../services/addressService";

import type { Address } from "../types/address";

import {
  getApiErrorMessage,
  validateMinLength,
  validateState,
  validateZip,
} from "../utils/validation";

export function Addresses() {
  const { showToast } = useToast();

  const [addresses, setAddresses] = useState<Address[]>([]);
  const [editingAddress, setEditingAddress] = useState<Address | null>(null);

  const [street, setStreet] = useState("");
  const [city, setCity] = useState("");
  const [state, setState] = useState("");
  const [zip, setZip] = useState("");

  const [touched, setTouched] = useState({
    street: false,
    city: false,
    state: false,
    zip: false,
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const streetError = touched.street ? validateMinLength(street, "Rua", 5) : "";
  const cityError = touched.city ? validateMinLength(city, "Cidade", 3) : "";
  const stateError = touched.state ? validateState(state) : "";
  const zipError = touched.zip ? validateZip(zip) : "";

  const isFormValid = useMemo(() => {
    return (
      !validateMinLength(street, "Rua", 5) &&
      !validateMinLength(city, "Cidade", 3) &&
      !validateState(state) &&
      !validateZip(zip)
    );
  }, [street, city, state, zip]);

  const loadAddresses = useCallback(async () => {
    try {
      setLoading(true);
      const data = await getAddresses();
      setAddresses(data);
    } catch (error) {
      showToast(
        getApiErrorMessage(error, "Não foi possível carregar os endereços."),
        "error"
      );
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    void loadAddresses();
  }, [loadAddresses]);

  function resetForm() {
    setEditingAddress(null);
    setStreet("");
    setCity("");
    setState("");
    setZip("");
    setTouched({
      street: false,
      city: false,
      state: false,
      zip: false,
    });
  }

  function handleEdit(address: Address) {
    setEditingAddress(address);
    setStreet(address.street);
    setCity(address.city);
    setState(address.state);
    setZip(address.zip);
    setTouched({
      street: true,
      city: true,
      state: true,
      zip: true,
    });
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();

    setTouched({
      street: true,
      city: true,
      state: true,
      zip: true,
    });

    if (!isFormValid) return;

    try {
      setSaving(true);

      const payload = {
        street: street.trim(),
        city: city.trim(),
        state: state.trim().toUpperCase(),
        zip: zip.trim(),
      };

      if (editingAddress) {
        await updateAddress(editingAddress.id, payload);
        showToast("Endereço atualizado com sucesso!", "success");
      } else {
        await createAddress(payload);
        showToast("Endereço criado com sucesso!", "success");
      }

      resetForm();
      await loadAddresses();
    } catch (error) {
      showToast(
        getApiErrorMessage(error, "Não foi possível salvar o endereço."),
        "error"
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: number) {
    const confirmed = window.confirm(
      "Tem certeza que deseja remover este endereço?"
    );

    if (!confirmed) return;

    try {
      await deleteAddress(id);
      showToast("Endereço removido com sucesso!", "success");
      await loadAddresses();
    } catch (error) {
      showToast(
        getApiErrorMessage(error, "Não foi possível remover o endereço."),
        "error"
      );
    }
  }

  return (
    <main className="px-4 py-8 sm:px-6">
      <section className="mx-auto grid max-w-6xl gap-8 lg:grid-cols-[420px_1fr]">
        <div>
          <h1 className="text-3xl font-bold text-[#070914]">
            Endereços
          </h1>

          <p className="mt-2 text-zinc-700">
            Gerencie seus endereços de entrega.
          </p>

          <div className="mt-8 rounded-lg bg-white p-6 shadow-sm">
            <h2 className="text-xl font-bold text-[#070914]">
              {editingAddress ? "Editar endereço" : "Novo endereço"}
            </h2>

            <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
              <div>
                <label htmlFor="Addresses-field-182" className="text-sm font-medium text-[#070914]">
                  Rua
                </label>

                <input id="Addresses-field-182"
                  value={street}
                  onChange={(event) => setStreet(event.target.value)}
                  onBlur={() =>
                    setTouched((current) => ({ ...current, street: true }))
                  }
                  className="mt-1 w-full rounded-lg border border-zinc-200 px-4 py-3 outline-none focus:border-[#c9965a]"
                />

                {streetError && (
                  <p className="mt-1 text-xs text-red-600">{streetError}</p>
                )}
              </div>

              <div>
                <label htmlFor="Addresses-field-201" className="text-sm font-medium text-[#070914]">
                  Cidade
                </label>

                <input id="Addresses-field-201"
                  value={city}
                  onChange={(event) => setCity(event.target.value)}
                  onBlur={() =>
                    setTouched((current) => ({ ...current, city: true }))
                  }
                  className="mt-1 w-full rounded-lg border border-zinc-200 px-4 py-3 outline-none focus:border-[#c9965a]"
                />

                {cityError && (
                  <p className="mt-1 text-xs text-red-600">{cityError}</p>
                )}
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="Addresses-field-221" className="text-sm font-medium text-[#070914]">
                    Estado
                  </label>

                  <input id="Addresses-field-221"
                    value={state}
                    onChange={(event) => setState(event.target.value)}
                    onBlur={() =>
                      setTouched((current) => ({ ...current, state: true }))
                    }
                    placeholder="RJ"
                    maxLength={2}
                    className="mt-1 w-full rounded-lg border border-zinc-200 px-4 py-3 uppercase outline-none focus:border-[#c9965a]"
                  />

                  {stateError && (
                    <p className="mt-1 text-xs text-red-600">{stateError}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="Addresses-field-242" className="text-sm font-medium text-[#070914]">
                    CEP
                  </label>

                  <input id="Addresses-field-242"
                    value={zip}
                    onChange={(event) => setZip(event.target.value)}
                    onBlur={() =>
                      setTouched((current) => ({ ...current, zip: true }))
                    }
                    placeholder="00000-000"
                    className="mt-1 w-full rounded-lg border border-zinc-200 px-4 py-3 outline-none focus:border-[#c9965a]"
                  />

                  {zipError && (
                    <p className="mt-1 text-xs text-red-600">{zipError}</p>
                  )}
                </div>
              </div>

              <button
                disabled={saving || !isFormValid}
                className="w-full rounded-full bg-[#070914] px-6 py-3 font-semibold text-white transition hover:bg-[#c9965a] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {saving
                  ? "Salvando..."
                  : editingAddress
                    ? "Atualizar endereço"
                    : "Criar endereço"}
              </button>

              {editingAddress && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="w-full rounded-full border border-[#070914] px-6 py-3 font-semibold text-zinc-700 transition hover:bg-zinc-50"
                >
                  Cancelar edição
                </button>
              )}
            </form>
          </div>
        </div>

        <div>
          <h2 className="mb-4 text-xl font-bold text-[#070914]">
            Endereços cadastrados
          </h2>

          {loading && (
            <p className="text-zinc-700">Carregando endereços...</p>
          )}

          {!loading && addresses.length === 0 && (
            <div className="rounded-lg bg-white p-6 text-center shadow-sm">
              <p className="text-zinc-700">Nenhum endereço cadastrado.</p>
            </div>
          )}

          <div className="space-y-4">
            {addresses.map((address) => (
              <article
                key={address.id}
                className="rounded-lg bg-white p-5 shadow-sm"
              >
                <h3 className="font-semibold text-[#070914]">
                  {address.street}
                </h3>

                <p className="mt-2 text-sm text-zinc-700">
                  {address.city} - {address.state}
                </p>

                <p className="text-sm text-zinc-700">
                  CEP: {address.zip}
                </p>

                <div className="mt-4 flex gap-3">
                  <button
                    type="button"
                    onClick={() => handleEdit(address)}
                    className="rounded-full border border-[#070914] px-4 py-2 text-sm font-medium text-zinc-700 transition hover:bg-zinc-50"
                  >
                    Editar
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDelete(address.id)}
                    className="rounded-full border border-red-600 px-4 py-2 text-sm font-medium text-red-600 transition hover:bg-red-50"
                  >
                    Remover
                  </button>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
