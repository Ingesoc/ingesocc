# Auditoría Responsive — Ingesocc

> **Fase 0 (baseline) completada el 2026-11-10** sobre la rama `fix/responsive-audit`.
> Objetivo global: sitio público + panel admin con **cero errores responsive reproducibles**,
> sin cambios visuales en escritorio (≥1024px), sin romper funcionalidad ni arquitectura.

## 1. Alcance y método

La auditoría se ejecuta con herramientas propias y deterministas (sin depender de credenciales
ni de la red real: todo el tráfico de Supabase se intercepta con `page.route`):

| Archivo | Rol |
| --- | --- |
| `tools/responsive-audit.mjs` | Runner: recorre fases × rutas × viewports, captura pantallas y escribe `qa-artifacts/audit-report.json` |
| `tools/audit-shared.mjs` | Inspección DOM en página (`inspectInPage`): 8 checks por página |
| `tools/audit-fixtures.mjs` | Datasets deterministas (`normal`, `extreme`, `empty`, `many`) + sesión admin simulada |

### 1.1 Fases

1. **baseline** — rutas públicas (dataset `null` → seeds estáticos de la app) y admin
   (dataset `normal` + login simulado) en todos los viewports.
2. **states** — estados interactivos: menú público abierto, formulario de contacto con
   errores de validación, filtros de proyectos activos.
3. **landscape** — 844×390 (móvil horizontal).
4. **zoom** — emulación de zoom de texto 200% (`html { font-size: 200% }`) en 320/390.
5. **data001** — contenido extremo (`extreme`: títulos de 120+, palabras de 60+ caracteres
   sin espacios, URLs/emails de 120+) en detalles públicos y admin; variantes `empty`/`many`.

### 1.2 Viewports

`320×568` (iPhone SE), `360×800`, `390×844`, `768×1024` (tablet), `1024×768`, `1440×900`,
`1920×1080` (escritorio de control: no debe regresar incidencias) + landscape.

### 1.3 Checks y reglas de decisión

| # | Check (`kind`) | Regla |
| --- | --- | --- |
| 1 | `doc-overflow` | `documentElement`/`body` más anchos que el viewport → FAIL |
| 2 | `clipped` | contenido visible recortado por ancestro con `overflow` (excluye inputs/textarea/select: su scroll interno es nativo) |
| 3 | `clipped-interactive` | interactivo recortado por ancestro |
| 4 | `out-of-viewport` | interactivo total o parcialmente fuera del viewport (exento si hay ancestro scrollable: se alcanza desplazando el contenedor) |
| 5 | `overlap` | dos interactivos visibles solapados. Exenciones: overlay de pantalla completa ↔ contenido detrás; fijo ↔ flujo solo en **reposo**: CTA principal (`.btn`) que cabe en el viewport, ≥50% cubierto por el elemento fijo (barra/header), fuera de contenedores scrollables |
| 6 | `target-min` | interactivo <24px (WCAG 2.2 AA 2.5.8). **FAIL en contexto táctil** (<1024px); WARN en escritorio ("documentado") porque los enlaces compactos existen a todas las resoluciones y el escritorio debe quedar idéntico |
| 7 | `target-small` | interactivo <44px (objetivo táctil recomendado) → WARN en táctil |
| 8 | `action-bar-spacer` | barra inferior móvil más alta que el espaciador del layout → FAIL |

Exenciones deliberadas (documentadas aquí como decisiones de auditoría):

- **Honeypot de `/contacto`** (`input#website` con `tabindex="-1"` dentro de `sr-only`):
  no es interactivo real para usuarios ni bots legítimos.
- **Inputs con contenido largo**: el scroll interno de inputs/textarea/select es nativo
  y correcto; no es clipping.
- **Elementos en contenedor scrollable** (p. ej. `.chips-row` en móvil): alcanzables por
  scroll del contenedor, no están "fuera".
- **Coincidencia de pliegue**: controles utilitarios de mitad de página (chips, enlaces de
  tarjetas, enlaces de texto) pueden caer tras la barra inferior en una altura puntual del
  viewport; garantizarlos a todas las alturas es imposible y el scroll los revela. Solo se
  marca como defecto el CTA principal (`.btn`) tapado **en reposo** (carga inicial).
