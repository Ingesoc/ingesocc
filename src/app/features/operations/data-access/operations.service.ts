import { Injectable, computed, inject, signal } from '@angular/core';
import { SupabaseService } from '../../../core/supabase.service';
import { CloudinaryService } from '../../../core/cloudinary.service';
import { MAX_CMS_IMAGE_BYTES } from '../../../core/image-utils';
import { MAX_VIDEO_BYTES } from '../../../core/video-utils';
import { OPERACIONES } from '../../about/operaciones.data';
import type {
  OperationCategoryInput,
  OperationGroup,
  OperationMedia,
  OperationMediaInput,
} from './operation.model';

interface CategoryRow {
  id: string;
  title: string;
  slug: string;
  sort_order: number;
  is_published: boolean;
}

interface MediaRow {
  id: string;
  category_id: string;
  type: OperationMedia['type'];
  src: string;
  alt: string;
  title: string | null;
  description: string | null;
  sort_order: number;
  is_published: boolean;
}

function mapWriteError(error: { message: string; code?: string }): Error {
  if (error.code === '23505') {
    return new Error('Ya existe un registro con ese título, slug o archivo.');
  }
  return new Error(error.message);
}

/** Respaldo estático cuando la tabla no existe (sitio público nunca se rompe). */
function fallbackGroups(): OperationGroup[] {
  return OPERACIONES.map((group, groupIndex) => ({
    id: `fallback-${group.key}`,
    title: group.label,
    slug: group.key,
    sortOrder: groupIndex + 1,
    isPublished: true,
    media: group.media.map((media, index) => ({
      id: `fallback-${group.key}-${index}`,
      categoryId: `fallback-${group.key}`,
      type: media.type,
      src: media.src,
      alt: media.alt,
      title: null,
      description: null,
      sortOrder: index + 1,
      isPublished: true,
    })),
  }));
}

@Injectable({ providedIn: 'root' })
export class OperationsService {
  private readonly supabase = inject(SupabaseService);
  private readonly media = inject(CloudinaryService);

  private readonly groupsSignal = signal<OperationGroup[]>(fallbackGroups());
  private readonly loadFailed = signal(false);
  private readonly adminGroupsSignal = signal<OperationGroup[]>([]);

  readonly loadState = this.loadFailed.asReadonly();
  readonly adminGroups = this.adminGroupsSignal.asReadonly();

  /** Grupos publicados con su media publicada (Quiénes somos). */
  readonly published = computed(() =>
    this.groupsSignal()
      .filter((group) => group.isPublished)
      .sort((a, b) => a.sortOrder - b.sortOrder),
  );

  /** Preview del Home: primeras 4 imágenes publicadas, sin repetir. */
  readonly previewImages = computed(() =>
    this.published()
      .flatMap((group) => group.media)
      .filter((media) => media.isPublished && media.type === 'image')
      .slice(0, 4),
  );

  constructor() {
    void this.load();
  }

  async load(): Promise<boolean> {
    await this.supabase.clientPromise;
    const { data: categories, error } = await this.supabase.client
      .from('operation_categories')
      .select('id, title, slug, sort_order, is_published')
      .eq('is_published', true)
      .order('sort_order');

    if (error) {
      console.warn('[operations] usando seed estático:', error.message);
      this.groupsSignal.set(fallbackGroups());
      this.loadFailed.set(true);
      return false;
    }
    this.loadFailed.set(false);
    if (!categories || categories.length === 0) {
      this.groupsSignal.set([]);
      return true;
    }

    const ids = (categories as CategoryRow[]).map((category) => category.id);
    const { data: mediaRows, error: mediaError } = await this.supabase.client
      .from('operation_media')
      .select('id, category_id, type, src, alt, title, description, sort_order, is_published')
      .in('category_id', ids)
      .eq('is_published', true)
      .order('sort_order');

    if (mediaError) {
      console.warn('[operations] media no disponible:', mediaError.message);
    }

    this.groupsSignal.set(
      this.groupRows((categories as CategoryRow[]), (mediaRows ?? []) as MediaRow[]),
    );
    return true;
  }

