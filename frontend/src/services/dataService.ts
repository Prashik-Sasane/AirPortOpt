import type { DataSourceStatus, DashboardStats, HourlyTraffic, RunwayUtilization } from '../types';
import { DEMO_FLIGHTS } from '../data/flights';
import { AIRPORTS } from '../data/airports';

// Data source status - replace with live API check in production
export const getDataSourceStatus = (): DataSourceStatus => ({
  source: 'DEMO',
  lastUpdated: new Date(),
  message: 'Displaying demonstration data. Connect Aviationstack or OpenSky API for live tracking.',
});

export const getDashboardStats = (airportId: string): DashboardStats => {
  const airport = AIRPORTS.find((a) => a.id === airportId);
  const iata = airport?.iata || 'DEL';
  const flights = DEMO_FLIGHTS.filter(
    (f) => f.origin === iata || f.destination === iata
  );

  const arrivals = flights.filter((f) => f.movementType === 'arrival').length;
  const departures = flights.filter((f) => f.movementType === 'departure').length;
  const delayed = flights.filter((f) => f.delayMinutes > 0).length;
  const cancelled = flights.filter((f) => f.status === 'cancelled').length;
  const onTime = flights.filter((f) => f.delayMinutes === 0 && f.status !== 'cancelled').length;
  const activeRunways = airport?.runways.filter((r) => r.status !== 'closed' && r.status !== 'maintenance').length || 0;
  const aircraftOnGround = flights.filter(
    (f) => f.status === 'landed' || f.status === 'taxiing' || f.status === 'boarding'
  ).length;

  return {
    totalFlights: flights.length,
    arrivals,
    departures,
    delayed,
    activeRunways,
    aircraftOnGround,
    onTime,
    cancelled,
  };
};

export const getHourlyTraffic = (): HourlyTraffic[] => {
  const hours = [
    '06', '07', '08', '09', '10', '11', '12', '13',
    '14', '15', '16', '17', '18', '19', '20', '21', '22', '23',
  ];
  return hours.map((h) => {
    const arrivals = Math.floor(Math.random() * 8) + 2;
    const departures = Math.floor(Math.random() * 8) + 2;
    return { hour: `${h}:00`, arrivals, departures, total: arrivals + departures };
  });
};

export const getRunwayUtilization = (airportId: string): RunwayUtilization[] => {
  const airport = AIRPORTS.find((a) => a.id === airportId);
  if (!airport) return [];
  return airport.runways.map((r) => ({
    runwayId: r.id,
    identifier: r.identifier,
    utilization: r.status === 'closed' ? 0 : r.status === 'maintenance' ? 0 : Math.floor(Math.random() * 40) + 50,
    movements: r.status === 'closed' ? 0 : Math.floor(Math.random() * 15) + 5,
  }));
};

// Placeholder for future API integration
// eslint-disable-next-line @typescript-eslint/no-unused-vars
export const fetchLiveFlights = async (_airportIcao: string): Promise<never> => {
  throw new Error('Live API not configured. Set VITE_AVIATIONSTACK_KEY in .env to enable live data.');
};

export const formatTime = (isoString: string): string => {
  try {
    return new Date(isoString).toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    });
  } catch {
    return '--:--';
  }
};

export const getDelayColor = (minutes: number): string => {
  if (minutes === 0) return 'text-green-400';
  if (minutes <= 15) return 'text-yellow-400';
  if (minutes <= 45) return 'text-orange-400';
  return 'text-red-400';
};

export const getStatusColor = (status: string): string => {
  const map: Record<string, string> = {
    scheduled: 'text-blue-400',
    boarding: 'text-cyan-400',
    departed: 'text-green-400',
    'en-route': 'text-green-300',
    approaching: 'text-yellow-300',
    landed: 'text-green-400',
    taxiing: 'text-cyan-300',
    delayed: 'text-orange-400',
    cancelled: 'text-red-400',
    diverted: 'text-purple-400',
  };
  return map[status] || 'text-gray-400';
};

export const getStatusBadge = (status: string): string => {
  const map: Record<string, string> = {
    scheduled: 'bg-blue-900/50 text-blue-300 border border-blue-700/50',
    boarding: 'bg-cyan-900/50 text-cyan-300 border border-cyan-700/50',
    departed: 'bg-green-900/50 text-green-300 border border-green-700/50',
    'en-route': 'bg-green-900/40 text-green-300 border border-green-700/40',
    approaching: 'bg-yellow-900/50 text-yellow-300 border border-yellow-700/50',
    landed: 'bg-emerald-900/50 text-emerald-300 border border-emerald-700/50',
    taxiing: 'bg-teal-900/50 text-teal-300 border border-teal-700/50',
    delayed: 'bg-orange-900/50 text-orange-300 border border-orange-700/50',
    cancelled: 'bg-red-900/50 text-red-300 border border-red-700/50',
    diverted: 'bg-purple-900/50 text-purple-300 border border-purple-700/50',
  };
  return map[status] || 'bg-gray-800 text-gray-400';
};
