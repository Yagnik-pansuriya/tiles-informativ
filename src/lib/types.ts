export type Feature = { title: string; description: string };
export type Spec = { label: string; value: string };
export type Finish = { name: string; hex: string };
export type Highlight = { title: string; body: string; image?: string };

export type PublicCategory = {
  id: string;
  name: string;
  slug: string;
  description: string;
  image: string | null;
  seoTitle: string | null;
  seoDescription: string | null;
  seoKeywords: string | null;
  productCount: number;
};

export type PublicProduct = {
  id: string;
  name: string;
  slug: string;
  code: string | null;
  tagline: string;
  shortDescription: string;
  description: string;
  category: { name: string; slug: string } | null;
  coverImage: string | null;
  gallery: string[];
  modelUrl: string | null;
  modelScale: number;
  features: Feature[];
  specs: Spec[];
  finishes: Finish[];
  highlights: Highlight[];
  isFeatured: boolean;
  seoTitle: string | null;
  seoDescription: string | null;
  seoKeywords: string | null;
  ogImage: string | null;
  canonicalUrl: string | null;
  noIndex: boolean;
  updatedAt: Date;
};

export type PublicHeroSlide = {
  id: string;
  eyebrow: string;
  title: string;
  subtitle: string;
  mediaType: "IMAGE" | "VIDEO" | "MODEL";
  mediaUrl: string | null;
  posterUrl: string | null;
  ctaLabel: string | null;
  ctaHref: string | null;
  overlayOpacity: number;
  align: "left" | "center";
};
