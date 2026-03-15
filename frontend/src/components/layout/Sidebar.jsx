import { NavLink, useNavigate } from 'react-router-dom';
import { LayoutDashboard, Package, Tag, ArrowDownToLine, Truck, Repeat2, ClipboardEdit, History, Bell, Warehouse, User, LogOut, ChevronLeft, ChevronRight, BarChart2, Sparkles } from 'lucide-react';
import { useAuthStore } from '../../store/auth.store';
import { useUIStore } from '../../store/ui.store';
import clsx from 'clsx';

const navItems = [
  { label: 'Dashboard', icon: LayoutDashboard, to: '/dashboard' },
  { type: 'group', label: 'Products' },
  { label: 'Product List', icon: Package, to: '/products' },
  { label: 'Categories', icon: Tag, to: '/categories' },
  { type: 'group', label: 'Operations' },
  { label: 'Receipts', icon: ArrowDownToLine, to: '/receipts' },
  { label: 'Deliveries', icon: Truck, to: '/deliveries' },
  { label: 'Transfers', icon: Repeat2, to: '/transfers' },
  { label: 'Adjustments', icon: ClipboardEdit, to: '/adjustments' },
  { label: 'Move History', icon: History, to: '/move-history' },
  { type: 'group', label: 'Reports' },
  { label: 'Low Stock Alerts', icon: Bell, to: '/alerts' },
  { label: 'AI Insights', icon: Sparkles, to: '/ai-insights' },
  { type: 'group', label: 'Settings' },
  { label: 'Warehouses', icon: Warehouse, to: '/settings/warehouses' },
];

export default function Sidebar({ collapsed }) {
  const logout = useAuthStore((s) => s.logout);
  const user = useAuthStore((s) => s.user);
  const toggle = useUIStore((s) => s.toggleSidebar);
  const navigate = useNavigate();

  const handleLogout = () => { logout(); navigate('/login'); };

  return (
    <div style={{
      width: collapsed ? '60px' : '220px',
      background: 'var(--bg-card)',
      borderRight: '1px solid var(--border)',
      display: 'flex',
      flexDirection: 'column',
      transition: 'width 0.25s ease',
      overflow: 'hidden',
      flexShrink: 0,
    }}>
      {/* Logo */}
      <div style={{ padding: '1.25rem 0.875rem 0.75rem', display: 'flex', alignItems: 'center', gap: '0.5rem', borderBottom: '1px solid var(--border)' }}>
        <div style={{ width: 32, height: 32, background: 'var(--accent)', borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
          <BarChart2 size={18} color="#fff" />
        </div>
        {!collapsed && <span style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: '1rem', color: 'var(--text-primary)', whiteSpace: 'nowrap' }}>CoreInventory</span>}
      </div>

      {/* Nav */}
      <nav style={{ flex: 1, padding: '0.5rem', overflowY: 'auto', overflowX: 'hidden' }}>
        {navItems.map((item, i) => {
          if (item.type === 'group') {
            return !collapsed ? <div key={i} className="sidebar-group-label">{item.label}</div> : <div key={i} style={{ margin: '0.5rem 0', borderTop: '1px solid var(--border)' }} />;
          }
          const Icon = item.icon;
          return (
            <NavLink key={item.to} to={item.to} className={({ isActive }) => clsx('sidebar-link', { active: isActive })} title={collapsed ? item.label : ''} style={{ justifyContent: collapsed ? 'center' : undefined }}>
              <Icon size={17} style={{ flexShrink: 0 }} />
              {!collapsed && <span>{item.label}</span>}
            </NavLink>
          );
        })}
      </nav>

      {/* Bottom */}
      <div style={{ borderTop: '1px solid var(--border)', padding: '0.5rem' }}>
        <NavLink to="/profile" className={({ isActive }) => clsx('sidebar-link', { active: isActive })} style={{ justifyContent: collapsed ? 'center' : undefined }}>
          <User size={17} style={{ flexShrink: 0 }} />
          {!collapsed && <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{user?.name || 'Profile'}</span>}
        </NavLink>
        <button onClick={handleLogout} className="sidebar-link" style={{ width: '100%', background: 'none', justifyContent: collapsed ? 'center' : undefined }}>
          <LogOut size={17} style={{ flexShrink: 0 }} />
          {!collapsed && <span>Logout</span>}
        </button>
        <button onClick={toggle} className="sidebar-link" style={{ width: '100%', background: 'none', justifyContent: collapsed ? 'center' : undefined }}>
          {collapsed ? <ChevronRight size={17} /> : <><ChevronLeft size={17} /><span>Collapse</span></>}
        </button>
      </div>
    </div>
  );
}
