import { Component, ElementRef, HostListener, Injector, OnInit, afterNextRender, effect, inject, signal, viewChild, viewChildren } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { NgSwitch, NgSwitchCase } from '@angular/common';
import { filter } from 'rxjs';
import {
  LucideBuilding2,
  LucideFactory,
  LucideFolderKanban,
  LucideInbox,
  LucideLayoutDashboard,
  LucideLogOut,
  LucideMenu,
  LucidePenLine,
  LucideStar,
  LucideWrench,
  LucideX,
} from '@lucide/angular';
import { AuthService } from '../../features/auth/data-access/auth.service';
import { EditModeService } from '../../features/content-blocks/edit-mode.service';

/** Iconos por sección, usado por el sidebar y el menú móvil. */
const ICONS = {
  dashboard: LucideLayoutDashboard,
  projects: LucideFolderKanban,
  services: LucideWrench,
  sectors: LucideBuilding2,
  operations: LucideFactory,
  content: LucidePenLine,
  testimonials: LucideStar,
  messages: LucideInbox,
} as const;

@Component({
  selector: 'app-admin-layout',
  standalone: true,
  imports: [
    RouterOutlet,
    RouterLink,
    RouterLinkActive,
    NgSwitch,
    NgSwitchCase,
    LucideLayoutDashboard,
    LucideFolderKanban,
    LucideWrench,
    LucideBuilding2,
    LucideFactory,
    LucidePenLine,
    LucideStar,
    LucideInbox,
    LucideLogOut,
    LucideMenu,
    LucideX,
  ],
  templateUrl: './admin-layout.component.html',
})
export class AdminLayoutComponent implements OnInit {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly injector = inject(Injector);
  private readonly editMode = inject(EditModeService);
  private readonly menuButton = viewChild<ElementRef<HTMLButtonElement>>('menuButton');
  private readonly mobileLinks = viewChildren<ElementRef<HTMLAnchorElement>>('mobileLink');

  /** Navegación del panel (compartida por sidebar desktop y menú móvil). */
  readonly navItems = [
    { label: 'Dashboard', link: '/admin', exact: true, icon: 'dashboard' as const },
    { label: 'Proyectos', link: '/admin/proyectos', exact: false, icon: 'projects' as const },
    { label: 'Servicios', link: '/admin/servicios', exact: false, icon: 'services' as const },
    { label: 'Sectores', link: '/admin/sectores', exact: false, icon: 'sectors' as const },
    { label: 'Operaciones', link: '/admin/operaciones', exact: false, icon: 'operations' as const },
    { label: 'Contenido del sitio', link: '/admin/contenido', exact: false, icon: 'content' as const },
    { label: 'Testimonios', link: '/admin/testimonios', exact: false, icon: 'testimonials' as const },
    { label: 'Mensajes', link: '/admin/mensajes', exact: false, icon: 'messages' as const },
  ];

  readonly icons = ICONS;

  readonly mobileMenuOpen = signal(false);
  /** Etiqueta de la sección activa (migaja en el topbar). */
  readonly sectionLabel = signal('Dashboard');

  /** Modo edición in-place: solo se activa desde este panel. */
  readonly isEditingSite = this.editMode.isEditing;

  constructor() {
    this.router.events
      .pipe(
        filter((event): event is NavigationEnd => event instanceof NavigationEnd),
        takeUntilDestroyed(),
      )
      .subscribe(() => {
        this.syncSection();
        this.closeMobileMenu();
      });

    // El drawer es fijo: bloquea el scroll del fondo solo mientras está abierto.
    effect((onCleanup) => {
      if (typeof document === 'undefined') return;
      document.body.style.overflow = this.mobileMenuOpen() ? 'hidden' : '';
      onCleanup(() => {
        document.body.style.overflow = '';
      });
    });
  }

  @HostListener('document:keydown.escape')
  private onEscape(): void {
    if (!this.mobileMenuOpen()) return;
    this.closeMobileMenu();
    this.menuButton()?.nativeElement.focus();
  }

  @HostListener('document:keydown.tab', ['$event'])
  private onTab(event: KeyboardEvent): void {
    if (!this.mobileMenuOpen()) return;
    const items: HTMLElement[] = [
      this.menuButton()?.nativeElement,
      ...this.mobileLinks().map((link) => link.nativeElement as HTMLElement),
    ].filter((el): el is HTMLElement => el !== undefined && el.getClientRects().length > 0);

    const first: HTMLElement | undefined = items[0];
    const last: HTMLElement | undefined = items[items.length - 1];
    if (!first || !last) return;

    const active = document.activeElement as HTMLElement | null;
    const outside = !active || (!items.includes(active) && active !== first);
    if (event.shiftKey && (outside || active === first)) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && (outside || active === last)) {
      event.preventDefault();
      first.focus();
    }
  }

  @HostListener('window:resize')
  private onResize(): void {
    if (window.innerWidth >= 768) this.closeMobileMenu();
  }

  /** Resuelve la sección activa a partir de la URL (más específica primero). */
  private syncSection(): void {
    const url = this.router.url;
    const item = [...this.navItems].reverse().find((nav) => url.startsWith(nav.link));
    this.sectionLabel.set(item?.label ?? 'Dashboard');
  }

  readonly userEmail = signal('');

  async ngOnInit(): Promise<void> {
    this.userEmail.set(this.auth.user()?.email ?? '');
  }

  /** ¿Es la sección actual? (indicador naranja del sidebar). */
  isActive(item: { link: string; exact: boolean }): boolean {
    const url = this.router.url;
    return item.exact ? url === item.link : url.startsWith(item.link);
  }

  toggleMobileMenu(): void {
    this.mobileMenuOpen.update((open) => !open);
    if (this.mobileMenuOpen()) {
      // El foco entra al menú DESPUÉS de que Angular retire [hidden].
      afterNextRender(
        () => this.mobileLinks()[0]?.nativeElement.focus(),
        { injector: this.injector },
      );
    }
  }

  closeMobileMenu(): void {
    this.mobileMenuOpen.set(false);
  }

  /** Activa el modo edición y lleva al sitio público para editar en contexto. */
  editSite(): void {
    this.closeMobileMenu();
    this.editMode.enable();
    void this.router.navigate(['/']);
  }

  logout(): void {
    this.closeMobileMenu();
    void this.auth.logout();
    void this.router.navigate(['/admin/login']);
  }

  readonly year = new Date().getFullYear();
}
