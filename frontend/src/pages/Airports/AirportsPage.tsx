import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity, ArrowDownLeft, ArrowUpRight, Building2, Check, ChevronLeft, ChevronRight,
  CircleHelp, Clock3, Download, Edit2, FileUp, Gauge, Layers, MapPin, Plane,
  Plus, Search, ShieldCheck, TowerControl, X,
} from 'lucide-react';
import TopBar from '../../components/layout/TopBar';
import AirportViewer3D from '../../components/3d/AirportViewer3D';
import { AIRPORTS } from '../../data/airports';
import { DEMO_FLIGHTS } from '../../data/flights';
import { getRunwayUtilization } from '../../services/dataService';
import { useApp } from '../../hooks/useAppContext';
import type { Airport, Runway, Terminal } from '../../types';

type AirportTab = 'overview' | 'runways' | 'terminals' | 'infrastructure' | 'activity';
type AirportDraft = Pick<Airport, 'iata' | 'icao' | 'name' | 'city' | 'state'>;

const EMPTY_DRAFT: AirportDraft = { iata: '', icao: '', name: '', city: '', state: '' };
const STATUS_CLASS: Record<string, string> = { available: 'available', occupied: 'occupied', closed: 'closed', maintenance: 'maintenance' };

const airportStatus = (airport: Airport) => airport.runways.some((runway) => runway.status === 'available' || runway.status === 'occupied') ? 'Operational' : 'Limited';

