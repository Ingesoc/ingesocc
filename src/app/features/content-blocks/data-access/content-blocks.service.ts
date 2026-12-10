import { Injectable, computed, inject, signal } from '@angular/core';
import { SupabaseService } from '../../../core/supabase.service';
import { CloudinaryService } from '../../../core/cloudinary.service';
import { MAX_CMS_IMAGE_BYTES } from '../../../core/image-utils';
import type { ContentBlock } from './content-block.model';

/**
 * Contenido editable del sitio (tabla `content_blocks` del plan, sección 1.4).
 *
 * Al iniciar intenta cargar las filas reales desde Supabase. Si la tabla no
 * existe todavía (schema.sql sin aplicar) o devuelve vacío, mantiene el seed
 * estático como respaldo para que el sitio nunca quede roto.
 */
const SEED_CONTENT_BLOCKS: ContentBlock[] = [
  // ---- global (header/footer de todas las páginas) ----
  { page: 'global', sectionKey: 'cta_label', type: 'text', valueText: 'Solicitar Cotización', valueNumber: null, valueImagePath: null },
  { page: 'global', sectionKey: 'social_linkedin', type: 'text', valueText: 'https://www.linkedin.com/company/ingesocc', valueNumber: null, valueImagePath: null },
  { page: 'global', sectionKey: 'social_facebook', type: 'text', valueText: 'https://www.facebook.com/ingesocc', valueNumber: null, valueImagePath: null },
  { page: 'global', sectionKey: 'social_instagram', type: 'text', valueText: 'https://www.instagram.com/ingesocc', valueNumber: null, valueImagePath: null },

  // ---- home ----
  { page: 'home', sectionKey: 'hero.title', type: 'text', valueText: 'Ingeniería estructural de alta precisión. Proyectos que perduran.', valueNumber: null, valueImagePath: null },
  { page: 'home', sectionKey: 'hero.subtitle', type: 'text', valueText: 'Diseñamos y ejecutamos proyectos con precisión, propósito y una visión que permanece.', valueNumber: null, valueImagePath: null },
  { page: 'home', sectionKey: 'hero.cta_label', type: 'text', valueText: 'Hablemos', valueNumber: null, valueImagePath: null },
  { page: 'home', sectionKey: 'hero.background_image', type: 'image', valueText: null, valueNumber: null, valueImagePath: 'https://images.unsplash.com/photo-1541888946425-d81bb19240f5?auto=format&fit=crop&w=1600&q=80' },
  { page: 'home', sectionKey: 'stats.years_experience', type: 'number', valueText: null, valueNumber: 30, valueImagePath: null },
  { page: 'home', sectionKey: 'stats.sectors_served', type: 'number', valueText: null, valueNumber: 8, valueImagePath: null },
  { page: 'home', sectionKey: 'capacidad.title', type: 'text', valueText: 'Nuestra Capacidad a su Servicio', valueNumber: null, valueImagePath: null },
  { page: 'home', sectionKey: 'capacidad.description', type: 'text', valueText: 'Ejecutamos proyectos de infraestructura, industria y salud con equipo técnico propio, taller de fabricación metálica y procesos de calidad.', valueNumber: null, valueImagePath: null },
  { page: 'home', sectionKey: 'capacidad.card1.title', type: 'text', valueText: 'Experiencia Técnica', valueNumber: null, valueImagePath: null },
  { page: 'home', sectionKey: 'capacidad.card1.description', type: 'text', valueText: 'Experiencia técnica: más de 30 años.', valueNumber: null, valueImagePath: null },
  { page: 'home', sectionKey: 'capacidad.card2.title', type: 'text', valueText: 'Fabricación de estructuras metálicas', valueNumber: null, valueImagePath: null },
  { page: 'home', sectionKey: 'capacidad.card2.description', type: 'text', valueText: 'Taller propio para estructuras y componentes metálicos fabricados a medida con control de calidad.', valueNumber: null, valueImagePath: null },
  { page: 'home', sectionKey: 'capacidad.card3.title', type: 'text', valueText: 'Ingeniería de Precisión', valueNumber: null, valueImagePath: null },
  { page: 'home', sectionKey: 'capacidad.card3.description', type: 'text', valueText: 'Diseño y cálculo estructural bajo estándares exigentes para obras seguras, eficientes y duraderas.', valueNumber: null, valueImagePath: null },
  { page: 'home', sectionKey: 'cta.title', type: 'text', valueText: '¿Tiene un proyecto en mente?', valueNumber: null, valueImagePath: null },

  // ---- about (Quiénes Somos) ----
  { page: 'about', sectionKey: 'hero.title', type: 'text', valueText: 'Quiénes Somos', valueNumber: null, valueImagePath: null },
  { page: 'about', sectionKey: 'hero.subtitle', type: 'text', valueText: 'Nuestra Trayectoria y Compromiso', valueNumber: null, valueImagePath: null },
  { page: 'about', sectionKey: 'hero.background_image', type: 'image', valueText: null, valueNumber: null, valueImagePath: 'https://images.unsplash.com/photo-1503387762-592deb58ef4e?auto=format&fit=crop&w=1600&q=80' },
  { page: 'about', sectionKey: 'historia.image', type: 'image', valueText: null, valueNumber: null, valueImagePath: 'https://images.unsplash.com/photo-1590579491624-f98f36d4c763?auto=format&fit=crop&w=1200&q=85' },
  { page: 'about', sectionKey: 'historia.text', type: 'richtext', valueText: 'Somos una empresa familiar especializada en diseño, construcción, fabricación y montaje en los sectores de salud, industria, vivienda e infraestructura. Nuestro equipo suma más de 30 años de experiencia estructural, más de 20 años de recorrido conjunto en proyectos exigentes y de consolidación institucional, manteniendo siempre la calidad técnica y el rigor en cada detalle.', valueNumber: null, valueImagePath: null },
  { page: 'about', sectionKey: 'timeline.item1.title', type: 'text', valueText: 'Puente vehicular de 43 m, Guaduales de La Bretaña, Armenia', valueNumber: null, valueImagePath: null },
  { page: 'about', sectionKey: 'timeline.item1.year', type: 'number', valueText: null, valueNumber: 2026, valueImagePath: null },
  { page: 'about', sectionKey: 'timeline.item2.title', type: 'text', valueText: 'Puente vehicular de 39 m, Palmas de La Bretaña, Armenia', valueNumber: null, valueImagePath: null },
  { page: 'about', sectionKey: 'timeline.item2.year', type: 'number', valueText: null, valueNumber: 2025, valueImagePath: null },
  { page: 'about', sectionKey: 'timeline.item3.title', type: 'text', valueText: 'Diseños y remodelación por ampliación de servicios diagnósticos en CEDICAF, Tuluá', valueNumber: null, valueImagePath: null },
  { page: 'about', sectionKey: 'timeline.item3.year', type: 'number', valueText: null, valueNumber: 2024, valueImagePath: null },
  { page: 'about', sectionKey: 'timeline.item4.title', type: 'text', valueText: 'Puente vehicular de 18 m, Av. Kevin Ángel, Manizales', valueNumber: null, valueImagePath: null },
  { page: 'about', sectionKey: 'timeline.item4.year', type: 'number', valueText: null, valueNumber: 2023, valueImagePath: null },
  { page: 'about', sectionKey: 'mision.text', type: 'richtext', valueText: 'Convertir ideas en espacios de valor, uniendo conocimiento técnico, sensibilidad arquitectónica y ejecución rigurosa para crear obras que mejoran la vida de quienes las habitan.', valueNumber: null, valueImagePath: null },
  { page: 'about', sectionKey: 'vision.text', type: 'richtext', valueText: 'Ser reconocidos en Colombia como referentes en obras de infraestructura, industria y salud, destacando por la calidad, la seguridad y el compromiso con cada cliente.', valueNumber: null, valueImagePath: null },
  { page: 'about', sectionKey: 'valores.text', type: 'richtext', valueText: 'Compromiso, precisión, seguridad y transparencia en cada proyecto, desde la primera línea hasta la última entrega.', valueNumber: null, valueImagePath: null },
  // Equipo real de la empresa. Fotos vacías hasta que el cliente las cargue
  // desde el CMS (no se usan retratos de stock con nombres reales).
  { page: 'about', sectionKey: 'equipo.member1.name', type: 'text', valueText: 'Julián A. Gordillo', valueNumber: null, valueImagePath: null },
  { page: 'about', sectionKey: 'equipo.member1.role', type: 'text', valueText: 'Gerencia y dirección técnica', valueNumber: null, valueImagePath: null },
  { page: 'about', sectionKey: 'equipo.member1.photo', type: 'image', valueText: null, valueNumber: null, valueImagePath: null },
  { page: 'about', sectionKey: 'equipo.member2.name', type: 'text', valueText: 'Diana L. Arias', valueNumber: null, valueImagePath: null },
  { page: 'about', sectionKey: 'equipo.member2.role', type: 'text', valueText: 'Gestión de calidad, diseño', valueNumber: null, valueImagePath: null },
  { page: 'about', sectionKey: 'equipo.member2.photo', type: 'image', valueText: null, valueNumber: null, valueImagePath: null },
  { page: 'about', sectionKey: 'equipo.member3.name', type: 'text', valueText: 'Julián C. Gordillo', valueNumber: null, valueImagePath: null },
  { page: 'about', sectionKey: 'equipo.member3.role', type: 'text', valueText: 'Representante legal', valueNumber: null, valueImagePath: null },
  { page: 'about', sectionKey: 'equipo.member3.photo', type: 'image', valueText: null, valueNumber: null, valueImagePath: null },
  // Certificaciones/licencias: cupos vacíos a propósito. El cliente los llena en
  // el CMS; NO se inventan datos (mientras estén vacíos, la sección muestra el
  // estado "en validación").
  { page: 'about', sectionKey: 'certificaciones.item1.title', type: 'text', valueText: '', valueNumber: null, valueImagePath: null },
  { page: 'about', sectionKey: 'certificaciones.item1.issuer', type: 'text', valueText: '', valueNumber: null, valueImagePath: null },
  { page: 'about', sectionKey: 'certificaciones.item1.link', type: 'text', valueText: '', valueNumber: null, valueImagePath: null },
  { page: 'about', sectionKey: 'certificaciones.item1.logo', type: 'image', valueText: null, valueNumber: null, valueImagePath: null },
  { page: 'about', sectionKey: 'certificaciones.item2.title', type: 'text', valueText: '', valueNumber: null, valueImagePath: null },
  { page: 'about', sectionKey: 'certificaciones.item2.issuer', type: 'text', valueText: '', valueNumber: null, valueImagePath: null },
  { page: 'about', sectionKey: 'certificaciones.item2.link', type: 'text', valueText: '', valueNumber: null, valueImagePath: null },
  { page: 'about', sectionKey: 'certificaciones.item2.logo', type: 'image', valueText: null, valueNumber: null, valueImagePath: null },
  { page: 'about', sectionKey: 'certificaciones.item3.title', type: 'text', valueText: '', valueNumber: null, valueImagePath: null },
  { page: 'about', sectionKey: 'certificaciones.item3.issuer', type: 'text', valueText: '', valueNumber: null, valueImagePath: null },
  { page: 'about', sectionKey: 'certificaciones.item3.link', type: 'text', valueText: '', valueNumber: null, valueImagePath: null },
  { page: 'about', sectionKey: 'certificaciones.item3.logo', type: 'image', valueText: null, valueNumber: null, valueImagePath: null },
  { page: 'about', sectionKey: 'certificaciones.item4.title', type: 'text', valueText: '', valueNumber: null, valueImagePath: null },
  { page: 'about', sectionKey: 'certificaciones.item4.issuer', type: 'text', valueText: '', valueNumber: null, valueImagePath: null },
  { page: 'about', sectionKey: 'certificaciones.item4.link', type: 'text', valueText: '', valueNumber: null, valueImagePath: null },
  { page: 'about', sectionKey: 'certificaciones.item4.logo', type: 'image', valueText: null, valueNumber: null, valueImagePath: null },

  // ---- services ----
  { page: 'services', sectionKey: 'hero.title', type: 'text', valueText: 'Servicios', valueNumber: null, valueImagePath: null },
  { page: 'services', sectionKey: 'hero.subtitle', type: 'text', valueText: 'Del concepto a la realidad: soluciones integrales de ingeniería, construcción y fabricación metálica.', valueNumber: null, valueImagePath: null },
  { page: 'services', sectionKey: 'hero.background_image', type: 'image', valueText: null, valueNumber: null, valueImagePath: 'https://images.unsplash.com/photo-1581094794329-c8112a89af12?auto=format&fit=crop&w=1600&q=80' },

  // ---- projects ----
  { page: 'projects', sectionKey: 'hero.title', type: 'text', valueText: 'Proyectos', valueNumber: null, valueImagePath: null },
  { page: 'projects', sectionKey: 'hero.subtitle', type: 'text', valueText: 'Obras de edificación, infraestructura y estructuras metálicas ejecutadas con precisión y compromiso.', valueNumber: null, valueImagePath: null },
  { page: 'projects', sectionKey: 'hero.background_image', type: 'image', valueText: null, valueNumber: null, valueImagePath: 'https://res.cloudinary.com/j5a9xyaq/image/upload/v1784303937/laholanda/landscapes/DJI_0131.webp' },

  // ---- contact ----
  // Datos reales de la empresa (fuente: src/constants/project.ts de VentaDeLotes).
  { page: 'contact', sectionKey: 'title', type: 'text', valueText: 'Contacto', valueNumber: null, valueImagePath: null },
  { page: 'contact', sectionKey: 'subtitle', type: 'text', valueText: 'Cuéntenos sobre su proyecto y le responderemos a la brevedad.', valueNumber: null, valueImagePath: null },
  { page: 'contact', sectionKey: 'phone', type: 'text', valueText: '+57 312 737 0811', valueNumber: null, valueImagePath: null },
  { page: 'contact', sectionKey: 'whatsapp', type: 'text', valueText: 'https://wa.me/573127370811', valueNumber: null, valueImagePath: null },
  { page: 'contact', sectionKey: 'email', type: 'text', valueText: 'gerencia@ingesocc.com', valueNumber: null, valueImagePath: null },
  { page: 'contact', sectionKey: 'address', type: 'text', valueText: 'Armenia – km 6 vía La Tebaida, Bodega 2', valueNumber: null, valueImagePath: null },
  { page: 'contact', sectionKey: 'privacy_note', type: 'text', valueText: 'Tus datos serán tratados con confidencialidad.', valueNumber: null, valueImagePath: null },
];

