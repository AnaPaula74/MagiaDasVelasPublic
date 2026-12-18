import { ChangeEvent, FormEvent, useCallback, useEffect, useState } from "react";

import {
  getStoreContent,
  updateStoreContent,
} from "../services/storeContentService";
import type { HeroSlide, StoreContent } from "../types/storeContent";
import { getAssetUrl } from "../utils/assets";
import { getApiErrorMessage, validateImageFile } from "../utils/validation";
import { useToast } from "../hooks/useToast";

const emptySlide: HeroSlide = {
  eyebrow: "",
  title: "",
  cta: "",
  imageUrl: "",
  imageAlt: "",
  fullImage: true,
  hideText: false,
};

const fallbackContent: StoreContent = {
  heroSlides: [
    {
      eyebrow: "Feito à mão com intenção",
      title: "Velas, banhos e kits para iluminar seus rituais",
      cta: "Conhecer a seleção",
      imageUrl: "/banner-luxo-lunar-temporario.png",
      imageAlt: "Banner com velas artesanais e elementos lunares",
      fullImage: true,
      hideText: false,
    },
  ],
  homeSectionEyebrow: "Seleção lunar",
  homeSectionTitle: "Produtos em destaque",
  homeSectionDescription:
    "Velas, kits e cuidados artesanais escolhidos para momentos especiais.",
};

const legacyBanners = [
  {
    label: "Banner luxo lunar",
    imageUrl: "/banner-luxo-lunar-temporario.png",
  },
  {
    label: "Banner imagens personalizadas",
    imageUrl: "/banner-imagens-personalizadas.png",
  },
];

