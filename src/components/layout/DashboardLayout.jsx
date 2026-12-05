import React, { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { getInstitutionSettings, getSettingsEventName, getUserSettings, loadSettings } from '../../api/settingsApi';
import Navbar from './Navbar';
import Sidebar from './Sidebar';
import { linksByRole } from './navigation';

const resolveTheme = (preference) => preference === 'system'
  ? (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')
  : preference;

function DashboardLayout({ children, role, user, currentPage, onNavigate, onSwitchAccount, onSignOut }) {
  const [menuOpen, setMenuOpen] = useState(false); const [collapsed, setCollapsed] = useState(false);
  const [institution, setInstitution] = useState(getInstitutionSettings);
  const [theme, setTheme] = useState(() => resolveTheme(getUserSettings(user.id).theme || 'light'));
  const reduceMotion = useReducedMotion(); const links = linksByRole[role] || [];
  useEffect(() => {
    let current = true;
    const applyCachedSettings = () => { setInstitution(getInstitutionSettings()); setTheme(resolveTheme(getUserSettings(user.id).theme || 'light')); };
    const refreshSettings = () => { loadSettings(user.id).then(() => { if (current) applyCachedSettings(); }).catch(() => {}); };
    const eventName = getSettingsEventName(); window.addEventListener(eventName, applyCachedSettings);
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const updateSystemTheme = () => { if (getUserSettings(user.id).theme === 'system') setTheme(resolveTheme('system')); };
    refreshSettings();
    media.addEventListener('change', updateSystemTheme);
    return () => { current = false; window.removeEventListener(eventName, applyCachedSettings); media.removeEventListener('change', updateSystemTheme); };
  }, [user.id]);
  const navigate = (page) => { onNavigate(page); setMenuOpen(false); };

  return <div data-theme={theme} className={`app-shell min-h-screen bg-canvas text-brand-950${collapsed ? ' app-shell-collapsed' : ''}`}>
    <Sidebar links={links} role={role} user={user} currentPage={currentPage} collapsed={collapsed} menuOpen={menuOpen} onNavigate={navigate} onSwitchAccount={onSwitchAccount} onSignOut={onSignOut} onClose={() => setMenuOpen(false)} />
    <div className="app-workspace"><Navbar role={role} user={user} currentPage={currentPage} collapsed={collapsed} menuOpen={menuOpen} institution={institution} links={links} onNavigate={navigate} onMenuToggle={() => setMenuOpen((open) => !open)} onCollapseToggle={() => setCollapsed((value) => !value)} />
      <motion.main key={currentPage} className="app-main mx-auto w-full" initial={reduceMotion ? false : { opacity: 0, y: 7 }} animate={reduceMotion ? undefined : { opacity: 1, y: 0 }} transition={{ duration: 0.22, ease: 'easeOut' }}>{children}</motion.main>
    </div>
  </div>;
}

export default DashboardLayout;
