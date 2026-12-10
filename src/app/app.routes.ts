import { Routes } from '@angular/router';
import { PublicLayoutComponent } from './layouts/public-layout/public-layout.component';
import { HomeComponent } from './features/home/home.component';
import { authGuard } from './features/auth/auth.guard';

/** Rutas públicas (plan, sección 6). */
export const routes: Routes = [
  {
    path: '',
    component: PublicLayoutComponent,
    children: [
      {
        path: '',
        component: HomeComponent,
        data: {
          title: 'Inicio',
          description:
            'Arquitectura, ingeniería y construcción con propósito. Conozca los proyectos y servicios de Ingesocc S.A.S. en Colombia.',
        },
      },
      {
        path: 'quienes-somos',
        loadComponent: () => import('./features/about/about.component').then((m) => m.AboutComponent),
        data: {
          title: 'Quiénes Somos',
          description:
            'Trayectoria, misión, visión y equipo de Ingesocc S.A.S.: más de 30 años construyendo infraestructura, industria y salud.',
        },
      },
      {
        path: 'servicios',
        loadComponent: () =>
          import('./features/services/public/services-page.component').then((m) => m.ServicesPageComponent),
        data: {
          title: 'Servicios',
          description:
            'Proyectos de infraestructura, hospitalarios, industriales, de vivienda, consultoría y diseño, y fabricación metálica a medida.',
        },
      },
      {
        path: 'servicios/:slug',
        loadComponent: () =>
          import('./features/services/public/service-detail.component').then((m) => m.ServiceDetailComponent),
        data: {
          title: 'Servicios',
          description:
            'Detalle de una línea de servicio de Ingesocc S.A.S.: alcance, entregables típicos y proyectos relacionados.',
        },
      },
      {
        path: 'proyectos',
        loadComponent: () =>
          import('./features/projects/public/projects-page.component').then((m) => m.ProjectsPageComponent),
        data: {
          title: 'Proyectos',
          description:
            'Portafolio de obras de Ingesocc S.A.S.: puentes, estructuras metálicas, edificaciones y proyectos especiales ejecutados.',
        },
      },
      {
        path: 'proyectos/:slug',
        loadComponent: () =>
          import('./features/projects/public/project-detail.component').then((m) => m.ProjectDetailComponent),
        data: {
          title: 'Proyectos',
          description:
            'Detalle de un proyecto ejecutado por Ingesocc S.A.S.: descripción, valor y galería de imágenes.',
        },
      },
      {
        path: 'contacto',
        loadComponent: () => import('./features/contact/contact.component').then((m) => m.ContactComponent),
        data: {
          title: 'Contacto',
          description:
            'Solicite una cotización o escríbanos: cuéntenos sobre su proyecto y le responderemos a la brevedad.',
        },
      },
      {
        path: 'no-encontrada',
        loadComponent: () =>
          import('./features/not-found/not-found.component').then((m) => m.NotFoundComponent),
        data: {
          title: 'Página no encontrada',
          description: 'La página que busca no existe o fue movida. Vuelva al inicio o explore el portafolio.',
        },
      },
    ],
  },

  /** Admin: /admin/login es público; el resto exige sesión con rol admin (authGuard). */
  {
    path: 'admin/login',
    loadComponent: () => import('./features/auth/login.component').then((m) => m.LoginComponent),
  },
  {
    path: 'admin/recuperar',
    loadComponent: () =>
      import('./features/auth/recovery-request.component').then((m) => m.RecoveryRequestComponent),
  },
  {
    // Destino del enlace del correo de recuperación (CU-18): supabase-js consume
    // el token del hash (detectSessionInUrl) y la pantalla decide según haya sesión.
    path: 'admin/nueva-contrasena',
    loadComponent: () =>
      import('./features/auth/new-password.component').then((m) => m.NewPasswordComponent),
  },
  {
    path: 'admin',
    loadComponent: () =>
      import('./layouts/admin-layout/admin-layout.component').then((m) => m.AdminLayoutComponent),
    canActivate: [authGuard],
    children: [
      {
        path: '',
        loadComponent: () =>
          import('./features/admin/admin-dashboard.component').then((m) => m.AdminDashboardComponent),
      },
      {
        path: 'proyectos',
        loadComponent: () =>
          import('./features/projects/admin/projects-admin-page.component').then(
            (m) => m.ProjectsAdminPageComponent,
          ),
      },
      { path: 'proyectos/nuevo', loadComponent: () => import('./features/projects/admin/project-form.component').then((m) => m.ProjectFormComponent) },
      { path: 'proyectos/:id', loadComponent: () => import('./features/projects/admin/project-form.component').then((m) => m.ProjectFormComponent) },
      {
        path: 'servicios',
        loadComponent: () =>
          import('./features/services/admin/services-admin-page.component').then(
            (m) => m.ServicesAdminPageComponent,
          ),
      },
      {
        path: 'servicios/nuevo',
        loadComponent: () =>
          import('./features/services/admin/service-form.component').then((m) => m.ServiceFormComponent),
      },
      {
        path: 'servicios/:id',
        loadComponent: () =>
          import('./features/services/admin/service-form.component').then((m) => m.ServiceFormComponent),
      },
      {
        path: 'sectores',
        loadComponent: () =>
          import('./features/sectors/admin/sectors-admin-page.component').then(
            (m) => m.SectorsAdminPageComponent,
          ),
      },
      {
        path: 'operaciones',
        loadComponent: () =>
          import('./features/operations/admin/operations-admin-page.component').then(
            (m) => m.OperationsAdminPageComponent,
          ),
      },
      {
        path: 'contenido',
        loadComponent: () =>
          import('./features/content-blocks/admin/content-cms-page.component').then(
            (m) => m.ContentCmsPageComponent,
          ),
      },
      {
        path: 'testimonios',
        loadComponent: () =>
          import('./features/testimonials/admin/testimonials-admin-page.component').then(
            (m) => m.TestimonialsAdminPageComponent,
          ),
      },
      { path: 'testimonios/nuevo', loadComponent: () => import('./features/testimonials/admin/testimonial-form.component').then((m) => m.TestimonialFormComponent) },
      { path: 'testimonios/:id', loadComponent: () => import('./features/testimonials/admin/testimonial-form.component').then((m) => m.TestimonialFormComponent) },
      {
        path: 'mensajes',
        loadComponent: () =>
          import('./features/contact/admin/messages-inbox.component').then((m) => m.MessagesInboxComponent),
      },
    ],
  },

  // Cualquier otra URL → 404 dentro del layout público (mantiene nav/CTA/footer).
  { path: '**', redirectTo: 'no-encontrada' },
];