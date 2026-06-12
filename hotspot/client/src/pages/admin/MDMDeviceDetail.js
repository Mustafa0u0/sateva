import React, { useCallback, useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { mdmAPI } from '../../utils/api';
import toast from 'react-hot-toast';
import {
  ArrowLeft,
  ShieldCheck,
  Wifi,
  Lock,
  Radio,
  Palette,
  Gauge,
  UploadCloud,
  Edit2,
  X,
  CheckCircle2,
  XCircle,
} from 'lucide-react';

// Field definitions per policy type. Drives both the create form and edit modal,
// so the admin UI stays in sync with the backend Joi schemas.
const POLICY_TYPES = {
  wifi: {
    label: 'WiFi',
    icon: Wifi,
    fields: [
      { key: 'ssid', label: 'SSID', type: 'text', required: true },
      { key: 'password', label: 'Password', type: 'text' },
      { key: 'security_type', label: 'Security', type: 'select', options: ['none', 'wpa2', 'wpa3'], default: 'wpa2' },
      { key: 'auto_join', label: 'Auto-join', type: 'checkbox', default: true },
      { key: 'hidden', label: 'Hidden network', type: 'checkbox', default: false },
    ],
  },
  vpn: {
    label: 'VPN',
    icon: Lock,
    fields: [
      { key: 'server_endpoint', label: 'Server endpoint', type: 'text', required: true },
      { key: 'private_key', label: 'Private key', type: 'text' },
      { key: 'public_key', label: 'Public key', type: 'text' },
      { key: 'allowed_ips', label: 'Allowed IPs', type: 'text', default: '0.0.0.0/0' },
      { key: 'always_on', label: 'Always-on', type: 'checkbox', default: true },
      { key: 'killswitch', label: 'Killswitch', type: 'checkbox', default: true },
    ],
  },
  hotspot: {
    label: 'Hotspot',
    icon: Radio,
    fields: [
      { key: 'broadcast_ssid', label: 'Broadcast SSID', type: 'text', required: true },
      { key: 'password', label: 'Password', type: 'text' },
      { key: 'security', label: 'Security', type: 'select', options: ['none', 'wpa2', 'wpa3'], default: 'wpa2' },
      { key: 'captive_portal_url', label: 'Captive portal URL', type: 'text' },
      { key: 'max_users', label: 'Max users', type: 'number', default: 32 },
    ],
  },
  branding: {
    label: 'Branding',
    icon: Palette,
    fields: [
      { key: 'app_name', label: 'App name', type: 'text' },
      { key: 'device_display_name', label: 'Device display name', type: 'text' },
      { key: 'primary_color', label: 'Primary color', type: 'text' },
      { key: 'language', label: 'Language', type: 'text', default: 'en' },
      { key: 'logo_base64', label: 'Logo (base64)', type: 'text' },
    ],
  },
  quota: {
    label: 'Quota',
    icon: Gauge,
    fields: [
      { key: 'enforcement', label: 'Enforcement', type: 'select', options: ['throttle', 'block'], default: 'block' },
    ],
  },
};

const defaultConfig = (type) => {
  const cfg = {};
  POLICY_TYPES[type].fields.forEach((f) => {
    cfg[f.key] = f.default !== undefined ? f.default : f.type === 'checkbox' ? false : '';
  });
  if (type === 'quota') cfg.plans = [];
  return cfg;
};

const Indicator = ({ on, label }) => (
  <div className="flex items-center gap-2">
    {on ? (
      <CheckCircle2 className="h-5 w-5 text-[#31786B]" />
    ) : (
      <XCircle className="h-5 w-5 text-[#C84F5D]" />
    )}
    <span>{label}</span>
  </div>
);

const formatDate = (value) => {
  if (!value) return '—';
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? value : d.toLocaleString();
};

const MDMDeviceDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [device, setDevice] = useState(null);
  const [status, setStatus] = useState(null);
  const [enrollment, setEnrollment] = useState(null);
  const [policies, setPolicies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('overview');

  // Create-policy form state
  const [newType, setNewType] = useState('wifi');
  const [newConfig, setNewConfig] = useState(defaultConfig('wifi'));
  const [creating, setCreating] = useState(false);

  // Edit-policy modal state
  const [editing, setEditing] = useState(null); // { policy, config }

  const loadDevice = useCallback(async () => {
    try {
      const res = await mdmAPI.getDevice(id);
      setDevice(res.data.device);
      setStatus(res.data.status);
      setEnrollment(res.data.enrollment);
      const polRes = await mdmAPI.listPolicies(id);
      setPolicies(polRes.data.policies || []);
    } catch (error) {
      console.error('Failed to load device:', error);
      toast.error(error.response?.data?.error || 'Failed to load device');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadDevice();
  }, [loadDevice]);

  // Auto-refresh status while the Status tab is open.
  useEffect(() => {
    if (tab !== 'status') return undefined;
    const interval = setInterval(async () => {
      try {
        const res = await mdmAPI.getStatus(id);
        setStatus(res.data.status);
      } catch (error) {
        /* silent */
      }
    }, 30000);
    return () => clearInterval(interval);
  }, [tab, id]);

  const onTypeChange = (type) => {
    setNewType(type);
    setNewConfig(defaultConfig(type));
  };

  const handleCreatePolicy = async (e) => {
    e.preventDefault();
    setCreating(true);
    try {
      await mdmAPI.createPolicy(newType, { device_id: id, ...newConfig });
      toast.success(`${POLICY_TYPES[newType].label} policy created`);
      setNewConfig(defaultConfig(newType));
      loadDevice();
    } catch (error) {
      toast.error(error.response?.data?.error || 'Failed to create policy');
    } finally {
      setCreating(false);
    }
  };

  const handlePush = async (policy) => {
    try {
      await mdmAPI.pushPolicy(policy.id);
      toast.success('Policy pushed to device');
      loadDevice();
    } catch (error) {
      toast.error(error.response?.data?.error || 'Failed to push policy');
    }
  };

  const openEdit = (policy) => {
    let config = {};
    try {
      config = policy.config_json ? JSON.parse(policy.config_json) : {};
    } catch (err) {
      config = {};
    }
    setEditing({ policy, config });
  };

  const handleUpdate = async (e) => {
    e.preventDefault();
    try {
      await mdmAPI.updatePolicy(editing.policy.id, editing.config);
      toast.success('Policy updated');
      setEditing(null);
      loadDevice();
    } catch (error) {
      toast.error(error.response?.data?.error || 'Failed to update policy');
    }
  };

  const renderField = (field, config, setConfig) => {
    const value = config[field.key];
    if (field.type === 'checkbox') {
      return (
        <label key={field.key} className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={Boolean(value)}
            onChange={(e) => setConfig({ ...config, [field.key]: e.target.checked })}
          />
          <span className="admin-field-label !mb-0">{field.label}</span>
        </label>
      );
    }
    if (field.type === 'select') {
      return (
        <div key={field.key}>
          <label className="admin-field-label">{field.label}</label>
          <select
            className="admin-select"
            value={value ?? field.default}
            onChange={(e) => setConfig({ ...config, [field.key]: e.target.value })}
          >
            {field.options.map((opt) => (
              <option key={opt} value={opt}>{opt}</option>
            ))}
          </select>
        </div>
      );
    }
    return (
      <div key={field.key}>
        <label className="admin-field-label">{field.label}{field.required ? ' *' : ''}</label>
        <input
          className="admin-input"
          type={field.type === 'number' ? 'number' : 'text'}
          value={value ?? ''}
          required={field.required}
          onChange={(e) =>
            setConfig({
              ...config,
              [field.key]: field.type === 'number' ? Number(e.target.value) : e.target.value,
            })
          }
        />
      </div>
    );
  };

  if (loading) {
    return (
      <div className="admin-page">
        <div className="admin-card">
          <div className="admin-loading"><div className="admin-loading-spinner" /></div>
        </div>
      </div>
    );
  }

  if (!device) {
    return (
      <div className="admin-page">
        <div className="admin-card"><div className="admin-empty">Device not found.</div></div>
      </div>
    );
  }

  const tabs = ['overview', 'policies', 'status', 'logs'];

  return (
    <div className="admin-page">
      <div className="admin-hero">
        <button type="button" className="admin-button-icon" onClick={() => navigate('/admin/mdm/devices')} title="Back">
          <ArrowLeft className="h-4 w-4" />
        </button>
        <div className="admin-hero-icon"><ShieldCheck className="h-6 w-6" /></div>
        <div>
          <h1 className="admin-title">{device.name}</h1>
          <p className="admin-subtitle">
            <span className="admin-code">{device.serial_number || 'no serial'}</span>
            {'  ·  '}
            <span className="admin-badge">{device.enrollment_status}</span>
            {'  ·  last check-in '}{formatDate(device.last_check_in_at)}
          </p>
        </div>
      </div>

      <div className="admin-card !p-0 overflow-hidden">
        <div className="flex border-b border-[#2F78C8]/15">
          {tabs.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={`px-5 py-3 text-sm font-semibold capitalize ${
                tab === t ? 'text-[#2F78C8] border-b-2 border-[#2F78C8]' : 'text-[#5E7791]'
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        <div className="p-5">
          {tab === 'overview' && (
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="admin-stat-card">
                <p className="admin-field-label">Enrollment</p>
                <p>Status: <strong>{device.enrollment_status}</strong></p>
                <p>Google device ID: <span className="admin-code">{device.google_device_id || '—'}</span></p>
                <p>Token: <span className="admin-code break-all">{enrollment?.enrollment_token || '—'}</span></p>
              </div>
              <div className="admin-stat-card">
                <p className="admin-field-label">Today</p>
                <p>Data delivered: <strong>{status?.data_used_today_mb ?? 0} MB</strong></p>
                <p>Users served: <strong>{status?.current_users ?? 0}</strong></p>
                <p>Revenue: <strong>${((status?.revenue_today_cents ?? 0) / 100).toFixed(2)}</strong></p>
              </div>
            </div>
          )}

          {tab === 'policies' && (
            <div className="space-y-6">
              <div className="admin-table-wrap">
                <table className="admin-table">
                  <thead>
                    <tr><th>Type</th><th>Pushed</th><th>Active</th><th className="text-right">Actions</th></tr>
                  </thead>
                  <tbody>
                    {policies.length === 0 ? (
                      <tr><td colSpan={4}><div className="admin-empty">No policies yet.</div></td></tr>
                    ) : (
                      policies.map((p) => (
                        <tr key={p.id}>
                          <td className="font-semibold capitalize">{p.policy_type}</td>
                          <td>{p.pushed_at ? formatDate(p.pushed_at) : <span className="admin-badge">not pushed</span>}</td>
                          <td>{p.active ? 'Yes' : 'No'}</td>
                          <td>
                            <div className="flex justify-end gap-2">
                              <button type="button" className="admin-button-icon" title="Edit" onClick={() => openEdit(p)}>
                                <Edit2 className="h-4 w-4" />
                              </button>
                              <button type="button" className="admin-button-icon" title="Push to device" onClick={() => handlePush(p)}>
                                <UploadCloud className="h-4 w-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              <form onSubmit={handleCreatePolicy} className="rounded-2xl border border-[#2F78C8]/18 p-4">
                <div className="flex items-center gap-2 mb-4">
                  {React.createElement(POLICY_TYPES[newType].icon, { className: 'h-5 w-5 text-[#2F78C8]' })}
                  <h3 className="admin-title text-lg">Create policy</h3>
                  <select className="admin-select ml-auto max-w-[12rem]" value={newType} onChange={(e) => onTypeChange(e.target.value)}>
                    {Object.entries(POLICY_TYPES).map(([key, def]) => (
                      <option key={key} value={key}>{def.label}</option>
                    ))}
                  </select>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  {POLICY_TYPES[newType].fields.map((f) => renderField(f, newConfig, setNewConfig))}
                </div>
                {newType === 'quota' && (
                  <p className="admin-field-help mt-2">Quota plans can be managed via the API; enforcement method set here.</p>
                )}
                <button type="submit" className="admin-button-primary mt-4" disabled={creating}>
                  {creating ? 'Creating…' : `Create ${POLICY_TYPES[newType].label} policy`}
                </button>
              </form>
            </div>
          )}

          {tab === 'status' && (
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="admin-stat-card space-y-3">
                <Indicator on={status?.wifi_connected} label="Upstream WiFi connected" />
                <Indicator on={status?.vpn_active} label="WireGuard tunnel active" />
                <Indicator on={status?.hotspot_broadcasting} label="Hotspot broadcasting" />
              </div>
              <div className="admin-stat-card">
                <p>Connected users: <strong>{status?.current_users ?? 0}</strong></p>
                <p>Data used today: <strong>{status?.data_used_today_mb ?? 0} MB</strong></p>
                <p>Revenue today: <strong>${((status?.revenue_today_cents ?? 0) / 100).toFixed(2)}</strong></p>
                <p className="admin-field-help mt-2">Last report: {formatDate(status?.reported_at)} · auto-refresh 30s</p>
              </div>
            </div>
          )}

          {tab === 'logs' && (
            <div className="admin-empty">Device activity log will appear here as the device reports events.</div>
          )}
        </div>
      </div>

      {editing && (
        <div className="admin-modal-backdrop" onClick={() => setEditing(null)}>
          <div className="admin-modal" onClick={(e) => e.stopPropagation()}>
            <button type="button" className="admin-close-button" onClick={() => setEditing(null)}>
              <X className="h-5 w-5" />
            </button>
            <h2 className="admin-title text-xl capitalize">Edit {editing.policy.policy_type} policy</h2>
            <form onSubmit={handleUpdate} className="mt-4 grid gap-3 sm:grid-cols-2">
              {POLICY_TYPES[editing.policy.policy_type]?.fields.map((f) =>
                renderField(f, editing.config, (cfg) => setEditing({ ...editing, config: cfg }))
              )}
              <div className="sm:col-span-2">
                <button type="submit" className="admin-button-primary w-full">Save changes</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default MDMDeviceDetail;
