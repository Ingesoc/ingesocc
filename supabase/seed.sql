-- ============================================================================
-- Ingesocc SAS — Datos semilla (Fases 1 y 2)
-- Aplicar después de las migraciones de supabase/migrations/ (supabase db push).
-- En desarrollo local con Docker, `supabase db reset` la aplica automáticamente.
-- Idempotente: se puede re-ejecutar sin romper.
-- Mantiene el mismo contenido que los seeds estáticos de la app (Fase 2):
--   features/content-blocks/data-access/content-blocks.service.ts
--   features/projects/data-access/projects.service.ts
--   features/services/data-access/services.service.ts
-- ============================================================================

-- ----------------------------------------------------------------------------
-- Categorías (sección 1.2 del plan — las 4 reales del filtro)
-- ----------------------------------------------------------------------------
insert into public.categories (name, slug, sort_order) values
  ('Edificaciones',          'edificaciones',          1),
  ('Estructuras Metálicas',  'estructuras-metalicas',  2),
  ('Puentes',                'puentes',                3),
  ('Proyectos Especiales',   'proyectos-especiales',   4)
on conflict (slug) do nothing;

-- ----------------------------------------------------------------------------
-- Servicios (sección 1.3 del plan — los 6 del maquetado como semilla)
-- sort_order prioriza infraestructura / hospitalario / industrial sobre vivienda
-- photo_path: mismas URLs de Unsplash que los seeds estáticos (services.service.ts)
-- deliverables: mismas listas que el seed estático (Fase 3.2). scope/faq en
-- NULL: la página usa sus respaldos genéricos. Copy [PENDIENTE: validar con
-- el cliente] — para que el sitio se vea igual con la DB aplicada que sin ella.
-- ----------------------------------------------------------------------------
insert into public.services (name, slug, description, scope, deliverables, faq, icon_name, photo_path, status, sort_order) values
  ('Proyectos de Infraestructura', 'proyectos-de-infraestructura',
   'Desarrollamos puentes, obras civiles y grandes estructuras que conectan comunidades y fomentan el progreso',
   null,
   '["Estudios y diseños preliminares", "Gerencia de obra e interventoría", "Construcción de obras civiles", "Entrega y puesta en servicio"]'::jsonb,
   null, null, 'https://images.unsplash.com/photo-1503387762-592deb58ef4e?auto=format&fit=crop&w=1200&q=85', 'published', 1),
  ('Proyectos Hospitalarios', 'proyectos-hospitalarios',
   'Construcción especializada de centros de salud, cumpliendo con los más altos estándares de calidad y funcionalidad',
   null,
   '["Adecuación y montaje de áreas asistenciales", "Instalaciones y redes hospitalarias", "Acabados y control de bioseguridad", "Documentación y puesta en marcha"]'::jsonb,
   null, null, 'https://images.unsplash.com/photo-1538108149393-fbbd81895907?auto=format&fit=crop&w=1200&q=85', 'published', 2),
  ('Proyectos Industriales', 'proyectos-industriales',
   'Fabricamos e instalamos naves industriales, plantas de producción y bodegas optimizadas para la eficiencia operativa',
   null,
   '["Obra civil para nave industrial", "Estructuras metálicas y cubiertas", "Instalaciones técnicas industriales", "Montaje y puesta en marcha"]'::jsonb,
   null, 'factory', null, 'published', 3),
  ('Consultoría y Diseño', 'consultoria-y-diseno',
   'Acompañamos desde la conceptualización, ofreciendo diseños innovadores y viables que optimizan recursos y garantizan resultados',
   null,
   '["Levantamientos y diagnóstico", "Diseño arquitectónico y estructural", "Documentos técnicos y memorias", "Acompañamiento en licencias"]'::jsonb,
   null, 'ruler', null, 'published', 4),
  ('Fabricación de estructuras metálicas', 'fabricacion-metalica',
   'Especialistas en la fabricación a medida de estructuras metálicas de alta precisión para cualquier tipo de proyecto',
   null,
   '["Diseño y despiece técnico", "Fabricación en taller", "Recubrimiento anticorrosivo", "Montaje en sitio"]'::jsonb,
   null, 'frame', null, 'published', 5),
  ('Proyectos de Vivienda', 'proyectos-de-vivienda',
   'Ejecutamos proyectos de vivienda unifamiliar y multifamiliar con diseños modernos y estructuras duraderas',
   null,
   '["Diseño y legalización del proyecto", "Construcción de vivienda", "Urbanismo y zonas comunes", "Entrega de obra y acompañamiento"]'::jsonb,
   null, 'home', null, 'published', 6)
on conflict (slug) do nothing;

