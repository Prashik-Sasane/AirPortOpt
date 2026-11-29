import React, { Suspense, useEffect, useMemo, useRef, useState, useCallback } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, Stars, Html } from '@react-three/drei';
import { Maximize2, Minimize2, RotateCcw, Eye, EyeOff, Layers, X, Plane, CircleDot, Sun, Moon } from 'lucide-react';
import { useApp } from '../../hooks/useAppContext';
import AirportScene from './AirportScene';
import { DEMO_FLIGHTS, DEMO_AIRCRAFT } from '../../data/flights';
import { AIRLINES } from '../../data/airlines';
import { formatTime } from '../../services/dataService';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';

const LAYER_LABELS: Record<string, string> = {
  runways: 'Runways', taxiways: 'Taxiways & apron', terminals: 'Buildings', aircraft: 'Aircraft',
  flightPaths: 'Selected flight path', lighting: 'Airfield lights', labels: 'Runway / stand labels',
};

interface AirportViewer3DProps {
  selectedRunwayId?: string | null;
  onRunwaySelect?: (id: string | null) => void;
}

const AirportViewer3D: React.FC<AirportViewer3DProps> = ({ selectedRunwayId: controlledRunwayId, onRunwaySelect }) => {
  const { selectedAirport, layerVisibility, toggleLayer, selectedFlightId, setSelectedFlightId, viewMode, setViewMode } = useApp();
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const [fullscreen, setFullscreen] = useState(false);
  const [showLayers, setShowLayers] = useState(false);
  const [nightMode, setNightMode] = useState(false);
  const [internalSelectedRunwayId, setInternalSelectedRunwayId] = useState<string | null>(null);
  const selectedRunwayId = controlledRunwayId === undefined ? internalSelectedRunwayId : controlledRunwayId;
  const selectedRunway = selectedAirport.runways.find((r) => r.id === selectedRunwayId);
  const selectedRunwayFlights = selectedRunway
    ? DEMO_FLIGHTS.filter((f) => f.runwayId === selectedRunway.id)
    : [];

  const selectFlight = useCallback((id: string | null) => {
    setInternalSelectedRunwayId(null);
    setSelectedFlightId(id);
    onRunwaySelect?.(null);
  }, [setSelectedFlightId, onRunwaySelect]);

  const selectRunway = useCallback((id: string) => {
    setSelectedFlightId(null);
    setInternalSelectedRunwayId(id);
    onRunwaySelect?.(id);
  }, [setSelectedFlightId, onRunwaySelect]);

  const clearSelectedRunway = useCallback(() => {
    setInternalSelectedRunwayId(null);
    onRunwaySelect?.(null);
  }, [onRunwaySelect]);

  const resetCamera = useCallback(() => {
    if (!controlsRef.current) return;
    controlsRef.current.target.set(0, 0, 0);
    controlsRef.current.object.position.set(0, 82, 116);
    controlsRef.current.update();
  }, []);

  useEffect(() => {
    if (!controlsRef.current) return;
    const controls = controlsRef.current;
    controls.target.set(0, 0, 0);
    if (viewMode === 'top-down') controls.object.position.set(0, 155, 0.1);
    else controls.object.position.set(0, 82, 116);
    controls.update();
  }, [viewMode]);

    const aircraftData = useMemo(() => DEMO_FLIGHTS
    .filter((flight) => flight.origin === selectedAirport.iata || flight.destination === selectedAirport.iata)
    .map((flight, index) => {
      const aircraft = DEMO_AIRCRAFT.find((item) => item.id === flight.aircraftId);
      const airline = AIRLINES.find((item) => item.id === flight.airlineId);
      return {
        id: aircraft?.id || flight.aircraftId || `flight-aircraft-${index}`,
        position: aircraft?.position || [0, 0, 0] as [number, number, number],
        heading: aircraft?.heading || 0,
        color: airline?.color || '#00d4ff',
        airline: airline?.name || 'Unknown airline',
        airlineId: airline?.id,
        aircraftType: flight.aircraftType || aircraft?.type || 'Aircraft',
        status: flight.status,
        flightId: flight.id,
        runwayId: flight.runwayId,
        gate: flight.gate,
        movementType: flight.movementType,
        label: flight.flightNumber,
      };
    }), [selectedAirport.iata]);

  const bgColor = nightMode ? '#010812' : '#03101f';

  return (
    <div className={`relative overflow-hidden ${fullscreen ? 'fixed inset-0 z-50' : 'h-full w-full'}`}
      style={{ background: bgColor }}>
      {/* Top-right controls */}
      <div className="absolute right-3 top-3 z-20 flex flex-col gap-1.5">
        <button onClick={() => setFullscreen((v) => !v)}
          className="flex h-8 w-8 items-center justify-center rounded border border-slate-600/70 bg-[#06101e]/90 text-slate-200 hover:text-white backdrop-blur-sm"
          title={fullscreen ? 'Exit fullscreen' : 'Fullscreen'}>
          {fullscreen ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
        </button>
        <button onClick={resetCamera}
          className="flex h-8 w-8 items-center justify-center rounded border border-slate-600/70 bg-[#06101e]/90 text-slate-200 hover:text-white backdrop-blur-sm"
          title="Reset camera"><RotateCcw size={14} /></button>
        <button onClick={() => setShowLayers((v) => !v)}
          className={`flex h-8 w-8 items-center justify-center rounded border bg-[#06101e]/90 backdrop-blur-sm
            ${showLayers ? 'border-cyan-500 text-cyan-300' : 'border-slate-600/70 text-slate-200'}`}
          title="Layers"><Layers size={14} /></button>
        <button onClick={() => setViewMode(viewMode === '3d' ? 'top-down' : '3d')}
          className="flex h-8 w-8 items-center justify-center rounded border border-slate-600/70 bg-[#06101e]/90 text-slate-200 hover:text-white backdrop-blur-sm"
          title={viewMode === '3d' ? 'Top-down view' : '3D perspective'}><Eye size={14} /></button>
        <button onClick={() => setNightMode((n) => !n)}
          className={`flex h-8 w-8 items-center justify-center rounded border backdrop-blur-sm
            ${nightMode ? 'border-blue-500 bg-blue-900/40 text-blue-300' : 'border-slate-600/70 bg-[#06101e]/90 text-slate-200 hover:text-white'}`}
          title={nightMode ? 'Day mode' : 'Night mode'}>
          {nightMode ? <Moon size={14} /> : <Sun size={14} />}
        </button>
      </div>

      {/* Layer panel */}
      {showLayers && (
        <div className="absolute left-3 top-3 z-20 w-52 rounded-lg border border-slate-600/70 bg-[#06101e]/95 p-3 shadow-xl backdrop-blur-sm">
          <div className="mb-2 text-[10px] font-semibold uppercase tracking-widest text-slate-400">Scene layers</div>
          {Object.entries(layerVisibility).map(([key, visible]) => (
            <button key={key} onClick={() => toggleLayer(key as keyof typeof layerVisibility)}
              className="flex w-full items-center gap-2 py-1.5 text-left text-xs hover:text-white">
              {visible ? <Eye size={12} className="text-cyan-300" /> : <EyeOff size={12} className="text-slate-600" />}
              <span className={visible ? 'text-slate-200' : 'text-slate-500'}>{LAYER_LABELS[key]}</span>
            </button>
          ))}
        </div>
      )}

      {/* Airport info badge */}
      <div className="absolute bottom-3 left-3 z-10 rounded border border-slate-600/70 bg-[#06101e]/90 px-3 py-2 shadow-lg backdrop-blur-sm">
        <div className="flex items-center gap-2 text-[10px] uppercase tracking-widest text-slate-400">
          <CircleDot size={11} className="text-cyan-300" />
          {selectedAirport.iata} · {selectedAirport.icao}
          {!selectedAirport.hasDetailedModel && <span className="text-amber-400">· Generic model</span>}
        </div>
        <div className="mt-1 text-xs font-semibold text-white">{selectedAirport.name}</div>
      </div>

      {/* View mode badge */}
      <div className="absolute bottom-3 right-3 z-10 rounded border border-slate-600/70 bg-[#06101e]/90 px-3 py-2 text-[10px] font-semibold tracking-widest text-slate-300 backdrop-blur-sm">
        {viewMode === '3d' ? '3D PERSPECTIVE' : 'TOP-DOWN'}
        <span className="ml-2 text-slate-500">DRAG · ZOOM · PAN</span>
      </div>

      {/* Runway info panel */}
      {selectedRunway && (
        <div className="absolute right-14 top-3 z-20 w-64 rounded-lg border border-slate-600/80 bg-[#06101e]/95 shadow-2xl backdrop-blur-sm">
          <div className="flex items-center justify-between border-b border-slate-700 px-3 py-2.5">
            <div className="flex items-center gap-2">
              <Plane size={14} className="text-cyan-300" />
              <span className="font-mono text-sm font-bold text-white">RWY {selectedRunway.identifier}</span>
            </div>
            <button onClick={clearSelectedRunway} className="text-slate-400 hover:text-white"><X size={14} /></button>
          </div>
          <div className="space-y-2 p-3 text-xs">
            <div className="flex justify-between">
              <span className="text-slate-400">Status</span>
              <span className={`font-semibold uppercase ${selectedRunway.status === 'available' ? 'text-emerald-300' : selectedRunway.status === 'occupied' ? 'text-amber-300' : 'text-rose-300'}`}>
                {selectedRunway.status}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Length</span>
              <span className="text-slate-200">{selectedRunway.lengthM.toLocaleString()} m</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Width</span>
              <span className="text-slate-200">{selectedRunway.widthM} m</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">ILS</span>
              <span className={selectedRunway.ilsAvailable ? 'text-emerald-300' : 'text-slate-500'}>
                {selectedRunway.ilsAvailable ? 'Available' : 'Not available'}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Current aircraft</span>
              <span className="font-mono text-cyan-200">
                {selectedRunway.currentAircraft || selectedRunwayFlights.find((f) => f.status === 'taxiing' || f.status === 'approaching')?.flightNumber || 'None'}
              </span>
            </div>
            <div className="border-t border-slate-700 pt-2 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
              Upcoming movements
            </div>
            {selectedRunwayFlights.length
              ? selectedRunwayFlights.map((f) => (
                <div key={f.id} className="flex justify-between text-slate-300">
                  <span>{f.flightNumber} · {f.movementType}</span>
                  <span>{formatTime(f.estimatedTime)}</span>
                </div>
              ))
              : <div className="text-slate-500">No scheduled movements</div>
            }
          </div>
        </div>
      )}

      {/* Three.js Canvas — dark background, NO light sky color */}
      <Canvas
        shadows
        dpr={[1, 1.65]}
        camera={{ position: viewMode === 'top-down' ? [0, 155, 0.1] : [0, 82, 116], fov: 42, near: 0.1, far: 600 }}
        gl={{ antialias: true, alpha: false, powerPreference: 'high-performance' }}
        style={{ background: bgColor }}
      >
        <Suspense fallback={<Html center><div className="rounded bg-slate-900/90 px-3 py-2 text-sm text-cyan-200">Preparing airport scene…</div></Html>}>
          {/* Stars visible at dusk/night */}
          <Stars radius={200} depth={60} count={nightMode ? 5000 : 2000} factor={4} fade />

          <AirportScene
            airport={selectedAirport}
            selectedFlightId={selectedFlightId}
            onSelectFlight={selectFlight}
            selectedRunwayId={selectedRunwayId}
            onSelectRunway={selectRunway}
            layerVisibility={layerVisibility}
            aircraftData={aircraftData}
            nightMode={nightMode}
          />

          <OrbitControls
            ref={controlsRef}
            enablePan enableZoom enableRotate
            minDistance={18} maxDistance={220}
            maxPolarAngle={viewMode === 'top-down' ? 0.02 : Math.PI / 2.05}
            target={[0, 0, 0]}
            makeDefault
          />
        </Suspense>
      </Canvas>
    </div>
  );
};

export default AirportViewer3D;

