/**
 * Fixtures y mocks de red para la auditoría responsive (DATA-001 y admin).
 *
 * Intercepta las llamadas de supabase-js (`page.route`) para servir datasets
 * deterministas SIN tocar ninguna base de datos: ni la de producción ni un
 * entorno de pruebas. Las imágenes externas se sirven con un PNG sólido del
 * mismo tamaño natural para que el layout computable sea realista.
 *
 * Datasets:
 *   - normal  : filas moderadas (baseline admin, ids p01/s01/t01/m01…).
 *   - extreme : contenido extremo (títulos de 120+, palabras de 60+ sin
 *               espacios, ubicaciones/URLs/correos largos, párrafos múltiples).
 *   - empty   : listas vacías (estados "sin datos").
 *   - many    : muchas filas (16+) para listados largos y paginación.
 *
 * Uso:
 *   import { installNetworkMocks } from './audit-fixtures.mjs';
 *   await installNetworkMocks(page, { dataset: 'extreme', auth: true });
 */

import { deflateSync } from 'node:zlib';

// ── PNG sólido (para simular imágenes con tamaño natural conocido) ──────
const CRC_TABLE = (() => {
  const table = new Int32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c;
  }
  return table;
})();

function crc32(buf) {
  let c = -1;
  for (const byte of buf) c = CRC_TABLE[(c ^ byte) & 0xff] ^ (c >>> 8);
  return (c ^ -1) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}

/** PNG sólido de w×h (RGB, 8 bits). Natural ratio = w/h. */
export function makePng(w, h, [r, g, b] = [90, 88, 82]) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // color type RGB
  const row = Buffer.concat([Buffer.from([0]), Buffer.alloc(w * 3)]);
  for (let x = 0; x < w * 3; x += 3) row[x + 1] = r, (row[x + 2] = g), (row[x + 3] = b);
  const raw = Buffer.concat(Array(h).fill(row));
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

// ── Datos extremos (DATA-001) ────────────────────────────────────────────
const W60 = 'supercalifragilisticoexplialidoso-estructural-geotecnico-xx'; // 60+ sin espacios
const W70 = 'anticonstitucionalmente-ingenieril-geotecnicamente-xx';
const LONG_PARAGRAPHS = [
  'Este proyecto combina intervención estructural, geotecnia y obra civil en un entorno de alta complejidad operativa.',
  'La intervención se ejecutó por etapas sin detener la operación del cliente, con monitoreo instrumentalizado y entregas parciales certificadas.',
  'Los resultados incluyen refuerzo de cimentaciones, renovación de redes hidráulicas y saneamiento, y adecuación de áreas comunes con cumplimiento normativo vigente.',
].join('\n\n');

const EXTREME_URL = `https://www.example.com/obras/${'k'.repeat(120)}/ficha-tecnica-completa`;
const EXTREME_EMAIL = `direccion.general.de.operaciones.${'q'.repeat(40)}@subdominio-extendido.ingesocc-s-a-s.example.com`;

/** Slugs extremos derivados de los fixtures (para navegar a sus detalles). */
export const EXTREME_PROJECT_SLUG =
  'rehabilitacion-estructural-' + W60.toLowerCase().replaceAll('-', '').slice(0, 60);
export const EXTREME_SERVICE_SLUG = 'ingenieria-' + W60.toLowerCase().replaceAll('-', '').slice(0, 50);

const EXTREME_PROJECT = {
  id: 'x01',
  title: `Rehabilitación estructural ${W60} del conjunto norte con ${'ampliación '.repeat(12)}integral`,
  slug: EXTREME_PROJECT_SLUG,
  description: `${LONG_PARAGRAPHS}\n\n${W70}`,
  location: `Vereda El Recreo de la Unión Kilómetro Diecisiete Tramo Dos Vía ${W60} Armenia Quindío Colombia Suramérica`,
  price_min_wages: 987654,
  status: 'published',
  featured: true,
  sort_order: 1,
  external_url: EXTREME_URL,
  client: `Constructora ${W60} S.A.S. y filiales`,
  scope: LONG_PARAGRAPHS,
  timeline: `Fase 1 (${W60}) + Fase 2 (ocho meses) + interventoría permanente durante toda la ejecución`,
  progress: `${LONG_PARAGRAPHS}`,
  results: `${LONG_PARAGRAPHS}`,
  key_figures: [
    { label: `Área intervenida (${W60})`, value: '128.500' },
    { label: 'Volumen de concreto', value: `${W60} m³` },
  ],
};

