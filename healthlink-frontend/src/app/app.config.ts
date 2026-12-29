import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { USE_MOCK_API } from './core/config';
import { mockApiInterceptor } from './core/mock-api';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideHttpClient(withInterceptors(USE_MOCK_API ? [mockApiInterceptor] : [])),
  ],
};
