# Remediación de vulnerabilidades de dependencias Angular

Fecha: 2026-12-09 · Proyecto: `ingesocc-web` v0.1.0 · Estado: cambios aplicados en local, **sin commit, push ni despliegue**.

---

## 1. Resumen ejecutivo

El job `Security → Dependency audit` fallaba porque la rama Angular 19.2.x ya no recibe parches de
seguridad y `pnpm audit --prod --audit-level=high` reportaba **13 vulnerabilidades** (8 altas y 5
moderadas) sobre los paquetes `@angular/common`, `@angular/core`, `@angular/compiler` y
`@angular/router`.

Se actualizó el conjunto completo de paquetes Angular de forma alineada a la rama **Angular 20.3.x
(LTS v20)**, actualizando además TypeScript y `angular-eslint` a las versiones compatibles. Tras el
cambio:

| Comprobación | Resultado |
| --- | --- |
| `pnpm audit --prod --audit-level=high` | **Sin vulnerabilidades conocidas** (exit 0) |
| `pnpm build` | Correcto (bundle generado en `dist/ingesocc-web`) |
| Lint sobre archivos versionados (equivalente a CI) | Correcto (200 archivos, 0 errores) |
| `pnpm test:ci` | **225/225 pruebas** correctas |
| `pnpm typecheck:api` | Correcto |
| `pnpm test:api` | **36/36 pruebas** correctas |

No se usaron `overrides`, `--force` ni `--legacy-peer-deps`, no se degradó ni eliminó ninguna
dependencia, y no se relajó el umbral de auditoría del workflow.

---

## 2. Contexto y alcance

- Aplicación Angular SPA (renderizado en cliente), sin SSR, sin hidratación, sin
  `HttpTransferCache` y sin i18n de Angular.
- Builder: `@angular-devkit/build-angular:application`; salida `dist/ingesocc-web`.
- Gestor de paquetes: pnpm 10 (`pnpm-lock.yaml`). Node de CI: 22 (calidad) y 24 (seguridad).
- Workflow afectado: `.github/workflows/security.yml`, job `dependency-audit`.
- Objetivo: eliminar las vulnerabilidades reportadas manteniendo el proyecto compilable, con lint,
  pruebas y build en verde, sin ocultar hallazgos.

Queda **fuera de alcance** de este informe el problema de datos obsoletos en Supabase (migración de
contenido/sectores), que se trata por separado.

---

## 3. Inventario inicial y estado de seguridad

Versiones instaladas antes del cambio (tomadas del `pnpm-lock.yaml`):

| Paquete | Versión inicial |
| --- | --- |
| `@angular/core`, `common`, `compiler`, `forms`, `platform-browser`, `platform-browser-dynamic`, `router`, `compiler-cli` | 19.2.25 |
| `@angular/cli`, `@angular-devkit/build-angular` | 19.2.27 |
| `typescript` | 5.7.3 |
| `angular-eslint` | 19.8.1 |
| `zone.js` | 0.15.1 |
| `rxjs` | 7.8.2 |

Estado de la rama en el registro npm:

| Dist-tag | Versión |
| --- | --- |
| `v19-lts` | 19.2.25 (máxima existente en la rama 19) |
| `v20-lts` | 20.3.36 |
| `v21-lts` | 21.2.27 |
| `latest` | 22.3.3 |

`19.2.25` es la última versión publicada de la rama 19: **no existe parche posterior**. Por tanto,
la única vía de remediación es actualizar de major.

Nota: `pnpm audit` mostraba `Patched versions: <0.0.0` (artefacto de presentación de la base de
datos de advisories). Las versiones corregidas reales se obtuvieron de la API de GitHub Advisories
(`https://api.github.com/advisories/<GHSA-ID>`).

---

## 4. Vulnerabilidades detectadas

Las 13 entradas del audit corresponden a 11 advisories (algunos afectan a más de un paquete). Se
indica el rango vulnerable en la rama 20.3 y la versión que lo corrige:

| GHSA | Severidad | Paquete(s) | Rango vulnerable 20.3 | Corregido en |
| --- | --- | --- | --- | --- |
| GHSA-48r7-hpm6-gfxm | Alta | `@angular/common` | `>=20.0.0 <20.3.25` | 20.3.25 |
| GHSA-39pv-4j6c-2g6v | Alta | `@angular/common` | `>=20.0.0 <20.3.25` | 20.3.25 |
| GHSA-rgjc-h3x7-9mwg | Alta | `@angular/core` | `>=20.0.0 <20.3.25` | 20.3.25 |
| GHSA-jj27-h5hq-8x99 | Alta | `@angular/compiler`, `@angular/core` | `>=20.0.0 <20.3.27` | 20.3.27 |
| GHSA-ff3f-86qr-9cv3 | Alta | `@angular/router` | `>=20.0.0 <20.3.32` | 20.3.32 |
| GHSA-62vg-58rm-qff7 | Alta | `@angular/router` | `>=20.0.0 <20.3.33` | 20.3.33 |
| GHSA-jhpw-976m-542j | Alta | `@angular/common` | `>=20.0.0 <20.3.27` | 20.3.27 |
| GHSA-58w9-8g37-x9v5 | Moderada | `@angular/compiler` | `>=20.0.0 <20.3.25` | 20.3.25 |
| GHSA-p297-fm68-3q8c | Moderada | `@angular/common` | `>=20.0.0 <20.3.28` | 20.3.28 |
| GHSA-hh8m-fm6v-7cvg | Moderada | `@angular/core`, `@angular/compiler` | `>=20.0.0 <20.3.28` | 20.3.28 |
| GHSA-jfgx-762w-99vr | Moderada | `@angular/common` | `>=20.0.0 <20.3.34` | 20.3.34 |

Resumen de impacto por tipo:

- **DoS / agotamiento de recursos**: formateo de fechas (`formatDate`), parámetros de matriz
  numéricos y rutas con outlet vacío en SSR.
- **Fuga/mezcla de estado en caché**: `HttpTransferCache` (clave débil de 32 bits, ambigüedad de
  clave, bypass con `withRequestsMadeViaParent`).
- **XSS / bypass de sanitización**: i18n con atributos de evento, bindings bidireccionales y
  directivas con host bindings.
- **Fuga de token XSRF**: discrepancia de parseo de URL en el cliente HTTP.

El umbral más alto a superar en la rama 20.3 es **20.3.34** (XSRF). La versión elegida 20.3.36 lo
supera y cubre las 11 advisories.

---

## 5. Análisis de causa raíz

1. El proyecto declaraba `^19.2.0` y resolvía `19.2.25`, la última versión de Angular 19.
2. Angular 19 llegó a fin de soporte y **no hay versiones 19.x con los parches** de estas
   advisories: la base de datos las marca como vulnerables en todo `<=19.2.25`.
3. `pnpm audit --audit-level=high` devuelve código de salida distinto de cero ante severidad alta,
   por lo que el job de seguridad fallaba de forma determinista.
4. No era un problema de lockfile desactualizado ni de dependencias transitivas ajenas a Angular:
   todas las entradas pertenecen a paquetes Angular.

Conclusión: la corrección exige una **actualización de major** a una rama soportada.

---

## 6. Evaluación de versiones candidatas

Se evaluaron las tres ramas publicadas con parches:

| Rama | Versión LTS | Node requerido | TypeScript requerido | Valoración |
| --- | --- | --- | --- | --- |
| 20.3 | 20.3.36 (core) / 20.3.43 (CLI) | `^20.19 || ^22.12 || >=24` | `>=5.8 <6.0` | **Elegida**: menor salto de major, todas las advisories corregidas, compatible con Node de CI (22/24) y con TS 5.8. |
| 21.2 | 21.2.27 (core) / 21.2.32 (CLI) | `^20.19 || ^22.12 || >=24` | `>=5.9 <6.1` | Válida, pero exige subir además TypeScript a 5.9 y un salto de major adicional sin beneficio para este caso. |
| 22.3 | 22.3.3 (core) / 22.3.1 (CLI) | `^22.22.3 || ^24.15 || >=26` | `>=6.0 <6.1` | **Descartada**: el Node local (24.14.0) queda por debajo de `24.15.0`, exige TypeScript 6.x y es un salto de dos majors. |

Se priorizó la actualización **coherente y de menor riesgo** que resuelve las 11 advisories: la rama
**20.3 LTS**. Se mantiene la posibilidad de subir a 21.x/22.x en el futuro con una migración guiada.

