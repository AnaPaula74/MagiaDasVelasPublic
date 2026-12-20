export interface HeroSlide {
  eyebrow: string;
  title: string;
  cta: string;
  imageUrl: string;
  imageAlt: string;
  fullImage?: boolean;
  hideText: boolean;
}

export interface StoreContent {
  heroSlides: HeroSlide[];
  homeSectionEyebrow: string;
  homeSectionTitle: string;
  homeSectionDescription: string;
}
