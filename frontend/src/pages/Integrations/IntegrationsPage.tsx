import React, { useState } from 'react';
import { Database, Wifi, WifiOff, CheckCircle, XCircle, ExternalLink, Eye, EyeOff, AlertTriangle, Info } from 'lucide-react';
import TopBar from '../../components/layout/TopBar';

type ConnectionStatus = 'connected' | 'disconnected' | 'not_configured';

interface Integration {
  id: string;
  name: string;
  description: string;
  status: ConnectionStatus;
  lastSync?: string;
  dataTypes: string[];
  docsUrl: string;
  configFields: { key: string; label: string; type: 'text' | 'password'; placeholder: string }[];
}

const INTEGRATIONS: Integration[] = [
  {
    id: 'aviationstack',
    name: 'Aviationstack',
    description: 'Real-time and historical flight data, airline and airport information. Provides live flight status, schedules and tracking.',
    status: 'not_configured',
    dataTypes: ['Live Flights', 'Flight Schedules', 'Airline Info', 'Airport Data'],
    docsUrl: 'https://aviationstack.com/documentation',
    configFields: [
      { key: 'apiKey', label: 'API Key', type: 'password', placeholder: 'Your Aviationstack API key' },
      { key: 'baseUrl', label: 'Base URL', type: 'text', placeholder: 'http://api.aviationstack.com/v1' },
    ],
  },
  {
    id: 'opensky',
    name: 'OpenSky Network',
    description: 'Open-source real-time aircraft tracking network. Provides live ADS-B position data, state vectors and flight tracking.',
    status: 'not_configured',
    dataTypes: ['Live Aircraft Positions', 'State Vectors', 'Flight History', 'ADS-B Data'],
    docsUrl: 'https://openskynetwork.github.io/opensky-api/',
    configFields: [
      { key: 'username', label: 'Username', type: 'text', placeholder: 'OpenSky Network username (optional)' },
      { key: 'password', label: 'Password', type: 'password', placeholder: 'OpenSky Network password (optional)' },
    ],
  },
  {
    id: 'flightaware',
    name: 'FlightAware AeroAPI',
    description: 'Commercial aviation data platform with comprehensive flight tracking, historical data and predictive analytics.',
    status: 'not_configured',
    dataTypes: ['Flight Tracking', 'Airport Activity', 'Flight History', 'Predictive ETAs'],
    docsUrl: 'https://flightaware.com/aeroapi/portal/',
    configFields: [
      { key: 'apiKey', label: 'API Key', type: 'password', placeholder: 'Your FlightAware AeroAPI key' },
    ],
  },
  {
    id: 'airport_master',
    name: 'Indian Airport Master Data',
    description: 'DGCA and AAI airport database integration for official Indian airport configurations, runway data and terminal information.',
    status: 'not_configured',
    dataTypes: ['Airport Details', 'Runway Configurations', 'Terminal Info', 'NOTAMs'],
    docsUrl: 'https://dgca.gov.in/',
    configFields: [
      { key: 'apiKey', label: 'API Key', type: 'password', placeholder: 'DGCA API access key' },
      { key: 'endpoint', label: 'Endpoint', type: 'text', placeholder: 'https://api.dgca.gov.in/v1' },
    ],
  },
];

