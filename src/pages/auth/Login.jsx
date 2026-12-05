import React, { useState } from 'react';
import { ArrowLeft, ArrowRight, BookOpenCheck, Eye, EyeOff, GraduationCap, LockKeyhole, Mail, ShieldCheck, Sparkles } from 'lucide-react';
import toast from 'react-hot-toast';
import styles from './Login.module.css';

const roles = [
  { id: 'admin', label: 'Administrator', hint: 'School operations', Icon: ShieldCheck },
  { id: 'teacher', label: 'Teacher', hint: 'Classes & learning', Icon: BookOpenCheck },
  { id: 'student', label: 'Student', hint: 'Your school journey', Icon: GraduationCap },
];

const examples = {
  student: { email: 'student1@example.com', password: 'student123' },
  teacher: { email: 'teacher1@example.com', password: 'teacher123' },
  admin: { email: 'admin@school.demo', password: 'admin123' },
};
const rememberedEmail = () => { try { return window.localStorage.getItem('sms-demo-remembered-email') || ''; } catch { return ''; } };
const rememberedRole = () => { try { return window.localStorage.getItem('sms-demo-remembered-role') || 'student'; } catch { return 'student'; } };

function Login({ onSignIn, onBack }) {
  const [role, setRole] = useState(rememberedRole);
  const [email, setEmail] = useState(rememberedEmail);
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(Boolean(rememberedEmail()));
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const useExample = () => { setEmail(examples[role].email); setPassword(examples[role].password); setError(''); };
  const handleSubmit = async (event) => {
    event.preventDefault(); setSubmitting(true); setError('');
    try {
      if (rememberMe) { window.localStorage.setItem('sms-demo-remembered-email', email.trim()); window.localStorage.setItem('sms-demo-remembered-role', role); }
      else { window.localStorage.removeItem('sms-demo-remembered-email'); window.localStorage.removeItem('sms-demo-remembered-role'); }
      await onSignIn({ role, email, password, rememberMe });
    } catch (signInError) { setError(signInError.message || 'Could not sign in.'); }
    finally { setSubmitting(false); }
  };
  const handleForgot = () => toast('Password recovery is not available in demo mode. Please ask your school administrator for help.', { icon: 'ℹ️', duration: 4500 });

  return <main className={styles.screen}>
    <div className={styles.backdrop} aria-hidden="true" />
    <div className={styles.overlay} aria-hidden="true" />
    <div className={styles.layout}>
      <button className={styles.backButton} type="button" onClick={onBack}><ArrowLeft size={15} /> Back to home</button>
      <section className={styles.story} aria-label="Welcome to Classroom">
        <div className={styles.brand}><span className={styles.brandMark}><GraduationCap size={23} /></span><span><strong>Classroom</strong><small>STUDENT MANAGEMENT</small></span></div>
        <div className={styles.storyCopy}><span className={styles.welcomeTag}><Sparkles size={14} /> YOUR SCHOOL, IN SYNC</span><h1>A better day<br />starts <em>together.</em></h1><p>One thoughtful space for teaching, learning, and everything that brings your school community together.</p></div>
        <div className={styles.storyFoot}><span className={styles.storyRule} /><span>A place to grow, every day.</span></div>
      </section>

      <section className={styles.card} aria-labelledby="login-title">
        <div className={styles.mobileBrand}><span className={styles.brandMark}><GraduationCap size={22} /></span><span><strong>Classroom</strong><small>STUDENT MANAGEMENT</small></span></div>
        <div className={styles.cardHeading}><span className={styles.eyebrow}>WELCOME BACK</span><h2 id="login-title">Sign in to continue</h2><p>Choose your role to open your school workspace.</p></div>
        <div className={styles.roleChoices} role="radiogroup" aria-label="Choose your account role">{roles.map(({ id, label, hint, Icon }) => <button key={id} type="button" role="radio" aria-checked={role === id} className={`${styles.role} ${role === id ? styles.roleActive : ''}`} onClick={() => { setRole(id); setError(''); }}><Icon size={18} /><strong>{label}</strong><small>{hint}</small></button>)}</div>
        <form className={styles.form} onSubmit={handleSubmit}>
          <label className={styles.field}>Email or username<span className={styles.inputWrap}><Mail size={16} /><input type="text" name="username" autoComplete="username" placeholder="you@school.edu" value={email} onChange={(event) => setEmail(event.target.value)} required /></span></label>
          <label className={styles.field}>Password<span className={styles.inputWrap}><LockKeyhole size={16} /><input type={showPassword ? 'text' : 'password'} name="password" autoComplete="current-password" placeholder="Enter your password" value={password} onChange={(event) => setPassword(event.target.value)} required /><button type="button" className={styles.passwordToggle} onClick={() => setShowPassword((visible) => !visible)} aria-label={showPassword ? 'Hide password' : 'Show password'}>{showPassword ? <EyeOff size={17} /> : <Eye size={17} />}</button></span></label>
          <div className={styles.formOptions}><label className={styles.remember}><input type="checkbox" checked={rememberMe} onChange={(event) => setRememberMe(event.target.checked)} /><span>Remember me</span></label><button type="button" className={styles.forgot} onClick={handleForgot}>Forgot password?</button></div>
          {error && <p className={styles.error} role="alert">{error}</p>}
          <button className={styles.submit} type="submit" disabled={submitting}><span>{submitting ? 'Signing in…' : `Sign in as ${roles.find((item) => item.id === role)?.label}`}</span>{!submitting && <ArrowRight size={17} />}</button>
        </form>
        <div className={styles.demoBox}><span className={styles.demoIcon}><BookOpenCheck size={16} /></span><span className={styles.demoCopy}><strong>Just exploring?</strong><small>Other seeded students use student123; teachers use teacher123 with their own email.</small></span><button type="button" onClick={useExample}>Try demo</button></div>
        <div className={styles.secureNote}><ShieldCheck size={15} /><span>Demo access only · Please don’t enter real student information.</span></div>
      </section>
    </div>
    <a className={styles.photoCredit} href="https://unsplash.com/photos/a-person-walks-toward-a-university-building-e9E6oAavvOY" target="_blank" rel="noreferrer">Campus photo by Zoshua Colah / Unsplash</a>
  </main>;
}

export default Login;
