import React, { useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { getStudents } from '../../api/studentApi';
import { getTeachers } from '../../api/teacherApi';
import { getAttendance, saveAttendance } from '../../api/attendanceApi';
import { formatDate, getLocalDate } from '../../utils/dateUtils';
import styles from './Attendance.module.css';
import LoadingSkeleton from '../../components/common/LoadingSkeleton';

const attendanceStatuses = ['Present', 'Absent', 'Late', 'Excused'];

function Attendance({ user }) {
  const [date, setDate] = useState(getLocalDate);
  const [students, setStudents] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [selectedTeacherId, setSelectedTeacherId] = useState(() => user.role === 'teacher' ? user.id : 'all');
  const [studentQuery, setStudentQuery] = useState('');
  const [statuses, setStatuses] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [savedMessage, setSavedMessage] = useState('');

  useEffect(() => {
    let isCurrent = true;
    setLoading(true);
    setError('');
    setSavedMessage('');

    Promise.all([getStudents(1, 10000), getAttendance(date), getTeachers()])
      .then(([studentResult, savedStatuses, teacherRecords]) => {
        if (!isCurrent) return;
        setStudents(studentResult.data.filter((student) => student.status === 'Active'));
        setTeachers(teacherRecords.filter((teacher) => teacher.status === 'Active'));
        setStatuses(savedStatuses);
      })
      .catch((loadError) => {
        if (isCurrent) setError(loadError.message || 'Could not load attendance.');
      })
      .finally(() => {
        if (isCurrent) setLoading(false);
      });

    return () => { isCurrent = false; };
  }, [date]);

  const rosterTeacherId = user.role === 'teacher' ? user.id : selectedTeacherId;
  const selectedTeacher = teachers.find((teacher) => teacher.id === rosterTeacherId);
  const roster = user.role === 'admin' && rosterTeacherId === 'all'
    ? students
    : students.filter((student) => (selectedTeacher?.sections || []).includes(student.section));

  const totals = useMemo(() => attendanceStatuses.reduce((counts, status) => {
    counts[status] = roster.filter((student) => statuses[student.id] === status).length;
    return counts;
  }, {}), [roster, statuses]);

  const markedCount = attendanceStatuses.reduce((count, status) => count + totals[status], 0);
  const completion = roster.length ? Math.round((markedCount / roster.length) * 100) : 0;
  const filteredRoster = useMemo(() => {
    const query = studentQuery.trim().toLowerCase();
    return query ? roster.filter((student) => `${student.name} ${student.email} ${student.section}`.toLowerCase().includes(query)) : roster;
  }, [roster, studentQuery]);

  const handleStatusChange = (studentId, status) => {
    setStatuses((current) => ({ ...current, [studentId]: status }));
    setSavedMessage('');
  };

  const handleSave = async () => {
    setSaving(true);
    setError('');
    setSavedMessage('');
    try {
      const { data: savedStatuses, notificationSummary } = await saveAttendance(date, statuses);
      setStatuses(savedStatuses);
      setSavedMessage('Attendance saved for this date.');
      toast.success('Attendance saved.');
      if (notificationSummary?.warning) toast.error(notificationSummary.warning);
      else if (notificationSummary?.emailFailed) toast.error(`${notificationSummary.emailFailed} notification email(s) could not be sent.`);
      else if (notificationSummary?.emailNotConfigured) toast('Some users opted into email alerts, but SMTP is not configured.', { icon: 'ℹ️' });
    } catch (saveError) {
      setError(saveError.message || 'Could not save attendance.');
      toast.error(saveError.message || 'Could not save attendance.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className={styles.page}>
      <header className={styles.header}>
        <div>
          <h1>Daily Attendance</h1>
          <p>Mark attendance for active students, then save the roster.</p>
        </div>
        <label className={styles.dateField}>
          <span>Date</span>
          <input type="date" aria-label="Filter attendance by date" value={date} onChange={(event) => setDate(event.target.value)} />
        </label>
        {user.role === 'admin' ? (
          <label className={styles.dateField}>
            <span>Roster</span>
            <select value={selectedTeacherId} onChange={(event) => setSelectedTeacherId(event.target.value)}>
              <option value="all">All active students</option>
              {teachers.map((teacher) => <option key={teacher.id} value={teacher.id}>{teacher.name} — {teacher.sections.join(', ') || 'no sections'}</option>)}
            </select>
          </label>
        ) : (
          <div className={styles.dateField}>
            <span>Your assigned sections</span>
            <strong>{selectedTeacher?.sections.join(', ') || 'No sections assigned'}</strong>
          </div>
        )}
      </header>

      <section className={styles.overview} aria-live="polite">
        <div className={styles.overviewLead}><div><span>ATTENDANCE OVERVIEW</span><strong>{markedCount}<small> / {roster.length} marked</small></strong></div><span className={styles.completionPill}>{completion}% complete</span><div className={styles.progressTrack}><i style={{ width: `${completion}%` }} /></div></div>
        <div className={styles.statsGrid}>{attendanceStatuses.map((status) => <article className={styles.statCard} key={status}><span className={`${styles.statDot} ${styles[`dot${status}`]}`} /><span>{status}</span><strong>{totals[status]}</strong></article>)}</div>
      </section>

      {error && <p className={styles.error} role="alert">{error}</p>}
      {savedMessage && <p className={styles.success} role="status">{savedMessage}</p>}

      {loading ? <LoadingSkeleton label="Loading attendance register" variant="table" count={6} /> : (
        <>
          {roster.length === 0 ? <p className={styles.empty}>There are no active students in this roster.</p> : (
            <>
            <div className={styles.tableToolbar}><div><h2>Daily attendance</h2><p>{formatDate(date)} · {roster.length} students in this roster</p></div><label className={styles.studentSearch}><span className="sr-only">Search student roster</span><input value={studentQuery} onChange={(event) => setStudentQuery(event.target.value)} placeholder="Search students..." /></label></div>
            <div className={styles.tableWrap}>
              <table className={styles.table}>
                <thead>
                  <tr><th scope="col">Student</th><th scope="col">Courses</th><th scope="col">Status</th></tr>
                </thead>
                <tbody>
                  {filteredRoster.map((student) => (
                    <tr key={student.id}>
                      <th scope="row"><span className={styles.studentName}>{student.name}</span><small className={styles.studentEmail}>{student.email}</small></th>
                      <td>{student.courses?.join(', ') || '—'}</td>
                      <td>
                        <span className={`${styles.statusBadge} ${styles[`badge${statuses[student.id] || 'Unmarked'}`]}`}>{statuses[student.id] || 'Not marked'}</span>
                        <select
                          className={styles.statusSelect}
                          aria-label={`Attendance for ${student.name}`}
                          value={statuses[student.id] || ''}
                          onChange={(event) => handleStatusChange(student.id, event.target.value)}
                        >
                          <option value="">Not marked</option>
                          {attendanceStatuses.map((status) => <option key={status} value={status}>{status}</option>)}
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {!filteredRoster.length && <p className={styles.empty}>No students match “{studentQuery}”.</p>}
            </>
          )}
          <button className={styles.saveButton} type="button" onClick={handleSave} disabled={saving || loading}>
            {saving ? 'Saving…' : 'Save attendance'}
          </button>
        </>
      )}
    </section>
  );
}

export default Attendance;