- **target-min en escritorio**: WARN documentado (ver regla 6).

Las animaciones se consumen de forma determinista antes de medir (finitas → `finish()`,
infinitas → pausa en t=0): los solapes transitorios a mitad de animación no son defectos.

## 2. Resultados del baseline

**900 incidencias: 211 FAIL · 689 WARN** (reporte: `qa-artifacts/audit-report.json`;
capturas: `qa-artifacts/baseline/`).

| Tipo | Total | Nivel |
| --- | --- | --- |
| `target-small` (<44px táctil) | 635 | WARN |
| `target-min` (<24px) | 158 | 104 FAIL (táctil) · 54 WARN (escritorio) |
| `out-of-viewport` | 36 | FAIL (síntomas ADM-001/002/003) |
| `doc-overflow` | 27 | FAIL |
| `overlap` | 8 | FAIL (4 defectos reales, ver PUB-002/003/004) |
| `clipped` | 12 | FAIL (ADM-003) |
| `clipped-interactive` | 8 | FAIL (ADM-003) |
| `action-bar-spacer` | 16 | FAIL (MOB-001) |

El 100% de los FAIL se explica por **11 defectos raíz** (inventario §3); los WARN
`target-small` se catalogan en §4.

## 3. Inventario de defectos

Cada defecto se corrige en la fase indicada con su propio commit (`fix(ID): …`).

### MOB-001 (Alta) — Barra inferior móvil ignora safe-areas y el espaciador es estático

- **Síntoma (audit)**: 16× `action-bar-spacer`: la barra mide ~97px en zoom (py-4 + contenido
  multilínea) mientras el espaciador del layout es fijo `h-[50px]` → el último contenido de
  toda página pública queda tras la barra. En iOS con notch (env(safe-area-inset-bottom))
  la barra además tapa la zona de gesto.
- **Causa raíz**: `src/index.html` sin `viewport-fit=cover`; `mobile-action-bar.component.html`
  sin `padding-bottom: env(safe-area-inset-bottom)`; `public-layout.component.html` con
  espaciador de altura hardcodeada.
- **Corrección (Fase 1)**: `viewport-fit=cover`; la barra expone su altura real como variable
  CSS `--action-bar-h` (medida con `ResizeObserver`); el espaciador usa esa variable;
  `env(safe-area-inset-bottom)` en la barra. Extensible a header/toasts fijos.
- **Aceptación**: auditoría sin `action-bar-spacer`; barra y espaciador sincronizados en
  320/390/768 y con zoom 200%.
- **Estado (2026-11-17)**: corregido en `6c67da9`. Verificado a 320×568/390×844/768×1024/
  844×390: `barH 49.5`, `spacerH 50`, `--action-bar-h: 50px`, `viewport-fit=cover`.
  Nota: Chromium emulado reporta `--safe-bottom: 0px`; el `env()` se verifica en la fuente
  CSS y queda pendiente de prueba en dispositivo iOS real.

### MOB-002 (Media) — Menú admin móvil sin accesibilidad completa

- **Síntoma**: botón toggle del menú (`admin-layout`) con 40×40px (<44 objetivo) y sin
  `aria-expanded`/control de foco; el scroll del body no se bloquea con el menú abierto.
- **Corrección (Fase 1)**: `aria-expanded` + `aria-controls`, tamaño 44px, bloqueo de scroll,
  cierre con Escape.
- **Aceptación**: navegación por teclado/lector en `/admin` móvil sin regresiones (specs
  unitarias de componente).
- **Estado (2026-11-17)**: corregido en `183fe49`. Verificado a 320×568 y 568×320: etiqueta
  `Cerrar menú del panel`, `aria-expanded=true`, foco en el primer enlace, scroll del body
  bloqueado, Escape devuelve el foco al toggle y limpia el bloqueo. A 844×390 el toggle no
  aplica porque el layout ya usa sidebar ≥md.

