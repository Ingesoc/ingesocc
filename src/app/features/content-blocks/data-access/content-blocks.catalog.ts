import type { ContentBlockType } from './content-block.model';

/**
 * Catálogo de metadatos del CMS de contenido (plan §15).
 *
 * Transforma claves técnicas (`hero.title`) en etiquetas amigables
 * ("Título principal") sin modificar los section_key existentes: la clave
 * sigue siendo el identificador interno de la tabla `content_blocks`.
 */

/** Páginas editables, en el orden de navegación del CMS. */
export const CONTENT_PAGES: readonly { key: string; label: string }[] = [
  { key: 'home', label: 'Inicio' },
  { key: 'about', label: 'Quiénes somos' },
  { key: 'services', label: 'Servicios' },
  { key: 'projects', label: 'Proyectos' },
  { key: 'contact', label: 'Contacto' },
  { key: 'global', label: 'Global (header / footer)' },
];

const LABELS: Record<string, string> = {
  // global
  'global.cta_label': 'Texto del botón de cotización',
  'global.social_linkedin': 'Enlace de LinkedIn',
  'global.social_facebook': 'Enlace de Facebook',
  'global.social_instagram': 'Enlace de Instagram',
  // home — hero
  'home.hero.title': 'Título principal',
  'home.hero.subtitle': 'Subtítulo de la portada',
  'home.hero.cta_label': 'Texto del botón de la portada',
  'home.hero.background_image': 'Imagen de fondo de la portada',
  // home — estadísticas
  'home.stats.years_experience': 'Años de experiencia',
  'home.stats.sectors_served': 'Sectores atendidos',
  // home — capacidad
  'home.capacidad.title': 'Título de la sección Capacidad',
  'home.capacidad.description': 'Descripción de la sección Capacidad',
  'home.capacidad.card1.title': 'Tarjeta 1 · Título',
  'home.capacidad.card1.description': 'Tarjeta 1 · Descripción',
  'home.capacidad.card2.title': 'Tarjeta 2 · Título',
  'home.capacidad.card2.description': 'Tarjeta 2 · Descripción',
  'home.capacidad.card3.title': 'Tarjeta 3 · Título',
  'home.capacidad.card3.description': 'Tarjeta 3 · Descripción',
  // home — CTA final
  'home.cta.title': 'Título del llamado a la acción final',
  // about — hero / historia
  'about.hero.title': 'Título de la página',
  'about.hero.subtitle': 'Subtítulo de la página',
  'about.hero.background_image': 'Imagen de fondo de la portada',
  'about.historia.image': 'Imagen de la historia',
  'about.historia.text': 'Texto de la historia',
  // about — línea de tiempo
  'about.timeline.item1.title': 'Proyecto 1 · Título',
  'about.timeline.item1.year': 'Proyecto 1 · Año',
  'about.timeline.item2.title': 'Proyecto 2 · Título',
  'about.timeline.item2.year': 'Proyecto 2 · Año',
  'about.timeline.item3.title': 'Proyecto 3 · Título',
  'about.timeline.item3.year': 'Proyecto 3 · Año',
  'about.timeline.item4.title': 'Proyecto 4 · Título',
  'about.timeline.item4.year': 'Proyecto 4 · Año',
  // about — misión / visión / valores
  'about.mision.text': 'Misión',
  'about.vision.text': 'Visión',
  'about.valores.text': 'Valores',
  // about — equipo
  'about.equipo.member1.name': 'Miembro 1 · Nombre',
  'about.equipo.member1.role': 'Miembro 1 · Cargo',
  'about.equipo.member1.photo': 'Miembro 1 · Foto',
  'about.equipo.member2.name': 'Miembro 2 · Nombre',
  'about.equipo.member2.role': 'Miembro 2 · Cargo',
  'about.equipo.member2.photo': 'Miembro 2 · Foto',
  'about.equipo.member3.name': 'Miembro 3 · Nombre',
  'about.equipo.member3.role': 'Miembro 3 · Cargo',
  'about.equipo.member3.photo': 'Miembro 3 · Foto',
  // about — certificaciones (cupos vacíos: los aporta el cliente)
  'about.certificaciones.item1.title': 'Certificación 1 · Nombre',
  'about.certificaciones.item1.issuer': 'Certificación 1 · Entidad emisora',
  'about.certificaciones.item1.link': 'Certificación 1 · Enlace de soporte',
  'about.certificaciones.item1.logo': 'Certificación 1 · Logo',
  'about.certificaciones.item2.title': 'Certificación 2 · Nombre',
  'about.certificaciones.item2.issuer': 'Certificación 2 · Entidad emisora',
  'about.certificaciones.item2.link': 'Certificación 2 · Enlace de soporte',
  'about.certificaciones.item2.logo': 'Certificación 2 · Logo',
  'about.certificaciones.item3.title': 'Certificación 3 · Nombre',
  'about.certificaciones.item3.issuer': 'Certificación 3 · Entidad emisora',
  'about.certificaciones.item3.link': 'Certificación 3 · Enlace de soporte',
  'about.certificaciones.item3.logo': 'Certificación 3 · Logo',
  'about.certificaciones.item4.title': 'Certificación 4 · Nombre',
  'about.certificaciones.item4.issuer': 'Certificación 4 · Entidad emisora',
  'about.certificaciones.item4.link': 'Certificación 4 · Enlace de soporte',
  'about.certificaciones.item4.logo': 'Certificación 4 · Logo',
  // services
  'services.hero.title': 'Título de la página',
  'services.hero.subtitle': 'Subtítulo de la página',
  'services.hero.background_image': 'Imagen de fondo de la portada',
  // projects
  'projects.hero.title': 'Título de la página',
  'projects.hero.subtitle': 'Subtítulo de la página',
  'projects.hero.background_image': 'Imagen de fondo de la portada',
  // contact
  'contact.title': 'Título de la página',
  'contact.subtitle': 'Subtítulo de la página',
  'contact.phone': 'Teléfono',
  'contact.whatsapp': 'Enlace de WhatsApp',
  'contact.email': 'Correo electrónico',
  'contact.address': 'Dirección',
  'contact.privacy_note': 'Nota de privacidad',
};

