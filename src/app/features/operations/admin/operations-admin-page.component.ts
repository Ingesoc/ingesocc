import { Component, OnInit, inject, signal } from '@angular/core';
import {
  LucideArrowDown,
  LucideArrowUp,
  LucidePencil,
  LucidePlus,
  LucideTrash2,
  LucideUpload,
  LucideX,
} from '@lucide/angular';
import { OperationsService } from '../data-access/operations.service';
import type {
  OperationCategoryInput,
  OperationGroup,
  OperationMedia,
  OperationMediaInput,
  OperationMediaType,
} from '../data-access/operation.model';
import { slugify } from '../../../core/slugify';
import { MAX_CMS_IMAGE_BYTES, validateImageFile } from '../../../core/image-utils';
import { MAX_VIDEO_BYTES, validateVideoFile } from '../../../core/video-utils';

@Component({
  selector: 'app-operations-admin-page',
  standalone: true,
  imports: [
    LucidePlus,
    LucidePencil,
    LucideTrash2,
    LucideArrowUp,
    LucideArrowDown,
    LucideUpload,
    LucideX,
  ],
  templateUrl: './operations-admin-page.component.html',
})
export class OperationsAdminPageComponent implements OnInit {
  private readonly operations = inject(OperationsService);

  readonly groups = this.operations.adminGroups;
  readonly loading = signal(true);
  readonly error = signal('');
  readonly notice = signal('');

  readonly categoryEditorOpen = signal(false);
  readonly editingCategoryId = signal<string | null>(null);
  readonly categoryTitle = signal('');
  readonly categorySlug = signal('');
  readonly categoryOrder = signal(1);
  readonly categoryPublished = signal(true);
  readonly categorySaving = signal(false);

  readonly mediaCategoryId = signal<string | null>(null);
  readonly editingMediaId = signal<string | null>(null);
  readonly mediaType = signal<OperationMediaType>('image');
  readonly mediaSrc = signal('');
  readonly mediaAlt = signal('');
  readonly mediaTitle = signal('');
  readonly mediaDescription = signal('');
  readonly mediaOrder = signal(1);
  readonly mediaPublished = signal(true);
  readonly mediaFile = signal<File | null>(null);
  readonly mediaSaving = signal(false);

  private slugTouched = false;

  async ngOnInit(): Promise<void> {
    try {
      await this.operations.refreshAll();
    } catch {
      this.error.set('No se pudieron cargar las operaciones.');
    } finally {
      this.loading.set(false);
    }
  }

  // ── Categorías ────────────────────────────────────────────────────────────

  startCreateCategory(): void {
    this.editingCategoryId.set(null);
    this.slugTouched = false;
    this.categoryTitle.set('');
    this.categorySlug.set('');
    this.categoryOrder.set(
      this.groups().reduce((max, group) => Math.max(max, group.sortOrder), 0) + 1,
    );
    this.categoryPublished.set(true);
    this.error.set('');
    this.notice.set('');
    this.categoryEditorOpen.set(true);
    this.closeMediaEditor();
  }

  startEditCategory(group: OperationGroup): void {
    this.editingCategoryId.set(group.id);
    this.slugTouched = true;
    this.categoryTitle.set(group.title);
    this.categorySlug.set(group.slug);
    this.categoryOrder.set(group.sortOrder);
    this.categoryPublished.set(group.isPublished);
    this.error.set('');
    this.notice.set('');
    this.categoryEditorOpen.set(true);
    this.closeMediaEditor();
  }

  onCategoryTitle(value: string): void {
    this.categoryTitle.set(value);
    if (!this.slugTouched) this.categorySlug.set(slugify(value));
  }

  onCategorySlug(value: string): void {
    this.slugTouched = true;
    this.categorySlug.set(value);
  }

  closeCategoryEditor(): void {
    this.categoryEditorOpen.set(false);
    this.editingCategoryId.set(null);
  }

  async saveCategory(): Promise<void> {
    if (this.categorySaving()) return;
    const input: OperationCategoryInput = {
      title: this.categoryTitle().trim(),
      slug: this.categorySlug().trim(),
      sortOrder: Number(this.categoryOrder()) || 0,
      isPublished: this.categoryPublished(),
    };
    if (!input.title || !input.slug) {
      this.error.set('Título y slug son obligatorios.');
      return;
    }
    this.categorySaving.set(true);
    this.error.set('');
    try {
      if (this.editingCategoryId()) {
        await this.operations.updateCategory(this.editingCategoryId()!, input);
      } else {
        await this.operations.createCategory(input);
      }
      await this.operations.refreshAll();
      this.notice.set('Categoría guardada.');
      this.closeCategoryEditor();
    } catch (err) {
      this.error.set(err instanceof Error ? err.message : 'No se pudo guardar la categoría.');
    } finally {
      this.categorySaving.set(false);
    }
  }

  async deleteCategory(group: OperationGroup): Promise<void> {
    if (
      !window.confirm(
        `¿Eliminar la categoría "${group.title}" y sus ${group.media.length} archivo(s)?`,
      )
    ) {
      return;
    }
    this.error.set('');
    try {
      await this.operations.deleteCategory(group.id);
      await this.operations.refreshAll();
      this.notice.set('Categoría eliminada.');
    } catch (err) {
      this.error.set(err instanceof Error ? err.message : 'No se pudo eliminar la categoría.');
    }
  }

