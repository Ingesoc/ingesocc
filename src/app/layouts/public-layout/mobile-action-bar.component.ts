import { Component, ElementRef, computed, effect, inject, viewChild } from '@angular/core';
import { LucideMessageCircle, LucidePhone } from '@lucide/angular';
import { ContentBlocksService } from '../../features/content-blocks/data-access/content-blocks.service';
import { CONTACT } from '../../core/site-config';
import { safeHref, toTelHref } from '../../core/url-utils';
import { IconMotionDirective } from '../../shared/icons/icon-motion.directive';

/**
 * Barra de acciones fija inferior (solo móvil): WhatsApp + Llamar.
 * Valores reales editables desde content_blocks (contact.whatsapp / contact.phone).
 *
 * Publica su altura real (incluye safe-area y ajustes por zoom de texto) como
 * `--action-bar-h` en `:root` para que el espaciador del layout público y
 * cualquier consumidor (p. ej. padding del 404) queden sincronizados.
 */
@Component({
  selector: 'app-mobile-action-bar',
  standalone: true,
  imports: [LucideMessageCircle, LucidePhone, IconMotionDirective],
  templateUrl: './mobile-action-bar.component.html',
})
export class MobileActionBarComponent {
  private readonly blocks = inject(ContentBlocksService);
  private readonly bar = viewChild.required<ElementRef<HTMLElement>>('bar');

  readonly whatsapp = computed(
    () => safeHref(this.blocks.text('contact', 'whatsapp', CONTACT.whatsapp)) ?? CONTACT.whatsapp,
  );
  readonly phoneLink = computed(
    () => toTelHref(this.blocks.text('contact', 'phone', CONTACT.phone)) ?? toTelHref(CONTACT.phone),
  );

  constructor() {
    // Altura de la barra (caja de borde: padding + safe-area) → variable CSS.
    // ResizeObserver porque la altura cambia con zoom de texto o rotación
    // (safe-area distinta); desconectado al destruir el componente.
    effect((onCleanup) => {
      if (typeof document === 'undefined') return;
      const el = this.bar().nativeElement;
      const sync = () => {
        document.documentElement.style.setProperty('--action-bar-h', `${Math.ceil(el.getBoundingClientRect().height)}px`);
      };
      sync();
      const observer =
        typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(sync);
      observer?.observe(el);
      onCleanup(() => {
        observer?.disconnect();
        document.documentElement.style.removeProperty('--action-bar-h');
      });
    });
  }
}
