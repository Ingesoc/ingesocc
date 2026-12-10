import { Component, OnDestroy, OnInit, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { LucidePencil, LucidePlus, LucideStar, LucideTrash2 } from '@lucide/angular';
import { ProjectsService } from '../data-access/projects.service';
import { CLOUDINARY_TRANSFORMS, withCloudinaryTransform } from '../../../core/cloudinary-urls';
import { IconMotionDirective } from '../../../shared/icons';
import type { AdminProject } from '../data-access/project.model';

@Component({
  selector: 'app-projects-admin-page',
  standalone: true,
  imports: [RouterLink, LucidePlus, LucidePencil, LucideTrash2, LucideStar, IconMotionDirective],
  templateUrl: './projects-admin-page.component.html',
})
export class ProjectsAdminPageComponent implements OnInit, OnDestroy {
  private readonly projects = inject(ProjectsService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  readonly adminProjects = this.projects.adminProjects;
  readonly categories = this.projects.categories;
  readonly loading = signal(true);
  readonly error = signal('');
  readonly categoryError = signal('');
  readonly newCategoryName = signal('');
  readonly categorySaving = signal(false);
  /** true tras volver de un guardado exitoso (aviso efímero con `?guardado=1`). */
  readonly justSaved = signal(false);

  private savedTimer: ReturnType<typeof setTimeout> | undefined;

  readonly categoriesById = computed(() => {
    const map = new Map<string, string>();
    for (const category of this.projects.categories()) {
      map.set(category.id, category.name);
    }
    return map;
  });

  async ngOnInit(): Promise<void> {
    this.showSavedNotice();
    try {
      await this.projects.loadAll();
      await this.projects.loadCategories();
    } catch {
      this.error.set('No se pudieron cargar los proyectos.');
    } finally {
      this.loading.set(false);
    }
  }

  categoryNames(project: AdminProject): string {
    return project.categoryIds.map((id) => this.categoriesById().get(id) ?? id).join(', ');
  }

  /** Miniatura del listado: 400×400 alcanza para la celda del panel. */
  coverUrl(project: AdminProject): string {
    const url = project.images.find((image) => image.isCover)?.url ?? project.images[0]?.url ?? '';
    return withCloudinaryTransform(url, CLOUDINARY_TRANSFORMS.thumbnail);
  }

  async onDelete(project: AdminProject): Promise<void> {
    if (!window.confirm(`¿Eliminar "${project.title}"? Esta acción no se puede deshacer.`)) {
      return;
    }
    try {
      await this.projects.deleteProject(project.id);
      await this.projects.refreshAll();
    } catch {
      this.error.set('No se pudo eliminar el proyecto.');
    }
  }

  onNewProject(): void {
    this.router.navigate(['/admin/proyectos/nuevo']);
  }

  async onCreateCategory(): Promise<void> {
    if (this.categorySaving()) return;
    this.categorySaving.set(true);
    this.categoryError.set('');
    try {
      await this.projects.createCategory(this.newCategoryName());
      this.newCategoryName.set('');
    } catch (err) {
      this.categoryError.set(
        err instanceof Error ? err.message : 'No se pudo crear la categoría.',
      );
    } finally {
      this.categorySaving.set(false);
    }
  }

  async onRenameCategory(id: string, current: string): Promise<void> {
    const name = window.prompt('Nuevo nombre de la categoría:', current);
    if (name === null || name.trim() === '' || name.trim() === current) return;
    this.categoryError.set('');
    try {
      await this.projects.renameCategory(id, name);
      await this.projects.loadAll();
    } catch (err) {
      this.categoryError.set(
        err instanceof Error ? err.message : 'No se pudo renombrar la categoría.',
      );
    }
  }

  async onDeleteCategory(id: string, name: string): Promise<void> {
    const uses = this.adminProjects().filter((project) => project.categoryIds.includes(id)).length;
    const message =
      uses > 0
        ? `La categoría "${name}" está asignada a ${uses} proyecto(s). Se quitará de ellos. ¿Continuar?`
        : `¿Eliminar la categoría "${name}"?`;
    if (!window.confirm(message)) return;
    this.categoryError.set('');
    try {
      await this.projects.deleteCategory(id);
      await this.projects.loadAll();
    } catch (err) {
      this.categoryError.set(
        err instanceof Error ? err.message : 'No se pudo eliminar la categoría.',
      );
    }
  }

  /** Aviso efímero de guardado: llega como `?guardado=1` desde el formulario. */
  private showSavedNotice(): void {
    if (this.route.snapshot.queryParamMap.get('guardado') !== '1') {
      return;
    }
    this.justSaved.set(true);
    this.savedTimer = setTimeout(() => {
      this.justSaved.set(false);
      void this.router.navigate([], { relativeTo: this.route, queryParams: {}, replaceUrl: true });
    }, 6000);
  }

  ngOnDestroy(): void {
    clearTimeout(this.savedTimer);
  }
}