### ADM-001 (Alta) — El layout admin reserva el sidebar dos veces (banda 768–1023)

- **Síntoma (audit)**: `/admin/servicios/nuevo` y `/admin/servicios/:id` desbordan +6px @320,
  **+106px @768×1024**, +30px landscape; inputs del formulario quedan 73px fuera del viewport
  (`input#name` en 585..841 vs 768); con zoom +330/+260px. El ancho útil de `main` a 768 es
  de solo **176px**.
- **Causa raíz**: `admin-layout.component.html:43` — `md:pl-64` en la columna de contenido
  cuando el `aside` (sidebar, `hidden md:flex w-64`) ya está **en flujo** (sticky): se
  descuentan 256px dos veces.
- **Corrección (Fase 3)**: `md:pl-64` → `lg:pl-64`. En ≥1024 el layout es idéntico (el sidebar
  también pasa a estar en flujo); en 768–1023 `main` queda con 432px útiles.
- **Aceptación**: cero `doc-overflow`/`out-of-viewport` en rutas admin a 768/844×390 y zoom;
  capturas de escritorio sin cambios.
- **Estado (2026-11-17)**: corregido en `4da3c69`. `md:pl-64` → `lg:pl-64`; 0 `doc-overflow`
  en `/admin/servicios/nuevo`, `/admin/servicios/:id` y el resto de rutas admin.

### ADM-002 (Alta) — Ítems de grid/flex sin `min-width: 0` en admin

- **Síntoma (audit)**: `/admin/mensajes` desborda +65px @320, +25 @360, +149 @768, +73
  landscape; zoom +435/+365px; con email extremo (data001) +1045/+975/+1129px. El `article`
  de cada mensaje mide 365px de ancho a 320 (avatar 44 + gap 16 + email `truncate` nowrap
  de 254px): la pista implícita `minmax(auto, 1fr)` se expande al min-content.
- **Causa raíz**: `article` (mensajes), `section.panel` (formularios de servicio/proyecto) y
  filas de listados no declaran `min-width: 0`, y el texto largo no está acotado
  (`truncate`/`line-clamp`/`overflow-wrap`).
- **Corrección (Fase 3)**: `min-w-0` en los ítems + `truncate`/`line-clamp-2` en texto
  compacto + `overflow-wrap` en texto largo.
- **Aceptación**: `/admin/mensajes` sin desbordes en todos los datasets.
- **Estado (2026-11-17)**: corregido en `4da3c69`. `cardClass` usa
  `w-full min-w-0 max-w-full break-words`; email/asunto/mensaje con `overflow-wrap: anywhere`;
  controles en `basis-full sm:basis-auto`; 0 `doc-overflow` en normal, zoom 200 % y `extreme`.
  El formulario de servicio también usa `min-w-0` en `form`, `section` y campos, con grid de
  dos columnas recién en `lg`.

### ADM-003 (Alta) — Tablas admin recortadas por el contenedor `overflow-hidden`

- **Síntoma (audit)**: 12× `clipped` + 8× `clipped-interactive`: el wrapper
  `div.mt-10.overflow-hidden.rounded-sm` recorta la columna de acciones (badge/botones)
  12–96px en 768–1023, landscape, zoom y data001 (los `grid-cols-12` de fila se comprimen
  a 432px útiles por ADM-001 y el contenido sobresale del wrapper redondeado).
- **Corrección (Fase 3)**: se elimina `overflow-hidden` del wrapper y cada fila se apila como
  tarjeta hasta `xl` (`md:grid-cols-12` → `xl:grid-cols-12`, header visible solo ≥xl). El
  breakpoint sube a `xl` porque a 1024×768 el contenido útil sigue siendo 512px y se
  recortaban 12px en testimonios; ≥1280 queda idéntico. Se añade `min-w-0`/`flex-wrap` en
  celdas y acciones, y `.badge` permite `max-width: 100%` + `overflow-wrap: anywhere`.
- **Aceptación**: cero `clipped`/`clipped-interactive` en rutas de listados admin.
- **Estado (2026-11-17)**: corregido en `4da3c69`. 0 `clipped` en proyectos, servicios y
  testimonios en baseline, landscape, zoom y `extreme`.

