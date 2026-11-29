import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity, AlertTriangle, ArrowDownLeft, ArrowUpRight, Check, CheckCircle2,
  Clock3, Edit2, Gauge, Layers, MapPin, Plane, Plus, Search, ShieldCheck,
  TowerControl, X,
} from 'lucide-react';
import TopBar from '../../components/layout/TopBar';
import AirportViewer3D from '../../components/3d/AirportViewer3D';
import AirlineLogo from '../../components/ui/AirlineLogo';
import { AIRPORTS } from '../../data/airports';
import { AIRLINES } from '../../data/airlines';
import { DEMO_FLIGHTS } from '../../data/flights';
import { formatTime } from '../../services/dataService';
import { useApp } from '../../hooks/useAppContext';
import type { Airport, Flight, Runway, RunwayStatus } from '../../types';

const RUNWAY_STATUSES: RunwayStatus[] = ['available', 'occupied', 'closed', 'maintenance'];
const STATUS_LABEL: Record<RunwayStatus, string> = { available: 'Available', occupied: 'Occupied', closed: 'Closed', maintenance: 'Maintenance' };
type RunwayDraft = Pick<Runway, 'identifier' | 'primaryEnd' | 'secondaryEnd' | 'lengthM' | 'widthM' | 'surface' | 'heading' | 'ilsAvailable' | 'lighting'>;
const EMPTY_DRAFT: RunwayDraft = { identifier: '', primaryEnd: '', secondaryEnd: '', lengthM: 3000, widthM: 45, surface: 'Asphalt', heading: 90, ilsAvailable: true, lighting: true };

const runwayUtilization = (runway: Runway, movements: Flight[]) => {
  if (runway.status === 'closed' || runway.status === 'maintenance') return 0;
  const base = runway.status === 'occupied' ? 81 : 68;
  return Math.min(96, base + Math.min(12, movements.length * 3));
};

