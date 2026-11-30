import React, { useEffect, useMemo, useState } from 'react';
import { updateStudent } from '../api/studentApi';
import { courseCatalog } from '../api/courseCatalog';
import { getGrades } from '../api/gradeApi';
import { useSchoolOverview } from '../hooks/useSchoolOverview';
import { formatDate } from '../utils/dateUtils';
import styles from './Dashboards.module.css';

function StudentDashboard() {
  const { students, attendance, date, loading, error } = useSchoolOverview();
  const [selectedId, setSelectedId] = useState('');
  const [courseOverrides, setCourseOverrides] = useState({});
  const [selectedCourse, setSelectedCourse] = useState('');
  const [grades, setGrades] = useState([]);
  const [gradesLoading, setGradesLoading] = useState(false);
  const [enrolling, setEnrolling] = useState(false);
  const [message, setMessage] = useState('');
  const [actionError, setActionError] = useState('');
  const activeStudents = useMemo(() => students.filter((student) => student.status === 'Active'), [students]);
  const selectedStudent = activeStudents.find((student) => student.id === selectedId) || activeStudents[0];
  const selectedStudentId = selectedStudent?.id;
  const enrolledCourses = selectedStudent
    ? (courseOverrides[selectedStudent.id] || selectedStudent.courses || [])
    : [];
  const availableCourses = courseCatalog.filter((course) => !enrolledCourses.includes(course));

  useEffect(() => {
    let isCurrent = true;
    setActionError('');
    setMessage('');
    if (!selectedStudentId) {
      setGrades([]);
      return () => { isCurrent = false; };
    }
    setGradesLoading(true);
    getGrades(selectedStudentId)
      .then((studentGrades) => { if (isCurrent) setGrades(studentGrades); })
      .catch((loadError) => { if (isCurrent) setActionError(loadError.message || 'Could not load grades.'); })
      .finally(() => { if (isCurrent) setGradesLoading(false); });
    return () => { isCurrent = false; };
  }, [selectedStudentId]);

  const handleEnroll = async () => {
    if (!selectedStudent || !selectedCourse) return;
    setEnrolling(true);
    setActionError('');
    setMessage('');
    const courses = [...enrolledCourses, selectedCourse];
    try {
      await updateStudent(selectedStudent.id, { ...selectedStudent, courses });
      setCourseOverrides((current) => ({ ...current, [selectedStudent.id]: courses }));
      setSelectedCourse('');
      setMessage(`Enrolled in ${selectedCourse}.`);
    } catch (enrollError) {
      setActionError(enrollError.message || 'Could not enroll in this course.');
    } finally {
      setEnrolling(false);
    }
  };

  return (
    <section className={styles.page}>
      <header className={styles.header}>
        <div><h1>Student Dashboard</h1><p>View a student’s profile and today’s attendance.</p></div>
        {!loading && activeStudents.length > 0 && (
          <label className={styles.selector}>Demo student
            <select value={selectedStudent?.id || ''} onChange={(event) => setSelectedId(event.target.value)}>
              {activeStudents.map((student) => <option key={student.id} value={student.id}>{student.name}</option>)}
            </select>
          </label>
        )}
      </header>
      {error && <p className={styles.error} role="alert">{error}</p>}
      {loading ? <p role="status">Loading student profile…</p> : selectedStudent ? (
        <article className={styles.profile}>
          <h2>{selectedStudent.name}</h2>
          <dl className={styles.details}>
            <div><dt>Email</dt><dd>{selectedStudent.email}</dd></div>
            <div><dt>Phone</dt><dd>{selectedStudent.phone}</dd></div>
            <div><dt>Section</dt><dd>{selectedStudent.section || 'Unassigned'}</dd></div>
            <div><dt>Enrollment date</dt><dd>{formatDate(selectedStudent.enrollmentDate)}</dd></div>
            <div><dt>Today’s attendance</dt><dd>{attendance[selectedStudent.id] || 'Not marked'} · {formatDate(date)}</dd></div>
          </dl>
          <div>
            <h3>Courses</h3>
            {enrolledCourses.length ? <ul className={styles.courses}>{enrolledCourses.map((course) => <li key={course}>{course}</li>)}</ul> : <p>No courses listed.</p>}
            <div className={styles.enrollForm}>
              <label htmlFor="course-enrollment">Enroll in a course</label>
              <select id="course-enrollment" value={selectedCourse} onChange={(event) => setSelectedCourse(event.target.value)} disabled={!availableCourses.length}>
                <option value="">{availableCourses.length ? 'Choose a course' : 'No more courses available'}</option>
                {availableCourses.map((course) => <option key={course} value={course}>{course}</option>)}
              </select>
              <button type="button" onClick={handleEnroll} disabled={!selectedCourse || enrolling}>
                {enrolling ? 'Enrolling…' : 'Enroll'}
              </button>
            </div>
          </div>
          {actionError && <p className={styles.error} role="alert">{actionError}</p>}
          {message && <p className={styles.success} role="status">{message}</p>}
          <div>
            <h3>Grades</h3>
            {gradesLoading ? <p role="status">Loading grades…</p> : (
              <div className={styles.gradeTableWrap}>
                <table className={styles.gradeTable}>
                  <thead><tr><th scope="col">Course</th><th scope="col">Result (%)</th><th scope="col">Grade</th><th scope="col">Status</th></tr></thead>
                  <tbody>
                    {courseCatalog.map((course) => {
                      const enrolled = enrolledCourses.includes(course);
                      const result = grades.find((grade) => grade.course === course);
                      return (
                        <tr key={course}>
                          <th scope="row">{course}</th>
                          <td>{result ? `${result.score}%` : '—'}</td>
                          <td>{!enrolled ? 'N/A' : result ? result.grade : '—'}</td>
                          <td>{!enrolled ? 'Not taken' : result ? 'Result posted' : 'Awaiting result'}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
          <p className={styles.note}>Demo view: sample profiles and grades are not linked to a student sign-in.</p>
        </article>
      ) : <p className={styles.empty}>There are no active student profiles to show.</p>}
    </section>
  );
}

export default StudentDashboard;