const AirportsPage: React.FC = () => {
  const { selectedAirport, setSelectedAirport } = useApp();
  const [airports, setAirports] = useState<Airport[]>(AIRPORTS);
  const [selectedId, setSelectedId] = useState(selectedAirport.id);
  const [search, setSearch] = useState('');
  const [stateFilter, setStateFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [tab, setTab] = useState<AirportTab>('overview');
  const [page, setPage] = useState(1);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState<AirportDraft>(EMPTY_DRAFT);
  const importRef = useRef<HTMLInputElement>(null);
  const selected = airports.find((airport) => airport.id === selectedId) || airports[0];

  useEffect(() => { setSelectedId(selectedAirport.id); }, [selectedAirport.id]);

  const states = useMemo(() => [...new Set(airports.map((airport) => airport.state))].sort(), [airports]);
  const filtered = useMemo(() => airports.filter((airport) => {
    const query = search.trim().toLowerCase();
    const matchesSearch = !query || [airport.name, airport.city, airport.iata, airport.icao].some((value) => value.toLowerCase().includes(query));
    const matchesState = stateFilter === 'all' || airport.state === stateFilter;
    const matchesStatus = statusFilter === 'all' || airportStatus(airport).toLowerCase() === statusFilter;
    return matchesSearch && matchesState && matchesStatus;
  }), [airports, search, stateFilter, statusFilter]);
  const pageSize = 10;
  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const visibleAirports = filtered.slice((page - 1) * pageSize, page * pageSize);
  const selectedFlights = useMemo(() => DEMO_FLIGHTS.filter((flight) => flight.origin === selected?.iata || flight.destination === selected?.iata), [selected?.iata]);
  const selectedArrivals = selectedFlights.filter((flight) => flight.movementType === 'arrival').length;
  const selectedDepartures = selectedFlights.length - selectedArrivals;
  const runwayTotal = airports.reduce((total, airport) => total + airport.runways.length, 0);
  const terminalTotal = airports.reduce((total, airport) => total + airport.terminals.length, 0);
  const utilization = selected ? getRunwayUtilization(selected.id) : [];
  const averageUtilization = utilization.length ? Math.round(utilization.reduce((total, runway) => total + runway.utilization, 0) / utilization.length) : 0;

  const chooseAirport = (airport: Airport) => {
    setSelectedId(airport.id);
    setSelectedAirport(airport);
    setTab('overview');
  };
  const openAdd = () => { setEditingId(null); setDraft(EMPTY_DRAFT); setShowForm(true); };
  const openEdit = () => {
    if (!selected) return;
    setEditingId(selected.id);
    setDraft({ iata: selected.iata, icao: selected.icao, name: selected.name, city: selected.city, state: selected.state });
    setShowForm(true);
  };
  const saveAirport = () => {
    if (!draft.iata.trim() || !draft.name.trim() || !draft.city.trim()) return;
    const code = draft.iata.trim().toUpperCase();
    if (editingId) {
      const updated = airports.map((airport) => airport.id === editingId ? { ...airport, ...draft, iata: code, icao: draft.icao.toUpperCase() } : airport);
      setAirports(updated);
      const changed = updated.find((airport) => airport.id === editingId);
      if (changed) setSelectedAirport(changed);
    } else {
      const created: Airport = {
        ...draft, id: `airport-${code.toLowerCase()}-${Date.now()}`, iata: code, icao: draft.icao.toUpperCase(),
        lat: 0, lng: 0, elevation: 0, timezone: 'Asia/Kolkata', runways: [], terminals: [], totalGates: 0,
        hasDetailedModel: false, description: 'Airport record added in this session.',
      };
      setAirports((current) => [...current, created]);
      setSelectedId(created.id);
      setSelectedAirport(created);
      setPage(Math.ceil((airports.length + 1) / pageSize));
    }
    setShowForm(false);
  };
  const exportAirports = () => {
    const rows = ['IATA,ICAO,Name,City,State,Runways,Terminals,Gates', ...airports.map((airport) => [airport.iata, airport.icao, airport.name, airport.city, airport.state, airport.runways.length, airport.terminals.length, airport.totalGates].map((value) => `"${String(value).replace(/"/g, '""')}"`).join(','))];
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([rows.join('\n')], { type: 'text/csv' }));
    link.download = 'airport-directory.csv';
    link.click();
    URL.revokeObjectURL(link.href);
  };
  const importAirports = async (file?: File) => {
    if (!file) return;
    const lines = (await file.text()).split(/\r?\n/).filter(Boolean);
    if (lines.length > 1) {
      const headers = lines[0].split(',').map((item) => item.trim().replace(/^"|"$/g, '').toLowerCase());
      const get = (row: string[], key: string) => row[headers.indexOf(key)]?.trim().replace(/^"|"$/g, '') || '';
      const additions = lines.slice(1).map((line, index) => {
        const row = line.split(',').map((item) => item.trim().replace(/^"|"$/g, ''));
        const iata = get(row, 'iata').toUpperCase();
        const name = get(row, 'name');
        if (!iata || !name || airports.some((airport) => airport.iata === iata)) return null;
        const city = get(row, 'city') || iata;
        const state = get(row, 'state') || 'Unknown';
        return { id: `import-${iata.toLowerCase()}-${Date.now()}-${index}`, iata, icao: get(row, 'icao').toUpperCase(), name, city, state, lat: Number(get(row, 'lat')) || 0, lng: Number(get(row, 'lng')) || 0, elevation: 0, timezone: 'Asia/Kolkata', runways: [], terminals: [], totalGates: 0, hasDetailedModel: false, description: 'Airport imported in this session.' } as Airport;
      }).filter((airport): airport is Airport => airport !== null);
      if (additions.length) setAirports((current) => [...current, ...additions]);
    }
    if (importRef.current) importRef.current.value = '';
  };

  const stats = [
    { label: 'Total Airports', value: airports.length.toLocaleString(), icon: TowerControl, color: 'cyan', note: 'Airport directory' },
    { label: 'Total Runways', value: runwayTotal.toLocaleString(), icon: Gauge, color: 'green', note: 'Across listed airports' },
    { label: 'Total Terminals', value: terminalTotal.toLocaleString(), icon: Building2, color: 'purple', note: 'Passenger facilities' },
    { label: 'Daily Movements', value: selectedFlights.length.toLocaleString(), icon: Plane, color: 'amber', note: `At ${selected?.iata || 'selected airport'} · demo` },
    { label: 'Avg. Utilization', value: `${averageUtilization}%`, icon: Activity, color: 'teal', note: 'Selected airport runways' },
  ];

  return <div className="flex min-h-0 flex-1 flex-col overflow-hidden bg-[#050d1d]">
    <TopBar title="Airport Management" subtitle="Airport directory and infrastructure" />
    <main className="airport-management-page">
      <header className="airport-page-title">
        <div><h1>Airport Management</h1><p>Manage airport details, infrastructure, runways, terminals and operations</p></div>
        <div className="airport-page-actions">
          <input ref={importRef} type="file" accept=".csv,text/csv" hidden onChange={(event) => void importAirports(event.target.files?.[0])} />
          <button className="airport-action secondary" onClick={() => importRef.current?.click()}><FileUp size={15} /> Import</button>
          <button className="airport-action secondary" onClick={exportAirports}><Download size={15} /> Export</button>
          <button className="airport-action primary" onClick={openAdd}><Plus size={17} /> Add Airport</button>
        </div>
      </header>

      <section className="airport-management-stats" aria-label="Airport statistics">
        {stats.map(({ label, value, icon: Icon, color, note }) => <article className="airport-management-stat" key={label}>
          <span className={`airport-stat-icon ${color}`}><Icon size={22} strokeWidth={2.2} /></span>
          <span className="airport-stat-copy"><small>{label}</small><strong>{value}</strong><em>{note}</em></span>
        </article>)}
      </section>

      <section className="airport-management-grid">
        <article className="airport-directory-card">
          <div className="airport-directory-head"><div><h2>Airport Directory <span>(India)</span></h2><small>{filtered.length} airports in view</small></div><b>{airports.length} Airports</b></div>
          <div className="airport-directory-filters">
            <label className="airport-search"><Search size={15} /><input value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} placeholder="Search airport, city or code…" /></label>
            <select aria-label="Filter by state" value={stateFilter} onChange={(event) => { setStateFilter(event.target.value); setPage(1); }}><option value="all">All States</option>{states.map((state) => <option key={state}>{state}</option>)}</select>
            <select aria-label="Filter by status" value={statusFilter} onChange={(event) => { setStatusFilter(event.target.value); setPage(1); }}><option value="all">All Status</option><option value="operational">Operational</option><option value="limited">Limited</option></select>
          </div>
          <div className="airport-directory-table-wrap"><table className="airport-directory-table">
            <thead><tr><th>IATA</th><th>Airport Name (City)</th><th>Runways</th><th>Terminals</th><th>Status</th></tr></thead>
            <tbody>{visibleAirports.map((airport) => <tr key={airport.id} onClick={() => chooseAirport(airport)} className={selected?.id === airport.id ? 'selected' : ''}>
              <td><strong className="airport-code-chip">{airport.iata}</strong></td><td><strong className="airport-name-cell">{airport.name}</strong><small>{airport.city}, {airport.state}</small></td><td>{airport.runways.length}</td><td>{airport.terminals.length}</td><td><span className={`airport-operational-pill ${airportStatus(airport).toLowerCase()}`}><i />{airportStatus(airport)}</span></td>
            </tr>)}</tbody>
          </table>{visibleAirports.length === 0 && <div className="airport-empty">No airports match your filters.</div>}</div>
          <footer className="airport-directory-footer"><div className="airport-pagination"><button disabled={page <= 1} onClick={() => setPage((value) => Math.max(1, value - 1))} aria-label="Previous page"><ChevronLeft size={15} /></button>{Array.from({ length: pageCount }, (_, index) => <button key={index} className={page === index + 1 ? 'active' : ''} onClick={() => setPage(index + 1)}>{index + 1}</button>)}<button disabled={page >= pageCount} onClick={() => setPage((value) => Math.min(pageCount, value + 1))} aria-label="Next page"><ChevronRight size={15} /></button></div><span>Showing {filtered.length ? (page - 1) * pageSize + 1 : 0}–{Math.min(page * pageSize, filtered.length)} of {filtered.length}</span></footer>
        </article>

        <article className="airport-detail-card">
          {selected ? <>
            <header className="airport-detail-header"><span className="airport-detail-mark"><Plane size={21} fill="currentColor" /></span><div className="airport-detail-title"><h2>{selected.iata} – {selected.name}</h2><p>{selected.city}, {selected.state}, India <span>·</span> {selected.icao}</p></div><span className={`airport-operational-pill ${airportStatus(selected).toLowerCase()}`}><i /><Check size={12} /> {airportStatus(selected)}</span><button className="airport-edit-button" onClick={openEdit} title="Edit airport"><Edit2 size={15} /></button></header>
            <nav className="airport-detail-tabs" aria-label="Airport detail sections">
              {([{ id: 'overview', label: 'Overview', icon: CircleHelp }, { id: 'runways', label: 'Runways', icon: Gauge }, { id: 'terminals', label: 'Terminals', icon: Building2 }, { id: 'infrastructure', label: 'Infrastructure', icon: Layers }, { id: 'activity', label: 'Flight Activity', icon: Plane }] as const).map(({ id, label, icon: Icon }) => <button key={id} className={tab === id ? 'active' : ''} onClick={() => setTab(id)}><Icon size={13} />{label}</button>)}
            </nav>
            {tab === 'overview' && <>
              <div className="airport-preview"><AirportViewer3D /></div>
              <div className="airport-overview-grid">
                <AirportInformation airport={selected} />
                <RunwayOverview airport={selected} />
                <TerminalOverview airport={selected} />
              </div>
              <div className="airport-overview-bottom">
                <article className="airport-subpanel airport-activity-panel"><h3><Plane size={15} /> Airport Activity <small>(Today · demo)</small></h3><div className="airport-activity-stats"><div><span className="activity-icon arrival"><ArrowDownLeft size={19} /></span><p><small>Arrivals</small><strong>{selectedArrivals}</strong></p></div><div><span className="activity-icon departure"><ArrowUpRight size={19} /></span><p><small>Departures</small><strong>{selectedDepartures}</strong></p></div><div><span className="activity-icon delayed"><Clock3 size={19} /></span><p><small>Delayed</small><strong>{selectedFlights.filter((flight) => flight.delayMinutes > 0).length}</strong></p></div></div></article>
                <article className="airport-subpanel airport-utilization-panel"><h3><Activity size={15} /> Runway Utilization <small>(Last 24 hours)</small></h3>{utilization.length ? utilization.map((runway) => <div className="airport-utilization-row" key={runway.runwayId}><span>{runway.identifier}</span><div><i style={{ width: `${runway.utilization}%` }} /></div><strong>{runway.utilization}%</strong></div>) : <div className="airport-no-utilization">No runway utilization data</div>}</article>
              </div>
            </>}
            {tab === 'runways' && <RunwayDirectory runways={selected.runways} />}
            {tab === 'terminals' && <TerminalDirectory terminals={selected.terminals} />}
            {tab === 'infrastructure' && <InfrastructurePanel airport={selected} />}
            {tab === 'activity' && <AirportActivity flights={selectedFlights} />}
          </> : <div className="airport-detail-empty"><Building2 size={42} /><strong>Select an airport</strong><span>Choose one from the directory to view its operations.</span></div>}
        </article>
      </section>
      <div className="airport-demo-note"><span>DEMO DATA</span>Airport activity and utilization reflect the project’s current sample data.</div>
    </main>

    {showForm && <div className="airport-modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setShowForm(false); }}><form className="airport-modal" onSubmit={(event) => { event.preventDefault(); saveAirport(); }}>
      <header><div><strong>{editingId ? 'Edit Airport' : 'Add Airport'}</strong><small>Airport directory details</small></div><button type="button" onClick={() => setShowForm(false)} aria-label="Close"><X size={17} /></button></header>
      <div className="airport-form-grid">{([{ key: 'name', label: 'Airport name', placeholder: 'International Airport' }, { key: 'iata', label: 'IATA code', placeholder: 'BOM' }, { key: 'icao', label: 'ICAO code', placeholder: 'VABB' }, { key: 'city', label: 'City', placeholder: 'Mumbai' }, { key: 'state', label: 'State', placeholder: 'Maharashtra' }] as const).map(({ key, label, placeholder }) => <label key={key}>{label}<input required={key === 'name' || key === 'iata' || key === 'city'} maxLength={key === 'iata' ? 3 : key === 'icao' ? 4 : undefined} value={draft[key]} placeholder={placeholder} onChange={(event) => setDraft((current) => ({ ...current, [key]: event.target.value }))} /></label>)}</div>
      <footer><button type="button" onClick={() => setShowForm(false)}>Cancel</button><button type="submit" className="save">{editingId ? 'Save changes' : 'Add airport'}</button></footer>
    </form></div>}
  </div>;
};

