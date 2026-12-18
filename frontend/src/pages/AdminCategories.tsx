import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";

import { useToast } from "../hooks/useToast";
import {
  createCategory,
  deleteCategory,
  getCategories,
  updateCategory,
} from "../services/categoryService";

import type { Category } from "../types/category";

import {
  getApiErrorMessage,
  validateMaxLength,
  validateMinLength,
} from "../utils/validation";

export function AdminCategories() {
  const { showToast } = useToast();

  const [categories, setCategories] = useState<Category[]>([]);
  const [editingId, setEditingId] = useState<number | null>(null);

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");

  const [touched, setTouched] = useState({
    name: false,
    description: false,
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const nameError = touched.name
    ? validateMinLength(name, "Nome da categoria", 3)
    : "";

  const descriptionError = touched.description
    ? validateMaxLength(description, "Descrição", 500)
    : "";

  const isFormValid = useMemo(() => {
    return (
      !validateMinLength(name, "Nome da categoria", 3) &&
      !validateMaxLength(description, "Descrição", 500)
    );
  }, [name, description]);

  const loadCategories = useCallback(async () => {
    try {
      setLoading(true);
      const data = await getCategories();
      setCategories(data);
    } catch (error) {
      showToast(
        getApiErrorMessage(error, "Não foi possível carregar as categorias."),
        "error"
      );
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    void loadCategories();
  }, [loadCategories]);

  function resetForm() {
    setEditingId(null);
    setName("");
    setDescription("");
    setTouched({
      name: false,
      description: false,
    });
  }

  function handleEdit(category: Category) {
    setEditingId(category.id);
    setName(category.name);
    setDescription(category.description ?? "");
    setTouched({
      name: true,
      description: true,
    });
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();

    setTouched({
      name: true,
      description: true,
    });

    if (!isFormValid) return;

    try {
      setSaving(true);

      const payload = {
        name: name.trim(),
        description: description.trim(),
      };

      if (editingId) {
        await updateCategory(editingId, payload);
        showToast("Categoria atualizada com sucesso!", "success");
      } else {
        await createCategory(payload);
        showToast("Categoria criada com sucesso!", "success");
      }

      resetForm();
      await loadCategories();
    } catch (error) {
      showToast(
        getApiErrorMessage(error, "Não foi possível salvar a categoria."),
        "error"
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: number) {
    const confirmed = window.confirm(
      "Tem certeza que deseja remover esta categoria?"
    );

    if (!confirmed) return;

    try {
      await deleteCategory(id);
      showToast("Categoria removida com sucesso!", "success");
      await loadCategories();
    } catch (error) {
      showToast(
        getApiErrorMessage(error, "Não foi possível remover a categoria."),
        "error"
      );
    }
  }

  return (
    <main className="page-shell">
      <section className="mx-auto grid max-w-6xl gap-8 lg:grid-cols-[420px_1fr]">
        <div>
          <h1 className="text-3xl font-bold text-[#070914]">
            Categorias
          </h1>

          <p className="mt-2 text-zinc-700">
            Gerencie as categorias da loja.
          </p>

          <div className="surface-card mt-8 rounded-lg p-6">
            <h2 className="text-xl font-bold text-[#070914]">
              {editingId ? "Editar categoria" : "Nova categoria"}
            </h2>

            <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
              <div>
                <label htmlFor="AdminCategories-field-166" className="text-sm font-medium text-[#070914]">
                  Nome
                </label>

                <input id="AdminCategories-field-166"
                  maxLength={120}
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  onBlur={() =>
                    setTouched((current) => ({ ...current, name: true }))
                  }
                  className="field-control"
                />

                {nameError && (
                  <p className="mt-1 text-xs text-red-600">{nameError}</p>
                )}
              </div>

              <div>
                <label htmlFor="AdminCategories-field-185" className="text-sm font-medium text-[#070914]">
                  Descrição
                </label>

                <textarea id="AdminCategories-field-185"
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                  onBlur={() =>
                    setTouched((current) => ({
                      ...current,
                      description: true,
                    }))
                  }
                  className="field-control h-28"
                />

                {descriptionError && (
                  <p className="mt-1 text-xs text-red-600">
                    {descriptionError}
                  </p>
                )}
              </div>

              <button
                disabled={saving || !isFormValid}
                className="primary-button w-full"
              >
                {saving
                  ? "Salvando..."
                  : editingId
                    ? "Atualizar categoria"
                    : "Criar categoria"}
              </button>

              {editingId && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="secondary-button w-full"
                >
                  Cancelar edição
                </button>
              )}
            </form>
          </div>
        </div>

        <div>
          <h2 className="mb-4 text-xl font-bold text-[#070914]">
            Categorias cadastradas
          </h2>

          {loading && (
            <p className="text-zinc-700">Carregando categorias...</p>
          )}

          {!loading && categories.length === 0 && (
            <div className="surface-card rounded-lg p-6 text-center">
              <p className="text-zinc-700">Nenhuma categoria cadastrada.</p>
            </div>
          )}

          <div className="space-y-4">
            {categories.map((category) => (
              <article
                key={category.id}
                className="surface-card rounded-lg p-5"
              >
                <h3 className="font-sans text-lg font-bold text-[#070914]">
                  {category.name}
                </h3>

                {category.description && (
                  <p className="mt-2 text-sm leading-relaxed text-zinc-700">
                    {category.description}
                  </p>
                )}

                <div className="mt-4 flex gap-3">
                  <button
                    type="button"
                    onClick={() => handleEdit(category)}
                    className="rounded-full border border-[#070914] px-4 py-2 text-sm font-medium text-zinc-700 transition hover:bg-zinc-50"
                  >
                    Editar
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDelete(category.id)}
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
