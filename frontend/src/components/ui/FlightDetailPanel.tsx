import React from 'react';
import { AlertTriangle, ArrowDownLeft, ArrowUpRight, Clock3, Hash, MapPin, Plane, Radio, X } from 'lucide-react';
import { useApp } from '../../hooks/useAppContext';
import { DEMO_FLIGHTS } from '../../data/flights';
import { AIRLINES } from '../../data/airlines';
import { formatTime, getStatusBadge } from '../../services/dataService';
import { AIRPORTS } from '../../data/airports';
import AirlineLogo from './AirlineLogo';

const FlightDetailPanel: React.FC<{ embedded?: boolean }> = ({ embedded = false }) => {
  const { selectedFlightId, setSelectedFlightId } = useApp();
  const flight = DEMO_FLIGHTS.find((item) => item.id === selectedFlightId);
  const airline = flight ? AIRLINES.find((item) => item.id === flight.airlineId) : undefined;
  const originAirport = flight ? AIRPORTS.find((item) => item.iata === flight.origin) : undefined;
  const destinationAirport = flight ? AIRPORTS.find((item) => item.iata === flight.destination) : undefined;
  const shellClass = embedded ? 'flight-detail-card' : 'fixed right-4 top-16 z-30 w-72';

  if (!flight) return embedded ? <div className={shellClass}><div className="flight-detail-empty"><Plane size={23} /><strong>Select an aircraft</strong><span>Choose a plane in the 3D view or a flight row to inspect its operation.</span></div></div> : null;

  return <div className={shellClass}>
    <div className="flight-detail-head">
      <div><div className="flight-detail-kicker">Flight details</div><h2>{flight.flightNumber}</h2></div>
      <button onClick={() => setSelectedFlightId(null)} title="Clear selected flight"><X size={16} /></button>
    </div>
    <div className="flight-detail-body">
      <div className="flight-airline-heading">
        <div className="flight-airline-logo" style={{ color: airline?.color || '#3db8ff', borderColor: `${airline?.color || '#3db8ff'}55`, background: '#fff' }}><AirlineLogo airlineId={airline?.id} alt={airline?.name || 'Airline'} /></div>
        <div className="min-w-0"><strong>{airline?.name || 'Unknown airline'}</strong><small>{flight.aircraftType}</small></div>
        <span className={`flight-detail-status ${flight.movementType}`}>{flight.movementType}</span>
      </div>
      <div className="flight-route-box">
        <div><strong>{flight.origin}</strong><small>{originAirport?.city || flight.originCity}</small></div>
        <span className="route-direction">{flight.movementType === 'arrival' ? <ArrowDownLeft size={17} /> : <ArrowUpRight size={17} />}<i /></span>
        <div className="route-destination"><strong>{flight.destination}</strong><small>{destinationAirport?.city || flight.destinationCity}</small></div>
      </div>
      <div className="flight-detail-list">
        <DetailLine icon={<Clock3 size={14} />} label="Scheduled" value={formatTime(flight.scheduledTime)} />
        <DetailLine icon={<Clock3 size={14} />} label="Estimated" value={formatTime(flight.estimatedTime)} />
        <DetailLine icon={<Clock3 size={14} />} label="Actual" value={flight.actualTime ? formatTime(flight.actualTime) : '—'} />
        <DetailLine icon={<Hash size={14} />} label="Assigned runway" value={flight.runwayId ? flight.runwayId.split('-').slice(1).join('-').toUpperCase() : 'Unassigned'} />
        <DetailLine icon={<Radio size={14} />} label="Status" value={<span className={`flight-status ${getStatusBadge(flight.status)}`}>{flight.status.replace('-', ' ')}</span>} />
        {flight.gate && <DetailLine icon={<MapPin size={14} />} label="Gate" value={flight.gate} />}
        {flight.delayMinutes > 0 && <DetailLine icon={<AlertTriangle size={14} />} label="Delay" value={`+${flight.delayMinutes} min`} warning />}
      </div>
      <div className="flight-detail-foot"><span className="demo-pill">DEMO</span><span>Flight data is illustrative</span></div>
    </div>
  </div>;
};

const DetailLine: React.FC<{ icon: React.ReactNode; label: string; value: React.ReactNode; warning?: boolean }> = ({ icon, label, value, warning }) => (
  <div className={`flight-detail-line ${warning ? 'warning' : ''}`}><span className="detail-line-icon">{icon}</span><span className="detail-line-label">{label}</span><strong>{value}</strong></div>
);

export default FlightDetailPanel;