-- ----------------------------------------------------------------------------
-- content_blocks (sección 1.4 del plan — inventario completo por página)
-- Las imágenes usan las mismas URLs de Unsplash que los seeds estáticos de la
-- app (content-blocks.service.ts) para que el sitio se vea igual con la DB
-- aplicada que sin ella (plan 1.7/§22). El admin puede reemplazarlas después.
-- ----------------------------------------------------------------------------
insert into public.content_blocks (page, section_key, type, value_text, value_number) values
  -- Global (header/footer de todas las páginas)
  ('global', 'cta_label',            'text',   'Solicitar Cotización', null),
  ('global', 'social_linkedin',      'text',   'https://www.linkedin.com/company/ingesocc', null),
  ('global', 'social_facebook',      'text',   'https://www.facebook.com/ingesocc', null),
  ('global', 'social_instagram',     'text',   'https://www.instagram.com/ingesocc', null),
  -- Home — hero y estadísticas
  ('home',   'hero.title',           'text',   'Ingeniería estructural de alta precisión. Proyectos que perduran.', null),
  ('home',   'hero.subtitle',        'text',   'Diseñamos y ejecutamos proyectos con precisión, propósito y una visión que permanece.', null),
  ('home',   'hero.cta_label',       'text',   'Hablemos', null),
  ('home',   'stats.years_experience',  'number', null, 30),
  ('home',   'stats.sectors_served',    'number', null, 8),
  -- Home — capacidad
  ('home',   'capacidad.title',       'text', 'Nuestra Capacidad a su Servicio', null),
  ('home',   'capacidad.description', 'text', 'Ejecutamos proyectos de infraestructura, industria y salud con equipo técnico propio, taller de fabricación metálica y procesos de calidad.', null),
  ('home',   'capacidad.card1.title', 'text', 'Experiencia Técnica', null),
  ('home',   'capacidad.card1.description', 'text', 'Experiencia técnica: más de 30 años.', null),
  ('home',   'capacidad.card2.title', 'text', 'Fabricación de estructuras metálicas', null),
  ('home',   'capacidad.card2.description', 'text', 'Taller propio para estructuras y componentes metálicos fabricados a medida con control de calidad.', null),
  ('home',   'capacidad.card3.title', 'text', 'Ingeniería de Precisión', null),
  ('home',   'capacidad.card3.description', 'text', 'Diseño y cálculo estructural bajo estándares exigentes para obras seguras, eficientes y duraderas.', null),
  ('home',   'cta.title',             'text', '¿Tiene un proyecto en mente?', null),
  -- Quiénes Somos
  ('about',  'hero.title',            'text', 'Quiénes Somos', null),
  ('about',  'hero.subtitle',         'text', 'Nuestra Trayectoria y Compromiso', null),
  ('about',  'historia.text',         'richtext', 'Somos una empresa familiar especializada en diseño, construcción, fabricación y montaje en los sectores de salud, industria, vivienda e infraestructura. Nuestro equipo suma más de 30 años de experiencia estructural, más de 20 años de recorrido conjunto en proyectos exigentes y de consolidación institucional, manteniendo siempre la calidad técnica y el rigor en cada detalle.', null),
  ('about',  'timeline.item1.title',  'text', 'Puente vehicular de 43 m, Guaduales de La Bretaña, Armenia', null),
  ('about',  'timeline.item1.year',   'number', null, 2026),
  ('about',  'timeline.item2.title',  'text', 'Puente vehicular de 39 m, Palmas de La Bretaña, Armenia', null),
  ('about',  'timeline.item2.year',   'number', null, 2025),
  ('about',  'timeline.item3.title',  'text', 'Diseños y remodelación por ampliación de servicios diagnósticos en CEDICAF, Tuluá', null),
  ('about',  'timeline.item3.year',   'number', null, 2024),
  ('about',  'timeline.item4.title',  'text', 'Puente vehicular de 18 m, Av. Kevin Ángel, Manizales', null),
  ('about',  'timeline.item4.year',   'number', null, 2023),
  ('about',  'mision.text',           'richtext', 'Convertir ideas en espacios de valor, uniendo conocimiento técnico, sensibilidad arquitectónica y ejecución rigurosa para crear obras que mejoran la vida de quienes las habitan.', null),
  ('about',  'vision.text',           'richtext', 'Ser reconocidos en Colombia como referentes en obras de infraestructura, industria y salud, destacando por la calidad, la seguridad y el compromiso con cada cliente.', null),
  ('about',  'valores.text',          'richtext', 'Compromiso, precisión, seguridad y transparencia en cada proyecto, desde la primera línea hasta la última entrega.', null),
  -- Equipo real de la empresa. Fotos vacías hasta que el cliente las cargue.
  ('about',  'equipo.member1.name',   'text', 'Julián A. Gordillo', null),
  ('about',  'equipo.member1.role',   'text', 'Gerencia y dirección técnica', null),
  ('about',  'equipo.member2.name',   'text', 'Diana L. Arias', null),
  ('about',  'equipo.member2.role',   'text', 'Gestión de calidad, diseño', null),
  ('about',  'equipo.member3.name',   'text', 'Julián C. Gordillo', null),
  ('about',  'equipo.member3.role',   'text', 'Representante legal', null),
  -- Certificaciones/licencias: cupos VACÍOS a propósito. Las aporta el cliente
  -- vía el CMS (plan 1.4); no se inventan datos (la sección muestra el estado
  -- "en validación" mientras no haya títulos).
  ('about',  'certificaciones.item1.title', 'text', '', null),
  ('about',  'certificaciones.item1.issuer','text', '', null),
  ('about',  'certificaciones.item1.link',  'text', '', null),
  ('about',  'certificaciones.item2.title', 'text', '', null),
  ('about',  'certificaciones.item2.issuer','text', '', null),
  ('about',  'certificaciones.item2.link',  'text', '', null),
  ('about',  'certificaciones.item3.title', 'text', '', null),
  ('about',  'certificaciones.item3.issuer','text', '', null),
  ('about',  'certificaciones.item3.link',  'text', '', null),
  ('about',  'certificaciones.item4.title', 'text', '', null),
  ('about',  'certificaciones.item4.issuer','text', '', null),
  ('about',  'certificaciones.item4.link',  'text', '', null),
  -- Contacto (datos de ejemplo del diseño actual — reemplazar por los reales, plan 1.6/1.7)
  ('contact','title',                 'text', 'Contacto', null),
  ('contact','subtitle',              'text', 'Cuéntenos sobre su proyecto y le responderemos a la brevedad.', null),
  -- Datos reales de la empresa (fuente: src/constants/project.ts de VentaDeLotes)
  ('contact','phone',                 'text', '+57 312 737 0811', null),
  ('contact','email',                 'text', 'gerencia@ingesocc.com', null),
  ('contact','address',               'text', 'Armenia – km 6 vía La Tebaida, Bodega 2', null),
  ('contact','privacy_note',          'text', 'Tus datos serán tratados con confidencialidad.', null)
