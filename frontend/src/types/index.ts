// Core TypeScript interfaces for AirPortOpt

export type FlightStatus =
  | 'scheduled'
  | 'boarding'
  | 'departed'
  | 'en-route'
  | 'approaching'
  | 'landed'
  | 'taxiing'
  | 'delayed'
  | 'cancelled'
  | 'diverted';

export type MovementType = 'arrival' | 'departure' | 'taxiing' | 'parking';
export type RunwayStatus = 'available' | 'occupied' | 'closed' | 'maintenance';
export type AircraftCategory = 'A' | 'B' | 'C' | 'D' | 'E' | 'F';

export interface Runway {
  id: string;
  identifier: string;          // e.g. "10L/28R"
  primaryEnd: string;          // e.g. "10L"
  secondaryEnd: string;        // e.g. "28R"
  lengthM: number;
  widthM: number;
  surface: string;             // e.g. "Asphalt"
  status: RunwayStatus;
  currentAircraft?: string;    // flight number
  nextMovement?: string;       // description
  ilsAvailable: boolean;
  lighting: boolean;
  heading: number;             // magnetic heading of primary end
}

export interface Terminal {
  id: string;
  name: string;
  gates: number;
  international: boolean;
  domestic: boolean;
}

export interface Airport {
  id: string;
  iata: string;
  icao: string;
  name: string;
  city: string;
  state: string;
  lat: number;
  lng: number;
  elevation: number;           // feet MSL
  timezone: string;
  runways: Runway[];
  terminals: Terminal[];
  totalGates: number;
  annualPassengers?: number;   // millions
  hasDetailedModel: boolean;
  description: string;
}

export interface Airline {
  id: string;
  iata: string;
  icao: string;
  name: string;
  callsign: string;
  country: string;
  color: string;               // brand color hex
  logoUrl?: string;
}

export interface Aircraft {
  id: string;
  registration: string;
  type: string;                // e.g. "Boeing 737-800"
  icaoType: string;            // e.g. "B738"
  category: AircraftCategory;
  seatingCapacity: number;
  rangeKm: number;
  airlineId: string;
  status: 'airborne' | 'ground' | 'pushback' | 'taxiing';
  position?: [number, number, number]; // 3D position in scene
  heading?: number;
}

export interface FlightMovement {
  id: string;
  flightId: string;
  movementType: MovementType;
  runwayId?: string;
  startTime: Date;
  endTime?: Date;
  pathPoints: [number, number, number][];
  speed: number;               // knots
  status: 'pending' | 'active' | 'completed';
}

export interface FlightPath {
  id: string;
  flightId: string;
  movementType: MovementType;
  points: [number, number, number][];
  color: string;
  animated: boolean;
}

export interface Flight {
  id: string;
  flightNumber: string;
  airlineId: string;
  aircraftId: string;
  origin: string;              // IATA code
  destination: string;        // IATA code
  originCity: string;
  destinationCity: string;
  movementType: 'arrival' | 'departure';
  scheduledTime: string;       // ISO string
  estimatedTime: string;
  actualTime?: string;
  status: FlightStatus;
  runwayId?: string;
  gate?: string;
  delayMinutes: number;
  aircraftType: string;
  remarks?: string;
}

export interface DashboardStats {
  totalFlights: number;
  arrivals: number;
  departures: number;
  delayed: number;
  activeRunways: number;
  aircraftOnGround: number;
  onTime: number;
  cancelled: number;
}

export interface HourlyTraffic {
  hour: string;
  arrivals: number;
  departures: number;
  total: number;
}

export interface RunwayUtilization {
  runwayId: string;
  identifier: string;
  utilization: number;         // percentage 0-100
  movements: number;
}

// API Integration interfaces for future use
export interface ApiConfig {
  aviationstackKey?: string;
  openskyUsername?: string;
  openskyPassword?: string;
  baseUrl?: string;
}

export interface DataSourceStatus {
  source: 'LIVE' | 'DEMO' | 'UNAVAILABLE';
  lastUpdated?: Date;
  message?: string;
}

export type ViewMode = '3d' | 'top-down';
export type LayerVisibility = {
  runways: boolean;
  taxiways: boolean;
  terminals: boolean;
  aircraft: boolean;
  flightPaths: boolean;
  lighting: boolean;
  labels: boolean;
};