const EXTREME_SERVICE = {
  id: 'xs1',
  name: `Ingeniería ${W60} y administración de obra industrial`,
  slug: EXTREME_SERVICE_SLUG,
  description: `${LONG_PARAGRAPHS}`,
  scope: `${LONG_PARAGRAPHS}`,
  deliverables: [
    `Diseño estructural ${W60} con memoria de cálculo`,
    `Estudio de ${W70} y modelación numérica`,
    'Interventoría técnica y administrativa',
    `Gestión de permisos y licencias (${W60})`,
  ],
  faq: [
    {
      question: `¿Qué incluye el servicio de ${W60}?`,
      answer: `${LONG_PARAGRAPHS}`,
    },
    {
      question: `¿Cómo se liquida el honorario cuando el alcance incluye ${W70}?`,
      answer: `Por tarifas por hora profesional según complejidad; consulte ${EXTREME_EMAIL}.`,
    },
  ],
  photo_path: null,
  icon_name: 'wrench',
  status: 'published',
  sort_order: 1,
};

const EXTREME_TESTIMONIALS = [
  {
    id: 'xt1',
    author: `María Fernanda ${W60} de la Torre`,
    role: `Directora de proyectos y ${W70} corporativo`,
    quote: `${LONG_PARAGRAPHS}`,
    rating: 5,
    status: 'published',
    sort_order: 1,
  },
];

const EXTREME_MESSAGES = [
  {
    id: 'xm1',
    name: `Nombre de contacto ${W60} con apellidos muy extensos`,
    email: EXTREME_EMAIL,
    phone: '+57 60 67 123 4567 ext. 98765 (conmutador central y anexo directo de operaciones)',
    subject: `Solicitud de cotización para ${W70} en sede norte`,
    message: `${LONG_PARAGRAPHS}`,
    project_type: `Rehabilitación ${W60}`,
    budget_range: 'Entre 500 y 1.000 millones de pesos colombianos (COP) con ajuste por inventario',
    timeline: `Inicio inmediato (${W60}) con fases`,
    status: 'new',
    is_spam: false,
    website: null,
    read: false,
    created_at: '2026-11-01T10:00:00Z',
  },
];

const EXTREME_CONTENT_BLOCKS = [
  { page: 'home', section_key: 'hero.title', type: 'text', value_text: `Construimos con propósito ${W60} para Colombia`, value_number: null, value_image_path: null },
  { page: 'home', section_key: 'hero.subtitle', type: 'text', value_text: `${LONG_PARAGRAPHS}`, value_number: null, value_image_path: null },
  { page: 'global', section_key: 'cta_label', type: 'text', value_text: `Cotiza tu proyecto de ${W60} ahora`, value_number: null, value_image_path: null },
  { page: 'contact', section_key: 'address', type: 'text', value_text: `Km 6 vía La Tebaida Bodega 2 y 3 conjunto ${W70} Armenia Quindío`, value_number: null, value_image_path: null },
];

const MANY_PROJECTS = Array.from({ length: 16 }, (_, i) => ({
  id: `mp${i + 1}`,
  title: `Proyecto de validación responsive número ${i + 1} del conjunto extendido`,
  slug: `proyecto-validacion-responsive-${i + 1}`,
  description: `Proyecto ${i + 1}: descripción media para validar grid, paginación y filtros con listas largas.`,
  location: ['Armenia', 'Calarcá', 'Pereira', 'Bogotá D.C.'][i % 4],
  price_min_wages: null,
  status: i === 15 ? 'draft' : 'published',
  featured: i % 5 === 0,
  sort_order: i + 1,
  external_url: null,
  client: null,
  scope: null,
  timeline: null,
  progress: null,
  results: null,
  key_figures: [],
}));

const MANY_SERVICES = Array.from({ length: 12 }, (_, i) => ({
  id: `ms${i + 1}`,
  name: `Servicio de validación responsive número ${i + 1}`,
  slug: `servicio-validacion-responsive-${i + 1}`,
  description: `Servicio ${i + 1}: descripción media para validar listados largos y filtros.`,
  scope: null,
  deliverables: null,
  faq: null,
  photo_path: null,
  icon_name: 'wrench',
  status: 'published',
  sort_order: i + 1,
}));

