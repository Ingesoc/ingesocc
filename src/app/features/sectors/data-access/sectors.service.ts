import { Injectable, computed, inject, signal } from '@angular/core';
import { SupabaseService } from '../../../core/supabase.service';
import { CloudinaryService } from '../../../core/cloudinary.service';
import { MAX_CMS_IMAGE_BYTES } from '../../../core/image-utils';
import type { Sector, SectorInput } from './sector.model';

/**
 * Sectores atendidos (tabla `sectors`). El Home los lista bajo la cifra de
 * "Sectores atendidos"; el panel admin los administra (CRUD + orden + portada).
 */
const SEED_SECTORS: Sector[] = [
  {
    id: 'sector-salud-y-hospitalario',
    title: 'Sector Salud y Hospitalario',
    slug: 'sector-salud-y-hospitalario',
    description:
      'Reforzamiento estructural de clínicas, adecuación de Unidades de Cuidados Intensivos (UCI), salas de radiología y consultorios bajo estrictos estándares normativos y operativos.',
    imagePath: null,
    imageUrl: '',
    sortOrder: 1,
    isPublished: true,
  },
  {
    id: 'infraestructura-vial-y-puentes',
    title: 'Infraestructura Vial y Puentes',
    slug: 'infraestructura-vial-y-puentes',
    description:
      'Diseño, fabricación y montaje de puentes metálicos vehiculares y peatonales, obras de contención y desarrollo de infraestructura vial de alto impacto.',
    imagePath: null,
    imageUrl: '',
    sortOrder: 2,
    isPublished: true,
  },
  {
    id: 'sector-industrial-y-farmaceutico',
    title: 'Sector Industrial y Farmacéutico',
    slug: 'sector-industrial-y-farmaceutico',
    description:
      'Construcción y estructura metálica principal para grandes bodegas, laboratorios farmacéuticos y plantas de producción de alimentos con altos requerimientos técnicos.',
    imagePath: null,
    imageUrl: '',
    sortOrder: 3,
    isPublished: true,
  },
  {
    id: 'comercio-y-hoteleria',
    title: 'Comercio y Hotelería',
    slug: 'comercio-y-hoteleria',
    description:
      'Edificaciones comerciales, centros comerciales, complejos hoteleros y estructuras metálicas de gran luz para parqueaderos y zonas de alto tráfico.',
    imagePath: null,
    imageUrl: '',
    sortOrder: 4,
    isPublished: true,
  },
  {
    id: 'edificaciones-residenciales',
    title: 'Edificaciones Residenciales',
    slug: 'edificaciones-residenciales',
    description:
      'Proyectos de vivienda multifamiliar, urbanizaciones y desarrollo estructural para vivienda campestre de alta especificación.',
    imagePath: null,
    imageUrl: '',
    sortOrder: 5,
    isPublished: true,
  },
  {
    id: 'obra-civil-y-contencion-especializada',
    title: 'Obra Civil y Contención Especializada',
    slug: 'obra-civil-y-contencion-especializada',
    description:
      'Ejecución integral de obra civil, muros y sistemas de contención de tierras, cimentaciones profundas y soluciones a la medida para terrenos complejos.',
    imagePath: null,
    imageUrl: '',
    sortOrder: 6,
    isPublished: true,
  },
];

interface SectorRow {
  id: string;
  title: string;
  slug: string;
  description: string;
  image_path: string | null;
  sort_order: number;
  is_published: boolean;
}

function mapWriteError(error: { message: string; code?: string }): Error {
  if (error.code === '23505') {
    return new Error('Ya existe un sector con ese título o slug. Usa uno diferente.');
  }
  return new Error(error.message);
}

@Injectable({ providedIn: 'root' })
export class SectorsService {
  private readonly supabase = inject(SupabaseService);
  private readonly media = inject(CloudinaryService);

  private readonly sectors = signal<Sector[]>(SEED_SECTORS);
  private readonly loadFailed = signal(false);
  private readonly adminSectorsSignal = signal<Sector[]>([]);

  readonly loadState = this.loadFailed.asReadonly();
  readonly adminSectors = this.adminSectorsSignal.asReadonly();

  /** Sectores publicados, en el orden definido por el admin. */
  readonly published = computed(() =>
    this.sectors()
      .filter((sector) => sector.isPublished)
      .sort((a, b) => a.sortOrder - b.sortOrder),
  );

  constructor() {
    void this.load();
  }

