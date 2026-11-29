import React, { useState, useRef, useEffect } from 'react';
import { Search, X, MapPin, Plane, ChevronRight } from 'lucide-react';
import { AIRPORTS } from '../../data/airports';
import { useApp } from '../../hooks/useAppContext';
import type { Airport } from '../../types';

interface AirportSelectorProps {
  onClose: () => void;
}

const AirportSelector: React.FC<AirportSelectorProps> = ({ onClose }) => {
  const { setSelectedAirport, selectedAirport } = useApp();
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const filtered = AIRPORTS.filter((a) => {
    const q = query.toLowerCase();
    return (
      a.name.toLowerCase().includes(q) ||
      a.city.toLowerCase().includes(q) ||
      a.iata.toLowerCase().includes(q) ||
      a.icao.toLowerCase().includes(q) ||
      a.state.toLowerCase().includes(q)
    );
  });

  const handleSelect = (airport: Airport) => {
    setSelectedAirport(airport);
    onClose();
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div className="bg-[#040e22] border border-slate-700/80 rounded-xl shadow-2xl w-full max-w-lg mx-4 animate-fade-in">
        {/* Header */}
        <div className="flex items-center gap-3 p-4 border-b border-slate-800/80">
          <Search size={16} className="text-slate-400 flex-shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Search airports by name, city, IATA, ICAO…"
            className="flex-1 bg-transparent text-sm text-gray-200 placeholder-slate-500 outline-none"
          />
          <button onClick={onClose} className="p-1 text-slate-500 hover:text-slate-200 transition-colors">
            <X size={16} />
          </button>
        </div>

        {/* Results */}
        <div className="max-h-80 overflow-y-auto py-2">
          {filtered.length === 0 ? (
            <div className="px-4 py-8 text-center text-slate-500 text-sm">No airports found</div>
          ) : (
            filtered.map((airport) => (
              <button
                key={airport.id}
                onClick={() => handleSelect(airport)}
                className={`w-full text-left flex items-center gap-3 px-4 py-3 hover:bg-slate-800/60 transition-colors
                  ${airport.id === selectedAirport.id ? 'bg-cyan-900/20 border-l-2 border-cyan-500' : ''}`}
              >
                <div className="w-10 h-10 flex-shrink-0 bg-[#0a1930] border border-slate-700/60 rounded-lg flex flex-col items-center justify-center">
                  <span className="text-xs font-bold text-cyan-400 leading-none">{airport.iata}</span>
                  <span className="text-[8px] text-slate-500 leading-none mt-0.5">{airport.icao}</span>
                </div>

                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium text-gray-200 truncate">{airport.name}</div>
                  <div className="flex items-center gap-2 mt-0.5">
                    <div className="flex items-center gap-1 text-[11px] text-slate-400">
                      <MapPin size={9} />
                      {airport.city}, {airport.state}
                    </div>
                    <div className="flex items-center gap-1 text-[11px] text-slate-500">
                      <Plane size={9} />
                      {airport.runways.length} runway{airport.runways.length !== 1 ? 's' : ''}
                    </div>
                  </div>
                </div>

                <ChevronRight size={14} className="text-slate-600 flex-shrink-0" />
              </button>
            ))
          )}
        </div>

        {/* Footer */}
        <div className="px-4 py-2 border-t border-slate-800/80 text-[10px] text-slate-600">
          {filtered.length} of {AIRPORTS.length} Indian airports
        </div>
      </div>
    </div>
  );
};

export default AirportSelector;