### PUB-001 (Alta) — `scroll-cue` del hero mide 108×16px

- **Síntoma (audit)**: `target-min` FAIL en móvil y WARN en escritorio: el enlace
  "Descubrir" del hero no cumple 24px de área interactiva.
- **Corrección (Fase 2)**: área táctil ≥24px (padding vertical en el enlace) sin cambiar
  el aspecto del texto.
- **Aceptación**: `a.scroll-cue` ≥24px en todos los viewports.
- **Estado (2026-11-17)**: corregido en FASE 2. `src/styles.css` aplica
  `padding-block: 0.25rem` a `a:not(.btn)` solo en `<64rem`; 0 FAIL `target-min` en rutas
  públicas táctiles.

### PUB-002 (Alta) — CTAs del hero tras la barra en reposo (320×568)

- **Síntoma (audit)**: 4× `overlap`: a 320×568 el CTA "Ver obras" queda 66% cubierto por
  la barra inferior y "Hablemos" bajo el pliegue (el hero mide 620px de alto mínimo contra
  un viewport de 568px; con el título real del seed los CTAs caen en 504..548/560..604).
- **Corrección (Fase 2)**: compactar el espaciado del hero **solo en `<sm`** (pt, mt y gap
  de la pila de contenido: ahorro ≥85px) para que ambos CTAs queden sobre la barra en
  reposo. `≥sm` intacto → escritorio idéntico.
- **Aceptación**: 0 `overlap` en `/` @320×568 (baseline y states).
- **Estado (2026-11-17)**: corregido en FASE 2. Hero usa `min-h-[100svh]` solo en `<sm`,
  `pb-16`, `pt-16`, gap 6 y `pt-6`; 0 `overlap` en `/` (baseline/states).

### PUB-003 (Alta) — Botón "Llamar" de /contacto 100% tras la barra (360×800)

- **Síntoma (audit)**: 2× `overlap` (160×44px cubiertos). La columna de información duplica
  las acciones de la barra fija (WhatsApp/Llamar) y en móviles una de ellas cae tras la
  barra en reposo.
- **Corrección (Fase 2)**: ocultar los CTAs directos (WhatsApp/Llamar) de la columna de
  información **en `<lg`** (la barra ya ofrece ambas acciones); se mantienen ≥lg. No es
  un rediseño: es eliminar la duplicación que la propia barra resuelve.
- **Aceptación**: 0 `overlap` en `/contacto` en todos los viewports; ≥lg sin cambios.
- **Estado (2026-11-17)**: corregido en FASE 2. CTAs directos ocultos en `<lg`
  (`hidden lg:grid`); 0 `overlap` en `/contacto` en todos los viewports.

### PUB-004 (Media) — CTA del 404 tras la barra en reposo (320×568)

- **Síntoma (audit)**: 2× `overlap`: "Volver al inicio" queda 61% cubierto (27px de 44).
- **Corrección (Fase 2)**: `padding-bottom` adicional en la sección del 404 solo en móvil
  (usando la variable `--action-bar-h` de MOB-001).
- **Aceptación**: 0 `overlap` en `/no-encontrada` @320×568.
- **Estado (2026-11-17)**: corregido en FASE 2. Sección compacta en `<sm` (`py-12`,
  `text-[4.5rem]`, h1 `text-3xl`) y `pb-[var(--action-bar-h,50px)]`; 0 `overlap` en 404.

### PUB-005 (Media) — Enlaces de texto <24px en contexto táctil

- **Síntoma (audit)**: 104 FAIL `target-min` en táctil: redes sociales y legales del footer
  (17px), enlaces de contacto del footer, "Volver" de detalle de proyecto, enlaces FAQ de
  servicios, "Ver servicio" de tarjetas, "Volver al inicio" del 404. En escritorio son WARN
  documentados.
- **Corrección (Fase 2)**: bump del área táctil con `max-lg:py-*` (padding vertical solo en
  <1024): el aspecto en escritorio no cambia; en móvil los enlaces ganan área sin alterar
  el texto.