  async load(): Promise<boolean> {
    await this.supabase.clientPromise;
    const { data, error } = await this.supabase.client
      .from('sectors')
      .select('id, title, slug, description, image_path, sort_order, is_published')
      .order('sort_order');

    if (error) {
      console.warn('[sectors] usando seed estático:', error.message);
      this.loadFailed.set(true);
      return false;
    }
    this.loadFailed.set(false);
    if (!data || data.length === 0) {
      this.sectors.set([]);
      return true;
    }

    this.sectors.set((data as SectorRow[]).map((row) => this.toSector(row)));
    return true;
  }

  async loadAll(): Promise<void> {
    await this.supabase.clientPromise;
    const { data, error } = await this.supabase.client
      .from('sectors')
      .select('id, title, slug, description, image_path, sort_order, is_published')
      .order('sort_order');

    if (error) {
      console.warn('[sectors/admin] error de carga:', error.message);
      throw new Error(error.message);
    }
    this.adminSectorsSignal.set(((data ?? []) as SectorRow[]).map((row) => this.toSector(row)));
  }

  async refreshAll(): Promise<void> {
    await this.load();
    await this.loadAll().catch(() => undefined);
  }

  private toSector(row: SectorRow): Sector {
    return {
      id: row.id,
      title: row.title,
      slug: row.slug,
      description: row.description ?? '',
      imagePath: row.image_path,
      imageUrl: this.supabase.resolvePublicUrl('content-images', row.image_path),
      sortOrder: row.sort_order,
      isPublished: row.is_published,
    };
  }

  private toRow(input: SectorInput): Record<string, unknown> {
    return {
      title: input.title.trim(),
      slug: input.slug.trim(),
      description: input.description.trim(),
      image_path: input.imagePath,
      sort_order: input.sortOrder,
      is_published: input.isPublished,
    };
  }

  byId(id: string): Sector | undefined {
    return this.adminSectorsSignal().find((sector) => sector.id === id);
  }

  async createSector(input: SectorInput): Promise<string> {
    await this.supabase.clientPromise;
    const { data, error } = await this.supabase.client
      .from('sectors')
      .insert(this.toRow(input))
      .select('id')
      .single();
    if (error) throw mapWriteError(error);
    return (data as { id: string }).id;
  }

  async updateSector(id: string, input: SectorInput): Promise<void> {
    await this.supabase.clientPromise;
    const { error } = await this.supabase.client.from('sectors').update(this.toRow(input)).eq('id', id);
    if (error) throw mapWriteError(error);
  }

  async deleteSector(id: string): Promise<void> {
    await this.supabase.clientPromise;
    const sector = this.byId(id);
    const { error } = await this.supabase.client.from('sectors').delete().eq('id', id);
    if (error) throw new Error(error.message);
    await this.media.deleteImage(sector?.imagePath, 'sectors');
  }

  /** Reordena un sector intercambiándolo con su vecino (-1 arriba, +1 abajo). */
  async moveSector(id: string, direction: -1 | 1): Promise<void> {
    const ordered = [...this.adminSectorsSignal()].sort((a, b) => a.sortOrder - b.sortOrder);
    const index = ordered.findIndex((sector) => sector.id === id);
    const target = index + direction;
    if (index < 0 || target < 0 || target >= ordered.length) return;

    const current = ordered[index];
    const neighbour = ordered[target];
    await this.supabase.clientPromise;
    const { error: firstError } = await this.supabase.client
      .from('sectors')
      .update({ sort_order: target + 1 })
      .eq('id', current.id);
    if (firstError) throw new Error(firstError.message);
    const { error: secondError } = await this.supabase.client
      .from('sectors')
      .update({ sort_order: index + 1 })
      .eq('id', neighbour.id);
    if (secondError) throw new Error(secondError.message);
    await this.loadAll();
  }

  /** Sube la portada del sector y la persiste (compensa si el UPDATE falla). */
  async uploadSectorImage(sectorId: string, file: File): Promise<void> {
    const current = this.byId(sectorId);
    const uploaded = await this.media.uploadImage(file, 'sectors', sectorId, MAX_CMS_IMAGE_BYTES);
    const { error } = await this.supabase.client
      .from('sectors')
      .update({ image_path: uploaded.reference })
      .eq('id', sectorId);
    if (error) {
      await this.media.deleteImage(uploaded.reference, 'sectors');
      throw new Error(error.message);
    }
    await this.media.deleteImage(current?.imagePath, 'sectors');
  }

  async removeSectorImage(sectorId: string): Promise<void> {
    const current = this.byId(sectorId);
    if (!current?.imagePath) return;
    await this.supabase.clientPromise;
    const { error } = await this.supabase.client
      .from('sectors')
      .update({ image_path: null })
      .eq('id', sectorId);
    if (error) throw new Error(error.message);
    await this.media.deleteImage(current.imagePath, 'sectors');
  }
}
