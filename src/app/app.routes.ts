import { Routes } from '@angular/router';

export const routes: Routes = [
  // Alle Routen zur Hauptseite umleiten.
  { path: '**', redirectTo: 'main', pathMatch: 'full' },
];