  async loadAll(): Promise<void> {
    await this.supabase.clientPromise;
    const { data: categories, error } = await this.supabase.client
      .from('operation_categories')
      .select('id, title, slug, sort_order, is_published')
      .order('sort_order');
    if (error) {
      console.warn('[operations/admin] error de categorías:', error.message);
      throw new Error(error.message);
    }

    const ids = ((categories ?? []) as CategoryRow[]).map((category) => category.id);
    if (ids.length === 0) {
      this.adminGroupsSignal.set([]);
      return;
    }

    const { data: mediaRows, error: mediaError } = await this.supabase.client
      .from('operation_media')
      .select('id, category_id, type, src, alt, title, description, sort_order, is_published')
      .in('category_id', ids)
      .order('sort_order');
    if (mediaError) {
      console.warn('[operations/admin] error de media:', mediaError.message);
      throw new Error(mediaError.message);
    }

    this.adminGroupsSignal.set(
      this.groupRows((categories ?? []) as CategoryRow[], (mediaRows ?? []) as MediaRow[]),
    );
  }

  async refreshAll(): Promise<void> {
    await this.load();
    await this.loadAll().catch(() => undefined);
  }

  private groupRows(categories: CategoryRow[], media: MediaRow[]): OperationGroup[] {
    return categories.map((category) => ({
      id: category.id,
      title: category.title,
      slug: category.slug,
      sortOrder: category.sort_order,
      isPublished: category.is_published,
      media: media
        .filter((item) => item.category_id === category.id)
        .sort((a, b) => a.sort_order - b.sort_order)
        .map((item) => this.toMedia(item)),
    }));
  }

  private toMedia(row: MediaRow): OperationMedia {
    return {
      id: row.id,
      categoryId: row.category_id,
      type: row.type,
      src: this.supabase.resolvePublicUrl('content-images', row.src),
      alt: row.alt,
      title: row.title,
      description: row.description,
      sortOrder: row.sort_order,
      isPublished: row.is_published,
    };
  }

  // ── Categorías ────────────────────────────────────────────────────────────

  async createCategory(input: OperationCategoryInput): Promise<string> {
    await this.supabase.clientPromise;
    const { data, error } = await this.supabase.client
      .from('operation_categories')
      .insert({
        title: input.title.trim(),
        slug: input.slug.trim(),
        sort_order: input.sortOrder,
        is_published: input.isPublished,
      })
      .select('id')
      .single();
    if (error) throw mapWriteError(error);
    return (data as { id: string }).id;
  }

  async updateCategory(id: string, input: OperationCategoryInput): Promise<void> {
    await this.supabase.clientPromise;
    const { error } = await this.supabase.client
      .from('operation_categories')
      .update({
        title: input.title.trim(),
        slug: input.slug.trim(),
        sort_order: input.sortOrder,
        is_published: input.isPublished,
      })
      .eq('id', id);
    if (error) throw mapWriteError(error);
  }

  async deleteCategory(id: string): Promise<void> {
    await this.supabase.clientPromise;
    const { data, error } = await this.supabase.client
      .from('operation_media')
      .select('src')
      .eq('category_id', id);
    if (error) throw new Error(error.message);
    const references = ((data ?? []) as { src: string }[]).map((row) => row.src);

    const { error: deleteError } = await this.supabase.client
      .from('operation_categories')
      .delete()
      .eq('id', id);
    if (deleteError) throw new Error(deleteError.message);

    await this.media.deleteImages(references, 'operations');
  }

  async moveCategory(id: string, direction: -1 | 1): Promise<void> {
    const ordered = [...this.adminGroupsSignal()].sort((a, b) => a.sortOrder - b.sortOrder);
    const index = ordered.findIndex((group) => group.id === id);
    const target = index + direction;
    if (index < 0 || target < 0 || target >= ordered.length) return;

    await this.supabase.clientPromise;
    const { error: firstError } = await this.supabase.client
      .from('operation_categories')
      .update({ sort_order: target + 1 })
      .eq('id', ordered[index].id);
    if (firstError) throw new Error(firstError.message);
    const { error: secondError } = await this.supabase.client
      .from('operation_categories')
      .update({ sort_order: index + 1 })
      .eq('id', ordered[target].id);
    if (secondError) throw new Error(secondError.message);
    await this.loadAll();
  }

  // ── Media ─────────────────────────────────────────────────────────────────

  /**
   * Crea una fila de media subiendo primero el archivo (si se envía). Si el
   * INSERT falla, borra el asset recién subido para no dejar huérfanos.
   */
  async createMediaWithFile(
    categoryId: string,
    input: OperationMediaInput,
    file?: File,
  ): Promise<string> {
    let reference = input.src.trim();
    let uploaded: string | null = null;
    if (file) {
      const result =
        input.type === 'video'
          ? await this.media.uploadVideo(file, 'operations', categoryId, MAX_VIDEO_BYTES)
          : await this.media.uploadImage(file, 'operations', categoryId, MAX_CMS_IMAGE_BYTES);
      reference = result.reference;
      uploaded = result.reference;
    }
    try {
      return await this.createMedia(categoryId, { ...input, src: reference });
    } catch (error) {
      if (uploaded) await this.media.deleteImage(uploaded, 'operations');
      throw error;
    }
  }

