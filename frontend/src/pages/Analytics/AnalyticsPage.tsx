import React, { useMemo, useState } from 'react';
import {
  Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart, Pie, PieChart,
  ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts';
import {
  Activity, ArrowDownLeft, ArrowUpRight, BarChart3, Building2, CalendarDays,
  CheckCircle2, Clock3, Download, FileText, Gauge, Plane, TrendingUp,
} from 'lucide-react';
import TopBar from '../../components/layout/TopBar';
import { DEMO_FLIGHTS } from '../../data/flights';
import { AIRLINES } from '../../data/airlines';
import { useApp } from '../../hooks/useAppContext';
import type { Flight } from '../../types';

type DateRange = 'today' | '7d' | '30d' | 'custom';
const COLORS = { cyan: '#11c9ee', purple: '#bd55f0', green: '#13d884', blue: '#1688f8', amber: '#ffb617', orange: '#ff7c24', red: '#ee3d52', pink: '#ec5f95', gray: '#677c98' };
const TOOLTIP_STYLE = { background: '#07152a', border: '1px solid #263d5e', borderRadius: 8, color: '#eef5ff', fontSize: 12 };
const STATUS_COLORS: Record<string, string> = { landed: COLORS.green, departed: COLORS.blue, boarding: COLORS.amber, taxiing: COLORS.cyan, approaching: COLORS.purple, 'en-route': '#8b6cf3', scheduled: '#9d50de', delayed: COLORS.orange, cancelled: COLORS.red, diverted: COLORS.pink };

const AnalyticsPage: React.FC = () => {
  const { selectedAirport } = useApp();
  const [dateRange, setDateRange] = useState<DateRange>('today');
  const [customFrom, setCustomFrom] = useState('');
  const [customTo, setCustomTo] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);

  const flights = useMemo(() => DEMO_FLIGHTS.filter((flight) => flight.origin === selectedAirport.iata || flight.destination === selectedAirport.iata), [selectedAirport.iata]);
  const arrivals = flights.filter((flight) => flight.movementType === 'arrival').length;
  const departures = flights.length - arrivals;
  const delayedFlights = flights.filter((flight) => flight.delayMinutes > 0);
  const cancelled = flights.filter((flight) => flight.status === 'cancelled').length;
  const onTimeCount = flights.filter((flight) => flight.delayMinutes === 0 && flight.status !== 'cancelled').length;
  const onTimePercent = flights.length ? Math.round(onTimeCount / flights.length * 100) : 0;
  const averageDelay = delayedFlights.length ? Math.round(delayedFlights.reduce((total, flight) => total + flight.delayMinutes, 0) / delayedFlights.length) : 0;

  const runwayData = useMemo(() => selectedAirport.runways.map((runway, index) => {
    const assigned = flights.filter((flight) => flight.runwayId === runway.id).length;
    const value = runway.status === 'closed' || runway.status === 'maintenance' ? 0 : Math.min(96, (runway.status === 'occupied' ? 73 : 59) + assigned * 7 + index * 4);
    return { id: runway.id, name: runway.identifier, value, available: 100 - value, status: runway.status };
  }), [selectedAirport.runways, flights]);
  const averageUtilization = runwayData.length ? Math.round(runwayData.reduce((sum, runway) => sum + runway.value, 0) / runwayData.length) : 0;
  const highestRunway = [...runwayData].sort((a, b) => b.value - a.value)[0];

  const hourlyData = useMemo(() => Array.from({ length: 18 }, (_, index) => {
    const hour = index + 6;
    const hourFlights = flights.filter((flight) => new Date(flight.scheduledTime).getHours() === hour);
    return { hour: `${String(hour).padStart(2, '0')}:00`, arrivals: hourFlights.filter((flight) => flight.movementType === 'arrival').length, departures: hourFlights.filter((flight) => flight.movementType === 'departure').length };
  }), [flights]);

  const airlineData = useMemo(() => {
    const counts = new Map<string, number>();
    flights.forEach((flight) => counts.set(flight.airlineId, (counts.get(flight.airlineId) || 0) + 1));
    return [...counts.entries()].map(([id, count]) => ({ name: AIRLINES.find((airline) => airline.id === id)?.name || id, value: count, color: AIRLINES.find((airline) => airline.id === id)?.color || COLORS.cyan, percent: flights.length ? Math.round(count / flights.length * 100) : 0 })).sort((a, b) => b.value - a.value);
  }, [flights]);

  const statusData = useMemo(() => {
    const counts = new Map<string, number>();
    flights.forEach((flight) => counts.set(flight.status, (counts.get(flight.status) || 0) + 1));
    return [...counts.entries()].map(([status, count]) => ({ name: status.replace('-', ' '), value: count, percent: flights.length ? Math.round(count / flights.length * 100) : 0, color: STATUS_COLORS[status] || COLORS.gray })).sort((a, b) => b.value - a.value);
  }, [flights]);

  const delayData = useMemo(() => {
    const bands = [
      { name: '≤ 5 min', matches: (flight: Flight) => flight.delayMinutes <= 5, color: COLORS.purple },
      { name: '6 – 15 min', matches: (flight: Flight) => flight.delayMinutes > 5 && flight.delayMinutes <= 15, color: '#a43bea' },
      { name: '16 – 30 min', matches: (flight: Flight) => flight.delayMinutes > 15 && flight.delayMinutes <= 30, color: '#8733e4' },
      { name: '31 – 60 min', matches: (flight: Flight) => flight.delayMinutes > 30 && flight.delayMinutes <= 60, color: '#702bda' },
      { name: '> 60 min', matches: (flight: Flight) => flight.delayMinutes > 60, color: '#5e22ca' },
    ];
    return bands.map((band) => ({ name: band.name, percent: flights.length ? Math.round(flights.filter(band.matches).length / flights.length * 100) : 0, count: flights.filter(band.matches).length, color: band.color }));
  }, [flights]);

  const rangeLength = dateRange === 'today' ? 1 : dateRange === '30d' ? 30 : dateRange === 'custom' ? 7 : 7;
  const movementHistory = useMemo(() => {
    const factors = [0.82, 0.94, 0.88, 0.97, 0.9, 1.03, 1.08, 1.13, 1.02, 0.96, 1.04, 1.12, 0.99, 1.06, 1.16, 1.1, 1.21, 1.14, 1.08, 1.18, 1.23, 1.12, 1.2, 1.27, 1.19, 1.31, 1.25, 1.37, 1.32, 1.43];
    const days = rangeLength;
    return Array.from({ length: days }, (_, index) => {
      const date = new Date(); date.setDate(date.getDate() - (days - index - 1));
      const total = Math.max(0, Math.round(flights.length * factors[(30 - days + index) % factors.length]));
      const arrivalCount = Math.round(total * (flights.length ? arrivals / flights.length : 0.5));
      return { date: date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }), arrivals: arrivalCount, departures: total - arrivalCount, total };
    });
  }, [rangeLength, flights.length, arrivals]);

  const monthlyData = useMemo(() => {
    const months = ['Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov'];
    const factors = [.64, .73, .71, .85, .94, .82, .9, 1];
    return months.map((month, index) => { const total = Math.max(flights.length, Math.round(Math.max(1, flights.length) * factors[index] * 2.4)); const arrivalCount = Math.round(total * (flights.length ? arrivals / flights.length : .5)); return { month, arrivals: arrivalCount, departures: total - arrivalCount }; });
  }, [flights.length, arrivals]);

  const reportRows = useMemo(() => [
    ['Airport', selectedAirport.iata], ['Total movements', flights.length], ['Arrivals', arrivals], ['Departures', departures], ['Delayed flights', delayedFlights.length], ['Average delay among delayed flights (min)', averageDelay], ['On-time flights (%)', onTimePercent], ['Runway utilization estimate (%)', averageUtilization],
  ], [selectedAirport.iata, flights.length, arrivals, departures, delayedFlights.length, averageDelay, onTimePercent, averageUtilization]);
  const exportReport = (reportName = 'airport-analytics') => {
    const rows = [['Report', reportName], ['Generated', new Date().toLocaleString()], ...reportRows];
    const csv = rows.map((row) => row.map((value) => `"${String(value).replace(/"/g, '""')}"`).join(',')).join('\n');
    const link = document.createElement('a'); link.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' })); link.download = `${selectedAirport.iata.toLowerCase()}-${reportName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.csv`; link.click(); URL.revokeObjectURL(link.href); setMenuOpen(false);
  };

  const kpis = [
    { label: 'Total Movements', value: flights.length, icon: Plane, color: 'cyan', note: 'Current demo schedule' },
    { label: 'Arrivals', value: arrivals, icon: ArrowDownLeft, color: 'green', note: 'Inbound movements' },
    { label: 'Departures', value: departures, icon: ArrowUpRight, color: 'amber', note: 'Outbound movements' },
    { label: 'Average Delay', value: `${averageDelay} min`, icon: Clock3, color: 'purple', note: 'Delayed flights only' },
    { label: 'On-Time Performance', value: `${onTimePercent}%`, icon: CheckCircle2, color: 'green', note: `${onTimeCount} on-time flights` },
    { label: 'Runway Utilization', value: `${averageUtilization}%`, icon: ScheduleRunwayIcon, color: 'blue', note: `${selectedAirport.runways.length} runways · estimate` },
  ];
  const reports = [
    { label: 'Daily Airport Operations Report', icon: FileText },
    { label: 'Flight Delay Report', icon: Clock3 },
    { label: 'Runway Utilization Report', icon: Gauge },
    { label: 'Airport Activity Report', icon: Building2 },
  ];
  const insights = [
    { icon: TrendingUp, text: `On-time performance is ${onTimePercent}% across the current sample schedule.`, color: 'green' },
    { icon: Clock3, text: `${delayedFlights.length} delayed flights; average delay ${averageDelay} minutes.`, color: 'cyan' },
    { icon: ScheduleRunwayIcon, text: highestRunway ? `${highestRunway.name} has the highest estimated utilization at ${highestRunway.value}%.` : 'No runway utilization data is available.', color: 'purple' },
    { icon: Plane, text: `${arrivals} arrivals and ${departures} departures are in the airport sample.`, color: 'blue' },
  ];

  return <div className="flex min-h-0 flex-1 flex-col overflow-hidden bg-[#050d1d]">
    <TopBar title="Analytics & Reports" subtitle={`${selectedAirport.iata} – ${selectedAirport.city}`} />
    <main className="analytics-management-page">
      <header className="analytics-page-title"><div><h1>Analytics & Reports</h1><p>Operational insights, performance analysis and airport reports</p></div><div className="analytics-page-actions"><nav>{([{ id: 'today', label: 'Today' }, { id: '7d', label: 'Last 7 Days' }, { id: '30d', label: 'Last 30 Days' }, { id: 'custom', label: 'Custom Range' }] as const).map(({ id, label }) => <button key={id} className={dateRange === id ? 'active' : ''} onClick={() => setDateRange(id)}>{id === 'custom' && <CalendarDays size={13} />}{label}</button>)}</nav><div className="analytics-report-menu"><button className="analytics-generate-button" onClick={() => exportReport()}><FileText size={14} /> Generate Report <span onClick={(event) => { event.stopPropagation(); setMenuOpen((open) => !open); }}>⌄</span></button>{menuOpen && <div className="analytics-report-dropdown">{reports.map((report) => <button key={report.label} onClick={() => exportReport(report.label)}><report.icon size={13} />{report.label}</button>)}</div>}</div></div></header>
      {dateRange === 'custom' && <div className="analytics-custom-range"><span>Custom reporting period</span><label>From <input type="date" value={customFrom} onChange={(event) => setCustomFrom(event.target.value)} /></label><label>To <input type="date" value={customTo} onChange={(event) => setCustomTo(event.target.value)} /></label><small>Historical metrics are illustrative in demo mode.</small></div>}

      <section className="analytics-kpi-grid">{kpis.map(({ label, value, icon: Icon, color, note }) => <article className="analytics-kpi" key={label}><span className={`analytics-kpi-icon ${color}`}><Icon size={21} /></span><span><small>{label}</small><strong>{value}</strong><em>{note}</em></span></article>)}</section>

      <section className="analytics-chart-grid analytics-chart-row-one">
        <article className="analytics-panel"><header><h2>Hourly Arrivals & Departures</h2><div className="analytics-key"><span><i className="cyan" />Arrivals</span><span><i className="purple" />Departures</span></div></header><div className="analytics-chart-area"><ResponsiveContainer width="100%" height="100%"><BarChart data={hourlyData} margin={{ top: 9, right: 5, left: -21, bottom: 0 }}><CartesianGrid stroke="#28405e" strokeDasharray="3 4" vertical={false} /><XAxis dataKey="hour" tick={{ fill: '#a6b7ce', fontSize: 10 }} tickLine={false} axisLine={false} interval={2} /><YAxis allowDecimals={false} tick={{ fill: '#9aabc2', fontSize: 10 }} tickLine={false} axisLine={false} /><Tooltip contentStyle={TOOLTIP_STYLE} /><Bar dataKey="arrivals" name="Arrivals" fill={COLORS.cyan} radius={[3, 3, 0, 0]} /><Bar dataKey="departures" name="Departures" fill={COLORS.purple} radius={[3, 3, 0, 0]} /></BarChart></ResponsiveContainer></div><footer>Counts are grouped from scheduled demo flights by local departure/arrival time.</footer></article>
        <article className="analytics-panel"><header><h2>Daily Flight Movements ({dateRange === 'today' ? 'Today' : dateRange === '30d' ? 'Last 30 Days' : 'Last 7 Days'})</h2><span className="analytics-panel-tag">Illustrative trend</span></header><div className="analytics-chart-area"><ResponsiveContainer width="100%" height="100%"><LineChart data={movementHistory} margin={{ top: 10, right: 9, left: -18, bottom: 0 }}><CartesianGrid stroke="#28405e" strokeDasharray="3 4" vertical={false} /><XAxis dataKey="date" tick={{ fill: '#a6b7ce', fontSize: 10 }} tickLine={false} axisLine={false} interval={dateRange === '30d' ? 4 : 0} /><YAxis allowDecimals={false} tick={{ fill: '#9aabc2', fontSize: 10 }} tickLine={false} axisLine={false} /><Tooltip contentStyle={TOOLTIP_STYLE} /><Line type="monotone" dataKey="total" name="Movements" stroke={COLORS.cyan} strokeWidth={2} dot={{ r: 2, fill: COLORS.cyan }} activeDot={{ r: 4 }} /></LineChart></ResponsiveContainer></div><footer>History is simulated from current sample totals; no historical feed is connected.</footer></article>
        <article className="analytics-panel"><header><h2>Flight Status Distribution</h2></header><div className="analytics-donut-layout"><div className="analytics-donut-wrap"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={statusData} dataKey="value" nameKey="name" innerRadius="63%" outerRadius="92%" paddingAngle={2} stroke="none">{statusData.map((entry) => <Cell key={entry.name} fill={entry.color} />)}</Pie><Tooltip contentStyle={TOOLTIP_STYLE} /></PieChart></ResponsiveContainer><div className="analytics-donut-center"><strong>{flights.length}</strong><small>Flights</small></div></div><div className="analytics-donut-legend">{statusData.map((entry) => <div key={entry.name}><i style={{ background: entry.color }} /><span>{entry.name}</span><b>{entry.percent}%</b></div>)}</div></div></article>
      </section>

      <section className="analytics-chart-grid analytics-chart-row-two">
        <article className="analytics-panel"><header><h2>Runway Utilization Comparison</h2><span className="analytics-panel-tag">Estimate</span></header><div className="analytics-utilization-list">{runwayData.map((runway, index) => <div className="analytics-utilization-row" key={runway.id}><b>R{index + 1} <small>({runway.name})</small></b><div><i style={{ width: `${runway.value}%` }} /></div><strong>{runway.value}%</strong></div>)}</div><footer><span className="analytics-util-legend"><i />Utilization</span><span className="analytics-util-legend"><i className="empty" />Available</span></footer></article>
        <article className="analytics-panel"><header><h2>Airline-wise Flight Distribution</h2></header><div className="analytics-donut-layout airline-distribution"><div className="analytics-donut-wrap"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={airlineData} dataKey="value" nameKey="name" innerRadius="62%" outerRadius="92%" paddingAngle={2} stroke="none">{airlineData.map((entry) => <Cell key={entry.name} fill={entry.color} />)}</Pie><Tooltip contentStyle={TOOLTIP_STYLE} /></PieChart></ResponsiveContainer><div className="analytics-donut-center"><strong>{flights.length}</strong><small>Flights</small></div></div><div className="analytics-donut-legend">{airlineData.slice(0, 6).map((entry) => <div key={entry.name}><i style={{ background: entry.color }} /><span>{entry.name}</span><b>{entry.percent}%</b></div>)}</div></div></article>
        <article className="analytics-panel"><header><h2>Delay Distribution</h2></header><div className="analytics-chart-area"><ResponsiveContainer width="100%" height="100%"><BarChart data={delayData} margin={{ top: 12, right: 5, left: -20, bottom: 0 }}><CartesianGrid stroke="#28405e" strokeDasharray="3 4" vertical={false} /><XAxis dataKey="name" tick={{ fill: '#c0cde0', fontSize: 7 }} tickLine={false} axisLine={false} /><YAxis unit="%" domain={[0, 100]} tick={{ fill: '#9aabc2', fontSize: 8 }} tickLine={false} axisLine={false} /><Tooltip contentStyle={TOOLTIP_STYLE} formatter={(value: number, _name: string, item: { payload?: { count?: number } }) => [`${value}% · ${item.payload?.count ?? 0} flights`, 'Share']} /><Bar dataKey="percent" name="Share" radius={[4, 4, 0, 0]}>{delayData.map((entry) => <Cell key={entry.name} fill={entry.color} />)}</Bar></BarChart></ResponsiveContainer></div></article>
      </section>

      <section className="analytics-chart-grid analytics-chart-row-three">
        <article className="analytics-panel"><header><h2>Traffic Trend (Monthly)</h2><div className="analytics-key"><span><i className="cyan" />Arrivals</span><span><i className="purple" />Departures</span></div></header><div className="analytics-chart-area"><ResponsiveContainer width="100%" height="100%"><LineChart data={monthlyData} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}><defs><linearGradient id="monthlyArrival" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={COLORS.cyan} stopOpacity={.28} /><stop offset="100%" stopColor={COLORS.cyan} stopOpacity={0} /></linearGradient><linearGradient id="monthlyDeparture" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={COLORS.purple} stopOpacity={.28} /><stop offset="100%" stopColor={COLORS.purple} stopOpacity={0} /></linearGradient></defs><CartesianGrid stroke="#28405e" strokeDasharray="3 4" vertical={false} /><XAxis dataKey="month" tick={{ fill: '#a6b7ce', fontSize: 8 }} tickLine={false} axisLine={false} /><YAxis tick={{ fill: '#9aabc2', fontSize: 8 }} tickLine={false} axisLine={false} /><Tooltip contentStyle={TOOLTIP_STYLE} /><Line type="monotone" dataKey="arrivals" name="Arrivals" stroke={COLORS.cyan} strokeWidth={2} dot={{ r: 2 }} fill="url(#monthlyArrival)" /><Line type="monotone" dataKey="departures" name="Departures" stroke={COLORS.purple} strokeWidth={2} dot={{ r: 2 }} fill="url(#monthlyDeparture)" /></LineChart></ResponsiveContainer></div><footer>Illustrative monthly trend; historical operations data is unavailable.</footer></article>
        <article className="analytics-panel analytics-insights-panel"><header><h2><TrendingUp size={15} /> Key Insights</h2></header><div>{insights.map(({ icon: Icon, text, color }, index) => <div className="analytics-insight" key={index}><Icon size={17} className={color} /><span>{text}</span></div>)}</div></article>
        <article className="analytics-panel analytics-reports-panel"><header><h2><FileText size={14} /> Reports</h2></header><div>{reports.map(({ label, icon: Icon }) => <div className="analytics-report-row" key={label}><Icon size={14} /><span>{label}</span><button onClick={() => exportReport(label)}><Download size={11} /> Generate</button></div>)}</div></article>
      </section>
      <div className="analytics-demo-note"><span>DEMO DATA</span>Live operational history is not connected. Current counts use sample flights; trend charts are illustrative.</div>
    </main>
  </div>;
};

const ScheduleRunwayIcon: React.FC<{ size?: number }> = ({ size = 18 }) => <span className="analytics-runway-glyph" style={{ width: size, height: size }}>╱╲</span>;

export default AnalyticsPage;
