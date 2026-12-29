import { TestBed } from '@angular/core/testing';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { mockApiInterceptor } from '../../core/mock-api';
import { Consult } from './consult';

describe('Consult page', () => {
  async function render() {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(withInterceptors([mockApiInterceptor]))],
    });
    const fixture = TestBed.createComponent(Consult);
    await new Promise((r) => setTimeout(r, 600)); // mock API latency
    await fixture.whenStable();
    fixture.detectChanges();
    return { fixture, el: fixture.nativeElement as HTMLElement };
  }

  it('lists doctors and the patient consultations', async () => {
    const { fixture, el } = await render();
    expect(el.querySelectorAll('app-doctor-list li').length).toBe(3);
    expect(el.querySelector('app-consultation-list')?.textContent).toContain('Scheduled');
    expect(el.querySelector('app-consultation-list')?.textContent).toContain('Completed');
  });

  it('opens the booking panel for the chosen doctor', async () => {
    const { fixture, el } = await render();
    el.querySelector<HTMLButtonElement>('app-doctor-list li button')!.click();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(el.querySelector('app-booking-panel')?.textContent).toContain('Dr. Sarah Lim');
  });
});
