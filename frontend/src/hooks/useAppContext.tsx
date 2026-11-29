import React, { createContext, useContext, useState, useCallback } from 'react';
import type { Airport, LayerVisibility, ViewMode } from '../types';
import { AIRPORTS, DEFAULT_AIRPORT_ID } from '../data/airports';
import { DEMO_FLIGHTS } from '../data/flights';
import { getDataSourceStatus } from '../services/dataService';
import type { DataSourceStatus } from '../types';

interface AppContextValue {
  selectedAirport: Airport;
  setSelectedAirport: (airport: Airport) => void;
  viewMode: ViewMode;
  setViewMode: (mode: ViewMode) => void;
  layerVisibility: LayerVisibility;
  toggleLayer: (layer: keyof LayerVisibility) => void;
  dataSourceStatus: DataSourceStatus;
  sidebarCollapsed: boolean;
  toggleSidebar: () => void;
  selectedFlightId: string | null;
  setSelectedFlightId: (id: string | null) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

const DEFAULT_LAYERS: LayerVisibility = {
  runways: true,
  taxiways: true,
  terminals: true,
  aircraft: true,
  flightPaths: true,
  lighting: true,
  labels: true,
};

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [selectedAirport, setSelectedAirportState] = useState<Airport>(
    () => AIRPORTS.find((a) => a.id === DEFAULT_AIRPORT_ID) || AIRPORTS[0]
  );
  const [viewMode, setViewMode] = useState<ViewMode>('3d');
  const [layerVisibility, setLayerVisibility] = useState<LayerVisibility>(DEFAULT_LAYERS);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [selectedFlightId, setSelectedFlightId] = useState<string | null>('f001');
  const dataSourceStatus = getDataSourceStatus();

  const setSelectedAirport = useCallback((airport: Airport) => {
    setSelectedAirportState(airport);
    const firstAirportFlight = DEMO_FLIGHTS.find((flight) => flight.origin === airport.iata || flight.destination === airport.iata);
    setSelectedFlightId(firstAirportFlight?.id ?? null);
  }, []);

  const toggleLayer = useCallback((layer: keyof LayerVisibility) => {
    setLayerVisibility((prev) => ({ ...prev, [layer]: !prev[layer] }));
  }, []);

  const toggleSidebar = useCallback(() => {
    setSidebarCollapsed((prev) => !prev);
  }, []);

  return (
    <AppContext.Provider
      value={{
        selectedAirport,
        setSelectedAirport,
        viewMode,
        setViewMode,
        layerVisibility,
        toggleLayer,
        dataSourceStatus,
        sidebarCollapsed,
        toggleSidebar,
        selectedFlightId,
        setSelectedFlightId,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = (): AppContextValue => {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
};