const AirportInformation: React.FC<{ airport: Airport }> = ({ airport }) => <article className="airport-subpanel airport-info-panel"><h3>Airport Information</h3><InfoRow icon={<CircleHelp size={12} />} label="IATA Code" value={airport.iata} /><InfoRow icon={<CircleHelp size={12} />} label="ICAO Code" value={airport.icao} /><InfoRow icon={<MapPin size={12} />} label="Location" value={`${airport.city}, ${airport.state}`} /><InfoRow icon={<Building2 size={12} />} label="Operator" value="Airport Authority of India" /><InfoRow icon={<TowerControl size={12} />} label="Elevation" value={`${airport.elevation.toLocaleString()} ft MSL`} /><InfoRow icon={<Layers size={12} />} label="Type" value={airport.hasDetailedModel ? 'International' : 'Domestic / Regional'} /></article>;

const RunwayOverview: React.FC<{ airport: Airport }> = ({ airport }) => <article className="airport-subpanel airport-runway-panel"><h3>Runway Overview <small>({airport.runways.length})</small></h3>{airport.runways.slice(0, 2).map((runway, index) => <div className="airport-runway-card" key={runway.id}><span className={`airport-runway-badge color-${index % 2}`}>R{index + 1}</span><div className="airport-runway-copy"><header><strong>{runway.identifier.replace('/', ' / ')}</strong><span className={`runway-state ${STATUS_CLASS[runway.status]}`}>{runway.status}</span></header><small>Length: {runway.lengthM.toLocaleString()} m <i>·</i> Width: {runway.widthM} m</small></div></div>)}{airport.runways.length > 2 && <small className="airport-more-count">+{airport.runways.length - 2} additional runways</small>}{airport.runways.length === 0 && <div className="airport-empty-mini">No runway information listed.</div>}</article>;

