# Finalización de la revisión INGESOCC

Fecha: 2026-12-09 · Rama: `main` · Estado: cambios aplicados, **sin commit ni push**.

Este informe cierra la revisión solicitada en `docs/Revision pagina INGESOCC 2026-11-23.docx`.
Cada observación se resolvió en código, datos semilla o panel de administración. Los datos que
dependen del cliente (fotografías reales y dos sectores faltantes) quedan señalados como pendientes
y **no se inventaron**.

## A. Resumen ejecutivo

| Frente | Resultado |
| --- | --- |
| Home | Fondo editable, cifras ajustadas (30+ años / 8+ sectores), listado de sectores, servicios y operaciones desde DB |
| Quiénes somos | Hero editable, texto aprobado, “Últimos proyectos ejecutados”, equipo con cargos reales, galería DB con imágenes y video |
| Servicios | Hero editable, tarjetas enlazan a `/servicios/:slug`, contenido administrable |
| Proyectos | Hero editable, categorías dinámicas desde la DB, gestión de categorías en admin, corrección de tarjetas ocultas tras filtrar |
| CMS | Nuevas páginas `services` y `projects`, orden lógico de secciones, nuevos labels y seeds |
| Admin | Nuevas secciones Sectores y Operaciones; rename “Contenido del sitio”; categorías de Proyectos administrables |
| DB / RLS | Migración nueva con `sectors`, `operation_categories` y `operation_media`, RLS y triggers; seeds sin inventar contenido |
| Multimedia | Cloudinary acepta imagen y video (`resourceType`), incluye carpetas `sectors` y `operations` |
| Verificación | Lint, build, 225 pruebas unitarias, 36 pruebas API y 77 E2E aprobadas (3 omitidas por credenciales) |

## B. Alcance y fuentes

- Fuente principal: `docs/Revision pagina INGESOCC 2026-11-23.docx`.
- Revisión de código, rutas, componentes, servicios, migraciones, seeds y pruebas.
- No se modificaron migraciones históricas: la evolución se hizo en una migración nueva.
- No se desactivó RLS ni se usó `service_role` en el frontend.
- No se agregaron proyectos, fotografías, sectores ni testimonios ficticios.

## C. Cambios por página pública

### Inicio

- Imagen de fondo del hero gobernada por `home.hero.background_image` (editable desde CMS).
  La fotografía definitiva de estructura metálica queda pendiente del cliente.
- Cifras ajustadas: se mantiene “30+ años de experiencia”, se retira “120+ proyectos” y se
  conserva “8+ sectores atendidos”.
- Bajo la cifra se listan los títulos de los sectores publicados. El seed contiene 6 sectores; la
  cifra “8+” se mantiene porque así lo pidió el documento, a la espera de los 2 restantes.
- Los primeros servicios mostrados salen de la DB y enlazan a su ficha.
- La sección de operaciones consume `OperationsService` (DB) con respaldo estático si la tabla aún
  no existe.
- El botón “Descubrir” hace scroll suave a la banda de cifras (`#stats`), sin recargar.

### Quiénes somos

- Hero con imagen de fondo editable (`about.hero.background_image`), overlay para legibilidad y
  prioridad de carga.
- Texto de historia reemplazado por la versión aprobada por el cliente.
- Título de la trayectoria cambiado a “Últimos proyectos ejecutados”.
- Equipo con los nombres y cargos indicados:
  Julián A. Gordillo (Gerencia y dirección técnica), Diana L. Arias (Gestión de calidad, diseño)
  y Julián C. Gordillo (Representante legal).
- Galería de operaciones desde DB, con imágenes, videos, texto alternativo y lightbox para imágenes.

### Servicios

- Hero editable (`services.hero.title`, `services.hero.subtitle`,
  `services.hero.background_image`).
- Cada tarjeta enlaza a `/servicios/:slug`; se corrigió el caso en que el clic no navegaba.
- El contenido de servicios sigue siendo administrable desde el panel.

### Proyectos

- Hero editable (`projects.hero.*`).
- Las categorías del filtro se calculan solo con categorías presentes en proyectos publicados; una
  categoría nueva aparece automáticamente al publicar un proyecto.
- El panel permite crear, renombrar y eliminar categorías.
- Se evitó que tarjetas creadas por el filtro quedaran invisibles cuando el viewport ya estaba por
  encima de ellas (`RevealDirective` las muestra de inmediato).

## D. CMS y panel de administración

- `CONTENT_PAGES` incorpora `services` y `projects`, con labels y descripciones de sus heroes.
- Listado del CMS ordenado por el orden visual real de cada página
  (`hero → historia → trayectoria → …`), no alfabéticamente.
- Nuevas rutas y entradas de navegación:
  - `/admin/sectores`
  - `/admin/operaciones`
- Rename “Contenido” → “Contenido del sitio”.
- Sectores: crear, editar, publicar, ordenar, subir/reemplazar portada y eliminar.
- Operaciones: categorías, media por URL o archivo, tipo imagen/video, orden, visibilidad,
  reemplazo de archivo y borrado. En edición se oculta el input de archivo y se indica usar
  “Reemplazar” para evitar una acción que no tenía efecto.
- Proyectos: creación inline de categoría (“Crear y seleccionar”) y gestión de categorías.

## E. Base de datos, RLS y almacenamiento

Migración nueva: `supabase/migrations/20261209000001_sectors_operations_and_heroes.sql`.