  async createMedia(categoryId: string, input: OperationMediaInput): Promise<string> {
    await this.supabase.clientPromise;
    const { data, error } = await this.supabase.client
      .from('operation_media')
      .insert({
        category_id: categoryId,
        type: input.type,
        src: input.src.trim(),
        alt: input.alt.trim(),
        title: input.title?.trim() || null,
        description: input.description?.trim() || null,
        sort_order: input.sortOrder,
        is_published: input.isPublished,
      })
      .select('id')
      .single();
    if (error) throw mapWriteError(error);
    return (data as { id: string }).id;
  }

  async updateMedia(id: string, input: OperationMediaInput): Promise<void> {
    await this.supabase.clientPromise;
    const { error } = await this.supabase.client
      .from('operation_media')
      .update({
        type: input.type,
        src: input.src.trim(),
        alt: input.alt.trim(),
        title: input.title?.trim() || null,
        description: input.description?.trim() || null,
        sort_order: input.sortOrder,
        is_published: input.isPublished,
      })
      .eq('id', id);
    if (error) throw mapWriteError(error);
  }

  async deleteMedia(id: string): Promise<void> {
    await this.supabase.clientPromise;
    const { data, error } = await this.supabase.client
      .from('operation_media')
      .select('src')
      .eq('id', id)
      .maybeSingle();
    if (error) throw new Error(error.message);

    const { error: deleteError } = await this.supabase.client
      .from('operation_media')
      .delete()
      .eq('id', id);
    if (deleteError) throw new Error(deleteError.message);

    await this.media.deleteImage((data as { src: string } | null)?.src, 'operations');
  }

  async moveMedia(id: string, direction: -1 | 1): Promise<void> {
    const group = this.adminGroupsSignal().find((item) =>
      item.media.some((media) => media.id === id),
    );
    if (!group) return;
    const ordered = [...group.media].sort((a, b) => a.sortOrder - b.sortOrder);
    const index = ordered.findIndex((media) => media.id === id);
    const target = index + direction;
    if (index < 0 || target < 0 || target >= ordered.length) return;

    await this.supabase.clientPromise;
    const { error: firstError } = await this.supabase.client
      .from('operation_media')
      .update({ sort_order: target + 1 })
      .eq('id', ordered[index].id);
    if (firstError) throw new Error(firstError.message);
    const { error: secondError } = await this.supabase.client
      .from('operation_media')
      .update({ sort_order: index + 1 })
      .eq('id', ordered[target].id);
    if (secondError) throw new Error(secondError.message);
    await this.loadAll();
  }

  /** Sube una imagen y actualiza `src`; compensa si el UPDATE falla. */
  async uploadMediaImage(mediaId: string, file: File): Promise<void> {
    const previous = this.findMedia(mediaId)?.src ?? null;
    const categoryId = this.findMedia(mediaId)?.categoryId;
    const uploaded = await this.media.uploadImage(
      file,
      'operations',
      categoryId,
      MAX_CMS_IMAGE_BYTES,
    );
    const { error } = await this.supabase.client
      .from('operation_media')
      .update({ src: uploaded.reference, type: 'image' })
      .eq('id', mediaId);
    if (error) {
      await this.media.deleteImage(uploaded.reference, 'operations');
      throw new Error(error.message);
    }
    await this.media.deleteImage(previous, 'operations');
  }

  /** Sube un video y actualiza `src`; compensa si el UPDATE falla. */
  async uploadMediaVideo(mediaId: string, file: File): Promise<void> {
    const current = this.findMedia(mediaId);
    const previous = current?.src ?? null;
    const uploaded = await this.media.uploadVideo(
      file,
      'operations',
      current?.categoryId,
      MAX_VIDEO_BYTES,
    );
    const { error } = await this.supabase.client
      .from('operation_media')
      .update({ src: uploaded.reference, type: 'video' })
      .eq('id', mediaId);
    if (error) {
      await this.media.deleteImage(uploaded.reference, 'operations');
      throw new Error(error.message);
    }
    await this.media.deleteImage(previous, 'operations');
  }

  private findMedia(id: string): OperationMedia | undefined {
    for (const group of this.adminGroupsSignal()) {
      const match = group.media.find((media) => media.id === id);
      if (match) return match;
    }
    return undefined;
  }
}
