import React, { useEffect, useMemo, useState } from 'react';
import { adminAPI } from '../../utils/api';
import toast from 'react-hot-toast';
import {
  Plus,
  Copy,
  Eye,
  EyeOff,
  QrCode,
  Download,
  Trash2,
  Ticket,
  CheckCircle,
  AlertCircle,
  CheckSquare,
  Square,
  Trash,
  FileText,
  Printer,
  X,
  Search,
  Filter,
} from 'lucide-react';
import PaginationControls from '../../components/admin/PaginationControls';

const Vouchers = () => {
  const [vouchers, setVouchers] = useState([]);
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [showCodes, setShowCodes] = useState(false);
  const [selectedVouchers, setSelectedVouchers] = useState(new Set());
  const [showPrintModal, setShowPrintModal] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [planFilter, setPlanFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [printSettings, setPrintSettings] = useState({
    hotelName: 'Sateva Hotspot',
    selectedOnly: false,
  });
  const [formData, setFormData] = useState({
    plan_id: '',
    count: 1,
    expires_at: '',
  });

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    setPage(1);
  }, [searchTerm, statusFilter, planFilter, pageSize]);

  const loadData = async () => {
    try {
      const [vouchersResponse, plansResponse] = await Promise.all([
        adminAPI.getVouchers(),
        adminAPI.getPlans(),
      ]);
      setVouchers(vouchersResponse.data);
      setPlans(plansResponse.data);
    } catch (error) {
      console.error('Failed to load data:', error);
      toast.error(error.response?.data?.error || 'Failed to load vouchers');
    } finally {
      setLoading(false);
    }
  };

  const filteredVouchers = useMemo(() => {
    return vouchers.filter((voucher) => {
      const matchesSearch = !searchTerm || [
        voucher.code,
        voucher.plan_name,
        voucher.used_by_name,
        voucher.status,
      ].some((value) => String(value || '').toLowerCase().includes(searchTerm.toLowerCase()));

      const matchesStatus = statusFilter === 'all' || voucher.status === statusFilter;
      const matchesPlan = planFilter === 'all' || String(voucher.plan_id) === planFilter;

      return matchesSearch && matchesStatus && matchesPlan;
    });
  }, [vouchers, searchTerm, statusFilter, planFilter]);

  const paginatedVouchers = useMemo(() => {
    const start = (page - 1) * pageSize;
    return filteredVouchers.slice(start, start + pageSize);
  }, [filteredVouchers, page, pageSize]);

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      const data = {
        ...formData,
        plan_id: parseInt(formData.plan_id, 10),
        count: parseInt(formData.count, 10),
        expires_at: formData.expires_at || null,
      };

      await adminAPI.createVouchers(data);
      toast.success(`${data.count} voucher(s) created successfully`);
      setShowModal(false);
      resetForm();
      loadData();
    } catch (error) {
      console.error('Failed to create vouchers:', error);
      toast.error(error.response?.data?.error || 'Failed to create vouchers');
    }
  };

  const resetForm = () => {
    setFormData({
      plan_id: '',
      count: 1,
      expires_at: '',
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
          Authorization: `Bearer ${token}`,
        },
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
      const response = await adminAPI.deleteVoucher(voucherId);
      toast.success(response.data?.message || `Voucher "${voucherCode}" deleted successfully`);
      loadData();
    } catch (error) {
      console.error('Failed to delete voucher:', error);
      toast.error(error.response?.data?.error || `Failed to delete voucher "${voucherCode}"`);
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
    const pageIds = paginatedVouchers.map((voucher) => voucher.id);
    const allSelected = pageIds.every((voucherId) => selectedVouchers.has(voucherId));
    const nextSelected = new Set(selectedVouchers);

    if (allSelected) {
      pageIds.forEach((voucherId) => nextSelected.delete(voucherId));
    } else {
      pageIds.forEach((voucherId) => nextSelected.add(voucherId));
    }

    setSelectedVouchers(nextSelected);
  };

  const bulkDeleteVouchers = async () => {
    if (selectedVouchers.size === 0) {
      toast.error('Please select vouchers to delete');
      return;
    }

    const selectedVoucherDetails = vouchers.filter((voucher) => selectedVouchers.has(voucher.id));
    const totalCount = selectedVoucherDetails.length;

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
          return {
            success: false,
            code: voucher.code,
            message: error.response?.data?.error || 'Delete failed',
          };
        }
      });

      const results = await Promise.all(deletePromises);
      const successful = results.filter((result) => result.success);
      const failed = results.filter((result) => !result.success);

      if (successful.length > 0) {
        toast.success(`${successful.length} voucher${successful.length > 1 ? 's' : ''} deleted successfully`);
      }
      if (failed.length > 0) {
        toast.error(failed[0].message || `Failed to delete ${failed.length} voucher${failed.length > 1 ? 's' : ''}`);
      }

      setSelectedVouchers(new Set());
      loadData();
    } catch (error) {
      console.error('Bulk delete failed:', error);
      toast.error(error.response?.data?.error || 'Failed to delete vouchers');
    }
  };

  const deleteAllVouchers = async () => {
    if (filteredVouchers.length === 0) {
      toast.error('No vouchers to delete');
      return;
    }

    let message = `Are you sure you want to delete ${filteredVouchers.length} voucher${filteredVouchers.length > 1 ? 's' : ''} in the current result set?`;
    message += '\n\nThis action cannot be undone.';

    if (!window.confirm(message)) {
      return;
    }

    try {
      const deletePromises = filteredVouchers.map(async (voucher) => {
        try {
          await adminAPI.deleteVoucher(voucher.id);
          return { success: true };
        } catch (error) {
          return {
            success: false,
            message: error.response?.data?.error || 'Delete failed',
          };
        }
      });

      const results = await Promise.all(deletePromises);
      const successful = results.filter((result) => result.success);
      const failed = results.filter((result) => !result.success);

      if (successful.length > 0) {
        toast.success(`${successful.length} voucher${successful.length > 1 ? 's' : ''} deleted successfully`);
      }
      if (failed.length > 0) {
        toast.error(failed[0].message || `Failed to delete ${failed.length} voucher${failed.length > 1 ? 's' : ''}`);
      }

      setSelectedVouchers(new Set());
      loadData();
    } catch (error) {
      console.error('Delete all failed:', error);
      toast.error(error.response?.data?.error || 'Failed to delete all vouchers');
    }
  };

  const generatePDF = async (selectedOnly = false) => {
    try {
      const vouchersToGenerate = selectedOnly && selectedVouchers.size > 0
        ? vouchers.filter((voucher) => selectedVouchers.has(voucher.id))
        : filteredVouchers;

      if (vouchersToGenerate.length === 0) {
        toast.error('No vouchers to generate PDF');
        return;
      }

      const token = localStorage.getItem('token');

      let response;
      if (selectedOnly && selectedVouchers.size > 0) {
        response = await fetch('/api/admin/vouchers/generate-pdf', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            voucherIds: Array.from(selectedVouchers),
            hotelName: printSettings.hotelName,
          }),
        });
      } else {
        const voucherIds = vouchersToGenerate.map((voucher) => voucher.id);
        response = await fetch('/api/admin/vouchers/generate-pdf', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            voucherIds,
            hotelName: printSettings.hotelName,
          }),
        });
      }

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `vouchers-${selectedOnly ? 'selected' : 'filtered'}-${Date.now()}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);

      toast.success(`PDF downloaded successfully (${vouchersToGenerate.length} vouchers)`);
      setShowPrintModal(false);
    } catch (error) {
      console.error('PDF generation error:', error);
      toast.error('Failed to generate PDF');
    }
  };

  const getStatusClass = (status) => {
    switch (status) {
      case 'unused':
        return 'admin-badge admin-status-active';
      case 'used':
        return 'admin-badge admin-status-neutral';
      case 'disabled':
        return 'admin-badge admin-status-danger';
      default:
        return 'admin-badge admin-status-neutral';
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'unused':
        return <CheckCircle className="h-4 w-4" />;
      case 'used':
        return <AlertCircle className="h-4 w-4" />;
      case 'disabled':
        return <AlertCircle className="h-4 w-4" />;
      default:
        return <AlertCircle className="h-4 w-4" />;
    }
  };

  const allPageSelected = paginatedVouchers.length > 0
    && paginatedVouchers.every((voucher) => selectedVouchers.has(voucher.id));

  return (
    <div className="admin-page">
      <section className="admin-hero">
        <div className="admin-hero-grid">
          <div className="admin-hero-copy">
            <div className="admin-hero-icon">
              <Ticket className="h-7 w-7 sm:h-8 sm:w-8" />
            </div>
            <div className="min-w-0">
              <h1 className="admin-title">Access Vouchers</h1>
              <p className="admin-subtitle">
                Generate, review, print, and remove vouchers with search, filters, and paged results.
              </p>
            </div>
          </div>

          <div className="admin-toolbar">
            {paginatedVouchers.length > 0 ? (
              <>
                <button type="button" onClick={toggleSelectAll} className="admin-button-secondary">
                  {allPageSelected ? <CheckSquare className="h-4 w-4" /> : <Square className="h-4 w-4" />}
                  <span>{allPageSelected ? 'Deselect Page' : 'Select Page'}</span>
                </button>

                {selectedVouchers.size > 0 ? (
                  <button type="button" onClick={bulkDeleteVouchers} className="admin-button-danger">
                    <Trash2 className="h-4 w-4" />
                    <span>Delete ({selectedVouchers.size})</span>
                  </button>
                ) : null}

                <button type="button" onClick={deleteAllVouchers} className="admin-button-danger">
                  <Trash className="h-4 w-4" />
                  <span>Delete Filtered</span>
                </button>

                <button type="button" onClick={() => setShowPrintModal(true)} className="admin-button-secondary">
                  <Printer className="h-4 w-4" />
                  <span>Print PDF</span>
                </button>
              </>
            ) : null}

            <button type="button" onClick={() => setShowCodes(!showCodes)} className="admin-button-secondary">
              {showCodes ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              <span>{showCodes ? 'Hide Codes' : 'Show Codes'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                resetForm();
                setShowModal(true);
              }}
              className="admin-button-primary"
            >
              <Plus className="h-4 w-4" />
              <span>Generate Vouchers</span>
            </button>
          </div>
        </div>
      </section>

      <section className="admin-card">
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)_minmax(0,1fr)]">
          <div className="relative">
            <Search className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-[#5E7791]" />
            <input
              type="text"
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
              placeholder="Search code, plan, user, or status"
              className="admin-input pl-12"
            />
          </div>

          <div className="relative">
            <Filter className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-[#5E7791]" />
            <select
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
              className="admin-select pl-12"
            >
              <option value="all">All Statuses</option>
              <option value="unused">Unused</option>
              <option value="used">Used</option>
              <option value="disabled">Disabled</option>
            </select>
          </div>

          <div className="relative">
            <Filter className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-[#5E7791]" />
            <select
              value={planFilter}
              onChange={(event) => setPlanFilter(event.target.value)}
              className="admin-select pl-12"
            >
              <option value="all">All Plans</option>
              {plans.map((plan) => (
                <option key={plan.id} value={plan.id}>
                  {plan.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      {loading ? (
        <div className="admin-loading">
          <div className="admin-loading-spinner" />
          <p className="admin-empty-copy">Loading vouchers...</p>
        </div>
      ) : filteredVouchers.length === 0 ? (
        <div className="admin-empty">
          <div className="admin-empty-icon">
            <Ticket className="h-8 w-8" />
          </div>
          <h3 className="admin-empty-title">{vouchers.length === 0 ? 'No vouchers generated yet' : 'No vouchers match your filters'}</h3>
          <p className="admin-empty-copy">
            {vouchers.length === 0
              ? 'Generate your first batch to start issuing access codes with QR downloads and printable PDF cards.'
              : 'Adjust the search or filter settings to see more vouchers.'}
          </p>
          {vouchers.length === 0 ? (
            <div className="mt-6">
              <button
                type="button"
                onClick={() => {
                  resetForm();
                  setShowModal(true);
                }}
                className="admin-button-primary"
              >
                <Plus className="h-4 w-4" />
                <span>Generate First Batch</span>
              </button>
            </div>
          ) : null}
        </div>
      ) : (
        <>
          <section className="admin-list">
            {paginatedVouchers.map((voucher) => (
              <article key={voucher.id} className="admin-list-card">
                <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
                  <div className="flex min-w-0 gap-3 sm:gap-4">
                    <button
                      type="button"
                      onClick={() => toggleVoucherSelection(voucher.id)}
                      className="admin-button-icon shrink-0"
                      title={selectedVouchers.has(voucher.id) ? 'Deselect voucher' : 'Select voucher'}
                    >
                      {selectedVouchers.has(voucher.id) ? <CheckSquare className="h-4 w-4" /> : <Square className="h-4 w-4" />}
                    </button>

                    <div className="admin-stat-icon !h-12 !w-12 shrink-0">{getStatusIcon(voucher.status)}</div>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
                        <code className="admin-code">{showCodes ? voucher.code : '••••••••••••'}</code>
                        <span className={getStatusClass(voucher.status)}>
                          {getStatusIcon(voucher.status)}
                          <span>{voucher.status}</span>
                        </span>
                        {showCodes ? (
                          <button type="button" onClick={() => copyToClipboard(voucher.code)} className="admin-button-icon" title="Copy code">
                            <Copy className="h-4 w-4" />
                          </button>
                        ) : null}
                      </div>

                      <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-3">
                        <div className="rounded-3xl border border-[#2F78C8]/12 bg-[#F4F8FD] p-4">
                          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#5E7791]">Plan</p>
                          <p className="mt-2 break-words text-sm font-medium text-[#173A5E]">{voucher.plan_name}</p>
                        </div>

                        <div className="rounded-3xl border border-[#2F78C8]/12 bg-[#F4F8FD] p-4">
                          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#5E7791]">Created</p>
                          <p className="mt-2 text-sm text-[#173A5E]">{new Date(voucher.created_at).toLocaleDateString()}</p>
                        </div>

                        <div className="rounded-3xl border border-[#2F78C8]/12 bg-[#F4F8FD] p-4">
                          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#5E7791]">Usage</p>
                          <p className="mt-2 break-words text-sm text-[#173A5E]">
                            {voucher.used_by_name ? `Used by ${voucher.used_by_name}` : 'Not redeemed'}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2 xl:w-auto xl:justify-end">
                    <button type="button" onClick={() => downloadQR(voucher.id)} className="admin-button-secondary" title="Download QR Code">
                      <QrCode className="h-4 w-4" />
                      <span>QR</span>
                      <Download className="h-4 w-4" />
                    </button>

                    {voucher.status === 'unused' && showCodes ? (
                      <button type="button" onClick={() => copyToClipboard(voucher.code)} className="admin-button-secondary">
                        <Copy className="h-4 w-4" />
                        <span>Copy</span>
                      </button>
                    ) : null}

                    <button
                      type="button"
                      onClick={() => deleteVoucher(voucher.id, voucher.code)}
                      className="admin-button-danger"
                      title="Delete Voucher"
                    >
                      <Trash2 className="h-4 w-4" />
                      <span>Delete</span>
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </section>

          <PaginationControls
            page={page}
            pageSize={pageSize}
            totalItems={filteredVouchers.length}
            onPageChange={setPage}
            onPageSizeChange={setPageSize}
            pageSizeOptions={[10, 20, 50]}
            itemLabel="vouchers"
          />
        </>
      )}

      {showModal ? (
        <div className="admin-modal-backdrop">
          <div className="admin-modal">
            <button
              type="button"
              onClick={() => {
                setShowModal(false);
                resetForm();
              }}
              className="admin-close-button"
              aria-label="Close voucher modal"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="mb-8 pr-12">
              <div className="admin-card-title-row">
                <div className="admin-hero-icon !h-14 !w-14">
                  <Ticket className="h-6 w-6" />
                </div>
                <div>
                  <h2 className="text-2xl font-bold tracking-[-0.04em] text-[#173A5E]">Generate Access Vouchers</h2>
                  <p className="mt-2 text-sm text-[#5E7791]">Voucher generation logic stays unchanged. This screen has only been redesigned.</p>
                </div>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label className="admin-field-label">Select Plan</label>
                <select
                  value={formData.plan_id}
                  onChange={(e) => setFormData({ ...formData, plan_id: e.target.value })}
                  className="admin-select"
                  required
                >
                  <option value="">Choose a plan...</option>
                  {plans.map((plan) => (
                    <option key={plan.id} value={plan.id}>
                      {plan.name} - {plan.up_mbps}/{plan.down_mbps} Mbps
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="admin-field-label">Number of Vouchers</label>
                <input
                  type="number"
                  min="1"
                  max="100"
                  value={formData.count}
                  onChange={(e) => setFormData({ ...formData, count: e.target.value })}
                  className="admin-input"
                  placeholder="How many vouchers to generate?"
                  required
                />
                <p className="admin-field-help">Generate between 1 and 100 vouchers per batch.</p>
              </div>

              <div>
                <label className="admin-field-label">Expiry Date (optional)</label>
                <input
                  type="datetime-local"
                  value={formData.expires_at}
                  onChange={(e) => setFormData({ ...formData, expires_at: e.target.value })}
                  className="admin-input"
                />
                <p className="admin-field-help">Leave empty for vouchers that never expire.</p>
              </div>

              <div className="admin-note">
                <div className="admin-card-title-row">
                  <div className="admin-stat-icon !h-10 !w-10">
                    <FileText className="h-4 w-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-[#173A5E]">Batch output</h3>
                    <p className="mt-1 text-sm text-[#5E7791]">Each voucher includes a unique code, QR asset, and plan association.</p>
                  </div>
                </div>
              </div>

              <div className="flex flex-col gap-3 pt-2 sm:flex-row">
                <button type="submit" className="admin-button-primary flex-1">
                  <Ticket className="h-4 w-4" />
                  <span>Generate Vouchers</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowModal(false);
                    resetForm();
                  }}
                  className="admin-button-secondary flex-1"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      {showPrintModal ? (
        <div className="admin-modal-backdrop">
          <div className="admin-modal">
            <button
              type="button"
              onClick={() => setShowPrintModal(false)}
              className="admin-close-button"
              aria-label="Close print modal"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="mb-8 pr-12">
              <div className="admin-card-title-row">
                <div className="admin-hero-icon !h-14 !w-14">
                  <Printer className="h-6 w-6" />
                </div>
                <div>
                  <h2 className="text-2xl font-bold tracking-[-0.04em] text-[#173A5E]">Generate Voucher PDF</h2>
                  <p className="mt-2 text-sm text-[#5E7791]">Create printable voucher cards using the existing PDF generation endpoints.</p>
                </div>
              </div>
            </div>

            <div className="space-y-5">
              <div>
                <label className="admin-field-label">Hotel or Portal Name</label>
                <input
                  type="text"
                  value={printSettings.hotelName}
                  onChange={(e) => setPrintSettings({ ...printSettings, hotelName: e.target.value })}
                  className="admin-input"
                  placeholder="Enter hotel or portal name"
                />
                <p className="admin-field-help">This name appears on each generated voucher card.</p>
              </div>

              <div className="admin-note">
                <div className="admin-card-title-row">
                  <div className="admin-stat-icon !h-10 !w-10">
                    <FileText className="h-4 w-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-[#173A5E]">PDF layout</h3>
                    <p className="mt-1 text-sm text-[#5E7791]">
                      Six compact voucher cards per page with the QR code, voucher code, and usage instructions.
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex flex-col gap-3 sm:flex-row">
                {selectedVouchers.size > 0 ? (
                  <button type="button" onClick={() => generatePDF(true)} className="admin-button-primary flex-1">
                    <Printer className="h-4 w-4" />
                    <span>Print Selected ({selectedVouchers.size})</span>
                  </button>
                ) : null}

                <button type="button" onClick={() => generatePDF(false)} className="admin-button-secondary flex-1">
                  <FileText className="h-4 w-4" />
                  <span>Print Filtered ({filteredVouchers.length})</span>
                </button>
              </div>

              <button type="button" onClick={() => setShowPrintModal(false)} className="admin-button-secondary w-full">
                Cancel
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
};

export default Vouchers;
