export type PaletteToken =
  | 'electric'
  | 'sky'
  | 'purple'
  | 'coral'
  | 'orange'
  | 'yellow'
  | 'mint'
  | 'navy';

export interface DemoCategory {
  id: string;
  slug: string;
  name: string;
  description: string;
  accentHex: string;
  softBgClass: string;
  accentTextClass: string;
  articleCountDemo: number;
}

export interface DemoArticle {
  id: string;
  title: string;
  summary: string;
  categorySlug: string;
  categoryName: string;
  authorName: string;
  authorClass: string;
  publishedLabel: string;
  readTimeLabel: string;
  imageUrl: string | null;
  imageAlt: string;
  featured: boolean;
  accentColor: PaletteToken;
}