- **Aceptación**: 0 FAIL `target-min` en rutas públicas táctiles.
- **Estado (2026-11-17)**: corregido en FASE 2 junto con PUB-001; breadcrumb de detalle de
  servicio usa `min-w-6 shrink-0` y el nombre `min-w-0 break-words`. El propio link de
  breadcrumb ya no se comprime a 20px con datos extremos.

### PUB-006 (Media) — Zoom 200%: palabras largas rompen el layout

- **Síntoma (audit)**: `/` +72px @320 (sección "02 / Lo que hacemos": la palabra más larga
  del h2 a 72px de fuente supera la pista `minmax(auto, 1fr)`), `/proyectos/casa-ladera`
  +9px, `/` +2px @390.
- **Causa raíz (confirmada)**: no era el `overflow-wrap` global (ya presente en `body`), sino
  pistas de grid implícitas `minmax(auto, 1fr)` y un flex item `shrink-0` que forzaban el
  min-content por encima del viewport al 200%.
- **Corrección (Fase 2)**: `grid-cols-[minmax(0,1fr)]` base + `min-w-0` en hijos de los grids
  de home/servicios/proyecto y detalle de servicio; la fila de servicios usa
  `.service-preview-row` (`auto minmax(0,1fr) auto` en `<md`, 12 columnas en `md`); gaps de
  grillas escalonados `gap-6 md:gap-10 lg:gap-*` para que `gap-14` no coma el viewport con
  zoom 150%; CTA extremo con `max-w-full`. ≥lg intacto.
- **Aceptación**: 0 `doc-overflow` en fase zoom (rutas públicas).
- **Estado (2026-11-17)**: corregido en FASE 2. Antes: `/` +72px @320, +2px @390;
  `/proyectos/casa-ladera` +9px @320. Después: 0 `doc-overflow` en zoom 200% (auditoría) y
  12/12 specs de zoom 150% de `e2e/responsive-overflow.spec.ts` en verde (320–1920, incluidos
  768×1024 y 844×390).

### DATA-001 (Alta) — Contenido dinámico extremo sin protección

- **Síntoma (audit)**: detalle de proyecto extremo +85/+15px y **+1601px @768**
  (`external_url` de 120 caracteres y `key_figures` con palabras de 60+); `/admin/mensajes`
  con email extremo +1045/+975/+1129px; enlace FAQ de servicio extremo mide 20×99px
  (`target-min` FAIL); chips de categorías extremas fuerzan filas enormes (coincidencia de
  pliegue @768, ver §1.3).
- **Causa raíz**: texto dinámico sin `overflow-wrap`/`min-w-0`/`truncate` en los puntos de
  render (detalle público de proyecto, inbox de mensajes, FAQ, chips).
- **Corrección (Fase 3, junto con ADM-002)**: `overflow-wrap: anywhere` en texto dinámico
  largo, `min-w-0` en los contenedores flex/grid, `truncate` en spots compactos (slugs,
  emails, labels de chips con `title`).
- **Aceptación**: 0 `doc-overflow` en fase data001.
- **Estado (2026-11-17)**: corregido en FASE 2 para el detalle público de proyecto y en FASE 3
  para admin. Público: `dl > div` con `min-w-0`, `dt/dd` con `break-words`, CTA final
  `max-w-full shrink-0` y breadcrumb de servicio protegido. Admin: `min-w-0` + `overflow-wrap:
  anywhere` en mensajes y badges. Antes +85/+15px @320/390 (público) y +1045/+975/+1129px
  (`/admin/mensajes`); después 0 `doc-overflow` en todo el dataset `extreme`.

### ADM-004 (Media) — Enlaces "Volver" del admin <24px

- **Síntoma (audit)**: `target-min` FAIL en admin: enlaces `a.inline-flex.items-center.gap-2`
  (17–20px) y `a.text-xs.font-bold.uppercase` de las cabeceras de formularios.
