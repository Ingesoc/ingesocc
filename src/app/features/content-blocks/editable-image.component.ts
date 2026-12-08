import { Component, computed, inject, input, signal } from '@angular/core';
import { LucideImageUp } from '@lucide/angular';
import { MAX_CMS_IMAGE_BYTES, validateImageFile } from '../../core/image-utils';
import { ContentBlocksService } from './data-access/content-blocks.service';
import { EditModeService } from './edit-mode.service';

@Component({
  selector: 'app-editable-image',
  standalone: true,
  imports: [LucideImageUp],
  templateUrl: './editable-image.component.html',
})
export class EditableImageComponent {
  private readonly blocks = inject(ContentBlocksService);
  private readonly editMode = inject(EditModeService);

  readonly page = input.required<string>();
  readonly sectionKey = input.required<string>();
  readonly fallback = input('');
  readonly alt = input('');

  /** true cuando la imagen llena su contenedor (p. ej. fondo del hero). */
  readonly fill = input(false);

  /**
   * true para la imagen candidata a LCP (p. ej. el fondo del hero): añade
   * `fetchpriority="high"` para que el navegador la baje antes que el resto.
   */
  readonly priority = input(false);

  /** Clases extra aplicadas a la <img> (opacidad, object-fit, etc.). */
  readonly imageClass = input('');

  /** Clases extra aplicadas al contenedor (p. ej. aspect-square para el equipo). */
  readonly containerClass = input('');

  /**
   * Posición del contenedor: `absolute inset-0` cuando la imagen llena su
   * contenedor (fondo del hero), `relative` en el resto. Se aplica UNA sola
   * clase de posición para no dejar el wrapper en flujo (evita CLS en el hero).
   */
  readonly wrapperClass = computed(() =>
    [this.fill() ? 'absolute inset-0' : 'relative', this.containerClass()].filter(Boolean).join(' '),
  );

  /** fetchpriority solo se emite cuando el componente lo pide (hero/LCP). */
  readonly fetchPriority = computed(() => (this.priority() ? 'high' : undefined));

  readonly isEditingMode = this.editMode.isEditing;

  readonly image = computed(() => this.blocks.image(this.page(), this.sectionKey(), this.fallback()));

  readonly uploading = signal(false);
  readonly error = signal('');

  /**
   * Reemplaza la imagen del bloque: valida, sube a Cloudinary (vía
   * ContentBlocksService) y persiste la `secure_url` en `value_image_path`.
   * Si el guardado del bloque falla, se borra el asset recién subido para no
   * dejar huérfanos.
   */
  async onFileSelected(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;

    const invalid = validateImageFile(file, MAX_CMS_IMAGE_BYTES);
    if (invalid) {
      this.error.set(invalid);
      return;
    }

    this.uploading.set(true);
    this.error.set('');

    let uploaded: string | null = null;
    try {
      const previous = this.blocks.block?.(this.page(), this.sectionKey())?.valueImagePath ?? null;
      uploaded = await this.blocks.uploadContentImage(file);
      await this.blocks.updateBlock(this.page(), this.sectionKey(), { valueImagePath: uploaded });
      await this.blocks.removeContentImage(previous, uploaded);
    } catch (err) {
      if (uploaded) await this.blocks.removeContentImage(uploaded);
      this.error.set(err instanceof Error ? err.message : 'No se pudo subir la imagen.');
    } finally {
      this.uploading.set(false);
    }
  }
}
