import { ApplicationConfig, provideZoneChangeDetection } from '@angular/core';
import { ActivatedRouteSnapshot, provideRouter, withViewTransitions } from '@angular/router';

import { routes } from './app.routes';

/** Ruta completa (sin query) de un snapshot, recorriendo hijos. */
function fullPath(snapshot: ActivatedRouteSnapshot | null): string {
  const parts: string[] = [];
  for (let node = snapshot; node; node = node.firstChild) {
    parts.push(...node.url.map((segment) => segment.path));
  }
  return '/' + parts.join('/');
}

export const appConfig: ApplicationConfig = {
  providers: [
    provideZoneChangeDetection({ eventCoalescing: true }),
    provideRouter(
      routes,
      withViewTransitions({
        // Los filtros de Proyectos navegan solo cambiando el query param
        // (?categoria=/?ubicacion=). Esa navegación no debe disparar una
        // View Transition: al congelar el snapshot anterior, las tarjetas
        // quedaban superpuestas sobre el footer. Se omite cuando la ruta
        // (sin query) no cambia.
        onViewTransitionCreated: ({ from, to, transition }) => {
          if (fullPath(from) === fullPath(to)) transition.skipTransition();
        },
      }),
    ),
  ],
};
