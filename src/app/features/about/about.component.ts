import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LucideArrowUpRight, LucideEye, LucideMessageCircle, LucideShieldCheck, LucideTarget } from '@lucide/angular';
import { LightboxComponent } from '../../shared/components/lightbox.component';
import { IconMotionDirective, LineDrawDirective, RevealDirective } from '../../shared/icons';
import { ContentBlocksService } from '../content-blocks/data-access/content-blocks.service';
import { EditableTextComponent } from '../content-blocks/editable-text.component';
import { EditableImageComponent } from '../content-blocks/editable-image.component';
import { OperationsService } from '../operations/data-access/operations.service';
import { CLOUDINARY_TRANSFORMS, withCloudinaryTransform } from '../../core/cloudinary-urls';
import { CONTACT } from '../../core/site-config';
import { safeHref } from '../../core/url-utils';

/** Slots fijos del timeline (plan 1.4): el admin edita el contenido, no la estructura. */
const TIMELINE_KEYS = ['item1', 'item2', 'item3', 'item4'] as const;

/** Slots fijos del equipo (plan 1.4): 3 miembros editables, sin añadir/quitar sin cambio de código. */
const TEAM_KEYS = ['member1', 'member2', 'member3'] as const;

/**
 * Slots fijos de certificaciones/licencias (plan 1.4): 4 cupos editables vía CMS.
 * El cliente los llena en /admin; sin título no se renderiza la tarjeta (el
 * sitio público nunca muestra certificaciones inventadas).
 */
const CERT_KEYS = ['item1', 'item2', 'item3', 'item4'] as const;

@Component({
  selector: 'app-about',
  standalone: true,
  imports: [
    RouterLink,
    LucideArrowUpRight,
    LucideEye,
    LucideMessageCircle,
    LucideShieldCheck,
    LucideTarget,
    LightboxComponent,
    IconMotionDirective,
    LineDrawDirective,
    RevealDirective,
    EditableTextComponent,
    EditableImageComponent,
  ],
  templateUrl: './about.component.html',
})
export class AboutComponent {
  private readonly blocks = inject(ContentBlocksService);
  private readonly operations = inject(OperationsService);

  readonly heroTitle = computed(() => this.blocks.text('about', 'hero.title', 'Quiénes Somos'));
  readonly heroSubtitle = computed(() => this.blocks.text('about', 'hero.subtitle', ''));
  readonly heroBackground = computed(() =>
    withCloudinaryTransform(
      this.blocks.image('about', 'hero.background_image'),
      CLOUDINARY_TRANSFORMS.hero,
    ),
  );
  readonly historiaImage = computed(() =>
    withCloudinaryTransform(
      this.blocks.image('about', 'historia.image'),
      CLOUDINARY_TRANSFORMS.hero,
    ),
  );
  readonly historiaText = computed(() => this.blocks.text('about', 'historia.text'));
  readonly mision = computed(() => this.blocks.text('about', 'mision.text'));
  readonly vision = computed(() => this.blocks.text('about', 'vision.text'));
  readonly valores = computed(() => this.blocks.text('about', 'valores.text'));

  readonly timeline = computed(() =>
    TIMELINE_KEYS.map((key) => ({
      key,
      year: this.blocks.number('about', `timeline.${key}.year`),
      title: this.blocks.text('about', `timeline.${key}.title`),
    })),
  );

  /** WhatsApp del CTA final (contact.whatsapp; fallo: dato real verificado). */
  readonly whatsappUrl = computed(
    () => safeHref(this.blocks.text('contact', 'whatsapp', CONTACT.whatsapp)) ?? CONTACT.whatsapp,
  );

  readonly team = computed(() =>
    TEAM_KEYS.map((key) => {
      const name = this.blocks.text('about', `equipo.${key}.name`);
      const words = name.trim().split(/\s+/).filter(Boolean);
      const initials =
        words.length >= 2 ? words[0][0] + words[words.length - 1][0] : (words[0]?.[0] ?? '');
      return {
        key,
        name,
        role: this.blocks.text('about', `equipo.${key}.role`),
        initials: initials.toUpperCase(),
        photo: withCloudinaryTransform(
          this.blocks.image('about', `equipo.${key}.photo`),
          CLOUDINARY_TRANSFORMS.thumbnail,
        ),
      };
    }),
  );

  /**
   * Certificaciones/licencias cargadas por el cliente desde el CMS.
   * Solo se listan las que tienen título: los cupos vacíos no se publican.
   */
  readonly certificaciones = computed(() =>
    CERT_KEYS.map((key) => ({
      key,
      title: this.blocks.text('about', `certificaciones.${key}.title`).trim(),
      issuer: this.blocks.text('about', `certificaciones.${key}.issuer`).trim(),
      link: safeHref(this.blocks.text('about', `certificaciones.${key}.link`)),
      logo: withCloudinaryTransform(
        this.blocks.image('about', `certificaciones.${key}.logo`),
        CLOUDINARY_TRANSFORMS.thumbnail,
      ),
    })).filter((cert) => cert.title !== ''),
  );

  // ── Operaciones en ejecución (galería con lightbox) ────────

  /** URL optimizada por el CDN de Cloudinary (las que no son Cloudinary pasan intactas). */
  private urlOptimizada(src: string): string {
    return withCloudinaryTransform(src, CLOUDINARY_TRANSFORMS.gallery);
  }

  /** Grupos con letra de sección e índice plano precalculado por imagen (lightbox). */
  readonly operacionesGrupos = computed(() => {
    const letras = ['A', 'B', 'C', 'D', 'E', 'F'];
    let flat = 0;
    return this.operations.published().map((grupo, g) => ({
      key: grupo.id,
      label: grupo.title,
      letter: letras[g] ?? String(g + 1),
      media: grupo.media.map((m) => ({
        ...m,
        src: m.type === 'image' ? this.urlOptimizada(m.src) : m.src,
        index: m.type === 'image' ? flat++ : -1,
      })),
    }));
  });

  /** Vista plana (solo imágenes) para la navegación del lightbox. */
  readonly operacionesImages = computed(() =>
    this.operations
      .published()
      .flatMap((grupo) =>
        grupo.media
          .filter((m) => m.type === 'image')
          .map((m) => ({ ...m, src: this.urlOptimizada(m.src) })),
      ),
  );

  /** Imágenes mapeadas al contrato del lightbox compartido (`LightboxImage`). */
  readonly lightboxImages = computed(() =>
    this.operacionesImages().map((image) => ({ src: image.src, alt: image.alt })),
  );

  /** Índice (sobre `operacionesImages`) abierto en el lightbox; null = cerrado. */
  readonly lightboxIndex = signal<number | null>(null);

  openLightbox(index: number): void {
    this.lightboxIndex.set(index);
  }

  closeLightbox(): void {
    this.lightboxIndex.set(null);
  }
}