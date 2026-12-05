-- ============================================================================
-- Actualización de contenido: Home, Quiénes somos, equipo y correo.
-- Cambios pedidos por el cliente (Bloque A). Idempotente: se puede re-ejecutar.
--
-- El sitio en vivo lee `content_blocks`, no el seed del bundle; por eso los
-- textos se actualizan aquí además de en seed.sql y en los seeds estáticos.
-- ============================================================================

-- ── Home ────────────────────────────────────────────────────────────────────
-- Eslogan del hero.
update public.content_blocks
set value_text = 'Ingeniería estructural de alta precisión. Proyectos que perduran.', updated_at = now()
where page = 'home' and section_key = 'hero.title';

-- 30+ años de experiencia (antes 15).
update public.content_blocks
set value_number = 30, updated_at = now()
where page = 'home' and section_key = 'stats.years_experience';

-- Se elimina el contador "120+ proyectos" (ya no se muestra en el Home).
delete from public.content_blocks
where page = 'home' and section_key = 'stats.projects_executed';

-- Capacidad: experiencia técnica y fabricación de estructuras metálicas.
update public.content_blocks
set value_text = 'Experiencia técnica: más de 30 años.', updated_at = now()
where page = 'home' and section_key = 'capacidad.card1.description';

update public.content_blocks
set value_text = 'Fabricación de estructuras metálicas', updated_at = now()
where page = 'home' and section_key = 'capacidad.card2.title';

-- ── Quiénes somos ───────────────────────────────────────────────────────────
-- Historia: empresa familiar, 30+ años, 20+ de recorrido conjunto.
update public.content_blocks
set value_text = 'Somos una empresa familiar con más de 30 años de experiencia en el sector de la construcción. A lo largo de los últimos 20 años hemos recorrido juntos un camino de crecimiento y consolidación, combinando la experiencia de nuestra gente con el compromiso de hacer cada obra con precisión, calidad y responsabilidad.',
    updated_at = now()
where page = 'about' and section_key = 'historia.text';

-- "Hitos que nos definen" pasa a "Últimos proyectos ejecutados" (título en el
-- template); estos son los 4 proyectos y sus años.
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

-- ── Equipo (3 integrantes) ──────────────────────────────────────────────────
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

-- Sin fotos de stock bajo nombres reales: las carga el cliente desde el CMS.
update public.content_blocks
set value_image_path = null, updated_at = now()
where page = 'about'
  and section_key in ('equipo.member1.photo', 'equipo.member2.photo', 'equipo.member3.photo');

-- El 4.º cupo ya no se usa en la página.
delete from public.content_blocks
where page = 'about' and section_key like 'equipo.member4.%';

-- ── Contacto ────────────────────────────────────────────────────────────────
-- Correo corporativo correcto (reemplaza el valor remoto anterior).
update public.content_blocks
set value_text = 'gerencia@ingesocc.com', updated_at = now()
where page = 'contact' and section_key = 'email';

-- ── Servicios ───────────────────────────────────────────────────────────────
-- Nombre alineado con el texto del Home (el slug no cambia para no romper URLs).
update public.services
set name = 'Fabricación de estructuras metálicas', updated_at = now()
where slug = 'fabricacion-metalica';