const RunwaysPage: React.FC = () => {
  const { selectedAirport, setSelectedAirport, setViewMode } = useApp();
  const [airportData, setAirportData] = useState<Airport[]>(AIRPORTS);
  const [airportFilter, setAirportFilter] = useState(selectedAirport.id);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<RunwayStatus | 'all'>('all');
  const [selectedRunwayId, setSelectedRunwayId] = useState<string | null>(null);
  const [editingStatus, setEditingStatus] = useState<Record<string, RunwayStatus>>({});
  const [movementFilter, setMovementFilter] = useState<'all' | 'arrival' | 'departure'>('all');
  const [showForm, setShowForm] = useState(false);
  const [editingRunwayId, setEditingRunwayId] = useState<string | null>(null);
  const [draft, setDraft] = useState<RunwayDraft>(EMPTY_DRAFT);

  useEffect(() => { setAirportFilter(selectedAirport.id); }, [selectedAirport.id]);
  const airport = airportData.find((item) => item.id === airportFilter) || selectedAirport;
  useEffect(() => { setSelectedRunwayId(airport.runways[0]?.id || null); }, [airport.id]);
  const getStatus = (runway: Runway) => editingStatus[runway.id] || runway.status;
  const filteredRunways = useMemo(() => airport.runways.filter((runway) => {
    const query = search.trim().toLowerCase();
    return (!query || runway.identifier.toLowerCase().includes(query) || runway.primaryEnd.toLowerCase().includes(query) || runway.secondaryEnd.toLowerCase().includes(query)) && (statusFilter === 'all' || getStatus(runway) === statusFilter);
  }), [airport, search, statusFilter, editingStatus]);
  const selectedRunway = airport.runways.find((runway) => runway.id === selectedRunwayId) || filteredRunways[0] || airport.runways[0] || null;
  const selectedStatus = selectedRunway ? getStatus(selectedRunway) : 'available';
  const airportFlights = useMemo(() => DEMO_FLIGHTS.filter((flight) => flight.origin === airport.iata || flight.destination === airport.iata), [airport.iata]);
  const runwayFlights = useMemo(() => selectedRunway ? airportFlights.filter((flight) => flight.runwayId === selectedRunway.id) : [], [airportFlights, selectedRunway]);
  const movements = runwayFlights.length ? runwayFlights : airportFlights;
  const nextMovement = [...movements].sort((a, b) => a.scheduledTime.localeCompare(b.scheduledTime))[0];
  const utilization = selectedRunway ? runwayUtilization({ ...selectedRunway, status: selectedStatus }, runwayFlights) : 0;
  const stats = [
    { label: 'Total Runways', value: airport.runways.length, icon: Gauge, tone: 'cyan', note: `${airport.iata} airport` },
    { label: 'Available', value: airport.runways.filter((runway) => getStatus(runway) === 'available').length, icon: CheckCircle2, tone: 'green', note: 'Ready for operations' },
    { label: 'Occupied', value: airport.runways.filter((runway) => getStatus(runway) === 'occupied').length, icon: Plane, tone: 'amber', note: 'In active use' },
    { label: 'Closed / Restricted', value: airport.runways.filter((runway) => getStatus(runway) === 'closed' || getStatus(runway) === 'maintenance').length, icon: AlertTriangle, tone: 'rose', note: 'Unavailable runways' },
    { label: 'Next Movement', value: nextMovement ? formatTime(nextMovement.scheduledTime) : '—', icon: Clock3, tone: 'purple', note: nextMovement?.flightNumber || 'No scheduled movement' },
    { label: 'Runway Utilization', value: `${utilization}%`, icon: Activity, tone: 'teal', note: 'Selected runway · demo estimate' },
  ];

  const selectAirport = (id: string) => {
    setAirportFilter(id);
    const nextAirport = airportData.find((item) => item.id === id);
    if (nextAirport) setSelectedAirport(nextAirport);
  };
  const changeStatus = (status: RunwayStatus) => {
    if (!selectedRunway) return;
    setEditingStatus((current) => ({ ...current, [selectedRunway.id]: status }));
    setAirportData((current) => current.map((item) => item.id === airport.id ? { ...item, runways: item.runways.map((runway) => runway.id === selectedRunway.id ? { ...runway, status } : runway) } : item));
    const updated = { ...airport, runways: airport.runways.map((runway) => runway.id === selectedRunway.id ? { ...runway, status } : runway) };
    setSelectedAirport(updated);
  };
  const openAdd = () => { setEditingRunwayId(null); setDraft(EMPTY_DRAFT); setShowForm(true); };
  const openEdit = () => {
    if (!selectedRunway) return;
    setEditingRunwayId(selectedRunway.id);
    setDraft({ identifier: selectedRunway.identifier, primaryEnd: selectedRunway.primaryEnd, secondaryEnd: selectedRunway.secondaryEnd, lengthM: selectedRunway.lengthM, widthM: selectedRunway.widthM, surface: selectedRunway.surface, heading: selectedRunway.heading, ilsAvailable: selectedRunway.ilsAvailable, lighting: selectedRunway.lighting });
    setShowForm(true);
  };
  const saveRunway = (event: React.FormEvent) => {
    event.preventDefault();
    const runway: Runway = {
      id: editingRunwayId || `${airport.id}-rwy-${Date.now()}`,
      ...draft,
      identifier: draft.identifier.trim().toUpperCase(),
      primaryEnd: draft.primaryEnd.trim().toUpperCase(),
      secondaryEnd: draft.secondaryEnd.trim().toUpperCase(),
      status: editingRunwayId ? getStatus(selectedRunway!) : 'available',
    };
    const runways = editingRunwayId ? airport.runways.map((item) => item.id === editingRunwayId ? { ...item, ...runway } : item) : [...airport.runways, runway];
    const updated = { ...airport, runways };
    setAirportData((current) => current.map((item) => item.id === airport.id ? updated : item));
    setSelectedAirport(updated);
    setSelectedRunwayId(runway.id);
    setShowForm(false);
  };
  const setIn3d = () => setViewMode('3d');
  const filteredMovements = movements.filter((flight) => movementFilter === 'all' || flight.movementType === movementFilter);
  const timelineMovements = movements.slice(0, 6);
  const timelineStart = 16 * 60;
  const timelineSpan = 6 * 60;

  return <div className="flex min-h-0 flex-1 flex-col overflow-hidden bg-[#050d1d]">
    <TopBar title="Runway Management" subtitle="Runway status and operations" />
    <main className="runway-management-page">
      <header className="runway-page-title"><div><h1>Runway Management</h1><p>Monitor, control and manage airport runways, their status and operations</p></div><div className="runway-page-actions">
        <select aria-label="Select airport" value={airportFilter} onChange={(event) => selectAirport(event.target.value)}>{airportData.map((item) => <option key={item.id} value={item.id}>{item.iata} · {item.city}</option>)}</select>
        <button className="runway-action secondary" onClick={setIn3d}><Layers size={15} /> View in 3D</button>
        <button className="runway-action primary" onClick={openAdd}><Plus size={16} /> Add Runway</button>
        <button className="runway-action secondary" onClick={openEdit} disabled={!selectedRunway}><Edit2 size={14} /> Edit Runway</button>
        <button className="runway-action secondary" onClick={() => document.querySelector('.runway-status-controls')?.scrollIntoView({ behavior: 'smooth', block: 'center' })} disabled={!selectedRunway}><Activity size={15} /> Change Status</button>
      </div></header>

      <section className="runway-management-stats" aria-label="Runway statistics">{stats.map(({ label, value, icon: Icon, tone, note }) => <article key={label} className="runway-management-stat"><span className={`runway-stat-icon ${tone}`}><Icon size={21} strokeWidth={2.2} /></span><span className="runway-stat-copy"><small>{label}</small><strong>{value}</strong><em>{note}</em></span></article>)}</section>

      <section className="runway-scene-grid">
        <article className="runway-list-panel"><header><div><h2>Runways – {airport.iata} ({airport.runways.length})</h2><small>Select a runway to view its operational details</small></div><span className="runway-filter-icon"><Search size={14} /></span></header>
          <div className="runway-list-filters"><label><Search size={13} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search runway" /></label><select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value as RunwayStatus | 'all')}><option value="all">All Status</option>{RUNWAY_STATUSES.map((status) => <option key={status} value={status}>{STATUS_LABEL[status]}</option>)}</select></div>
          <div className="runway-list-items">{filteredRunways.map((runway, index) => <button key={runway.id} className={`runway-list-item ${selectedRunway?.id === runway.id ? 'selected' : ''} status-${getStatus(runway)}`} onClick={() => setSelectedRunwayId(runway.id)}>
            <span className="runway-list-icon"><span>╱╲</span></span><span className="runway-list-copy"><strong><i>R{airport.runways.indexOf(runway) + 1}</i>{runway.identifier.replace('/', ' / ')}</strong><small>Length: {runway.lengthM.toLocaleString()} m <b>·</b> Width: {runway.widthM} m</small></span><span className={`runway-status-pill ${getStatus(runway)}`}>{STATUS_LABEL[getStatus(runway)]}</span>
          </button>)}{filteredRunways.length === 0 && <div className="runway-list-empty">No runways match these filters.</div>}</div>
        </article>
        <div className="runway-scene-panel"><AirportViewer3D selectedRunwayId={selectedRunwayId} onRunwaySelect={setSelectedRunwayId} /></div>
      </section>

      {selectedRunway ? <section className="runway-details-grid">
        <article className="runway-details-panel"><header><h2>Runway R{airport.runways.indexOf(selectedRunway) + 1} – Details</h2></header><div className="runway-details-content">
          <span className={`runway-status-large ${selectedStatus}`}><Check size={15} />{STATUS_LABEL[selectedStatus]}</span>
          <DetailRow icon={<MapPin size={13} />} label="Designation" value={selectedRunway.identifier} /><DetailRow icon={<Gauge size={13} />} label="Length" value={`${selectedRunway.lengthM.toLocaleString()} m`} /><DetailRow icon={<Activity size={13} />} label="Width" value={`${selectedRunway.widthM} m`} /><DetailRow icon={<Layers size={13} />} label="Surface" value={selectedRunway.surface} /><DetailRow icon={<TowerControl size={13} />} label="Elevation" value={`${airport.elevation.toLocaleString()} ft MSL`} /><DetailRow icon={<Activity size={13} />} label="Lighting" value={selectedRunway.lighting ? 'High intensity' : 'Unavailable'} /><DetailRow icon={<ShieldCheck size={13} />} label="ILS" value={selectedRunway.ilsAvailable ? 'Available' : 'Unavailable'} /><DetailRow icon={<Plane size={13} />} label="Current Aircraft" value={selectedRunway.currentAircraft || '—'} /><DetailRow icon={<Clock3 size={13} />} label="Next Movement" value={nextMovement ? `${nextMovement.flightNumber} · ${formatTime(nextMovement.scheduledTime)}` : '—'} />
          <div className="runway-status-controls"><small>Change operational status</small><div>{RUNWAY_STATUSES.map((status) => <button key={status} onClick={() => changeStatus(status)} className={status === selectedStatus ? `active ${status}` : ''}>{STATUS_LABEL[status]}</button>)}</div></div>
          <button className="runway-show-scene" onClick={setIn3d}><MapPin size={15} /> Show on 3D Scene</button>
        </div></article>

        <div className="runway-operations-column">
          <article className="runway-timeline-panel"><header><h2>Runway Activity Timeline – R{airport.runways.indexOf(selectedRunway) + 1} <small>(Today · demo)</small></h2><span>16:00 — 22:00</span></header><div className="runway-timeline"><div className="runway-timeline-now" style={{ left: '57%' }}><b>Operations</b><i /></div><div className="runway-timeline-track">{timelineMovements.map((flight) => { const date = new Date(flight.scheduledTime); const minute = date.getHours() * 60 + date.getMinutes(); const left = Math.max(0, Math.min(96, (minute - timelineStart) / timelineSpan * 100)); const isArrival = flight.movementType === 'arrival'; return <span key={flight.id} className={`timeline-event ${isArrival ? 'arrival' : 'departure'}`} style={{ left: `${left}%` }} title={`${flight.flightNumber} · ${formatTime(flight.scheduledTime)}`} />; })}</div><div className="runway-timeline-hours">{['16:00', '17:00', '18:00', '19:00', '20:00', '21:00', '22:00'].map((hour) => <span key={hour}>{hour}</span>)}</div></div><footer><span><i className="available" />Available</span><span><i className="occupied" />Occupied</span><span><i className="scheduled" />Scheduled</span><span className="timeline-note">{runwayFlights.length ? `${runwayFlights.length} assigned movements` : 'Airport demo schedule · runway assignment unavailable'}</span></footer></article>

          <article className="runway-movements-panel"><header><div><h2>Scheduled Movements – {selectedRunway.identifier}</h2><small>{runwayFlights.length ? 'Assigned to this runway' : 'Airport sample schedule; runway links not supplied'}</small></div><nav>{(['all', 'arrival', 'departure'] as const).map((filter) => <button key={filter} className={movementFilter === filter ? 'active' : ''} onClick={() => setMovementFilter(filter)}>{filter === 'all' ? `All (${movements.length})` : filter === 'arrival' ? `Arrivals (${movements.filter((flight) => flight.movementType === 'arrival').length})` : `Departures (${movements.filter((flight) => flight.movementType === 'departure').length})`}</button>)}</nav></header><div className="runway-movements-scroll"><table><thead><tr><th>Time</th><th>Flight No.</th><th>Airline</th><th>Operation</th><th>Route</th><th>Aircraft</th><th>Status</th></tr></thead><tbody>{filteredMovements.slice(0, 5).map((flight) => { const airline = AIRLINES.find((item) => item.id === flight.airlineId); return <tr key={flight.id}><td>{formatTime(flight.scheduledTime)}</td><td><strong>{flight.flightNumber}</strong></td><td><span className="runway-airline-cell"><AirlineLogo airlineId={airline?.id} alt={airline?.name || 'Airline'} />{airline?.name || 'Unknown'}</span></td><td><span className={`runway-operation ${flight.movementType}`}>{flight.movementType}</span></td><td>{flight.origin} → {flight.destination}</td><td>{flight.aircraftType.replace('Airbus ', '').replace('Boeing ', '')}</td><td><span className={`runway-flight-status ${flight.status}`}>{flight.status.replace('-', ' ')}</span></td></tr>; })}</tbody></table>{filteredMovements.length === 0 && <div className="runway-list-empty">No movements available for the selected filter.</div>}</div></article>
        </div>

        <article className="runway-utilization-panel"><header><h2>Runway Utilization</h2><small>Demo estimate</small></header><div className="runway-utilization-content"><div className="runway-donut" style={{ background: `conic-gradient(#10d883 ${utilization}%, #233a5e ${utilization}% 100%)` }}><span>{utilization}%</span></div><div className="runway-utilization-legend"><div><i className="operational" />Operational<strong>{utilization}%</strong></div><div><i className="occupied" />Occupied<strong>{selectedStatus === 'occupied' ? '100%' : '—'}</strong></div><div><i className="scheduled" />Scheduled<strong>{runwayFlights.length ? `${Math.min(12, runwayFlights.length * 3)}%` : '—'}</strong></div><div><i className="maintenance" />Maintenance<strong>{selectedStatus === 'maintenance' ? '100%' : '0%'}</strong></div></div></div><p>Calculated from runway state and available demo movements.</p></article>
      </section> : <div className="runway-no-selection"><Layers size={28} />No runway selected.</div>}
      <div className="runway-demo-note"><span>DEMO DATA</span>Runway status updates are local to this session. Flight runway assignments are shown where available.</div>
    </main>

    {showForm && <div className="runway-modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setShowForm(false); }}><form className="runway-modal" onSubmit={saveRunway}><header><div><strong>{editingRunwayId ? 'Edit Runway' : 'Add Runway'}</strong><small>{airport.iata} · runway configuration</small></div><button type="button" onClick={() => setShowForm(false)} aria-label="Close"><X size={17} /></button></header><div className="runway-form-grid"><label>Identifier<input required placeholder="09/27" value={draft.identifier} onChange={(event) => setDraft((current) => ({ ...current, identifier: event.target.value }))} /></label><label>Primary end<input required placeholder="09" value={draft.primaryEnd} onChange={(event) => setDraft((current) => ({ ...current, primaryEnd: event.target.value }))} /></label><label>Secondary end<input required placeholder="27" value={draft.secondaryEnd} onChange={(event) => setDraft((current) => ({ ...current, secondaryEnd: event.target.value }))} /></label><label>Length (m)<input required min={500} type="number" value={draft.lengthM} onChange={(event) => setDraft((current) => ({ ...current, lengthM: Number(event.target.value) }))} /></label><label>Width (m)<input required min={15} type="number" value={draft.widthM} onChange={(event) => setDraft((current) => ({ ...current, widthM: Number(event.target.value) }))} /></label><label>Heading<input required min={0} max={360} type="number" value={draft.heading} onChange={(event) => setDraft((current) => ({ ...current, heading: Number(event.target.value) }))} /></label><label>Surface<select value={draft.surface} onChange={(event) => setDraft((current) => ({ ...current, surface: event.target.value }))}><option>Asphalt</option><option>Concrete</option><option>Grooved Asphalt</option></select></label><label className="runway-check-field"><input type="checkbox" checked={draft.ilsAvailable} onChange={(event) => setDraft((current) => ({ ...current, ilsAvailable: event.target.checked }))} /> ILS equipped</label><label className="runway-check-field"><input type="checkbox" checked={draft.lighting} onChange={(event) => setDraft((current) => ({ ...current, lighting: event.target.checked }))} /> Runway lighting</label></div><footer><button type="button" onClick={() => setShowForm(false)}>Cancel</button><button type="submit" className="save">{editingRunwayId ? 'Save changes' : 'Add runway'}</button></footer></form></div>}
  </div>;
};

const DetailRow: React.FC<{ icon: React.ReactNode; label: string; value: React.ReactNode }> = ({ icon, label, value }) => <div className="runway-detail-row"><span>{icon}</span><label>{label}</label><b>{value}</b></div>;

export default RunwaysPage;
