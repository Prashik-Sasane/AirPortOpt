import React, { Suspense, useMemo, useRef, useState } from 'react';
import { Search, Plus, Edit2, Trash2, Download, Upload, ChevronUp, ChevronDown, ArrowDownLeft, ArrowUpRight, Filter, X, Plane, CalendarDays, Clock3, CheckCircle2, Eye, RotateCcw, MoreVertical, Check, } from 'lucide-react';
import TopBar from '../../components/layout/TopBar';
import { DEMO_FLIGHTS } from '../../data/flights';
import { AIRLINES } from '../../data/airlines';
import { AIRPORTS } from '../../data/airports';
import { formatTime, getStatusBadge } from '../../services/dataService';
import type { Flight, FlightStatus } from '../../types';
import { useApp } from '../../hooks/useAppContext';
import AirlineLogo from '../../components/ui/AirlineLogo';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, useGLTF } from '@react-three/drei';
import * as THREE from 'three';

const STATUS_OPTIONS: FlightStatus[] = ['scheduled','boarding','departed','en-route','approaching','landed','taxiing','delayed','cancelled','diverted'];

const EMPTY_FLIGHT: Partial<Flight> = {
  flightNumber: '', airlineId: '6e', aircraftId: '', origin: 'DEL', destination: 'BOM',
  originCity: 'Delhi', destinationCity: 'Mumbai', movementType: 'departure',
  scheduledTime: new Date().toISOString(), estimatedTime: new Date().toISOString(),
  status: 'scheduled', delayMinutes: 0, aircraftType: 'Airbus A320',
};

type SortKey = 'flightNumber' | 'scheduledTime' | 'status' | 'movementType';