---

## 7. Cambios aplicados

### 7.1 `package.json`

| Dependencia | Antes | Después |
| --- | --- | --- |
| `@angular/common` | `^19.2.0` | `^20.3.36` |
| `@angular/compiler` | `^19.2.0` | `^20.3.36` |
| `@angular/core` | `^19.2.0` | `^20.3.36` |
| `@angular/forms` | `^19.2.0` | `^20.3.36` |
| `@angular/platform-browser` | `^19.2.0` | `^20.3.36` |
| `@angular/platform-browser-dynamic` | `^19.2.0` | `^20.3.36` |
| `@angular/router` | `^19.2.0` | `^20.3.36` |
| `@angular-devkit/build-angular` (dev) | `^19.2.27` | `^20.3.43` |
| `@angular/cli` (dev) | `^19.2.27` | `^20.3.43` |
| `@angular/compiler-cli` (dev) | `^19.2.0` | `^20.3.36` |
| `angular-eslint` (dev) | `^19.8.1` | `^20.7.0` |
| `typescript` (dev) | `~5.7.2` | `~5.8.3` |

No se modificaron `rxjs` ni `zone.js`: `zone.js@0.15.1` satisface el peer `~0.15.0` de Angular 20 y
`rxjs@7.8.2` satisface `^7.4.0`.

### 7.2 `pnpm-lock.yaml`

Regenerado con `pnpm install` (sin `--force` ni `--legacy-peer-deps`). Resultado del árbol:

- `@angular/{core,common,compiler,compiler-cli,forms,platform-browser,platform-browser-dynamic,router}` → **20.3.36**
- `@angular/cli`, `@angular-devkit/build-angular`, `@angular/build` → **20.3.43**
- `typescript` → **5.8.3**, `angular-eslint` → **20.7.0**
- Sin referencias residuales a `19.2.x` (0 coincidencias en el lockfile).

### 7.3 Código de la aplicación

No fue necesario modificar código de la aplicación: la compilación, el lint y las 225 pruebas
pasaron tras la actualización. La app ya usaba APIs vigentes (componentes standalone, signals,
control de flujo `@if/@for`, `provideRouter`, `provideZoneChangeDetection`).

---

## 8. Verificación (comandos y resultados)

Todas las comprobaciones se ejecutaron en local (Windows, Node 24.14.0, pnpm 10.32.1).

### 8.1 Auditoría

```
pnpm audit --prod --audit-level=high
→ No known vulnerabilities found
→ EXIT=0
```

### 8.2 Versiones instaladas

```
pnpm exec ng version
Angular CLI: 20.3.43
Angular: 20.3.36
... common, compiler, compiler-cli, core, forms
... platform-browser, platform-browser-dynamic, router
typescript 5.8.3 · zone.js 0.15.1 · rxjs 7.8.2
```

### 8.3 Build

```
pnpm build
→ Application bundle generation complete. Output location: dist/ingesocc-web
→ EXIT=0
```

### 8.4 Lint

```
# Equivalente a CI: solo archivos versionados (excluye herramientas locales ignoradas por git)
git ls-files '*.ts' '*.html' '*.mjs' '*.js'  → 200 archivos
node node_modules/eslint/bin/eslint.js <archivos>  → EXIT=0
```

Nota de transparencia: `pnpm lint` (que ejecuta `eslint .`) falla **en este equipo** por un asset
vendorizado en `tools/archify/`, carpeta **ignorada por git** (`.gitignore:71`). Ese directorio no
existe en un checkout limpio de CI, por lo que no afecta al pipeline. La verificación anterior
reproduce el conjunto real de archivos del repositorio.

### 8.5 Pruebas unitarias

```
pnpm test:ci
→ Executed 225 of 225 SUCCESS
→ EXIT=0
```

### 8.6 Pruebas y typecheck de API

```
pnpm typecheck:api   → EXIT=0
pnpm test:api        → tests 36 · pass 36 · fail 0 · EXIT=0
```

---

## 9. Análisis de impacto y compatibilidad