on conflict (page, section_key) do nothing;

-- Portadas de Servicios y Proyectos (editables desde el CMS).
insert into public.content_blocks (page, section_key, type, value_text) values
  ('services','hero.title',    'text', 'Servicios', null),
  ('services','hero.subtitle', 'text', 'Del concepto a la realidad: soluciones integrales de ingeniería, construcción y fabricación metálica.', null),
  ('projects','hero.title',    'text', 'Proyectos', null),
  ('projects','hero.subtitle', 'text', 'Obras de edificación, infraestructura y estructuras metálicas ejecutadas con precisión y compromiso.', null)
on conflict (page, section_key) do nothing;

-- WhatsApp corporativo: CTA funcional de la página /contacto (wa.me, formato
-- internacional sin símbolos). La página lo muestra como "Escríbenos por WhatsApp".
insert into public.content_blocks (page, section_key, type, value_text) values
  ('contact','whatsapp', 'text', 'https://wa.me/573127370811')
on conflict (page, section_key) do nothing;

-- Bloques de imagen: mismas URLs de Unsplash que los seeds estáticos. La app
-- resuelve value_image_path tal cual si ya es una URL completa (supabase.service).
insert into public.content_blocks (page, section_key, type, value_image_path) values
  ('home',   'hero.background_image', 'image', 'https://images.unsplash.com/photo-1541888946425-d81bb19240f5?auto=format&fit=crop&w=1600&q=80'),
  ('about',    'hero.background_image', 'image', 'https://images.unsplash.com/photo-1503387762-592deb58ef4e?auto=format&fit=crop&w=1600&q=80'),
  ('services', 'hero.background_image', 'image', 'https://images.unsplash.com/photo-1581094794329-c8112a89af12?auto=format&fit=crop&w=1600&q=80'),
  ('projects', 'hero.background_image', 'image', 'https://res.cloudinary.com/j5a9xyaq/image/upload/v1784303937/laholanda/landscapes/DJI_0131.webp'),
  ('about',  'historia.image',        'image', 'https://images.unsplash.com/photo-1590579491624-f98f36d4c763?auto=format&fit=crop&w=1200&q=85'),
  -- Logos de certificaciones: vacíos (los aporta el cliente desde el CMS).
  ('about',  'certificaciones.item1.logo', 'image', null),
  ('about',  'certificaciones.item2.logo', 'image', null),
  ('about',  'certificaciones.item3.logo', 'image', null),
  ('about',  'certificaciones.item4.logo', 'image', null)
