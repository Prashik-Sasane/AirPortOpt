import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowDownLeft, ArrowUpRight, CalendarDays, Check, ChevronLeft, ChevronRight,
  Clock3, Download, List, Plane, Plus, RotateCcw, Search, X,
} from 'lucide-react';
import TopBar from '../../components/layout/TopBar';
import AirlineLogo from '../../components/ui/AirlineLogo';
import { DEMO_FLIGHTS } from '../../data/flights';
import { AIRLINES } from '../../data/airlines';
import { AIRPORTS } from '../../data/airports';
import { formatTime, getStatusBadge } from '../../services/dataService';
import { useApp } from '../../hooks/useAppContext';
import type { Flight, FlightStatus } from '../../types';

const AXIS_START = 16 * 60;
const AXIS_END = 24 * 60;
const FLIGHT_STATUSES: FlightStatus[] = ['scheduled', 'boarding', 'departed', 'en-route', 'approaching', 'landed', 'taxiing', 'delayed', 'cancelled', 'diverted'];
type ScheduleView = 'timeline' | 'daily' | 'weekly';
type ScheduleDraft = { flightNumber: string; airlineId: string; origin: string; destination: string; aircraftType: string; movementType: 'arrival' | 'departure'; time: string; runwayId: string; status: FlightStatus };