interface ContentBlockRow {
  page: string;
  section_key: string;
  type: ContentBlock['type'];
  value_text: string | null;
  value_number: number | null;
  value_image_path: string | null;
}

@Injectable({ providedIn: 'root' })
export class ContentBlocksService {
  private readonly supabase = inject(SupabaseService);
  /** Único punto de entrada a la media del sitio (Cloudinary). */
  private readonly media = inject(CloudinaryService);

  private readonly blocks = signal<ContentBlock[]>(SEED_CONTENT_BLOCKS);

  /** Última carga de content_blocks falló (seed visible ≠ datos reales). */
  private readonly loadFailed = signal(false);

  /** Índice page -> sectionKey -> bloque, para consultas reactivas por página. */
  readonly byPage = computed(() => {
    const index: Record<string, Record<string, ContentBlock>> = {};
    for (const block of this.blocks()) {
      (index[block.page] ??= {})[block.sectionKey] = block;
    }
    return index;
  });

  constructor() {
    void this.load();
  }

  /**
   * Carga las filas reales de `content_blocks`.
   *
   * Devuelve false si Supabase falló (se conserva el seed: el SITIO PÚBLICO
   * nunca se rompe). El CMS de /admin NO debe usar este valor como dato: su
   * página consulta `loadState()` para mostrar un error visible.
   */
  async load(): Promise<boolean> {
    await this.supabase.clientPromise;
    const { data, error } = await this.supabase.client
      .from('content_blocks')
      .select('page, section_key, type, value_text, value_number, value_image_path');

    if (error) {
      // Tabla inexistente (schema.sql sin aplicar) o sin credenciales: seed estático.
      console.warn('[content_blocks] usando seed estático:', error.message);
      this.loadFailed.set(true);
      return false;
    }
    this.loadFailed.set(false);
    if (!data || data.length === 0) {
      // Tabla existente pero vacía: sin bloques reales no hay contenido DB.
      this.blocks.set([]);
      return true;
    }

    this.blocks.set(
      (data as ContentBlockRow[]).map((row) => ({
        page: row.page,
        sectionKey: row.section_key,
        type: row.type,
        valueText: row.value_text,
        valueNumber: row.value_number != null ? Number(row.value_number) : null,
        valueImagePath:
          row.type === 'image'
            ? this.supabase.resolvePublicUrl('content-images', row.value_image_path)
            : row.value_image_path,
      })),
    );
    return true;
  }

