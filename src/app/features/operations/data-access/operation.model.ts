export type OperationMediaType = 'image' | 'video';

export interface OperationMedia {
  id: string;
  categoryId: string;
  type: OperationMediaType;
  src: string;
  alt: string;
  title: string | null;
  description: string | null;
  sortOrder: number;
  isPublished: boolean;
}

export interface OperationCategory {
  id: string;
  title: string;
  slug: string;
  sortOrder: number;
  isPublished: boolean;
}

export interface OperationGroup extends OperationCategory {
  media: OperationMedia[];
}

export interface OperationCategoryInput {
  title: string;
  slug: string;
  sortOrder: number;
  isPublished: boolean;
}

export interface OperationMediaInput {
  type: OperationMediaType;
  src: string;
  alt: string;
  title: string | null;
  description: string | null;
  sortOrder: number;
  isPublished: boolean;
}
