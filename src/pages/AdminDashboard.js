import React from 'react';
import { useSchoolOverview } from '../hooks/useSchoolOverview';
import { formatDate } from '../utils/dateUtils';
import { sectionCatalog } from '../api/sectionCatalog';
import styles from './Dashboards.module.css';

function AdminDashboard({ onNavigate }) {
  const { students, teachers, attendance, date, loading, error } = useSchoolOverview();
  const activeStudents = students.filter((student) => student.status === 'Active');
  const marked = activeStudents.filter((student) => attendance[student.id]).length;
  const present = activeStudents.filter((student) => attendance[student.id] === 'Present').length;

  return (
    <section className={styles.page}>
      <header className={styles.header}>
        <div><h1>Admin Dashboard</h1><p>School-wide student and attendance overview.</p></div>
        <span className={styles.date}>{formatDate(date)}</span>
      </header>
      {error && <p className={styles.error} role="alert">{error}</p>}
      {loading ? <p role="status">Loading dashboard…</p> : (
        <>
          <div className={styles.stats}>
            <article className={styles.stat}><span>Total students</span><strong>{students.length}</strong></article>
            <article className={styles.stat}><span>Active students</span><strong>{activeStudents.length}</strong></article>
            <article className={styles.stat}><span>Teachers</span><strong>{teachers.length}</strong></article>
            <article className={styles.stat}><span>Sections</span><strong>{sectionCatalog.length}</strong></article>
            <article className={styles.stat}><span>Attendance marked</span><strong>{marked} / {activeStudents.length}</strong></article>
            <article className={styles.stat}><span>Present today</span><strong>{present}</strong></article>
          </div>
          <div className={styles.actions}>
            <button type="button" onClick={() => onNavigate('students')}>Manage students</button>
            <button type="button" onClick={() => onNavigate('teachers')}>Manage teachers</button>
            <button type="button" onClick={() => onNavigate('attendance')}>Open attendance</button>
          </div>
        </>
      )}
    </section>
  );
}

export default AdminDashboard;