  /** Última carga pública falló (seed visible ≠ datos reales). Panel admin. */
  readonly loadState = this.loadFailed.asReadonly();

  /**
   * Sube una imagen del CMS a Cloudinary y devuelve la referencia a persistir
   * en `value_image_path` (la `secure_url`; o la ruta del bucket legacy si
   * Cloudinary no está disponible). El bloque solo conoce la carpeta `content`.
   */
  async uploadContentImage(file: File): Promise<string> {
    const media = await this.media.uploadImage(file, 'content', undefined, MAX_CMS_IMAGE_BYTES);
    return media.reference;
  }

  /**
   * Borra un asset del CMS (Cloudinary o bucket legacy).
   *
   * `exceptReference` evita borrar el asset que se acaba de guardar: se usa
   * para limpiar la imagen anterior tras un reemplazo, y para deshacer una
   * subida compensando cuando el guardado del bloque falló.
   */
  async removeContentImage(reference: string | null, exceptReference?: string | null): Promise<void> {
    if (!reference || reference === exceptReference) return;
    await this.media.deleteImage(reference, 'content');
  }

  /** Bloque por (page, sectionKey). */
  block(page: string, sectionKey: string): ContentBlock | undefined {
    return this.byPage()[page]?.[sectionKey];
  }

  /** Valor de texto con respaldo. */
  text(page: string, sectionKey: string, fallback = ''): string {
    return this.block(page, sectionKey)?.valueText ?? fallback;
  }