const TerminalOverview: React.FC<{ airport: Airport }> = ({ airport }) => <article className="airport-subpanel airport-terminal-panel"><h3><Plane size={14} /> Terminal Information <small>({airport.terminals.length})</small></h3>{airport.terminals.slice(0, 2).map((terminal, index) => <div className="airport-terminal-card" key={terminal.id}><span className={`terminal-number terminal-${index % 2}`}>T{index + 1}</span><div><strong>{terminal.name.replace(/ \(.+\)/, '')}</strong><small>Gates: {terminal.gates} <i>·</i> {terminal.international ? 'International' : 'Domestic'}</small></div></div>)}{airport.terminals.length === 0 && <div className="airport-empty-mini">No terminal information listed.</div>}</article>;

const InfoRow: React.FC<{ icon: React.ReactNode; label: string; value: React.ReactNode }> = ({ icon, label, value }) => <div className="airport-info-row"><span>{icon}</span><label>{label}</label><strong>{value}</strong></div>;

const RunwayDirectory: React.FC<{ runways: Runway[] }> = ({ runways }) => <div className="airport-tab-content"><div className="airport-tab-heading"><div><h3>Runways</h3><p>Runway identifiers, status and operational equipment</p></div><b>{runways.length} runways</b></div>{runways.length ? <div className="airport-expanded-list">{runways.map((runway, index) => <div className="airport-expanded-row" key={runway.id}><span className={`airport-runway-badge color-${index % 2}`}>R{index + 1}</span><div className="airport-expanded-main"><header><strong>{runway.identifier}</strong><span className={`runway-state ${STATUS_CLASS[runway.status]}`}>{runway.status}</span></header><p>{runway.lengthM.toLocaleString()} m long <i>·</i> {runway.widthM} m wide <i>·</i> {runway.surface}</p><small>Heading {runway.heading}° <i>·</i> {runway.ilsAvailable ? 'ILS equipped' : 'No ILS'} <i>·</i> {runway.lighting ? 'Runway lighting' : 'No lighting'}</small></div><div className="airport-runway-current">{runway.currentAircraft ? `Current: ${runway.currentAircraft}` : 'No current aircraft'}<small>{runway.nextMovement || 'No upcoming movement assigned'}</small></div></div>)}</div> : <div className="airport-empty-large">No runway information has been added for this airport.</div>}</div>;