- Tablas nuevas:
  - `sectors` (`slug` único, orden, publicación, portada).
  - `operation_categories` (`slug` único, orden, publicación).
  - `operation_media` (`category_id`, tipo, `src`, orden, publicación; único por categoría y `src`).
- Triggers de `updated_at`, índices y políticas RLS: lectura pública solo de filas publicadas;
  escritura solo para administradores.
- Heroes `about`, `services` y `projects` en `content_blocks`.
- Texto de historia aprobado y textos base de heroes de Servicios/Proyectos con
  `on conflict do nothing`.
- Seeds: 6 sectores, 4 categorías de operaciones, 44 filas de media y los heroes/textos base.
- El almacenamiento legacy sigue resolviendo los buckets `content-images` para `sectors` y
  `operations`, de modo que funciona con o sin Cloudinary configurado.

## F. Multimedia (Cloudinary)

- `api/_lib/cloudinary.ts`, `api/cloudinary/signature.ts` y `api/cloudinary/destroy.ts` aceptan
  `resourceType: image | video`.
- Carpetas permitidas: `projects`, `services`, `team`, `content`, `general`, `sectors`,
  `operations`.
- Validación de `public_id` por árbol permitido, sin traversal.
- Cliente: `uploadVideo`, firma por tipo de recurso, borrado de video contra `/video/destroy`.
- `cloudinary-urls.ts` reconoce `/image/upload/` y `/video/upload/` para extraer `public_id` y
  aplicar transformaciones.
- Límites: imagen 10 MB; video MP4/WebM, 50 MB.

## G. Responsive, accesibilidad y calidad

- Menú móvil: overlay, foco, Escape y bloqueo de scroll verificados.
- Sin overflow horizontal en 8 viewports (320–1920) para rutas públicas y de autenticación.
- Objetivos táctiles de 44 px y zoom de texto al 150 % sin desbordamiento.
- Cards de Proyectos sin solape vertical en 320, 768 y 1440.
- Lightbox de “Quiénes somos” y de Proyectos cubiertos en E2E.
- Imágenes con `alt`, lazy loading y dimensiones declaradas donde aplica.

## H. Pruebas y verificación

Ejecutado el 2026-12-09:

| Comando | Resultado |
| --- | --- |
| `npm run lint` | OK, sin errores |
| `npm run build` | OK (`dist/ingesocc-web`) |
| `npm run test:ci` | **225/225 SUCCESS** |
| `npm run test:api` | **36 pass / 0 fail** |
| `npm run test:e2e` | **77 passed, 3 skipped** |

Las 3 pruebas E2E omitidas son los CRUD autenticados de admin (proyectos, servicios y bandeja de
contacto), que requieren `E2E_ADMIN_EMAIL`/`E2E_ADMIN_PASSWORD` en el entorno.

Cobertura añadida en esta revisión:

- Home: stubs de `SectorsService` y `OperationsService`.
- About: grupo de operaciones con media de prueba.
- Proyectos: stub de `ContentBlocksService`.
- Cloudinary: firma y borrado de video, validación de tipo/tamaño, `public_id` de video.
- API: firma de video, `resourceType` inválido (400) y destrucción de video.

## I. Pendientes manuales y riesgos

1. **Fotografías reales**: el cliente debe entregar las imágenes institucionales (hero de Home,
   fabricación/equipo, heroes de Servicios y Proyectos). Hoy hay placeholders editables.
2. **Dos sectores faltantes**: el documento pide “8+” pero solo enumera 6. Faltan nombres y
   descripciones para completar el seed.
3. **Aplicar migración en producción**: `supabase db push` (incluye
   `20261209000001_sectors_operations_and_heroes.sql`). Sin ese paso, Sectores/Operaciones usan
   respaldo estático y no persisten.
4. **Verificar RLS** con `supabase/rls-checks.sql` en el proyecto de pruebas.
5. **Cloudinary en Vercel**: configurar `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`,
   `CLOUDINARY_API_SECRET`, `SUPABASE_URL` y `SUPABASE_ANON_KEY`.
6. **Autenticación admin**: el login se valida con Supabase Auth y el rol `admin` en `profiles`;
   las rutas están protegidas por guard y las escrituras por RLS. La pausa por inactividad del
   proyecto de Supabase es operativa: al reactivarlo, la sesión y los guards siguen aplicando.
7. **Producción**: no se validó contra el Supabase real por falta de acceso autorizado.
8. **UX menor**: renombrar/eliminar categorías de Proyectos usa `window.prompt/confirm`; funciona,
   pero puede mejorarse a un diálogo propio en una iteración futura.
9. **Footer en `/proyectos`**: no se reprodujo un fallo de footer; sí se corrigió la causa probable
   (cards reveladas fuera del viewport tras filtrar). Confirmar visualmente con datos reales.

## J. Checklist de entrega

- [x] Observaciones de Home, Quiénes somos, Servicios y Proyectos implementadas.
- [x] Sectores y Operaciones administrables desde el panel.
- [x] Heroes editables y CMS ordenado por página.
- [x] Categorías de Proyectos dinámicas y administrables.
- [x] Migración, RLS y seeds nuevos.
- [x] Imagen y video soportados en Cloudinary.
- [x] Lint, build, unitarias, API y E2E verificados.
- [ ] Fotos reales y 2 sectores faltantes (cliente).
- [ ] `supabase db push` y verificación RLS en producción.
- [ ] Variables de Cloudinary en Vercel.
- [ ] Revisión visual final con contenido real.
