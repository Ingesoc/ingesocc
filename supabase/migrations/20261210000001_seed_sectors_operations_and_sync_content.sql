-- ============================================================================
-- Sincroniza el contenido público con la revisión 2026-11-23 y siembra los
-- sectores y operaciones.
--
-- Contexto: el sitio público lee `content_blocks`, `sectors` y
-- `operation_*` desde Supabase (la DB es la fuente de verdad; los seeds del
-- bundle son solo respaldo). En producción, la tabla `content_blocks` conservaba
-- el contenido del andamiaje original y `sectors`/`operation_*` estaban vacías
-- porque sus datos vivían únicamente en `supabase/seed.sql`, que `db push` NO
-- ejecuta. Esta migración deja la base de datos consistente sin depender del
-- seed local.
--
-- Es idempotente: se puede ejecutar varias veces sin duplicar datos ni romper
-- el contenido que el cliente haya editado en las imágenes.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Inicio (hero, cifras y capacidad)
-- ----------------------------------------------------------------------------

update public.content_blocks
set value_text = 'Ingeniería estructural de alta precisión. Proyectos que perduran.',
    updated_at = now()
where page = 'home' and section_key = 'hero.title';

update public.content_blocks
set value_text = 'Diseñamos y ejecutamos proyectos con precisión, propósito y una visión que permanece.',
    updated_at = now()
where page = 'home' and section_key = 'hero.subtitle';

update public.content_blocks
set value_text = 'Hablemos', updated_at = now()
where page = 'home' and section_key = 'hero.cta_label';

-- La fotografía real de estructura metálica la carga el cliente desde el CMS.
-- Solo se crea si no existe para no pisar una imagen ya subida.
insert into public.content_blocks (page, section_key, type, value_image_path) values
  ('home', 'hero.background_image', 'image', 'https://images.unsplash.com/photo-1541888946425-d81bb19240f5?auto=format&fit=crop&w=1600&q=80')
on conflict (page, section_key) do nothing;

-- 30+ años. Se elimina el contador "120+ proyectos" (ya no se muestra).
update public.content_blocks
set value_number = 30, updated_at = now()
where page = 'home' and section_key = 'stats.years_experience';

delete from public.content_blocks
where page = 'home' and section_key = 'stats.projects_executed';

update public.content_blocks
set value_number = 8, updated_at = now()
where page = 'home' and section_key = 'stats.sectors_served';

update public.content_blocks
set value_text = 'Nuestra Capacidad a su Servicio', updated_at = now()
where page = 'home' and section_key = 'capacidad.title';

update public.content_blocks
set value_text = 'Ejecutamos proyectos de infraestructura, industria y salud con equipo técnico propio, taller de fabricación metálica y procesos de calidad.',
    updated_at = now()
where page = 'home' and section_key = 'capacidad.description';

update public.content_blocks
set value_text = 'Experiencia Técnica', updated_at = now()
where page = 'home' and section_key = 'capacidad.card1.title';

update public.content_blocks
set value_text = 'Experiencia técnica: más de 30 años.', updated_at = now()
where page = 'home' and section_key = 'capacidad.card1.description';

update public.content_blocks
set value_text = 'Fabricación de estructuras metálicas', updated_at = now()
where page = 'home' and section_key = 'capacidad.card2.title';

update public.content_blocks
set value_text = 'Taller propio para estructuras y componentes metálicos fabricados a medida con control de calidad.',
    updated_at = now()
where page = 'home' and section_key = 'capacidad.card2.description';

update public.content_blocks
set value_text = 'Ingeniería de Precisión', updated_at = now()
where page = 'home' and section_key = 'capacidad.card3.title';

update public.content_blocks
set value_text = 'Diseño y cálculo estructural bajo estándares exigentes para obras seguras, eficientes y duraderas.',
    updated_at = now()
where page = 'home' and section_key = 'capacidad.card3.description';

