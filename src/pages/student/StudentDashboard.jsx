import React, { useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { updateStudent } from '../../api/studentApi';
import { getCourses } from '../../api/courseApi';
import { getClasses } from '../../api/classApi';
import { getGrades } from '../../api/gradeApi';
import { useSchoolOverview } from '../../hooks/useSchoolOverview';
import { formatDate } from '../../utils/dateUtils';
import styles from '../Dashboards.module.css';

function StudentDashboard({ studentId }) {
  const { students, attendance, date, loading, error } = useSchoolOverview({ includeTeachers: false });
  const [selectedId, setSelectedId] = useState('');
  const [courseOverrides, setCourseOverrides] = useState({});
  const [courseCatalog, setCourseCatalog] = useState([]);
  const [classes, setClasses] = useState([]);
  const [selectedCourse, setSelectedCourse] = useState('');
  const [grades, setGrades] = useState([]);
  const [gradesLoading, setGradesLoading] = useState(false);
  const [enrolling, setEnrolling] = useState(false);
  const [message, setMessage] = useState('');
  const [actionError, setActionError] = useState('');
  const activeStudents = useMemo(() => students.filter((student) => student.status === 'Active'), [students]);
  const selectedStudent = studentId ? activeStudents.find((student) => student.id === studentId) : activeStudents.find((student) => student.id === selectedId) || activeStudents[0];
  const selectedStudentId = selectedStudent?.id;
  const enrolledCourses = selectedStudent ? (courseOverrides[selectedStudent.id] || selectedStudent.courses || []) : [];
  const selectedClass = selectedStudent ? classes.find((schoolClass) => schoolClass.name === selectedStudent.section) : null;
  const classCourseNames = courseCatalog.filter((course) => selectedClass?.courseIds.includes(course.id)).map((course) => course.name);
  const availableCourses = classCourseNames.filter((course) => !enrolledCourses.includes(course));

  useEffect(() => {
    let isCurrent = true;
    Promise.all([getCourses(), getClasses()]).then(([courseRecords, classRecords]) => {
      if (!isCurrent) return;
      setCourseCatalog(courseRecords);
      setClasses(classRecords);
    }).catch((loadError) => { if (isCurrent) setActionError(loadError.message || 'Could not load course information.'); });
    return () => { isCurrent = false; };
  }, []);

  useEffect(() => {
    let isCurrent = true;
    setActionError(''); setMessage('');
    if (!selectedStudentId) { setGrades([]); return () => { isCurrent = false; }; }
    setGradesLoading(true);
    getGrades(selectedStudentId).then((studentGrades) => { if (isCurrent) setGrades(studentGrades); })
      .catch((loadError) => { if (isCurrent) setActionError(loadError.message || 'Could not load grades.'); })
      .finally(() => { if (isCurrent) setGradesLoading(false); });
    return () => { isCurrent = false; };
  }, [selectedStudentId]);

  const handleEnroll = async () => {
    if (!selectedStudent || !selectedCourse) return;
    setEnrolling(true); setActionError(''); setMessage('');
    const courses = [...enrolledCourses, selectedCourse];
    try {
      await updateStudent(selectedStudent.id, { ...selectedStudent, courses });
      setCourseOverrides((current) => ({ ...current, [selectedStudent.id]: courses }));
      setSelectedCourse(''); setMessage(`Enrolled in ${selectedCourse}.`); toast.success(`Added ${selectedCourse} to your courses.`);
    } catch (enrollError) { setActionError(enrollError.message || 'Could not enroll in this course.'); toast.error(enrollError.message || 'Could not add this course.'); }
    finally { setEnrolling(false); }
  };

  const attendanceStatus = selectedStudent ? attendance[selectedStudent.id] : '';
  const latestGradesByCourse = grades.reduce((latest, grade) => ({ ...latest, [grade.course]: grade }), {});
  const scoredGrades = enrolledCourses.map((course) => latestGradesByCourse[course]).filter(Boolean);
  const average = scoredGrades.length ? Math.round(scoredGrades.reduce((sum, grade) => sum + Number(grade.score), 0) / scoredGrades.length) : null;

  return (
    <section className={styles.page}>
      <header className={styles.welcomeHeader}>
        <div><span className={styles.eyebrow}>STUDENT PORTAL</span><h1>Your learning journey <span className={styles.wave}>✳</span></h1><p>Your courses, attendance, and results in one place.</p></div>
        <div className={styles.headerSide}><span className={styles.todayLabel}>TODAY</span><strong>{formatDate(date)}</strong>{!studentId && !loading && activeStudents.length > 0 && <label className={styles.teacherSelect}><span>DEMO STUDENT</span><select value={selectedStudent?.id || ''} onChange={(event) => setSelectedId(event.target.value)}>{activeStudents.map((student) => <option key={student.id} value={student.id}>{student.name}</option>)}</select></label>}</div>
      </header>
      {error && <p className={styles.error} role="alert">{error}</p>}
      {loading ? <p className={styles.loading} role="status"><span className={styles.loadingDot} /> Loading your student profile…</p> : selectedStudent ? (
        <>
          <section className={styles.studentHero}>
            <div className={styles.studentHeroIdentity}><span className={styles.studentPortrait}>{(selectedStudent.name || 'S').split(' ').map((part) => part[0]).slice(0, 2).join('').toUpperCase()}</span><div><span className={styles.studentHeroLabel}>WELCOME BACK</span><h2>{selectedStudent.name}</h2><p>{selectedStudent.section || 'Section not assigned'} <i /> Student ID · {selectedStudent.id.slice(-6).toUpperCase()}</p></div></div>
            <div className={`${styles.attendanceBadge} ${attendanceStatus === 'Present' ? styles.attendancePresent : attendanceStatus === 'Absent' ? styles.attendanceAbsent : styles.attendancePending}`}><span>{attendanceStatus === 'Present' ? '✓' : attendanceStatus === 'Absent' ? '!' : '◷'}</span><div><small>TODAY’S ATTENDANCE</small><strong>{attendanceStatus || 'Not marked yet'}</strong></div></div>
          </section>

          <div className={`${styles.stats} ${styles.studentStats}`}>
            <article className={`${styles.stat} ${styles.blueStat}`}><div className={styles.statTop}><span className={styles.statIcon}><span className={styles.teacherMetricIcon}>▤</span></span><span className={styles.statTrend}>This term</span></div><span className={styles.statLabel}>Enrolled courses</span><div className={styles.statValue}>{enrolledCourses.length}<small>courses</small></div><div className={styles.statFoot}>Your current learning plan</div></article>
            <article className={`${styles.stat} ${styles.purpleStat}`}><div className={styles.statTop}><span className={styles.statIcon}><span className={styles.teacherMetricIcon}>★</span></span><span className={styles.statTrend}>{average === null ? 'No scores yet' : 'Based on posted results'}</span></div><span className={styles.statLabel}>Average score</span><div className={styles.statValue}>{average === null ? '—' : average}<small>{average === null ? '' : '%'}</small></div><div className={styles.statFoot}>From {scoredGrades.length} posted {scoredGrades.length === 1 ? 'result' : 'results'}</div></article>
            <article className={`${styles.stat} ${styles.mintStat}`}><div className={styles.statTop}><span className={styles.statIcon}><span className={styles.teacherMetricIcon}>◷</span></span><span className={styles.statTrend}>Student profile</span></div><span className={styles.statLabel}>Your section</span><div className={`${styles.statValue} ${styles.sectionValue}`}>{selectedStudent.section || '—'}</div><div className={styles.statFoot}>Enrolled {formatDate(selectedStudent.enrollmentDate)}</div></article>
          </div>

          <div className={styles.studentContentGrid}>
            <article className={styles.panel}><div className={styles.panelHeading}><div><h2>Your courses</h2><p>Subjects in your current learning plan</p></div><span className={styles.panelBadge}>{enrolledCourses.length} enrolled</span></div>
              {enrolledCourses.length ? <div className={styles.courseCards}>{enrolledCourses.map((course, index) => { const result = latestGradesByCourse[course]; return <div className={styles.courseCard} key={course}><span className={`${styles.courseIcon} ${[styles.courseBlue,styles.courseMint,styles.courseGold,styles.coursePurple][index % 4]}`}>{['M','S','E','A'][index % 4]}</span><div className={styles.courseInfo}><strong>{course}</strong><small>{result ? `${result.examName || 'Result'} · ${result.grade}` : 'In progress'}</small></div><span className={styles.courseResult}>{result ? `${result.score}%` : '—'}</span></div>; })}</div> : <p className={styles.emptyState}>No courses are listed on your profile yet.</p>}
              <div className={styles.enrollForm}><label htmlFor="course-enrollment">Add a course</label><select id="course-enrollment" value={selectedCourse} onChange={(event) => setSelectedCourse(event.target.value)} disabled={!availableCourses.length}><option value="">{availableCourses.length ? 'Choose a course' : 'All courses are enrolled'}</option>{availableCourses.map((course) => <option key={course} value={course}>{course}</option>)}</select><button type="button" onClick={handleEnroll} disabled={!selectedCourse || enrolling}>{enrolling ? 'Adding…' : 'Add course'}</button></div>
            </article>
            <article className={styles.panel}><div className={styles.panelHeading}><div><h2>Results at a glance</h2><p>Your latest posted scores</p></div><span className={styles.panelBadge}>{scoredGrades.length} posted</span></div>
              {gradesLoading ? <p className={styles.emptyState} role="status">Loading your results…</p> : scoredGrades.length ? <div className={styles.gradeProgressList}>{enrolledCourses.map((course) => { const result = latestGradesByCourse[course]; if (!result) return null; return <div className={styles.gradeProgressItem} key={course}><div className={styles.gradeProgressLabel}><span>{course}</span><strong>{result.score}% <i>{result.grade}</i></strong></div><div className={styles.gradeTrack}><span style={{ width: `${result.score}%` }} /></div></div>; })}</div> : <div className={styles.resultsEmpty}><span>✦</span><strong>Results will show here</strong><small>Your teacher has not posted a score yet.</small></div>}
            </article>
          </div>

          <article className={styles.panel}><div className={styles.panelHeading}><div><h2>Grade report</h2><p>Course-by-course results and enrollment status</p></div></div>
            {gradesLoading ? <p className={styles.emptyState} role="status">Loading your results…</p> : <div className={styles.gradeTableWrap}><table className={styles.gradeTable}><thead><tr><th scope="col">Course</th><th scope="col">Result</th><th scope="col">Grade</th><th scope="col">Status</th></tr></thead><tbody>{courseCatalog.map(({ name: course }) => { const enrolled = enrolledCourses.includes(course); const result = latestGradesByCourse[course]; return <tr key={course}><th scope="row">{course}</th><td>{result ? `${result.score}%` : '—'}</td><td>{!enrolled ? '—' : result ? result.grade : '—'}</td><td><span className={`${styles.reportStatus} ${!enrolled ? styles.reportNeutral : result ? styles.reportPosted : styles.reportWaiting}`}>{!enrolled ? 'Not enrolled' : result ? 'Result posted' : 'Awaiting result'}</span></td></tr>; })}</tbody></table></div>}
          </article>
          {actionError && <p className={styles.error} role="alert">{actionError}</p>}{message && <p className={styles.success} role="status">{message}</p>}
          <p className={styles.note}>{studentId ? 'Your student profile and results are managed by your school.' : 'Demo view: sample profiles are selected from the roster.'}</p>
        </>
      ) : <div className={styles.emptyCard}><span>♙</span><h2>No active student profile</h2><p>There are no active student profiles to show yet.</p></div>}
    </section>
  );
}

export default StudentDashboard;
