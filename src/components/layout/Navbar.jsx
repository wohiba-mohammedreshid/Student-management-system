import React, { useState } from 'react';
import { Bell, Menu, PanelLeftClose, PanelLeftOpen, Search, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { pageTitles } from './navigation';

function Navbar({ role, user, currentPage, collapsed, menuOpen, institution, links, onNavigate, onMenuToggle, onCollapseToggle }) {
  const [searchValue, setSearchValue] = useState(''); const [searchFocused, setSearchFocused] = useState(false);
  const searchResults = searchValue.trim() ? links.filter(([, label]) => label.toLowerCase().includes(searchValue.trim().toLowerCase())) : [];
  const selectPage = (page) => { onNavigate(page); setSearchValue(''); setSearchFocused(false); };
  const submitSearch = (event) => { event.preventDefault(); if (searchResults[0]) selectPage(searchResults[0][0]); };
  const pageTitle = currentPage === 'settings' && role === 'teacher' ? 'Profile' : pageTitles[currentPage] || 'Overview';
  return <header className="app-header">
    <button className="menu-toggle" type="button" aria-label={menuOpen ? 'Close navigation' : 'Open navigation'} aria-expanded={menuOpen} onClick={onMenuToggle}>{menuOpen ? <X size={17} /> : <Menu size={17} />}</button>
    <button className="sidebar-collapse-toggle" type="button" aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} onClick={onCollapseToggle}>{collapsed ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}</button>
    <div className="header-context"><span>Workspace</span><b>/</b><strong>{pageTitle}</strong></div>
    <form className={`header-search${searchFocused ? ' header-search-active' : ''}`} role="search" onSubmit={submitSearch}><Search size={16} aria-hidden="true" /><input type="search" role="combobox" aria-autocomplete="list" aria-controls="page-search-results" value={searchValue} placeholder="Search pages..." aria-label="Search pages" aria-expanded={searchFocused && Boolean(searchValue.trim())} onFocus={() => setSearchFocused(true)} onBlur={() => setTimeout(() => setSearchFocused(false), 120)} onChange={(event) => setSearchValue(event.target.value)} onKeyDown={(event) => { if (event.key === 'Escape') { setSearchValue(''); setSearchFocused(false); } }} />{searchValue && <button type="button" className="search-clear" aria-label="Clear search" onClick={() => setSearchValue('')}>×</button>}{searchFocused && searchValue.trim() && <div id="page-search-results" className="search-results" role="listbox" aria-label="Matching pages">{searchResults.length ? searchResults.map(([page, label, Icon]) => <button type="button" role="option" aria-selected="false" key={page} onMouseDown={(event) => event.preventDefault()} onClick={() => selectPage(page)}><Icon size={16} /><span>{label}</span><kbd>↵</kbd></button>) : <p>No matching pages</p>}</div>}</form>
    <div className="header-actions"><span className="school-chip"><span className="school-chip-dot" /> {institution.name}</span><button className="notification-button" type="button" aria-label="Notifications" title="Notifications" onClick={() => toast('Notifications are not connected in this demo yet.', { icon: '🔔' })}><Bell size={17} strokeWidth={1.8} /><i /></button><div className="user-menu"><span className="user-avatar">{(user.name || 'U').split(' ').map((part) => part[0]).slice(0, 2).join('').toUpperCase()}</span><div className="user-details"><strong>{user.name}</strong><span>{role} account</span></div></div></div>
  </header>;
}

export default Navbar;
