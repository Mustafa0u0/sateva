import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { mdmAPI } from '../../utils/api';
import toast from 'react-hot-toast';
import { Plus, ShieldCheck, Eye, QrCode, Trash2, X, RefreshCw } from 'lucide-react';

const statusClass = (status) => {
  switch (status) {
    case 'active':
      return 'admin-status-active';
    case 'enrolled':
      return 'admin-status-warning';
    case 'retired':
      return 'admin-status-danger';
    default:
      return 'admin-badge';
  }
};

const formatDate = (value) => {
  if (!value) return '—';
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? value : d.toLocaleString();
};

const MDMDevices = () => {
  const navigate = useNavigate();
  const [devices, setDevices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ name: '', serial_number: '' });
  const [createdDevice, setCreatedDevice] = useState(null);
  const [enrollment, setEnrollment] = useState(null);
  const [enrolling, setEnrolling] = useState(false);

  useEffect(() => {
    loadDevices();
  }, []);

  const loadDevices = async () => {
    try {
      const res = await mdmAPI.getDevices();
      setDevices(res.data.devices || []);
    } catch (error) {
      console.error('Failed to load MDM devices:', error);
      toast.error(error.response?.data?.error || 'Failed to load devices');
    } finally {
      setLoading(false);
    }
  };

  const openModal = () => {
    setForm({ name: '', serial_number: '' });
    setCreatedDevice(null);
    setEnrollment(null);
    setShowModal(true);
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await mdmAPI.createDevice({
        name: form.name,
        serial_number: form.serial_number || null,
      });
      setCreatedDevice(res.data.device);
      toast.success('Device created');
      loadDevices();
    } catch (error) {
      toast.error(error.response?.data?.error || 'Failed to create device');
    } finally {
      setSaving(false);
    }
  };

  const handleGenerateQR = async () => {
    if (!createdDevice) return;
    setEnrolling(true);
    try {
      const res = await mdmAPI.enrollDevice(createdDevice.id);
      setEnrollment(res.data.enrollment);
      toast.success('Enrollment token generated');
      loadDevices();
    } catch (error) {
      toast.error(error.response?.data?.error || 'Failed to generate enrollment QR');
    } finally {
      setEnrolling(false);
    }
  };

  const handleRetire = async (device) => {
    if (!window.confirm(`Retire device "${device.name}"? This unenrolls it from Google.`)) return;
    try {
      await mdmAPI.retireDevice(device.id);
      toast.success('Device retired');
      loadDevices();
    } catch (error) {
      toast.error(error.response?.data?.error || 'Failed to retire device');
    }
  };

  return (
    <div className="admin-page">
      <div className="admin-hero">
        <div className="admin-hero-icon">
          <ShieldCheck className="h-6 w-6" />
        </div>
        <div>
          <h1 className="admin-title">MDM Devices</h1>
          <p className="admin-subtitle">Provision and manage Sateva broadcast devices.</p>
        </div>
        <div className="ml-auto flex gap-2">
          <button type="button" onClick={loadDevices} className="admin-button-secondary">
            <RefreshCw className="h-4 w-4" />
            <span>Refresh</span>
          </button>
          <button type="button" onClick={openModal} className="admin-button-primary">
            <Plus className="h-4 w-4" />
            <span>Enroll new device</span>
          </button>
        </div>
      </div>

      <div className="admin-card">
        {loading ? (
          <div className="admin-loading">
            <div className="admin-loading-spinner" />
          </div>
        ) : devices.length === 0 ? (
          <div className="admin-empty">No devices yet. Enroll your first Sateva device.</div>
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Serial</th>
                  <th>Status</th>
                  <th>Last check-in</th>
                  <th className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {devices.map((device) => (
                  <tr key={device.id}>
                    <td className="font-semibold">{device.name}</td>
                    <td><span className="admin-code">{device.serial_number || '—'}</span></td>
                    <td><span className={statusClass(device.enrollment_status)}>{device.enrollment_status}</span></td>
                    <td>{formatDate(device.last_check_in_at)}</td>
                    <td>
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          className="admin-button-icon"
                          title="View device"
                          onClick={() => navigate(`/admin/mdm/devices/${device.id}`)}
                        >
                          <Eye className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          className="admin-button-icon"
                          title="Retire device"
                          onClick={() => handleRetire(device)}
                          disabled={device.enrollment_status === 'retired'}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showModal && (
        <div className="admin-modal-backdrop" onClick={() => setShowModal(false)}>
          <div className="admin-modal" onClick={(e) => e.stopPropagation()}>
            <button type="button" className="admin-close-button" onClick={() => setShowModal(false)}>
              <X className="h-5 w-5" />
            </button>

            <h2 className="admin-title text-xl">Enroll new device</h2>
            <p className="admin-subtitle">Create the device record, then generate its enrollment QR.</p>

            <form onSubmit={handleCreate} className="mt-4 space-y-4">
              <div>
                <label className="admin-field-label">Device name</label>
                <input
                  className="admin-input"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Sateva-001"
                  required
                  disabled={Boolean(createdDevice)}
                />
              </div>
              <div>
                <label className="admin-field-label">Serial number</label>
                <input
                  className="admin-input"
                  value={form.serial_number}
                  onChange={(e) => setForm({ ...form, serial_number: e.target.value })}
                  placeholder="Hardware serial (optional)"
                  disabled={Boolean(createdDevice)}
                />
              </div>

              {!createdDevice && (
                <button type="submit" className="admin-button-primary w-full" disabled={saving}>
                  {saving ? 'Creating…' : 'Create device'}
                </button>
              )}
            </form>

            {createdDevice && (
              <div className="mt-5 space-y-4">
                <button
                  type="button"
                  className="admin-button-primary w-full"
                  onClick={handleGenerateQR}
                  disabled={enrolling}
                >
                  <QrCode className="h-4 w-4" />
                  <span>{enrolling ? 'Generating…' : 'Generate enrollment QR'}</span>
                </button>

                {enrollment && (
                  <div className="rounded-2xl border border-[#2F78C8]/18 bg-[#F4F8FD] p-4">
                    <p className="admin-field-label">Enrollment token</p>
                    <p className="admin-code break-all">{enrollment.enrollment_token || '—'}</p>
                    {enrollment.qr_code_payload && (
                      <>
                        <p className="admin-field-label mt-3">QR payload (provision via Android setup)</p>
                        <pre className="admin-code whitespace-pre-wrap break-all text-xs">{enrollment.qr_code_payload}</pre>
                      </>
                    )}
                    {enrollment.expires_at && (
                      <p className="admin-field-help mt-2">Expires: {formatDate(enrollment.expires_at)}</p>
                    )}
                  </div>
                )}

                <button
                  type="button"
                  className="admin-button-secondary w-full"
                  onClick={() => navigate(`/admin/mdm/devices/${createdDevice.id}`)}
                >
                  Open device detail
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default MDMDevices;
