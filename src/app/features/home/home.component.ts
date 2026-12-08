import { Component, computed, effect, inject } from '@angular/core';
import { DOCUMENT } from '@angular/common';
import { RouterLink } from '@angular/router';
import { LucideArrowUpRight, LucideChevronDown, LucideMessageCircle, LucideStar } from '@lucide/angular';
import { ContentBlocksService } from '../content-blocks/data-access/content-blocks.service';
import { EditableTextComponent } from '../content-blocks/editable-text.component';
import { EditableImageComponent } from '../content-blocks/editable-image.component';
import { ProjectsService } from '../projects/data-access/projects.service';
import { ServicesService } from '../services/data-access/services.service';
import { TestimonialsService } from '../testimonials/data-access/testimonials.service';
import { ProjectCardComponent } from '../projects/public/project-card.component';
import { CounterDirective, IconMotionDirective, RevealDirective } from '../../shared/icons';
import { OPERACIONES } from '../about/operaciones.data';
import { CONTACT } from '../../core/site-config';
import { CLOUDINARY_TRANSFORMS, withCloudinaryTransform } from '../../core/cloudinary-urls';
import { safeHref } from '../../core/url-utils';

/** Cómo trabajamos (Fase 2). Copy [PENDIENTE: validar con el cliente]. */
const PROCESS_STEPS = [
  {
    n: '01',
    title: 'Diseño',
    description: 'Levantamiento, planimetría y conceptualización del proyecto a la medida de sus objetivos.',
  },
  {
    n: '02',
    title: 'Ingeniería',
    description: 'Cálculo estructural, memoria técnica y planos de detalle listos para ejecutar.',
  },
  {
    n: '03',
    title: 'Construcción',
    description: 'Ejecución y control en obra con seguimiento permanente de calidad y seguridad.',
  },
  {
    n: '04',
    title: 'Entrega',
    description: 'Puesta en marcha, documentación y acompañamiento después del cierre.',
  },
] as const;

/** Composición editorial del mosaico de destacados (Home).
 *
 *  Bloques de 3 tarjetas que se alternan para que 6+ proyectos no repitan
 *  ritmo visual:
 *    - Bloque A (apaisado): un protagonista grande 7×2 + dos apaisados 5/5.
 *    - Bloque B (vertical): tres tarjetas altas 4×2.
 *  Si el total no es múltiplo de 3, el resto se resuelve sin dejar huecos
 *  en la cuadrícula: 1 → banda completa 12×2; 2 → dos mitades 6×2.
 */
const BLOCK_A = ['md:col-span-7 md:row-span-2', 'md:col-span-5', 'md:col-span-5'];
const BLOCK_B = ['md:col-span-4 md:row-span-2', 'md:col-span-4 md:row-span-2', 'md:col-span-4 md:row-span-2'];

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [RouterLink, LucideArrowUpRight, LucideChevronDown, LucideMessageCircle, LucideStar, ProjectCardComponent, CounterDirective, IconMotionDirective, RevealDirective, EditableTextComponent, EditableImageComponent],
  templateUrl: './home.component.html',
})
export class HomeComponent {
  private readonly blocks = inject(ContentBlocksService);
  private readonly projects = inject(ProjectsService);
  private readonly services = inject(ServicesService);
  private readonly testimonials = inject(TestimonialsService);
  private readonly document = inject(DOCUMENT);

  readonly heroTitle = computed(() =>
    this.blocks.text('home', 'hero.title', 'Ingeniería estructural de alta precisión. Proyectos que perduran.'),
  );
  readonly heroSubtitle = computed(() => this.blocks.text('home', 'hero.subtitle', ''));
  readonly heroCtaLabel = computed(() => this.blocks.text('home', 'hero.cta_label', 'Hablemos'));
  readonly heroBackground = computed(() =>
    withCloudinaryTransform(
      this.blocks.image('home', 'hero.background_image', ''),
      CLOUDINARY_TRANSFORMS.hero,
    ),
  );

