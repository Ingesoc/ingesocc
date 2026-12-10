import { Component, OnInit, computed, inject, signal } from '@angular/core';
import {
  LucideArrowDown,
  LucideArrowUp,
  LucidePencil,
  LucidePlus,
  LucideTrash2,
  LucideUpload,
  LucideX,
} from '@lucide/angular';
import { SectorsService } from '../data-access/sectors.service';
import type { SectorInput } from '../data-access/sector.model';
import { slugify } from '../../../core/slugify';
import {
  MAX_CMS_IMAGE_BYTES,
  validateImageFile,
} from '../../../core/image-utils';

@Component({
  selector: 'app-sectors-admin-page',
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
  templateUrl: './sectors-admin-page.component.html',
})
export class SectorsAdminPageComponent implements OnInit {
  private readonly sectors = inject(SectorsService);

  readonly items = this.sectors.adminSectors;
  readonly loading = signal(true);
  readonly error = signal('');
  readonly notice = signal('');
  readonly editorOpen = signal(false);
  readonly editingId = signal<string | null>(null);
  readonly saving = signal(false);
  readonly uploading = signal(false);

  readonly title = signal('');
  readonly slug = signal('');
  readonly description = signal('');
  readonly sortOrder = signal(1);
  readonly published = signal(true);

  private slugTouched = false;

  readonly editorImage = computed(() => {
    const id = this.editingId();
    return id ? (this.items().find((item) => item.id === id)?.imageUrl ?? '') : '';
  });

  async ngOnInit(): Promise<void> {
    try {
      await this.sectors.refreshAll();
    } catch {
      this.error.set('No se pudieron cargar los sectores.');
    } finally {
      this.loading.set(false);
    }
  }

  startCreate(): void {
    this.editingId.set(null);
    this.slugTouched = false;
    this.title.set('');
    this.slug.set('');
    this.description.set('');
    this.sortOrder.set(
      this.items().reduce((max, item) => Math.max(max, item.sortOrder), 0) + 1,
    );
    this.published.set(true);
    this.error.set('');
    this.notice.set('');
    this.editorOpen.set(true);
  }

  startEdit(id: string): void {
    const item = this.items().find((sector) => sector.id === id);
    if (!item) return;
    this.editingId.set(item.id);
    this.slugTouched = true;
    this.title.set(item.title);
    this.slug.set(item.slug);
    this.description.set(item.description);
    this.sortOrder.set(item.sortOrder);
    this.published.set(item.isPublished);
    this.error.set('');
    this.notice.set('');
    this.editorOpen.set(true);
  }

  onTitleInput(value: string): void {
    this.title.set(value);
    if (!this.slugTouched) this.slug.set(slugify(value));
  }

  onSlugInput(value: string): void {
    this.slugTouched = true;
    this.slug.set(value);
  }

  closeEditor(): void {
    this.editorOpen.set(false);
    this.editingId.set(null);
  }

  async save(): Promise<void> {
    if (this.saving()) return;
    const input: SectorInput = {
      title: this.title().trim(),
      slug: this.slug().trim(),
      description: this.description().trim(),
      imagePath: null,
      sortOrder: Number(this.sortOrder()) || 0,
      isPublished: this.published(),
    };
    if (!input.title || !input.slug) {
      this.error.set('Título y slug son obligatorios.');
      return;
    }

    this.saving.set(true);
    this.error.set('');
    try {
      const current = this.items().find((item) => item.id === this.editingId());
      input.imagePath = current?.imagePath ?? null;
      if (this.editingId()) {
        await this.sectors.updateSector(this.editingId()!, input);
      } else {
        await this.sectors.createSector(input);
      }
      await this.sectors.refreshAll();
      this.notice.set('Sector guardado.');
      this.closeEditor();
    } catch (err) {
      this.error.set(err instanceof Error ? err.message : 'No se pudo guardar el sector.');
    } finally {
      this.saving.set(false);
    }
  }

  async onImageSelected(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    const id = this.editingId();
    if (!file || !id) return;

    const invalid = validateImageFile(file, MAX_CMS_IMAGE_BYTES);
    if (invalid) {
      this.error.set(invalid);
      return;
    }

    this.uploading.set(true);
    this.error.set('');
    try {
      await this.sectors.uploadSectorImage(id, file);
      await this.sectors.refreshAll();
      this.notice.set('Portada actualizada.');
    } catch (err) {
      this.error.set(err instanceof Error ? err.message : 'No se pudo subir la portada.');
    } finally {
      this.uploading.set(false);
    }
  }

  async removeImage(): Promise<void> {
    const id = this.editingId();
    if (!id || this.uploading()) return;
    this.uploading.set(true);
    this.error.set('');
    try {
      await this.sectors.removeSectorImage(id);
      await this.sectors.refreshAll();
    } catch (err) {
      this.error.set(err instanceof Error ? err.message : 'No se pudo quitar la portada.');
    } finally {
      this.uploading.set(false);
    }
  }

  async move(id: string, direction: -1 | 1): Promise<void> {
    this.error.set('');
    try {
      await this.sectors.moveSector(id, direction);
      await this.sectors.refreshAll();
    } catch (err) {
      this.error.set(err instanceof Error ? err.message : 'No se pudo reordenar.');
    }
  }

  async remove(id: string, name: string): Promise<void> {
    if (!window.confirm(`¿Eliminar el sector "${name}"?`)) return;
    this.error.set('');
    try {
      await this.sectors.deleteSector(id);
      await this.sectors.refreshAll();
    } catch (err) {
      this.error.set(err instanceof Error ? err.message : 'No se pudo eliminar el sector.');
    }
  }
}
