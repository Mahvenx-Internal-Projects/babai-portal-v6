import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { CLR } from '../ui';

const ADMIN_NAV = [
  { group: 'Main' },
  { path: '/admin/dashboard',              label: 'Dashboard',           icon: 'ti-layout-dashboard' },
  { path: '/admin/orders',                 label: 'Orders',              icon: 'ti-package' },
  { path: '/admin/bookings',               label: 'Service Bookings',    icon: 'ti-calendar-check' },

  { group: 'Catalogue' },
  { path: '/admin/categories',             label: 'Categories',          icon: 'ti-category' },
  { path: '/admin/sub-categories',         label: 'Sub-categories',      icon: 'ti-list-details' },
  { path: '/admin/products',               label: 'Products',            icon: 'ti-shopping-cart' },
  { path: '/admin/services',               label: 'Services',            icon: 'ti-tool' },

  { group: 'People' },
  { path: '/admin/vendors',                label: 'Vendors',             icon: 'ti-building-store' },
  { path: '/admin/users',                  label: 'Users',               icon: 'ti-users' },
  { path: '/admin/delivery-boys',          label: 'Delivery Boys',       icon: 'ti-bike' },
  { path: '/admin/service-persons',        label: 'Service Persons',     icon: 'ti-hard-hat' },

  { group: 'Onboarding' },
  { path: '/admin/onboarding/docs/vendors',label: 'Vendor Doc Review',   icon: 'ti-file-check', badge: 'NEW' },
  { path: '/admin/onboarding/docs/sp',     label: 'SP Doc Review',       icon: 'ti-file-check', badge: 'NEW' },
  { path: '/admin/onboarding/vendor',      label: 'Vendor Onboarding',   icon: 'ti-clipboard-list' },
  { path: '/admin/onboarding/sp',          label: 'SP Onboarding',       icon: 'ti-clipboard-list' },

  { group: 'CRM' },
  { path: '/admin/crm',                    label: 'CRM Dashboard',       icon: 'ti-chart-dots' },
  { path: '/admin/crm/tickets',            label: 'Tickets',             icon: 'ti-ticket' },
  { path: '/admin/crm/staff',              label: 'Staff Management',    icon: 'ti-id-badge' },
  { path: '/admin/crm/targets',            label: 'Daily Targets',       icon: 'ti-target' },
  { path: '/admin/crm/my',                 label: 'My Work',             icon: 'ti-user-check' },

  { group: 'Marketing' },
  { path: '/admin/offers',                 label: 'Offers',              icon: 'ti-gift' },
  { path: '/admin/promo-codes',            label: 'Promo Codes',         icon: 'ti-ticket' },
  { path: '/admin/vendor-plans',           label: 'Vendor Plans',        icon: 'ti-crown' },

  { group: 'System' },
  { path: '/admin/pincodes',               label: 'Pincodes',            icon: 'ti-map-pin' },
  { path: '/admin/translations',           label: 'Translations',        icon: 'ti-world' },
  { path: '/admin/admin-users',            label: 'Admin Users',         icon: 'ti-shield-check' },
  { path: '/admin/audit-logs',             label: 'Audit Logs',          icon: 'ti-file-text' },
  { path: '/admin/settings',               label: 'Settings',            icon: 'ti-settings' },
];

const VENDOR_NAV = [
  { group: 'Overview' },
  { path: '/vendor/dashboard',             label: 'Dashboard',           icon: 'ti-layout-dashboard' },
  { path: '/vendor/orders',                label: 'My Orders',           icon: 'ti-package' },

  { group: 'Catalogue' },
  { path: '/vendor/products',              label: 'Products',            icon: 'ti-shopping-cart' },
  { path: '/vendor/offers',                label: 'Offers',              icon: 'ti-gift' },

  { group: 'Team' },
  { path: '/vendor/delivery-boys',         label: 'Delivery Boys',       icon: 'ti-bike' },
  { path: '/vendor/team',                  label: 'Team Members',        icon: 'ti-users' },

  { group: 'Finance' },
  { path: '/vendor/payouts',               label: 'Payouts',             icon: 'ti-currency-rupee' },
  { path: '/vendor/subscription',          label: 'Subscription',        icon: 'ti-crown' },

  { group: 'Account' },
  { path: '/vendor/profile',               label: 'Business Profile',    icon: 'ti-building-store' },
  { path: '/vendor/bank',                  label: 'Bank Details',        icon: 'ti-credit-card' },
];

