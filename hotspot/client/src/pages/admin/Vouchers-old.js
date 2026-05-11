import React, { useState, useEffect } from 'react';
import { adminAPI } from '../../utils/api';
import toast from 'react-hot-toast';
import { Plus, Copy, Eye, EyeOff, QrCode, Download, Trash2, Ticket, CheckCircle, AlertCircle, CheckSquare, Square, Trash } from 'lucide-react';

const Vouchers = () => {
  const [vouchers, setVouchers] = useState([]);
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [showCodes, setShowCodes] = useState(false);
  const [selectedVouchers, setSelectedVouchers] = useState(new Set());
  const [formData, setFormData] = useState({
    plan_id: '',
    count: 1,
    expires_at: ''
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [vouchersResponse, plansResponse] = await Promise.all([
        adminAPI.getVouchers(),
        adminAPI.getPlans()
      ]);
      setVouchers(vouchersResponse.data);
      setPlans(plansResponse.data);
    } catch (error) {
      console.error('Failed to load data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    try {
      const data = {
        ...formData,
        plan_id: parseInt(formData.plan_id),
        count: parseInt(formData.count),
        expires_at: formData.expires_at || null
      };

      await adminAPI.createVouchers(data);
      toast.success(`${data.count} voucher(s) created successfully`);
      setShowModal(false);
      resetForm();
      loadData();
    } catch (error) {
      console.error('Failed to create vouchers:', error);
    }
  };

  const resetForm = () => {
    setFormData({
      plan_id: '',
      count: 1,
      expires_at: ''
    });
  };

  const copyToClipboard = async (text) => {
    try {
      await navigator.clipboard.writeText(text);
      toast.success('Code copied to clipboard');
    } catch (error) {
      toast.error('Failed to copy code');
    }
  };

  const downloadQR = async (voucherId) => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`/api/download/voucher-qr/${voucherId}`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `voucher-qr-${voucherId}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
      toast.success('QR code downloaded');
    } catch (error) {
      console.error('Download error:', error);
      toast.error('Failed to download QR code');
    }
  };

  const deleteVoucher = async (voucherId, voucherCode) => {
    if (!window.confirm(`Are you sure you want to delete voucher "${voucherCode}"? This action cannot be undone.`)) {
      return;
    }

    try {
      await adminAPI.deleteVoucher(voucherId);
      toast.success(`Voucher "${voucherCode}" deleted successfully`);
      loadData();
    } catch (error) {
      console.error('Failed to delete voucher:', error);
      toast.error(`Failed to delete voucher "${voucherCode}"`);
    }
  };

  const toggleVoucherSelection = (voucherId) => {
    const newSelected = new Set(selectedVouchers);
    if (newSelected.has(voucherId)) {
      newSelected.delete(voucherId);
    } else {
      newSelected.add(voucherId);
    }
    setSelectedVouchers(newSelected);
  };

  const toggleSelectAll = () => {
    if (selectedVouchers.size === vouchers.length) {
      setSelectedVouchers(new Set());
    } else {
      setSelectedVouchers(new Set(vouchers.map(voucher => voucher.id)));
    }
  };

  const bulkDeleteVouchers = async () => {
    if (selectedVouchers.size === 0) {
      toast.error('Please select vouchers to delete');
      return;
    }

    const selectedVoucherDetails = vouchers.filter(voucher => selectedVouchers.has(voucher.id));
    const totalCount = selectedVouchers.size;

    let message = `Are you sure you want to delete ${totalCount} voucher${totalCount > 1 ? 's' : ''}?`;
    message += '\n\nThis action cannot be undone.';

    if (!window.confirm(message)) {
      return;
    }

    try {
      const deletePromises = selectedVoucherDetails.map(async (voucher) => {
        try {
          await adminAPI.deleteVoucher(voucher.id);
          return { success: true, code: voucher.code };
        } catch (error) {
          console.error(`Failed to delete voucher ${voucher.id}:`, error);
          return { success: false, code: voucher.code, error };
        }
      });

      const results = await Promise.all(deletePromises);
      const successful = results.filter(r => r.success);
      const failed = results.filter(r => !r.success);

      if (successful.length > 0) {
        toast.success(`${successful.length} voucher${successful.length > 1 ? 's' : ''} deleted successfully`);
      }
      if (failed.length > 0) {
        toast.error(`Failed to delete ${failed.length} voucher${failed.length > 1 ? 's' : ''}`);
      }

      setSelectedVouchers(new Set());
      loadData();
    } catch (error) {
      console.error('Bulk delete failed:', error);
      toast.error('Failed to delete vouchers');
    }
  };

  const deleteAllVouchers = async () => {
    if (vouchers.length === 0) {
      toast.error('No vouchers to delete');
      return;
    }

    let message = `Are you sure you want to delete ALL ${vouchers.length} vouchers?`;
    message += '\n\nThis action cannot be undone.';

    if (!window.confirm(message)) {
      return;
    }

    try {
      const deletePromises = vouchers.map(async (voucher) => {
        try {
          await adminAPI.deleteVoucher(voucher.id);
          return { success: true, code: voucher.code };
        } catch (error) {
          console.error(`Failed to delete voucher ${voucher.id}:`, error);
          return { success: false, code: voucher.code, error };
        }
      });

      const results = await Promise.all(deletePromises);
      const successful = results.filter(r => r.success);
      const failed = results.filter(r => !r.success);

      if (successful.length > 0) {
        toast.success(`${successful.length} voucher${successful.length > 1 ? 's' : ''} deleted successfully`);
      }
      if (failed.length > 0) {
        toast.error(`Failed to delete ${failed.length} voucher${failed.length > 1 ? 's' : ''}`);
      }

      setSelectedVouchers(new Set());
      loadData();
    } catch (error) {
      console.error('Delete all failed:', error);
      toast.error('Failed to delete all vouchers');
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'unused':
        return 'bg-green-500/20 text-green-300 border border-green-400/30';
      case 'used':
        return 'bg-gray-500/20 text-gray-300 border border-gray-400/30';
      case 'disabled':
        return 'bg-red-500/20 text-red-300 border border-red-400/30';
      default:
        return 'bg-gray-500/20 text-gray-300 border border-gray-400/30';
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'unused':
        return <CheckCircle className="h-4 w-4 text-green-300" />;
      case 'used':
        return <AlertCircle className="h-4 w-4 text-gray-300" />;
      case 'disabled':
        return <AlertCircle className="h-4 w-4 text-red-300" />;
      default:
        return <AlertCircle className="h-4 w-4 text-gray-300" />;
    }
  };

  return (
    <div className="space-y-6 sm:space-y-8">
      {/* Header */}
      <div className="backdrop-blur-xl bg-white/5 border border-white/10 rounded-2xl sm:rounded-3xl p-4 sm:p-6 lg:p-8">
        <div className="flex flex-col space-y-4 lg:space-y-0 lg:flex-row lg:justify-between lg:items-center">
          <div className="flex items-start sm:items-center space-x-3 sm:space-x-4">
            <div className="h-12 w-12 sm:h-16 sm:w-16 bg-gradient-to-br from-purple-400/20 to-pink-400/20 backdrop-blur-sm rounded-xl sm:rounded-2xl flex items-center justify-center border border-white/20 flex-shrink-0">
              <Ticket className="h-6 w-6 sm:h-8 sm:w-8 text-purple-300" />
            </div>
            <div className="min-w-0 flex-1">
              <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold bg-gradient-to-r from-white via-purple-200 to-pink-200 bg-clip-text text-transparent leading-tight">
                Access Vouchers
              </h1>
              <p className="text-white/70 mt-1 sm:mt-2 text-sm sm:text-base lg:text-lg">Generate and manage secure access codes</p>
            </div>
          </div>
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center space-y-2 sm:space-y-0 sm:space-x-3">
            {vouchers.length > 0 && (
              <>
                <button
                  onClick={toggleSelectAll}
                  className="bg-blue-500/20 hover:bg-blue-500/30 border border-blue-400/30 text-blue-300 hover:text-blue-200 font-semibold py-2.5 px-4 rounded-xl transition-all duration-300 flex items-center justify-center space-x-2 backdrop-blur-sm text-sm"
                  title={selectedVouchers.size === vouchers.length ? 'Deselect All' : 'Select All'}
                >
                  {selectedVouchers.size === vouchers.length ? (
                    <CheckSquare className="h-4 w-4" />
                  ) : (
                    <Square className="h-4 w-4" />
                  )}
                  <span className="hidden sm:inline">
                    {selectedVouchers.size === vouchers.length ? 'Deselect All' : 'Select All'}
                  </span>
                  <span className="sm:hidden">All</span>
                </button>
                
                {selectedVouchers.size > 0 && (
                  <button
                    onClick={bulkDeleteVouchers}
                    className="bg-red-500/20 hover:bg-red-500/30 border border-red-400/30 text-red-300 hover:text-red-200 font-semibold py-2.5 px-4 rounded-xl transition-all duration-300 flex items-center justify-center space-x-2 backdrop-blur-sm text-sm"
                  >
                    <Trash2 className="h-4 w-4" />
                    <span className="hidden sm:inline">Delete ({selectedVouchers.size})</span>
                    <span className="sm:hidden">({selectedVouchers.size})</span>
                  </button>
                )}
                
                <button
                  onClick={deleteAllVouchers}
                  className="bg-red-600/20 hover:bg-red-600/30 border border-red-500/30 text-red-300 hover:text-red-200 font-semibold py-2.5 px-4 rounded-xl transition-all duration-300 flex items-center justify-center space-x-2 backdrop-blur-sm text-sm"
                >
                  <Trash className="h-4 w-4" />
                  <span className="hidden sm:inline">Delete All</span>
                  <span className="sm:hidden">All</span>
                </button>
              </>
            )}
            
            <button
              onClick={() => setShowCodes(!showCodes)}
              className="bg-gradient-to-r from-blue-500/20 to-cyan-500/20 hover:from-blue-500/30 hover:to-cyan-500/30 border border-blue-400/30 text-blue-200 hover:text-blue-100 font-semibold py-2.5 px-4 sm:py-3 sm:px-6 rounded-xl transition-all duration-300 transform hover:scale-105 flex items-center justify-center space-x-2 backdrop-blur-sm text-sm sm:text-base"
            >
              {showCodes ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              <span className="hidden sm:inline">{showCodes ? 'Hide Codes' : 'Show Codes'}</span>
              <span className="sm:hidden">{showCodes ? 'Hide' : 'Show'}</span>
            </button>
            <button
              onClick={() => {
                resetForm();
                setShowModal(true);
              }}
              className="bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white font-semibold py-2.5 px-4 sm:py-3 sm:px-6 rounded-xl sm:rounded-2xl transition-all duration-300 transform hover:scale-105 flex items-center justify-center space-x-2 shadow-lg text-sm sm:text-base"
            >
              <Plus className="h-4 w-4 sm:h-5 sm:w-5" />
              <span className="hidden sm:inline">Generate Vouchers</span>
              <span className="sm:hidden">Generate</span>
            </button>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="backdrop-blur-xl bg-white/5 border border-white/10 rounded-3xl p-12 text-center">
          <div className="relative mx-auto w-16 h-16 mb-6">
            <div className="absolute inset-0 border-4 border-white/20 rounded-full"></div>
            <div className="absolute inset-0 border-4 border-transparent border-t-purple-400 rounded-full animate-spin"></div>
          </div>
          <p className="text-white/70 text-lg">Loading vouchers...</p>
        </div>
      ) : vouchers.length === 0 ? (
        <div className="backdrop-blur-xl bg-white/5 border border-white/10 rounded-3xl p-12 text-center">
          <div className="p-6 bg-purple-500/20 rounded-3xl border border-purple-400/30 w-fit mx-auto mb-6">
            <Ticket className="h-12 w-12 text-purple-300" />
          </div>
          <h3 className="text-2xl font-bold text-white mb-4">No Vouchers Generated Yet</h3>
          <p className="text-white/60 mb-8 max-w-md mx-auto">
            Create your first batch of access vouchers to start distributing VPN access codes.
          </p>
          <button
            onClick={() => {
              resetForm();
              setShowModal(true);
            }}
            className="bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white font-semibold py-3 px-8 rounded-2xl transition-all duration-300 transform hover:scale-105 flex items-center space-x-2 mx-auto shadow-lg"
          >
            <Plus className="h-5 w-5" />
            <span>Generate First Vouchers</span>
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {vouchers.map((voucher) => (
            <div
              key={voucher.id}
              className="backdrop-blur-xl bg-white/5 border border-white/10 rounded-2xl p-6 hover:bg-white/10 transition-all duration-300 group"
            >
              <div className="flex flex-col space-y-4">
                <div className="flex items-start space-x-4">
                  <button
                    onClick={() => toggleVoucherSelection(voucher.id)}
                    className="p-2 text-white/60 hover:text-purple-300 rounded-xl hover:bg-white/10 transition-colors backdrop-blur-sm flex-shrink-0"
                    title={selectedVouchers.has(voucher.id) ? 'Deselect Voucher' : 'Select Voucher'}
                  >
                    {selectedVouchers.has(voucher.id) ? (
                      <CheckSquare className="h-5 w-5 text-purple-300" />
                    ) : (
                      <Square className="h-5 w-5" />
                    )}
                  </button>
                  <div className="h-12 w-12 sm:h-14 sm:w-14 bg-gradient-to-br from-purple-400/20 to-pink-400/20 backdrop-blur-sm rounded-2xl flex items-center justify-center border border-white/20 flex-shrink-0">
                    {getStatusIcon(voucher.status)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-col sm:flex-row sm:items-center space-y-2 sm:space-y-0 sm:space-x-3 mb-2">
                      <code className="text-sm sm:text-lg font-mono bg-white/10 border border-white/20 px-3 py-2 rounded-xl text-white backdrop-blur-sm break-all">
                        {showCodes ? voucher.code : '••••••••••••'}
                      </code>
                      {showCodes && (
                        <button
                          onClick={() => copyToClipboard(voucher.code)}
                          className="p-2 text-white/60 hover:text-purple-300 rounded-xl hover:bg-white/10 transition-colors backdrop-blur-sm w-fit"
                          title="Copy Code"
                        >
                          <Copy className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-2 sm:gap-4 text-sm">
                      <span className="text-white/70 font-medium">{voucher.plan_name}</span>
                      <span className={`inline-flex items-center space-x-2 px-3 py-1 text-xs font-semibold rounded-full ${getStatusColor(voucher.status)}`}>
                        {getStatusIcon(voucher.status)}
                        <span>{voucher.status}</span>
                      </span>
                      {voucher.used_by_name && (
                        <span className="text-white/50 text-xs">Used by {voucher.used_by_name}</span>
                      )}
                      <span className="text-white/50 text-xs">
                        Created {new Date(voucher.created_at).toLocaleDateString()}
                      </span>
                    </div>
                  </div>
                </div>
                
                <div className="flex flex-wrap items-center gap-2 sm:gap-3 pt-2 border-t border-white/10">
                  <button
                    onClick={() => downloadQR(voucher.id)}
                    className="bg-gradient-to-r from-blue-500/20 to-cyan-500/20 hover:from-blue-500/30 hover:to-cyan-500/30 border border-blue-400/30 text-blue-300 hover:text-blue-200 font-semibold py-2 px-4 rounded-xl transition-all duration-300 transform hover:scale-105 flex items-center space-x-2 backdrop-blur-sm"
                    title="Download QR Code"
                  >
                    <QrCode className="h-4 w-4" />
                    <Download className="h-3 w-3" />
                  </button>
                  
                  {voucher.status === 'unused' && showCodes && (
                    <button
                      onClick={() => copyToClipboard(voucher.code)}
                      className="bg-gradient-to-r from-green-500/20 to-emerald-500/20 hover:from-green-500/30 hover:to-emerald-500/30 border border-green-400/30 text-green-300 hover:text-green-200 font-semibold py-2 px-4 rounded-xl transition-all duration-300 transform hover:scale-105 flex items-center space-x-2 backdrop-blur-sm"
                    >
                      <Copy className="h-4 w-4" />
                      <span className="hidden sm:inline">Copy</span>
                    </button>
                  )}
                  
                  <button
                    onClick={() => deleteVoucher(voucher.id, voucher.code)}
                    className="bg-gradient-to-r from-red-500/20 to-pink-500/20 hover:from-red-500/30 hover:to-pink-500/30 border border-red-400/30 text-red-300 hover:text-red-200 font-semibold py-2 px-4 rounded-xl transition-all duration-300 transform hover:scale-105 flex items-center space-x-2 backdrop-blur-sm"
                    title="Delete Voucher"
                  >
                    <Trash2 className="h-4 w-4" />
                    <span className="hidden sm:inline">Delete</span>
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4 z-50">
          <div className="backdrop-blur-xl bg-white/10 border border-white/20 rounded-2xl sm:rounded-3xl p-4 sm:p-6 lg:p-8 max-w-lg w-full max-h-[95vh] overflow-y-auto shadow-2xl relative">
            {/* Close button */}
            <button
              onClick={() => {
                setShowModal(false);
                resetForm();
              }}
              className="absolute top-4 right-4 p-2 text-white/60 hover:text-white rounded-xl hover:bg-white/10 transition-colors"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>

            <div className="text-center mb-6 sm:mb-8">
              <div className="h-12 w-12 sm:h-16 sm:w-16 bg-gradient-to-br from-purple-400/20 to-pink-400/20 backdrop-blur-sm rounded-2xl flex items-center justify-center border border-white/20 mx-auto mb-4">
                <Ticket className="h-6 w-6 sm:h-8 sm:w-8 text-purple-300" />
              </div>
              <h2 className="text-xl sm:text-2xl font-bold bg-gradient-to-r from-white via-purple-200 to-pink-200 bg-clip-text text-transparent">
                Generate Access Vouchers
              </h2>
              <p className="text-white/60 mt-2 text-sm sm:text-base">Create secure access codes for your VPN plans</p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4 sm:space-y-6">
              <div>
                <label className="block text-sm font-medium text-white/90 mb-2 sm:mb-3">Select Plan</label>
                <select
                  value={formData.plan_id}
                  onChange={(e) => setFormData({ ...formData, plan_id: e.target.value })}
                  className="w-full px-3 sm:px-4 py-2 sm:py-3 bg-white/5 border border-white/20 rounded-xl text-white backdrop-blur-sm focus:outline-none focus:ring-2 focus:ring-purple-400/50 focus:border-transparent transition-all duration-300 text-sm sm:text-base"
                  required
                >
                  <option value="" className="bg-gray-800 text-white">Choose a plan...</option>
                  {plans.map((plan) => (
                    <option key={plan.id} value={plan.id} className="bg-gray-800 text-white">
                      {plan.name} - {plan.up_mbps}/{plan.down_mbps} Mbps
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-white/90 mb-2 sm:mb-3">Number of Vouchers</label>
                <input
                  type="number"
                  min="1"
                  max="100"
                  value={formData.count}
                  onChange={(e) => setFormData({ ...formData, count: e.target.value })}
                  className="w-full px-3 sm:px-4 py-2 sm:py-3 bg-white/5 border border-white/20 rounded-xl text-white placeholder-white/40 backdrop-blur-sm focus:outline-none focus:ring-2 focus:ring-purple-400/50 focus:border-transparent transition-all duration-300 text-sm sm:text-base"
                  placeholder="How many vouchers to generate?"
                  required
                />
                <p className="text-xs text-white/50 mt-1 sm:mt-2">Generate between 1 and 100 vouchers</p>
              </div>

              <div>
                <label className="block text-sm font-medium text-white/90 mb-2 sm:mb-3">Expiry Date (optional)</label>
                <input
                  type="datetime-local"
                  value={formData.expires_at}
                  onChange={(e) => setFormData({ ...formData, expires_at: e.target.value })}
                  className="w-full px-3 sm:px-4 py-2 sm:py-3 bg-white/5 border border-white/20 rounded-xl text-white backdrop-blur-sm focus:outline-none focus:ring-2 focus:ring-purple-400/50 focus:border-transparent transition-all duration-300 text-sm sm:text-base"
                />
                <p className="text-xs text-white/50 mt-1 sm:mt-2">
                  Leave empty for vouchers that never expire
                </p>
              </div>

              <div className="backdrop-blur-xl bg-gradient-to-r from-purple-500/10 to-pink-500/10 border border-purple-400/20 rounded-2xl p-4">
                <div className="flex items-center space-x-3 mb-3">
                  <div className="p-2 bg-purple-500/20 rounded-lg border border-purple-400/30">
                    <svg className="w-4 h-4 text-purple-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  </div>
                  <h3 className="text-sm font-semibold text-white">What you'll get:</h3>
                </div>
                <div className="space-y-2 text-white/80 text-sm">
                  <div className="flex items-center space-x-2">
                    <div className="w-1.5 h-1.5 bg-purple-400 rounded-full"></div>
                    <span>Unique access codes for each voucher</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <div className="w-1.5 h-1.5 bg-pink-400 rounded-full"></div>
                    <span>QR codes for easy mobile sharing</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <div className="w-1.5 h-1.5 bg-blue-400 rounded-full"></div>
                    <span>Automatic plan association and tracking</span>
                  </div>
                </div>
              </div>

              <div className="flex space-x-4 pt-4">
                <button 
                  type="submit" 
                  className="flex-1 bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white font-semibold py-3 px-6 rounded-xl transition-all duration-300 transform hover:scale-105 flex items-center justify-center space-x-2 shadow-lg backdrop-blur-sm"
                >
                  <Ticket className="h-5 w-5" />
                  <span>Generate Vouchers</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowModal(false);
                    resetForm();
                  }}
                  className="flex-1 bg-white/10 hover:bg-white/20 border border-white/20 text-white font-semibold py-3 px-6 rounded-xl transition-all duration-300 backdrop-blur-sm"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Vouchers;