update public.content_blocks
set value_text = '¿Tiene un proyecto en mente?', updated_at = now()
where page = 'home' and section_key = 'cta.title';

-- ----------------------------------------------------------------------------
-- 2. Quiénes somos (historia, últimos proyectos y equipo real)
-- ----------------------------------------------------------------------------

update public.content_blocks
set value_text = 'Somos una empresa familiar especializada en diseño, construcción, fabricación y montaje en los sectores de salud, industria, vivienda e infraestructura. Nuestro equipo suma más de 30 años de experiencia estructural, más de 20 años de recorrido conjunto en proyectos exigentes y de consolidación institucional, manteniendo siempre la calidad técnica y el rigor en cada detalle.',
    updated_at = now()
where page = 'about' and section_key = 'historia.text';

-- "Últimos proyectos ejecutados" (el título vive en el template).
update public.content_blocks
set value_text = 'Puente vehicular de 43 m, Guaduales de La Bretaña, Armenia', updated_at = now()
where page = 'about' and section_key = 'timeline.item1.title';
update public.content_blocks
set value_number = 2026, updated_at = now()
where page = 'about' and section_key = 'timeline.item1.year';

update public.content_blocks
set value_text = 'Puente vehicular de 39 m, Palmas de La Bretaña, Armenia', updated_at = now()
where page = 'about' and section_key = 'timeline.item2.title';
update public.content_blocks
set value_number = 2025, updated_at = now()
where page = 'about' and section_key = 'timeline.item2.year';

update public.content_blocks
set value_text = 'Diseños y remodelación por ampliación de servicios diagnósticos en CEDICAF, Tuluá', updated_at = now()
where page = 'about' and section_key = 'timeline.item3.title';
update public.content_blocks
set value_number = 2024, updated_at = now()
where page = 'about' and section_key = 'timeline.item3.year';

update public.content_blocks
set value_text = 'Puente vehicular de 18 m, Av. Kevin Ángel, Manizales', updated_at = now()
where page = 'about' and section_key = 'timeline.item4.title';
update public.content_blocks
set value_number = 2023, updated_at = now()
where page = 'about' and section_key = 'timeline.item4.year';

-- Equipo real. Las fotos se dejan como estén (el cliente las sube desde el CMS).
update public.content_blocks
set value_text = 'Julián A. Gordillo', updated_at = now()
where page = 'about' and section_key = 'equipo.member1.name';
update public.content_blocks
set value_text = 'Gerencia y dirección técnica', updated_at = now()
where page = 'about' and section_key = 'equipo.member1.role';

update public.content_blocks
set value_text = 'Diana L. Arias', updated_at = now()
where page = 'about' and section_key = 'equipo.member2.name';
update public.content_blocks
set value_text = 'Gestión de calidad, diseño', updated_at = now()
where page = 'about' and section_key = 'equipo.member2.role';

update public.content_blocks
set value_text = 'Julián C. Gordillo', updated_at = now()
where page = 'about' and section_key = 'equipo.member3.name';
update public.content_blocks
set value_text = 'Representante legal', updated_at = now()
where page = 'about' and section_key = 'equipo.member3.role';

-- El cuarto cupo ya no se usa en la página.
delete from public.content_blocks
where page = 'about' and section_key like 'equipo.member4.%';

-- ----------------------------------------------------------------------------
-- 3. Contacto y servicios
-- ----------------------------------------------------------------------------

update public.content_blocks
set value_text = 'gerencia@ingesocc.com', updated_at = now()
where page = 'contact' and section_key = 'email';

update public.services
set name = 'Fabricación de estructuras metálicas', updated_at = now()
where slug = 'fabricacion-metalica';

-- ----------------------------------------------------------------------------
-- 4. Sectores atendidos (Home) — antes solo en seed.sql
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
-- 5. Operaciones en ejecución (Quiénes somos + preview del Home)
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
