import React, { useState } from 'react';
import { User, Bell, Monitor, Globe, Moon, Sun, Save, RotateCcw } from 'lucide-react';
import TopBar from '../../components/layout/TopBar';

const SettingsPage: React.FC = () => {
  const [settings, setSettings] = useState({
    name: 'ATC Operator',
    email: 'operator@airportopt.in',
    role: 'Air Traffic Controller',
    theme: 'dark',
    dateFormat: 'DD/MM/YYYY',
    timeFormat: '24h',
    timezone: 'Asia/Kolkata',
    notifyDelays: true,
    notifyRunwayChange: true,
    notifyEmergency: true,
    notifyWeather: false,
    defaultAirport: 'DEL',
    mapDefaultView: '3d',
    refreshInterval: '30',
    showDemoBadge: true,
    compactMode: false,
    language: 'en',
  });

  const [saved, setSaved] = useState(false);

  const update = (key: string, value: string | boolean) =>
    setSettings((prev) => ({ ...prev, [key]: value }));

  const handleSave = () => {
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const Section: React.FC<{ icon: React.ReactNode; title: string; children: React.ReactNode }> = ({ icon, title, children }) => (
    <div className="bg-[#071525] border border-slate-800/80 rounded-xl overflow-hidden">
      <div className="flex items-center gap-3 px-5 py-4 border-b border-slate-800/80">
        <div className="text-cyan-400">{icon}</div>
        <h3 className="text-sm font-semibold text-white">{title}</h3>
      </div>
      <div className="p-5 space-y-4">{children}</div>
    </div>
  );

  const Field: React.FC<{ label: string; description?: string; children: React.ReactNode }> = ({ label, description, children }) => (
    <div className="flex items-start justify-between gap-4">
      <div className="flex-1">
        <div className="text-sm text-slate-200">{label}</div>
        {description && <div className="text-xs text-slate-500 mt-0.5">{description}</div>}
      </div>
      <div className="flex-shrink-0">{children}</div>
    </div>
  );

  const Toggle: React.FC<{ checked: boolean; onChange: (v: boolean) => void }> = ({ checked, onChange }) => (
    <button onClick={() => onChange(!checked)}
      className={`relative w-10 h-5 rounded-full transition-colors ${checked ? 'bg-cyan-600' : 'bg-slate-700'}`}>
      <span className={`absolute top-0.5 left-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform ${checked ? 'translate-x-5' : 'translate-x-0'}`} />
    </button>
  );

  const Input: React.FC<{ value: string; onChange: (v: string) => void; type?: string }> = ({ value, onChange, type = 'text' }) => (
    <input type={type} value={value} onChange={(e) => onChange(e.target.value)}
      className="px-3 py-1.5 bg-[#0a1930] border border-slate-700/80 rounded text-sm text-slate-200 focus:outline-none focus:border-cyan-600/70 w-48" />
  );

  const Select: React.FC<{ value: string; onChange: (v: string) => void; options: { value: string; label: string }[] }> =
    ({ value, onChange, options }) => (
      <select value={value} onChange={(e) => onChange(e.target.value)}
        className="px-3 py-1.5 bg-[#0a1930] border border-slate-700/80 rounded text-sm text-slate-200 focus:outline-none focus:border-cyan-600/70 w-48">
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    );

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden bg-[#050d1d]">
      <TopBar title="Settings" subtitle="Application preferences" />

      <div className="flex-1 overflow-y-auto p-4 space-y-4 max-w-3xl">
        <Section icon={<User size={18} />} title="User Profile">
          <Field label="Display Name">
            <Input value={settings.name} onChange={(v) => update('name', v)} />
          </Field>
          <Field label="Email Address">
            <Input value={settings.email} onChange={(v) => update('email', v)} type="email" />
          </Field>
          <Field label="Role / Position">
            <Input value={settings.role} onChange={(v) => update('role', v)} />
          </Field>
        </Section>

        <Section icon={<Monitor size={18} />} title="Display Preferences">
          <Field label="Theme" description="Interface color scheme">
            <div className="flex gap-2">
              {[{ value: 'dark', icon: Moon, label: 'Dark' }, { value: 'light', icon: Sun, label: 'Light' }].map(({ value, icon: Icon, label }) => (
                <button key={value} onClick={() => update('theme', value)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-medium border transition-colors
                    ${settings.theme === value ? 'bg-indigo-600 border-indigo-500 text-white' : 'bg-slate-800 border-slate-700 text-slate-400 hover:text-white'}`}>
                  <Icon size={12} /> {label}
                </button>
              ))}
            </div>
          </Field>
          <Field label="Default Airport">
            <Select value={settings.defaultAirport} onChange={(v) => update('defaultAirport', v)}
              options={[
                { value: 'DEL', label: 'DEL – Delhi' }, { value: 'BOM', label: 'BOM – Mumbai' },
                { value: 'BLR', label: 'BLR – Bengaluru' }, { value: 'HYD', label: 'HYD – Hyderabad' },
                { value: 'MAA', label: 'MAA – Chennai' },
              ]} />
          </Field>
          <Field label="Default Map View">
            <Select value={settings.mapDefaultView} onChange={(v) => update('mapDefaultView', v)}
              options={[{ value: '3d', label: '3D Perspective' }, { value: 'top-down', label: 'Top-Down' }]} />
          </Field>
          <Field label="Compact Mode" description="Denser information layout">
            <Toggle checked={settings.compactMode} onChange={(v) => update('compactMode', v)} />
          </Field>
          <Field label="Show Demo Data Badge">
            <Toggle checked={settings.showDemoBadge} onChange={(v) => update('showDemoBadge', v)} />
          </Field>
        </Section>

        <Section icon={<Globe size={18} />} title="Date, Time & Region">
          <Field label="Timezone">
            <Select value={settings.timezone} onChange={(v) => update('timezone', v)}
              options={[
                { value: 'Asia/Kolkata', label: 'IST (UTC+5:30)' },
                { value: 'UTC', label: 'UTC' },
                { value: 'Europe/London', label: 'GMT/BST' },
                { value: 'America/New_York', label: 'EST/EDT' },
                { value: 'Asia/Dubai', label: 'GST (UTC+4)' },
              ]} />
          </Field>
          <Field label="Date Format">
            <Select value={settings.dateFormat} onChange={(v) => update('dateFormat', v)}
              options={[
                { value: 'DD/MM/YYYY', label: 'DD/MM/YYYY' },
                { value: 'MM/DD/YYYY', label: 'MM/DD/YYYY' },
                { value: 'YYYY-MM-DD', label: 'YYYY-MM-DD (ISO)' },
              ]} />
          </Field>
          <Field label="Time Format">
            <Select value={settings.timeFormat} onChange={(v) => update('timeFormat', v)}
              options={[{ value: '24h', label: '24-Hour (HH:MM)' }, { value: '12h', label: '12-Hour (AM/PM)' }]} />
          </Field>
          <Field label="Data Refresh Interval" description="How often to refresh demo data (seconds)">
            <Select value={settings.refreshInterval} onChange={(v) => update('refreshInterval', v)}
              options={[
                { value: '10', label: '10 seconds' }, { value: '30', label: '30 seconds' },
                { value: '60', label: '1 minute' }, { value: '300', label: '5 minutes' },
              ]} />
          </Field>
        </Section>

        <Section icon={<Bell size={18} />} title="Notifications">
          <Field label="Flight Delays" description="Alert when a flight is delayed by more than 15 minutes">
            <Toggle checked={settings.notifyDelays} onChange={(v) => update('notifyDelays', v)} />
          </Field>
          <Field label="Runway Status Changes" description="Alert when runway availability changes">
            <Toggle checked={settings.notifyRunwayChange} onChange={(v) => update('notifyRunwayChange', v)} />
          </Field>
          <Field label="Emergency Alerts" description="Critical aircraft emergency notifications">
            <Toggle checked={settings.notifyEmergency} onChange={(v) => update('notifyEmergency', v)} />
          </Field>
          <Field label="Weather Warnings" description="Severe weather affecting operations">
            <Toggle checked={settings.notifyWeather} onChange={(v) => update('notifyWeather', v)} />
          </Field>
        </Section>

        {/* Save / Reset */}
        <div className="flex items-center justify-between pt-2">
          <button onClick={() => setSettings({
            name: 'ATC Operator', email: 'operator@airportopt.in', role: 'Air Traffic Controller',
            theme: 'dark', dateFormat: 'DD/MM/YYYY', timeFormat: '24h', timezone: 'Asia/Kolkata',
            notifyDelays: true, notifyRunwayChange: true, notifyEmergency: true, notifyWeather: false,
            defaultAirport: 'DEL', mapDefaultView: '3d', refreshInterval: '30', showDemoBadge: true,
            compactMode: false, language: 'en',
          })}
            className="flex items-center gap-1.5 px-4 py-2 bg-slate-800 hover:bg-slate-700 rounded text-sm text-slate-300 transition-colors">
            <RotateCcw size={13} /> Reset to Defaults
          </button>
          <button onClick={handleSave}
            className={`flex items-center gap-1.5 px-5 py-2 rounded text-sm font-medium transition-colors ${saved ? 'bg-green-700 text-white' : 'bg-indigo-600 hover:bg-indigo-500 text-white'}`}>
            <Save size={13} /> {saved ? 'Saved!' : 'Save Settings'}
          </button>
        </div>

        <div className="text-[10px] text-slate-600">
          Settings are stored in browser memory only in this frontend phase. Backend persistence will be added in the next phase.
        </div>
      </div>
    </div>
  );
};

export default SettingsPage;
