import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { LineDrawDirective } from './line-draw.directive';

@Component({
  standalone: true,
  imports: [LineDrawDirective],
  template: '<span appLineDraw></span>',
})
class HostComponent {}

type MotionListener = (event: MediaQueryListEvent) => void;

class FakeMediaQueryList {
  readonly media = '(prefers-reduced-motion: reduce)';
  private readonly listeners = new Set<MotionListener>();

  constructor(public matches: boolean) {}

  addEventListener(_type: string, listener: MotionListener): void {
    this.listeners.add(listener);
  }

  removeEventListener(_type: string, listener: MotionListener): void {
    this.listeners.delete(listener);
  }

  addListener(listener: MotionListener): void {
    this.listeners.add(listener);
  }

  removeListener(listener: MotionListener): void {
    this.listeners.delete(listener);
  }

  dispatchEvent(): boolean {
    return false;
  }

  set(matches: boolean): void {
    this.matches = matches;
    for (const listener of [...this.listeners]) {
      listener({ matches } as MediaQueryListEvent);
    }
  }

  get listenerCount(): number {
    return this.listeners.size;
  }
}

class FakeIntersectionObserver {
  static instances: FakeIntersectionObserver[] = [];

  observed: Element[] = [];
  disconnected = false;

  constructor(private readonly callback: IntersectionObserverCallback) {
    FakeIntersectionObserver.instances.push(this);
  }

  observe(target: Element): void {
    this.observed.push(target);
  }

  unobserve(): void {
    // noop
  }

  disconnect(): void {
    this.disconnected = true;
  }

  takeRecords(): IntersectionObserverEntry[] {
    return [];
  }

  intersect(): void {
    this.callback(
      [{ isIntersecting: true } as IntersectionObserverEntry],
      this as unknown as IntersectionObserver,
    );
  }
}

describe('LineDrawDirective', () => {
  const originalObserver = window.IntersectionObserver;

  function stubMediaQuery(matches: boolean): FakeMediaQueryList {
    const query = new FakeMediaQueryList(matches);
    spyOn(window, 'matchMedia').and.returnValue(query as unknown as MediaQueryList);
    return query;
  }

  function useFakeObserver(): void {
    FakeIntersectionObserver.instances = [];
    (window as unknown as { IntersectionObserver: unknown }).IntersectionObserver =
      FakeIntersectionObserver;
  }

  function render(): HTMLElement {
    const fixture = TestBed.configureTestingModule({ imports: [HostComponent] }).createComponent(
      HostComponent,
    );
    fixture.detectChanges();
    return fixture.nativeElement.querySelector('span') as HTMLElement;
  }

  beforeEach(() => {
    spyOn(CSS, 'supports').and.returnValue(false);
  });

  afterEach(() => {
    (window as unknown as { IntersectionObserver: unknown }).IntersectionObserver = originalObserver;
    FakeIntersectionObserver.instances = [];
  });

  it('siempre añade la clase base "line-draw"', () => {
    stubMediaQuery(false);
    useFakeObserver();

    const el = render();

    expect(el.classList.contains('line-draw')).toBeTrue();
  });

  it('con reduced-motion dibuja la línea completa sin animación', () => {
    stubMediaQuery(true);
    useFakeObserver();

    const el = render();

    expect(el.classList.contains('line-drawn')).toBeTrue();
    expect(el.classList.contains('line-scroll')).toBeFalse();
    expect(FakeIntersectionObserver.instances.length).toBe(0);
  });

  it('usa animación guiada por scroll cuando el navegador la soporta', () => {
    stubMediaQuery(false);
    useFakeObserver();
    (CSS.supports as jasmine.Spy).and.returnValue(true);

    const el = render();

    expect(el.classList.contains('line-scroll')).toBeTrue();
    expect(el.classList.contains('line-drawn')).toBeFalse();
    expect(FakeIntersectionObserver.instances.length).toBe(0);
  });

  it('dibuja la línea al entrar en viewport sin soporte scroll-driven', () => {
    stubMediaQuery(false);
    useFakeObserver();

    const el = render();
    const observer = FakeIntersectionObserver.instances[0];
    expect(observer).toBeDefined();
    expect(el.classList.contains('line-drawn')).toBeFalse();

    observer.intersect();

    expect(el.classList.contains('line-drawn')).toBeTrue();
    expect(observer.disconnected).toBeTrue();
  });

  it('reacciona al activar reduced-motion con la línea ya observándose', () => {
    const query = stubMediaQuery(false);
    useFakeObserver();

    const el = render();
    const observer = FakeIntersectionObserver.instances[0];

    query.set(true);

    expect(el.classList.contains('line-drawn')).toBeTrue();
    expect(observer.disconnected).toBeTrue();
  });

  it('desconecta el observer y libera el listener al destruir (sin fugas)', () => {
    const query = stubMediaQuery(false);
    useFakeObserver();

    const fixture = TestBed.configureTestingModule({ imports: [HostComponent] }).createComponent(
      HostComponent,
    );
    fixture.detectChanges();
    const observer = FakeIntersectionObserver.instances[0];

    expect(() => fixture.destroy()).not.toThrow();
    expect(observer.disconnected).toBeTrue();
    expect(query.listenerCount).toBe(0);
  });
});