on conflict (page, section_key) do nothing;

-- ----------------------------------------------------------------------------
-- Proyectos de ejemplo (sección 1.7 del plan)
-- OJO: son ilustrativos (referencia de estructura/formato), NO contenido a
-- publicar. Por eso se insertan con status = 'draft': el sitio público NUNCA
-- debe mostrar fixtures. El portafolio real se carga vía el CRUD del panel
-- admin y se publica explícitamente desde ahí.
-- ----------------------------------------------------------------------------
insert into public.projects (title, slug, description, price_min_wages, status, featured, sort_order) values
  ('Casa Ladera', 'casa-ladera',
   'Proyecto residencial unifamiliar de dos niveles con diseño contemporáneo, grandes ventanales y acabados de alta calidad, integrado a la topografía del lote.',
   180.00, 'draft', true, 1),
  ('Distrito 48', 'distrito-48',
   'Edificio comercial de oficinas con fachada moderna en muro cortina, espacios flexibles y áreas comunes de alto estándar.',
   320.00, 'draft', true, 2),
  ('Taller Norte', 'taller-norte',
   'Nave industrial en estructura metálica con cubierta liviana, amplios vanos libres y piso de alto tránsito para operación logística.',
   240.00, 'draft', true, 3),
  ('Puente Metálico Veredal "El Progreso"', 'puente-metalico-veredal-el-progreso',
   'Puente vehicular en estructura metálica que conecta dos veredas, con luces de 24 m y barandas de seguridad certificadas.',
   350.00, 'draft', false, 4),
  ('Bodega Estructural XYZ', 'bodega-estructural-xyz',
   'Bodega industrial de 2.400 m² con pórticos metálicos, cubierta en panel y sistema contra incendios.',
   250.00, 'draft', false, 5),
  ('Torre de Oficinas Centro', 'torre-de-oficinas-centro',
   'Edificación de 8 niveles en concreto reforzado con fachada en muro cortina y dos sótanos de parqueadero.',
   480.00, 'draft', false, 6),
  ('Centro de Salud Municipal', 'centro-de-salud-municipal',
   'Centro de salud de baja complejidad con áreas de urgencias, hospitalización y consulta externa, construido bajo estándares hospitalarios.',
   410.00, 'draft', false, 7),
  ('Planta de Producción Andina', 'planta-de-produccion-andina',
   'Planta de producción con estructura metálica de gran luz, mezzanines de proceso y sistemas de ventilación industrial.',
   300.00, 'draft', false, 8),
  ('Puente Peatonal Parque Lineal', 'puente-peatonal-parque-lineal',
   'Puente peatonal curvo en acero que articula el parque lineal con la zona comercial, con iluminación integrada.',
   90.00, 'draft', false, 9),
  ('Conjunto Residencial Altos del Café', 'conjunto-residencial-altos-del-cafe',
   'Conjunto de vivienda multifamiliar con 3 torres, zonas verdes, piscina y urbanismo interior completo.',
   520.00, 'draft', false, 10)
on conflict (slug) do nothing;

-- Asignación de categorías (slug del proyecto -> slug de categoría)
insert into public.project_categories (project_id, category_id)
select p.id, c.id
from (values
  ('casa-ladera',                           'edificaciones'),
  ('distrito-48',                           'edificaciones'),
  ('taller-norte',                          'estructuras-metalicas'),
  ('puente-metalico-veredal-el-progreso',   'puentes'),
  ('bodega-estructural-xyz',                'estructuras-metalicas'),
  ('torre-de-oficinas-centro',              'edificaciones'),
  ('centro-de-salud-municipal',             'proyectos-especiales'),
  ('planta-de-produccion-andina',           'estructuras-metalicas'),
  ('puente-peatonal-parque-lineal',         'puentes'),
  ('conjunto-residencial-altos-del-cafe',   'edificaciones')
) as mapping(project_slug, category_slug)
join public.projects p on p.slug = mapping.project_slug
join public.categories c on c.slug = mapping.category_slug
on conflict do nothing;