// Staff-only nav (telecaller / marketing / field agent)
const STAFF_NAV = [
  { group: 'My Work' },
  { path: '/admin/crm/my',                 label: 'My Dashboard',        icon: 'ti-layout-dashboard' },
  { path: '/admin/crm/tickets',            label: 'Tickets',             icon: 'ti-ticket' },

  { group: 'Onboarding' },
  { path: '/admin/onboarding/vendor',      label: 'Vendor Onboarding',   icon: 'ti-clipboard-list' },
  { path: '/admin/onboarding/sp',          label: 'SP Onboarding',       icon: 'ti-clipboard-list' },

  { group: 'CRM' },
  { path: '/admin/crm',                    label: 'CRM Overview',        icon: 'ti-chart-dots' },
];

export function AppShell({ children }) {
  const { user, role, logout } = useAuth();
  const navigate  = useNavigate();
  const location  = useLocation();
  const [collapsed, setCollapsed] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  const isStaffRole = ['marketing', 'telecaller', 'field_agent'].includes(role);
  const nav = role === 'vendor' ? VENDOR_NAV : isStaffRole ? STAFF_NAV : ADMIN_NAV;

  const isActive = p => location.pathname === p || location.pathname.startsWith(p + '/');
  const initials = (n = '') => n.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase() || 'A';

  const accentColor = role === 'vendor' ? CLR.orange
    : role === 'superadmin' ? '#1A1A2E'
    : isStaffRole ? CLR.purple
    : CLR.orange;

  const roleLabel = role === 'vendor' ? 'Vendor Portal'
    : role === 'superadmin' ? 'Super Admin'
    : role === 'marketing' ? 'Marketing'
    : role === 'telecaller' ? 'Telecaller'
    : role === 'field_agent' ? 'Field Agent'
    : 'Admin Panel';

  const currentLabel = nav.find(n => n.path && isActive(n.path))?.label || 'Dashboard';

  return (
    <div style={{ display: 'flex', height: '100vh', overflow: 'hidden', background: CLR.bg }}>

      {/* ── SIDEBAR ── */}
      <aside style={{ width: collapsed ? 56 : 224, background: '#fff', borderRight: `0.5px solid ${CLR.border}`, display: 'flex', flexDirection: 'column', flexShrink: 0, transition: 'width .2s', overflow: 'hidden', zIndex: 10 }}>

        {/* Logo */}
        <div style={{ padding: '12px 14px', borderBottom: `0.5px solid ${CLR.border}`, display: 'flex', alignItems: 'center', gap: 9, minHeight: 54, flexShrink: 0 }}>
          <div style={{ width: 30, height: 30, background: accentColor, borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <i className="ti ti-building-store" style={{ color: '#fff', fontSize: 15 }} aria-hidden="true" />
          </div>
          {!collapsed && (
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: 13, fontWeight: 600, color: CLR.text, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>Babai Bazaar</div>
              <div style={{ fontSize: 10, color: CLR.text3 }}>{roleLabel}</div>
            </div>
          )}
        </div>

        {/* Nav */}
        <nav style={{ flex: 1, overflowY: 'auto', padding: '4px 0', scrollbarWidth: 'thin' }}>
          {nav.map((item, i) => {
            if (item.group) {
              return !collapsed
                ? <div key={i} style={{ fontSize: 10, fontWeight: 700, color: CLR.text3, padding: '12px 16px 4px', letterSpacing: '.8px', textTransform: 'uppercase' }}>{item.group}</div>
                : <div key={i} style={{ height: 1, background: '#F0F1F8', margin: '5px 8px' }} />;
            }
            const active = isActive(item.path);
            return (
              <div key={i} title={collapsed ? item.label : undefined}
                onClick={() => navigate(item.path)}
                style={{ display: 'flex', alignItems: 'center', gap: 9, padding: collapsed ? '9px 0' : '7px 12px', margin: collapsed ? '1px 0' : '1px 6px', borderRadius: collapsed ? 0 : 8, cursor: 'pointer', color: active ? CLR.orangeD : CLR.text2, background: active ? CLR.orangeL : 'transparent', fontWeight: active ? 500 : 400, fontSize: 13, justifyContent: collapsed ? 'center' : 'flex-start', transition: 'all .1s', position: 'relative' }}
                onMouseEnter={e => { if (!active) e.currentTarget.style.background = '#F4F5FA'; }}
                onMouseLeave={e => { if (!active) e.currentTarget.style.background = ''; }}>
                <i className={`ti ${item.icon}`} style={{ fontSize: 17, flexShrink: 0, color: active ? CLR.orange : 'inherit' }} aria-hidden="true" />
                {!collapsed && <span style={{ flex: 1, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{item.label}</span>}
                {!collapsed && item.badge && (
                  <span style={{ fontSize: 9, fontWeight: 700, background: CLR.orange, color: '#fff', padding: '2px 5px', borderRadius: 8 }}>{item.badge}</span>
                )}
              </div>
            );
          })}
        </nav>

        {/* Footer */}
        <div style={{ padding: 8, borderTop: `0.5px solid ${CLR.border}`, flexShrink: 0 }}>
          {!collapsed && user && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 10px', background: '#F8F9FD', borderRadius: 8, marginBottom: 6 }}>
              <div style={{ width: 28, height: 28, borderRadius: '50%', background: CLR.orangeL, color: CLR.orange, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, fontWeight: 600, flexShrink: 0 }}>
                {initials(user?.name || user?.Name)}
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 12, fontWeight: 500, color: CLR.text, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{user?.name || user?.Name || 'User'}</div>
                <div style={{ fontSize: 10, color: CLR.text3 }}>{roleLabel}</div>
              </div>
            </div>
          )}
          <div onClick={() => setCollapsed(c => !c)}
            style={{ display: 'flex', alignItems: 'center', justifyContent: collapsed ? 'center' : 'flex-start', gap: 8, padding: '6px 8px', cursor: 'pointer', borderRadius: 8, color: CLR.text3, fontSize: 12 }}
            onMouseEnter={e => e.currentTarget.style.background = '#F4F5FA'}
            onMouseLeave={e => e.currentTarget.style.background = ''}>
            <i className={`ti ${collapsed ? 'ti-layout-sidebar-right' : 'ti-layout-sidebar'}`} style={{ fontSize: 17 }} aria-hidden="true" />
            {!collapsed && 'Collapse'}
          </div>
        </div>
      </aside>

      {/* ── MAIN ── */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', minWidth: 0 }}>

        {/* Topbar */}
        <header style={{ height: 52, background: '#fff', borderBottom: `0.5px solid ${CLR.border}`, display: 'flex', alignItems: 'center', padding: '0 16px', gap: 10, flexShrink: 0 }}>
          <div style={{ flex: 1, fontSize: 12, color: CLR.text3, display: 'flex', alignItems: 'center', gap: 5 }}>
            <i className="ti ti-home" style={{ fontSize: 13 }} aria-hidden="true" />
            <span style={{ color: CLR.orange }}>/</span>
            <span style={{ color: CLR.text, fontWeight: 500 }}>{currentLabel}</span>
          </div>

          {/* Quick links for staff */}
          {isStaffRole && (
            <div style={{ display: 'flex', gap: 6 }}>
              <button onClick={() => navigate('/admin/crm/tickets')}
                style={{ padding: '4px 10px', fontSize: 12, background: CLR.orangeL, border: `0.5px solid ${CLR.orange}`, borderRadius: 7, cursor: 'pointer', color: CLR.orangeD, fontFamily: 'inherit', display: 'flex', alignItems: 'center', gap: 5 }}>
                <i className="ti ti-plus" style={{ fontSize: 13 }} aria-hidden="true" /> Quick Ticket
              </button>
            </div>
          )}

          {/* Language toggle */}
          <select value={localStorage.getItem('bb_lang') || 'en'}
            onChange={e => { localStorage.setItem('bb_lang', e.target.value); window.location.reload(); }}
            style={{ padding: '4px 8px', fontSize: 12, border: `0.5px solid ${CLR.border}`, borderRadius: 7, background: '#F8F9FD', fontFamily: 'inherit', cursor: 'pointer', color: CLR.text2 }}>
            <option value="en">🌐 EN</option>
            <option value="te">🔤 TE</option>
          </select>

          {/* API status */}
          <div title="API connected" style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 11, color: CLR.text3 }}>
            <span style={{ width: 7, height: 7, borderRadius: '50%', background: CLR.green, display: 'inline-block' }} />
            API
          </div>

          {/* Notifications */}
          <div style={{ position: 'relative' }}>
            <div onClick={() => setNotifOpen(o => !o)}
              style={{ width: 32, height: 32, border: `0.5px solid ${CLR.border}`, background: '#F8F9FD', borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', position: 'relative' }}>
              <i className="ti ti-bell" style={{ fontSize: 16, color: CLR.text2 }} aria-hidden="true" />
              <span style={{ position: 'absolute', top: 5, right: 5, width: 7, height: 7, background: CLR.red, borderRadius: '50%', border: '1.5px solid #fff' }} />
            </div>
            {notifOpen && (
              <div onClick={() => setNotifOpen(false)}
                style={{ position: 'absolute', right: 0, top: 40, width: 290, background: '#fff', border: `0.5px solid ${CLR.border}`, borderRadius: 12, boxShadow: '0 4px 24px rgba(0,0,0,.1)', zIndex: 200 }}>
                <div style={{ padding: '10px 14px', borderBottom: `0.5px solid ${CLR.border}`, fontSize: 13, fontWeight: 500 }}>Notifications</div>
                {[
                  { icon: 'ti-building-store', msg: 'New vendor registration pending', time: '2m ago', color: CLR.amber },
                  { icon: 'ti-file-check',     msg: 'Vendor document needs review',    time: '8m ago', color: CLR.orange },
                  { icon: 'ti-ticket',         msg: 'New CRM ticket assigned to you',  time: '15m ago', color: CLR.blue },
                  { icon: 'ti-phone',          msg: 'Call scheduled in 30 mins',       time: '1h ago', color: CLR.purple },
                ].map((n, i) => (
                  <div key={i} style={{ padding: '10px 14px', borderBottom: `0.5px solid #F0F1F8`, display: 'flex', gap: 10, alignItems: 'flex-start', cursor: 'pointer' }}
                    onMouseEnter={e => e.currentTarget.style.background = '#FAFBFF'}
                    onMouseLeave={e => e.currentTarget.style.background = ''}>
                    <div style={{ width: 30, height: 30, borderRadius: 8, background: n.color + '22', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                      <i className={`ti ${n.icon}`} style={{ fontSize: 14, color: n.color }} aria-hidden="true" />
                    </div>
                    <div>
                      <div style={{ fontSize: 12 }}>{n.msg}</div>
                      <div style={{ fontSize: 11, color: CLR.text3, marginTop: 2 }}>{n.time}</div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div style={{ width: 1, height: 24, background: CLR.border }} />

          {/* User + logout */}
          <div onClick={() => { if (window.confirm('Sign out?')) { logout(); navigate('/login'); } }}
            style={{ display: 'flex', alignItems: 'center', gap: 7, cursor: 'pointer', padding: '4px 8px', borderRadius: 8 }}
            onMouseEnter={e => e.currentTarget.style.background = '#F4F5FA'}
            onMouseLeave={e => e.currentTarget.style.background = ''}>
            <div style={{ width: 28, height: 28, borderRadius: '50%', background: CLR.orangeL, color: CLR.orange, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, fontWeight: 600 }}>
              {initials(user?.name || user?.Name)}
            </div>
            <span style={{ fontSize: 12, fontWeight: 500, color: CLR.text }}>{user?.name || user?.Name || 'User'}</span>
            <i className="ti ti-logout" style={{ fontSize: 14, color: CLR.text3 }} aria-hidden="true" />
          </div>
        </header>

        {/* Page content */}
        <main style={{ flex: 1, overflowY: 'auto', padding: 20 }}>
          {children}
        </main>
      </div>
    </div>
  );
}

export function PageHeader({ title, subtitle, action }) {
  return (
    <div style={{ marginBottom: 20 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 10 }}>
        <div>
          <h1 style={{ fontSize: 20, fontWeight: 600, color: CLR.text, margin: 0 }}>{title}</h1>
          {subtitle && <div style={{ fontSize: 13, color: CLR.text3, marginTop: 3 }}>{subtitle}</div>}
        </div>
        {action && <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>{action}</div>}
      </div>
    </div>
  );
}
