-- ============================================================================
-- Sectores atendidos, operaciones en ejecución e imágenes de portada editables.
-- Cambios pedidos por el cliente (revisión 2026-11-23). Idempotente.
--
-- - `sectors`: los 6 sectores que el Home lista bajo la cifra "8+".
-- - `operation_categories` + `operation_media`: galería de Quiénes somos y
--   preview del Home, administrable desde el panel (antes hardcodeada en
--   `operaciones.data.ts`).
-- - `content_blocks`: imágenes de fondo editables para los heroes de Inicio,
--   Quiénes somos, Servicios y Proyectos, y texto de historia aprobado.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Sectores atendidos (Home)
-- ----------------------------------------------------------------------------

create table if not exists public.sectors (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  slug text not null unique,
  description text not null default '',
  image_path text,
  sort_order int not null default 0,
  is_published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists sectors_set_updated_at on public.sectors;
create trigger sectors_set_updated_at
  before update on public.sectors
  for each row execute function public.set_updated_at();

create index if not exists sectors_published_order_idx
  on public.sectors (is_published, sort_order);

alter table public.sectors enable row level security;

drop policy if exists "sectors_select_published" on public.sectors;
create policy "sectors_select_published" on public.sectors
  for select using (is_published);

drop policy if exists "sectors_admin_all" on public.sectors;
create policy "sectors_admin_all" on public.sectors
  for all using (public.is_admin()) with check (public.is_admin());

-- ----------------------------------------------------------------------------
-- 2. Operaciones en ejecución (Quiénes somos + preview del Home)
-- ----------------------------------------------------------------------------

create table if not exists public.operation_categories (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  slug text not null unique,
  sort_order int not null default 0,
  is_published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists operation_categories_set_updated_at on public.operation_categories;
create trigger operation_categories_set_updated_at
  before update on public.operation_categories
  for each row execute function public.set_updated_at();

create index if not exists operation_categories_published_order_idx
  on public.operation_categories (is_published, sort_order);

alter table public.operation_categories enable row level security;

drop policy if exists "operation_categories_select_published" on public.operation_categories;
create policy "operation_categories_select_published" on public.operation_categories
  for select using (is_published);

drop policy if exists "operation_categories_admin_all" on public.operation_categories;
create policy "operation_categories_admin_all" on public.operation_categories
  for all using (public.is_admin()) with check (public.is_admin());

create table if not exists public.operation_media (
  id uuid primary key default gen_random_uuid(),
  category_id uuid not null references public.operation_categories(id) on delete cascade,
  type text not null default 'image' check (type in ('image', 'video')),
  src text not null,
  alt text not null default '',
  title text,
  description text,
  sort_order int not null default 0,
  is_published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (category_id, src)
);

drop trigger if exists operation_media_set_updated_at on public.operation_media;
create trigger operation_media_set_updated_at
  before update on public.operation_media
  for each row execute function public.set_updated_at();

create index if not exists operation_media_category_order_idx
  on public.operation_media (category_id, sort_order);

alter table public.operation_media enable row level security;

drop policy if exists "operation_media_select_published" on public.operation_media;
create policy "operation_media_select_published" on public.operation_media
  for select using (is_published);

drop policy if exists "operation_media_admin_all" on public.operation_media;
create policy "operation_media_admin_all" on public.operation_media
  for all using (public.is_admin()) with check (public.is_admin());

-- ----------------------------------------------------------------------------
-- 3. Imágenes de portada editables (CMS)
-- ----------------------------------------------------------------------------

insert into public.content_blocks (page, section_key, type, value_image_path) values
  ('about',    'hero.background_image', 'image', 'https://images.unsplash.com/photo-1503387762-592deb58ef4e?auto=format&fit=crop&w=1600&q=80'),
  ('services', 'hero.background_image', 'image', 'https://images.unsplash.com/photo-1581094794329-c8112a89af12?auto=format&fit=crop&w=1600&q=80'),
  ('projects', 'hero.background_image', 'image', 'https://res.cloudinary.com/j5a9xyaq/image/upload/v1784303937/laholanda/landscapes/DJI_0131.webp')
on conflict (page, section_key) do update
  set type = excluded.type,
      value_image_path = coalesce(public.content_blocks.value_image_path, excluded.value_image_path),
      updated_at = now();

-- Textos base de las portadas nuevas (solo si aún no existen: no pisan ediciones).
insert into public.content_blocks (page, section_key, type, value_text) values
  ('services', 'hero.title', 'text', 'Servicios'),
  ('services', 'hero.subtitle', 'text', 'Del concepto a la realidad: soluciones integrales de ingeniería, construcción y fabricación metálica.'),
  ('projects', 'hero.title', 'text', 'Proyectos'),
  ('projects', 'hero.subtitle', 'text', 'Obras de edificación, infraestructura y estructuras metálicas ejecutadas con precisión y compromiso.')
on conflict (page, section_key) do nothing;

-- Texto de historia aprobado por el cliente (revisión 2026-11-23).
insert into public.content_blocks (page, section_key, type, value_text) values
  ('about', 'historia.text', 'richtext',
   'Somos una empresa familiar especializada en diseño, construcción, fabricación y montaje en los sectores de salud, industria, vivienda e infraestructura. Nuestro equipo suma más de 30 años de experiencia estructural, más de 20 años de recorrido conjunto en proyectos exigentes y de consolidación institucional, manteniendo siempre la calidad técnica y el rigor en cada detalle.')
on conflict (page, section_key) do update
  set type = excluded.type,
      value_text = excluded.value_text,
      updated_at = now();
