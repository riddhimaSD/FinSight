import React from 'react';
import { createBrowserRouter, Navigate } from 'react-router';
import LandingPage from './components/LandingPage';
import Root from './components/layout/Root';
import DropView from './components/views/DropView';
import DigestView from './components/views/DigestView';
import DashboardView from './components/views/DashboardView';
import ExportView from './components/views/ExportView';
import FeaturesView from './components/views/FeaturesView';
import ArchitectureView from './components/views/ArchitectureView';

export const router = createBrowserRouter([
  {
    path: '/',
    Component: LandingPage,
  },
  {
    path: '/features',
    Component: FeaturesView,
  },
  {
    path: '/architecture',
    Component: ArchitectureView,
  },
  {
    path: '/app',
    Component: Root,
    children: [
      { index: true, element: <Navigate to="/app/drop" replace /> },
      { path: 'drop', Component: DropView },
      { path: 'digest', Component: DigestView },
      { path: 'dashboard', Component: DashboardView },
      { path: 'export', Component: ExportView },
    ],
  },
  {
    path: '*',
    element: <Navigate to="/" replace />,
  },
]);
