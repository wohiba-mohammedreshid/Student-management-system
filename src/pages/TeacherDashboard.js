import React, { useState } from 'react';
import { useSchoolOverview } from '../hooks/useSchoolOverview';
import { formatDate } from '../utils/dateUtils';
import styles from './Dashboards.module.css';

function TeacherDashboard({ onNavigate }) {
  const { students, teachers, attendance, date, loading, error } = useSchoolOverview();
  const [selectedTeacherId, setSelectedTeacherId] = useState('');
  const activeTeachers = teachers.filter((teacher) => teacher.status === 'Active');
  const selectedTeacher = activeTeachers.find((teacher) => teacher.id === selectedTeacherId) || activeTeachers[0];
  const assignedSections = selectedTeacher?.sections || [];
  const activeStudents = students.filter((student) => student.status === 'Active' && assignedSections.includes(student.section));
  const unmarked = activeStudents.filter((student) => !attendance[student.id]);
  const present = activeStudents.filter((student) => attendance[student.id] === 'Present').length;
  const absent = activeStudents.filter((student) => attendance[student.id] === 'Absent').length;

  return (
    <section className={styles.page}>
      <header className={styles.header}>
        <div><h1>Teacher Dashboard</h1><p>Today’s active roster and attendance follow-up.</p></div>
        <div className={styles.teacherControls}>
          {!loading && activeTeachers.length > 0 && (
            <label className={styles.selector}>Demo teacher
              <select value={selectedTeacher?.id || ''} onChange={(event) => setSelectedTeacherId(event.target.value)}>
                {activeTeachers.map((teacher) => <option key={teacher.id} value={teacher.id}>{teacher.name}</option>)}
              </select>
            </label>
          )}
          <span className={styles.date}>{formatDate(date)}</span>
        </div>
      </header>
      {error && <p className={styles.error} role="alert">{error}</p>}
      {loading ? <p role="status">Loading dashboard…</p> : (
        <>
          {selectedTeacher ? (
            <div className={styles.sectionAssignments}>
              <strong>Assigned sections</strong>
              {assignedSections.length ? assignedSections.map((section) => <span key={section}>{section}</span>) : <span>No sections assigned</span>}
            </div>
          ) : <p className={styles.note}>No active teacher records are available.</p>}
          <div className={styles.stats}>
            <article className={styles.stat}><span>Active students</span><strong>{activeStudents.length}</strong></article>
            <article className={styles.stat}><span>Present</span><strong>{present}</strong></article>
            <article className={styles.stat}><span>Absent</span><strong>{absent}</strong></article>
            <article className={styles.stat}><span>Still to mark</span><strong>{unmarked.length}</strong></article>
          </div>
          {selectedTeacher && (
            <>
              <div className={styles.actions}>
                <button type="button" onClick={() => onNavigate('attendance')}>Take attendance</button>
                <button type="button" onClick={() => onNavigate('results')}>Enter student results</button>
              </div>
              <section className={styles.followUp}>
                <h2>Attendance follow-up</h2>
                {activeStudents.length === 0 ? <p>No active students are assigned to these sections.</p> : unmarked.length ? <ul>{unmarked.slice(0, 5).map((student) => <li key={student.id}>{student.name} — not marked</li>)}</ul> : <p>All active students in your sections have an attendance mark for today.</p>}
              </section>
            </>
          )}
          <p className={styles.note}>Demo view: choose a teacher to see assigned sections. Sign-in and role access controls are not set up.</p>
        </>
      )}
    </section>
  );
}

export default TeacherDashboard;
