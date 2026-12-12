import React, { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { getStudents } from '../../api/studentApi';
import { getTeachers } from '../../api/teacherApi';
import { getGrades, getLetterGrade, saveGrade } from '../../api/gradeApi';
import { getExams } from '../../api/examApi';
import { formatDate } from '../../utils/dateUtils';
import styles from './Results.module.css';
import LoadingSkeleton from '../../components/common/LoadingSkeleton';

function TeacherResults({ teacherId }) {
  const [students, setStudents] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [exams, setExams] = useState([]);
  const [selectedTeacherId, setSelectedTeacherId] = useState('');
  const [selectedExamId, setSelectedExamId] = useState('');
  const [selectedStudentId, setSelectedStudentId] = useState('');
  const [selectedCourse, setSelectedCourse] = useState('');
  const [grades, setGrades] = useState([]);
  const [score, setScore] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    let isCurrent = true;
    Promise.all([getStudents(1, 10000), getTeachers(), getExams()])
      .then(([studentResult, teacherRecords, examRecords]) => {
        if (!isCurrent) return;
        setStudents(studentResult.data.filter((student) => student.status === 'Active'));
        setTeachers(teacherRecords.filter((teacher) => teacher.status === 'Active'));
        setExams(examRecords);
        setSelectedExamId(examRecords[0]?.id || '');
      })
      .catch((loadError) => { if (isCurrent) setError(loadError.message || 'Could not load examination records.'); })
      .finally(() => { if (isCurrent) setLoading(false); });
    return () => { isCurrent = false; };
  }, []);

  const selectedTeacher = teachers.find((teacher) => teacher.id === (teacherId || selectedTeacherId)) || teachers[0];
  const selectedExam = exams.find((exam) => exam.id === selectedExamId) || exams[0];
  const assignedSections = selectedTeacher?.sections || [];
  const eligibleStudents = students.filter((student) => assignedSections.includes(student.section));
  const selectedStudent = eligibleStudents.find((student) => student.id === selectedStudentId) || eligibleStudents[0];
  const studentCourses = selectedStudent?.courses || [];
  const examCourseNames = selectedExam?.courses.map((course) => course.name) || [];
  const eligibleCourses = studentCourses.filter((course) => examCourseNames.includes(course));
  const firstEligibleCourse = eligibleCourses[0] || '';
  const activeStudentId = selectedStudent?.id;
  const currentGrade = grades.find((grade) => grade.course === selectedCourse);
  const currentGradeScore = currentGrade?.score;

  useEffect(() => {
    let isCurrent = true;
    setGrades([]);
    setSelectedCourse(firstEligibleCourse);
    if (!activeStudentId || !selectedExam?.id) return () => { isCurrent = false; };
    getGrades(activeStudentId, selectedExam.id)
      .then((studentGrades) => { if (isCurrent) setGrades(studentGrades); })
      .catch((loadError) => { if (isCurrent) setError(loadError.message || 'Could not load marks.'); });
    return () => { isCurrent = false; };
  }, [activeStudentId, selectedExam?.id, firstEligibleCourse]);

  useEffect(() => { setScore(currentGradeScore === undefined ? '' : String(currentGradeScore)); }, [activeStudentId, selectedExam?.id, selectedCourse, currentGradeScore]);

  const handleSave = async (event) => {
    event.preventDefault();
    if (!activeStudentId || !selectedCourse || !selectedExam) return;
    setSaving(true); setError(''); setMessage('');
    try {
      const savedGrade = await saveGrade(selectedTeacher.id, activeStudentId, selectedCourse, score, selectedExam);
      setGrades((current) => [...current.filter((grade) => grade.course !== selectedCourse), savedGrade]);
      setMessage(`Mark saved. Calculated grade: ${savedGrade.grade}.`);
      toast.success(`Mark saved with grade ${savedGrade.grade}.`);
      if (savedGrade.notificationSummary?.warning) toast.error(savedGrade.notificationSummary.warning);
      else if (savedGrade.notificationSummary?.emailFailed) toast.error(`${savedGrade.notificationSummary.emailFailed} notification email(s) could not be sent.`);
      else if (savedGrade.notificationSummary?.emailNotConfigured) toast('Some users opted into email alerts, but SMTP is not configured.', { icon: 'ℹ️' });
    } catch (saveError) { setError(saveError.message || 'Could not save this mark.'); toast.error(saveError.message || 'Could not save this mark.'); }
    finally { setSaving(false); }
  };

  return (
    <section className={styles.page}>
      <header><span className={styles.pageEyebrow}>ASSESSMENT CENTER</span><h1>Examinations &amp; Results</h1><p>Record subject marks by examination. Letter grades are calculated automatically.</p></header>
      {error && <p className={styles.error} role="alert">{error}</p>}{message && <p className={styles.success} role="status">{message}</p>}
      {loading ? <LoadingSkeleton label="Loading examinations and results" variant="table" count={4} /> : teachers.length === 0 ? <p className={styles.empty}>No active teacher records are available.</p> : !selectedTeacher?.sections?.length ? <p className={styles.empty}>This teacher has no assigned classes. Assign classes in Teacher Management first.</p> : eligibleStudents.length === 0 ? <p className={styles.empty}>There are no active students in this teacher’s assigned classes.</p> : exams.length === 0 ? <p className={styles.empty}>No examinations are available yet. An administrator can create one in Examination Management.</p> : (
        <>
          <section className={styles.examBanner}><div><span>SELECTED EXAMINATION</span><h2>{selectedExam.name}</h2><p>{selectedExam.term} · {selectedExam.academicYear}{selectedExam.startDate ? ` · ${formatDate(selectedExam.startDate)}` : ''}</p></div><span className={`${styles.examStatus} ${selectedExam.status === 'Completed' ? styles.examComplete : styles.examOpen}`}>{selectedExam.status}</span></section>
          <form className={styles.form} onSubmit={handleSave}>
            <label>Examination<select value={selectedExam.id} onChange={(event) => { setSelectedExamId(event.target.value); setMessage(''); }} disabled={selectedExam.status === 'Completed'}>{exams.map((exam) => <option key={exam.id} value={exam.id}>{exam.name} · {exam.academicYear}</option>)}</select></label>
            {!teacherId && <label>Teacher<select value={selectedTeacher?.id || ''} onChange={(event) => { setSelectedTeacherId(event.target.value); setSelectedStudentId(''); setMessage(''); }}><option value="">Choose teacher</option>{teachers.map((teacher) => <option key={teacher.id} value={teacher.id}>{teacher.name}</option>)}</select></label>}
            <div className={styles.assignedSections}><strong>Assigned classes</strong><span>{assignedSections.join(', ')}</span></div>
            <label>Student<select value={selectedStudent?.id || ''} onChange={(event) => { setSelectedStudentId(event.target.value); setMessage(''); }}>{eligibleStudents.map((student) => <option key={student.id} value={student.id}>{student.name} — {student.section}</option>)}</select></label>
            <label>Subject<select value={selectedCourse} onChange={(event) => { setSelectedCourse(event.target.value); setMessage(''); }} disabled={!eligibleCourses.length || selectedExam.status === 'Completed'}>{eligibleCourses.map((course) => <option key={course} value={course}>{course}</option>)}</select></label>
            <label>Subject mark (0–100)<input type="number" min="0" max="100" step="0.1" value={score} onChange={(event) => { setScore(event.target.value); setMessage(''); }} required disabled={!selectedCourse || selectedExam.status === 'Completed'} /></label>
            <div className={styles.gradePreview}><span>Calculated grade</span><strong>{score === '' ? '—' : getLetterGrade(score)}</strong></div>
            <button type="submit" disabled={!selectedCourse || saving || selectedExam.status === 'Completed'}>{saving ? 'Saving…' : currentGrade ? 'Update mark' : 'Save mark'}</button>
          </form>

          <section className={styles.scale}><h2>Grade scale</h2><p>A+ 90–100 · A 85–89.9 · A− 80–84.9 · B+ 75–79.9 · B 70–74.9 · B− 65–69.9 · C+ 60–64.9 · C 55–59.9 · C− 50–54.9 · D 40–49.9 · F below 40</p></section>
          <section className={styles.results}><h2>{selectedExam.name} marks for {selectedStudent.name}</h2>{eligibleCourses.length ? <div className={styles.tableWrap}><table><thead><tr><th scope="col">Subject</th><th scope="col">Mark</th><th scope="col">Grade</th><th scope="col">Last updated</th></tr></thead><tbody>{eligibleCourses.map((course) => { const grade = grades.find((entry) => entry.course === course); return <tr key={course}><th scope="row">{course}</th><td>{grade ? `${grade.score}%` : '—'}</td><td>{grade?.grade || 'No mark yet'}</td><td>{grade ? formatDate(grade.updatedAt) : '—'}</td></tr>; })}</tbody></table></div> : <p>This student has no enrolled subjects in this examination. Check the course assignments and student enrollment.</p>}</section>
        </>
      )}
    </section>
  );
}

export default TeacherResults;
