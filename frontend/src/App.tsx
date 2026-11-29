import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import AppLayout from './components/layout/AppLayout';
import Dashboard from './components/dashboard/Dashboard';
import { AppProvider } from './hooks/useAppContext';
import FlightsPage from './pages/Flights/FlightsPage';
import AirportsPage from './pages/Airports/AirportsPage';
import RunwaysPage from './pages/Runways/RunwaysPage';
import SchedulePage from './pages/Schedule/SchedulePage';
import AnalyticsPage from './pages/Analytics/AnalyticsPage';
import IntegrationsPage from './pages/Integrations/IntegrationsPage';
import SettingsPage from './pages/Settings/SettingsPage';

const App: React.FC = () => (
  <BrowserRouter>
    <AppProvider>
      <Routes>
        <Route element={<AppLayout />}>
          <Route path="/" element={<Dashboard />} />
          <Route path="/flights" element={<FlightsPage />} />
          <Route path="/airports" element={<AirportsPage />} />
          <Route path="/runways" element={<RunwaysPage />} />
          <Route path="/schedule" element={<SchedulePage />} />
          <Route path="/analytics" element={<AnalyticsPage />} />
          <Route path="/integrations" element={<IntegrationsPage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </AppProvider>
  </BrowserRouter>
);

export default App;
