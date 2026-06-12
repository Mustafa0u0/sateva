import React, { useEffect, useState } from 'react';
import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { mdmAPI } from '../utils/api';
import {
  LayoutDashboard,
  Users,
  Ticket,
  CreditCard,
  Activity,
  FileText,
  Smartphone,
  ShieldCheck,
  LogOut,
  Menu,
  X,
} from 'lucide-react';

const Layout = () => {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [mdmEnabled, setMdmEnabled] = useState(false);

  // Probe the backend feature flag so the MDM menu only appears when MDM is on.
  // Failures are silent — the menu simply stays hidden, exactly as today.
  useEffect(() => {
    let active = true;
    mdmAPI
      .getFeatures()
      .then((res) => {
        if (active) setMdmEnabled(Boolean(res.data?.mdm_enabled));
      })
      .catch(() => {
        if (active) setMdmEnabled(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleLogout = () => {
    logout();
    navigate('/admin/login');
  };

  const navigation = [
    { name: 'Dashboard', href: '/admin', icon: LayoutDashboard, current: location.pathname === '/admin' },
    { name: 'Plans', href: '/admin/plans', icon: CreditCard, current: location.pathname === '/admin/plans' },
    { name: 'WireGuard Peers', href: '/admin/users', icon: Users, current: location.pathname === '/admin/users' },
    { name: 'Vouchers', href: '/admin/vouchers', icon: Ticket, current: location.pathname === '/admin/vouchers' },
    { name: 'Sessions', href: '/admin/sessions', icon: Activity, current: location.pathname === '/admin/sessions' },
    { name: 'Mobile App', href: '/admin/mobile', icon: Smartphone, current: location.pathname === '/admin/mobile' },
    ...(mdmEnabled
      ? [{ name: 'MDM', href: '/admin/mdm/devices', icon: ShieldCheck, current: location.pathname.startsWith('/admin/mdm') }]
      : []),
    { name: 'Audit Logs', href: '/admin/logs', icon: FileText, current: location.pathname === '/admin/logs' },
  ];

  const activeItem = navigation.find((item) => item.current) || navigation[0];

  const NavItems = () => (
    <nav className="space-y-2">
      {navigation.map((item) => (
        <a
          key={item.name}
          href={item.href}
          className={`admin-nav-item ${item.current ? 'admin-nav-item-active' : ''}`}
          onClick={() => setSidebarOpen(false)}
        >
          <item.icon className="h-5 w-5 shrink-0" />
          <span className="truncate">{item.name}</span>
        </a>
      ))}
    </nav>
  );

  return (
    <div className="admin-shell">
      <div className={`fixed inset-0 z-40 lg:hidden ${sidebarOpen ? '' : 'pointer-events-none'}`}>
        <div
          className={`absolute inset-0 bg-[#173A5E]/35 transition-opacity duration-200 ${
            sidebarOpen ? 'opacity-100' : 'opacity-0'
          }`}
          onClick={() => setSidebarOpen(false)}
        />

        <aside
          className={`admin-sidebar relative h-full w-[18rem] max-w-[85vw] transform p-4 transition-transform duration-200 ${
            sidebarOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
        >
          <button
            type="button"
            className="admin-close-button"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close navigation"
          >
            <X className="h-5 w-5" />
          </button>

          <div className="pr-12">
            <div className="flex items-center gap-3">
              <img src="/logo.png" alt="Sateva logo" className="h-11 w-11 rounded-2xl border border-[#2F78C8]/15 bg-white p-2" />
              <div className="min-w-0">
                <p className="truncate text-base font-semibold text-[#173A5E]">Sateva Hotspot</p>
                <p className="text-sm text-[#5E7791]">Admin workspace</p>
              </div>
            </div>

            <div className="mt-8">
              <p className="mb-3 text-xs font-semibold uppercase tracking-[0.22em] text-[#5E7791]">
                Navigation
              </p>
              <NavItems />
            </div>
          </div>

          <button type="button" onClick={handleLogout} className="admin-button-secondary mt-8 w-full">
            <LogOut className="h-4 w-4" />
            <span>Sign out</span>
          </button>
        </aside>
      </div>

      <div className="hidden lg:fixed lg:inset-y-0 lg:flex lg:w-72 lg:flex-col">
        <aside className="admin-sidebar m-4 mr-0 rounded-[2rem] p-5">
          <div className="flex items-center gap-3">
            <img src="/logo.png" alt="Sateva logo" className="h-12 w-12 rounded-2xl border border-[#2F78C8]/15 bg-white p-2" />
            <div className="min-w-0">
              <p className="truncate text-lg font-semibold text-[#173A5E]">Sateva Hotspot</p>
              <p className="text-sm text-[#5E7791]">Admin workspace</p>
            </div>
          </div>

          <div className="mt-8 rounded-3xl border border-[#2F78C8]/12 bg-[#E7F1FB]/70 p-4">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#5E7791]">Current section</p>
            <p className="mt-2 text-xl font-semibold text-[#173A5E]">{activeItem.name}</p>
            <p className="mt-1 text-sm text-[#5E7791]">Responsive admin controls and live operational data.</p>
          </div>

          <div className="mt-8 flex-1">
            <p className="mb-3 text-xs font-semibold uppercase tracking-[0.22em] text-[#5E7791]">Navigation</p>
            <NavItems />
          </div>

          <button type="button" onClick={handleLogout} className="admin-button-secondary mt-8 w-full">
            <LogOut className="h-4 w-4" />
            <span>Sign out</span>
          </button>
        </aside>
      </div>

      <div className="lg:pl-72">
        <header className="admin-mobile-header sticky top-0 z-30 lg:hidden">
          <div className="flex items-center justify-between px-4 py-3">
            <button
              type="button"
              className="admin-button-secondary h-11 w-11 !rounded-2xl !px-0"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation"
            >
              <Menu className="h-5 w-5" />
            </button>

            <div className="min-w-0 text-right">
              <p className="truncate text-sm font-semibold text-[#173A5E]">{activeItem.name}</p>
              <p className="text-xs text-[#5E7791]">Admin workspace</p>
            </div>
          </div>
        </header>

        <main className="px-4 py-4 sm:px-6 sm:py-6 lg:px-8 lg:py-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default Layout;