  constructor() {
    effect(() => {
      const url = this.heroBackground();
      if (!url) return;
      const id = 'preload-hero-home';
      if (this.document.getElementById(id)) return;
      const link = this.document.createElement('link');
      link.id = id;
      link.rel = 'preload';
      link.as = 'image';
      link.href = url;
      link.setAttribute('fetchpriority', 'high');
      link.setAttribute('imagesizes', '100vw');
      this.document.head.appendChild(link);
    });
  }



  readonly years = computed(() => this.blocks.number('home', 'stats.years_experience', 30));
  readonly sectorsServed = computed(() => this.blocks.number('home', 'stats.sectors_served', 8));

  readonly capacidadTitle = computed(() => this.blocks.text('home', 'capacidad.title', 'Nuestra Capacidad a su Servicio'));
  readonly capacidadDescription = computed(() => this.blocks.text('home', 'capacidad.description', ''));
  readonly capacidadCards = computed(() => [
    {
      key: 'card1',
      title: this.blocks.text('home', 'capacidad.card1.title'),
      description: this.blocks.text('home', 'capacidad.card1.description'),
    },
    {
      key: 'card2',
      title: this.blocks.text('home', 'capacidad.card2.title'),
      description: this.blocks.text('home', 'capacidad.card2.description'),
    },
    {
      key: 'card3',
      title: this.blocks.text('home', 'capacidad.card3.title'),
      description: this.blocks.text('home', 'capacidad.card3.description'),
    },
  ]);

  readonly ctaTitle = computed(() => this.blocks.text('home', 'cta.title', '¿Tiene un proyecto en mente?'));
  readonly ctaLabel = computed(() => this.blocks.text('global', 'cta_label', 'Solicitar Cotización'));

  /** CTA de WhatsApp del CTA final (contact.whatsapp; fallo: dato real verificado). */
  readonly whatsappUrl = computed(
    () => safeHref(this.blocks.text('contact', 'whatsapp', CONTACT.whatsapp)) ?? CONTACT.whatsapp,
  );

  /** Solo `featured = true`, ordenados por sort_order (plan 1.2.2). */
  readonly featuredProjects = this.projects.featured;

  readonly previewServices = computed(() => this.services.published().slice(0, 3));

  /** Solo testimonios publicados (RLS ya filtra); la sección se oculta si no hay. */
  readonly testimonios = this.testimonials.published;

  /** Enumeración del CTA final: "07" si existe la sección de testimonios. */
  readonly ctaKicker = computed(() => (this.testimonios().length > 0 ? '07' : '06'));

  /** ¿El testimonio tiene valoración para mostrar? (evita `!=` en el template). */
  isStarred(rating: number | null): boolean {
    return rating !== null;
  }

  /** ¿La estrella `star` (1–5) se pinta rellena para esta valoración? */
  starFilled(star: number, rating: number | null): boolean {
    return rating !== null && star <= rating;
  }

  readonly processSteps = PROCESS_STEPS;

  /** Primeras imágenes reales de obra para la preview de Operaciones (q_auto/f_auto). */
  readonly operacionesPreview = computed(() =>
    OPERACIONES.flatMap((group) => group.media)
      .filter((media) => media.type === 'image')
      .slice(0, 4)
      .map((media) => ({
        src: withCloudinaryTransform(media.src, CLOUDINARY_TRANSFORMS.gallery),
        alt: media.alt,
      })),
  );

  /** Span de la tarjeta `index` dentro del mosaico (ver patrón arriba). */
  masonryClass(index: number, total: number): string {
    const full = Math.floor(total / 3) * 3;
    if (index < full) {
      const group = Math.floor(index / 3);
      return (group % 2 === 0 ? BLOCK_A : BLOCK_B)[index % 3];
    }
    const tail = total - full; // total % 3 ∈ {1, 2}
    return tail === 1 ? 'md:col-span-12 md:row-span-2' : 'md:col-span-6 md:row-span-2';
  }
}