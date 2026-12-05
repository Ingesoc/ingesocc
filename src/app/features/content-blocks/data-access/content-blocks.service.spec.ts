import { TestBed } from '@angular/core/testing';
import { SupabaseService } from '../../../core/supabase.service';
import { ContentBlocksService } from './content-blocks.service';

interface Result {
  data?: unknown[];
  error?: { message: string; code?: string } | null;
}

/**
 * Cliente simulado que responde según (tabla, operación): select/update/insert.
 * Lee la variable `responder` en el momento de resolver, para poder cambiarla
 * entre llamadas dentro de un mismo test.
 */
function createFakeClient(getResponder: () => (table: string, operation: string) => Result) {
  // Último payload enviado a update/insert (para assertar columnas reales).
  const sent: { lastUpdate?: Record<string, unknown> } = {};
  const chainFor = (table: string) => {
    const ops: string[] = [];
    const chain = {
      select: () => {
        ops.push('select');
        return chain;
      },
      order: () => {
        ops.push('order');
        return chain;
      },
      eq: () => {
        ops.push('eq');
        return chain;
      },
      single: () => {
        ops.push('single');
        return chain;
      },
      update: (payload: Record<string, unknown>) => {
        ops.push('update');
        sent.lastUpdate = payload;
        return chain;
      },
      insert: () => {
        ops.push('insert');
        return chain;
      },
      then: (resolve: (v: unknown) => void, reject: (e: unknown) => void) =>
        Promise.resolve(getResponder()(table, ops[0] ?? 'select')).then(resolve, reject),
    };
    return chain;
  };
  return { from: (table: string) => chainFor(table), sent };
}

const BLOCK_ROW = {
  page: 'home',
  section_key: 'hero.title',
  type: 'text',
  value_text: 'Ingeniería estructural de alta precisión. Proyectos que perduran.',
  value_number: null,
  value_image_path: null,
};

describe('ContentBlocksService', () => {
  let responder: (table: string, operation: string) => Result;
  let fakeClient: ReturnType<typeof createFakeClient>;

  function setup(): ContentBlocksService {
    fakeClient = createFakeClient(() => responder);
    TestBed.configureTestingModule({
      providers: [
        {
          provide: SupabaseService,
          useValue: {
            client: fakeClient,
            ready: true,
            resolvePublicUrl: (_bucket: string, path: string) =>
              path.startsWith('http') ? path : `https://cdn.test/${path}`,
          },
        },
      ],
    });
    return TestBed.inject(ContentBlocksService);
  }

  beforeEach(() => {
    responder = (_table, operation) =>
      operation === 'select' ? { data: [BLOCK_ROW], error: null } : { data: [], error: null };
    spyOn(console, 'warn');
  });

  it('actualiza un bloque existente y refleja el cambio localmente', async () => {
    const service = setup();
    await service.load();

    await service.updateBlock('home', 'hero.title', { valueText: 'Otro título' });

    expect(service.text('home', 'hero.title')).toBe('Otro título');
    // PostgREST exige las columnas reales (snake_case), nunca camelCase.
    expect(Object.keys(fakeClient.sent.lastUpdate ?? {})).toContain('value_text');
    expect(Object.keys(fakeClient.sent.lastUpdate ?? {})).not.toContain('valueText');
  });

  it('re-lanza errores reales de persistencia (RLS) sin aplicar el cambio', async () => {
    const service = setup();
    await service.load();

    responder = (_table, operation) =>
      operation === 'select'
        ? { data: [BLOCK_ROW], error: null }
        : {
            data: [],
            error: { message: 'new row violates row-level security policy', code: '42501' },
          };

    let thrown: unknown;
    try {
      await service.updateBlock('home', 'hero.title', { valueText: 'No debería persistir' });
    } catch (err) {
      thrown = err;
    }
    expect(thrown).toBeDefined();
    // El cambio NO se aplicó en memoria.
    expect(service.text('home', 'hero.title')).toBe('Ingeniería estructural de alta precisión. Proyectos que perduran.');
  });

  it('aplica en memoria (sin romper) cuando la tabla no existe (42P01)', async () => {
    const service = setup();
    await service.load();

    responder = (_table, operation) =>
      operation === 'select'
        ? { data: [BLOCK_ROW], error: null }
        : { data: [], error: { message: 'relation "public.content_blocks" does not exist', code: '42P01' } };

    await expectAsync(
      service.updateBlock('home', 'hero.title', { valueText: 'Cambio de desarrollo' }),
    ).toBeResolved();

    expect(service.text('home', 'hero.title')).toBe('Cambio de desarrollo');
  });

  it('resuelve la URL pública al guardar una imagen (storage path → URL)', async () => {
    const service = setup();
    await service.load();

    await service.updateBlock('home', 'hero.title', {
      valueImagePath: 'content/home/abc.png',
    });

    expect(service.image('home', 'hero.title')).toBe('https://cdn.test/content/home/abc.png');
  });

  it('el seed estático mantiene vacíos los cupos de certificaciones (nada inventado)', async () => {
    // Supabase inexistente (42P01) → se conserva el seed estático.
    const failure = {
      data: null,
      error: { message: 'relation "public.content_blocks" does not exist', code: '42P01' },
    };
    const chain = {
      select: () => chain,
      order: () => chain,
      eq: () => chain,
      then: (resolve: (v: unknown) => void, reject: (e: unknown) => void) =>
        Promise.resolve(failure).then(resolve, reject),
    };
    TestBed.configureTestingModule({
      providers: [
        {
          provide: SupabaseService,
          useValue: { clientPromise: Promise.resolve({}), client: { from: () => chain }, ready: false },
        },
      ],
    });
    const service = TestBed.inject(ContentBlocksService);
    await service.load();

    expect(service.text('about', 'certificaciones.item1.title').trim()).toBe('');
    expect(service.text('about', 'certificaciones.item2.issuer').trim()).toBe('');
    expect(service.text('about', 'certificaciones.item4.link').trim()).toBe('');
    expect(service.image('about', 'certificaciones.item1.logo').trim()).toBe('');
  });
});