  async moveCategory(id: string, direction: -1 | 1): Promise<void> {
    this.error.set('');
    try {
      await this.operations.moveCategory(id, direction);
      await this.operations.refreshAll();
    } catch (err) {
      this.error.set(err instanceof Error ? err.message : 'No se pudo reordenar.');
    }
  }

  // ── Media ─────────────────────────────────────────────────────────────────

  startCreateMedia(categoryId: string): void {
    this.mediaCategoryId.set(categoryId);
    this.editingMediaId.set(null);
    const group = this.groups().find((item) => item.id === categoryId);
    this.mediaType.set('image');
    this.mediaSrc.set('');
    this.mediaAlt.set('');
    this.mediaTitle.set('');
    this.mediaDescription.set('');
    this.mediaOrder.set((group?.media.length ?? 0) + 1);
    this.mediaPublished.set(true);
    this.mediaFile.set(null);
    this.error.set('');
    this.notice.set('');
  }

  startEditMedia(categoryId: string, media: OperationMedia): void {
    this.mediaCategoryId.set(categoryId);
    this.editingMediaId.set(media.id);
    this.mediaType.set(media.type);
    this.mediaSrc.set(media.src);
    this.mediaAlt.set(media.alt);
    this.mediaTitle.set(media.title ?? '');
    this.mediaDescription.set(media.description ?? '');
    this.mediaOrder.set(media.sortOrder);
    this.mediaPublished.set(media.isPublished);
    this.mediaFile.set(null);
    this.error.set('');
    this.notice.set('');
  }

  closeMediaEditor(): void {
    this.mediaCategoryId.set(null);
    this.editingMediaId.set(null);
    this.mediaFile.set(null);
  }

  onMediaType(value: string): void {
    const type: OperationMediaType = value === 'video' ? 'video' : 'image';
    this.mediaType.set(type);
    this.mediaFile.set(null);
  }

  onMediaFile(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    const invalid =
      this.mediaType() === 'video'
        ? validateVideoFile(file, MAX_VIDEO_BYTES)
        : validateImageFile(file, MAX_CMS_IMAGE_BYTES);
    if (invalid) {
      this.error.set(invalid);
      this.mediaFile.set(null);
      return;
    }
    this.error.set('');
    this.mediaFile.set(file);
  }

  async saveMedia(): Promise<void> {
    if (this.mediaSaving()) return;
    const categoryId = this.mediaCategoryId();
    if (!categoryId) return;

    const input: OperationMediaInput = {
      type: this.mediaType(),
      src: this.mediaSrc().trim(),
      alt: this.mediaAlt().trim(),
      title: this.mediaTitle().trim() || null,
      description: this.mediaDescription().trim() || null,
      sortOrder: Number(this.mediaOrder()) || 0,
      isPublished: this.mediaPublished(),
    };
    if (!this.editingMediaId() && !this.mediaFile() && !input.src) {
      this.error.set('Sube un archivo o escribe la URL del recurso.');
      return;
    }

    this.mediaSaving.set(true);
    this.error.set('');
    try {
      if (this.editingMediaId()) {
        await this.operations.updateMedia(this.editingMediaId()!, input);
      } else {
        await this.operations.createMediaWithFile(
          categoryId,
          input,
          this.mediaFile() ?? undefined,
        );
      }
      await this.operations.refreshAll();
      this.notice.set('Archivo guardado.');
      this.closeMediaEditor();
    } catch (err) {
      this.error.set(err instanceof Error ? err.message : 'No se pudo guardar el archivo.');
    } finally {
      this.mediaSaving.set(false);
    }
  }

  async replaceMediaFile(event: Event, media: OperationMedia): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;

    const invalid =
      media.type === 'video'
        ? validateVideoFile(file, MAX_VIDEO_BYTES)
        : validateImageFile(file, MAX_CMS_IMAGE_BYTES);
    if (invalid) {
      this.error.set(invalid);
      return;
    }

    this.error.set('');
    try {
      if (media.type === 'video') {
        await this.operations.uploadMediaVideo(media.id, file);
      } else {
        await this.operations.uploadMediaImage(media.id, file);
      }
      await this.operations.refreshAll();
      this.notice.set('Archivo reemplazado.');
    } catch (err) {
      this.error.set(err instanceof Error ? err.message : 'No se pudo reemplazar el archivo.');
    }
  }

  async deleteMedia(media: OperationMedia): Promise<void> {
    if (!window.confirm('¿Eliminar este archivo de la galería?')) return;
    this.error.set('');
    try {
      await this.operations.deleteMedia(media.id);
      await this.operations.refreshAll();
      this.notice.set('Archivo eliminado.');
    } catch (err) {
      this.error.set(err instanceof Error ? err.message : 'No se pudo eliminar el archivo.');
    }
  }

  async moveMedia(media: OperationMedia, direction: -1 | 1): Promise<void> {
    this.error.set('');
    try {
      await this.operations.moveMedia(media.id, direction);
      await this.operations.refreshAll();
    } catch (err) {
      this.error.set(err instanceof Error ? err.message : 'No se pudo reordenar.');
    }
  }

  trackMedia(_index: number, media: OperationMedia): string {
    return media.id;
  }
}
