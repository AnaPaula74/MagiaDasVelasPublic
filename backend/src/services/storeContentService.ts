import { ValidationError } from "../errors/customErrors.js";
import StoreContentRepository from "../repositories/storeContentRepository.js";

export interface HeroSlide {
  eyebrow: string;
  title: string;
  cta: string;
  imageUrl: string;
  imageAlt: string;
  fullImage: boolean;
  hideText: boolean;
}

export interface StoreContentDTO {
  heroSlides: HeroSlide[];
  homeSectionEyebrow: string;
  homeSectionTitle: string;
  homeSectionDescription: string;
}

const defaultContent: StoreContentDTO = {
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

function parseSlides(value: unknown): HeroSlide[] {
  const parsed = typeof value === "string" ? JSON.parse(value) : value;

  if (!Array.isArray(parsed) || parsed.length === 0) {
    throw new ValidationError("Informe ao menos um banner.");
  }

  return parsed.map((slide, index) => {
    if (!slide || typeof slide !== "object") {
      throw new ValidationError(`Banner ${index + 1} inválido.`);
    }

    const current = slide as Record<string, unknown>;
    const title = String(current.title ?? "").trim();
    const imageUrl = String(current.imageUrl ?? "").trim();

    if (!title) {
      throw new ValidationError(`Informe o título do banner ${index + 1}.`);
    }

    if (!imageUrl) {
      throw new ValidationError(`Informe a imagem do banner ${index + 1}.`);
    }

    return {
      eyebrow: String(current.eyebrow ?? "").trim(),
      title,
      cta: String(current.cta ?? "").trim(),
      imageUrl,
      imageAlt: String(current.imageAlt ?? title).trim(),
      fullImage: current.fullImage !== false,
      hideText: Boolean(current.hideText),
    };
  });
}

export default class StoreContentService {
  constructor(private repository = new StoreContentRepository()) {}

  async getContent(): Promise<StoreContentDTO> {
    const content = await this.repository.get();

    if (!content) {
      return defaultContent;
    }

    try {
      return {
        heroSlides: parseSlides(content.hero_slides),
        homeSectionEyebrow: content.home_section_eyebrow,
        homeSectionTitle: content.home_section_title === "Ofertas em destaque"
          ? defaultContent.homeSectionTitle
          : content.home_section_title,
        homeSectionDescription: content.home_section_description,
      };
    } catch {
      return defaultContent;
    }
  }

  async updateContent(data: StoreContentDTO, userId: number) {
    const heroSlides = parseSlides(data.heroSlides);
    const homeSectionEyebrow = data.homeSectionEyebrow.trim();
    const homeSectionTitle = data.homeSectionTitle.trim();
    const homeSectionDescription = data.homeSectionDescription.trim();

    if (!homeSectionEyebrow || !homeSectionTitle || !homeSectionDescription) {
      throw new ValidationError("Preencha os textos da seção de produtos.");
    }

    await this.repository.upsert({
      heroSlides: JSON.stringify(heroSlides),
      homeSectionEyebrow,
      homeSectionTitle,
      homeSectionDescription,
      updatedByUserId: userId,
    });

    return this.getContent();
  }
}
