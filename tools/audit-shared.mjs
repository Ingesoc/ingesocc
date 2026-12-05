/**
 * Lógica de inspección responsive compartida (QA-001/QA-005).
 *
 * `inspectInPage` se ejecuta DENTRO de la página vía `page.evaluate(...)`.
 * Debe ser autocontenida: sin referencias a closure externos.
 *
 * Detecta por página (estado actual del DOM):
 *   1. doc-overflow    — el documento desborda en horizontal.
 *   2. clipped         — scrollWidth > clientWidth en contenedores overflow
 *                        hidden/clip (contenido escondido) sin truncado
 *                        intencional (ellipsis / line-clamp). Los campos de
 *                        formulario están exentos: hacen scroll interno por
 *                        diseño.
 *   3. out-of-viewport — interactivo visible fuera del viewport horizontal
 *                        (salvo dentro de contenedores con scroll: alcanzable
 *                        desplazando).
 *   4. clipped-interactive — interactivo recortado por ancestro overflow
 *                        hidden/clip (salvo contenedor con scroll).
 *   5. overlap         — dos interactivos visibles solapados (no anidados):
 *                        overlay de pantalla completa exime al contenido de
 *                        página que queda detrás; el solape fijo↔flujo solo
 *                        cuenta en reposo (CTA principal .btn que cabe en el
 *                        viewport, ≥50% cubierto por el elemento fijo).
 *   6. target-small / target-min — área táctil: <44px aviso, <24px fallo
 *                        (WCAG 2.2 AA mínimo absoluto; los enlaces inline
 *                        dentro de texto corrido están exentos).
 *   7. image-distortion — <img> con proporción deformada (object-fit: fill).
 *   8. action-bar-spacer — la barra inferior fija cubierta por su espaciador.
 *
 * Devuelve: { issues: [{kind, level, detail, selector}], viewport }
 */

export const AUDIT_VIEWPORTS = [
  { width: 320, height: 568, label: '320x568' },
  { width: 360, height: 800, label: '360x800' },
  { width: 390, height: 844, label: '390x844' },
  { width: 430, height: 932, label: '430x932' },
  { width: 768, height: 1024, label: '768x1024' },
  { width: 1024, height: 768, label: '1024x768' },
  { width: 1280, height: 800, label: '1280x800' },
  { width: 1440, height: 900, label: '1440x900' },
];

/** Orientación horizontal móvil y zoom de texto (fases de la auditoría). */
export const LANDSCAPE_VIEWPORT = { width: 844, height: 390, label: '844x390' };