| Área | Exposición en este proyecto | Estado tras el parche |
| --- | --- | --- |
| SSR / rutas con matrix params / outlet vacío | No hay SSR (`angular.json` sin `server`); router en cliente | Corregido igualmente (defensa en profundidad). |
| Hidratación / DOM clobbering | No se usa `provideClientHydration()` | Corregido igualmente. |
| `HttpTransferCache` (fugas y colisiones de caché) | No se usa `provideClientHydration()` ni `HttpTransferCache` | Corregido igualmente. |
| i18n XSS (`@angular/compiler`) | No se usa i18n de Angular | Corregido igualmente. |
| Sanitización / host bindings | Se usa interpolación y binding estándar | Corregido por el compilador actualizado. |
| XSRF (`@angular/common`) | `HttpClient` estándar | Corregido por el parche de 20.3.34. |
| `formatDate` (DoS) | El proyecto tiene un `formatDate` propio en `messages-inbox.component.ts`, no el de Angular | Sin cambio de comportamiento; el paquete queda parcheado. |

Compatibilidad verificada:

- **Node**: 20.3 admite `^20.19 || ^22.12 || >=24`. Node 24 (seguridad) y 22.12+ (calidad) cumplen;
  Node local 24.14.0 cumple.
- **TypeScript**: 5.8.3 dentro de `>=5.8 <6.0` (compiler-cli y build-angular).
- **Zone.js / RxJS**: sin cambios; peers satisfechos.
- **Tailwind 4.3.3**: admitido por build-angular 20.3.

---

## 10. Revisión del workflow de seguridad (CI)

`.github/workflows/security.yml` (job `dependency-audit`) ya estaba correctamente endurecido y **no
requirió cambios**:

```yaml
- run: pnpm install --frozen-lockfile
- run: pnpm audit --prod --audit-level=high
```

Comprobaciones realizadas:

- No hay `continue-on-error`, ni `|| true`, ni `--ignore` de advisories.
- El umbral se mantiene en `high` y audita solo dependencias de producción (`--prod`).
- Usa `--frozen-lockfile`, por lo que el lockfile regenerado es la fuente de verdad y el job fallará
  si `package.json` y `pnpm-lock.yaml` divergen.
- El job vuelve a verde con el nuevo lockfile; con el anterior fallaba por las 13 entradas.

No se relajó ninguna severidad, no se añadieron excepciones y no se silenció ningún hallazgo.

---

## 11. Riesgos residuales y rollback

### Riesgos residuales

- **Rama 20.3 LTS**: es una rama soportada con parches de seguridad actuales, pero conviene planear
  la actualización a 21.x/22.x para no volver a quedar en fin de soporte. No es un riesgo inmediato.
- **Herramienta local `tools/archify/`**: sigue provocando que `eslint .` falle en equipos donde
  exista esa carpeta ignorada. No afecta a CI; si se desea, puede añadirse a `ignores` de
  `eslint.config.js` en un cambio aparte.
- **`@angular/platform-browser-dynamic`**: deprecado en Angular 20 (advertencia de instalación). Se
  mantuvo para no alterar el arranque; puede retirarse en una tarea de limpieza futura.
- **Advisories futuras**: al ser Angular una dependencia activa, aparecerán nuevas advisories; el
  job semanal de seguridad las detectará.

### Rollback

Revertir los dos archivos modificados:

```
git checkout -- package.json pnpm-lock.yaml
pnpm install --frozen-lockfile
```

Esto vuelve a Angular 19.2.25 (y al estado vulnerable), por lo que el rollback solo debe usarse de
forma temporal ante una regresión bloqueante.

---

## 12. Recomendaciones y próximos pasos

1. Revisar y **commitear** `package.json` y `pnpm-lock.yaml` (no se ha hecho commit ni push).
2. Ejecutar el pipeline de CI y confirmar que `Dependency audit`, `Lint`, `Typecheck`, `Tests` y
   `Build` quedan en verde.
3. Planificar la migración a Angular 21.x (y idealmente 22.x) siguiendo la guía oficial, en un PR
   separado, para mantenerse en una rama con soporte a largo plazo.
4. Opcional: añadir `tools/archify/` a `ignores` de `eslint.config.js` para que `pnpm lint` funcione
   también en equipos con esa herramienta local.
5. Opcional: evaluar la retirada de `@angular/platform-browser-dynamic` (deprecado) si no se usa.
6. Mantener el job semanal de auditoría para detectar nuevas advisories.
