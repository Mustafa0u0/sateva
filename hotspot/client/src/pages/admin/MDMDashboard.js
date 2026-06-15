import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { mdmAPI } from '../../utils/api';
import QRCode from 'react-qr-code';
import toast from 'react-hot-toast';
import { 
  Plus, 
  ShieldCheck, 
  Eye, 
  QrCode, 
  Trash2, 
  X, 
  RefreshCw,
  Smartphone,
  Wifi,
  Shield,
  Activity,
  Download,
  Settings,
  Users,
  AlertCircle,
  CheckCircle,
  Clock,
  ChevronRight,
  Search,
  Filter,
  MoreVertical,
  Edit,
  Copy,
  Send,
  Power,
  Lock,
  Unlock,
  WifiOff,
  Globe,
  Battery,
  Signal,
  HardDrive,
  Cpu,
  Monitor
} from 'lucide-react';
import {
  LineChart,
  Line,
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer
} from 'recharts';

const MDMDashboard = () => {
  const navigate = useNavigate();
  const [devices, setDevices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showEnrollModal, setShowEnrollModal] = useState(false);
  const [showPolicyModal, setShowPolicyModal] = useState(false);
  const [activeTab, setActiveTab] = useState('overview');
  const [selectedDevice, setSelectedDevice] = useState(null);
  const [enrollment, setEnrollment] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('active'); // Changed default to 'active' to hide retired by default
  const [connectionFilter, setConnectionFilter] = useState('all');
  const [selectedDevices, setSelectedDevices] = useState([]);
  const [showRetired, setShowRetired] = useState(false);
  const [commandDeviceSearch, setCommandDeviceSearch] = useState('');
  const [stats, setStats] = useState({
    total: 0,
    enrolled: 0,
    active: 0,
    offline: 0,
    policies: 0,
    alerts: 0
  });

  // Form states
  const [deviceForm, setDeviceForm] = useState({ 
    name: '', 
    serial_number: '', 
    imei: '',
    model: '',
    group: 'default' 
  });
  
  const [policyForm, setPolicyForm] = useState({
    type: 'wifi',
    name: '',
    description: '',
    config: {}
  });

  useEffect(() => {
    loadDashboard();
    const interval = setInterval(loadDashboard, 30000); // Refresh every 30s
    
    // Close dropdowns when clicking outside
    const handleClickOutside = (event) => {
      if (!event.target.closest('[id^="dropdown-"]') && !event.target.closest('button')) {
        document.querySelectorAll('[id^="dropdown-"]').forEach(d => {
          d.classList.add('hidden');
        });
      }
    };
    
    document.addEventListener('click', handleClickOutside);
    
    return () => {
      clearInterval(interval);
      document.removeEventListener('click', handleClickOutside);
    };
  }, []);

  const loadDashboard = async () => {
    try {
      const res = await mdmAPI.getDevices();
      const deviceList = res.data.devices || [];
      setDevices(deviceList);
      
      // Calculate stats (exclude retired devices)
      const activeDeviceList = deviceList.filter(d => d.enrollment_status !== 'retired');
      setStats({
        total: activeDeviceList.length,
        enrolled: activeDeviceList.filter(d => d.enrollment_status === 'enrolled').length,
        active: activeDeviceList.filter(d => d.wifi_connected || d.vpn_active).length,
        offline: activeDeviceList.filter(d => !d.wifi_connected && !d.vpn_active).length,
        policies: activeDeviceList.reduce((sum, d) => sum + (d.policy_count || 0), 0),
        alerts: activeDeviceList.filter(d => d.has_alert).length
      });
    } catch (error) {
      console.error('Failed to load dashboard:', error);
      toast.error('Failed to load dashboard');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateDevice = async (e) => {
    e.preventDefault();
    
    // Validate required fields
    if (!deviceForm.name || deviceForm.name.trim() === '') {
      toast.error('Device name is required');
      return;
    }
    
    try {
      // Send all device fields
      const deviceData = {
        name: deviceForm.name.trim(),
        serial_number: deviceForm.serial_number?.trim() || null,
        imei: deviceForm.imei?.trim() || null,
        model: deviceForm.model?.trim() || null,
        group: deviceForm.group || 'default'
      };
      
      const res = await mdmAPI.createDevice(deviceData);
      const device = res.data.device;
      
      // Generate enrollment immediately
      const enrollRes = await mdmAPI.enrollDevice(device.id);
      setEnrollment(enrollRes.data.enrollment);
      setSelectedDevice(device);
      
      toast.success('✓ Device created and enrollment token generated');
      
      // Reset form
      setDeviceForm({ 
        name: '', 
        serial_number: '', 
        imei: '',
        model: '',
        group: 'default' 
      });
      
      loadDashboard();
    } catch (error) {
      const errorMessage = error.response?.data?.error || 'Failed to create device';
      const validationErrors = error.response?.data?.fields;
      
      if (validationErrors) {
        // Show specific validation errors
        Object.entries(validationErrors).forEach(([field, message]) => {
          toast.error(`${field}: ${message}`);
        });
      } else {
        toast.error(errorMessage);
      }
    }
  };

  const handlePushPolicy = async (deviceId, policyType) => {
    try {
      await mdmAPI.pushPolicy(deviceId, policyType, policyForm.config);
      toast.success(`${policyType} policy pushed successfully`);
      loadDashboard();
    } catch (error) {
      toast.error(`Failed to push ${policyType} policy`);
    }
  };

  const handleDeviceCommand = async (deviceId, command) => {
    try {
      await mdmAPI.sendCommand(deviceId, command);
      toast.success(`✓ Command '${command}' sent successfully`);
    } catch (error) {
      const errorMessage = error.response?.data?.error || error.message || 'Unknown error';
      const statusCode = error.response?.status;
      
      // Provide specific error messages based on status code
      if (statusCode === 409) {
        toast.error(`⚠️ Cannot send command: Device is not enrolled with Google MDM yet. Please enroll the device first.`);
      } else if (statusCode === 404) {
        toast.error(`❌ Device not found. Please refresh the page.`);
      } else if (statusCode === 502) {
        toast.error(`🔌 Mobile platform unreachable. Please check if the backend service is running.`);
      } else if (statusCode === 503) {
        toast.error(`🔧 MDM features are disabled. Please enable MDM in configuration.`);
      } else {
        toast.error(`❌ Failed to send command '${command}': ${errorMessage}`);
      }
      
      console.error('Command error:', error);
    }
  };

  const handleDeleteDevice = async (deviceId, deviceName) => {
    if (!window.confirm(`Are you sure you want to retire "${deviceName}"? This action will mark the device as retired and remove it from active management.`)) {
      return;
    }
    
    try {
      await mdmAPI.retireDevice(deviceId);
      toast.success(`✓ Device "${deviceName}" has been retired`);
      setSelectedDevices(prev => prev.filter(id => id !== deviceId));
      
      // Immediately update the local state to reflect the retirement
      setDevices(prev => prev.map(device => 
        device.id === deviceId 
          ? { ...device, enrollment_status: 'retired' }
          : device
      ));
      
      // Then refresh from server for consistency
      setTimeout(loadDashboard, 500);
    } catch (error) {
      toast.error(`Failed to retire device: ${error.response?.data?.error || 'Unknown error'}`);
    }
  };

  const handleBulkDelete = async () => {
    if (selectedDevices.length === 0) {
      toast.error('No devices selected');
      return;
    }
    
    if (!window.confirm(`Are you sure you want to retire ${selectedDevices.length} selected device(s)? This will mark them as retired and remove them from active management.`)) {
      return;
    }
    
    let successCount = 0;
    let failCount = 0;
    
    for (const deviceId of selectedDevices) {
      try {
        await mdmAPI.retireDevice(deviceId);
        successCount++;
      } catch (error) {
        failCount++;
      }
    }
    
    if (successCount > 0) {
      toast.success(`✓ Successfully retired ${successCount} device(s)`);
    }
    if (failCount > 0) {
      toast.error(`Failed to retire ${failCount} device(s)`);
    }
    
    setSelectedDevices([]);
    loadDashboard();
  };

  const handleSelectAll = () => {
    if (selectedDevices.length === filteredDevices.length) {
      setSelectedDevices([]);
    } else {
      setSelectedDevices(filteredDevices.map(d => d.id));
    }
  };

  const handleSelectDevice = (deviceId) => {
    setSelectedDevices(prev => {
      if (prev.includes(deviceId)) {
        return prev.filter(id => id !== deviceId);
      } else {
        return [...prev, deviceId];
      }
    });
  };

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

  const filteredDevices = devices.filter(device => {
    const matchesSearch = device.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          device.serial_number?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          device.imei?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          device.model?.toLowerCase().includes(searchTerm.toLowerCase());
    
    // Handle status filtering with special case for 'active' (non-retired)
    let matchesStatus;
    if (filterStatus === 'active') {
      matchesStatus = device.enrollment_status !== 'retired';
    } else if (filterStatus === 'all') {
      matchesStatus = true;
    } else {
      matchesStatus = device.enrollment_status === filterStatus;
    }
    
    const matchesConnection = connectionFilter === 'all' ||
                             (connectionFilter === 'online' && (device.wifi_connected || device.vpn_active)) ||
                             (connectionFilter === 'offline' && !device.wifi_connected && !device.vpn_active);
    
    return matchesSearch && matchesStatus && matchesConnection;
  });

  // Filtered devices for Commands tab (exclude retired, with search)
  const activeDevicesForCommands = devices.filter(device => {
    // Exclude retired devices
    if (device.enrollment_status === 'retired') return false;
    
    // Search filter
    if (commandDeviceSearch.trim()) {
      const search = commandDeviceSearch.toLowerCase();
      const matchesSearch = device.name.toLowerCase().includes(search) ||
                           device.serial_number?.toLowerCase().includes(search) ||
                           device.imei?.toLowerCase().includes(search) ||
                           device.model?.toLowerCase().includes(search);
      return matchesSearch;
    }
    
    return true;
  });

  // Mock data for charts
  const usageData = [
    { time: '00:00', devices: 12, data: 45 },
    { time: '04:00', devices: 15, data: 52 },
    { time: '08:00', devices: 25, data: 78 },
    { time: '12:00', devices: 30, data: 95 },
    { time: '16:00', devices: 28, data: 88 },
    { time: '20:00', devices: 20, data: 65 },
    { time: '23:59', devices: 18, data: 55 }
  ];

  const statusDistribution = [
    { name: 'Active', value: stats.active, color: '#10b981' },
    { name: 'Enrolled', value: stats.enrolled - stats.active, color: '#3b82f6' },
    { name: 'Offline', value: stats.offline, color: '#ef4444' },
    { name: 'Pending', value: stats.total - stats.enrolled, color: '#f59e0b' }
  ];

  return (
    <div className="p-8">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 px-8 py-6 mb-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-gray-100 rounded-lg">
              <ShieldCheck className="h-5 w-5 text-gray-600" />
            </div>
            <div>
              <h1 className="text-2xl font-semibold text-gray-900">MDM Control Center</h1>
              <p className="text-sm text-gray-600 mt-1">Manage and monitor your device fleet</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowEnrollModal(true)}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-gray-900 border border-transparent rounded-md hover:bg-gray-800"
            >
              <Plus className="h-4 w-4" />
              Enroll Device
            </button>
            <button
              onClick={loadDashboard}
              className="p-2 text-gray-400 hover:text-gray-600 border border-gray-300 rounded-md hover:bg-gray-50"
            >
              <RefreshCw className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-4 mb-6">
        <div className="bg-white p-5 rounded-lg border border-gray-200">
          <div className="flex items-start justify-between">
            <div className="min-w-0">
              <p className="text-sm text-gray-600">Total Devices</p>
              <p className="text-2xl font-semibold text-gray-900 mt-1">{stats.total}</p>
            </div>
            <div className="p-2 bg-gray-100 rounded-lg">
              <Smartphone className="h-5 w-5 text-gray-600" />
            </div>
          </div>
        </div>
        
        <div className="bg-white p-5 rounded-lg border border-gray-200">
          <div className="flex items-start justify-between">
            <div className="min-w-0">
              <p className="text-sm text-gray-600">Enrolled</p>
              <p className="text-2xl font-semibold text-green-600 mt-1">{stats.enrolled}</p>
            </div>
            <div className="p-2 bg-green-100 rounded-lg">
              <CheckCircle className="h-5 w-5 text-green-600" />
            </div>
          </div>
        </div>
        
        <div className="bg-white p-5 rounded-lg border border-gray-200">
          <div className="flex items-start justify-between">
            <div className="min-w-0">
              <p className="text-sm text-gray-600">Active</p>
              <p className="text-2xl font-semibold text-blue-600 mt-1">{stats.active}</p>
            </div>
            <div className="p-2 bg-blue-100 rounded-lg">
              <Activity className="h-5 w-5 text-blue-600" />
            </div>
          </div>
        </div>
        
        <div className="bg-white p-5 rounded-lg border border-gray-200">
          <div className="flex items-start justify-between">
            <div className="min-w-0">
              <p className="text-sm text-gray-600">Offline</p>
              <p className="text-2xl font-semibold text-red-600 mt-1">{stats.offline}</p>
            </div>
            <div className="p-2 bg-red-100 rounded-lg">
              <WifiOff className="h-5 w-5 text-red-600" />
            </div>
          </div>
        </div>
        
        <div className="bg-white p-5 rounded-lg border border-gray-200">
          <div className="flex items-start justify-between">
            <div className="min-w-0">
              <p className="text-sm text-gray-600">Policies</p>
              <p className="text-2xl font-semibold text-gray-900 mt-1">{stats.policies}</p>
            </div>
            <div className="p-2 bg-indigo-100 rounded-lg">
              <Shield className="h-5 w-5 text-indigo-600" />
            </div>
          </div>
        </div>
        
        <div className="bg-white p-5 rounded-lg border border-gray-200">
          <div className="flex items-start justify-between">
            <div className="min-w-0">
              <p className="text-sm text-gray-600">Alerts</p>
              <p className="text-2xl font-semibold text-amber-600 mt-1">{stats.alerts}</p>
            </div>
            <div className="p-2 bg-amber-100 rounded-lg">
              <AlertCircle className="h-5 w-5 text-amber-600" />
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="bg-white rounded-lg border border-gray-200 mb-6">
        <div className="border-b border-gray-200">
          <nav className="flex space-x-8 px-6" aria-label="Tabs">
            {['overview', 'devices', 'policies', 'monitoring', 'commands'].map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`py-4 px-1 border-b-2 font-medium text-sm capitalize transition ${
                  activeTab === tab
                    ? 'border-gray-900 text-gray-900'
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
            <div className="space-y-6">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-gray-50 p-4 rounded-lg">
                  <h3 className="font-semibold mb-4">Device Activity (24h)</h3>
                  <ResponsiveContainer width="100%" height={200}>
                    <AreaChart data={usageData}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="time" />
                      <YAxis />
                      <Tooltip />
                      <Area type="monotone" dataKey="devices" stroke="#3b82f6" fill="#93c5fd" />
                      <Area type="monotone" dataKey="data" stroke="#10b981" fill="#86efac" />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
                
                <div className="bg-gray-50 p-4 rounded-lg">
                  <h3 className="font-semibold mb-4">Status Distribution</h3>
                  <div className="flex flex-col">
                    <ResponsiveContainer width="100%" height={180}>
                      <PieChart>
                        <Pie
                          data={statusDistribution.filter(item => item.value > 0)}
                          cx="50%"
                          cy="50%"
                          outerRadius={70}
                          fill="#8884d8"
                          dataKey="value"
                        >
                          {statusDistribution.filter(item => item.value > 0).map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip formatter={(value, name) => [value, name]} />
                      </PieChart>
                    </ResponsiveContainer>
                    
                    {/* Custom Legend */}
                    <div className="flex flex-wrap gap-2 mt-2">
                      {statusDistribution.filter(item => item.value > 0).map((entry, index) => (
                        <div key={index} className="flex items-center">
                          <div 
                            className="w-3 h-3 rounded-full mr-2" 
                            style={{ backgroundColor: entry.color }}
                          ></div>
                          <span className="text-sm text-gray-600">
                            {entry.name}: {entry.value}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              <div className="bg-yellow-50 border border-yellow-200 p-4 rounded-lg">
                <div className="flex items-center">
                  <AlertCircle className="w-5 h-5 text-yellow-600 mr-3" />
                  <div>
                    <h4 className="font-semibold text-yellow-800">System Status</h4>
                    <p className="text-yellow-700 text-sm mt-1">
                      MDM system operational. {stats.alerts > 0 ? `${stats.alerts} devices need attention.` : 'All devices functioning normally.'}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Devices Tab */}
          {activeTab === 'devices' && (
            <div>
              {/* Search and Filter */}
              <div className="flex flex-col gap-4 mb-4">
                <div className="flex justify-between items-center">
                  <div className="flex space-x-3 flex-1">
                    <div className="relative flex-1 max-w-md">
                      <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                      <input
                        type="text"
                        placeholder="Search by name, serial, IMEI, or model..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="pl-10 pr-4 py-2 w-full border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      />
                    </div>
                    <select
                      value={filterStatus}
                      onChange={(e) => setFilterStatus(e.target.value)}
                      className="px-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent appearance-none"
                    >
                      <option value="active">Active Devices</option>
                      <option value="enrolled">Enrolled Only</option>
                      <option value="pending">Pending Only</option>
                      <option value="retired">Retired Only</option>
                      <option value="all">All Devices (Inc. Retired)</option>
                    </select>
                    <select
                      value={connectionFilter}
                      onChange={(e) => setConnectionFilter(e.target.value)}
                      className="px-4 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent appearance-none"
                    >
                      <option value="all">All Connections</option>
                      <option value="online">Online</option>
                      <option value="offline">Offline</option>
                    </select>
                  </div>
                  <button
                    onClick={() => setShowEnrollModal(true)}
                    className="bg-gray-900 text-white px-4 py-2 rounded-md hover:bg-gray-800 transition flex items-center"
                  >
                    <Plus className="w-5 h-5 mr-2" />
                    Add Device
                  </button>
                </div>
                
                {/* Bulk Actions Bar */}
                {selectedDevices.length > 0 && (
                  <div className="flex items-center justify-between bg-gray-50 border border-gray-200 rounded-md p-3">
                    <div className="flex items-center space-x-3">
                      <span className="text-gray-700 font-medium">
                        {selectedDevices.length} device{selectedDevices.length > 1 ? 's' : ''} selected
                      </span>
                      <button
                        onClick={() => setSelectedDevices([])}
                        className="text-gray-600 hover:text-gray-800 text-sm underline"
                      >
                        Clear selection
                      </button>
                    </div>
                    <div className="flex items-center space-x-2">
                      <button
                        onClick={handleBulkDelete}
                        className="bg-red-600 text-white px-3 py-1.5 rounded-md hover:bg-red-700 transition flex items-center text-sm"
                      >
                        <Trash2 className="w-4 h-4 mr-1" />
                        Retire Selected
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Devices Table */}
              <div className="overflow-visible rounded-lg border border-gray-200">
                <table className="w-full min-w-full table-fixed">
                  <thead className="bg-gray-50 border-y border-gray-200">
                    <tr>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-12">
                        <input
                          type="checkbox"
                          checked={filteredDevices.length > 0 && selectedDevices.length === filteredDevices.length}
                          onChange={handleSelectAll}
                          className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                        />
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Device
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Serial/IMEI
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Status
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Connection
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Last Check-in
                      </th>
                      <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider" style={{width: '150px'}}>
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {filteredDevices.map((device) => (
                      <tr key={device.id} className="hover:bg-gray-50">
                        <td className="px-4 py-4">
                          <input
                            type="checkbox"
                            checked={selectedDevices.includes(device.id)}
                            onChange={() => handleSelectDevice(device.id)}
                            className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                          />
                        </td>
                        <td className="px-4 py-4">
                          <div className="flex items-center">
                            <Smartphone className="w-8 h-8 text-gray-400 mr-3" />
                            <div>
                              <div className="font-medium">{device.name}</div>
                              <div className="text-sm text-gray-500">{device.model || 'Unknown Model'}</div>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-4 text-sm text-gray-600">
                          {device.serial_number || device.imei || '—'}
                        </td>
                        <td className="px-4 py-4">
                          <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getStatusColor(device.enrollment_status)}`}>
                            {device.enrollment_status}
                          </span>
                        </td>
                        <td className="px-4 py-4">
                          <div className="flex items-center space-x-2">
                            {device.wifi_connected && <Wifi className="w-4 h-4 text-green-500" />}
                            {device.vpn_active && <Shield className="w-4 h-4 text-blue-500" />}
                            {device.hotspot_broadcasting && <Signal className="w-4 h-4 text-orange-500" />}
                            {!device.wifi_connected && !device.vpn_active && (
                              <span className="text-gray-400 text-sm">Offline</span>
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-4 text-sm text-gray-600">
                          {device.last_check_in_at ? new Date(device.last_check_in_at).toLocaleString() : '—'}
                        </td>
                        <td className="px-4 py-4 text-right">
                          <div className="flex items-center justify-end space-x-1">
                            <button
                              onClick={() => navigate(`/admin/mdm/devices/${device.id}`)}
                              className="p-1.5 text-blue-600 hover:text-blue-800 hover:bg-blue-50 rounded transition"
                              title="View Details"
                            >
                              <Eye className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => {
                                setSelectedDevice(device);
                                setShowPolicyModal(true);
                              }}
                              className="p-1.5 text-indigo-600 hover:text-indigo-800 hover:bg-indigo-50 rounded transition"
                              title="Manage Policies"
                            >
                              <Settings className="w-4 h-4" />
                            </button>
                            <div className="relative">
                              <button 
                                onClick={(e) => {
                                  e.stopPropagation();
                                  const button = e.currentTarget;
                                  const dropdown = document.getElementById(`dropdown-${device.id}`);
                                  
                                  // Close all other dropdowns
                                  document.querySelectorAll('[id^="dropdown-"]').forEach(d => {
                                    if (d.id !== `dropdown-${device.id}`) d.classList.add('hidden');
                                  });
                                  
                                  // Calculate if dropdown should open upward
                                  const rect = button.getBoundingClientRect();
                                  const spaceBelow = window.innerHeight - rect.bottom;
                                  const dropdownHeight = 380; // Approximate height of the dropdown
                                  
                                  if (spaceBelow < dropdownHeight) {
                                    // Open upward
                                    dropdown.classList.remove('top-full', 'mt-1');
                                    dropdown.classList.add('bottom-full', 'mb-1');
                                  } else {
                                    // Open downward (default)
                                    dropdown.classList.remove('bottom-full', 'mb-1');
                                    dropdown.classList.add('top-full', 'mt-1');
                                  }
                                  
                                  dropdown.classList.toggle('hidden');
                                }}
                                className="p-1.5 text-gray-400 hover:text-gray-600 hover:bg-gray-50 rounded transition"
                                title="More Actions"
                              >
                                <MoreVertical className="w-4 h-4" />
                              </button>
                              <div 
                                id={`dropdown-${device.id}`}
                                className="absolute right-0 top-full mt-1 w-48 bg-white rounded-lg shadow-xl border border-gray-200 hidden max-h-96 overflow-y-auto"
                                style={{ maxHeight: 'min(384px, 90vh)', zIndex: 9999 }}
                              >
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    document.getElementById(`dropdown-${device.id}`).classList.add('hidden');
                                    handleDeviceCommand(device.id, 'reboot');
                                  }}
                                  className="w-full text-left px-4 py-2 hover:bg-gray-50 flex items-center text-sm rounded-t-lg transition"
                                >
                                  <Power className="w-4 h-4 mr-2" />
                                  Reboot
                                </button>
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    document.getElementById(`dropdown-${device.id}`).classList.add('hidden');
                                    handleDeviceCommand(device.id, 'lock');
                                  }}
                                  className="w-full text-left px-4 py-2 hover:bg-gray-50 flex items-center text-sm transition"
                                >
                                  <Lock className="w-4 h-4 mr-2" />
                                  Lock Device
                                </button>
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    document.getElementById(`dropdown-${device.id}`).classList.add('hidden');
                                    handleDeviceCommand(device.id, 'unlock');
                                  }}
                                  className="w-full text-left px-4 py-2 hover:bg-gray-50 flex items-center text-sm transition"
                                >
                                  <Unlock className="w-4 h-4 mr-2" />
                                  Unlock Device
                                </button>
                                <div className="border-t border-gray-200 my-1"></div>
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    document.getElementById(`dropdown-${device.id}`).classList.add('hidden');
                                    navigate(`/admin/mdm/devices/${device.id}`);
                                  }}
                                  className="w-full text-left px-4 py-2 hover:bg-gray-50 flex items-center text-sm transition"
                                >
                                  <Settings className="w-4 h-4 mr-2" />
                                  Device Settings
                                </button>
                                <div className="border-t border-gray-200 my-1"></div>
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    document.getElementById(`dropdown-${device.id}`).classList.add('hidden');
                                    handleDeviceCommand(device.id, 'wipe');
                                  }}
                                  className="w-full text-left px-4 py-2 hover:bg-red-50 flex items-center text-red-600 text-sm transition"
                                >
                                  <AlertCircle className="w-4 h-4 mr-2" />
                                  Factory Reset
                                </button>
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    document.getElementById(`dropdown-${device.id}`).classList.add('hidden');
                                    handleDeleteDevice(device.id, device.name);
                                  }}
                                  className="w-full text-left px-4 py-2 hover:bg-red-50 flex items-center text-red-600 text-sm rounded-b-lg transition"
                                  disabled={device.enrollment_status === 'retired'}
                                >
                                  <Trash2 className="w-4 h-4 mr-2" />
                                  {device.enrollment_status === 'retired' ? 'Already Retired' : 'Retire Device'}
                                </button>
                              </div>
                            </div>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                
                {/* Empty State */}
                {filteredDevices.length === 0 && (
                  <div className="text-center py-12">
                    <Smartphone className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                    <h3 className="text-lg font-medium text-gray-900 mb-1">No devices found</h3>
                    <p className="text-gray-500">
                      {devices.length === 0 
                        ? "Start by adding a device to your MDM fleet" 
                        : "Try adjusting your search or filters"}
                    </p>
                    {devices.length === 0 && (
                      <button
                        onClick={() => setShowEnrollModal(true)}
                        className="mt-4 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition inline-flex items-center"
                      >
                        <Plus className="w-5 h-5 mr-2" />
                        Add First Device
                      </button>
                    )}
                  </div>
                )}
              </div>
              
              {/* Results Summary */}
              {devices.length > 0 && (
                <div className="mt-4 text-sm text-gray-600">
                  Showing {filteredDevices.length} of {devices.length} device{devices.length !== 1 ? 's' : ''}
                </div>
              )}
            </div>
          )}

          {/* Policies Tab */}
          {activeTab === 'policies' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {/* WiFi Policy Card */}
                <div className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition">
                  <div className="flex items-center justify-between mb-3">
                    <Wifi className="w-8 h-8 text-blue-500" />
                    <span className="text-sm text-gray-500">WiFi Configuration</span>
                  </div>
                  <h3 className="font-semibold mb-2">Network Settings</h3>
                  <p className="text-gray-600 text-sm mb-4">Configure WiFi networks and security settings</p>
                  <button
                    onClick={() => {
                      setPolicyForm({ ...policyForm, type: 'wifi' });
                      setShowPolicyModal(true);
                    }}
                    className="w-full bg-blue-50 text-blue-600 py-2 rounded hover:bg-blue-100 transition"
                  >
                    Configure WiFi
                  </button>
                </div>

                {/* VPN Policy Card */}
                <div className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition">
                  <div className="flex items-center justify-between mb-3">
                    <Shield className="w-8 h-8 text-green-500" />
                    <span className="text-sm text-gray-500">VPN Configuration</span>
                  </div>
                  <h3 className="font-semibold mb-2">VPN Settings</h3>
                  <p className="text-gray-600 text-sm mb-4">Setup VPN connections and security protocols</p>
                  <button
                    onClick={() => {
                      setPolicyForm({ ...policyForm, type: 'vpn' });
                      setShowPolicyModal(true);
                    }}
                    className="w-full bg-green-50 text-green-600 py-2 rounded hover:bg-green-100 transition"
                  >
                    Configure VPN
                  </button>
                </div>

                {/* Hotspot Policy Card */}
                <div className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition">
                  <div className="flex items-center justify-between mb-3">
                    <Signal className="w-8 h-8 text-orange-500" />
                    <span className="text-sm text-gray-500">Hotspot Settings</span>
                  </div>
                  <h3 className="font-semibold mb-2">Hotspot Config</h3>
                  <p className="text-gray-600 text-sm mb-4">Manage hotspot SSID, password, and limits</p>
                  <button
                    onClick={() => {
                      setPolicyForm({ ...policyForm, type: 'hotspot' });
                      setShowPolicyModal(true);
                    }}
                    className="w-full bg-orange-50 text-orange-600 py-2 rounded hover:bg-orange-100 transition"
                  >
                    Configure Hotspot
                  </button>
                </div>

                {/* Quota Policy Card */}
                <div className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition">
                  <div className="flex items-center justify-between mb-3">
                    <HardDrive className="w-8 h-8 text-purple-500" />
                    <span className="text-sm text-gray-500">Data Management</span>
                  </div>
                  <h3 className="font-semibold mb-2">Data Quotas</h3>
                  <p className="text-gray-600 text-sm mb-4">Set data limits and usage restrictions</p>
                  <button
                    onClick={() => {
                      setPolicyForm({ ...policyForm, type: 'quota' });
                      setShowPolicyModal(true);
                    }}
                    className="w-full bg-purple-50 text-purple-600 py-2 rounded hover:bg-purple-100 transition"
                  >
                    Set Quotas
                  </button>
                </div>

                {/* Security Policy Card */}
                <div className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition">
                  <div className="flex items-center justify-between mb-3">
                    <Lock className="w-8 h-8 text-red-500" />
                    <span className="text-sm text-gray-500">Security Settings</span>
                  </div>
                  <h3 className="font-semibold mb-2">Device Security</h3>
                  <p className="text-gray-600 text-sm mb-4">Password policies and security restrictions</p>
                  <button
                    onClick={() => {
                      setPolicyForm({ ...policyForm, type: 'security' });
                      setShowPolicyModal(true);
                    }}
                    className="w-full bg-red-50 text-red-600 py-2 rounded hover:bg-red-100 transition"
                  >
                    Configure Security
                  </button>
                </div>

                {/* Apps Policy Card */}
                <div className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition">
                  <div className="flex items-center justify-between mb-3">
                    <Monitor className="w-8 h-8 text-indigo-500" />
                    <span className="text-sm text-gray-500">App Management</span>
                  </div>
                  <h3 className="font-semibold mb-2">Applications</h3>
                  <p className="text-gray-600 text-sm mb-4">Manage installed apps and permissions</p>
                  <button
                    onClick={() => {
                      setPolicyForm({ ...policyForm, type: 'apps' });
                      setShowPolicyModal(true);
                    }}
                    className="w-full bg-indigo-50 text-indigo-600 py-2 rounded hover:bg-indigo-100 transition"
                  >
                    Manage Apps
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Monitoring Tab */}
          {activeTab === 'monitoring' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2 space-y-4">
                  <div className="bg-gray-50 p-4 rounded-lg">
                    <h3 className="font-semibold mb-4">Real-time Device Status</h3>
                    <div className="space-y-3">
                      {devices.slice(0, 5).map((device) => (
                        <div key={device.id} className="bg-white p-3 rounded border border-gray-200">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center space-x-3">
                              <div className={`w-3 h-3 rounded-full ${device.wifi_connected ? 'bg-green-500' : 'bg-gray-400'}`} />
                              <div>
                                <p className="font-medium">{device.name}</p>
                                <p className="text-sm text-gray-500">
                                  {device.current_users || 0} users • {device.data_used_today_mb || 0} MB today
                                </p>
                              </div>
                            </div>
                            <div className="flex items-center space-x-2">
                              <Battery className="w-4 h-4 text-gray-400" />
                              <span className="text-sm text-gray-600">{device.battery_level || '—'}%</span>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="space-y-4">
                  <div className="bg-gray-50 p-4 rounded-lg">
                    <h3 className="font-semibold mb-4">System Health</h3>
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-gray-600">API Response</span>
                        <span className="text-sm font-medium text-green-600">Healthy</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-gray-600">Google AMAPI</span>
                        <span className="text-sm font-medium text-green-600">Connected</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-gray-600">Database</span>
                        <span className="text-sm font-medium text-green-600">Active</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-gray-600">Webhook</span>
                        <span className="text-sm font-medium text-yellow-600">Not Configured</span>
                      </div>
                    </div>
                  </div>

                  <div className="bg-gray-50 border border-gray-200 p-4 rounded-lg">
                    <div className="flex items-center">
                      <Activity className="w-5 h-5 text-gray-600 mr-3" />
                      <div>
                        <h4 className="font-semibold text-gray-800">Live Updates</h4>
                        <p className="text-gray-700 text-sm mt-1">
                          Auto-refresh every 30 seconds
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Commands Tab */}
          {activeTab === 'commands' && (
            <div className="space-y-6">
              <div className="bg-yellow-50 border border-yellow-200 p-4 rounded-lg">
                <div className="flex items-center">
                  <AlertCircle className="w-5 h-5 text-yellow-600 mr-3" />
                  <div>
                    <h4 className="font-semibold text-yellow-800">Remote Commands</h4>
                    <p className="text-yellow-700 text-sm mt-1">
                      Send remote commands to manage devices. Use with caution as some commands cannot be undone.
                    </p>
                  </div>
                </div>
              </div>

              {/* Device Selection */}
              <div className="bg-white border border-gray-200 rounded-lg p-4">
                <h3 className="font-semibold mb-3">Select Target Device</h3>
                
                {/* Search Input */}
                <div className="relative mb-3">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                  <input
                    type="text"
                    placeholder="Search devices by name, serial, or IMEI..."
                    value={commandDeviceSearch}
                    onChange={(e) => setCommandDeviceSearch(e.target.value)}
                    className="pl-10 pr-4 py-2 w-full border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>

                <select 
                  value={selectedDevice?.id || ''}
                  onChange={(e) => {
                    const device = activeDevicesForCommands.find(d => d.id === e.target.value);
                    setSelectedDevice(device);
                  }}
                  className="w-full p-2 border border-gray-300 rounded"
                >
                  <option value="">Choose a device...</option>
                  {activeDevicesForCommands.map(device => (
                    <option key={device.id} value={device.id}>
                      {device.name} 
                      {device.enrollment_status === 'enrolled' ? ' ✅' : device.enrollment_status === 'pending' ? ' ⏳' : ' ❌'} 
                      ({device.serial_number || device.imei || device.id})
                    </option>
                  ))}
                </select>
                {selectedDevice && (
                  <div className={`mt-3 p-3 rounded ${
                    selectedDevice.enrollment_status === 'enrolled' ? 'bg-green-50' :
                    selectedDevice.enrollment_status === 'pending' ? 'bg-yellow-50' : 'bg-red-50'
                  }`}>
                    <p className="text-sm"><span className="font-medium">Device:</span> {selectedDevice.name}</p>
                    <p className="text-sm"><span className="font-medium">Status:</span> {selectedDevice.wifi_connected ? 'Online' : 'Offline'}</p>
                    <p className="text-sm"><span className="font-medium">Model:</span> {selectedDevice.model || 'Unknown'}</p>
                    <p className="text-sm">
                      <span className="font-medium">Enrollment:</span> 
                      <span className={`ml-2 px-2 py-1 text-xs font-semibold rounded-full ${getStatusColor(selectedDevice.enrollment_status)}`}>
                        {selectedDevice.enrollment_status}
                      </span>
                    </p>
                    
                    {selectedDevice.enrollment_status !== 'enrolled' && (
                      <div className="mt-3 p-2 bg-amber-100 border border-amber-300 rounded">
                        <p className="text-amber-800 text-xs font-medium">
                          ⚠️ This device must be enrolled with Google MDM before commands can be sent.
                        </p>
                        {selectedDevice.enrollment_status === 'pending' && (
                          <button
                            onClick={async () => {
                              try {
                                const res = await mdmAPI.enrollDevice(selectedDevice.id);
                                setEnrollment(res.data.enrollment);
                                toast.success('✓ Enrollment token generated successfully');
                                loadDashboard(); // Refresh to update status
                              } catch (error) {
                                toast.error('Failed to generate enrollment token');
                              }
                            }}
                            className="mt-2 bg-amber-600 text-white px-3 py-1 text-xs rounded hover:bg-amber-700 transition"
                          >
                            Generate Enrollment Token
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                <div className="border border-gray-200 rounded-lg p-4">
                  <Power className="w-8 h-8 text-gray-500 mb-3" />
                  <h3 className="font-semibold mb-2">Reboot Device</h3>
                  <p className="text-gray-600 text-sm mb-4">Restart the device remotely</p>
                  <button 
                    onClick={() => selectedDevice && handleDeviceCommand(selectedDevice.id, 'reboot')}
                    disabled={!selectedDevice}
                    className={`w-full py-2 rounded transition ${
                      selectedDevice 
                        ? 'bg-gray-100 text-gray-700 hover:bg-gray-200' 
                        : 'bg-gray-50 text-gray-400 cursor-not-allowed'
                    }`}
                  >
                    Send Reboot
                  </button>
                </div>

                <div className="border border-gray-200 rounded-lg p-4">
                  <Lock className="w-8 h-8 text-blue-500 mb-3" />
                  <h3 className="font-semibold mb-2">Lock Device</h3>
                  <p className="text-gray-600 text-sm mb-4">Lock the device screen immediately</p>
                  <button 
                    onClick={() => selectedDevice && handleDeviceCommand(selectedDevice.id, 'lock')}
                    disabled={!selectedDevice}
                    className={`w-full py-2 rounded transition ${
                      selectedDevice 
                        ? 'bg-blue-50 text-blue-600 hover:bg-blue-100' 
                        : 'bg-gray-50 text-gray-400 cursor-not-allowed'
                    }`}
                  >
                    Lock Now
                  </button>
                </div>

                <div className="border border-gray-200 rounded-lg p-4">
                  <Unlock className="w-8 h-8 text-green-500 mb-3" />
                  <h3 className="font-semibold mb-2">Reset Password</h3>
                  <p className="text-gray-600 text-sm mb-4">Clear device password/PIN</p>
                  <button 
                    onClick={() => selectedDevice && handleDeviceCommand(selectedDevice.id, 'reset_password')}
                    disabled={!selectedDevice}
                    className={`w-full py-2 rounded transition ${
                      selectedDevice 
                        ? 'bg-green-50 text-green-600 hover:bg-green-100' 
                        : 'bg-gray-50 text-gray-400 cursor-not-allowed'
                    }`}
                  >
                    Reset Password
                  </button>
                </div>

                <div className="border border-gray-200 rounded-lg p-4">
                  <Download className="w-8 h-8 text-indigo-500 mb-3" />
                  <h3 className="font-semibold mb-2">Force Sync</h3>
                  <p className="text-gray-600 text-sm mb-4">Force policy synchronization</p>
                  <button 
                    onClick={() => selectedDevice && handleDeviceCommand(selectedDevice.id, 'sync')}
                    disabled={!selectedDevice}
                    className={`w-full py-2 rounded transition ${
                      selectedDevice 
                        ? 'bg-indigo-50 text-indigo-600 hover:bg-indigo-100' 
                        : 'bg-gray-50 text-gray-400 cursor-not-allowed'
                    }`}
                  >
                    Sync Now
                  </button>
                </div>

                <div className="border border-gray-200 rounded-lg p-4">
                  <WifiOff className="w-8 h-8 text-orange-500 mb-3" />
                  <h3 className="font-semibold mb-2">Disable Network</h3>
                  <p className="text-gray-600 text-sm mb-4">Temporarily disable network access</p>
                  <button 
                    onClick={() => selectedDevice && handleDeviceCommand(selectedDevice.id, 'disable_network')}
                    disabled={!selectedDevice}
                    className={`w-full py-2 rounded transition ${
                      selectedDevice 
                        ? 'bg-orange-50 text-orange-600 hover:bg-orange-100' 
                        : 'bg-gray-50 text-gray-400 cursor-not-allowed'
                    }`}
                  >
                    Disable Network
                  </button>
                </div>

                <div className="border border-red-200 rounded-lg p-4">
                  <Trash2 className="w-8 h-8 text-red-500 mb-3" />
                  <h3 className="font-semibold mb-2">Factory Reset</h3>
                  <p className="text-red-600 text-sm mb-4">⚠️ This will erase all data</p>
                  <button 
                    onClick={() => {
                      if (selectedDevice && window.confirm('Are you sure you want to factory reset this device? This will erase all data and cannot be undone.')) {
                        handleDeviceCommand(selectedDevice.id, 'wipe');
                      }
                    }}
                    disabled={!selectedDevice}
                    className={`w-full py-2 rounded transition ${
                      selectedDevice 
                        ? 'bg-red-50 text-red-600 hover:bg-red-100' 
                        : 'bg-gray-50 text-gray-400 cursor-not-allowed'
                    }`}
                  >
                    Factory Reset
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Enrollment Modal */}
      {showEnrollModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-200">
              <div className="flex justify-between items-center">
                <h2 className="text-xl font-semibold">Enroll New Device</h2>
                <button
                  onClick={() => {
                    setShowEnrollModal(false);
                    setEnrollment(null);
                    setDeviceForm({ name: '', serial_number: '', imei: '', model: '', group: 'default' });
                  }}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>
            </div>

            <div className="p-6">
              {!enrollment ? (
                <form onSubmit={handleCreateDevice} className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Device Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={deviceForm.name}
                      onChange={(e) => setDeviceForm({ ...deviceForm, name: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                      placeholder="e.g., Hotspot-001"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Serial Number
                      </label>
                      <input
                        type="text"
                        value={deviceForm.serial_number}
                        onChange={(e) => setDeviceForm({ ...deviceForm, serial_number: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                        placeholder="Optional"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        IMEI
                      </label>
                      <input
                        type="text"
                        value={deviceForm.imei}
                        onChange={(e) => setDeviceForm({ ...deviceForm, imei: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                        placeholder="Optional"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Device Model
                      </label>
                      <input
                        type="text"
                        value={deviceForm.model}
                        onChange={(e) => setDeviceForm({ ...deviceForm, model: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                        placeholder="e.g., Pixel 7"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Device Group
                      </label>
                      <select
                        value={deviceForm.group}
                        onChange={(e) => setDeviceForm({ ...deviceForm, group: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                      >
                        <option value="default">Default</option>
                        <option value="premium">Premium</option>
                        <option value="test">Test Devices</option>
                      </select>
                    </div>
                  </div>

                  <div className="flex justify-end space-x-3 pt-4">
                    <button
                      type="button"
                      onClick={() => setShowEnrollModal(false)}
                      className="px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition flex items-center"
                    >
                      <QrCode className="w-5 h-5 mr-2" />
                      Generate Enrollment QR
                    </button>
                  </div>
                </form>
              ) : (
                <div className="text-center">
                  <div className="mb-6">
                    <h3 className="text-lg font-semibold mb-2">Enrollment QR Code</h3>
                    <p className="text-gray-600">
                      Scan this QR code during device setup to enroll in MDM
                    </p>
                  </div>

                  <div id="qr-code-canvas" className="bg-gray-50 p-8 rounded-lg inline-block">
                    <QRCode
                      value={enrollment.qr_code_payload || ''}
                      size={256}
                      level="Q"
                      includeMargin={true}
                    />
                  </div>

                  <div className="mt-6 space-y-3">
                    <div className="bg-blue-50 border border-blue-200 p-4 rounded-lg text-left">
                      <h4 className="font-semibold text-blue-800 mb-2">Enrollment Instructions:</h4>
                      <ol className="text-sm text-blue-700 space-y-1 list-decimal list-inside">
                        <li>Factory reset the Android device</li>
                        <li>Start device setup and connect to WiFi</li>
                        <li>On the "Hi there" screen, tap 6 times in the same spot</li>
                        <li>Scan this QR code when prompted</li>
                        <li>Device will download management app and complete enrollment</li>
                      </ol>
                    </div>

                    <div className="flex items-center justify-between text-sm text-gray-500">
                      <span>Token: {enrollment.enrollment_token}</span>
                      <span>Expires: {new Date(enrollment.expires_at).toLocaleString()}</span>
                    </div>
                  </div>

                  <div className="flex justify-end space-x-3 pt-6">
                    <button
                      onClick={() => {
                        try {
                          // react-qr-code generates SVG, not canvas
                          const svg = document.querySelector('#qr-code-canvas svg');
                          if (!svg) {
                            toast.error('QR code not found. Please wait for it to generate.');
                            return;
                          }
                          
                          // Convert SVG to canvas for download
                          const svgData = new XMLSerializer().serializeToString(svg);
                          const canvas = document.createElement('canvas');
                          const ctx = canvas.getContext('2d');
                          const img = new Image();
                          
                          img.onload = function() {
                            canvas.width = img.width;
                            canvas.height = img.height;
                            ctx.drawImage(img, 0, 0);
                            
                            // Download the image
                            canvas.toBlob(function(blob) {
                              const url = URL.createObjectURL(blob);
                              const a = document.createElement('a');
                              a.href = url;
                              a.download = `enrollment-${selectedDevice?.name || 'device'}-qr.png`;
                              document.body.appendChild(a);
                              a.click();
                              document.body.removeChild(a);
                              URL.revokeObjectURL(url);
                              toast.success('QR code downloaded');
                            });
                          };
                          
                          img.src = 'data:image/svg+xml;base64,' + btoa(unescape(encodeURIComponent(svgData)));
                        } catch (error) {
                          toast.error('Failed to download QR code');
                          console.error('QR download error:', error);
                        }
                      }}
                      className="px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition flex items-center"
                    >
                      <Download className="w-5 h-5 mr-2" />
                      Download QR
                    </button>
                    <button
                      onClick={() => {
                        setShowEnrollModal(false);
                        setEnrollment(null);
                        setDeviceForm({ name: '', serial_number: '', imei: '', model: '', group: 'default' });
                      }}
                      className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
                    >
                      Done
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Policy Configuration Modal */}
      {showPolicyModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-200">
              <div className="flex justify-between items-center">
                <h2 className="text-xl font-semibold">Configure {policyForm.type} Policy</h2>
                <button
                  onClick={() => {
                    setShowPolicyModal(false);
                    setPolicyForm({ type: 'wifi', name: '', description: '', config: {} });
                  }}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>
            </div>

            <div className="p-6">
              {/* WiFi Configuration */}
              {policyForm.type === 'wifi' && (
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Network SSID *</label>
                    <input
                      type="text"
                      value={policyForm.config.ssid || ''}
                      onChange={(e) => setPolicyForm({ 
                        ...policyForm, 
                        config: { ...policyForm.config, ssid: e.target.value }
                      })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                      placeholder="Enter WiFi network name"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Password</label>
                    <input
                      type="password"
                      value={policyForm.config.password || ''}
                      onChange={(e) => setPolicyForm({ 
                        ...policyForm, 
                        config: { ...policyForm.config, password: e.target.value }
                      })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                      placeholder="WiFi password (leave empty for open network)"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Security Type</label>
                    <select
                      value={policyForm.config.security || 'WPA2'}
                      onChange={(e) => setPolicyForm({ 
                        ...policyForm, 
                        config: { ...policyForm.config, security: e.target.value }
                      })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="Open">Open</option>
                      <option value="WPA2">WPA2</option>
                      <option value="WPA3">WPA3</option>
                      <option value="WEP">WEP</option>
                    </select>
                  </div>
                  <div className="flex items-center">
                    <input
                      type="checkbox"
                      id="wifi-auto-connect"
                      checked={policyForm.config.autoConnect || false}
                      onChange={(e) => setPolicyForm({ 
                        ...policyForm, 
                        config: { ...policyForm.config, autoConnect: e.target.checked }
                      })}
                      className="h-4 w-4 text-blue-600 rounded border-gray-300"
                    />
                    <label htmlFor="wifi-auto-connect" className="ml-2 text-sm text-gray-700">
                      Auto-connect when in range
                    </label>
                  </div>
                </div>
              )}

              {/* VPN Configuration */}
              {policyForm.type === 'vpn' && (
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">VPN Server *</label>
                    <input
                      type="text"
                      value={policyForm.config.server || ''}
                      onChange={(e) => setPolicyForm({ 
                        ...policyForm, 
                        config: { ...policyForm.config, server: e.target.value }
                      })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                      placeholder="vpn.example.com or IP address"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">VPN Type</label>
                    <select
                      value={policyForm.config.type || 'WireGuard'}
                      onChange={(e) => setPolicyForm({ 
                        ...policyForm, 
                        config: { ...policyForm.config, type: e.target.value }
                      })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="WireGuard">WireGuard</option>
                      <option value="OpenVPN">OpenVPN</option>
                      <option value="IKEv2">IKEv2</option>
                      <option value="L2TP">L2TP/IPSec</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Username</label>
                    <input
                      type="text"
                      value={policyForm.config.username || ''}
                      onChange={(e) => setPolicyForm({ 
                        ...policyForm, 
                        config: { ...policyForm.config, username: e.target.value }
                      })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Password/Key</label>
                    <textarea
                      value={policyForm.config.credentials || ''}
                      onChange={(e) => setPolicyForm({ 
                        ...policyForm, 
                        config: { ...policyForm.config, credentials: e.target.value }
                      })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                      rows="3"
                      placeholder="Password or private key"
                    />
                  </div>
                  <div className="flex items-center">
                    <input
                      type="checkbox"
                      id="vpn-always-on"
                      checked={policyForm.config.alwaysOn || false}
                      onChange={(e) => setPolicyForm({ 
                        ...policyForm, 
                        config: { ...policyForm.config, alwaysOn: e.target.checked }
                      })}
                      className="h-4 w-4 text-blue-600 rounded border-gray-300"
                    />
                    <label htmlFor="vpn-always-on" className="ml-2 text-sm text-gray-700">
                      Always-on VPN (reconnect automatically)
                    </label>
                  </div>
                </div>
              )}

              {/* Hotspot Configuration */}
              {policyForm.type === 'hotspot' && (
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Hotspot Name (SSID) *</label>
                    <input
                      type="text"
                      value={policyForm.config.ssid || ''}
                      onChange={(e) => setPolicyForm({ 
                        ...policyForm, 
                        config: { ...policyForm.config, ssid: e.target.value }
                      })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                      placeholder="e.g., Sateva-Hotspot-001"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Password *</label>
                    <input
                      type="text"
                      value={policyForm.config.password || ''}
                      onChange={(e) => setPolicyForm({ 
                        ...policyForm, 
                        config: { ...policyForm.config, password: e.target.value }
                      })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                      placeholder="Minimum 8 characters"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Max Connections</label>
                      <input
                        type="number"
                        value={policyForm.config.maxConnections || 10}
                        onChange={(e) => setPolicyForm({ 
                          ...policyForm, 
                          config: { ...policyForm.config, maxConnections: parseInt(e.target.value) }
                        })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                        min="1"
                        max="20"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Band</label>
                      <select
                        value={policyForm.config.band || '2.4GHz'}
                        onChange={(e) => setPolicyForm({ 
                          ...policyForm, 
                          config: { ...policyForm.config, band: e.target.value }
                        })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                      >
                        <option value="2.4GHz">2.4 GHz</option>
                        <option value="5GHz">5 GHz</option>
                        <option value="Auto">Auto</option>
                      </select>
                    </div>
                  </div>
                  <div className="flex items-center">
                    <input
                      type="checkbox"
                      id="hotspot-hidden"
                      checked={policyForm.config.hidden || false}
                      onChange={(e) => setPolicyForm({ 
                        ...policyForm, 
                        config: { ...policyForm.config, hidden: e.target.checked }
                      })}
                      className="h-4 w-4 text-blue-600 rounded border-gray-300"
                    />
                    <label htmlFor="hotspot-hidden" className="ml-2 text-sm text-gray-700">
                      Hide SSID (network won't be visible in WiFi list)
                    </label>
                  </div>
                </div>
              )}

              {/* Data Quota Configuration */}
              {policyForm.type === 'quota' && (
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Daily Data Limit</label>
                    <div className="flex space-x-2">
                      <input
                        type="number"
                        value={policyForm.config.dailyLimit || ''}
                        onChange={(e) => setPolicyForm({ 
                          ...policyForm, 
                          config: { ...policyForm.config, dailyLimit: parseInt(e.target.value) }
                        })}
                        className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                        placeholder="0 for unlimited"
                        min="0"
                      />
                      <select
                        value={policyForm.config.dailyUnit || 'GB'}
                        onChange={(e) => setPolicyForm({ 
                          ...policyForm, 
                          config: { ...policyForm.config, dailyUnit: e.target.value }
                        })}
                        className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                      >
                        <option value="MB">MB</option>
                        <option value="GB">GB</option>
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Monthly Data Limit</label>
                    <div className="flex space-x-2">
                      <input
                        type="number"
                        value={policyForm.config.monthlyLimit || ''}
                        onChange={(e) => setPolicyForm({ 
                          ...policyForm, 
                          config: { ...policyForm.config, monthlyLimit: parseInt(e.target.value) }
                        })}
                        className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                        placeholder="0 for unlimited"
                        min="0"
                      />
                      <select
                        value={policyForm.config.monthlyUnit || 'GB'}
                        onChange={(e) => setPolicyForm({ 
                          ...policyForm, 
                          config: { ...policyForm.config, monthlyUnit: e.target.value }
                        })}
                        className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                      >
                        <option value="GB">GB</option>
                        <option value="TB">TB</option>
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">When Limit Reached</label>
                    <select
                      value={policyForm.config.action || 'throttle'}
                      onChange={(e) => setPolicyForm({ 
                        ...policyForm, 
                        config: { ...policyForm.config, action: e.target.value }
                      })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="throttle">Throttle speed to 128 kbps</option>
                      <option value="block">Block data access</option>
                      <option value="notify">Notify only</option>
                    </select>
                  </div>
                  <div className="flex items-center">
                    <input
                      type="checkbox"
                      id="quota-rollover"
                      checked={policyForm.config.rollover || false}
                      onChange={(e) => setPolicyForm({ 
                        ...policyForm, 
                        config: { ...policyForm.config, rollover: e.target.checked }
                      })}
                      className="h-4 w-4 text-blue-600 rounded border-gray-300"
                    />
                    <label htmlFor="quota-rollover" className="ml-2 text-sm text-gray-700">
                      Allow unused data to roll over to next period
                    </label>
                  </div>
                </div>
              )}

              {/* Security Configuration */}
              {policyForm.type === 'security' && (
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Password Requirements</label>
                    <div className="space-y-2">
                      <input
                        type="number"
                        value={policyForm.config.minLength || 8}
                        onChange={(e) => setPolicyForm({ 
                          ...policyForm, 
                          config: { ...policyForm.config, minLength: parseInt(e.target.value) }
                        })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                        placeholder="Minimum password length"
                        min="4"
                        max="32"
                      />
                      <div className="flex items-center">
                        <input
                          type="checkbox"
                          id="require-uppercase"
                          checked={policyForm.config.requireUppercase || false}
                          onChange={(e) => setPolicyForm({ 
                            ...policyForm, 
                            config: { ...policyForm.config, requireUppercase: e.target.checked }
                          })}
                          className="h-4 w-4 text-blue-600 rounded border-gray-300"
                        />
                        <label htmlFor="require-uppercase" className="ml-2 text-sm text-gray-700">
                          Require uppercase letters
                        </label>
                      </div>
                      <div className="flex items-center">
                        <input
                          type="checkbox"
                          id="require-numbers"
                          checked={policyForm.config.requireNumbers || false}
                          onChange={(e) => setPolicyForm({ 
                            ...policyForm, 
                            config: { ...policyForm.config, requireNumbers: e.target.checked }
                          })}
                          className="h-4 w-4 text-blue-600 rounded border-gray-300"
                        />
                        <label htmlFor="require-numbers" className="ml-2 text-sm text-gray-700">
                          Require numbers
                        </label>
                      </div>
                      <div className="flex items-center">
                        <input
                          type="checkbox"
                          id="require-symbols"
                          checked={policyForm.config.requireSymbols || false}
                          onChange={(e) => setPolicyForm({ 
                            ...policyForm, 
                            config: { ...policyForm.config, requireSymbols: e.target.checked }
                          })}
                          className="h-4 w-4 text-blue-600 rounded border-gray-300"
                        />
                        <label htmlFor="require-symbols" className="ml-2 text-sm text-gray-700">
                          Require special characters
                        </label>
                      </div>
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Screen Lock Timeout</label>
                    <select
                      value={policyForm.config.lockTimeout || '5'}
                      onChange={(e) => setPolicyForm({ 
                        ...policyForm, 
                        config: { ...policyForm.config, lockTimeout: e.target.value }
                      })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="1">1 minute</option>
                      <option value="5">5 minutes</option>
                      <option value="10">10 minutes</option>
                      <option value="30">30 minutes</option>
                      <option value="never">Never</option>
                    </select>
                  </div>
                  <div className="flex items-center">
                    <input
                      type="checkbox"
                      id="encrypt-storage"
                      checked={policyForm.config.encryptStorage || false}
                      onChange={(e) => setPolicyForm({ 
                        ...policyForm, 
                        config: { ...policyForm.config, encryptStorage: e.target.checked }
                      })}
                      className="h-4 w-4 text-blue-600 rounded border-gray-300"
                    />
                    <label htmlFor="encrypt-storage" className="ml-2 text-sm text-gray-700">
                      Require device encryption
                    </label>
                  </div>
                </div>
              )}

              {/* Apps Configuration */}
              {policyForm.type === 'apps' && (
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Allowed Apps</label>
                    <textarea
                      value={policyForm.config.allowedApps || ''}
                      onChange={(e) => setPolicyForm({ 
                        ...policyForm, 
                        config: { ...policyForm.config, allowedApps: e.target.value }
                      })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                      rows="3"
                      placeholder="Package names (one per line)&#10;com.example.app&#10;com.company.tool"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Blocked Apps</label>
                    <textarea
                      value={policyForm.config.blockedApps || ''}
                      onChange={(e) => setPolicyForm({ 
                        ...policyForm, 
                        config: { ...policyForm.config, blockedApps: e.target.value }
                      })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                      rows="3"
                      placeholder="Package names to block (one per line)"
                    />
                  </div>
                  <div className="space-y-2">
                    <div className="flex items-center">
                      <input
                        type="checkbox"
                        id="block-install"
                        checked={policyForm.config.blockInstall || false}
                        onChange={(e) => setPolicyForm({ 
                          ...policyForm, 
                          config: { ...policyForm.config, blockInstall: e.target.checked }
                        })}
                        className="h-4 w-4 text-blue-600 rounded border-gray-300"
                      />
                      <label htmlFor="block-install" className="ml-2 text-sm text-gray-700">
                        Block app installation from unknown sources
                      </label>
                    </div>
                    <div className="flex items-center">
                      <input
                        type="checkbox"
                        id="block-uninstall"
                        checked={policyForm.config.blockUninstall || false}
                        onChange={(e) => setPolicyForm({ 
                          ...policyForm, 
                          config: { ...policyForm.config, blockUninstall: e.target.checked }
                        })}
                        className="h-4 w-4 text-blue-600 rounded border-gray-300"
                      />
                      <label htmlFor="block-uninstall" className="ml-2 text-sm text-gray-700">
                        Prevent uninstallation of managed apps
                      </label>
                    </div>
                  </div>
                </div>
              )}

              <div className="flex justify-end space-x-3 pt-6">
                <button
                  onClick={() => setShowPolicyModal(false)}
                  className="px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition"
                >
                  Cancel
                </button>
                <button
                  onClick={() => {
                    if (selectedDevice) {
                      handlePushPolicy(selectedDevice.id, policyForm.type);
                    }
                    setShowPolicyModal(false);
                  }}
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition flex items-center"
                >
                  <Send className="w-5 h-5 mr-2" />
                  Push Policy
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default MDMDashboard;