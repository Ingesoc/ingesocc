export interface Sector {
  id: string;
  title: string;
  slug: string;
  description: string;
  imagePath: string | null;
  imageUrl: string;
  sortOrder: number;
  isPublished: boolean;
}

export interface SectorInput {
  title: string;
  slug: string;
  description: string;
  imagePath: string | null;
  sortOrder: number;
  isPublished: boolean;
}