- **Corrección (Fase 3)**: mismo patrón de bump táctil `max-lg:py-*` que PUB-005.
- **Aceptación**: 0 FAIL `target-min` en rutas admin táctiles.
- **Estado (2026-11-17)**: corregido por el padding táctil global de FASE 2 (`a:not(.btn)` en
  `<64rem`), verificado en la auditoría final: 0 FAIL `target-min` en admin.

## 4. Catálogo de WARNs (<44px en táctil) — decisión diferida a Fase 4

635 WARN `target-small`. Principales (selector × ocurrencias):

| Elemento | Ocurrencias | Tamaño | Nota |
| --- | --- | --- | --- |
| `a.group.relative.flex` (nav lateral admin) | 192 | 224×40 | 40px de alto |
| `button.flex.h-10.w-10` (toggle menú admin) | 92 | 40×40 | ver MOB-002 |
| `a.group.flex.min-w-0` (brand header) | 80 | 220–264×40 | |
| `button.flex.items-center.gap-2` (logout admin) | 70 | 32×28 | |
| `button/a.btn.btn-outline.btn-sm` (acciones admin) | 86 | 98–126×36 | 36px ≥24 AA |
| `button.border.border-border.font-bold` (CMS, sin `.btn`) | 22 | 104–275×32–34 | unificar criterio |
| `a.mt-7.inline-flex.items-center` ("Ver servicio") | 15 | 265×36 | ≥24 AA |
| `label.inline-flex.cursor-pointer` (uploads) | 9 | 142–216×35–42 | |

Cumplen WCAG 2.2 AA (≥24px) pero no el objetivo táctil recomendado de 44px. En Fase 4 se
decide por elemento: bump móvil-only (p. ej. `h-11`, `py-*`) o aceptar y documentar, con el
criterio de que el escritorio ≥1024 no cambia. El honeypot (`tabindex="-1"`) ya está
excluido de la auditoría.

## 5. Plan de ejecución (fases 1–5)

| Fase | Contenido | Defectos |
| --- | --- | --- |
| 1 | Móvil base: safe-areas, variable `--action-bar-h`, spacer sincronizado, menú admin accesible | MOB-001, MOB-002 |
| 2 | Páginas públicas: hero, contacto, 404, touch targets de enlaces, zoom tolerante | PUB-001…006 |
| 3 | Admin: sidebar, `min-w-0`, tablas apiladas, texto extremo | ADM-001…004, DATA-001 |
| 4 | Catálogo de WARNs <44px: bump táctil móvil-only o aceptar documentado | §4 |
| 5 | QA end-to-end: specs e2e con `inspectInPage` (QA-001), snapshots visuales vs baseline (QA-002), rutas admin faltantes (QA-003), WebKit+Android (QA-004), verificación táctil (QA-005) | — |

Criterios de aceptación por fase: `pnpm lint`, `pnpm test:ci` (214 specs) y `pnpm build`
en verde; auditoría re-ejecutada sin los FAIL del alcance de la fase; capturas de escritorio
(1024/1440/1920) sin diferencias visuales.

### Registro de ejecución

- **FASE 0** (2026-11-10): `ae0cedf`. Baseline 247 capturas en `qa-artifacts/baseline/`;
  reporte preservado en `qa-artifacts/baseline-audit-report.json`.
- **FASE 1** (2026-11-17): `6c67da9` (MOB-001), `183fe49` (MOB-002). `pnpm lint`,
  `pnpm build` y `pnpm test:ci` en verde.
- **FASE 2** (2026-11-17): `a850b42` (código), `e06b2cf` (docs) y `a09d219` (seguimiento QA).
  `pnpm lint`, `pnpm build`, `pnpm test:ci` (214/214) en verde.
  `node tools/responsive-audit.mjs --only baseline,states,landscape,zoom,data001 --out
  qa-artifacts/after/fase2`: **0 FAIL en rutas públicas** (antes 60 FAIL en
  `baseline,states,landscape` + 10 FAIL en `zoom,data001`). Capturas after en
  `qa-artifacts/after/fase2/`. Quedan FAIL en admin para Fase 3/4.
