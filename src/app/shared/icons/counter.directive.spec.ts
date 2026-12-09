import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { CounterDirective } from './counter.directive';

@Component({
  standalone: true,
  imports: [CounterDirective],
  template: '<span [appCounter]="42" counterSuffix="k"></span>',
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

describe('CounterDirective', () => {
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

  afterEach(() => {
    (window as unknown as { IntersectionObserver: unknown }).IntersectionObserver = originalObserver;
    FakeIntersectionObserver.instances = [];
  });

  it('muestra el valor final bajo reduced-motion', () => {
    stubMediaQuery(true);
    useFakeObserver();

    const el = render();

    expect(el.textContent).toContain('42');
    expect(FakeIntersectionObserver.instances.length).toBe(0);
  });

  it('muestra el valor final si no hay IntersectionObserver', () => {
    stubMediaQuery(false);
    (window as unknown as { IntersectionObserver: unknown }).IntersectionObserver = undefined;

    const el = render();

    expect(el.textContent).toContain('42');
  });

  it('empieza en 0 y salta al valor final si se activa reduced-motion', () => {
    const query = stubMediaQuery(false);
    useFakeObserver();

    const el = render();
    const observer = FakeIntersectionObserver.instances[0];
    expect(el.textContent).toContain('0');

    observer.intersect();
    query.set(true);

    expect(el.textContent).toContain('42');
    expect(observer.disconnected).toBeTrue();
  });

  it('cancela la animación y libera el observer al destruir', () => {
    stubMediaQuery(false);
    useFakeObserver();

    const fixture = TestBed.configureTestingModule({ imports: [HostComponent] }).createComponent(
      HostComponent,
    );
    fixture.detectChanges();
    const observer = FakeIntersectionObserver.instances[0];
    observer.intersect();

    expect(() => fixture.destroy()).not.toThrow();
    expect(observer.disconnected).toBeTrue();
  });
});
