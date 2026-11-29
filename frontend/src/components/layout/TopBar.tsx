import React, { useState } from 'react';
import { Bell, CalendarDays, ChevronDown, Settings, UserRound } from 'lucide-react';
import { useApp } from '../../hooks/useAppContext';
import AirportSelector from '../ui/AirportSelector';

interface TopBarProps {
  title: string;
  subtitle?: string;
}

const TopBar: React.FC<TopBarProps> = ({ title, subtitle }) => {
  const { dataSourceStatus, selectedAirport } = useApp();
  const [showAirportSelector, setShowAirportSelector] = useState(false);
  const today = new Date().toLocaleDateString('en-IN', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' });

  return <>
    <header className="app-topbar">
      <div className="topbar-title-block">
        <span className={`topbar-live-indicator ${dataSourceStatus.source === 'LIVE' ? '' : 'demo'}`} />
        <div><h1>{title}</h1>{subtitle && <p>{subtitle}</p>}</div>
      </div>
      <button className="airport-top-select" onClick={() => setShowAirportSelector(true)} title="Choose airport">
        <span className="airport-flag">🇮🇳</span>
        <span className="airport-top-copy"><strong>{selectedAirport.city} ({selectedAirport.iata})</strong><small>{selectedAirport.name}</small></span>
        <ChevronDown size={15} />
      </button>
      <div className="topbar-spacer" />
      <div className="topbar-date"><CalendarDays size={16} /><span>{today}</span><ChevronDown size={13} /></div>
      <div className={`operations-badge ${dataSourceStatus.source === 'LIVE' ? 'is-live' : 'is-demo'}`}><span />{dataSourceStatus.source === 'LIVE' ? 'Live Operations' : 'Demo Operations'}</div>
      <button className="topbar-icon-button" title="Notifications"><Bell size={18} /><i /></button>
      <button className="topbar-user"><span><UserRound size={17} /></span><strong>Admin</strong><ChevronDown size={13} /></button>
      <button className="topbar-icon-button topbar-settings" title="Settings"><Settings size={17} /></button>
    </header>
    {showAirportSelector && <AirportSelector onClose={() => setShowAirportSelector(false)} />}
  </>;
};

export default TopBar;
