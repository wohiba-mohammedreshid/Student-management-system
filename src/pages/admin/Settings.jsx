import React, { useEffect, useState } from 'react';
import { Bell, Building2, Check, ChevronRight, CircleUserRound, Monitor, Moon, Shield, Sun } from 'lucide-react';
import toast from 'react-hot-toast';
import { getInstitutionSettings, getUserSettings, loadSettings, saveSettings } from '../../api/settingsApi';
import Button from '../../components/common/Button';
import PageHeader from '../../components/common/PageHeader';
import styles from './Settings.module.css';

const sections = [
  ['institution', 'Institution profile', Building2], ['profile', 'User profile', CircleUserRound], ['account', 'Account settings', Shield], ['notifications', 'Notifications', Bell], ['appearance', 'Theme settings', Sun],
];
const themes = [['light', 'Light', Sun, 'A bright, focused workspace'], ['dark', 'Dark', Moon, 'Easy on the eyes after hours'], ['system', 'System', Monitor, 'Follow your device preference']];

function Settings({ user, onUpdateUser, initialSection }) {
  const [activeSection, setActiveSection] = useState(initialSection || (user.role === 'teacher' ? 'profile' : 'institution'));
  const [institution, setInstitution] = useState(getInstitutionSettings);
  const [userSettings, setUserSettings] = useState(() => getUserSettings(user.id));
  const [profile, setProfile] = useState(() => ({ name: user.name || '', email: user.email || '', ...getUserSettings(user.id).profile }));
  const [saving, setSaving] = useState(false);
  const isAdmin = user.role === 'admin';

  useEffect(() => {
    let current = true;
    loadSettings(user.id).then(({ institution: savedInstitution, userSettings: savedSettings }) => {
      if (!current) return;
      setInstitution(savedInstitution);
      setUserSettings(savedSettings);
      setProfile({ name: user.name || '', email: user.email || '', ...savedSettings.profile });
    }).catch((error) => { if (current) toast.error(error.message || 'Could not load settings.'); });
    return () => { current = false; };
  }, [user.id, user.name, user.email]);

  useEffect(() => {
    if (userSettings.theme !== 'system') return;
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const sync = () => document.querySelector('.app-shell')?.setAttribute('data-theme', media.matches ? 'dark' : 'light');
    sync(); media.addEventListener('change', sync); return () => media.removeEventListener('change', sync);
  }, [userSettings.theme]);

  const setProfileValue = (key, value) => setProfile((current) => ({ ...current, [key]: value }));
  const togglePreference = (group, key) => setUserSettings((current) => ({ ...current, [group]: { ...current[group], [key]: !current[group][key] } }));
  const selectTheme = (theme) => {
    setUserSettings((current) => ({ ...current, theme }));
    const resolved = theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : theme === 'system' ? 'light' : theme;
    document.querySelector('.app-shell')?.setAttribute('data-theme', resolved);
  };
  const save = async (event) => {
    event.preventDefault(); setSaving(true);
    try {
      const savedProfile = { ...profile, name: profile.name.trim(), email: profile.email.trim() };
      if (!savedProfile.name || !savedProfile.email) throw new Error('Name and email are required.');
      await saveSettings({ userId: user.id, institution: isAdmin ? institution : null, userSettings: { ...userSettings, profile: savedProfile } });
      onUpdateUser({ name: savedProfile.name, email: savedProfile.email });
      toast.success('Your settings have been saved.');
    } catch (error) { toast.error(error.message || 'Could not save settings.'); }
    finally { setSaving(false); }
  };

  const sectionLabel = sections.find(([key]) => key === activeSection)?.[1];
  return <section className={styles.page}>
    <PageHeader className={styles.header} eyebrow={user.role === 'teacher' ? 'TEACHER WORKSPACE' : 'PREFERENCES'} title={user.role === 'teacher' ? 'Profile' : 'Settings'} description={user.role === 'teacher' ? 'Manage the personal information linked to your teacher account.' : 'Manage your profile and personalize your workspace.'} actions={<Button type="submit" form="settings-form" disabled={saving}><Check size={16} /> {saving ? 'Saving…' : 'Save changes'}</Button>} />
    <form id="settings-form" onSubmit={save} className={styles.layout}>
      <nav className={styles.nav} aria-label="Settings sections"><span className={styles.navLabel}>YOUR SETTINGS</span>{sections.map(([key, label, Icon]) => <button type="button" key={key} className={activeSection === key ? styles.selected : ''} aria-current={activeSection === key ? 'page' : undefined} onClick={() => setActiveSection(key)}><Icon size={17} /><span>{label}</span><ChevronRight className={styles.chevron} size={15} /></button>)}<div className={styles.secureNote}><Shield size={16} /><span><strong>Your workspace</strong><small>Changes are saved to this browser.</small></span></div></nav>
      <div className={styles.content}>
        <div className={styles.sectionHeading}><div><h2>{sectionLabel}</h2><p>{activeSection === 'institution' ? 'The details your school community sees across the portal.' : activeSection === 'profile' ? 'Update the personal information linked to your account.' : activeSection === 'account' ? 'Choose how your account behaves on this device.' : activeSection === 'notifications' ? 'Pick the updates you would like to receive.' : 'Choose the look that feels right for your workspace.'}</p></div></div>
        {activeSection === 'institution' && <div className={styles.panel}><div className={styles.panelTitle}><span className={`${styles.panelIcon} ${styles.blue}`}><Building2 size={18} /></span><div><h3>School information</h3><p>Used in the workspace header and school records.</p></div></div>{isAdmin ? <div className={styles.fields}><label className={styles.wide}>Institution name<input value={institution.name} onChange={(event) => setInstitution((current) => ({ ...current, name: event.target.value }))} placeholder="Your school name" required /></label><label>Contact email<input type="email" value={institution.email} onChange={(event) => setInstitution((current) => ({ ...current, email: event.target.value }))} placeholder="office@school.edu" /></label><label>Phone number<input value={institution.phone} onChange={(event) => setInstitution((current) => ({ ...current, phone: event.target.value }))} placeholder="+1 (555) 000-0000" /></label><label className={styles.wide}>Campus address<input value={institution.address} onChange={(event) => setInstitution((current) => ({ ...current, address: event.target.value }))} placeholder="Street, city, region" /></label><label>Academic year<input value={institution.academicYear} onChange={(event) => setInstitution((current) => ({ ...current, academicYear: event.target.value }))} placeholder="2026" /></label></div> : <div className={styles.readOnly}><Building2 size={18} /><span><strong>{institution.name}</strong><small>{institution.email} · {institution.phone}</small><small>{institution.address} · Academic year {institution.academicYear}</small></span></div>}</div>}
        {activeSection === 'profile' && <div className={styles.panel}><div className={styles.panelTitle}><span className={`${styles.panelIcon} ${styles.violet}`}><CircleUserRound size={18} /></span><div><h3>Personal information</h3><p>Your name and email appear in your account menu.</p></div></div><div className={styles.profileHero}><span className={styles.avatar}>{(profile.name || 'U').split(' ').map((part) => part[0]).slice(0, 2).join('').toUpperCase()}</span><span><strong>{profile.name || 'Your name'}</strong><small>{user.role} account</small></span></div><div className={styles.fields}><label>Full name<input value={profile.name} onChange={(event) => setProfileValue('name', event.target.value)} autoComplete="name" required /></label><label>Email address<input type="email" value={profile.email} onChange={(event) => setProfileValue('email', event.target.value)} autoComplete="email" required /></label><label>Role<input value={user.role[0].toUpperCase() + user.role.slice(1)} readOnly /></label><label>Account ID<input value={user.id} readOnly /></label></div></div>}
        {activeSection === 'account' && <div className={styles.panel}><div className={styles.panelTitle}><span className={`${styles.panelIcon} ${styles.mint}`}><Shield size={18} /></span><div><h3>Sign-in &amp; security</h3><p>Set a few simple safeguards for this device.</p></div></div><Preference title="Sign-in alerts" description="Show a notice when your account starts a new session." checked={userSettings.account.loginAlerts} onChange={() => togglePreference('account', 'loginAlerts')} /><div className={styles.preference}><span><strong>Session duration</strong><small>Automatically sign out after a period of inactivity.</small></span><select value={userSettings.account.sessionTimeout} onChange={(event) => setUserSettings((current) => ({ ...current, account: { ...current.account, sessionTimeout: event.target.value } }))}><option value="15">15 minutes</option><option value="30">30 minutes</option><option value="60">1 hour</option><option value="never">Keep me signed in</option></select></div><div className={styles.infoBox}><Shield size={16} /><span>Your account preferences are saved to your school workspace. Sign-in credentials are managed by the school.</span></div></div>}
        {activeSection === 'notifications' && <div className={styles.panel}><div className={styles.panelTitle}><span className={`${styles.panelIcon} ${styles.gold}`}><Bell size={18} /></span><div><h3>What would you like to hear about?</h3><p>Choose the updates that matter to you.</p></div></div><Preference title="Attendance updates" description="Daily attendance summaries and absence notices." checked={userSettings.notifications.attendance} onChange={() => togglePreference('notifications', 'attendance')} /><Preference title="Results and grades" description="When new examination results are posted." checked={userSettings.notifications.results} onChange={() => togglePreference('notifications', 'results')} /><Preference title="School announcements" description="Important news and upcoming school events." checked={userSettings.notifications.announcements} onChange={() => togglePreference('notifications', 'announcements')} /><Preference title="Email notifications" description={`Send selected updates to ${profile.email || 'your email address'}. Configure SMTP on the server to deliver email.`} checked={userSettings.notifications.email} onChange={() => togglePreference('notifications', 'email')} /><div className={styles.infoBox}><Bell size={16} /><span>In-app alerts appear in the bell inbox. Save changes after updating your preferences.</span></div></div>}
        {activeSection === 'appearance' && <div className={styles.panel}><div className={styles.panelTitle}><span className={`${styles.panelIcon} ${styles.violet}`}><Sun size={18} /></span><div><h3>Workspace appearance</h3><p>Your theme preference applies throughout the portal.</p></div></div><div className={styles.themeGrid}>{themes.map(([key, label, Icon, description]) => <button type="button" key={key} className={`${styles.themeCard} ${userSettings.theme === key ? styles.themeSelected : ''}`} aria-pressed={userSettings.theme === key} onClick={() => selectTheme(key)}><span className={styles.themePreview}><span /><i /><i /><b /></span><span className={styles.themeInfo}><span><Icon size={16} /><strong>{label}</strong></span><small>{description}</small></span>{userSettings.theme === key && <span className={styles.themeCheck}><Check size={13} /></span>}</button>)}</div></div>}
      </div>
    </form>
  </section>;
}

function Preference({ title, description, checked, onChange }) {
  return <div className={styles.preference}><span><strong>{title}</strong><small>{description}</small></span><button type="button" role="switch" aria-checked={checked} className={`${styles.switch} ${checked ? styles.switchOn : ''}`} onClick={onChange}><i /></button></div>;
}

export default Settings;
