import React, { useState, useRef, useEffect } from 'react';
import {
  Menu,
  Bell,
  ChevronDown,
  User,
  LogOut,
  HelpCircle,
  Building2
} from 'lucide-react';
import { NotificationDrawer } from './NotificationDrawer';

export const Header = ({
  notifications,
  onMarkAllRead,
  user,
  onLogout,
  setMobileOpen,
  onNavigateTab
}) => {
  const [showNotifications, setShowNotifications] = useState(false);
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const profileRef = useRef(null);
  const notifRef = useRef(null);

  const unreadCount = notifications.filter(n => !n.read).length;

  // Click outside listener for dropdowns
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (profileRef.current && !profileRef.current.contains(event.target)) {
        setShowProfileMenu(false);
      }
      if (notifRef.current && !notifRef.current.contains(event.target)) {
        setShowNotifications(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <header className="header">
      <div className="header-left">
        <button
          className="mobile-menu-btn"
          onClick={() => setMobileOpen(true)}
          aria-label="Open Mobile Menu"
        >
          <Menu size={22} />
        </button>
      </div>

      <div className="header-right">
        {/* Notification Bell with Dropdown */}
        <div style={{ position: 'relative' }} ref={notifRef}>
          <button
            className="header-action-btn"
            onClick={() => setShowNotifications(!showNotifications)}
            aria-label="Notifications"
          >
            <Bell size={19} />
            {unreadCount > 0 && <span className="notification-badge">{unreadCount}</span>}
          </button>

          {showNotifications && (
            <NotificationDrawer
              notifications={notifications}
              onMarkAllRead={onMarkAllRead}
              onClose={() => setShowNotifications(false)}
              onNavigateTab={(tab) => {
                if (onNavigateTab) onNavigateTab(tab);
                setShowNotifications(false);
              }}
            />
          )}
        </div>

        {/* User Profile Menu Dropdown */}
        <div className="user-profile-menu" ref={profileRef}>
          <button
            className="user-profile-btn"
            onClick={() => setShowProfileMenu(!showProfileMenu)}
          >
            <div className="user-avatar">{user.avatar}</div>
            <div className="user-info">
              <div className="user-name">{user.name}</div>
              <div className="user-role">{user.title || user.role}</div>
            </div>
            <ChevronDown size={14} style={{ color: 'var(--text-muted)' }} />
          </button>

          {showProfileMenu && (
            <div className="profile-dropdown">
              <div className="dropdown-header">
                <p>{user.name}</p>
                <span style={{ fontSize: '0.725rem', color: 'var(--primary-600)', fontWeight: 600, display: 'block', marginTop: '0.1rem' }}>
                  {user.title || user.role}
                </span>
                <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                  Sector: {user.sector}
                </span>
              </div>
              <button className="dropdown-item">
                <User size={16} /> Account Profile
              </button>
              <button className="dropdown-item">
                <Building2 size={16} /> Sector Permissions
              </button>
              <button className="dropdown-item">
                <HelpCircle size={16} /> System Help & Docs
              </button>
              <div style={{ height: '1px', backgroundColor: 'var(--border-light)', margin: '0.25rem 0' }} />
              <button className="dropdown-item danger" onClick={onLogout}>
                <LogOut size={16} /> Sign Out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
