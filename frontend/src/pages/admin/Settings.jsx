import { useEffect, useState } from 'react';
import { getSettingsRequest, updateSettingsRequest } from '../../api/admin';
import { extractErrorMessage } from '../../api/axiosClient';
import Loader from '../../components/Loader';

export default function Settings() {
  const [settings, setSettings] = useState(null);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    getSettingsRequest().then((res) => setSettings(res.data.data.settings));
  }, []);

  const save = async (e) => {
    e.preventDefault();
    setError('');
    setSaved(false);
    try {
      const { data } = await updateSettingsRequest(settings);
      setSettings(data.data.settings);
      setSaved(true);
    } catch (err) {
      setError(extractErrorMessage(err));
    }
  };

  if (!settings) return <Loader />;

  return (
    <div className="pt-4 space-y-6">
      <h1 className="text-3xl font-bold">Settings</h1>

      <form onSubmit={save} className="card space-y-4 max-w-lg">
        <div>
          <label className="label-lg block mb-2">Temple Name</label>
          <input
            className="input-field text-xl"
            value={settings.templeName}
            onChange={(e) => setSettings((s) => ({ ...s, templeName: e.target.value }))}
          />
        </div>

        <label className="flex items-center gap-3 text-lg">
          <input
            type="checkbox"
            className="w-6 h-6"
            checked={settings.allowManualOnlyDeposits}
            onChange={(e) => setSettings((s) => ({ ...s, allowManualOnlyDeposits: e.target.checked }))}
          />
          Allow manual-only (paper-only) deposits
        </label>

        <label className="flex items-center gap-3 text-lg">
          <input
            type="checkbox"
            className="w-6 h-6"
            checked={settings.maintenanceMode}
            onChange={(e) => setSettings((s) => ({ ...s, maintenanceMode: e.target.checked }))}
          />
          Maintenance mode
        </label>

        {error && (
          <div className="bg-red-50 border-2 border-red-200 text-red-700 rounded-2xl px-4 py-3">{error}</div>
        )}
        {saved && (
          <div className="bg-leaf-500/10 border-2 border-leaf-500 text-leaf-600 rounded-2xl px-4 py-3">
            Settings saved.
          </div>
        )}

        <button type="submit" className="btn-primary max-w-xs">Save Settings</button>
      </form>
    </div>
  );
}
