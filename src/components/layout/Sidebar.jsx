import React from 'react';
import { ArrowLeftRight, CircleHelp, LogOut, School } from 'lucide-react';

function Sidebar({ links, role, user, currentPage, collapsed, menuOpen, onNavigate, onSwitchAccount, onSignOut, onClose }) {
  return <>
    <aside className={`app-sidebar${menuOpen ? ' app-sidebar-open' : ''}${collapsed ? ' app-sidebar-collapsed' : ''}`}>
      <button type="button" className="brand-lockup" onClick={() => onNavigate(links[0]?.[0])} aria-label="Go to dashboard"><span className="brand-mark" aria-hidden="true"><School size={22} strokeWidth={2.1} /></span><span className="brand-copy"><strong>Classroom</strong><span>STUDENT PORTAL</span></span></button>
      <div className="sidebar-label">WORKSPACE</div>
      <nav className="app-nav" aria-label="Main navigation">{links.map(([page, label, Icon]) => <button key={page} type="button" title={collapsed ? label : undefined} aria-current={currentPage === page ? 'page' : undefined} onClick={() => onNavigate(page)}><span className="nav-icon" aria-hidden="true"><Icon size={18} strokeWidth={1.9} /></span><span>{label}</span>{currentPage === page && <span className="nav-indicator" />}</button>)}</nav>
      <div className="sidebar-bottom"><div className="sidebar-account"><span className="user-avatar">{(user.name || 'U').split(' ').map((part) => part[0]).slice(0, 2).join('').toUpperCase()}</span><span className="sidebar-account-copy"><strong>{user.name}</strong><small>{role} account</small></span></div><div className="sidebar-help"><span className="help-symbol"><CircleHelp size={17} /></span><strong>Need a hand?</strong><small>We’re here to help you.</small></div><button className="sidebar-logout" type="button" onClick={onSwitchAccount}><ArrowLeftRight size={17} /><span>Switch account</span></button><button className="sidebar-logout" type="button" onClick={onSignOut}><LogOut size={17} /><span>Log out</span></button><div className="sidebar-footer">© {new Date().getFullYear()} Classroom <span>v1.0.0</span></div></div>
    </aside>
    {menuOpen && <button className="sidebar-scrim" onClick={onClose} aria-label="Close navigation" />}
  </>;
}

export default Sidebar;
