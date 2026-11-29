import type { Airline } from '../types';

export const AIRLINES: Airline[] = [
  {
    id: 'ai',
    iata: 'AI',
    icao: 'AIC',
    name: 'Air India',
    callsign: 'AIRINDIA',
    country: 'India',
    color: '#E31B23',
  },
  {
    id: '6e',
    iata: '6E',
    icao: 'IGO',
    name: 'IndiGo',
    callsign: 'IFLY',
    country: 'India',
    color: '#1B75BC',
  },
  {
    id: 'sg',
    iata: 'SG',
    icao: 'SEJ',
    name: 'SpiceJet',
    callsign: 'SPICEJET',
    country: 'India',
    color: '#FF5500',
  },
  {
    id: 'uk',
    iata: 'UK',
    icao: 'VTI',
    name: 'Vistara',
    callsign: 'VISTARA',
    country: 'India',
    color: '#4B1E6B',
  },
  {
    id: 'g8',
    iata: 'G8',
    icao: 'GOW',
    name: 'Go First',
    callsign: 'GOAIR',
    country: 'India',
    color: '#E91E8C',
  },
  {
    id: 'ix',
    iata: 'IX',
    icao: 'AXB',
    name: 'Air India Express',
    callsign: 'EXPRES',
    country: 'India',
    color: '#E31B23',
  },
  {
    id: 'qa',
    iata: 'QR',
    icao: 'QTR',
    name: 'Qatar Airways',
    callsign: 'QATARI',
    country: 'Qatar',
    color: '#5C1244',
  },
  {
    id: 'ek',
    iata: 'EK',
    icao: 'UAE',
    name: 'Emirates',
    callsign: 'EMIRATES',
    country: 'UAE',
    color: '#D71921',
  },
  {
    id: 'ba',
    iata: 'BA',
    icao: 'BAW',
    name: 'British Airways',
    callsign: 'SPEEDBIRD',
    country: 'UK',
    color: '#075AAA',
  },
  {
    id: 'sg2',
    iata: 'SG',
    icao: 'SKY',
    name: 'SkyShuttle',
    callsign: 'SKYSHUTTLE',
    country: 'India',
    color: '#00A86B',
  },
];

export const getAirline = (id: string): Airline | undefined =>
  AIRLINES.find((a) => a.id === id);

export const getAirlineByIata = (iata: string): Airline | undefined =>
  AIRLINES.find((a) => a.iata === iata);