const SchedulePage: React.FC = () => {
  const { selectedAirport, setSelectedAirport, selectedFlightId, setSelectedFlightId } = useApp();
  const [localFlights, setLocalFlights] = useState<Flight[]>(DEMO_FLIGHTS);
  const [view, setView] = useState<ScheduleView>('timeline');
  const [dateOffset, setDateOffset] = useState(0);
  const [airportFilter, setAirportFilter] = useState(selectedAirport.id);
  const [typeFilter, setTypeFilter] = useState<'all' | 'arrival' | 'departure'>('all');
  const [runwayFilter, setRunwayFilter] = useState('all');
  const [airlineFilter, setAirlineFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [draft, setDraft] = useState<ScheduleDraft>({ flightNumber: '', airlineId: '6e', origin: selectedAirport.iata, destination: 'DEL', aircraftType: 'Airbus A320', movementType: 'departure', time: '18:30', runwayId: '', status: 'scheduled' });

  useEffect(() => { setAirportFilter(selectedAirport.id); }, [selectedAirport.id]);
  const airport = AIRPORTS.find((item) => item.id === airportFilter) || selectedAirport;
  const displayDate = new Date();
  displayDate.setDate(displayDate.getDate() + dateOffset);
  const dateValue = `${displayDate.getFullYear()}-${String(displayDate.getMonth() + 1).padStart(2, '0')}-${String(displayDate.getDate()).padStart(2, '0')}`;
  const dateLabel = displayDate.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

  const airportFlights = useMemo(() => localFlights.filter((flight) => flight.origin === airport.iata || flight.destination === airport.iata), [localFlights, airport.iata]);
  const flights = useMemo(() => airportFlights
    .filter((flight) => typeFilter === 'all' || flight.movementType === typeFilter)
    .filter((flight) => runwayFilter === 'all' || flight.runwayId === runwayFilter)
    .filter((flight) => airlineFilter === 'all' || flight.airlineId === airlineFilter)
    .filter((flight) => { const query = search.trim().toLowerCase(); return !query || [flight.flightNumber, flight.origin, flight.destination, AIRLINES.find((item) => item.id === flight.airlineId)?.name || ''].some((value) => value.toLowerCase().includes(query)); })
    .sort((a, b) => a.scheduledTime.localeCompare(b.scheduledTime)), [airportFlights, typeFilter, runwayFilter, airlineFilter, search]);
  const selectedFlight = flights.find((flight) => flight.id === selectedFlightId) || airportFlights.find((flight) => flight.id === selectedFlightId) || airportFlights[0] || null;
  const arrivals = airportFlights.filter((flight) => flight.movementType === 'arrival').length;
  const departures = airportFlights.length - arrivals;
  const delayed = airportFlights.filter((flight) => flight.delayMinutes > 0).length;
  const onTime = airportFlights.length ? Math.round(airportFlights.filter((flight) => flight.delayMinutes === 0 && flight.status !== 'cancelled').length / airportFlights.length * 100) : 0;
  const activeRunways = airport.runways.filter((runway) => runway.status === 'available' || runway.status === 'occupied').length;
  const stats = [
    { label: 'Total Flights', value: airportFlights.length, icon: Plane, tone: 'blue', note: 'Current sample schedule' },
    { label: 'Arrivals', value: arrivals, icon: ArrowDownLeft, tone: 'green', note: 'Inbound movements' },
    { label: 'Departures', value: departures, icon: ArrowUpRight, tone: 'amber', note: 'Outbound movements' },
    { label: 'Delayed', value: `${delayed}${airportFlights.length ? ` (${Math.round(delayed / airportFlights.length * 100)}%)` : ''}`, icon: Clock3, tone: 'rose', note: 'Schedule variance' },
    { label: 'Runways Active', value: `${activeRunways} / ${airport.runways.length}`, icon: ScheduleRunwayIcon, tone: 'teal', note: 'Available or occupied' },
    { label: 'On-Time', value: `${onTime}%`, icon: Check, tone: 'purple', note: 'Based on demo schedule' },
  ];
  const selectedAirline = selectedFlight ? AIRLINES.find((item) => item.id === selectedFlight.airlineId) : undefined;
  const progressSteps = ['Scheduled', 'Boarding', 'Taxiing', 'Takeoff', 'En Route'];
  const progressFor: Record<string, number> = { scheduled: 0, boarding: 1, taxiing: 2, departed: 3, 'en-route': 4, approaching: 4, landed: 4, delayed: 0, cancelled: 0, diverted: 4 };
  const activeProgress = selectedFlight ? (progressFor[selectedFlight.status] ?? 0) : 0;

  const selectAirport = (id: string) => {
    setAirportFilter(id);
    const next = AIRPORTS.find((item) => item.id === id);
    if (next) { setSelectedAirport(next); setDraft((current) => ({ ...current, origin: next.iata })); }
    setRunwayFilter('all');
  };
  const resetFilters = () => { setTypeFilter('all'); setRunwayFilter('all'); setAirlineFilter('all'); setSearch(''); setDateOffset(0); };
  const exportSchedule = () => {
    const rows = ['Flight,Airline,Origin,Destination,Operation,Scheduled,Runway,Status', ...flights.map((flight) => [flight.flightNumber, flight.airlineId, flight.origin, flight.destination, flight.movementType, formatTime(flight.scheduledTime), flight.runwayId || '', flight.status].map((value) => `"${String(value).replace(/"/g, '""')}"`).join(','))];
    const link = document.createElement('a'); link.href = URL.createObjectURL(new Blob([rows.join('\n')], { type: 'text/csv' })); link.download = `${airport.iata.toLowerCase()}-flight-schedule.csv`; link.click(); URL.revokeObjectURL(link.href);
  };
  const addSchedule = (event: React.FormEvent) => {
    event.preventDefault();
    const scheduled = new Date(`${dateValue}T${draft.time}:00`).toISOString();
    const flight: Flight = { id: `schedule-${Date.now()}`, flightNumber: draft.flightNumber.trim().toUpperCase(), airlineId: draft.airlineId, aircraftId: `schedule-aircraft-${Date.now()}`, origin: draft.origin.trim().toUpperCase(), destination: draft.destination.trim().toUpperCase(), originCity: AIRPORTS.find((item) => item.iata === draft.origin.toUpperCase())?.city || draft.origin, destinationCity: AIRPORTS.find((item) => item.iata === draft.destination.toUpperCase())?.city || draft.destination, aircraftType: draft.aircraftType, movementType: draft.movementType, scheduledTime: scheduled, estimatedTime: scheduled, runwayId: draft.runwayId || undefined, status: draft.status, delayMinutes: 0 };
    setLocalFlights((current) => [...current, flight]);
    setSelectedFlightId(flight.id);
    setShowForm(false);
    setDraft((current) => ({ ...current, flightNumber: '' }));
  };

  const axisLabels = Array.from({ length: 15 }, (_, index) => 17 * 60 + index * 30).filter((minute) => minute <= 22 * 60);
  const axisPercent = (iso: string) => Math.max(0, Math.min(96, ((new Date(iso).getHours() * 60 + new Date(iso).getMinutes() - AXIS_START) / (AXIS_END - AXIS_START)) * 100));
  const flightDuration = (flight: Flight) => {
    const start = new Date(flight.scheduledTime).getTime();
    const end = new Date(flight.estimatedTime).getTime();
    const minutes = Math.max(35, Math.round((end - start) / 60000) || 0);
    return Math.max(5, Math.min(16, minutes / (AXIS_END - AXIS_START) * 100));
  };
  const displayedRunways = airport.runways.filter((runway) => runwayFilter === 'all' || runway.id === runwayFilter);
  const weekStart = new Date(displayDate); weekStart.setDate(displayDate.getDate() - ((displayDate.getDay() + 6) % 7));
  const weekDays = Array.from({ length: 7 }, (_, index) => { const day = new Date(weekStart); day.setDate(weekStart.getDate() + index); return day; });

  return <div className="flex min-h-0 flex-1 flex-col overflow-hidden bg-[#050d1d]">
    <TopBar title="Flight Schedule" subtitle="Daily operations timeline" />
    <main className="schedule-management-page">
      <header className="schedule-page-title"><div><h1>Flight Schedule</h1><p>Plan, view and manage flight operations, runway assignments and timelines</p></div><div className="schedule-page-actions">
        <nav>{([{ id: 'timeline', label: 'Timeline View', icon: ScheduleRunwayIcon }, { id: 'daily', label: 'Daily Schedule', icon: List }, { id: 'weekly', label: 'Weekly Schedule', icon: CalendarDays }] as const).map(({ id, label, icon: Icon }) => <button key={id} className={view === id ? 'active' : ''} onClick={() => setView(id)}><Icon size={14} />{label}</button>)}</nav>
        <button className="schedule-action secondary" onClick={exportSchedule}><Download size={14} /> Export</button><button className="schedule-action primary" onClick={() => setShowForm(true)}><Plus size={16} /> Add Schedule</button>
      </div></header>

      <section className="schedule-management-stats" aria-label="Schedule statistics">{stats.map(({ label, value, icon: Icon, tone, note }) => <article key={label} className="schedule-stat-card"><span className={`schedule-stat-icon ${tone}`}><Icon size={21} /></span><span><small>{label}</small><strong>{value}</strong><em>{note}</em></span></article>)}</section>

      <section className="schedule-filter-bar">
        <label className="schedule-filter-select"><Plane size={14} /><select aria-label="Airport" value={airportFilter} onChange={(event) => selectAirport(event.target.value)}>{AIRPORTS.map((item) => <option key={item.id} value={item.id}>Airport: {item.iata}</option>)}</select></label>
        <div className="schedule-date-control"><button onClick={() => setDateOffset((value) => value - 1)} aria-label="Previous date"><ChevronLeft size={14} /></button><CalendarDays size={14} /><input type="date" value={dateValue} onChange={(event) => { if (event.target.value) { const selected = new Date(`${event.target.value}T12:00:00`); const today = new Date(); today.setHours(12, 0, 0, 0); setDateOffset(Math.round((selected.getTime() - today.getTime()) / 86400000)); } }} /><button onClick={() => setDateOffset((value) => value + 1)} aria-label="Next date"><ChevronRight size={14} /></button></div>
        <select aria-label="Runway" value={runwayFilter} onChange={(event) => setRunwayFilter(event.target.value)}><option value="all">Runway: All</option>{airport.runways.map((runway) => <option key={runway.id} value={runway.id}>{runway.identifier}</option>)}</select>
        <select aria-label="Operation" value={typeFilter} onChange={(event) => setTypeFilter(event.target.value as typeof typeFilter)}><option value="all">Operation: All</option><option value="arrival">Arrivals</option><option value="departure">Departures</option></select>
        <select aria-label="Airline" value={airlineFilter} onChange={(event) => setAirlineFilter(event.target.value)}><option value="all">Airline: All</option>{AIRLINES.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select>
        <label className="schedule-search"><Search size={14} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search flight (e.g. 6E-234)…" /></label>
        <button className="schedule-reset" onClick={resetFilters}><RotateCcw size={13} /> Reset</button>
      </section>

      <section className="schedule-content-grid">
        <div className="schedule-main-column">
          {view === 'timeline' && <article className="schedule-timeline-card"><header><h2><ScheduleRunwayIcon size={16} /> Runway Schedule Timeline – {airport.iata}</h2><div className="schedule-legend"><span><i className="arrival" />Arrival</span><span><i className="departure" />Departure</span><span><i className="taxiing" />Taxiing</span><span><i className="turnaround" />Turnaround</span><span><i className="maintenance" />Maintenance</span></div></header>
            <div className="schedule-timeline-scroll"><div className="schedule-timeline-inner">
              <div className="schedule-axis-row"><strong>Runway</strong><div>{axisLabels.map((minute) => <span key={minute} style={{ left: `${(minute - AXIS_START) / (AXIS_END - AXIS_START) * 100}%` }}>{`${String(Math.floor(minute / 60)).padStart(2, '0')}:${minute % 60 ? '30' : '00'}`}</span>)}</div></div>
              {displayedRunways.map((runway, index) => { const runwayFlights = flights.filter((flight) => flight.runwayId === runway.id); return <div className="schedule-runway-row" key={runway.id}><div className="schedule-runway-label"><b>R{index + 1}</b><span>{runway.identifier}</span></div><div className="schedule-lane">{axisLabels.map((minute) => <i className="schedule-grid-line" key={minute} style={{ left: `${(minute - AXIS_START) / (AXIS_END - AXIS_START) * 100}%` }} />)}{runwayFlights.map((flight) => <button key={flight.id} className={`schedule-flight-block ${flight.movementType} ${flight.id === selectedFlightId ? 'selected' : ''}`} style={{ left: `${axisPercent(flight.scheduledTime)}%`, width: `${flightDuration(flight)}%` }} onClick={() => setSelectedFlightId(flight.id)} title={`${flight.flightNumber} · ${formatTime(flight.scheduledTime)} · ${flight.status}`}><Plane size={12} /><strong>{flight.flightNumber}</strong><small>{formatTime(flight.scheduledTime)} – {formatTime(flight.estimatedTime)}</small></button>)}{runwayFlights.length === 0 && <small className="schedule-no-movements">No assigned movements in the sample data</small>}</div></div>; })}
              {flights.filter((flight) => !flight.runwayId).length > 0 && <div className="schedule-runway-row"><div className="schedule-runway-label unassigned"><b>—</b><span>Unassigned</span></div><div className="schedule-lane">{axisLabels.map((minute) => <i className="schedule-grid-line" key={minute} style={{ left: `${(minute - AXIS_START) / (AXIS_END - AXIS_START) * 100}%` }} />)}{flights.filter((flight) => !flight.runwayId).map((flight) => <button key={flight.id} className={`schedule-flight-block unassigned ${flight.id === selectedFlightId ? 'selected' : ''}`} style={{ left: `${axisPercent(flight.scheduledTime)}%`, width: `${flightDuration(flight)}%` }} onClick={() => setSelectedFlightId(flight.id)}><Plane size={12} /><strong>{flight.flightNumber}</strong><small>{formatTime(flight.scheduledTime)}</small></button>)}</div></div>}
            </div></div><footer><span>Schedule date: {dateLabel}</span><span className="schedule-demo-caption">Sample flight blocks follow their assigned runway when that data is available.</span></footer>
          </article>}

          {view === 'weekly' && <article className="schedule-week-card"><header><div><h2>Weekly Schedule · {airport.iata}</h2><small>Week of {weekStart.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</small></div><span>{flights.length} filtered movements</span></header><div className="schedule-week-grid">{weekDays.map((day) => { const dayFlights = flights.filter((flight) => { const date = new Date(flight.scheduledTime); return date.getFullYear() === day.getFullYear() && date.getMonth() === day.getMonth() && date.getDate() === day.getDate(); }); return <div className={`schedule-week-day ${day.toDateString() === displayDate.toDateString() ? 'today' : ''}`} key={day.toISOString()}><header><small>{day.toLocaleDateString('en-IN', { weekday: 'short' })}</small><strong>{day.getDate()}</strong></header><div>{dayFlights.length ? dayFlights.map((flight) => <button key={flight.id} onClick={() => setSelectedFlightId(flight.id)} className={flight.movementType}><b>{formatTime(flight.scheduledTime)}</b><span>{flight.flightNumber}</span><small>{flight.origin} → {flight.destination}</small></button>) : <p>No sample flights</p>}</div></div>; })}</div></article>}

          <ScheduleTable flights={flights} airport={airport.iata} dateLabel={dateLabel} selectedFlightId={selectedFlightId} onSelect={setSelectedFlightId} compact={view !== 'timeline'} />
        </div>

        <aside className="schedule-flight-detail">{selectedFlight ? <><header><h2>Flight Details</h2><button onClick={() => setSelectedFlightId(null)} aria-label="Clear selection"><X size={16} /></button></header><div className="schedule-detail-content">
          <div className="schedule-detail-airline"><span className="schedule-airline-logo"><AirlineLogo airlineId={selectedAirline?.id} alt={selectedAirline?.name || 'Airline'} /></span><div><strong>{selectedFlight.flightNumber}</strong><small>{selectedAirline?.name || 'Airline'} · {selectedFlight.aircraftType}</small></div><span className={`schedule-detail-operation ${selectedFlight.movementType}`}>{selectedFlight.movementType}</span></div>
          <div className="schedule-detail-route"><div><strong>{selectedFlight.origin}</strong><small>{selectedFlight.originCity}</small></div><span><Plane size={18} /><i /></span><div><strong>{selectedFlight.destination}</strong><small>{selectedFlight.destinationCity}</small></div></div>
          <div className="schedule-detail-rows"><ScheduleDetailRow icon={<CalendarDays size={13} />} label="Scheduled" value={formatTime(selectedFlight.scheduledTime)} /><ScheduleDetailRow icon={<Clock3 size={13} />} label="Estimated" value={formatTime(selectedFlight.estimatedTime)} /><ScheduleDetailRow icon={<Clock3 size={13} />} label="Actual" value={selectedFlight.actualTime ? formatTime(selectedFlight.actualTime) : '—'} /><ScheduleDetailRow icon={<ScheduleRunwayIcon size={13} />} label="Assigned Runway" value={selectedFlight.runwayId ? airport.runways.find((runway) => runway.id === selectedFlight.runwayId)?.identifier || selectedFlight.runwayId : 'Unassigned'} /><ScheduleDetailRow icon={<Plane size={13} />} label="Gate" value={selectedFlight.gate || '—'} /><ScheduleDetailRow icon={<Check size={13} />} label="Status" value={<span className={`schedule-detail-status ${selectedFlight.status}`}>{selectedFlight.status.replace('-', ' ')}</span>} /></div>
          <div className="schedule-progress-card"><strong>Flight Progress</strong><div className="schedule-progress-track">{progressSteps.map((step, index) => <div key={step} className={`schedule-progress-step ${index < activeProgress ? 'complete' : ''} ${index === activeProgress ? 'current' : ''}`}><span>{index < activeProgress ? <Check size={11} /> : null}</span><small>{step}</small></div>)}</div></div>
        </div></> : <div className="schedule-detail-empty"><Plane size={26} /><strong>Select a flight</strong><span>Choose a schedule row or timeline block to view its details.</span></div>}</aside>
      </section>
      <div className="schedule-demo-note"><span>DEMO DATA</span>Flight schedules are illustrative and remain local to this session.</div>
    </main>

    {showForm && <div className="schedule-modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setShowForm(false); }}><form className="schedule-modal" onSubmit={addSchedule}><header><div><strong>Add Schedule</strong><small>{airport.iata} · {dateLabel}</small></div><button type="button" onClick={() => setShowForm(false)} aria-label="Close"><X size={17} /></button></header><div className="schedule-form-grid"><label>Flight number<input required placeholder="6E-234" value={draft.flightNumber} onChange={(event) => setDraft((current) => ({ ...current, flightNumber: event.target.value }))} /></label><label>Airline<select value={draft.airlineId} onChange={(event) => setDraft((current) => ({ ...current, airlineId: event.target.value }))}>{AIRLINES.map((airline) => <option key={airline.id} value={airline.id}>{airline.name}</option>)}</select></label><label>Origin<input required maxLength={3} value={draft.origin} onChange={(event) => setDraft((current) => ({ ...current, origin: event.target.value.toUpperCase() }))} /></label><label>Destination<input required maxLength={3} value={draft.destination} onChange={(event) => setDraft((current) => ({ ...current, destination: event.target.value.toUpperCase() }))} /></label><label>Operation<select value={draft.movementType} onChange={(event) => setDraft((current) => ({ ...current, movementType: event.target.value as 'arrival' | 'departure' }))}><option value="arrival">Arrival</option><option value="departure">Departure</option></select></label><label>Scheduled time<input type="time" required value={draft.time} onChange={(event) => setDraft((current) => ({ ...current, time: event.target.value }))} /></label><label>Aircraft type<input value={draft.aircraftType} onChange={(event) => setDraft((current) => ({ ...current, aircraftType: event.target.value }))} /></label><label>Runway<select value={draft.runwayId} onChange={(event) => setDraft((current) => ({ ...current, runwayId: event.target.value }))}><option value="">Unassigned</option>{airport.runways.map((runway) => <option key={runway.id} value={runway.id}>{runway.identifier}</option>)}</select></label></div><footer><button type="button" onClick={() => setShowForm(false)}>Cancel</button><button type="submit" className="save">Add schedule</button></footer></form></div>}
  </div>;
};

const ScheduleRunwayIcon: React.FC<{ size?: number }> = ({ size = 18 }) => <span className="schedule-runway-glyph" style={{ width: size, height: size }}>╱╲</span>;

const ScheduleTable: React.FC<{ flights: Flight[]; airport: string; dateLabel: string; selectedFlightId: string | null; onSelect: (id: string) => void; compact?: boolean }> = ({ flights, airport, dateLabel, selectedFlightId, onSelect, compact = false }) => <article className={`schedule-table-card ${compact ? 'compact' : ''}`}><header><div><h2>Flight Schedule – {dateLabel} ({airport})</h2><small>{flights.length} scheduled movements</small></div><nav><span>All ({flights.length})</span><span>Arrivals ({flights.filter((flight) => flight.movementType === 'arrival').length})</span><span>Departures ({flights.filter((flight) => flight.movementType === 'departure').length})</span></nav></header><div className="schedule-table-scroll"><table><thead><tr><th>Time</th><th>Flight No.</th><th>Airline</th><th>Route</th><th>Operation</th><th>Aircraft</th><th>Runway</th><th>Status</th></tr></thead><tbody>{flights.map((flight) => { const airline = AIRLINES.find((item) => item.id === flight.airlineId); return <tr key={flight.id} className={selectedFlightId === flight.id ? 'selected' : ''} onClick={() => onSelect(flight.id)}><td>{formatTime(flight.scheduledTime)}</td><td><strong>{flight.flightNumber}</strong></td><td><span className="schedule-table-airline"><span><AirlineLogo airlineId={airline?.id} alt={airline?.name || 'Airline'} /></span>{airline?.name || '—'}</span></td><td>{flight.origin} → {flight.destination}</td><td><span className={`schedule-operation ${flight.movementType}`}>{flight.movementType}</span></td><td>{flight.aircraftType.replace('Airbus ', '').replace('Boeing ', '')}</td><td>{flight.runwayId ? flight.runwayId.split('-').slice(1).join('/').toUpperCase() : '—'}</td><td><span className={`schedule-flight-status ${getStatusBadge(flight.status)}`}>{flight.status.replace('-', ' ')}</span></td></tr>; })}</tbody></table>{flights.length === 0 && <div className="schedule-no-flights">No flights match these filters.</div>}</div><footer><span>Showing {flights.length ? 1 : 0}–{flights.length} of {flights.length} flights</span><div><button disabled>‹</button><button className="active">1</button><button disabled>›</button></div><label>Rows per page <select defaultValue="10"><option>10</option><option>25</option><option>50</option></select></label></footer></article>;

const ScheduleDetailRow: React.FC<{ icon: React.ReactNode; label: string; value: React.ReactNode }> = ({ icon, label, value }) => <div className="schedule-detail-row"><span>{icon}</span><label>{label}</label><b>{value}</b></div>;

export default SchedulePage;
