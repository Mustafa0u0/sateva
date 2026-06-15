import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { mdmAPI } from '../../utils/api';
import toast from 'react-hot-toast';
import QRCode from 'react-qr-code';
import {
  ArrowLeft,
  Smartphone,
  Wifi,
  Shield,
  Activity,
  Battery,
  Signal,
  Lock,
  Unlock,
  Power,
  Trash2,
  Download,
  Settings,
  AlertCircle,
  CheckCircle,
  Clock,
  WifiOff,
  Globe,
  HardDrive,
  Cpu,
  Monitor,
  Info,
  Send,
  RefreshCw,
  Edit,
  Save,
  X,
  Plus,
  ChevronRight,
  Users,
  DollarSign,
  TrendingUp,
  Radio,
  Database,
  ShieldCheck,
  Package,
  Eye,
  EyeOff,
  QrCode,
  Copy,
  ExternalLink
} from 'lucide-react';

const MDMDeviceDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  
  // Device data states
  const [device, setDevice] = useState(null);
  const [status, setStatus] = useState(null);
  const [enrollment, setEnrollment] = useState(null);
  const [policies, setPolicies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  
  // UI states
  const [activeTab, setActiveTab] = useState('overview');
  const [editMode, setEditMode] = useState(false);
  const [editForm, setEditForm] = useState({});
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showEnrollmentModal, setShowEnrollmentModal] = useState(false);
  const [showPolicyModal, setShowPolicyModal] = useState(false);
  const [selectedPolicyType, setSelectedPolicyType] = useState(null);
  const [policyForm, setPolicyForm] = useState({});
  const [commandsExecuting, setCommandsExecuting] = useState({});

  // Load device details
  const loadDevice = useCallback(async () => {
    try {
      const [deviceRes, statusRes, policiesRes] = await Promise.all([
        mdmAPI.getDevice(id),
        mdmAPI.getStatus(id).catch(() => ({ data: { status: null } })),
        mdmAPI.listPolicies(id).catch(() => ({ data: { policies: [] } }))
      ]);
      
      setDevice(deviceRes.data.device || deviceRes.data);
      setStatus(statusRes.data.status || statusRes.data);
      setPolicies(policiesRes.data.policies || policiesRes.data || []);
      
      // Load enrollment if device exists
      if (deviceRes.data.device || deviceRes.data) {
        try {
          const enrollRes = await mdmAPI.getEnrollment(id);
          setEnrollment(enrollRes.data.enrollment || enrollRes.data);
        } catch (err) {
          // Enrollment might not exist yet
        }
      }
    } catch (error) {
      console.error('Failed to load device:', error);
      toast.error('Failed to load device details');
      if (error.response?.status === 404) {
        navigate('/admin/mdm');
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [id, navigate]);

  useEffect(() => {
    loadDevice();
    const interval = setInterval(loadDevice, 30000);
    return () => clearInterval(interval);
  }, [loadDevice]);

  // Handle refresh
  const handleRefresh = async () => {
    setRefreshing(true);
    await loadDevice();
  };

  // Handle edit save
  const handleSaveEdit = async () => {
    try {
      // In real implementation, update device via API
      toast.success('Device information updated');
      setEditMode(false);
      setEditForm({});
      loadDevice();
    } catch (error) {
      toast.error('Failed to update device');
    }
  };

  // Handle device deletion
  const handleDelete = async () => {
    try {
      await mdmAPI.retireDevice(id);
      toast.success('Device retired successfully');
      navigate('/admin/mdm');
    } catch (error) {
      toast.error('Failed to retire device');
    }
  };

  // Handle enrollment generation
  const handleGenerateEnrollment = async () => {
    try {
      const res = await mdmAPI.enrollDevice(id);
      setEnrollment(res.data.enrollment);
      setShowEnrollmentModal(true);
      toast.success('Enrollment QR code generated');
      loadDevice();
    } catch (error) {
      toast.error('Failed to generate enrollment');
    }
  };

  // Handle device commands
  const handleCommand = async (command) => {
    const confirmMessages = {
      reboot: 'Reboot this device?',
      lock: 'Lock this device?',
      unlock: 'Unlock this device?',
      wipe: '⚠️ FACTORY RESET - This will erase ALL data. Are you absolutely sure?',
      sync: 'Force sync policies?',
      disable_network: 'Disable network access?',
      enable_network: 'Enable network access?',
      reset_password: 'Reset device password?'
    };

    if (!window.confirm(confirmMessages[command])) return;

    setCommandsExecuting({ ...commandsExecuting, [command]: true });
    try {
      await mdmAPI.sendCommand(id, command);
      toast.success(`Command '${command}' sent successfully`);
      setTimeout(() => loadDevice(), 2000);
    } catch (error) {
      toast.error(`Failed to send command: ${error.response?.data?.error || 'Unknown error'}`);
    } finally {
      setCommandsExecuting({ ...commandsExecuting, [command]: false });
    }
  };

  // Handle policy creation
  const handleCreatePolicy = async () => {
    try {
      await mdmAPI.pushPolicy(id, selectedPolicyType, policyForm);
      toast.success(`${selectedPolicyType} policy created and pushed`);
      setShowPolicyModal(false);
      setPolicyForm({});
      setSelectedPolicyType(null);
      loadDevice();
    } catch (error) {
      toast.error(`Failed to create policy: ${error.response?.data?.error || 'Unknown error'}`);
    }
  };

  // Get status color
  const getStatusColor = (status) => {
    switch (status) {
      case 'enrolled':
      case 'active':
        return 'text-green-600 bg-green-100';
      case 'pending':
        return 'text-yellow-600 bg-yellow-100';
      case 'offline':
      case 'retired':
        return 'text-red-600 bg-red-100';
      default:
        return 'text-gray-600 bg-gray-100';
    }
  };

  if (loading) {
    return (
      <div className="admin-container">
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <RefreshCw className="w-8 h-8 text-blue-500 animate-spin mx-auto mb-2" />
            <p className="text-gray-600">Loading device details...</p>
          </div>
        </div>
      </div>
    );
  }

  if (!device) {
    return (
      <div className="admin-container">
        <div className="bg-red-50 border border-red-200 p-6 rounded-lg">
          <AlertCircle className="w-6 h-6 text-red-500 mb-3" />
          <h3 className="text-lg font-semibold text-red-800">Device Not Found</h3>
          <button onClick={() => navigate('/admin/mdm')} className="mt-3 text-blue-600 hover:text-blue-800">
            ← Back to MDM Dashboard
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="admin-container">
      {/* Header */}
      <div className="bg-gradient-to-r from-blue-600 to-indigo-700 text-white p-6 rounded-lg mb-6">
        <div className="flex justify-between items-start">
          <div className="flex items-start space-x-4">
            <button
              onClick={() => navigate('/admin/mdm')}
              className="p-2 bg-white bg-opacity-20 hover:bg-opacity-30 rounded-lg transition"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <Smartphone className="w-12 h-12 opacity-80" />
            <div>
              <h1 className="text-3xl font-bold mb-2">
                {editMode ? (
                  <input
                    type="text"
                    value={editForm.name || device.name}
                    onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                    className="bg-transparent border-b-2 border-white outline-none"
                  />
                ) : device.name}
              </h1>
              <div className="flex items-center space-x-4 opacity-90">
                <span className={`inline-flex px-3 py-1 text-xs font-semibold rounded-full ${getStatusColor(device.enrollment_status)}`}>
                  {device.enrollment_status}
                </span>
                {device.model && <span>{device.model}</span>}
                {device.serial_number && <span>SN: {device.serial_number}</span>}
                {device.imei && <span>IMEI: {device.imei}</span>}
              </div>
            </div>
          </div>
          <div className="flex space-x-2">
            {editMode ? (
              <>
                <button onClick={handleSaveEdit} className="bg-white text-blue-600 px-4 py-2 rounded-lg hover:bg-blue-50">
                  <Save className="w-4 h-4 inline mr-2" />Save
                </button>
                <button onClick={() => { setEditMode(false); setEditForm({}); }} className="bg-white bg-opacity-20 text-white px-4 py-2 rounded-lg hover:bg-opacity-30">
                  <X className="w-4 h-4 inline mr-2" />Cancel
                </button>
              </>
            ) : (
              <>
                <button onClick={() => { setEditMode(true); setEditForm(device); }} className="bg-white bg-opacity-20 text-white px-4 py-2 rounded-lg hover:bg-opacity-30">
                  <Edit className="w-4 h-4 inline mr-2" />Edit
                </button>
                <button onClick={handleRefresh} className={`bg-white bg-opacity-20 text-white px-4 py-2 rounded-lg hover:bg-opacity-30 ${refreshing ? 'opacity-75' : ''}`}>
                  <RefreshCw className={`w-4 h-4 inline mr-2 ${refreshing ? 'animate-spin' : ''}`} />
                  Refresh
                </button>
                <button onClick={() => setShowDeleteModal(true)} className="bg-red-500 bg-opacity-80 text-white px-4 py-2 rounded-lg hover:bg-opacity-100">
                  <Trash2 className="w-4 h-4 inline mr-2" />Delete
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-500 text-sm">Connection</p>
              <p className="text-xl font-bold">
                {device.wifi_connected ? 'Online' : device.vpn_active ? 'VPN' : 'Offline'}
              </p>
            </div>
            <div className="flex space-x-1">
              {device.wifi_connected && <Wifi className="w-5 h-5 text-green-500" />}
              {device.vpn_active && <Shield className="w-5 h-5 text-blue-500" />}
              {device.hotspot_broadcasting && <Signal className="w-5 h-5 text-orange-500" />}
            </div>
          </div>
        </div>
        
        <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-500 text-sm">Active Users</p>
              <p className="text-xl font-bold">{status?.current_users || device.current_users || 0}</p>
            </div>
            <Users className="w-8 h-8 text-blue-500" />
          </div>
        </div>
        
        <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-500 text-sm">Data Today</p>
              <p className="text-xl font-bold">{status?.data_used_today_mb || device.data_used_today_mb || 0} MB</p>
            </div>
            <Database className="w-8 h-8 text-purple-500" />
          </div>
        </div>
        
        <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-500 text-sm">Revenue Today</p>
              <p className="text-xl font-bold text-green-600">
                ${((status?.revenue_today_cents || device.revenue_today_cents || 0) / 100).toFixed(2)}
              </p>
            </div>
            <DollarSign className="w-8 h-8 text-green-500" />
          </div>
        </div>
      </div>

      {/* Quick Commands */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4 mb-6">
        <h3 className="font-semibold mb-3">Device Commands</h3>
        <div className="flex flex-wrap gap-2">
          <button 
            onClick={() => handleCommand('sync')} 
            disabled={commandsExecuting.sync}
            className="bg-blue-50 text-blue-600 px-4 py-2 rounded-lg hover:bg-blue-100 transition disabled:opacity-50"
          >
            <Download className="w-4 h-4 inline mr-2" />
            {commandsExecuting.sync ? 'Syncing...' : 'Force Sync'}
          </button>
          <button 
            onClick={() => handleCommand('reboot')}
            disabled={commandsExecuting.reboot}
            className="bg-gray-50 text-gray-700 px-4 py-2 rounded-lg hover:bg-gray-100 transition disabled:opacity-50"
          >
            <Power className="w-4 h-4 inline mr-2" />
            {commandsExecuting.reboot ? 'Rebooting...' : 'Reboot'}
          </button>
          <button 
            onClick={() => handleCommand('lock')}
            disabled={commandsExecuting.lock}
            className="bg-yellow-50 text-yellow-700 px-4 py-2 rounded-lg hover:bg-yellow-100 transition disabled:opacity-50"
          >
            <Lock className="w-4 h-4 inline mr-2" />
            {commandsExecuting.lock ? 'Locking...' : 'Lock Device'}
          </button>
          <button 
            onClick={() => handleCommand('unlock')}
            disabled={commandsExecuting.unlock}
            className="bg-green-50 text-green-700 px-4 py-2 rounded-lg hover:bg-green-100 transition disabled:opacity-50"
          >
            <Unlock className="w-4 h-4 inline mr-2" />
            {commandsExecuting.unlock ? 'Unlocking...' : 'Unlock'}
          </button>
          <button 
            onClick={() => handleCommand('reset_password')}
            disabled={commandsExecuting.reset_password}
            className="bg-purple-50 text-purple-700 px-4 py-2 rounded-lg hover:bg-purple-100 transition disabled:opacity-50"
          >
            <Shield className="w-4 h-4 inline mr-2" />
            {commandsExecuting.reset_password ? 'Resetting...' : 'Reset Password'}
          </button>
          <button 
            onClick={() => handleCommand('disable_network')}
            disabled={commandsExecuting.disable_network}
            className="bg-orange-50 text-orange-700 px-4 py-2 rounded-lg hover:bg-orange-100 transition disabled:opacity-50"
          >
            <WifiOff className="w-4 h-4 inline mr-2" />
            {commandsExecuting.disable_network ? 'Disabling...' : 'Disable Network'}
          </button>
          <button 
            onClick={() => handleCommand('enable_network')}
            disabled={commandsExecuting.enable_network}
            className="bg-teal-50 text-teal-700 px-4 py-2 rounded-lg hover:bg-teal-100 transition disabled:opacity-50"
          >
            <Wifi className="w-4 h-4 inline mr-2" />
            {commandsExecuting.enable_network ? 'Enabling...' : 'Enable Network'}
          </button>
          <button 
            onClick={() => handleCommand('wipe')}
            disabled={commandsExecuting.wipe}
            className="bg-red-50 text-red-600 px-4 py-2 rounded-lg hover:bg-red-100 transition disabled:opacity-50"
          >
            <Trash2 className="w-4 h-4 inline mr-2" />
            {commandsExecuting.wipe ? 'Wiping...' : 'Factory Reset'}
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200">
        <div className="border-b border-gray-200">
          <nav className="flex space-x-8 px-6">
            {['overview', 'policies', 'status', 'enrollment', 'activity'].map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`py-4 px-1 border-b-2 font-medium text-sm capitalize transition ${
                  activeTab === tab
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                {tab}
              </button>
            ))}
          </nav>
        </div>

        <div className="p-6">
          {/* Overview Tab */}
          {activeTab === 'overview' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <h3 className="font-semibold mb-4">Device Information</h3>
                <div className="space-y-3">
                  <div className="flex justify-between py-2 border-b border-gray-100">
                    <span className="text-gray-500">Device Name</span>
                    <span className="font-medium">{device.name}</span>
                  </div>
                  <div className="flex justify-between py-2 border-b border-gray-100">
                    <span className="text-gray-500">Model</span>
                    <span className="font-medium">{device.model || 'Unknown'}</span>
                  </div>
                  <div className="flex justify-between py-2 border-b border-gray-100">
                    <span className="text-gray-500">Serial Number</span>
                    <span className="font-medium font-mono text-sm">{device.serial_number || '—'}</span>
                  </div>
                  <div className="flex justify-between py-2 border-b border-gray-100">
                    <span className="text-gray-500">IMEI</span>
                    <span className="font-medium font-mono text-sm">{device.imei || '—'}</span>
                  </div>
                  <div className="flex justify-between py-2 border-b border-gray-100">
                    <span className="text-gray-500">Group</span>
                    <span className="font-medium">{device.group || 'default'}</span>
                  </div>
                  <div className="flex justify-between py-2 border-b border-gray-100">
                    <span className="text-gray-500">Google Device ID</span>
                    <span className="font-medium font-mono text-sm">{device.google_device_id || '—'}</span>
                  </div>
                  <div className="flex justify-between py-2">
                    <span className="text-gray-500">Created</span>
                    <span className="font-medium">
                      {device.created_at ? new Date(device.created_at).toLocaleString() : '—'}
                    </span>
                  </div>
                </div>
              </div>

              <div>
                <h3 className="font-semibold mb-4">Connection Status</h3>
                <div className="space-y-3">
                  <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <div className="flex items-center">
                      <Wifi className={`w-5 h-5 mr-3 ${device.wifi_connected ? 'text-green-500' : 'text-gray-400'}`} />
                      <span>WiFi</span>
                    </div>
                    <span className={`text-sm font-medium ${device.wifi_connected ? 'text-green-600' : 'text-gray-500'}`}>
                      {device.wifi_connected ? 'Connected' : 'Disconnected'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <div className="flex items-center">
                      <Shield className={`w-5 h-5 mr-3 ${device.vpn_active ? 'text-blue-500' : 'text-gray-400'}`} />
                      <span>VPN</span>
                    </div>
                    <span className={`text-sm font-medium ${device.vpn_active ? 'text-blue-600' : 'text-gray-500'}`}>
                      {device.vpn_active ? 'Active' : 'Inactive'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <div className="flex items-center">
                      <Signal className={`w-5 h-5 mr-3 ${device.hotspot_broadcasting ? 'text-orange-500' : 'text-gray-400'}`} />
                      <span>Hotspot</span>
                    </div>
                    <span className={`text-sm font-medium ${device.hotspot_broadcasting ? 'text-orange-600' : 'text-gray-500'}`}>
                      {device.hotspot_broadcasting ? 'Broadcasting' : 'Off'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <div className="flex items-center">
                      <Battery className="w-5 h-5 mr-3 text-gray-500" />
                      <span>Battery</span>
                    </div>
                    <span className="text-sm font-medium">
                      {device.battery_level !== null && device.battery_level !== undefined ? `${device.battery_level}%` : '—'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <div className="flex items-center">
                      <Clock className="w-5 h-5 mr-3 text-gray-500" />
                      <span>Last Check-in</span>
                    </div>
                    <span className="text-sm font-medium">
                      {device.last_check_in_at ? new Date(device.last_check_in_at).toLocaleString() : 'Never'}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Policies Tab */}
          {activeTab === 'policies' && (
            <div className="space-y-6">
              <div className="flex justify-between items-center">
                <h3 className="text-lg font-semibold">Device Policies</h3>
                <button 
                  onClick={() => {
                    setSelectedPolicyType('wifi');
                    setPolicyForm({});
                    setShowPolicyModal(true);
                  }}
                  className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition flex items-center"
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Add Policy
                </button>
              </div>

              {/* Policy Categories */}
              <div className="space-y-4">
                <div className="border border-gray-200 rounded-lg p-4">
                  <h4 className="font-semibold mb-3 text-gray-800">Network & Connectivity</h4>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    <PolicyCard
                      icon={Wifi}
                      title="WiFi Settings"
                      description="Configure WiFi networks"
                      type="wifi"
                      hasPolicy={policies.some(p => p.policy_type === 'wifi')}
                      onConfigure={() => { setSelectedPolicyType('wifi'); setPolicyForm({}); setShowPolicyModal(true); }}
                    />
                    <PolicyCard
                      icon={Shield}
                      title="VPN Settings"
                      description="Setup VPN connections"
                      type="vpn"
                      hasPolicy={policies.some(p => p.policy_type === 'vpn')}
                      onConfigure={() => { setSelectedPolicyType('vpn'); setPolicyForm({}); setShowPolicyModal(true); }}
                    />
                    <PolicyCard
                      icon={Signal}
                      title="Hotspot Configuration"
                      description="Manage hotspot settings"
                      type="hotspot"
                      hasPolicy={policies.some(p => p.policy_type === 'hotspot')}
                      onConfigure={() => { setSelectedPolicyType('hotspot'); setPolicyForm({}); setShowPolicyModal(true); }}
                    />
                  </div>
                </div>

                <div className="border border-gray-200 rounded-lg p-4">
                  <h4 className="font-semibold mb-3 text-gray-800">Applications & Data Management</h4>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    <PolicyCard
                      icon={Package}
                      title="Applications"
                      description="Manage installed apps"
                      type="apps"
                      hasPolicy={policies.some(p => p.policy_type === 'apps')}
                      onConfigure={() => { setSelectedPolicyType('apps'); setPolicyForm({}); setShowPolicyModal(true); }}
                    />
                    <PolicyCard
                      icon={ShieldCheck}
                      title="Security"
                      description="Device security settings"
                      type="security"
                      hasPolicy={policies.some(p => p.policy_type === 'security')}
                      onConfigure={() => { setSelectedPolicyType('security'); setPolicyForm({}); setShowPolicyModal(true); }}
                    />
                    <PolicyCard
                      icon={Database}
                      title="Data Quotas"
                      description="Set data usage limits"
                      type="quota"
                      hasPolicy={policies.some(p => p.policy_type === 'quota')}
                      onConfigure={() => { setSelectedPolicyType('quota'); setPolicyForm({}); setShowPolicyModal(true); }}
                    />
                  </div>
                </div>

                <div className="border border-gray-200 rounded-lg p-4">
                  <h4 className="font-semibold mb-3 text-gray-800">Usage & Monitoring</h4>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    <PolicyCard
                      icon={Clock}
                      title="Usage Restrictions"
                      description="Set time-based limits"
                      type="restrictions"
                      hasPolicy={policies.some(p => p.policy_type === 'restrictions')}
                      onConfigure={() => { setSelectedPolicyType('restrictions'); setPolicyForm({}); setShowPolicyModal(true); }}
                    />
                    <PolicyCard
                      icon={Activity}
                      title="Monitoring"
                      description="Activity monitoring settings"
                      type="monitoring"
                      hasPolicy={policies.some(p => p.policy_type === 'monitoring')}
                      onConfigure={() => { setSelectedPolicyType('monitoring'); setPolicyForm({}); setShowPolicyModal(true); }}
                    />
                  </div>
                </div>
              </div>

              {/* Applied Policies List */}
              {policies.length > 0 && (
                <div>
                  <h4 className="font-semibold mb-3">Applied Policies</h4>
                  <div className="space-y-2">
                    {policies.map((policy) => (
                      <div key={policy.id} className="border border-gray-200 rounded-lg p-4 flex justify-between items-center">
                        <div>
                          <h5 className="font-semibold capitalize">{policy.policy_type} Policy</h5>
                          <p className="text-sm text-gray-500">
                            Applied: {policy.applied_at ? new Date(policy.applied_at).toLocaleString() : 'Not yet applied'}
                          </p>
                        </div>
                        <div className="flex items-center space-x-2">
                          <span className={`px-2 py-1 text-xs rounded-full ${
                            policy.active ? 'bg-green-100 text-green-600' : 'bg-gray-100 text-gray-600'
                          }`}>
                            {policy.active ? 'Active' : 'Inactive'}
                          </span>
                          <button className="text-blue-600 hover:text-blue-800">
                            <Settings className="w-5 h-5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Status Tab */}
          {activeTab === 'status' && (
            <div className="space-y-6">
              {status ? (
                <>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="bg-gray-50 p-4 rounded-lg">
                      <div className="flex items-center mb-2">
                        <HardDrive className="w-5 h-5 text-gray-500 mr-2" />
                        <span className="font-medium">Storage</span>
                      </div>
                      <div className="text-2xl font-bold">{status.storage_used_gb || 0} GB</div>
                      <div className="text-sm text-gray-500">of {status.storage_total_gb || 0} GB used</div>
                      <div className="mt-2 bg-gray-200 rounded-full h-2">
                        <div 
                          className="bg-blue-500 h-2 rounded-full transition-all"
                          style={{ width: `${Math.min((status.storage_used_gb / status.storage_total_gb) * 100 || 0, 100)}%` }}
                        />
                      </div>
                    </div>

                    <div className="bg-gray-50 p-4 rounded-lg">
                      <div className="flex items-center mb-2">
                        <Cpu className="w-5 h-5 text-gray-500 mr-2" />
                        <span className="font-medium">CPU Usage</span>
                      </div>
                      <div className="text-2xl font-bold">{status.cpu_usage || 0}%</div>
                      <div className="text-sm text-gray-500">Average load</div>
                    </div>

                    <div className="bg-gray-50 p-4 rounded-lg">
                      <div className="flex items-center mb-2">
                        <Activity className="w-5 h-5 text-gray-500 mr-2" />
                        <span className="font-medium">Memory</span>
                      </div>
                      <div className="text-2xl font-bold">{status.memory_used_mb || 0} MB</div>
                      <div className="text-sm text-gray-500">of {status.memory_total_mb || 0} MB used</div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="bg-blue-50 border border-blue-200 p-4 rounded-lg">
                      <div className="flex items-center">
                        <Info className="w-5 h-5 text-blue-600 mr-3" />
                        <div>
                          <h4 className="font-semibold text-blue-800">System Information</h4>
                          <p className="text-blue-700 text-sm mt-1">
                            OS: {status.os_version || 'Unknown'} • 
                            Security Patch: {status.security_patch || 'Unknown'} • 
                            Compliance: {status.compliance_status || 'Unknown'}
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="bg-green-50 border border-green-200 p-4 rounded-lg">
                      <div className="flex items-center">
                        <Activity className="w-5 h-5 text-green-600 mr-3" />
                        <div>
                          <h4 className="font-semibold text-green-800">Network Status</h4>
                          <p className="text-green-700 text-sm mt-1">
                            WiFi: {status.wifi_connected ? 'Connected' : 'Disconnected'} • 
                            VPN: {status.vpn_active ? 'Active' : 'Inactive'} • 
                            Hotspot: {status.hotspot_broadcasting ? 'On' : 'Off'}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                </>
              ) : (
                <div className="text-center py-8 text-gray-500">
                  <Monitor className="w-12 h-12 text-gray-400 mx-auto mb-3" />
                  <p>No status information available</p>
                  <p className="text-sm mt-2">Device may be offline or not reporting</p>
                </div>
              )}
            </div>
          )}

          {/* Enrollment Tab */}
          {activeTab === 'enrollment' && (
            <div className="space-y-6">
              <div className="flex justify-between items-center">
                <h3 className="text-lg font-semibold">Device Enrollment</h3>
                {device.enrollment_status === 'pending' && (
                  <button 
                    onClick={handleGenerateEnrollment}
                    className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition"
                  >
                    <QrCode className="w-4 h-4 inline mr-2" />
                    Generate Enrollment QR
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <h4 className="font-semibold mb-3">Enrollment Details</h4>
                  <div className="space-y-2">
                    <div className="flex justify-between py-2 border-b border-gray-100">
                      <span className="text-gray-500">Status</span>
                      <span className={`px-2 py-1 text-xs font-semibold rounded-full ${getStatusColor(device.enrollment_status)}`}>
                        {device.enrollment_status}
                      </span>
                    </div>
                    <div className="flex justify-between py-2 border-b border-gray-100">
                      <span className="text-gray-500">Enrollment Token</span>
                      <span className="font-mono text-sm">
                        {enrollment?.enrollment_token ? enrollment.enrollment_token.slice(0, 8) + '...' : '—'}
                      </span>
                    </div>
                    <div className="flex justify-between py-2 border-b border-gray-100">
                      <span className="text-gray-500">Expires</span>
                      <span className="text-sm">
                        {enrollment?.expires_at ? new Date(enrollment.expires_at).toLocaleString() : '—'}
                      </span>
                    </div>
                    <div className="flex justify-between py-2">
                      <span className="text-gray-500">Google Device ID</span>
                      <span className="font-mono text-sm">{device.google_device_id || '—'}</span>
                    </div>
                  </div>
                </div>

                {enrollment && device.enrollment_status === 'pending' && (
                  <div className="text-center">
                    <h4 className="font-semibold mb-3">Enrollment QR Code</h4>
                    <div className="bg-gray-50 p-4 rounded-lg inline-block">
                      <QRCode
                        value={enrollment.qr_code_payload || ''}
                        size={200}
                        level="Q"
                      />
                    </div>
                    <p className="text-sm text-gray-500 mt-3">
                      Scan during device setup to enroll
                    </p>
                  </div>
                )}
              </div>

              {device.enrollment_status === 'pending' && (
                <div className="bg-blue-50 border border-blue-200 p-4 rounded-lg">
                  <h4 className="font-semibold text-blue-800 mb-2">Enrollment Instructions</h4>
                  <ol className="text-sm text-blue-700 space-y-1 list-decimal list-inside">
                    <li>Factory reset the Android device</li>
                    <li>Start device setup and connect to WiFi</li>
                    <li>On the welcome screen, tap 6 times in the same spot</li>
                    <li>Scan the QR code when prompted</li>
                    <li>Device will download management app and complete enrollment</li>
                    <li>Status will update to "Enrolled" once complete</li>
                  </ol>
                </div>
              )}
            </div>
          )}

          {/* Activity Tab */}
          {activeTab === 'activity' && (
            <div className="space-y-4">
              <h3 className="text-lg font-semibold">Device Activity Log</h3>
              <div className="text-center py-8 text-gray-500">
                <Activity className="w-12 h-12 text-gray-400 mx-auto mb-3" />
                <p>Activity logs coming soon</p>
                <p className="text-sm mt-2">Device events and audit logs will be displayed here</p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      {showDeleteModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg max-w-md w-full p-6">
            <div className="flex items-center mb-4">
              <AlertCircle className="w-6 h-6 text-red-500 mr-3" />
              <h2 className="text-xl font-semibold">Delete Device</h2>
            </div>
            <p className="text-gray-600 mb-6">
              Are you sure you want to delete "{device.name}"? This action cannot be undone.
            </p>
            <div className="flex justify-end space-x-3">
              <button
                onClick={() => setShowDeleteModal(false)}
                className="px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition"
              >
                Cancel
              </button>
              <button
                onClick={handleDelete}
                className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition"
              >
                Delete Device
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Enrollment Modal */}
      {showEnrollmentModal && enrollment && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-200">
              <div className="flex justify-between items-center">
                <h2 className="text-xl font-semibold">Device Enrollment</h2>
                <button onClick={() => setShowEnrollmentModal(false)} className="text-gray-400 hover:text-gray-600">
                  <X className="w-6 h-6" />
                </button>
              </div>
            </div>
            <div className="p-6">
              <div className="text-center">
                <div className="bg-gray-50 p-8 rounded-lg inline-block mb-6">
                  <QRCode
                    value={enrollment.qr_code_payload || ''}
                    size={256}
                    level="Q"
                  />
                </div>
                <div className="space-y-3">
                  <div className="bg-blue-50 border border-blue-200 p-4 rounded-lg text-left">
                    <h4 className="font-semibold text-blue-800 mb-2">Instructions:</h4>
                    <ol className="text-sm text-blue-700 space-y-1 list-decimal list-inside">
                      <li>Factory reset the Android device</li>
                      <li>Connect to WiFi during setup</li>
                      <li>Tap 6 times on the welcome screen</li>
                      <li>Scan this QR code</li>
                      <li>Complete enrollment process</li>
                    </ol>
                  </div>
                  <div className="flex items-center justify-between text-sm text-gray-500">
                    <span>Token: {enrollment.enrollment_token}</span>
                    <span>Expires: {new Date(enrollment.expires_at).toLocaleString()}</span>
                  </div>
                </div>
              </div>
              <div className="flex justify-end space-x-3 pt-6">
                <button
                  onClick={() => {
                    const canvas = document.querySelector('canvas');
                    const url = canvas.toDataURL('image/png');
                    const a = document.createElement('a');
                    a.href = url;
                    a.download = `enrollment-${device.name}.png`;
                    a.click();
                  }}
                  className="px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition"
                >
                  <Download className="w-4 h-4 inline mr-2" />
                  Download QR
                </button>
                <button
                  onClick={() => setShowEnrollmentModal(false)}
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
                >
                  Done
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Policy Configuration Modal */}
      {showPolicyModal && selectedPolicyType && (
        <PolicyConfigModal
          type={selectedPolicyType}
          config={policyForm}
          setConfig={setPolicyForm}
          onClose={() => {
            setShowPolicyModal(false);
            setPolicyForm({});
            setSelectedPolicyType(null);
          }}
          onSave={handleCreatePolicy}
        />
      )}
    </div>
  );
};

// Policy Card Component
const PolicyCard = ({ icon: Icon, title, description, type, hasPolicy, onConfigure }) => (
  <div className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition">
    <div className="flex items-center justify-between mb-2">
      <Icon className="w-6 h-6 text-blue-500" />
      {hasPolicy && (
        <span className="text-xs px-2 py-1 bg-green-100 text-green-600 rounded-full">Configured</span>
      )}
    </div>
    <h5 className="font-semibold mb-1">{title}</h5>
    <p className="text-sm text-gray-600 mb-3">{description}</p>
    <button 
      onClick={onConfigure}
      className="w-full text-sm bg-blue-50 text-blue-600 py-2 rounded hover:bg-blue-100 transition"
    >
      {hasPolicy ? 'Modify' : 'Configure'}
    </button>
  </div>
);

// Policy Configuration Modal Component
const PolicyConfigModal = ({ type, config, setConfig, onClose, onSave }) => {
  const policyConfigs = {
    wifi: {
      title: 'WiFi Configuration',
      icon: Wifi,
      fields: (
        <>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Network SSID *</label>
            <input
              type="text"
              value={config.ssid || ''}
              onChange={(e) => setConfig({ ...config, ssid: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              placeholder="Enter WiFi network name"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Password</label>
            <input
              type="password"
              value={config.password || ''}
              onChange={(e) => setConfig({ ...config, password: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              placeholder="WiFi password"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Security Type</label>
            <select
              value={config.security || 'WPA2'}
              onChange={(e) => setConfig({ ...config, security: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            >
              <option value="Open">Open</option>
              <option value="WPA2">WPA2</option>
              <option value="WPA3">WPA3</option>
            </select>
          </div>
          <div className="flex items-center">
            <input
              type="checkbox"
              checked={config.autoConnect || false}
              onChange={(e) => setConfig({ ...config, autoConnect: e.target.checked })}
              className="h-4 w-4 text-blue-600 rounded border-gray-300"
            />
            <label className="ml-2 text-sm text-gray-700">Auto-connect when in range</label>
          </div>
        </>
      )
    },
    vpn: {
      title: 'VPN Configuration',
      icon: Shield,
      fields: (
        <>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">VPN Server *</label>
            <input
              type="text"
              value={config.server || ''}
              onChange={(e) => setConfig({ ...config, server: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              placeholder="vpn.example.com"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">VPN Type</label>
            <select
              value={config.type || 'WireGuard'}
              onChange={(e) => setConfig({ ...config, type: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            >
              <option value="WireGuard">WireGuard</option>
              <option value="OpenVPN">OpenVPN</option>
              <option value="IKEv2">IKEv2</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Username</label>
            <input
              type="text"
              value={config.username || ''}
              onChange={(e) => setConfig({ ...config, username: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Password/Key</label>
            <textarea
              value={config.credentials || ''}
              onChange={(e) => setConfig({ ...config, credentials: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              rows="3"
            />
          </div>
        </>
      )
    },
    hotspot: {
      title: 'Hotspot Configuration',
      icon: Signal,
      fields: (
        <>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Hotspot Name *</label>
            <input
              type="text"
              value={config.ssid || ''}
              onChange={(e) => setConfig({ ...config, ssid: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              placeholder="Sateva-Hotspot"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Password *</label>
            <input
              type="text"
              value={config.password || ''}
              onChange={(e) => setConfig({ ...config, password: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              placeholder="Min 8 characters"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Max Connections</label>
            <input
              type="number"
              value={config.maxConnections || 10}
              onChange={(e) => setConfig({ ...config, maxConnections: parseInt(e.target.value) })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              min="1"
              max="50"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Band</label>
            <select
              value={config.band || '2.4GHz'}
              onChange={(e) => setConfig({ ...config, band: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            >
              <option value="2.4GHz">2.4 GHz</option>
              <option value="5GHz">5 GHz</option>
            </select>
          </div>
        </>
      )
    },
    // Add more policy types here...
  };

  const policyConfig = policyConfigs[type] || { title: 'Policy Configuration', icon: Settings, fields: null };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="p-6 border-b border-gray-200">
          <div className="flex justify-between items-center">
            <div className="flex items-center">
              <policyConfig.icon className="w-6 h-6 text-blue-600 mr-3" />
              <h2 className="text-xl font-semibold">{policyConfig.title}</h2>
            </div>
            <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
              <X className="w-6 h-6" />
            </button>
          </div>
        </div>
        <div className="p-6">
          <div className="space-y-4">
            {policyConfig.fields}
          </div>
          <div className="flex justify-end space-x-3 pt-6">
            <button
              onClick={onClose}
              className="px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition"
            >
              Cancel
            </button>
            <button
              onClick={onSave}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
            >
              <Send className="w-4 h-4 inline mr-2" />
              Apply Policy
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default MDMDeviceDetail;