const IntegrationsPage: React.FC = () => {
  const [configs, setConfigs] = useState<Record<string, Record<string, string>>>({});
  const [showFields, setShowFields] = useState<Record<string, boolean>>({});
  const [showPasswords, setShowPasswords] = useState<Record<string, boolean>>({});
  const [saved, setSaved] = useState<Record<string, boolean>>({});
  const [expanded, setExpanded] = useState<string | null>(null);

  const handleFieldChange = (integId: string, key: string, value: string) => {
    setConfigs((prev) => ({
      ...prev,
      [integId]: { ...(prev[integId] || {}), [key]: value },
    }));
  };

  const handleSave = (integId: string) => {
    setSaved((prev) => ({ ...prev, [integId]: true }));
    setTimeout(() => setSaved((prev) => ({ ...prev, [integId]: false })), 2000);
  };

  const StatusBadge: React.FC<{ status: ConnectionStatus }> = ({ status }) => {
    if (status === 'connected') return (
      <span className="flex items-center gap-1.5 text-xs text-green-300 bg-green-900/20 border border-green-800/40 px-2 py-1 rounded">
        <CheckCircle size={11} /> Connected
      </span>
    );
    if (status === 'disconnected') return (
      <span className="flex items-center gap-1.5 text-xs text-red-300 bg-red-900/20 border border-red-800/40 px-2 py-1 rounded">
        <XCircle size={11} /> Disconnected
      </span>
    );
    return (
      <span className="flex items-center gap-1.5 text-xs text-slate-400 bg-slate-800/60 border border-slate-700/60 px-2 py-1 rounded">
        <WifiOff size={11} /> Not Configured
      </span>
    );
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden bg-[#050d1d]">
      <TopBar title="Data Integration" subtitle="External API connections" />

      <div className="flex-1 overflow-y-auto p-4 space-y-4 max-w-4xl">
        {/* Notice banner */}
        <div className="flex items-start gap-3 bg-blue-900/20 border border-blue-800/40 rounded-xl p-4">
          <Info size={16} className="text-blue-400 flex-shrink-0 mt-0.5" />
          <div className="text-sm text-blue-300 leading-relaxed">
            <strong>Frontend Phase Only</strong> — API credentials entered here are not sent to any backend service.
            In production, API keys must be handled server-side only. This page prepares the integration architecture
            for the next development phase. See <code className="text-cyan-400">src/services/dataService.ts</code> for integration stubs.
          </div>
        </div>

        {/* Integration security warning */}
        <div className="flex items-start gap-3 bg-amber-900/15 border border-amber-800/30 rounded-xl p-4">
          <AlertTriangle size={16} className="text-amber-400 flex-shrink-0 mt-0.5" />
          <div className="text-xs text-amber-300 leading-relaxed">
            Never store API secrets in environment variables that are bundled into the frontend build.
            API keys must be stored securely in backend environment variables and accessed only by server-side code.
          </div>
        </div>

        {/* Integration cards */}
        {INTEGRATIONS.map((integ) => {
          const isExpanded = expanded === integ.id;
          const cfg = configs[integ.id] || {};
          const isSaved = saved[integ.id];

          return (
            <div key={integ.id}
              className={`bg-[#071525] border rounded-xl overflow-hidden transition-all ${integ.status === 'connected' ? 'border-green-800/50' : 'border-slate-800/80'}`}>
              {/* Card header */}
              <div className="flex items-center gap-4 px-5 py-4 cursor-pointer"
                onClick={() => setExpanded(isExpanded ? null : integ.id)}>
                <div className="w-11 h-11 flex-shrink-0 bg-slate-800 rounded-xl flex items-center justify-center border border-slate-700">
                  <Database size={18} className="text-cyan-400" />
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-1">
                    <span className="font-semibold text-sm text-white">{integ.name}</span>
                    <StatusBadge status={integ.status} />
                  </div>
                  <p className="text-xs text-slate-400 line-clamp-1">{integ.description}</p>
                </div>
                <div className="flex items-center gap-2">
                  {integ.status === 'connected'
                    ? <Wifi size={16} className="text-green-400" />
                    : <WifiOff size={16} className="text-slate-500" />
                  }
                </div>
              </div>

              {/* Expanded config */}
              {isExpanded && (
                <div className="border-t border-slate-800/60 px-5 py-4 space-y-4">
                  <p className="text-sm text-slate-300">{integ.description}</p>

                  {/* Data types */}
                  <div>
                    <div className="text-xs text-slate-500 uppercase tracking-wider mb-2">Provides</div>
                    <div className="flex flex-wrap gap-1.5">
                      {integ.dataTypes.map((dt) => (
                        <span key={dt} className="text-[10px] px-2 py-0.5 rounded bg-slate-800 border border-slate-700/60 text-slate-300">{dt}</span>
                      ))}
                    </div>
                  </div>

                  {/* Config fields */}
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <div className="text-xs text-slate-500 uppercase tracking-wider">Configuration</div>
                      <button
                        onClick={() => setShowFields((prev) => ({ ...prev, [integ.id]: !prev[integ.id] }))}
                        className="text-xs text-slate-400 hover:text-white flex items-center gap-1 transition-colors">
                        {showFields[integ.id] ? <EyeOff size={11} /> : <Eye size={11} />}
                        {showFields[integ.id] ? 'Hide' : 'Configure'}
                      </button>
                    </div>
                    {showFields[integ.id] && (
                      <div className="space-y-3 p-4 bg-slate-900/40 rounded-lg border border-slate-800/60">
                        {integ.configFields.map((field) => (
                          <div key={field.key}>
                            <label className="block text-xs text-slate-400 mb-1">{field.label}</label>
                            <div className="relative">
                              <input
                                type={field.type === 'password' && !showPasswords[`${integ.id}-${field.key}`] ? 'password' : 'text'}
                                value={cfg[field.key] || ''}
                                onChange={(e) => handleFieldChange(integ.id, field.key, e.target.value)}
                                placeholder={field.placeholder}
                                className="w-full px-3 py-2 bg-[#0a1930] border border-slate-700/80 rounded text-sm text-slate-200 placeholder-slate-500 focus:outline-none focus:border-cyan-600/70 pr-10"
                              />
                              {field.type === 'password' && (
                                <button
                                  onClick={() => setShowPasswords((prev) => ({ ...prev, [`${integ.id}-${field.key}`]: !prev[`${integ.id}-${field.key}`] }))}
                                  className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-200 transition-colors">
                                  {showPasswords[`${integ.id}-${field.key}`] ? <EyeOff size={14} /> : <Eye size={14} />}
                                </button>
                              )}
                            </div>
                          </div>
                        ))}
                        <div className="flex gap-2 pt-1">
                          <button onClick={() => handleSave(integ.id)}
                            className={`px-4 py-2 rounded text-xs font-medium transition-colors ${isSaved ? 'bg-green-700 text-white' : 'bg-indigo-600 hover:bg-indigo-500 text-white'}`}>
                            {isSaved ? '✓ Saved (Demo only)' : 'Save Configuration'}
                          </button>
                          <a href={integ.docsUrl} target="_blank" rel="noopener noreferrer"
                            className="flex items-center gap-1 px-4 py-2 rounded text-xs text-slate-300 bg-slate-800 hover:bg-slate-700 transition-colors">
                            <ExternalLink size={11} /> Docs
                          </a>
                        </div>
                        <p className="text-[10px] text-slate-600">
                          ⚠ This configuration is not persisted or transmitted anywhere in this frontend-only phase.
                        </p>
                      </div>
                    )}
                  </div>

                  {/* Last sync */}
                  {integ.lastSync && (
                    <div className="text-xs text-slate-500">Last synchronized: {integ.lastSync}</div>
                  )}
                </div>
              )}
            </div>
          );
        })}

        {/* Backend integration guide */}
        <div className="bg-[#071525] border border-slate-800/80 rounded-xl p-5">
          <h3 className="font-semibold text-sm text-white mb-3">Backend Integration Architecture</h3>
          <div className="text-xs text-slate-400 space-y-2 leading-relaxed">
            <p>To enable live data, implement a backend service that:</p>
            <ol className="list-decimal list-inside space-y-1 text-slate-300">
              <li>Stores API keys securely in server-side environment variables</li>
              <li>Exposes a REST or WebSocket API consumed by this frontend</li>
              <li>Replaces functions in <code className="text-cyan-400">src/services/dataService.ts</code> with real HTTP calls</li>
              <li>Handles rate limiting, caching and error recovery</li>
            </ol>
            <p className="mt-3">The <code className="text-cyan-400">fetchLiveFlights()</code> stub in <code className="text-cyan-400">dataService.ts</code> is the integration point.</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default IntegrationsPage;