  /** Valor numérico con respaldo. */
  number(page: string, sectionKey: string, fallback = 0): number {
    const value = this.block(page, sectionKey)?.valueNumber;
    return value == null ? fallback : Number(value);
  }

  /** Ruta/URL de imagen con respaldo. */
  image(page: string, sectionKey: string, fallback = ''): string {
    return this.block(page, sectionKey)?.valueImagePath ?? fallback;
  }

  /**
   * Persiste un cambio de bloque en `content_blocks` (plan 7.3/7.4).
   *
   * El fallback en memoria (cambio local sin tocar la DB) queda reservado
   * EXCLUSIVAMENTE para el caso "la tabla todavía no existe en Supabase"
   * (código 42P01/relación inexistente) o credenciales no configuradas.
   * Cualquier otro error real (RLS, red, timeout) se re-lanza para que la UI
   * lo muestre: antes se tragaba todo error y el cambio se perdía al recargar.
   */
  async updateBlock(
    page: string,
    sectionKey: string,
    changes: { valueText?: string | null; valueNumber?: number | null; valueImagePath?: string | null },
  ): Promise<void> {
    await this.supabase.clientPromise;
    const type: ContentBlock['type'] =
      changes.valueImagePath != null ? 'image' : changes.valueNumber != null ? 'number' : 'text';
    const existing = this.block(page, sectionKey);

    // PostgREST espera las columnas reales (snake_case): el modelo usa
    // camelCase, así que se mapea antes de tocar la tabla.
    const columnChanges: Record<string, unknown> = {};
    if (changes.valueText !== undefined) columnChanges['value_text'] = changes.valueText;
    if (changes.valueNumber !== undefined) columnChanges['value_number'] = changes.valueNumber;
    if (changes.valueImagePath !== undefined) columnChanges['value_image_path'] = changes.valueImagePath;

    if (existing) {
      const { error } = await this.supabase.client
        .from('content_blocks')
        .update(columnChanges)
        .eq('page', page)
        .eq('section_key', sectionKey);
      if (!error) {
        // Sin sobrescribir `type`: se conserva el del bloque existente (richtext, number, image…).
        this.applyLocalUpdate(page, sectionKey, changes);
        return;
      }
      this.handlePersistError(page, sectionKey, changes, error.message, error.code);
      return;
    }

    const { error } = await this.supabase.client.from('content_blocks').insert({
      page,
      section_key: sectionKey,
      type,
      ...columnChanges,
    });
    if (!error) {
      await this.load();
      return;
    }
    this.handlePersistError(page, sectionKey, { ...changes, type }, error.message, error.code);
  }