const DESCRIPTIONS: Record<string, string> = {
  'home.hero.title': 'Titular grande de la portada (Home).',
  'home.hero.subtitle': 'Texto de apoyo debajo del titular.',
  'home.hero.background_image': 'Foto de fondo de la sección principal del Home.',
  'about.hero.background_image': 'Foto de fondo de la portada de Quiénes somos.',
  'services.hero.background_image': 'Foto de fondo de la portada de Servicios.',
  'projects.hero.background_image': 'Foto de fondo de la portada de Proyectos.',
  'home.stats.years_experience': 'Número mostrado en la banda de estadísticas.',
  'home.stats.sectors_served': 'Número mostrado en la banda de estadísticas.',
  'contact.phone': 'Se muestra en la página de contacto.',
  'contact.whatsapp': 'URL wa.me completa; se muestra como "Escríbenos por WhatsApp". Vacío = oculto.',
  'contact.email': 'Se muestra en la página de contacto.',
  'contact.address': 'Se muestra en la página de contacto.',
  'global.cta_label': 'Aparece en los botones de cotización de todo el sitio.',
};

const GROUP_LABELS: Record<string, string> = {
  hero: 'Portada',
  stats: 'Estadísticas',
  capacidad: 'Capacidad',
  cta: 'Llamado a la acción',
  historia: 'Historia',
  timeline: 'Últimos proyectos ejecutados',
  mision: 'Misión',
  vision: 'Visión',
  valores: 'Valores',
  equipo: 'Equipo',
  certificaciones: 'Certificaciones',
  social: 'Redes sociales',
};

/** Orden visual de las secciones dentro de cada página del CMS. */
const PAGE_SECTION_ORDER: Record<string, readonly string[]> = {
  home: ['hero', 'stats', 'capacidad', 'cta'],
  about: ['hero', 'historia', 'timeline', 'mision', 'vision', 'valores', 'equipo', 'certificaciones'],
  services: ['hero'],
  projects: ['hero'],
  contact: ['title', 'subtitle', 'phone', 'whatsapp', 'email', 'address', 'privacy_note'],
  global: ['cta_label', 'social_linkedin', 'social_facebook', 'social_instagram'],
};

/** Orden de los campos dentro de una sección (por sufijo del section_key). */
const SUFFIX_ORDER: Record<string, number> = {
  title: 0,
  years_experience: 0,
  sectors_served: 1,
  name: 0,
  subtitle: 1,
  label: 1,
  description: 2,
  text: 3,
  year: 2,
  role: 2,
  image: 1,
  cta_label: 2,
  background_image: 9,
  issuer: 3,
  photo: 4,
  logo: 5,
  link: 6,
};

/**
 * Clave numérica de orden para un bloque del CMS. Respeta el orden de sección
 * de la página, el número de item (item1/member2/card3) y el orden de campos.
 */
export function blockSortValue(page: string, sectionKey: string): number {
  const prefix = sectionKey.split('.')[0];
  const sections = PAGE_SECTION_ORDER[page] ?? [];
  const sectionIndex = sections.indexOf(prefix);
  const sectionRank = sectionIndex >= 0 ? sectionIndex : 999;

  const match = sectionKey.match(/(?:item|member|card)(\d+)/);
  const item = match ? Number(match[1]) : 0;
  const suffix = sectionKey.split('.').pop() ?? sectionKey;
  const suffixRank = SUFFIX_ORDER[suffix] ?? 50;

  return sectionRank * 100000 + item * 100 + suffixRank;
}

/** Comparador estable para el listado del CMS. */
export function compareBlocks(page: string, a: string, b: string): number {
  const diff = blockSortValue(page, a) - blockSortValue(page, b);
  return diff !== 0 ? diff : a.localeCompare(b, 'es', { numeric: true });
}

/** Etiqueta amigable de un bloque (con respaldo legible para claves nuevas). */
export function blockLabel(page: string, sectionKey: string): string {
  return (
    LABELS[`${page}.${sectionKey}`] ??
    LABELS[sectionKey] ??
    prettifyKey(sectionKey)
  );
}

/** Descripción opcional de un bloque ('' si no hay). */
export function blockDescription(page: string, sectionKey: string): string {
  return DESCRIPTIONS[`${page}.${sectionKey}`] ?? DESCRIPTIONS[sectionKey] ?? '';
}

/** Título de grupo dentro de una página (prefijo del section_key). */
export function sectionGroupLabel(sectionKey: string): string {
  const prefix = sectionKey.split('.')[0];
  return GROUP_LABELS[prefix] ?? 'General';
}

/** 'hero.title' → 'Hero title'; 'privacy_note' → 'Privacy note'. */
function prettifyKey(sectionKey: string): string {
  return sectionKey
    .split(/[._]/)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

/** Tipo efectivo de un bloque (para elegir el editor). */
export type { ContentBlockType };
