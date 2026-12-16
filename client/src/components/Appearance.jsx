import { useSyncExternalStore } from 'react';
import { Sun, Moon, Monitor } from 'lucide-react';

const modes = [ ['light', 'Light', Sun], ['dark', 'Dark', Moon], ['system', 'System', Monitor] ];
const fallback = Object.freeze({ preference: 'system', resolved: 'light' });
const store = window.SkillSwapTheme || { getSnapshot: () => fallback, subscribe: () => () => {}, setPreference: () => {} };
export function useAppearance() {
  return useSyncExternalStore(store.subscribe, store.getSnapshot);
}
export default function AppearanceControl() {
  const { preference, resolved } = useAppearance();
  const Icon = preference === 'system' ? Monitor : resolved === 'dark' ? Moon : Sun;
  return <label className="appearance-control" title={`Appearance: ${preference} (${resolved})`}>
    <Icon size={19} aria-hidden="true" />
    <select aria-label="Color theme" disabled={!window.SkillSwapTheme} value={preference} onChange={e => store.setPreference(e.target.value)}>
      {modes.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
    </select>
  </label>;
}
export function AppearanceSettings() {
  const { preference, resolved } = useAppearance();
  return <section className="card appearance-settings p-6 space-y-4">
    <div><h2 className="text-base font-semibold">Appearance</h2><p className="text-sm theme-muted mt-1">Choose a theme for this browser. System follows your device automatically.</p></div>
    <fieldset className="appearance-options"><legend className="sr-only">Color theme</legend>
      {modes.map(([value, label, Icon]) => <label key={value} className="appearance-option">
        <input type="radio" name="skillswap-appearance" disabled={!window.SkillSwapTheme} value={value} checked={preference === value} onChange={() => store.setPreference(value)} />
        <span className={`appearance-sample sample-${value}`} aria-hidden="true"><i/><b/><b/></span>
        <span className="appearance-option-name"><Icon size={16} aria-hidden="true"/>{label}</span>
      </label>)}
    </fieldset>
    <p className="text-xs theme-muted" aria-live="polite">Currently using {resolved} mode.</p>
  </section>;
}