// ── Datasets completos por tabla ──────────────────────────────────────────
const photo = 'https://images.unsplash.com/photo-1503387762-592deb58ef4e?auto=format&fit=crop&w=1200&q=85';

const DATASETS = {
  normal: {
    projects: [
      {
        id: 'p01', title: 'Torre de oficinas Centro', slug: 'torre-de-oficinas-centro',
        description: 'Estructura en acero de diez pisos con fachada ligera.',
        location: 'Armenia, Quindío', price_min_wages: null, status: 'published', featured: false, sort_order: 2,
        external_url: null, client: 'Inversiones Andinas', scope: 'Estructura + fachada', timeline: '14 meses',
        progress: 'Etapa 3 de 4', results: 'Entregada en plazo',
        key_figures: [{ label: 'Área construida', value: '9.800 m²' }],
      },
    ],
    project_categories: [{ project_id: 'p01', categories: { name: 'Edificaciones' } }],
    project_images: [
      { project_id: 'p01', storage_path: 'p01/portada.jpg', is_cover: true, sort_order: 0, alt: 'Portada', title: 'Portada', description: 'Vista general', category: 'Estructura' },
    ],
    categories: [{ id: 'c1', name: 'Edificaciones', slug: 'edificaciones', sort_order: 1 }],
    services: [
      {
        id: 's01', name: 'Proyectos de infraestructura', slug: 'proyectos-de-infraestructura',
        description: 'Diseño y construcción de infraestructura vial y de servicios públicos.',
        scope: null, deliverables: ['Estudios', 'Diseños'], faq: null, photo_path: null, icon_name: 'wrench',
        status: 'published', sort_order: 1,
      },
    ],
    testimonials: [
      { id: 't01', author: 'Cliente de prueba', role: 'Gerente', quote: 'Trabajo impecable y puntual.', rating: 5, status: 'published', sort_order: 1 },
    ],
    contact_messages: [
      {
        id: 'm01', name: 'Juan Pérez', email: 'juan.perez@example.com', phone: '+57 300 000 0000',
        subject: 'Cotización de bodega', message: 'Buenas tardes, requiero cotizar la construcción de una bodega.',
        project_type: 'Industrial', budget_range: '100-200 millones', timeline: '6 meses', status: 'new',
        is_spam: false, website: null, read: false, created_at: '2026-11-01T10:00:00Z',
      },
    ],
    content_blocks: [],
  },
  extreme: {
    projects: [
      EXTREME_PROJECT,
      {
        id: 'x02', title: 'Proyecto normal de contraste', slug: 'proyecto-normal-de-contraste',
        description: 'Descripción normal para comparar con el extremo.',
        location: 'Armenia', price_min_wages: null, status: 'published', featured: false, sort_order: 2,
        external_url: null, client: null, scope: null, timeline: null, progress: null, results: null, key_figures: [],
      },
    ],
    project_categories: [{ project_id: 'x01', categories: { name: `Rehabilitación ${W60} y refuerzo estructural` } }],
    project_images: [
      { project_id: 'x01', storage_path: 'x01/a.jpg', is_cover: true, sort_order: 0, alt: `Fotografía aérea de ${W60}`, title: `Portada de ${W70}`, description: `${LONG_PARAGRAPHS}`, category: `Estructura ${W60}` },
      { project_id: 'x01', storage_path: 'x01/b.jpg', is_cover: false, sort_order: 1, alt: 'Detalle de muro', title: 'Muro', description: 'Muro de contención', category: 'Estructura' },
    ],
    categories: [
      { id: 'cx1', name: `Rehabilitación ${W60} y refuerzo estructural`, slug: 'rehabilitacion', sort_order: 1 },
      { id: 'cx2', name: 'Edificaciones', slug: 'edificaciones', sort_order: 2 },
    ],
    services: [EXTREME_SERVICE],
    testimonials: EXTREME_TESTIMONIALS,
    contact_messages: EXTREME_MESSAGES,
    content_blocks: EXTREME_CONTENT_BLOCKS,
  },
  empty: {
    projects: [], project_categories: [], project_images: [], categories: [],
    services: [], testimonials: [], contact_messages: [], content_blocks: [],
  },
  many: {
    projects: MANY_PROJECTS,
    project_categories: MANY_PROJECTS.slice(0, 15).map((p, i) => ({
      project_id: p.id,
      categories: { name: ['Edificaciones', 'Infraestructura', 'Industrial', `Salud ${i}`][i % 4] },
    })),
    project_images: MANY_PROJECTS.slice(0, 10).map((p, i) => ({
      project_id: p.id, storage_path: `${p.id}/cover.jpg`, is_cover: true, sort_order: 0,
      alt: `Imagen ${i + 1}`, title: null, description: null, category: null,
    })),
    categories: [
      { id: 'c1', name: 'Edificaciones', slug: 'edificaciones', sort_order: 1 },
      { id: 'c2', name: 'Infraestructura', slug: 'infraestructura', sort_order: 2 },
      { id: 'c3', name: 'Industrial', slug: 'industrial', sort_order: 3 },
      { id: 'c4', name: 'Salud', slug: 'salud', sort_order: 4 },
    ],
    services: MANY_SERVICES,
    testimonials: [],
    contact_messages: [],
    content_blocks: [],
  },
};

