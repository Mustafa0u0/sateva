import React, { useEffect, useMemo, useState } from 'react';
import { adminAPI } from '../../utils/api';
import { FileText, Filter, Search, Eye, Shield, AlertCircle, CheckCircle, User } from 'lucide-react';
import PaginationControls from '../../components/admin/PaginationControls';

const AuditLogs = () => {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [actionFilter, setActionFilter] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(15);

  useEffect(() => {
    loadAuditLogs();
  }, []);

  useEffect(() => {
    setPage(1);
  }, [searchTerm, actionFilter, pageSize]);

  const loadAuditLogs = async () => {
    try {
      const response = await adminAPI.getAuditLogs();
      setLogs(response.data);
    } catch (error) {
      console.error('Failed to load audit logs:', error);
    } finally {
      setLoading(false);
    }
  };

  const filteredLogs = useMemo(() => {
    let filtered = logs;

    if (searchTerm) {
      filtered = filtered.filter((log) =>
        log.actor_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        log.action.toLowerCase().includes(searchTerm.toLowerCase()) ||
        log.target?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        log.details?.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    if (actionFilter) {
      filtered = filtered.filter((log) => log.action === actionFilter);
    }

    return filtered;
  }, [logs, searchTerm, actionFilter]);

  const paginatedLogs = useMemo(() => {
    const start = (page - 1) * pageSize;
    return filteredLogs.slice(start, start + pageSize);
  }, [filteredLogs, page, pageSize]);

  const getActionIcon = (action) => {
    const icons = {
      admin_login: <Shield className="h-4 w-4" />,
      voucher_redeem: <CheckCircle className="h-4 w-4" />,
      session_authorized: <CheckCircle className="h-4 w-4" />,
      session_terminated: <AlertCircle className="h-4 w-4" />,
      session_kicked: <AlertCircle className="h-4 w-4" />,
      user_disconnect: <AlertCircle className="h-4 w-4" />,
      create_plan: <FileText className="h-4 w-4" />,
      create_user: <User className="h-4 w-4" />,
      create_vouchers: <FileText className="h-4 w-4" />,
      generate_wg_config: <Eye className="h-4 w-4" />,
      archive_plan: <FileText className="h-4 w-4" />,
    };

    return icons[action] || <FileText className="h-4 w-4" />;
  };

  const getActionClass = (action) => {
    if (['voucher_redeem', 'session_authorized'].includes(action)) return 'admin-badge admin-status-active';
    if (['session_terminated', 'session_kicked', 'user_disconnect'].includes(action)) return 'admin-badge admin-status-danger';
    if (action === 'admin_login') return 'admin-badge admin-status-warning';
    return 'admin-badge admin-status-neutral';
  };

  const formatAction = (action) =>
    action
      .split('_')
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');

  const uniqueActions = [...new Set(logs.map((log) => log.action))];

  return (
    <div className="admin-page">
      <section className="admin-hero">
        <div className="admin-hero-copy">
          <div className="admin-hero-icon">
            <FileText className="h-7 w-7 sm:h-8 sm:w-8" />
          </div>
          <div className="min-w-0">
            <h1 className="admin-title">Audit Logs</h1>
            <p className="admin-subtitle">
              Search and filter operational history with paged results instead of one very long screen.
            </p>
          </div>
        </div>
      </section>

      <section className="admin-card">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="relative">
            <Search className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-[#5E7791]" />
            <input
              type="text"
              placeholder="Search logs..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="admin-input pl-12"
            />
          </div>

          <div className="relative">
            <Filter className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-[#5E7791]" />
            <select value={actionFilter} onChange={(e) => setActionFilter(e.target.value)} className="admin-select pl-12">
              <option value="">All Actions</option>
              {uniqueActions.map((action) => (
                <option key={action} value={action}>
                  {formatAction(action)}
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      {loading ? (
        <div className="admin-loading">
          <div className="admin-loading-spinner" />
          <p className="admin-empty-copy">Loading audit logs...</p>
        </div>
      ) : filteredLogs.length === 0 ? (
        <div className="admin-empty">
          <div className="admin-empty-icon">
            <FileText className="h-8 w-8" />
          </div>
          <h3 className="admin-empty-title">No logs found</h3>
          <p className="admin-empty-copy">
            {searchTerm || actionFilter
              ? 'Try adjusting your search or filter to find matching records.'
              : 'Audit entries will appear here when activity is recorded.'}
          </p>
        </div>
      ) : (
        <>
          <section className="admin-list">
            {paginatedLogs.map((log) => (
              <article key={log.id} className="admin-list-card">
                <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                  <div className="flex min-w-0 gap-4">
                    <div className="admin-stat-icon !h-12 !w-12 shrink-0">{getActionIcon(log.action)}</div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
                        <span className={getActionClass(log.action)}>
                          {getActionIcon(log.action)}
                          <span>{formatAction(log.action)}</span>
                        </span>
                        <span className="text-sm text-[#5E7791]">{new Date(log.created_at).toLocaleString()}</span>
                      </div>

                      <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-3">
                        <div className="rounded-2xl border border-[#2F78C8]/12 bg-[#F4F8FD] px-4 py-3">
                          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#5E7791]">Actor</p>
                          <p className="mt-2 break-words text-sm font-medium text-[#173A5E]">{log.actor_name || 'System'}</p>
                        </div>

                        {log.target ? (
                          <div className="rounded-2xl border border-[#2F78C8]/12 bg-[#F4F8FD] px-4 py-3">
                            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#5E7791]">Target</p>
                            <p className="mt-2 break-words text-sm font-medium text-[#173A5E]">{log.target}</p>
                          </div>
                        ) : null}

                        {log.ip_address ? (
                          <div className="rounded-2xl border border-[#2F78C8]/12 bg-[#F4F8FD] px-4 py-3">
                            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#5E7791]">IP Address</p>
                            <p className="mt-2 break-all font-mono text-sm text-[#173A5E]">{log.ip_address}</p>
                          </div>
                        ) : null}
                      </div>

                      {log.details ? (
                        <div className="mt-4 rounded-3xl border border-[#2F78C8]/12 bg-white px-4 py-4">
                          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#5E7791]">Details</p>
                          <p className="mt-2 break-words text-sm leading-6 text-[#173A5E]">{log.details}</p>
                        </div>
                      ) : null}
                    </div>
                  </div>
                </div>
              </article>
            ))}
          </section>

          <PaginationControls
            page={page}
            pageSize={pageSize}
            totalItems={filteredLogs.length}
            onPageChange={setPage}
            onPageSizeChange={setPageSize}
            itemLabel="logs"
          />
        </>
      )}
    </div>
  );
};

export default AuditLogs;