-- ----------------------------------------------------------------------------
-- Proyecto La Holanda (único proyecto real del portafolio; el resto son
-- fixtures ilustrativos en draft). Publicada y destacada por decisión del
-- negocio: es el caso de éxito con micrositio oficial
-- (https://laholanda.ingesocc.com/), enlazado vía projects.external_url.
-- Fuente de datos: micrositio oficial y src/constants/project.ts de VentaDeLotes.
-- ----------------------------------------------------------------------------
-- `location` es la ubicación DE LA OBRA. La dirección corporativa (Armenia,
-- km 6 vía La Tebaida) está en content_blocks y no se mezcla aquí.
insert into public.projects (title, slug, description, location, status, featured, sort_order, external_url) values
  ('La Holanda', 'la-holanda',
   'Parcelación campestre desarrollada por Ingesocc S.A.S. en Quimbaya, Quindío: un proyecto de inversión, valorización y calidad de vida en la vía Quimbaya - Alcalá, vereda Jazmín. Conoce el micrositio oficial con toda la información de lotes y disponibilidad.',
   'Vía Quimbaya - Alcalá, Vereda Jazmín, Quimbaya, Quindío',
   'published', true, 0, 'https://laholanda.ingesocc.com/')
on conflict (slug) do nothing;

insert into public.project_categories (project_id, category_id)
select p.id, c.id
from (values ('la-holanda', 'proyectos-especiales')) as mapping(project_slug, category_slug)
join public.projects p on p.slug = mapping.project_slug
join public.categories c on c.slug = mapping.category_slug
on conflict do nothing;

-- Portada oficial: og:image del micrositio (Cloudinary de la empresa).
-- resolvePublicUrl devuelve las URL completas tal cual (supabase.service).
-- El `alt` describe lo que se ve en la foto (regla: no se inventa contenido
-- técnico). Las columnas title/description/category se dejan en NULL: las
-- diligencia el admin cuando exista información verificada de cada imagen.
insert into public.project_images (project_id, storage_path, is_cover, sort_order, alt)
select p.id,
       'https://res.cloudinary.com/j5a9xyaq/image/upload/v1784303937/laholanda/landscapes/DJI_0131.webp',
       true, 0,
       'Vista aérea del entorno de La Holanda, en la vía Quimbaya - Alcalá, Quimbaya'
from public.projects p
where p.slug = 'la-holanda'
  and not exists (select 1 from public.project_images pi where pi.project_id = p.id);

-- Imágenes de portada/galería: mismas URLs de Unsplash que los seeds estáticos
-- (projects.service.ts) para que el sitio se vea igual con la DB aplicada que
-- sin ella (plan 1.7/§22). El admin puede reemplazarlas desde el panel.
-- storage_path guarda la URL completa; resolvePublicUrl la devuelve tal cual.
-- NOT EXISTS: sin él, re-ejecutar el seed duplicaría filas (project_images no
-- tiene clave natural única; el guard por proyecto mantiene la idempotencia).
insert into public.project_images (project_id, storage_path, is_cover, sort_order)
select p.id, img.storage_path, img.is_cover, img.sort_order
from (values
  ('casa-ladera', 'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1400&q=85', true, 0),
  ('casa-ladera', 'https://images.unsplash.com/photo-1600607687920-4e2a09cf159d?auto=format&fit=crop&w=1400&q=85', false, 1),
  ('distrito-48', 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=1200&q=85', true, 0),
  ('taller-norte', 'https://images.unsplash.com/photo-1503387762-592deb58ef4e?auto=format&fit=crop&w=1200&q=85', true, 0),
  ('puente-metalico-veredal-el-progreso', 'https://images.unsplash.com/photo-1541888946425-d81bb19240f5?auto=format&fit=crop&w=1600&q=85', true, 0),
  ('puente-metalico-veredal-el-progreso', 'https://images.unsplash.com/photo-1429497419816-9ca5cfb4571a?auto=format&fit=crop&w=1400&q=85', false, 1),
  ('bodega-estructural-xyz', 'https://images.unsplash.com/photo-1567958451986-2de427a4a0be?auto=format&fit=crop&w=1400&q=85', true, 0),
  ('bodega-estructural-xyz', 'https://images.unsplash.com/photo-1587293852726-70cdb56c2866?auto=format&fit=crop&w=1400&q=85', false, 1),
  ('torre-de-oficinas-centro', 'https://images.unsplash.com/photo-1487958449943-2429e8be8625?auto=format&fit=crop&w=1400&q=85', true, 0),
  ('torre-de-oficinas-centro', 'https://images.unsplash.com/photo-1497366811353-6870744d04b2?auto=format&fit=crop&w=1400&q=85', false, 1),
  ('centro-de-salud-municipal', 'https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?auto=format&fit=crop&w=1400&q=85', true, 0),
  ('centro-de-salud-municipal', 'https://images.unsplash.com/photo-1538108149393-fbbd81895907?auto=format&fit=crop&w=1400&q=85', false, 1),
  ('planta-de-produccion-andina', 'https://images.unsplash.com/photo-1429497419816-9ca5cfb4571a?auto=format&fit=crop&w=1400&q=85', true, 0),
  ('planta-de-produccion-andina', 'https://images.unsplash.com/photo-1581094794329-c8112a89af12?auto=format&fit=crop&w=1400&q=85', false, 1),
  ('puente-peatonal-parque-lineal', 'https://images.unsplash.com/photo-1517649763962-0c623066013b?auto=format&fit=crop&w=1400&q=85', true, 0),
  ('conjunto-residencial-altos-del-cafe', 'https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=1400&q=85', true, 0),
  ('conjunto-residencial-altos-del-cafe', 'https://images.unsplash.com/photo-1460317442991-0ec209397118?auto=format&fit=crop&w=1400&q=85', false, 1)
) as img(project_slug, storage_path, is_cover, sort_order)
join public.projects p on p.slug = img.project_slug
where not exists (
  select 1 from public.project_images pi where pi.project_id = p.id
);

-- ----------------------------------------------------------------------------
-- Sectores atendidos (Home, revisión 2026-11-23)
-- ----------------------------------------------------------------------------
insert into public.sectors (title, slug, description, sort_order) values
  ('Sector Salud y Hospitalario', 'sector-salud-y-hospitalario',
   'Reforzamiento estructural de clínicas, adecuación de Unidades de Cuidados Intensivos (UCI), salas de radiología y consultorios bajo estrictos estándares normativos y operativos.',
   1),
  ('Infraestructura Vial y Puentes', 'infraestructura-vial-y-puentes',
   'Diseño, fabricación y montaje de puentes metálicos vehiculares y peatonales, obras de contención y desarrollo de infraestructura vial de alto impacto.',
   2),
  ('Sector Industrial y Farmacéutico', 'sector-industrial-y-farmaceutico',
   'Construcción y estructura metálica principal para grandes bodegas, laboratorios farmacéuticos y plantas de producción de alimentos con altos requerimientos técnicos.',
   3),
  ('Comercio y Hotelería', 'comercio-y-hoteleria',
   'Edificaciones comerciales, centros comerciales, complejos hoteleros y estructuras metálicas de gran luz para parqueaderos y zonas de alto tráfico.',
   4),
  ('Edificaciones Residenciales', 'edificaciones-residenciales',
   'Proyectos de vivienda multifamiliar, urbanizaciones y desarrollo estructural para vivienda campestre de alta especificación.',
   5),
  ('Obra Civil y Contención Especializada', 'obra-civil-y-contencion-especializada',
   'Ejecución integral de obra civil, muros y sistemas de contención de tierras, cimentaciones profundas y soluciones a la medida para terrenos complejos.',
   6)
on conflict (slug) do nothing;

-- ----------------------------------------------------------------------------
-- Operaciones en ejecución (Quiénes somos + preview del Home)
-- ----------------------------------------------------------------------------
insert into public.operation_categories (title, slug, sort_order) values
  ('Montaje de puentes y estructuras', 'montaje', 1),
  ('Soldadura e inspección', 'soldadura', 2),
  ('Taller metalúrgico', 'taller', 3),
  ('Obra civil y acabados', 'obra-civil', 4)
on conflict (slug) do nothing;

insert into public.operation_media (category_id, type, src, alt, sort_order)
select c.id, v.type, v.src, v.alt, v.sort_order
from (values
  ('montaje', 'image', 'https://res.cloudinary.com/j5a9xyaq/image/upload/v1790804308/ingesocc/content/operaciones/montaje-puente-con-grua.webp', 'Montaje de puente metálico con grúa', 1),
  ('montaje', 'image', 'https://res.cloudinary.com/j5a9xyaq/image/upload/v1790804304/ingesocc/content/operaciones/izaje-viga-metalica-puente.webp', 'Izaje de viga metálica de puente', 2),
  ('montaje', 'image', 'https://res.cloudinary.com/j5a9xyaq/image/upload/v1790804300/ingesocc/content/operaciones/estructura-metalica-del-puente.webp', 'Estructura metálica del puente', 3),
  ('montaje', 'image', 'https://res.cloudinary.com/j5a9xyaq/image/upload/v1790804312/ingesocc/content/operaciones/puente-estructura-desde-el-terreno.webp', 'Estructura del puente vista desde el terreno', 4),
  ('montaje', 'image', 'https://res.cloudinary.com/j5a9xyaq/image/upload/v1790804313/ingesocc/content/operaciones/puente-vista-aerea-01.webp', 'Puente terminado, vista aérea', 5),
  ('montaje', 'image', 'https://res.cloudinary.com/j5a9xyaq/image/upload/v1790804314/ingesocc/content/operaciones/puente-vista-aerea-02.webp', 'Puente en operación, vista aérea', 6),
  ('montaje', 'image', 'https://res.cloudinary.com/j5a9xyaq/image/upload/v1790804311/ingesocc/content/operaciones/puente-baranda-amarilla.webp', 'Puente con baranda de seguridad amarilla', 7),
  ('montaje', 'image', 'https://res.cloudinary.com/j5a9xyaq/image/upload/v1790804311/ingesocc/content/operaciones/puente-entrepiso-metalico.webp', 'Entrepiso metálico de puente', 8),
  ('montaje', 'image', 'https://res.cloudinary.com/j5a9xyaq/image/upload/v1790804303/ingesocc/content/operaciones/instalacion-en-puente-nocturna.webp', 'Instalación nocturna sobre el puente', 9),
  ('montaje', 'image', 'https://res.cloudinary.com/j5a9xyaq/image/upload/v1790804315/ingesocc/content/operaciones/refuerzo-de-puente-en-obra-nocturna.webp', 'Refuerzo del puente en obra nocturna', 10),
  ('montaje', 'image', 'https://res.cloudinary.com/j5a9xyaq/image/upload/v1790804316/ingesocc/content/operaciones/refuerzo-metalico-de-puente.webp', 'Refuerzo metálico de puente', 11),
  ('montaje', 'image', 'https://res.cloudinary.com/j5a9xyaq/image/upload/v1790804292/ingesocc/content/operaciones/armado-de-losa-de-puente.webp', 'Armado de losa del puente', 12),
  ('montaje', 'image', 'https://res.cloudinary.com/j5a9xyaq/image/upload/v1790804292/ingesocc/content/operaciones/apoyo-metalico-sobre-estribo.webp', 'Apoyo metálico sobre estribo del puente', 13),
  ('montaje', 'image', 'https://res.cloudinary.com/j5a9xyaq/image/upload/v1790804296/ingesocc/content/operaciones/detalle-de-estructura-arquitectonica.webp', 'Detalle de estructura arquitectónica', 14),
  ('montaje', 'image', 'https://res.cloudinary.com/j5a9xyaq/image/upload/v1790804299/ingesocc/content/operaciones/estructura-arquitectonica-fachada.webp', 'Estructura arquitectónica de fachada', 15),
  ('montaje', 'image', 'https://res.cloudinary.com/j5a9xyaq/image/upload/v1790804323/ingesocc/content/operaciones/trabajadores-montando-viga-metalica.webp', 'Trabajadores montando viga metálica', 16),
  ('montaje', 'video', 'https://res.cloudinary.com/j5a9xyaq/video/upload/v1790804306/ingesocc/content/operaciones/montaje-de-puente-en-obra.mp4', 'Video del montaje del puente en obra', 17),
  ('soldadura', 'image', 'https://res.cloudinary.com/j5a9xyaq/image/upload/v1790804295/ingesocc/content/operaciones/control-de-calidad-de-soldadura.webp', 'Control de calidad de soldadura', 1),
  ('soldadura', 'image', 'https://res.cloudinary.com/j5a9xyaq/image/upload/v1790804298/ingesocc/content/operaciones/equipo-de-inspeccion-de-soldadura.webp', 'Equipo de inspección de soldadura', 2),
  ('soldadura', 'image', 'https://res.cloudinary.com/j5a9xyaq/image/upload/v1790804301/ingesocc/content/operaciones/inspeccion-de-soldadura-en-placa.webp', 'Inspección de soldadura en placa', 3),
  ('soldadura', 'image', 'https://res.cloudinary.com/j5a9xyaq/image/upload/v1790804302/ingesocc/content/operaciones/inspeccion-de-soldadura-en-viga.webp', 'Inspección de soldadura en viga', 4),
  ('soldadura', 'image', 'https://res.cloudinary.com/j5a9xyaq/image/upload/v1790804310/ingesocc/content/operaciones/proceso-de-soldadura-en-viga.webp', 'Proceso de soldadura en viga', 5),
  ('soldadura', 'image', 'https://res.cloudinary.com/j5a9xyaq/image/upload/v1790804316/ingesocc/content/operaciones/soldador-en-fabricacion-de-viga.webp', 'Soldador en fabricación de viga', 6),
  ('soldadura', 'image', 'https://res.cloudinary.com/j5a9xyaq/image/upload/v1790804317/ingesocc/content/operaciones/soldadura-de-perfiles-metalicos.webp', 'Soldadura de perfiles metálicos', 7),
  ('soldadura', 'image', 'https://res.cloudinary.com/j5a9xyaq/image/upload/v1790804318/ingesocc/content/operaciones/soldadura-de-pernos-en-obra.webp', 'Soldadura de pernos en obra', 8),
  ('soldadura', 'image', 'https://res.cloudinary.com/j5a9xyaq/image/upload/v1790804318/ingesocc/content/operaciones/soldadura-de-piezas-metalicas.webp', 'Soldadura de piezas metálicas', 9),
  ('soldadura', 'image', 'https://res.cloudinary.com/j5a9xyaq/image/upload/v1790804319/ingesocc/content/operaciones/soldadura-de-viga-en-taller.webp', 'Soldadura de viga en taller', 10),
  ('soldadura', 'image', 'https://res.cloudinary.com/j5a9xyaq/image/upload/v1790804321/ingesocc/content/operaciones/trabajador-soldando-estructura.webp', 'Trabajador soldando estructura', 11),
  ('taller', 'image', 'https://res.cloudinary.com/j5a9xyaq/image/upload/v1790804300/ingesocc/content/operaciones/fabricacion-viga-en-taller.webp', 'Fabricación de viga en taller', 1),
  ('taller', 'image', 'https://res.cloudinary.com/j5a9xyaq/image/upload/v1790804310/ingesocc/content/operaciones/polipasto-en-taller-metalurgico.webp', 'Polipasto en taller metalúrgico', 2),
  ('taller', 'image', 'https://res.cloudinary.com/j5a9xyaq/image/upload/v1790804309/ingesocc/content/operaciones/placa-metalica-en-taller.webp', 'Placa metálica en taller', 3),
  ('taller', 'image', 'https://res.cloudinary.com/j5a9xyaq/image/upload/v1790804297/ingesocc/content/operaciones/ensamble-de-viga-con-pernos.webp', 'Ensamble de viga con pernos', 4),
  ('taller', 'image', 'https://res.cloudinary.com/j5a9xyaq/image/upload/v1790804299/ingesocc/content/operaciones/equipo-de-soldadura-de-pernos.webp', 'Equipo de soldadura de pernos', 5),
  ('taller', 'image', 'https://res.cloudinary.com/j5a9xyaq/image/upload/v1790804309/ingesocc/content/operaciones/pernos-estructurales.webp', 'Pernos estructurales', 6),
  ('taller', 'image', 'https://res.cloudinary.com/j5a9xyaq/image/upload/v1790804320/ingesocc/content/operaciones/soportes-metalicos-de-estructura.webp', 'Soportes metálicos de estructura', 7),
  ('obra-civil', 'image', 'https://res.cloudinary.com/j5a9xyaq/image/upload/v1790804291/ingesocc/content/operaciones/acabados-de-bano-en-obra.webp', 'Acabados de baño en obra', 1),
  ('obra-civil', 'image', 'https://res.cloudinary.com/j5a9xyaq/image/upload/v1790804295/ingesocc/content/operaciones/bano-con-ducha-y-revestimiento.webp', 'Baño con ducha y revestimiento', 2),
  ('obra-civil', 'image', 'https://res.cloudinary.com/j5a9xyaq/image/upload/v1790804302/ingesocc/content/operaciones/instalacion-de-lavamanos-en-bano.webp', 'Instalación de lavamanos en baño', 3),
  ('obra-civil', 'image', 'https://res.cloudinary.com/j5a9xyaq/image/upload/v1790804304/ingesocc/content/operaciones/lavamanos-con-espejo-iluminado.webp', 'Lavamanos con espejo iluminado', 4),
  ('obra-civil', 'image', 'https://res.cloudinary.com/j5a9xyaq/image/upload/v1790804305/ingesocc/content/operaciones/lavamanos-moderno-terminado.webp', 'Lavamanos moderno terminado', 5),
  ('obra-civil', 'image', 'https://res.cloudinary.com/j5a9xyaq/image/upload/v1790804322/ingesocc/content/operaciones/trabajadores-en-camion-mezclador.webp', 'Trabajadores en camión mezclador de concreto', 6),
  ('obra-civil', 'image', 'https://res.cloudinary.com/j5a9xyaq/image/upload/v1790804293/ingesocc/content/operaciones/armadura-de-columna-nocturna.webp', 'Armadura de columna en obra nocturna', 7),
  ('obra-civil', 'image', 'https://res.cloudinary.com/j5a9xyaq/image/upload/v1790804294/ingesocc/content/operaciones/armadura-de-refuerzo-nocturna.webp', 'Armadura de refuerzo nocturna', 8),
  ('obra-civil', 'image', 'https://res.cloudinary.com/j5a9xyaq/image/upload/v1790804297/ingesocc/content/operaciones/encofrado-de-columna-en-obra.webp', 'Encofrado de columna en obra', 9)
) as v(category_slug, type, src, alt, sort_order)
join public.operation_categories c on c.slug = v.category_slug
where not exists (
  select 1 from public.operation_media m where m.category_id = c.id and m.src = v.src
);