  /**
   * Decide entre fallback local (tabla inexistente / sin credenciales) y
   * re-lanzar el error real para que el editor lo vea.
   */
  private handlePersistError(
    page: string,
    sectionKey: string,
    changes: Partial<ContentBlock>,
    message: string,
    code?: string,
  ): void {
    const tableMissing =
      code === '42P01' ||
      code === 'PGRST205' ||
      /relation .*does not exist|does not exist/i.test(message ?? '');
    const notConfigured = !this.supabase.ready;

    if (tableMissing || notConfigured) {
      console.warn('[content_blocks] cambio aplicado solo en memoria:', message);
      this.applyLocalUpdate(page, sectionKey, changes);
      return;
    }

    throw new Error(message || 'No se pudo guardar el contenido.');
  }

  private applyLocalUpdate(
    page: string,
    sectionKey: string,
    changes: Partial<ContentBlock>,
  ): void {
    const localChanges: Partial<ContentBlock> = { ...changes };
    // En memoria se guarda la URL pública (igual que load()): el cambio de
    // imagen llega como storage_path y sin resolver el <img> quedaría roto
    // hasta recargar.
    if (localChanges.valueImagePath) {
      localChanges.valueImagePath = this.supabase.resolvePublicUrl(
        'content-images',
        localChanges.valueImagePath,
      );
    }
    this.blocks.update((blocks) => {
      const index = blocks.findIndex((b) => b.page === page && b.sectionKey === sectionKey);
      if (index >= 0) {
        const updated = [...blocks];
        updated[index] = { ...updated[index], ...localChanges };
        return updated;
      }
      return [
        ...blocks,
        {
          page,
          sectionKey,
          type: (localChanges.type as ContentBlock['type']) ?? 'text',
          valueText: localChanges.valueText ?? null,
          valueNumber: localChanges.valueNumber ?? null,
          valueImagePath: localChanges.valueImagePath ?? null,
        },
      ];
    });
  }
}