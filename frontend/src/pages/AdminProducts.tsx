import { money } from "../utils/store";
import { getAssetUrl } from "../utils/assets";
import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";

import { useToast } from "../hooks/useToast";

import {
  createProduct,
  deleteProduct,
  updateProduct,
} from "../services/adminProductService";

import { getCategories } from "../services/categoryService";
import { getInventory } from "../services/productService";

import type { Category } from "../types/category";
import type { Product } from "../types/product";

import {
  getApiErrorMessage,
  validateImageFile,
  validateMinLength,
  validatePrice,
  validateStock,
} from "../utils/validation";

function normalizeTerm(value: string) {
  return value
    .trim()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("pt-BR");
}

export function AdminProducts() {
  const { showToast } = useToast();

  const [page, setPage] = useState(1);
  const [loadFailed, setLoadFailed] = useState(false);
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);

  const [editingProduct, setEditingProduct] = useState<Product | null>(null);

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("");
  const [physicalPrice, setPhysicalPrice] = useState("");
  const [costPrice, setCostPrice] = useState("");
  const [stock, setStock] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [image, setImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState("");

  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");

  const [touched, setTouched] = useState({
    name: false,
    description: false,
    price: false,
    physicalPrice: false,
    costPrice: false,
    stock: false,
    image: false,
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const nameError = touched.name ? validateMinLength(name, "Nome", 3) : "";

  const descriptionError = touched.description
    ? validateMinLength(description, "Descrição", 5)
    : "";

  const priceError = touched.price ? validatePrice(price) : "";
  const physicalPriceError = touched.physicalPrice
    ? validatePrice(physicalPrice)
    : "";
  const costPriceError =
    touched.costPrice && Number(costPrice || 0) < 0
      ? "Custo do produto não pode ser negativo."
      : "";
  const stockError = touched.stock ? validateStock(stock) : "";
  const imageError = touched.image ? validateImageFile(image) : "";

  const isFormValid = useMemo(() => {
    return (
      !validateMinLength(name, "Nome", 3) &&
      !validateMinLength(description, "Descrição", 5) &&
      !validatePrice(price) &&
      !validatePrice(physicalPrice) &&
      Number(costPrice || 0) >= 0 &&
      !validateStock(stock) &&
      !validateImageFile(image)
    );
  }, [name, description, price, physicalPrice, costPrice, stock, image]);

  const loadInitialData = useCallback(async () => {
    try {
      setLoading(true);

      const [productsData, categoriesData] = await Promise.all([
        getInventory(),
        getCategories(),
      ]);

      setLoadFailed(false);
      setProducts(productsData);
      setCategories(categoriesData);
    } catch (error) {
      setLoadFailed(true);
      showToast(
        getApiErrorMessage(
          error,
          "Não foi possível carregar produtos e categorias.",
        ),
        "error",
      );
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    void loadInitialData();
  }, [loadInitialData]);

  useEffect(() => {
    if (!image) {
      setImagePreview("");
      return;
    }

    const previewUrl = URL.createObjectURL(image);

    setImagePreview(previewUrl);

    return () => {
      URL.revokeObjectURL(previewUrl);
    };
  }, [image]);

  function resetForm() {
    setEditingProduct(null);
    setName("");
    setDescription("");
    setPrice("");
    setPhysicalPrice("");
    setCostPrice("");
    setStock("");
    setCategoryId("");
    setImage(null);
    setImagePreview("");
    setTouched({
      name: false,
      description: false,
      price: false,
      physicalPrice: false,
      costPrice: false,
      stock: false,
      image: false,
    });
  }

  function handleEdit(product: Product) {
    setEditingProduct(product);
    setName(product.name);
    setDescription(product.description);
    setPrice(String(product.price));
    setPhysicalPrice(String(product.physical_price ?? product.price));
    setCostPrice(String(product.cost_price ?? 0));
    setStock(String(product.stock));
    setCategoryId(product.category_id ? String(product.category_id) : "");
    setImage(null);
    setImagePreview("");
    setTouched({
      name: true,
      description: true,
      price: true,
      physicalPrice: true,
      costPrice: true,
      stock: true,
      image: false,
    });
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();

    setTouched({
      name: true,
      description: true,
      price: true,
      physicalPrice: true,
      costPrice: true,
      stock: true,
      image: true,
    });

    if (!isFormValid) return;

    try {
      setSaving(true);

      const payload = {
        name: name.trim(),
        description: description.trim(),
        price,
        physicalPrice,
        costPrice: costPrice || "0",
        stock,
        categoryId: categoryId || undefined,
        image,
      };

      if (editingProduct) {
        const original = editingProduct;
        const changes = {
          name:
            image || payload.name !== original.name ? payload.name : undefined,
          description:
            payload.description !== original.description
              ? payload.description
              : undefined,
          price: Number(price) !== Number(original.price) ? price : undefined,
          physicalPrice:
            Number(physicalPrice) !==
            Number(original.physical_price ?? original.price)
              ? physicalPrice
              : undefined,
          costPrice:
            Number(costPrice) !== Number(original.cost_price ?? 0)
              ? payload.costPrice
              : undefined,
          categoryId:
            categoryId !== String(original.category_id ?? "")
              ? categoryId
              : undefined,
          image,
          ...(Number(stock) !== original.stock
            ? { stock, expectedStock: original.stock }
            : {}),
        };
        if (Object.values(changes).some((value) => value != null)) {
          await updateProduct(original.id, changes);
          showToast("Produto atualizado com sucesso!", "success");
        } else {
          showToast("Nenhuma alteração para salvar.", "info");
        }
      } else {
        await createProduct(payload);
        showToast("Produto criado com sucesso!", "success");
      }

      resetForm();
      await loadInitialData();
    } catch (error) {
      showToast(
        getApiErrorMessage(error, "Não foi possível salvar o produto."),
        "error",
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: number) {
    const confirmed = window.confirm(
      "Tem certeza que deseja remover este produto?",
    );

    if (!confirmed) return;

    try {
      await deleteProduct(id);

      showToast("Produto removido com sucesso!", "success");
      await loadInitialData();
    } catch (error) {
      showToast(
        getApiErrorMessage(error, "Não foi possível remover o produto."),
        "error",
      );
    }
  }

  const filteredProducts = useMemo(() => {
    return products.filter((product) => {
      const normalizedSearch = normalizeTerm(search);

      const matchesSearch = normalizedSearch
        ? normalizeTerm(product.name).includes(normalizedSearch) ||
          normalizeTerm(product.description).includes(normalizedSearch) ||
          String(product.id).includes(normalizedSearch)
        : true;

      const matchesCategory = categoryFilter
        ? String(product.category_id ?? "") === categoryFilter
        : true;

      return matchesSearch && matchesCategory;
    });
  }, [products, search, categoryFilter]);

  const pages = Math.max(1, Math.ceil(filteredProducts.length / 24));
  const current = Math.min(page, pages);
  const currentImageUrl =
    editingProduct?.image_url && !imagePreview
      ? getAssetUrl(editingProduct.image_url)
      : imagePreview;

  return (
    <main className="page-shell">
      <section className="mx-auto grid max-w-7xl gap-8 grid-cols-1 xl:grid-cols-[420px_minmax(0,1fr)]">
        <div>
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-[#070914]">Produtos</h1>

            <p className="mt-2 text-zinc-700">
              Gerencie produtos, estoque, preço, categoria e imagem.
            </p>
          </div>

          <div className="surface-card rounded-lg p-6">
            <h2 className="text-xl font-bold text-[#070914]">
              {editingProduct ? "Editar produto" : "Novo produto"}
            </h2>

            <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
              <div>
                <label
                  htmlFor="AdminProducts-field-289"
                  className="text-sm font-medium text-[#070914]"
                >
                  Nome
                </label>

                <input
                  id="AdminProducts-field-289"
                  type="text"
                  className={`mt-1 w-full rounded-lg border px-4 py-3 outline-none ${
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
                <label
                  htmlFor="AdminProducts-field-318"
                  className="text-sm font-medium text-[#070914]"
                >
                  Descrição
                </label>

                <textarea
                  id="AdminProducts-field-318"
                  className={`mt-1 h-28 w-full rounded-lg border px-4 py-3 outline-none ${
                    descriptionError
                      ? "border-red-400 focus:border-red-600"
                      : touched.description && !descriptionError
                        ? "border-green-400 focus:border-green-600"
                        : "border-zinc-200 focus:border-[#c9965a]"
                  }`}
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                  onBlur={() =>
                    setTouched((current) => ({
                      ...current,
                      description: true,
                    }))
                  }
                />

                {descriptionError && (
                  <p className="mt-1 text-xs text-red-600">
                    {descriptionError}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="AdminProducts-field-349"
                    className="text-xs font-semibold uppercase tracking-wide text-[#070914]"
                  >
                    Preço loja virtual
                  </label>

                  <input
                    id="AdminProducts-field-349"
                    type="number"
                    step="0.01"
                    min="0"
                    className={`mt-1 h-11 w-full rounded-lg border px-3 py-2 text-sm outline-none ${
                      priceError
                        ? "border-red-400 focus:border-red-600"
                        : touched.price && !priceError
                          ? "border-green-400 focus:border-green-600"
                          : "border-zinc-200 focus:border-[#c9965a]"
                    }`}
                    value={price}
                    onChange={(event) => setPrice(event.target.value)}
                    onBlur={() =>
                      setTouched((current) => ({
                        ...current,
                        price: true,
                      }))
                    }
                  />

                  {priceError && (
                    <p className="mt-1 text-xs text-red-600">{priceError}</p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="AdminProducts-field-380"
                    className="text-xs font-semibold uppercase tracking-wide text-[#070914]"
                  >
                    Preço loja física
                  </label>

                  <input
                    id="AdminProducts-field-380"
                    type="number"
                    step="0.01"
                    min="0"
                    className={`mt-1 h-11 w-full rounded-lg border px-3 py-2 text-sm outline-none ${
                      physicalPriceError
                        ? "border-red-400 focus:border-red-600"
                        : touched.physicalPrice && !physicalPriceError
                          ? "border-green-400 focus:border-green-600"
                          : "border-zinc-200 focus:border-[#c9965a]"
                    }`}
                    value={physicalPrice}
                    onChange={(event) => setPhysicalPrice(event.target.value)}
                    onBlur={() =>
                      setTouched((current) => ({
                        ...current,
                        physicalPrice: true,
                      }))
                    }
                  />

                  {physicalPriceError && (
                    <p className="mt-1 text-xs text-red-600">
                      {physicalPriceError}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="AdminProducts-field-411"
                    className="text-xs font-semibold uppercase tracking-wide text-[#070914]"
                  >
                    Custo do produto
                  </label>

                  <input
                    id="AdminProducts-field-411"
                    type="number"
                    step="0.01"
                    min="0"
                    className={`mt-1 h-11 w-full rounded-lg border px-3 py-2 text-sm outline-none ${
                      costPriceError
                        ? "border-red-400 focus:border-red-600"
                        : touched.costPrice && !costPriceError
                          ? "border-green-400 focus:border-green-600"
                          : "border-zinc-200 focus:border-[#c9965a]"
                    }`}
                    value={costPrice}
                    onChange={(event) => setCostPrice(event.target.value)}
                    onBlur={() =>
                      setTouched((current) => ({
                        ...current,
                        costPrice: true,
                      }))
                    }
                  />

                  {costPriceError && (
                    <p className="mt-1 text-xs text-red-600">
                      {costPriceError}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="AdminProducts-field-442"
                    className="text-xs font-semibold uppercase tracking-wide text-[#070914]"
                  >
                    Estoque
                  </label>

                  <input
                    id="AdminProducts-field-442"
                    type="number"
                    min="0"
                    className={`mt-1 h-11 w-full rounded-lg border px-3 py-2 text-sm outline-none ${
                      stockError
                        ? "border-red-400 focus:border-red-600"
                        : touched.stock && !stockError
                          ? "border-green-400 focus:border-green-600"
                          : "border-zinc-200 focus:border-[#c9965a]"
                    }`}
                    value={stock}
                    onChange={(event) => setStock(event.target.value)}
                    onBlur={() =>
                      setTouched((current) => ({
                        ...current,
                        stock: true,
                      }))
                    }
                  />

                  {stockError && (
                    <p className="mt-1 text-xs text-red-600">{stockError}</p>
                  )}
                </div>
              </div>

              <div>
                <label
                  htmlFor="AdminProducts-field-474"
                  className="text-sm font-medium text-[#070914]"
                >
                  Categoria
                </label>

                <select
                  id="AdminProducts-field-474"
                  className="mt-1 w-full rounded-lg border border-zinc-200 px-4 py-3 outline-none focus:border-[#c9965a]"
                  value={categoryId}
                  onChange={(event) => setCategoryId(event.target.value)}
                >
                  <option value="">Sem categoria</option>

                  {categories.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="AdminProducts-field-494"
                  className="text-sm font-medium text-[#070914]"
                >
                  Imagem
                </label>

                <input
                  id="AdminProducts-field-494"
                  type="file"
                  aria-describedby="product-format"
                  accept="image/jpeg,image/png,image/webp"
                  className={`mt-1 w-full rounded-lg border px-4 py-3 text-sm outline-none ${
                    imageError
                      ? "border-red-400 focus:border-red-600"
                      : "border-zinc-200 focus:border-[#c9965a]"
                  }`}
                  onChange={(event) => {
                    setImage(event.target.files?.[0] ?? null);
                    setTouched((current) => ({
                      ...current,
                      image: true,
                    }));
                  }}
                />

                <p id="product-format" className="text-sm">
                  JPEG, PNG ou WebP até 2 MB.
                </p>
                {imageError && (
                  <p className="mt-1 text-xs text-red-600">{imageError}</p>
                )}

                {!imageError && currentImageUrl && (
                  <div className="mt-4">
                    <p className="mb-2 text-xs font-medium text-zinc-600">
                      Preview da imagem
                    </p>

                    <img
                      src={currentImageUrl}
                      alt="Preview do produto"
                      className="h-44 w-full rounded-lg object-cover"
                    />
                  </div>
                )}
              </div>

              <button
                type="submit"
                disabled={saving || !isFormValid}
                className="primary-button w-full"
              >
                {saving
                  ? "Salvando..."
                  : editingProduct
                    ? "Atualizar produto"
                    : "Criar produto"}
              </button>

              {editingProduct && (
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
            Produtos cadastrados
          </h2>

          <div className="surface-card mb-5 grid gap-3 rounded-lg p-4 md:grid-cols-[minmax(0,1fr)_190px_auto]">
            <input
              type="text"
              value={search}
              aria-label="Buscar produtos cadastrados"
              onChange={(event) => {
                setPage(1);
                setSearch(event.target.value);
              }}
              placeholder="Buscar por nome, descrição ou ID"
              className="rounded-lg border border-zinc-200 px-4 py-3 outline-none focus:border-[#c9965a]"
            />

            <select
              aria-label="Filtrar por categoria"
              value={categoryFilter}
              onChange={(event) => {
                setPage(1);
                setCategoryFilter(event.target.value);
              }}
              className="rounded-lg border border-zinc-200 px-4 py-3 outline-none focus:border-[#c9965a]"
            >
              <option value="">Todas categorias</option>

              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => {
                setPage(1);
                setSearch("");
                setCategoryFilter("");
              }}
              className="secondary-button"
            >
              Limpar
            </button>
          </div>

          {loading && <p className="text-zinc-700">Carregando produtos...</p>}

          {!loading && loadFailed && (
            <p role="alert">
              Falha ao carregar o catálogo.{" "}
              <button
                className="secondary-button"
                onClick={() => void loadInitialData()}
              >
                Tentar novamente
              </button>
            </p>
          )}
          {!loading && !loadFailed && filteredProducts.length === 0 && (
            <div className="surface-card rounded-lg p-6 text-center">
              <p className="text-zinc-700">Nenhum produto encontrado.</p>
            </div>
          )}

          <div className="space-y-4">
            {!loading &&
              !loadFailed &&
              filteredProducts
                .slice((current - 1) * 24, current * 24)
                .map((product) => (
                  <article
                    key={product.id}
                    className="surface-card grid grid-cols-1 gap-4 rounded-lg p-4 sm:grid-cols-[7rem_minmax(0,1fr)]"
                  >
                    {product.image_url ? (
                      <img
                        src={getAssetUrl(product.image_url)}
                        alt={product.name}
                        className="h-28 w-full rounded-lg object-cover sm:w-28"
                      />
                    ) : (
                      <div className="flex h-28 w-full items-center justify-center rounded-lg bg-zinc-100 text-zinc-600 sm:w-28">
                        Sem imagem
                      </div>
                    )}

                    <div className="flex flex-1 flex-col justify-between">
                      <div>
                        <h3 className="font-semibold text-[#070914]">
                          #{product.id} · {product.name}
                        </h3>

                        <p className="mt-1 line-clamp-2 text-sm text-zinc-700">
                          {product.description}
                        </p>

                        <p className="mt-2 text-sm text-zinc-600">
                          Loja virtual: {money(product.price)} · Loja física:{" "}
                          {money(product.physical_price ?? product.price)} ·
                          Estoque: {product.stock}
                        </p>
                        <p className="mt-1 text-sm text-zinc-600">
                          Custo: {money(product.cost_price ?? 0)} · Lucro
                          virtual:{" "}
                          {money(
                            Number(product.price) -
                              Number(product.cost_price ?? 0),
                          )}{" "}
                          · Lucro física:{" "}
                          {money(
                            Number(product.physical_price ?? product.price) -
                              Number(product.cost_price ?? 0),
                          )}
                        </p>
                      </div>

                      <div className="mt-4 flex flex-wrap gap-3">
                        <button
                          type="button"
                          onClick={() => handleEdit(product)}
                          className="rounded-full border border-[#070914] px-4 py-2 text-sm font-medium text-zinc-700 transition hover:bg-zinc-50"
                        >
                          Editar
                        </button>

                        <button
                          type="button"
                          onClick={() => handleDelete(product.id)}
                          className="rounded-full border border-red-600 px-4 py-2 text-sm font-medium text-red-600 transition hover:bg-red-50"
                        >
                          Remover
                        </button>
                      </div>
                    </div>
                  </article>
                ))}
          </div>
          {!loading && !loadFailed && pages > 1 && (
            <nav
              aria-label="Páginas de produtos"
              className="mt-4 flex flex-wrap items-center justify-center gap-3"
            >
              <button
                className="secondary-button"
                disabled={current === 1}
                onClick={() => setPage(current - 1)}
              >
                Anterior
              </button>
              <span aria-live="polite">
                {current} de {pages}
              </span>
              <button
                className="secondary-button"
                disabled={current === pages}
                onClick={() => setPage(current + 1)}
              >
                Próxima
              </button>
            </nav>
          )}
        </div>
      </section>
    </main>
  );
}