export function inspectInPage() {
  const issues = [];
  const vw = document.documentElement.clientWidth;
  const vh = window.innerHeight;
  const MIN_TARGET = 24;
  const GOAL_TARGET = 44;
  const isTouchContext = vw < 1024;

  const describe = (el) => {
    const cls =
      typeof el.className === 'string'
        ? el.className.split(/\s+/).filter(Boolean).slice(0, 3).join('.')
        : '';
    const id = el.id ? `#${el.id}` : '';
    return (el.tagName.toLowerCase() + id + (cls ? `.${cls}` : '')).slice(0, 120);
  };

  const isVisible = (el) => {
    if (!el.isConnected) return false;
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden' || cs.opacity === '0') return false;
    const r = el.getBoundingClientRect();
    return r.width >= 1 && r.height >= 1;
  };

  // ── 1. Overflow del documento ────────────────────────────────────────
  const htmlOver = document.documentElement.scrollWidth - vw;
  const bodyOver = document.body.scrollWidth - document.body.clientWidth;
  if (htmlOver > 1) {
    issues.push({ kind: 'doc-overflow', level: 'FAIL', detail: `html desborda +${htmlOver}px`, selector: 'html' });
  } else if (bodyOver > 1) {
    issues.push({ kind: 'doc-overflow', level: 'FAIL', detail: `body desborda +${bodyOver}px`, selector: 'body' });
  }

  // ── 2. Contenido escondido por overflow hidden/clip ──────────────────
  for (const el of document.querySelectorAll('body *')) {
    if (el === document.body || el === document.documentElement) continue;
    if (!isVisible(el)) continue;
    const cs = getComputedStyle(el);
    if (cs.position === 'fixed' || cs.position === 'absolute') continue;
    // Los campos de formulario hacen scroll interno por diseño (el valor se
    // navega con el caret): scrollWidth > clientWidth no es un recorte.
    const tag = el.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || el.isContentEditable) continue;
    const ox = cs.overflowX;
    if (ox !== 'hidden' && ox !== 'clip') continue;
    // Truncado intencional: ellipsis o line-clamp (más de una línea).
    if (cs.textOverflow === 'ellipsis') continue;
    const clamp = cs.webkitLineClamp ?? cs.lineClamp;
    if (clamp && clamp !== 'none' && clamp !== '0') continue;
    const hidden = el.scrollWidth - el.clientWidth;
    if (hidden > 2) {
      // Localiza el hijo que sobresale (evidencia accionable).
      const er = el.getBoundingClientRect();
      let worst = null;
      for (const child of el.querySelectorAll('*')) {
        if (!isVisible(child)) continue;
        const cr = child.getBoundingClientRect();
        if (cr.right > er.right + 2 || cr.left < er.left - 2) {
          if (!worst || cr.width > worst.width) worst = child;
        }
      }
      issues.push({
        kind: 'clipped',
        level: 'FAIL',
        detail: `${describe(el)} esconde ${hidden}px de contenido${worst ? ` → hijo ${describe(worst)}` : ''}`,
        selector: describe(el),
      });
    }
  }

  // ── Interactivos: fuera de viewport, recortados, táctil y solape ──────
  const INTERACTIVE_SELECTOR = [
    'a[href]',
    'button:not([disabled])',
    'input:not([type="hidden"]):not([disabled])',
    'select:not([disabled])',
    'textarea:not([disabled])',
    '[role="button"]:not([aria-disabled="true"])',
    '[role="tab"]',
    '[role="switch"]',
    '[contenteditable="true"]',
    'summary',
    'label:has(input):not([for=""])',
  ].join(', ');

  const clipRectOf = (el) => {
    let rect = el.getBoundingClientRect();
    let node = el.parentElement;
    while (node && node !== document.documentElement) {
      const cs = getComputedStyle(node);
      if (
        cs.overflowX === 'hidden' || cs.overflowX === 'clip' ||
        cs.overflowY === 'hidden' || cs.overflowY === 'clip'
      ) {
        const r = node.getBoundingClientRect();
        const left = Math.max(rect.left, r.left);
        const top = Math.max(rect.top, r.top);
        const right = Math.min(rect.right, r.right);
        const bottom = Math.min(rect.bottom, r.bottom);
        rect = { left, top, right, bottom, width: right - left, height: bottom - top };
      }
      node = node.parentElement;
    }
    return rect;
  };

  const interactives = [];
  for (const el of document.querySelectorAll(INTERACTIVE_SELECTOR)) {
    if (!isVisible(el)) continue;
    // tabindex="-1": deliberadamente no enfocable (p. ej. honeypot anti-spam).
    if (el.getAttribute('tabindex') === '-1') continue;
    const cs = getComputedStyle(el);
    const rect = el.getBoundingClientRect();
    // En viewport vertical (ahora o al hacer scroll) o fijo.
    const inFlow = rect.bottom > -vh && rect.top < vh * 2;
    const fixed = cs.position === 'fixed';
    if (!inFlow && !fixed) continue;
    interactives.push({ el, cs, rect, fixed });
  }

  // ¿Dentro de un contenedor con scroll? → alcanzable desplazando, no es
  // un defecto estar fuera del viewport horizontal o "recortado" por él.
  const scrollableAncestor = (el) => {
    let node = el.parentElement;
    while (node && node !== document.documentElement) {
      const cs = getComputedStyle(node);
      const ax = cs.overflowX;
      const ay = cs.overflowY;
      if ((ax === 'auto' || ax === 'scroll' || ay === 'auto' || ay === 'scroll') &&
          (node.scrollWidth > node.clientWidth + 1 || node.scrollHeight > node.clientHeight + 1)) {
        return node;
      }
      node = node.parentElement;
    }
    return null;
  };

  // Plano fijo: el elemento o un ancestro tiene position:fixed (la barra de
  // acciones, el header, un overlay). Difiere de `it.fixed` porque los hijos
  // de un contenedor fijo computan position:static.
  const fixedPlaneOf = (el) => {
    let node = el;
    while (node && node !== document.documentElement) {
      if (getComputedStyle(node).position === 'fixed') return node;
      node = node.parentElement;
    }
    return null;
  };

  // ¿Dentro de un overlay de pantalla completa (menú móvil)? El contenido de
  // la página que queda detrás NO es un defecto de solape: está oculto a
  // propósito mientras el overlay está abierto.
  const viewportArea = vw * vh;
  const inOverlay = (el) => {
    const fixedAncestor = fixedPlaneOf(el);
    if (!fixedAncestor) return false;
    const r = fixedAncestor.getBoundingClientRect();
    return r.width * r.height >= viewportArea * 0.8;
  };

  for (const it of interactives) {
    const { el, cs, rect, fixed } = it;

    // 3. Fuera del viewport horizontal (salvo contenedores con scroll).
    const outRight = rect.right - vw;
    const outLeft = -rect.left;
    if ((outRight > 1 || outLeft > 1) && !scrollableAncestor(el)) {
      issues.push({
        kind: 'out-of-viewport',
        level: 'FAIL',
        detail: `${describe(el)} queda ${Math.round(Math.max(outRight, outLeft))}px fuera (${Math.round(rect.left)}..${Math.round(rect.right)} vs viewport ${vw})`,
        selector: describe(el),
      });
      continue; // ya inválido, no seguir midiendo
    }

    // 4. Recortado por ancestro hidden/clip (solo si está a la vista y no
    //    es alcanzable con el scroll de un contenedor).
    if (rect.top < vh && rect.bottom > 0 && !scrollableAncestor(el)) {
      const clip = clipRectOf(el);
      if (clip.width < rect.width - 2 || clip.height < rect.height - 2) {
        const cutX = rect.width - clip.width;
        const cutY = rect.height - clip.height;
        if (cutX > 3 || cutY > 3) {
          issues.push({
            kind: 'clipped-interactive',
            level: 'FAIL',
            detail: `${describe(el)} recortado por ancestro (pierde ${Math.round(cutX)}x${Math.round(cutY)}px)`,
            selector: describe(el),
          });
        }
      }
    }

    // 6. Área táctil. El target real de un checkbox/radio es la unión con su label.
    let target = rect;
    if (el instanceof HTMLInputElement && (el.type === 'checkbox' || el.type === 'radio')) {
      let label = null;
      if (el.id) label = document.querySelector(`label[for="${CSS.escape(el.id)}"]`);
      if (!label) label = el.closest('label');
      if (label) {
        const lr = label.getBoundingClientRect();
        target = {
          left: Math.min(rect.left, lr.left),
          top: Math.min(rect.top, lr.top),
          right: Math.max(rect.right, lr.right),
          bottom: Math.max(rect.bottom, lr.bottom),
        };
        target.width = target.right - target.left;
        target.height = target.bottom - target.top;
      }
    }
    const inlineTextLink = el instanceof HTMLAnchorElement && cs.display === 'inline';
    if (!inlineTextLink) {
      if (target.width < MIN_TARGET || target.height < MIN_TARGET) {
        // En escritorio (≥1024px) el diseño compacto de enlaces de texto es
        // intocable ("escritorio idéntico"): se documenta como aviso. En
        // contexto táctil es un fallo AA (24x24 WCAG 2.2).
        issues.push({
          kind: 'target-min',
          level: isTouchContext ? 'FAIL' : 'WARN',
          detail: `${describe(el)} mide ${Math.round(target.width)}x${Math.round(target.height)}px (< ${MIN_TARGET}px WCAG 2.2 AA${isTouchContext ? '' : ', escritorio: documentado'})`,
          selector: describe(el),
        });
      } else if (isTouchContext && (target.width < GOAL_TARGET || target.height < GOAL_TARGET)) {
        issues.push({
          kind: 'target-small',
          level: 'WARN',
          detail: `${describe(el)} mide ${Math.round(target.width)}x${Math.round(target.height)}px (< ${GOAL_TARGET}px objetivo táctil)`,
          selector: describe(el),
        });
      }
    }
  }

  // 5. Solape entre interactivos.
  //    - overlay ↔ página: exento (contenido detrás de un menú de pantalla
  //      completa, oculto a propósito).
  //    - plano fijo ↔ flujo: la barra/header cubren contenido al hacer
  //      scroll (normal). Solo es defecto en posición de reposo: el elemento
  //      cabe en el viewport y queda ≥50% cubierto sin haber scroll posible.
  //    - mismo plano (fijo↔fijo o flujo↔flujo): solape real.
  //    Verificación adicional: si un TERCER elemento tapa el punto de
  //    intersección (p. ej. un modal), el par no comparte plano visible.
  const planes = new Map();
  const planeOf = (it) => {
    if (!planes.has(it.el)) planes.set(it.el, { fixed: !!fixedPlaneOf(it.el), overlay: inOverlay(it.el) });
    return planes.get(it.el);
  };
  const inView = interactives.filter(
    (it) => it.rect.top < vh && it.rect.bottom > 0 && it.rect.left < vw && it.rect.right > 0,
  );
  for (let i = 0; i < inView.length; i++) {
    for (let j = i + 1; j < inView.length; j++) {
      const a = inView[i];
      const b = inView[j];
      if (a.el.contains(b.el) || b.el.contains(a.el)) continue;
      const w = Math.min(a.rect.right, b.rect.right) - Math.max(a.rect.left, b.rect.left);
      const h = Math.min(a.rect.bottom, b.rect.bottom) - Math.max(a.rect.top, b.rect.top);
      if (w < 3 || h < 3) continue;
      const pa = planeOf(a);
      const pb = planeOf(b);
      if (pa.overlay !== pb.overlay) continue;
      if (pa.fixed !== pb.fixed) {
        // Reposo: un elemento fijo (barra/header) tapa un CTA principal del
        // sistema de diseño (.btn) que cabe en el viewport y queda ≥50%
        // cubierto, sin estar dentro de un contenedor scrollable (ahí se
        // revela al desplazar). Los controles utilitarios de mitad de página
        // (chips, enlaces de tarjetas) pueden caer tras la barra en alguna
        // altura puntual del viewport por casualidad del pliegue: garantizar
        // todos sería imposible y no es defecto; el scroll los revela.
        const flowIt = pa.fixed ? b : a;
        const fixedIt = pa.fixed ? a : b;
        const fits = flowIt.rect.top >= -1 && flowIt.rect.bottom <= vh + 1;
        const isPrimary = flowIt.el.classList.contains('btn');
        const fixedRect = fixedPlaneOf(fixedIt.el)?.getBoundingClientRect() ?? fixedIt.rect;
        const w2 = Math.min(flowIt.rect.right, fixedRect.right) - Math.max(flowIt.rect.left, fixedRect.left);
        const h2 = Math.min(flowIt.rect.bottom, fixedRect.bottom) - Math.max(flowIt.rect.top, fixedRect.top);
        const frac = (w2 * h2) / Math.max(1, flowIt.rect.width * flowIt.rect.height);
        if (!fits || !isPrimary || scrollableAncestor(flowIt.el) || frac < 0.5 || w2 < 8 || h2 < 8) continue;
      }
      const cx = (Math.max(a.rect.left, b.rect.left) + Math.min(a.rect.right, b.rect.right)) / 2;
      const cy = (Math.max(a.rect.top, b.rect.top) + Math.min(a.rect.bottom, b.rect.bottom)) / 2;
      const top = document.elementFromPoint(cx, cy);
      if (top && top !== a.el && top !== b.el && !a.el.contains(top) && !b.el.contains(top)) continue;
      issues.push({
        kind: 'overlap',
        level: 'FAIL',
        detail: `${describe(a.el)} se solapa con ${describe(b.el)} (${Math.round(w)}x${Math.round(h)}px)`,
        selector: `${describe(a.el)} ↔ ${describe(b.el)}`,
      });
    }
  }

  // ── 7. Imágenes deformadas ──────────────────────────────────────────
  for (const img of document.images) {
    if (!img.complete || !img.naturalWidth || !img.naturalHeight) continue;
    if (!isVisible(img)) continue;
    const cs = getComputedStyle(img);
    // cover/contain/scale-down recortan/encajan, no deforman.
    if (cs.objectFit !== 'fill') continue;
    const r = img.getBoundingClientRect();
    if (r.width < 12 || r.height < 12) continue;
    const naturalRatio = img.naturalWidth / img.naturalHeight;
    const renderedRatio = r.width / r.height;
    if (Math.abs(naturalRatio - renderedRatio) / naturalRatio > 0.08) {
      issues.push({
        kind: 'image-distortion',
        level: 'FAIL',
        detail: `${describe(img)} deformada (natural ${naturalRatio.toFixed(2)} → render ${renderedRatio.toFixed(2)})`,
        selector: describe(img),
      });
    }
  }

  // ── 8. Barra inferior y espaciador (MOB-001) ─────────────────────────
  const bar = document.querySelector('nav[aria-label="Acciones rápidas"]');
  if (bar && getComputedStyle(bar).display !== 'none') {
    const spacer = bar.closest('app-mobile-action-bar')?.previousElementSibling;
    const barH = bar.getBoundingClientRect().height;
    const spacerH = spacer?.getBoundingClientRect().height ?? 0;
    if (spacerH < barH - 1) {
      issues.push({
        kind: 'action-bar-spacer',
        level: 'FAIL',
        detail: `barra inferior ${barH.toFixed(1)}px > espaciador ${spacerH.toFixed(1)}px`,
        selector: 'app-mobile-action-bar + spacer',
      });
    }
  }

  return issues;
}
