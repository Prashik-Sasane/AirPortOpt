import React, { useMemo, useState } from 'react';
import { ArrowDownLeft, ArrowUpRight, Clock3, Gauge, Plane, Radio, TrendingUp } from 'lucide-react';
import { Area, AreaChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import AirportViewer3D from '../3d/AirportViewer3D';
import FlightDetailPanel from '../ui/FlightDetailPanel';
import TopBar from '../layout/TopBar';
import { useApp } from '../../hooks/useAppContext';
import { AIRLINES } from '../../data/airlines';
import AirlineLogo from '../ui/AirlineLogo';
import { DEMO_FLIGHTS } from '../../data/flights';
import { getHourlyTraffic, getRunwayUtilization, formatTime } from '../../services/dataService';
import { getStatusBadge } from '../../services/dataService';
import type { Flight } from '../../types';

const Dashboard: React.FC = () => {
  const { selectedAirport, selectedFlightId, setSelectedFlightId } = useApp();
  const [flightFilter, setFlightFilter] = useState<'all' | 'arrival' | 'departure'>('all');
  const flights = useMemo(() => DEMO_FLIGHTS.filter(
    (flight) => flight.origin === selectedAirport.iata || flight.destination === selectedAirport.iata,
  ), [selectedAirport.iata]);
  const traffic = useMemo(() => getHourlyTraffic(), [selectedAirport.id]);
  const runwayUtilization = useMemo(() => getRunwayUtilization(selectedAirport.id), [selectedAirport.id]);
  const arrivals = flights.filter((flight) => flight.movementType === 'arrival').length;
  const departures = flights.length - arrivals;
  const delayed = flights.filter((flight) => flight.delayMinutes > 0).length;
  const activeRunways = selectedAirport.runways.filter((runway) => runway.status !== 'closed' && runway.status !== 'maintenance').length;
  const averageUtilization = runwayUtilization.length
    ? Math.round(runwayUtilization.reduce((sum, runway) => sum + runway.utilization, 0) / runwayUtilization.length)
    : 0;
  const visibleFlights = flights.filter((flight) => flightFilter === 'all' || flight.movementType === flightFilter).slice(0, 8);

  const stats = [
    { label: 'Total Flights', value: flights.length, icon: Plane, accent: 'blue' },
    { label: 'Arrivals', value: arrivals, icon: ArrowDownLeft, accent: 'green' },
    { label: 'Departures', value: departures, icon: ArrowUpRight, accent: 'amber' },
    { label: 'Delayed', value: delayed, icon: Clock3, accent: 'rose', detail: `${flights.length ? Math.round(delayed / flights.length * 100) : 0}% of flights` },
    { label: 'Active Runways', value: `${activeRunways} / ${selectedAirport.runways.length}`, icon: Radio, accent: 'teal' },
    { label: 'Runway Utilization', value: `${averageUtilization}%`, icon: Gauge, accent: 'purple' },
  ];

  return <div className="flex min-h-0 flex-1 flex-col overflow-y-auto bg-[#050d1d]">
    <TopBar title="Airport Operations" subtitle="Operations overview" />
    <div className="dashboard-content">
      <section className="dashboard-stats" aria-label="Airport statistics">
        {stats.map(({ label, value, icon: Icon, accent, detail }) => <article className="dashboard-stat" key={label}>
          <div className={`stat-icon stat-icon-${accent}`}><Icon size={21} strokeWidth={2.4} /></div>
          <div className="min-w-0">
            <div className="stat-label">{label}</div>
            <div className="stat-value">{value}</div>
            {detail && <div className="stat-detail">{detail}</div>}
          </div>
        </article>)}
      </section>

      <section className="dashboard-flight-focus" aria-label="Airport digital twin and flight details">
        <div className="airport-view-panel"><AirportViewer3D /></div>
        <div className="flight-detail-slot"><FlightDetailPanel embedded /></div>
      </section>

      <section className="dashboard-bottom">
        <article className="dashboard-panel flight-operations-panel">
          <div className="dashboard-panel-heading">
            <div><h2>Flight Operations</h2><p>Movements at {selectedAirport.iata}</p></div>
            <div className="flight-tabs">
              {(['all', 'arrival', 'departure'] as const).map((filter) => <button key={filter} onClick={() => setFlightFilter(filter)} className={flightFilter === filter ? 'flight-tab active' : 'flight-tab'}>
                {filter === 'all' ? `All (${flights.length})` : filter === 'arrival' ? `Arrivals (${arrivals})` : `Departures (${departures})`}
              </button>)}
            </div>
          </div>
          <div className="flight-table-wrap">
            <table className="flight-table">
              <thead><tr><th>Flight</th><th>Airline</th><th>Route</th><th>Type</th><th>Scheduled</th><th>Est.</th><th>Status</th></tr></thead>
              <tbody>{visibleFlights.map((flight) => <FlightRow key={flight.id} flight={flight} selected={flight.id === selectedFlightId} onSelect={() => setSelectedFlightId(flight.id)} />)}</tbody>
            </table>
            {visibleFlights.length === 0 && <div className="empty-table">No movements for this filter.</div>}
          </div>
        </article>

        <article className="dashboard-panel runway-panel">
          <div className="dashboard-panel-heading"><div><h2>Runway Status</h2><p>Operational overview</p></div><span className="small-live-dot">{activeRunways} active</span></div>
          <div className="runway-list">{selectedAirport.runways.map((runway, index) => {
            const movement = DEMO_FLIGHTS.find((flight) => flight.runwayId === runway.id);
            const utilization = runwayUtilization.find((item) => item.runwayId === runway.id)?.utilization ?? 0;
            return <div className="runway-row" key={runway.id}>
              <div className={`runway-mark runway-mark-${index % 2}`}><span>R{index + 1}</span></div>
              <div className="runway-info">
                <div className="runway-main"><strong>{runway.identifier}</strong><span className={`runway-status runway-status-${runway.status}`}>{runway.status}</span></div>
                <div className="runway-meta">Length {runway.lengthM.toLocaleString()} m <span>·</span> Width {runway.widthM} m</div>
                <div className="runway-current">Current: <b>{runway.currentAircraft || movement?.flightNumber || 'No assigned aircraft'}</b></div>
                <div className="runway-progress"><span style={{ width: `${utilization}%` }} /></div>
              </div>
            </div>;
          })}</div>
        </article>

        <article className="dashboard-panel activity-panel">
          <div className="dashboard-panel-heading"><div><h2>Airport Activity</h2><p>Hourly movement profile · today</p></div><TrendingUp size={18} className="text-cyan-300" /></div>
          <div className="activity-chart">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={traffic} margin={{ top: 8, right: 6, left: -18, bottom: 0 }}>
                <defs>
                  <linearGradient id="arrivalFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#14b8ff" stopOpacity={0.34} /><stop offset="100%" stopColor="#14b8ff" stopOpacity={0.015} /></linearGradient>
                  <linearGradient id="departureFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#a855f7" stopOpacity={0.3} /><stop offset="100%" stopColor="#a855f7" stopOpacity={0.015} /></linearGradient>
                </defs>
                <CartesianGrid stroke="#26364e" strokeDasharray="3 5" vertical={false} />
                <XAxis dataKey="hour" tick={{ fill: '#8291a8', fontSize: 9 }} tickLine={false} axisLine={false} interval={3} />
                <YAxis tick={{ fill: '#8291a8', fontSize: 9 }} tickLine={false} axisLine={false} />
                <Tooltip contentStyle={{ background: '#07152a', border: '1px solid #26364e', borderRadius: 8, color: '#eef5ff', fontSize: 11 }} />
                <Legend verticalAlign="top" align="right" height={24} iconType="circle" wrapperStyle={{ color: '#b9c6d8', fontSize: 10 }} />
                <Area type="monotone" dataKey="arrivals" name="Arrivals" stroke="#14b8ff" strokeWidth={2} fill="url(#arrivalFill)" activeDot={{ r: 3 }} />
                <Area type="monotone" dataKey="departures" name="Departures" stroke="#b45cff" strokeWidth={2} fill="url(#departureFill)" activeDot={{ r: 3 }} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </article>
      </section>
      <div className="dashboard-footnote"><span className="demo-pill">DEMO DATA</span><span>Flight and utilization figures are demonstration data.</span></div>
    </div>
  </div>;
};

const FlightRow: React.FC<{ flight: Flight; selected: boolean; onSelect: () => void }> = ({ flight, selected, onSelect }) => {
  const airline = AIRLINES.find((item) => item.id === flight.airlineId);
  return <tr onClick={onSelect} className={selected ? 'selected-flight-row' : ''}>
    <td><button className="flight-number" onClick={onSelect}>{flight.flightNumber}</button></td>
    <td><span className="airline-cell"><span className="airline-chip" title={airline?.name}><AirlineLogo airlineId={airline?.id} alt={airline?.name || 'Airline'} /></span>{airline?.name || 'Unknown'}</span></td>
    <td><span className="route-cell">{flight.origin}<span>→</span>{flight.destination}</span></td>
    <td><span className={`movement-type movement-${flight.movementType}`}>{flight.movementType}</span></td>
    <td>{formatTime(flight.scheduledTime)}</td><td>{formatTime(flight.estimatedTime)}</td>
    <td><span className={`flight-status ${getStatusBadge(flight.status)}`}>{flight.status.replace('-', ' ')}</span></td>
  </tr>;
};

export default Dashboard;