export function AdminStoreContent() {
  const { showToast } = useToast();

  const [content, setContent] = useState<StoreContent>(fallbackContent);
  const [loadedContent, setLoadedContent] = useState<StoreContent>(fallbackContent);
  const [heroImages, setHeroImages] = useState<Array<File | null>>([]);
  const [bannerSearch, setBannerSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const loadContent = useCallback(async () => {
    try {
      setLoading(true);
      const data = await getStoreContent();
      setContent({
        ...data,
        heroSlides: data.heroSlides.length ? data.heroSlides : [emptySlide],
      });
      setLoadedContent({
        ...data,
        heroSlides: data.heroSlides.length ? data.heroSlides : [emptySlide],
      });
      setHeroImages([]);
    } catch (error) {
      showToast(
        getApiErrorMessage(error, "Não foi possível carregar o conteúdo."),
        "error"
      );
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    void loadContent();
  }, [loadContent]);

  function updateSlide(index: number, field: keyof HeroSlide, value: string | boolean) {
    setContent((current) => ({
      ...current,
      heroSlides: current.heroSlides.map((slide, slideIndex) =>
        slideIndex === index ? { ...slide, [field]: value } : slide
      ),
    }));
  }

  function handleImageChange(index: number, event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0] ?? null;

    const error=validateImageFile(file);
    if(error){
      event.target.value="";
      showToast(error,"error");
    }
    setHeroImages((current) => {
      const next = [...current];
      next[index] = error ? null : file;
      return next;
    });
  }

  function addSlide() {
    setContent((current) => ({
      ...current,
      heroSlides: [...current.heroSlides, { ...emptySlide }].slice(0, 3),
    }));
  }

  function removeSlide(index: number) {
    setContent((current) => ({
      ...current,
      heroSlides: current.heroSlides.filter((_, slideIndex) => slideIndex !== index),
    }));
    setHeroImages((current) => current.filter((_, imageIndex) => imageIndex !== index));
  }

  function restoreLoadedContent() {
    setContent(loadedContent);
    setHeroImages([]);
    showToast("Banner anterior restaurado.", "success");
  }

  function selectLegacyBanner(index: number, imageUrl: string) {
    updateSlide(index, "imageUrl", imageUrl);
    setHeroImages((current) => {
      const next = [...current];
      next[index] = null;
      return next;
    });
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();

    try {
      setSaving(true);
      const updated = await updateStoreContent(content, heroImages);
      setContent(updated);
      setLoadedContent(updated);
      setHeroImages([]);
      showToast("Página principal atualizada com sucesso.", "success");
    } catch (error) {
      showToast(
        getApiErrorMessage(error, "Não foi possível salvar o conteúdo."),
        "error"
      );
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <main className="page-shell">
        <p className="text-zinc-700">Carregando conteúdo...</p>
      </main>
    );
  }

  return (
    <main className="page-shell">
      <section className="mx-auto max-w-6xl">
        <div className="mb-8">
          <p className="page-eyebrow">Administração</p>
          <h1 className="mt-2 text-3xl font-bold text-lunar-ink">
            Editar página principal
          </h1>
          <p className="mt-2 max-w-3xl text-zinc-700">
            Edite banners, chamadas e textos que aparecem na página inicial do site.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-8" noValidate>
          <section className="surface-card rounded-lg p-6">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <h2 className="text-xl font-bold text-[#070914]">Banners principais</h2>
              <div className="flex flex-col gap-2 sm:flex-row">
                <button
                  type="button"
                  onClick={restoreLoadedContent}
                  className="secondary-button px-4 py-2 text-sm"
                >
                  Voltar ao banner anterior
                </button>
                <button
                  type="button"
                  onClick={addSlide}
                  disabled={content.heroSlides.length >= 3}
                  className="secondary-button px-4 py-2 text-sm"
                >
                  Adicionar banner
                </button>
              </div>
            </div>

            <div className="mt-5 rounded-lg border border-lunar-sand/70 bg-lunar-light/65 p-4">
              <label className="text-sm font-medium text-[#070914]">
                Buscar banners antigos
                <input
                  type="search"
                  value={bannerSearch}
                  onChange={(event) => setBannerSearch(event.target.value)}
                  placeholder="Buscar por nome do banner"
                  className="field-control"
                />
              </label>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {legacyBanners
                  .filter((banner) =>
                    banner.label
                      .toLowerCase()
                      .includes(bannerSearch.trim().toLowerCase())
                  )
                  .map((banner) => (
                    <button
                      key={banner.imageUrl}
                      type="button"
                      onClick={() => selectLegacyBanner(0, banner.imageUrl)}
                      className="flex items-center gap-3 rounded border border-lunar-sand bg-white/70 p-3 text-left transition hover:border-lunar-gold"
                    >
                      <img
                        src={getAssetUrl(banner.imageUrl)}
                        alt=""
                        className="h-14 w-20 rounded object-cover"
                      />
                      <span className="text-sm font-semibold text-lunar-ink">
                        {banner.label}
                      </span>
                    </button>
                  ))}
              </div>
            </div>

            <div className="mt-6 space-y-6">
              {content.heroSlides.map((slide, index) => (
                <article key={index} className="rounded-lg border border-zinc-200 p-4">
                  <div className="grid gap-5 lg:grid-cols-[220px_1fr]">
                    <div>
                      <div className="flex aspect-video items-center justify-center overflow-hidden rounded bg-zinc-100">
                        {heroImages[index] || slide.imageUrl ? (
                          <img
                            src={
                              heroImages[index]
                                ? URL.createObjectURL(heroImages[index] as File)
                                : getAssetUrl(slide.imageUrl)
                            }
                            alt=""
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <span className="text-sm text-zinc-500">Sem imagem</span>
                        )}
                      </div>
                      <input
                        type="file" aria-label={`Imagem do banner ${index+1}, JPEG, PNG ou WebP até 2 MB`}
                        accept="image/png,image/jpeg,image/webp"
                        onChange={(event) => handleImageChange(index, event)}
                        className="mt-3 w-full text-sm"
                      />
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                      <label className="text-sm font-medium text-[#070914]">
                        Etiqueta
                        <input
                          value={slide.eyebrow}
                          onChange={(event) =>
                            updateSlide(index, "eyebrow", event.target.value)
                          }
                          className="field-control"
                        />
                      </label>
                      <label className="text-sm font-medium text-[#070914]">
                        Botão
                        <input
                          value={slide.cta}
                          onChange={(event) =>
                            updateSlide(index, "cta", event.target.value)
                          }
                          className="field-control"
                        />
                      </label>
                      <label className="sm:col-span-2 text-sm font-medium text-[#070914]">
                        Título
                        <input
                          value={slide.title}
                          onChange={(event) =>
                            updateSlide(index, "title", event.target.value)
                          }
                          className="field-control"
                        />
                      </label>
                      <label className="sm:col-span-2 text-sm font-medium text-[#070914]">
                        Texto alternativo da imagem
                        <input
                          value={slide.imageAlt}
                          onChange={(event) =>
                            updateSlide(index, "imageAlt", event.target.value)
                          }
                          className="field-control"
                        />
                      </label>
                      <label className="flex items-center gap-2 text-sm text-zinc-700">
                        <input
                          type="checkbox"
                          checked={slide.hideText}
                          onChange={(event) =>
                            updateSlide(index, "hideText", event.target.checked)
                          }
                        />
                        Ocultar texto sobre o banner
                      </label>
                      {content.heroSlides.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeSlide(index)}
                          className="danger-button justify-self-start"
                        >
                          Remover banner
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </section>

          <section className="surface-card rounded-lg p-6">
            <h2 className="text-xl font-bold text-[#070914]">Seção de produtos</h2>
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <label className="text-sm font-medium text-[#070914]">
                Etiqueta
                <input
                  value={content.homeSectionEyebrow}
                  onChange={(event) =>
                    setContent((current) => ({
                      ...current,
                      homeSectionEyebrow: event.target.value,
                    }))
                  }
                  className="field-control"
                />
              </label>
              <label className="text-sm font-medium text-[#070914]">
                Título
                <input
                  value={content.homeSectionTitle}
                  onChange={(event) =>
                    setContent((current) => ({
                      ...current,
                      homeSectionTitle: event.target.value,
                    }))
                  }
                  className="field-control"
                />
              </label>
              <label className="sm:col-span-2 text-sm font-medium text-[#070914]">
                Descrição
                <textarea
                  value={content.homeSectionDescription}
                  onChange={(event) =>
                    setContent((current) => ({
                      ...current,
                      homeSectionDescription: event.target.value,
                    }))
                  }
                  className="field-control min-h-28"
                />
              </label>
            </div>
          </section>

          <button
            type="submit"
            disabled={saving}
            className="primary-button w-full sm:w-auto"
          >
            {saving ? "Salvando..." : "Salvar conteúdo"}
          </button>
        </form>
      </section>
    </main>
  );
}
