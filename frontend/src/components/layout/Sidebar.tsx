import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  BarChart3, Building2, CalendarDays, ChevronLeft, ChevronRight, Database,
  Gauge, LayoutDashboard, Plane, PlaneTakeoff, Settings, Wifi, WifiOff,
} from 'lucide-react';
import { useApp } from '../../hooks/useAppContext';

const NAV_ITEMS = [
  { to: '/', icon: LayoutDashboard, label: 'Dashboard', end: true },
  { to: '/flights', icon: Plane, label: 'Flight Management' },
  { to: '/airports', icon: Building2, label: 'Airport Management' },
  { to: '/runways', icon: Gauge, label: 'Runway Management' },
  { to: '/schedule', icon: CalendarDays, label: 'Flight Schedule' },
  { to: '/analytics', icon: BarChart3, label: 'Analytics & Reports' },
  { to: '/integrations', icon: Database, label: 'Data Integration' },
  { to: '/settings', icon: Settings, label: 'Settings' },
];

const Sidebar: React.FC = () => {
  const { sidebarCollapsed, toggleSidebar, dataSourceStatus } = useApp();
  return <aside className={`app-sidebar ${sidebarCollapsed ? 'is-collapsed' : ''}`}>
    <NavLink to="/" className="sidebar-brand">
      <span className="brand-mark"><PlaneTakeoff size={22} /></span>
      {!sidebarCollapsed && <span className="brand-copy"><strong>AirPortOpt</strong><small>Aircraft Runway Scheduling &<br />Airport Operations</small></span>}
    </NavLink>
    <nav className="sidebar-navigation" aria-label="Main navigation">
      {NAV_ITEMS.map(({ to, icon: Icon, label, end }) => <NavLink key={to} to={to} end={end} title={sidebarCollapsed ? label : undefined} className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
        <Icon size={19} strokeWidth={1.9} /><span>{label}</span>
      </NavLink>)}
    </nav>
    {!sidebarCollapsed && <div className="sidebar-status-card">
      <div className={`sidebar-status-icon ${dataSourceStatus.source === 'LIVE' ? 'live' : 'demo'}`}>{dataSourceStatus.source === 'LIVE' ? <Wifi size={16} /> : <WifiOff size={16} />}</div>
      <div><strong>{dataSourceStatus.source === 'LIVE' ? 'Live data connected' : 'Demo data active'}</strong><small>{dataSourceStatus.source === 'LIVE' ? 'Feed is updating' : 'Sample operations feed'}</small></div>
    </div>}
    <button className="sidebar-collapse" onClick={toggleSidebar} title={sidebarCollapsed ? 'Expand navigation' : 'Collapse navigation'}>
      {sidebarCollapsed ? <ChevronRight size={16} /> : <><ChevronLeft size={16} /><span>Collapse sidebar</span></>}
    </button>
  </aside>;
};

export default Sidebar;
