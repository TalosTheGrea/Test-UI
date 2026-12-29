import { ChangeDetectionStrategy, Component } from '@angular/core';
import { CURRENT_PATIENT } from './core/config';
import { Consult } from './features/consult/consult';
import { Avatar } from './shared/avatar';
import { Icon } from './shared/icon';

@Component({
  selector: 'app-root',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [Consult, Icon, Avatar],
  template: `
    <header class="topbar">
      <div class="bar">
        <a class="brand" href="/" aria-label="HealthLink home"><app-icon name="logo" /> HealthLink</a>
        <nav aria-label="Main">
          <a class="tab" href="/" aria-current="page">Home</a>
        </nav>
        <div class="user">
          <app-avatar [name]="patient.name" [size]="30" />
          <span>
            <strong>{{ patient.name }}</strong>
            <small>Patient</small>
          </span>
        </div>
      </div>
    </header>
    <main>
      <app-consult />
    </main>
  `,
  styles: `
    .topbar {
      background: var(--surface);
      border-bottom: 1px solid var(--line);
    }
    .bar {
      display: flex;
      align-items: center;
      gap: 28px;
      max-width: 1120px;
      margin: 0 auto;
      padding: 0 24px;
      height: 56px;
    }
    .brand {
      display: flex;
      align-items: center;
      gap: 8px;
      font-size: 19px;
      font-weight: 700;
      color: var(--navy);
      text-decoration: none;

      app-icon {
        font-size: 24px;
        color: #0f9fb8;
      }
    }
    nav {
      align-self: stretch;
      display: flex;
      flex: 1;
    }
    .tab {
      display: flex;
      align-items: center;
      padding: 0 6px;
      border-bottom: 2px solid var(--blue-600);
      font-weight: 600;
      color: var(--blue-700);
      text-decoration: none;
    }
    .user {
      display: flex;
      align-items: center;
      gap: 8px;

      span {
        display: grid;
        line-height: 1.15;
      }
      small {
        font-size: 10.5px;
        color: var(--muted);
      }
    }
    main {
      max-width: 1120px;
      margin: 0 auto;
      padding: 20px 24px 48px;
    }
    @media (max-width: 520px) {
      .bar,
      main {
        padding-inline: 14px;
      }
      .user span {
        display: none;
      }
    }
  `,
})
export class App {
  protected readonly patient = CURRENT_PATIENT;
}