const TerminalDirectory: React.FC<{ terminals: Terminal[] }> = ({ terminals }) => <div className="airport-tab-content"><div className="airport-tab-heading"><div><h3>Terminals</h3><p>Passenger terminals and gate capacity</p></div><b>{terminals.length} terminals</b></div>{terminals.length ? <div className="airport-terminal-grid">{terminals.map((terminal, index) => <article key={terminal.id}><span className={`terminal-number terminal-${index % 2}`}>T{index + 1}</span><div><h4>{terminal.name}</h4><p>{terminal.domestic && 'Domestic'}{terminal.domestic && terminal.international && ' · '}{terminal.international && 'International'}</p><strong>{terminal.gates} <small>gates</small></strong></div></article>)}</div> : <div className="airport-empty-large">No terminal information has been added for this airport.</div>}</div>;

const InfrastructurePanel: React.FC<{ airport: Airport }> = ({ airport }) => <div className="airport-tab-content"><div className="airport-tab-heading"><div><h3>Infrastructure</h3><p>Location, airfield and passenger facility summary</p></div><span className="airport-operational-pill operational"><i />{airportStatus(airport)}</span></div><div className="airport-infrastructure-grid">{[{ label: 'Coordinates', value: `${airport.lat.toFixed(4)}°, ${airport.lng.toFixed(4)}°`, icon: MapPin }, { label: 'Elevation', value: `${airport.elevation.toLocaleString()} ft MSL`, icon: TowerControl }, { label: 'Timezone', value: airport.timezone, icon: Clock3 }, { label: 'Total gates', value: airport.totalGates, icon: Building2 }, { label: 'Runway lights', value: airport.runways.filter((runway) => runway.lighting).length, icon: Activity }, { label: 'ILS equipped', value: airport.runways.filter((runway) => runway.ilsAvailable).length, icon: ShieldCheck }].map(({ label, value, icon: Icon }) => <article key={label}><span><Icon size={17} /></span><div><small>{label}</small><strong>{value}</strong></div></article>)}</div><p className="airport-description">{airport.description}</p></div>;

const AirportActivity: React.FC<{ flights: typeof DEMO_FLIGHTS }> = ({ flights }) => <div className="airport-tab-content"><div className="airport-tab-heading"><div><h3>Flight Activity</h3><p>Scheduled operations associated with this airport</p></div><b>{flights.length} movements · demo</b></div>{flights.length ? <div className="airport-activity-list">{flights.map((flight) => <article key={flight.id}><span className={`airport-activity-type ${flight.movementType}`}>{flight.movementType === 'arrival' ? <ArrowDownLeft size={15} /> : <ArrowUpRight size={15} />}</span><div><strong>{flight.flightNumber}</strong><small>{flight.origin} → {flight.destination} · {flight.aircraftType}</small></div><span className={`airport-activity-status ${flight.status}`}>{flight.status.replace('-', ' ')}</span><time>{new Date(flight.scheduledTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</time></article>)}</div> : <div className="airport-empty-large">No sample flight movements are assigned to this airport.</div>}</div>;

export default AirportsPage;
