import React, { useEffect, useMemo, useState } from 'react';
import { adminAPI } from '../../utils/api';
import toast from 'react-hot-toast';
import { Plus, Edit2, Trash2, Wifi, Clock, HardDrive, CreditCard, Settings, X, Search, Filter } from 'lucide-react';
import PaginationControls from '../../components/admin/PaginationControls';

const Plans = () => {
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingPlan, setEditingPlan] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [priceFilter, setPriceFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(9);
  const [formData, setFormData] = useState({
    name: '',
    up_mbps: '',
    down_mbps: '',
    validity_seconds: '86400',
    bytes_quota: '',
    price: '0',
  });

  useEffect(() => {
    loadPlans();
  }, []);

  useEffect(() => {
    setPage(1);
  }, [searchTerm, priceFilter, pageSize]);

  const loadPlans = async () => {
    try {
      const response = await adminAPI.getPlans();
      setPlans(response.data);
    } catch (error) {
      console.error('Failed to load plans:', error);
      toast.error(error.response?.data?.error || 'Failed to load plans');
    } finally {
      setLoading(false);
    }
  };

  const filteredPlans = useMemo(() => {
    return plans.filter((plan) => {
      const matchesSearch = !searchTerm || [
        plan.name,
        `${plan.up_mbps}`,
        `${plan.down_mbps}`,
        `${plan.price ?? 0}`,
      ].some((value) => String(value || '').toLowerCase().includes(searchTerm.toLowerCase()));

      const price = Number(plan.price || 0);
      const matchesPrice =
        priceFilter === 'all' ||
        (priceFilter === 'free' && price === 0) ||
        (priceFilter === 'paid' && price > 0);

      return matchesSearch && matchesPrice;
    });
  }, [plans, searchTerm, priceFilter]);

  const paginatedPlans = useMemo(() => {
    const start = (page - 1) * pageSize;
    return filteredPlans.slice(start, start + pageSize);
  }, [filteredPlans, page, pageSize]);

  const handleSubmit = async (e) => {
    e.preventDefault();

    const planData = {
      ...formData,
      up_mbps: parseInt(formData.up_mbps, 10),
      down_mbps: parseInt(formData.down_mbps, 10),
      validity_seconds: parseInt(formData.validity_seconds, 10),
      bytes_quota: formData.bytes_quota ? parseInt(formData.bytes_quota, 10) : null,
      price: parseFloat(formData.price) || 0,
    };

    try {
      if (editingPlan) {
        await adminAPI.updatePlan(editingPlan.id, planData);
        toast.success('Plan updated successfully');
      } else {
        await adminAPI.createPlan(planData);
        toast.success('Plan created successfully');
      }

      setShowModal(false);
      setEditingPlan(null);
      resetForm();
      loadPlans();
    } catch (error) {
      console.error('Failed to save plan:', error);
      toast.error(error.response?.data?.error || 'Failed to save plan');
    }
  };

  const resetForm = () => {
    setFormData({
      name: '',
      up_mbps: '',
      down_mbps: '',
      validity_seconds: '86400',
      bytes_quota: '',
      price: '0',
    });
  };

  const deletePlan = async (planId, planName) => {
    if (!window.confirm(`Are you sure you want to delete plan "${planName}"?`)) {
      return;
    }

    try {
      const response = await adminAPI.deletePlan(planId);
      toast.success(response.data?.message || `Plan "${planName}" deleted successfully`);
      loadPlans();
    } catch (error) {
      console.error('Failed to delete plan:', error);
      toast.error(error.response?.data?.error || `Failed to delete plan "${planName}"`);
    }
  };

  const formatDuration = (seconds) => {
    const hours = Math.floor(seconds / 3600);
    const days = Math.floor(hours / 24);

    if (days > 0) {
      return `${days} day${days > 1 ? 's' : ''}`;
    }
    if (hours > 0) {
      return `${hours} hour${hours > 1 ? 's' : ''}`;
    }
    return `${seconds / 60} minute${seconds > 60 ? 's' : ''}`;
  };

  const formatBytes = (bytes) => {
    if (!bytes) return 'Unlimited';
    const gb = bytes / (1024 * 1024 * 1024);
    return `${gb.toFixed(1)} GB`;
  };

  const openCreateModal = () => {
    setEditingPlan(null);
    resetForm();
    setShowModal(true);
  };

  const openEditModal = (plan) => {
    setEditingPlan(plan);
    setFormData({
      name: plan.name,
      up_mbps: plan.up_mbps.toString(),
      down_mbps: plan.down_mbps.toString(),
      validity_seconds: plan.validity_seconds.toString(),
      bytes_quota: plan.bytes_quota?.toString() || '',
      price: plan.price?.toString() || '0',
    });
    setShowModal(true);
  };

  return (
    <div className="admin-page">
      <section className="admin-hero">
        <div className="admin-hero-grid">
          <div className="admin-hero-copy">
            <div className="admin-hero-icon">
              <CreditCard className="h-7 w-7 sm:h-8 sm:w-8" />
            </div>
            <div className="min-w-0">
              <h1 className="admin-title">VPN Plans</h1>
              <p className="admin-subtitle">
                Create and maintain bandwidth, duration, quota, and price configurations in a cleaner responsive view.
              </p>
            </div>
          </div>

          <div className="admin-toolbar">
            <button type="button" onClick={openCreateModal} className="admin-button-primary">
              <Plus className="h-4 w-4" />
              <span>Create Plan</span>
            </button>
          </div>
        </div>
      </section>

      <section className="admin-card">
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_16rem]">
          <div className="relative">
            <Search className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-[#5E7791]" />
            <input
              type="text"
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
              placeholder="Search plan name, speed, or price"
              className="admin-input pl-12"
            />
          </div>

          <div className="relative">
            <Filter className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-[#5E7791]" />
            <select value={priceFilter} onChange={(event) => setPriceFilter(event.target.value)} className="admin-select pl-12">
              <option value="all">All Plans</option>
              <option value="free">Free Only</option>
              <option value="paid">Paid Only</option>
            </select>
          </div>
        </div>
      </section>

      {loading ? (
        <div className="admin-loading">
          <div className="admin-loading-spinner" />
          <p className="admin-empty-copy">Loading plans...</p>
        </div>
      ) : filteredPlans.length === 0 ? (
        <div className="admin-empty">
          <div className="admin-empty-icon">
            <CreditCard className="h-8 w-8" />
          </div>
          <h3 className="admin-empty-title">{plans.length === 0 ? 'No plans created yet' : 'No plans match your filters'}</h3>
          <p className="admin-empty-copy">
            {plans.length === 0
              ? 'Create your first VPN plan to define bandwidth, duration, quota, and price in the admin panel.'
              : 'Adjust the search or filter settings to see more plans.'}
          </p>
          {plans.length === 0 ? (
            <div className="mt-6">
              <button type="button" onClick={openCreateModal} className="admin-button-primary">
                <Plus className="h-4 w-4" />
                <span>Create First Plan</span>
              </button>
            </div>
          ) : null}
        </div>
      ) : (
        <>
          <section className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {paginatedPlans.map((plan) => (
              <article key={plan.id} className="admin-card">
                <div className="admin-card-header">
                  <div className="admin-card-title-row">
                    <div className="admin-stat-icon !h-11 !w-11">
                      <Settings className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                      <h2 className="truncate text-xl font-semibold text-[#173A5E]">{plan.name}</h2>
                      <p className="text-sm text-[#5E7791]">Plan definition</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button type="button" onClick={() => openEditModal(plan)} className="admin-button-icon" title="Edit Plan">
                      <Edit2 className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => deletePlan(plan.id, plan.name)}
                      className="admin-button-icon admin-button-icon-danger"
                      title="Delete Plan"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <div className="space-y-3">
                  <div className="rounded-3xl border border-[#2F78C8]/12 bg-[#F4F8FD] p-4">
                    <div className="flex items-center justify-between gap-4">
                      <div className="flex items-center gap-3">
                        <div className="admin-stat-icon !h-10 !w-10">
                          <Wifi className="h-4 w-4" />
                        </div>
                        <span className="text-sm text-[#5E7791]">Speed</span>
                      </div>
                      <span className="text-sm font-semibold text-[#173A5E]">
                        {plan.up_mbps} / {plan.down_mbps} Mbps
                      </span>
                    </div>
                  </div>

                  <div className="rounded-3xl border border-[#2F78C8]/12 bg-[#F4F8FD] p-4">
                    <div className="flex items-center justify-between gap-4">
                      <div className="flex items-center gap-3">
                        <div className="admin-stat-icon !h-10 !w-10">
                          <Clock className="h-4 w-4" />
                        </div>
                        <span className="text-sm text-[#5E7791]">Duration</span>
                      </div>
                      <span className="text-sm font-semibold text-[#173A5E]">{formatDuration(plan.validity_seconds)}</span>
                    </div>
                  </div>

                  <div className="rounded-3xl border border-[#2F78C8]/12 bg-[#F4F8FD] p-4">
                    <div className="flex items-center justify-between gap-4">
                      <div className="flex items-center gap-3">
                        <div className="admin-stat-icon !h-10 !w-10">
                          <HardDrive className="h-4 w-4" />
                        </div>
                        <span className="text-sm text-[#5E7791]">Data quota</span>
                      </div>
                      <span className="text-sm font-semibold text-[#173A5E]">{formatBytes(plan.bytes_quota)}</span>
                    </div>
                  </div>
                </div>

                <div className="mt-4 rounded-3xl border border-[#2F78C8]/16 bg-[linear-gradient(135deg,_rgba(231,241,251,0.9),_rgba(255,255,255,0.98))] p-4">
                  <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#5E7791]">Price</p>
                  <p className="mt-2 text-3xl font-bold tracking-[-0.04em] text-[#173A5E]">
                    ${Number(plan.price || 0).toFixed(2)}
                  </p>
                  <p className="mt-1 text-sm text-[#5E7791]">{Number(plan.price || 0) > 0 ? 'Paid access' : 'Free access'}</p>
                </div>
              </article>
            ))}
          </section>

          <PaginationControls
            page={page}
            pageSize={pageSize}
            totalItems={filteredPlans.length}
            onPageChange={setPage}
            onPageSizeChange={setPageSize}
            itemLabel="plans"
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
                setEditingPlan(null);
                resetForm();
              }}
              className="admin-close-button"
              aria-label="Close plan modal"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="mb-8 pr-12">
              <div className="admin-card-title-row">
                <div className="admin-hero-icon !h-14 !w-14">
                  <CreditCard className="h-6 w-6" />
                </div>
                <div>
                  <h2 className="text-2xl font-bold tracking-[-0.04em] text-[#173A5E]">
                    {editingPlan ? 'Edit VPN Plan' : 'Create VPN Plan'}
                  </h2>
                  <p className="mt-2 text-sm text-[#5E7791]">Visual refresh only. Plan save and update logic is unchanged.</p>
                </div>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label className="admin-field-label">Plan Name</label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="admin-input"
                  placeholder="e.g. 10M Daily Plan"
                  required
                />
              </div>

              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <div>
                  <label className="admin-field-label">Upload Speed (Mbps)</label>
                  <input
                    type="number"
                    value={formData.up_mbps}
                    onChange={(e) => setFormData({ ...formData, up_mbps: e.target.value })}
                    className="admin-input"
                    placeholder="10"
                    required
                  />
                </div>
                <div>
                  <label className="admin-field-label">Download Speed (Mbps)</label>
                  <input
                    type="number"
                    value={formData.down_mbps}
                    onChange={(e) => setFormData({ ...formData, down_mbps: e.target.value })}
                    className="admin-input"
                    placeholder="10"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="admin-field-label">Plan Duration</label>
                <select
                  value={formData.validity_seconds}
                  onChange={(e) => setFormData({ ...formData, validity_seconds: e.target.value })}
                  className="admin-select"
                >
                  <option value="3600">1 Hour</option>
                  <option value="21600">6 Hours</option>
                  <option value="43200">12 Hours</option>
                  <option value="86400">24 Hours</option>
                  <option value="604800">7 Days</option>
                  <option value="2592000">30 Days</option>
                </select>
              </div>

              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <div>
                  <label className="admin-field-label">Data Quota (GB, optional)</label>
                  <input
                    type="number"
                    value={formData.bytes_quota ? (parseInt(formData.bytes_quota, 10) / (1024 * 1024 * 1024)).toString() : ''}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        bytes_quota: e.target.value
                          ? (parseFloat(e.target.value) * 1024 * 1024 * 1024).toString()
                          : '',
                      })
                    }
                    className="admin-input"
                    placeholder="Leave empty for unlimited"
                    step="0.1"
                  />
                  <p className="admin-field-help">Enter in GB, for example 1 for 1GB.</p>
                </div>
                <div>
                  <label className="admin-field-label">Price ($)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={formData.price}
                    onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                    className="admin-input"
                    placeholder="0.00"
                  />
                  <p className="admin-field-help">Set to 0 for free access.</p>
                </div>
              </div>

              <div className="flex flex-col gap-3 pt-2 sm:flex-row">
                <button type="submit" className="admin-button-primary flex-1">
                  <CreditCard className="h-4 w-4" />
                  <span>{editingPlan ? 'Update Plan' : 'Create Plan'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowModal(false);
                    setEditingPlan(null);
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
    </div>
  );
};

export default Plans;