- **Seguimiento QA-001** (2026-11-17): `pnpm exec playwright test e2e/responsive-overflow.spec.ts -g
  "zoom de texto 150%" --reporter=line`: 12/12 en verde tras `a09d219`. `pnpm test:e2e` final:
  67 passed / 5 skipped / 1 failed; el único fallo restante es `password-recovery.spec.ts:39`,
  que muestra `alert: Failed to fetch` (Supabase no alcanzable en el entorno). En una ejecución
  intermedia `public-flows.spec.ts:49` contó 0 tarjetas antes de cargar el listado y esperó el
  estado vacío; en la ejecución final pasó (carrera de datos, no regression responsive).
- **FASE 3/4** (2026-11-17): `4da3c69` (código). Antes: 77 FAIL admin en
  `baseline,states,landscape,zoom,data001`. Después: **0 FAIL admin y 0 FAIL global**.
  `pnpm lint`, `pnpm build`, `pnpm test:ci` (214/214), `pnpm test:visual` y `pnpm test:perf`
  en verde. Auditoría final
  `node tools/responsive-audit.mjs --only baseline,states,landscape,zoom,data001 --out
  qa-artifacts/after/fase3`: **ALL FAIL 0**. Capturas en `qa-artifacts/after/fase3/`.
- **QA-004 / matriz completa** (2026-11-17): `E2E_BROWSERS=all pnpm test:e2e`: 250 passed /
  57 skipped / 58 failed en Firefox, WebKit, mobile-safari y algún mobile-chrome. Los fallos
  son `Target crashed`/`Target page, context or browser has been closed` y timeouts de arranque
  en esos motores, no desbordes medidos; Chromium sigue en 67 passed / 1 failed
  (`password-recovery`). Queda pendiente de reintentar en entorno con motores estables:
  no se ha podido reproducir un defecto de layout propio en WebKit/Android.

## 6. Reproducir la auditoría

```bash
pnpm build                       # la auditoría sirve dist/ (tools/serve-dist.mjs)
node tools/responsive-audit.mjs  # ~13 min; exit 1 si hay FAIL (esperado en baseline)
node tools/responsive-audit.mjs --only zoom,data001   # fases sueltas
```

El reporte JSON y las capturas quedan en `qa-artifacts/`. La auditoría nunca toca bases de
datos reales: Supabase se intercepta con mocks deterministas (`tools/audit-fixtures.mjs`).

## 7. Reauditoría de flexbox y `flex-wrap` (2026-11-27)

Revisión estática de los 31 templates y `src/styles.css` (39 usos de `flex-wrap` en HTML y
1 en `.chips-row`) más ejecución completa del runner en 5 fases. Los grupos con ≥3 elementos
ya usaban `wrap`; los flex restantes son pares icono+texto o grupos con `truncate`, por lo
que no se añadió `wrap` indiscriminadamente.

Se reforzaron 6 puntos preventivos: email de la topbar admin con `min-w-0 max-w-48 truncate`
y botón `shrink-0`; barra legal del footer con `md:flex-wrap`; celdas etiqueta/valor de los
listados admin (proyectos, servicios, testimonios) con `flex-wrap` + `min-w-0 break-words`;
acciones de `testimonial-form` con `flex-wrap`; enlaces del menú móvil con `flex-wrap` y gaps
separados; y prefijo del slug en `project-form` alineado con `service-form`
(`min-w-0 max-w-full` + `shrink-0` + `flex-1`). Además, el hero en `<sm` pasa a `pb-14 pt-14`
para compensar el `min-h-11` del `scroll-cue` y volver bajo el umbral de `test:visual`.

Verificación: `pnpm lint` limpio, `pnpm build` OK, `pnpm test:ci` 214/214,
`pnpm test:visual` 72 páginas / 0 FAIL, `pnpm exec playwright test
e2e/responsive-regressions.spec.ts` 7/7 y auditoría completa `0 FAIL · 0 WARN` en 267
capturas (`qa-artifacts/after/auditoria-flex-wrap-final`, reporte en
`qa-artifacts/audit-report.json`). Sin cambios de diseño en ≥1024 px.