const FlightsPage: React.FC = () => {
  const { selectedFlightId, setSelectedFlightId } = useApp();
  const [search, setSearch] = useState('');
  const [airlineFilter, setAirlineFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState<'all' | 'arrival' | 'departure'>('all');
  const [sortKey, setSortKey] = useState<SortKey>('scheduledTime');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [dateFilter, setDateFilter] = useState('');
  const [checkedFlights, setCheckedFlights] = useState<string[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [editingFlight, setEditingFlight] = useState<Partial<Flight>>(EMPTY_FLIGHT);
  const [localFlights, setLocalFlights] = useState<Flight[]>(DEMO_FLIGHTS);
  const [isEditing, setIsEditing] = useState(false);
  const importRef = useRef<HTMLInputElement>(null);
  const selectedFlight = localFlights.find((flight) => flight.id === selectedFlightId) || null;

  const filtered = useMemo(() => {
    return localFlights
      .filter((f) => {
        const q = search.toLowerCase();
        const matchSearch = !q || f.flightNumber.toLowerCase().includes(q) ||
          f.origin.toLowerCase().includes(q) || f.destination.toLowerCase().includes(q) ||
          (AIRLINES.find((a) => a.id === f.airlineId)?.name.toLowerCase().includes(q) ?? false);
        const matchAirline = airlineFilter === 'all' || f.airlineId === airlineFilter;
        const matchStatus = statusFilter === 'all' || f.status === statusFilter;
        const matchType = typeFilter === 'all' || f.movementType === typeFilter;
        const matchDate = !dateFilter || new Date(f.scheduledTime).toLocaleDateString('en-CA') === dateFilter;
        return matchSearch && matchAirline && matchStatus && matchType && matchDate;
      })
      .sort((a, b) => {
        let cmp = 0;
        if (sortKey === 'flightNumber') cmp = a.flightNumber.localeCompare(b.flightNumber);
        else if (sortKey === 'scheduledTime') cmp = a.scheduledTime.localeCompare(b.scheduledTime);
        else if (sortKey === 'status') cmp = a.status.localeCompare(b.status);
        else if (sortKey === 'movementType') cmp = a.movementType.localeCompare(b.movementType);
        return sortDir === 'asc' ? cmp : -cmp;
      });
  }, [localFlights, search, airlineFilter, statusFilter, typeFilter, dateFilter, sortKey, sortDir]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const paged = filtered.slice((page - 1) * pageSize, page * pageSize);

  const arrivals = localFlights.filter((f) => f.movementType === 'arrival').length;
  const departures = localFlights.filter((f) => f.movementType === 'departure').length;
  const delayed = localFlights.filter((f) => f.delayMinutes > 0).length;
  const scheduledCount = localFlights.filter((f) => f.status === 'scheduled' || f.status === 'boarding').length;
  const onTimeCount = localFlights.filter((f) => f.delayMinutes === 0).length;
  const onTimePercent = localFlights.length ? Math.round(onTimeCount / localFlights.length * 100) : 0;

  const handleSort = (key: SortKey) => {
    if (sortKey === key) setSortDir((d) => d === 'asc' ? 'desc' : 'asc');
    else { setSortKey(key); setSortDir('asc'); }
    setPage(1);
  };

  const SortIcon = ({ k }: { k: SortKey }) =>
    sortKey === k ? (sortDir === 'asc' ? <ChevronUp size={11} /> : <ChevronDown size={11} />) : <ChevronDown size={11} className="opacity-30" />;

  const openAdd = () => {
    setIsEditing(false);
    setEditingFlight({ ...EMPTY_FLIGHT, id: `f-${Date.now()}`, scheduledTime: new Date().toISOString(), estimatedTime: new Date().toISOString() });
    setShowForm(true);
  };

  const openEdit = (f: Flight) => {
    setIsEditing(true);
    setEditingFlight({ ...f });
    setShowForm(true);
  };

  const handleDelete = (id: string) => {
    setLocalFlights((prev) => prev.filter((f) => f.id !== id));
    if (selectedFlight?.id === id) setSelectedFlightId(null);
  };

  const handleSave = () => {
    if (!editingFlight.flightNumber?.trim()) return;
    if (isEditing) {
      setLocalFlights((prev) => prev.map((f) => f.id === editingFlight.id ? { ...f, ...editingFlight } as Flight : f));
    } else {
      setLocalFlights((prev) => [...prev, editingFlight as Flight]);
    }
    setSelectedFlightId(editingFlight.id || null);
    setShowForm(false);
  };

  const handleReset = () => { setSearch(''); setAirlineFilter('all'); setStatusFilter('all'); setTypeFilter('all'); setDateFilter(''); setPage(1); };

  const handleImport = async (file?: File) => {
    if (!file) return;
    const lines = (await file.text()).split(/\r?\n/).filter(Boolean);
    if (lines.length < 2) return;
    const header = lines[0].split(',').map((part) => part.trim().toLowerCase());
    const col = (row: string[], key: string) => row[header.indexOf(key)]?.trim().replace(/^"|"$/g, '') || '';
    const imported = lines.slice(1).map((line, index) => {
      const row = line.split(',').map((part) => part.trim().replace(/^"|"$/g, ''));
      const flightNumber = col(row, 'flight') || col(row, 'flight number');
      if (!flightNumber) return null;
      const airlineValue = col(row, 'airline').toLowerCase();
      const airline = AIRLINES.find((item) => item.id === airlineValue || item.iata.toLowerCase() === airlineValue || item.name.toLowerCase() === airlineValue);
      const origin = (col(row, 'origin') || 'DEL').toUpperCase();
      const destination = (col(row, 'destination') || 'BOM').toUpperCase();
      const movementType = col(row, 'type').toLowerCase() === 'arrival' ? 'arrival' as const : 'departure' as const;
      const scheduledValue = col(row, 'scheduled');
      const currentDate = new Date().toISOString().slice(0, 10);
      const scheduledDate = /^\d{1,2}:\d{2}$/.test(scheduledValue) ? new Date(currentDate + 'T' + scheduledValue.padStart(5, '0') + ':00') : new Date(scheduledValue || Date.now());
      const scheduledTime = Number.isNaN(scheduledDate.getTime()) ? new Date().toISOString() : scheduledDate.toISOString();
      const statusValue = col(row, 'status').toLowerCase() as FlightStatus;
      const status = STATUS_OPTIONS.includes(statusValue) ? statusValue : 'scheduled';
      return { id: 'import-' + Date.now() + '-' + index, flightNumber, airlineId: airline?.id || '6e', aircraftId: 'import-aircraft-' + index, origin, destination, originCity: AIRPORTS.find((item) => item.iata === origin)?.city || origin, destinationCity: AIRPORTS.find((item) => item.iata === destination)?.city || destination, movementType, scheduledTime, estimatedTime: scheduledTime, status, delayMinutes: 0, aircraftType: 'Airbus A320' } as Flight;
    }).filter((flight): flight is Flight => Boolean(flight));
    if (imported.length) setLocalFlights((prev) => [...prev, ...imported]);
    if (importRef.current) importRef.current.value = '';
  };

  const handleExport = () => {
    const csv = ['Flight,Airline,Origin,Destination,Type,Scheduled,Status',
      ...localFlights.map((f) => `${f.flightNumber},${f.airlineId},${f.origin},${f.destination},${f.movementType},${formatTime(f.scheduledTime)},${f.status}`)
    ].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'flights.csv';
    a.click();
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden bg-[#050d1d]">
      <TopBar title="Flight Management" subtitle="Manage and monitor all airport flights" />
      <main className="flight-management-page">
        <div className="flight-page-title">
          <div><h1>Flight Management</h1><p>Manage, monitor and control flights at this airport</p></div>
          <div className="flight-page-actions">
            <input ref={importRef} type="file" accept=".csv,text/csv" hidden onChange={(event) => void handleImport(event.target.files?.[0])} />
            <button className="flight-action secondary" onClick={() => importRef.current?.click()}><Upload size={15} /> Import Flights</button>
            <button className="flight-action secondary" onClick={handleExport}><Download size={15} /> Export</button>
            <button className="flight-action primary" onClick={openAdd}><Plus size={17} /> Add Flight</button>
          </div>
        </div>

        <section className="flight-management-stats" aria-label="Flight statistics">
          {[
            { label: 'Total Flights', value: localFlights.length, icon: Plane, accent: 'blue', note: 'In current schedule' },
            { label: 'Arrivals', value: arrivals, icon: ArrowDownLeft, accent: 'green', note: 'Inbound movements' },
            { label: 'Departures', value: departures, icon: ArrowUpRight, accent: 'amber', note: 'Outbound movements' },
            { label: 'Delayed', value: delayed, icon: Clock3, accent: 'rose', note: 'Schedule variance' },
            { label: 'Scheduled', value: scheduledCount, icon: CalendarDays, accent: 'purple', note: 'Upcoming flights' },
            { label: 'On-Time', value: `${onTimePercent}%`, icon: CheckCircle2, accent: 'teal', note: 'Based on demo schedule' },
          ].map(({ label, value, icon: Icon, accent, note }) => <article className="flight-management-stat" key={label}>
            <div className={`flight-stat-icon ${accent}`}><Icon size={21} strokeWidth={2.2} /></div>
            <div className="flight-stat-copy"><span>{label}</span><strong>{value}</strong><small>{note}</small></div>
          </article>)}
        </section>

        <section className="flight-management-grid">
          <article className="flight-table-card">
            <div className="flight-filter-bar">
              <label className="flight-search"><Search size={16} /><input value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} placeholder="Search by flight number, airline or route…" /></label>
              <select aria-label="Filter by operation" value={typeFilter} onChange={(event) => { setTypeFilter(event.target.value as typeof typeFilter); setPage(1); }}>
                <option value="all">All Operations</option><option value="arrival">Arrivals</option><option value="departure">Departures</option>
              </select>
              <select aria-label="Filter by airline" value={airlineFilter} onChange={(event) => { setAirlineFilter(event.target.value); setPage(1); }}>
                <option value="all">All Airlines</option>{AIRLINES.map((airline) => <option key={airline.id} value={airline.id}>{airline.name}</option>)}
              </select>
              <select aria-label="Filter by status" value={statusFilter} onChange={(event) => { setStatusFilter(event.target.value); setPage(1); }}>
                <option value="all">All Status</option>{STATUS_OPTIONS.map((status) => <option key={status} value={status}>{status.replace('-', ' ')}</option>)}
              </select>
              <label className="flight-date-filter"><CalendarDays size={15} /><input aria-label="Filter by scheduled date" type="date" value={dateFilter} onChange={(event) => { setDateFilter(event.target.value); setPage(1); }} /></label>
              <button className="flight-reset" onClick={handleReset}><RotateCcw size={14} /> Reset</button>
            </div>

            <div className="flight-table-scroll">
              <table className="management-flight-table">
                <thead><tr>
                  <th className="check-column"><input type="checkbox" aria-label="Select visible flights" checked={paged.length > 0 && paged.every((flight) => checkedFlights.includes(flight.id))} onChange={() => setCheckedFlights((current) => paged.every((flight) => current.includes(flight.id)) ? current.filter((id) => !paged.some((flight) => flight.id === id)) : [...new Set([...current, ...paged.map((flight) => flight.id)])])} /></th>
                  <th onClick={() => handleSort('flightNumber')}>Flight No. <SortIcon k="flightNumber" /></th><th>Airline</th><th>Route</th><th>Aircraft</th><th onClick={() => handleSort('movementType')}>Operation <SortIcon k="movementType" /></th><th onClick={() => handleSort('scheduledTime')}>Scheduled <SortIcon k="scheduledTime" /></th><th>Estimated</th><th>Actual</th><th>Runway</th><th onClick={() => handleSort('status')}>Status <SortIcon k="status" /></th><th>Actions</th>
                </tr></thead>
                <tbody>{paged.map((flight) => {
                  const airline = AIRLINES.find((item) => item.id === flight.airlineId);
                  const selected = selectedFlightId === flight.id;
                  return <tr key={flight.id} className={selected ? 'is-selected' : ''} onClick={() => setSelectedFlightId(selected ? null : flight.id)}>
                    <td className="check-column"><input type="checkbox" aria-label={`Select ${flight.flightNumber}`} checked={checkedFlights.includes(flight.id)} onClick={(event) => event.stopPropagation()} onChange={() => setCheckedFlights((current) => current.includes(flight.id) ? current.filter((id) => id !== flight.id) : [...current, flight.id])} /></td>
                    <td><strong className="management-flight-number">{flight.flightNumber}</strong></td>
                    <td><span className="management-airline"><span className="management-airline-logo"><AirlineLogo airlineId={airline?.id} alt={airline?.name || 'Airline'} /></span><span>{airline?.name || '—'}</span></span></td>
                    <td><span className="management-route">{flight.origin}<i>→</i>{flight.destination}</span></td>
                    <td className="aircraft-type-cell">{flight.aircraftType.replace('Airbus ', '').replace('Boeing ', '')}</td>
                    <td><span className={`management-operation ${flight.movementType}`}><Plane size={12} />{flight.movementType}</span></td>
                    <td className="flight-time-cell">{formatTime(flight.scheduledTime)}</td>
                    <td className="flight-time-cell estimated-time">{formatTime(flight.estimatedTime)}</td>
                    <td className="flight-time-cell">{flight.actualTime ? formatTime(flight.actualTime) : '—'}</td>
                    <td className="runway-cell">{flight.runwayId ? flight.runwayId.split('-').slice(1).join('/').toUpperCase() : '—'}</td>
                    <td><span className={`management-status ${getStatusBadge(flight.status)}`}>{flight.status.replace('-', ' ')}</span></td>
                    <td><div className="flight-row-actions" onClick={(event) => event.stopPropagation()}>
                      <button title="View flight" onClick={() => setSelectedFlightId(flight.id)}><Eye size={15} /></button>
                      <button title="Edit flight" onClick={() => openEdit(flight)}><Edit2 size={14} /></button>
                      <button title="Delete flight" onClick={() => handleDelete(flight.id)}><MoreVertical size={15} /></button>
                    </div></td>
                  </tr>;
                })}</tbody>
              </table>
              {paged.length === 0 && <div className="flight-empty-state"><Filter size={25} /><strong>No flights match these filters</strong><span>Change your search or reset the filters.</span></div>}
            </div>

            <footer className="flight-table-footer">
              <span>Showing {filtered.length ? (page - 1) * pageSize + 1 : 0}–{Math.min(page * pageSize, filtered.length)} of {filtered.length} flights</span>
              <nav className="flight-pagination" aria-label="Flight pages">
                <button disabled={page <= 1} onClick={() => setPage((current) => Math.max(1, current - 1))}>‹</button>
                {Array.from({ length: Math.min(5, totalPages) }, (_, index) => {
                  const pageNumber = Math.max(1, Math.min(page - 2 + index, totalPages - 4 + index));
                  return <button key={pageNumber} className={page === pageNumber ? 'active' : ''} onClick={() => setPage(pageNumber)}>{pageNumber}</button>;
                })}
                <button disabled={page >= totalPages} onClick={() => setPage((current) => Math.min(totalPages, current + 1))}>›</button>
              </nav>
              <label className="rows-per-page">Rows per page <select value={pageSize} onChange={(event) => { setPageSize(Number(event.target.value)); setPage(1); }}><option>10</option><option>12</option><option>25</option></select></label>
            </footer>
          </article>

          <aside className="flight-management-detail">
            {selectedFlight ? (() => {
              const airline = AIRLINES.find((item) => item.id === selectedFlight.airlineId);
              const statusProgress: Record<string, number> = { scheduled: 0, boarding: 1, taxiing: 2, departed: 3, 'en-route': 4, approaching: 4, landed: 4, delayed: 0, cancelled: 0, diverted: 4 };
              const activeStep = statusProgress[selectedFlight.status] ?? 0;
              const progressSteps = ['Scheduled', 'Boarding', 'Taxiing', 'Takeoff', 'En Route'];
              return <>
                <div className="flight-detail-panel-heading"><div><span>Flight Details</span><small>Selected operation</small></div><button onClick={() => setSelectedFlightId(null)} aria-label="Clear selected flight"><X size={16} /></button></div>
                <div className="flight-detail-scroll">
                  <div className="management-detail-airline">
                    <span className="management-detail-logo"><AirlineLogo airlineId={airline?.id} alt={airline?.name || 'Airline'} /></span>
                    <div><strong>{selectedFlight.flightNumber}</strong><small>{airline?.name || 'Unknown'} · {selectedFlight.aircraftType}</small></div>
                    <span className={`management-operation-pill ${selectedFlight.movementType}`}>{selectedFlight.movementType}</span>
                  </div>
                  <div className="flight-preview"><Suspense fallback={<div className="flight-preview-loading">Loading aircraft…</div>}><Canvas camera={{ position: [0, 4.2, 12], fov: 34 }} dpr={[1, 1.4]}><ambientLight intensity={1.1} /><directionalLight position={[5, 8, 6]} intensity={2.1} /><directionalLight position={[-6, 4, -4]} intensity={0.8} color="#7dbdff" /><PreviewAircraft type={selectedFlight.aircraftType} /><OrbitControls enablePan={false} enableZoom={false} autoRotate autoRotateSpeed={1.2} /></Canvas></Suspense></div>
                  <div className="management-detail-route"><div><strong>{selectedFlight.origin}</strong><small>{selectedFlight.originCity}</small></div><span><Plane size={18} /><i /></span><div><strong>{selectedFlight.destination}</strong><small>{selectedFlight.destinationCity}</small></div></div>
                  <div className="management-detail-lines">
                    <DetailInfo icon={<Clock3 size={14} />} label="Scheduled Time" value={formatTime(selectedFlight.scheduledTime)} />
                    <DetailInfo icon={<Clock3 size={14} />} label="Estimated Time" value={formatTime(selectedFlight.estimatedTime)} />
                    <DetailInfo icon={<Clock3 size={14} />} label="Actual Time" value={selectedFlight.actualTime ? formatTime(selectedFlight.actualTime) : '—'} />
                    <DetailInfo icon={<Plane size={14} />} label="Assigned Runway" value={selectedFlight.runwayId ? selectedFlight.runwayId.split('-').slice(1).join('/').toUpperCase() : 'Unassigned'} />
                    <DetailInfo icon={<CalendarDays size={14} />} label="Gate" value={selectedFlight.gate || '—'} />
                    <DetailInfo icon={<CheckCircle2 size={14} />} label="Flight Status" value={<span className={`management-status ${getStatusBadge(selectedFlight.status)}`}>{selectedFlight.status.replace('-', ' ')}</span>} />
                    {selectedFlight.delayMinutes > 0 && <DetailInfo icon={<Clock3 size={14} />} label="Delay" value={`+${selectedFlight.delayMinutes} min`} />}
                  </div>
                  <div className="flight-progress-card"><strong>Flight Progress</strong><div className="flight-progress-track">{progressSteps.map((step, index) => <div className={`flight-progress-step ${index < activeStep ? 'complete' : ''} ${index === activeStep ? 'current' : ''}`} key={step}><span>{index < activeStep ? <Check size={12} /> : null}</span><small>{step}</small></div>)}</div></div>
                  <button className="flight-detail-edit" onClick={() => openEdit(selectedFlight)}><Edit2 size={14} /> Edit Flight</button>
                </div>
              </>;
            })() : <div className="flight-details-empty"><Plane size={26} /><strong>Select a flight</strong><span>Choose a flight row to see its schedule and operation details.</span></div>}
          </aside>
        </section>

        <div className="flight-demo-note"><span>DEMO DATA</span>Flight records are illustrative; changes last for this session.</div>
      </main>

      {/* Add/Edit Flight Modal */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm">
          <div className="bg-[#07122a] border border-slate-700/80 rounded-xl shadow-2xl w-full max-w-lg mx-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-4 border-b border-slate-800/80">
              <h3 className="font-semibold text-white">{isEditing ? 'Edit Flight' : 'Add Flight'}</h3>
              <button onClick={() => setShowForm(false)} className="text-slate-400 hover:text-white"><X size={16} /></button>
            </div>
            <div className="p-4 space-y-3">
              {[
                { label: 'Flight Number *', key: 'flightNumber', type: 'text', placeholder: 'e.g. 6E-234' },
                { label: 'Aircraft Type', key: 'aircraftType', type: 'text', placeholder: 'e.g. Airbus A320' },
                { label: 'Origin IATA', key: 'origin', type: 'text', placeholder: 'e.g. DEL' },
                { label: 'Destination IATA', key: 'destination', type: 'text', placeholder: 'e.g. BOM' },
                { label: 'Gate', key: 'gate', type: 'text', placeholder: 'e.g. T1-B4' },
              ].map(({ label, key, type, placeholder }) => (
                <div key={key}>
                  <label className="block text-xs text-slate-400 mb-1">{label}</label>
                  <input type={type} value={(editingFlight as Record<string, string>)[key] || ''}
                    onChange={(e) => setEditingFlight((prev) => ({ ...prev, [key]: e.target.value }))}
                    placeholder={placeholder}
                    className="w-full px-3 py-2 bg-[#0a1930] border border-slate-700/80 rounded text-sm text-slate-200 placeholder-slate-500 focus:outline-none focus:border-cyan-600/70" />
                </div>
              ))}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Airline</label>
                  <select value={editingFlight.airlineId || '6e'}
                    onChange={(e) => setEditingFlight((prev) => ({ ...prev, airlineId: e.target.value }))}
                    className="w-full px-3 py-2 bg-[#0a1930] border border-slate-700/80 rounded text-sm text-slate-200 focus:outline-none">
                    {AIRLINES.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Status</label>
                  <select value={editingFlight.status || 'scheduled'}
                    onChange={(e) => setEditingFlight((prev) => ({ ...prev, status: e.target.value as FlightStatus }))}
                    className="w-full px-3 py-2 bg-[#0a1930] border border-slate-700/80 rounded text-sm text-slate-200 focus:outline-none">
                    {STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Movement Type</label>
                  <select value={editingFlight.movementType || 'departure'}
                    onChange={(e) => setEditingFlight((prev) => ({ ...prev, movementType: e.target.value as 'arrival' | 'departure' }))}
                    className="w-full px-3 py-2 bg-[#0a1930] border border-slate-700/80 rounded text-sm text-slate-200 focus:outline-none">
                    <option value="departure">Departure</option>
                    <option value="arrival">Arrival</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Delay (minutes)</label>
                  <input type="number" min={0} value={editingFlight.delayMinutes || 0}
                    onChange={(e) => setEditingFlight((prev) => ({ ...prev, delayMinutes: parseInt(e.target.value) || 0 }))}
                    className="w-full px-3 py-2 bg-[#0a1930] border border-slate-700/80 rounded text-sm text-slate-200 focus:outline-none" />
                </div>
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1">Remarks</label>
                <input value={editingFlight.remarks || ''}
                  onChange={(e) => setEditingFlight((prev) => ({ ...prev, remarks: e.target.value }))}
                  placeholder="Optional remarks"
                  className="w-full px-3 py-2 bg-[#0a1930] border border-slate-700/80 rounded text-sm text-slate-200 placeholder-slate-500 focus:outline-none focus:border-cyan-600/70" />
              </div>
            </div>
            <div className="flex gap-2 p-4 border-t border-slate-800/80">
              <button onClick={() => setShowForm(false)} className="flex-1 py-2 bg-slate-800 hover:bg-slate-700 rounded text-sm text-slate-300 transition-colors">Cancel</button>
              <button onClick={handleSave} className="flex-1 py-2 bg-indigo-600 hover:bg-indigo-500 rounded text-sm text-white font-medium transition-colors">
                {isEditing ? 'Save Changes' : 'Add Flight'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const previewModelPath = (type: string) => {
  const value = type.toLowerCase();
  if (value.includes('a380')) return '/models/A380.glb';
  if (value.includes('737')) return '/models/B737.glb';
  if (value.includes('777') || value.includes('787')) return '/models/B787.glb';
  return '/models/A320.glb';
};

const PreviewAircraft: React.FC<{ type: string }> = ({ type }) => {
  const { scene } = useGLTF(previewModelPath(type));
  const model = useMemo(() => {
    const clone = scene.clone(true);
    clone.updateMatrixWorld(true);
    let bounds = new THREE.Box3().setFromObject(clone);
    let size = bounds.getSize(new THREE.Vector3());
    clone.rotation.y = size.x > size.z ? Math.PI / 2 : 0;
    clone.updateMatrixWorld(true);
    bounds = new THREE.Box3().setFromObject(clone);
    size = bounds.getSize(new THREE.Vector3());
    const scale = 9 / Math.max(size.x, size.z);
    const center = bounds.getCenter(new THREE.Vector3());
    clone.scale.multiplyScalar(scale);
    clone.position.set(-center.x * scale, -bounds.min.y * scale + 0.05, -center.z * scale);
    clone.traverse((object) => { if ((object as THREE.Mesh).isMesh) object.castShadow = true; });
    return clone;
  }, [scene]);
  return <group rotation={[0, -0.42, 0]}><primitive object={model} /></group>;
};

const DetailInfo: React.FC<{ icon: React.ReactNode; label: string; value: React.ReactNode }> = ({ icon, label, value }) => (
  <div className="management-detail-line"><span>{icon}</span><label>{label}</label><strong>{value}</strong></div>
);

for (const model of ['/models/A320.glb', '/models/A380.glb', '/models/B737.glb', '/models/B787.glb']) useGLTF.preload(model);
export default FlightsPage;
