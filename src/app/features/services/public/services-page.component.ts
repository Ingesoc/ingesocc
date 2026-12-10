import { Component, computed, inject } from '@angular/core';
import { ServiceCardComponent } from './service-card.component';
import { ServicesService } from '../data-access/services.service';
import { ContentBlocksService } from '../../content-blocks/data-access/content-blocks.service';
import { EditableTextComponent } from '../../content-blocks/editable-text.component';
import { EditableImageComponent } from '../../content-blocks/editable-image.component';
import { CLOUDINARY_TRANSFORMS, withCloudinaryTransform } from '../../../core/cloudinary-urls';

@Component({
  selector: 'app-services-page',
  standalone: true,
  imports: [ServiceCardComponent, EditableTextComponent, EditableImageComponent],
  templateUrl: './services-page.component.html',
})
export class ServicesPageComponent {
  private readonly blocks = inject(ContentBlocksService);

  readonly services = inject(ServicesService).published;
  readonly heroTitle = computed(() => this.blocks.text('services', 'hero.title', 'Servicios'));
  readonly heroSubtitle = computed(() =>
    this.blocks.text(
      'services',
      'hero.subtitle',
      'Del concepto a la realidad: soluciones integrales de ingeniería, construcción y fabricación metálica.',
    ),
  );
  readonly heroBackground = computed(() =>
    withCloudinaryTransform(
      this.blocks.image('services', 'hero.background_image'),
      CLOUDINARY_TRANSFORMS.hero,
    ),
  );
}