export { DATASETS, photo };

// ── Sesión admin simulada ────────────────────────────────────────────────
const ADMIN_USER = {
  id: '00000000-0000-4000-8000-000000000001',
  aud: 'authenticated',
  role: 'authenticated',
  email: 'qa-admin@ingesocc.test',
  email_confirmed_at: '2026-01-01T00:00:00Z',
  phone: '',
  confirmed_at: '2026-01-01T00:00:00Z',
  last_sign_in_at: '2026-01-01T00:00:00Z',
  app_metadata: { provider: 'email', providers: ['email'] },
  user_metadata: {},
  identities: [],
  created_at: '2026-01-01T00:00:00Z',
  updated_at: '2026-01-01T00:00:00Z',
};

const SESSION = {
  access_token: 'qa-mock-access-token',
  token_type: 'bearer',
  expires_in: 86400,
  expires_at: Math.floor(Date.now() / 1000) + 86400,
  refresh_token: 'qa-mock-refresh-token',
  user: ADMIN_USER,
};

/**
 * Instala TODOS los mocks de red en la página:
 *  - `dataset`: 'normal' | 'extreme' | 'empty' | 'many' | null (null = abortar
 *    las queries REST para forzar el seed estático; determinista y sin red).
 *  - `auth`: true habilita login admin simulado (token + user + logout).
 * Las imágenes externas siempre se sirven con un PNG 1200×800.
 */
export async function installNetworkMocks(page, { dataset = null, auth = false } = {}) {
  await page.route('**/*', (route) => {
    const url = new URL(route.request().url());
    const pathname = url.pathname;
    const isLocalhost = url.hostname === 'localhost' || url.hostname === '127.0.0.1';

    // ── Supabase Auth ──
    if (auth && pathname.startsWith('/auth/v1/')) {
      if (pathname === '/auth/v1/token') {
        return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(SESSION) });
      }
      if (pathname === '/auth/v1/user') {
        return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(ADMIN_USER) });
      }
      if (pathname === '/auth/v1/logout') {
        return route.fulfill({ status: 204, body: '' });
      }
      return route.fulfill({ status: 200, contentType: 'application/json', body: '{}' });
    }

    // ── Supabase REST (PostgREST) ──
    if (pathname.startsWith('/rest/v1/')) {
      if (!dataset) {
        return route.abort(); // fuerza el fallback al seed estático de la app
      }
      if (pathname.startsWith('/rest/v1/profiles')) {
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ role: 'admin' }),
        });
      }
      const table = pathname.replace('/rest/v1/', '').split('?')[0];
      const rows = DATASETS[dataset]?.[table] ?? [];
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(rows),
      });
    }

    // ── Imágenes externas: PNG sólido 1200×800 (ratio natural 3:2) ──
    const isImage =
      /\.(png|jpe?g|webp|avif|gif)(\?|$)/i.test(pathname) ||
      pathname.startsWith('/storage/v1/object/public/');
    if (isImage && !isLocalhost) {
      return route.fulfill({
        status: 200,
        contentType: 'image/png',
        body: makePng(1200, 800),
      });
    }

    // ── Resto de red externa: abortada (layout determinista) ──
    if (isLocalhost) return route.continue();
    return route.abort();
  });
}
