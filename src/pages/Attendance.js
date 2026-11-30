import React, { useEffect, useMemo, useState } from 'react';
import { getStudents } from '../api/studentApi';
import { getTeachers } from '../api/teacherApi';
import { getAttendance, saveAttendance } from '../api/attendanceApi';
import { getLocalDate } from '../utils/dateUtils';
import styles from './Attendance.module.css';

const attendanceStatuses = ['Present', 'Absent', 'Late', 'Excused'];

function Attendance() {
  const [date, setDate] = useState(getLocalDate);
  const [students, setStudents] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [selectedTeacherId, setSelectedTeacherId] = useState('all');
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

  const selectedTeacher = teachers.find((teacher) => teacher.id === selectedTeacherId);
  const roster = selectedTeacherId === 'all'
    ? students
    : students.filter((student) => (selectedTeacher?.sections || []).includes(student.section));

  const totals = useMemo(() => attendanceStatuses.reduce((counts, status) => {
    counts[status] = roster.filter((student) => statuses[student.id] === status).length;
    return counts;
  }, {}), [roster, statuses]);

  const markedCount = attendanceStatuses.reduce((count, status) => count + totals[status], 0);

  const handleStatusChange = (studentId, status) => {
    setStatuses((current) => ({ ...current, [studentId]: status }));
    setSavedMessage('');
  };

  const handleSave = async () => {
    setSaving(true);
    setError('');
    setSavedMessage('');
    try {
      const savedStatuses = await saveAttendance(date, statuses);
      setStatuses(savedStatuses);
      setSavedMessage('Attendance saved for this date.');
    } catch (saveError) {
      setError(saveError.message || 'Could not save attendance.');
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
          <input type="date" value={date} onChange={(event) => setDate(event.target.value)} />
        </label>
        <label className={styles.dateField}>
          <span>Roster</span>
          <select value={selectedTeacherId} onChange={(event) => setSelectedTeacherId(event.target.value)}>
            <option value="all">All active students (admin)</option>
            {teachers.map((teacher) => <option key={teacher.id} value={teacher.id}>{teacher.name} — {teacher.sections.join(', ') || 'no sections'}</option>)}
          </select>
        </label>
      </header>

      <div className={styles.summary} aria-live="polite">
        <strong>{markedCount} of {roster.length} marked</strong>
        {attendanceStatuses.map((status) => (
          <span key={status}>{status}: {totals[status]}</span>
        ))}
      </div>

      {error && <p className={styles.error} role="alert">{error}</p>}
      {savedMessage && <p className={styles.success} role="status">{savedMessage}</p>}

      {loading ? <p role="status">Loading attendance…</p> : (
        <>
          {roster.length === 0 ? <p className={styles.empty}>There are no active students in this roster.</p> : (
            <div className={styles.tableWrap}>
              <table className={styles.table}>
                <thead>
                  <tr><th scope="col">Student</th><th scope="col">Courses</th><th scope="col">Status</th></tr>
                </thead>
                <tbody>
                  {roster.map((student) => (
                    <tr key={student.id}>
                      <th scope="row">{student.name}</th>
                      <td>{student.courses?.join(', ') || '—'}</td>
                      <td>
                        <select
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
