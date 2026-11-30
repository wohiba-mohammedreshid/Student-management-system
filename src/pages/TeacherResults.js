import React, { useEffect, useState } from 'react';
import { getStudents } from '../api/studentApi';
import { getTeachers } from '../api/teacherApi';
import { getGrades, getLetterGrade, saveGrade } from '../api/gradeApi';
import { formatDate } from '../utils/dateUtils';
import styles from './TeacherResults.module.css';

const noCourses = [];

function TeacherResults() {
  const [students, setStudents] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [selectedTeacherId, setSelectedTeacherId] = useState('');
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
    Promise.all([getStudents(1, 10000), getTeachers()])
      .then(([result, teacherRecords]) => {
        if (!isCurrent) return;
        setStudents(result.data.filter((student) => student.status === 'Active'));
        setTeachers(teacherRecords.filter((teacher) => teacher.status === 'Active'));
      })
      .catch((loadError) => { if (isCurrent) setError(loadError.message || 'Could not load students.'); })
      .finally(() => { if (isCurrent) setLoading(false); });
    return () => { isCurrent = false; };
  }, []);

  const selectedTeacher = teachers.find((teacher) => teacher.id === selectedTeacherId) || teachers[0];
  const assignedSections = selectedTeacher?.sections || [];
  const eligibleStudents = students.filter((student) => assignedSections.includes(student.section));
  const selectedStudent = eligibleStudents.find((student) => student.id === selectedStudentId) || eligibleStudents[0];
  const activeStudentId = selectedStudent?.id;
  const studentCourses = selectedStudent?.courses || noCourses;
  const currentGrade = grades.find((grade) => grade.course === selectedCourse);
  const currentScore = currentGrade ? String(currentGrade.score) : '';

  useEffect(() => {
    let isCurrent = true;
    setGrades([]);
    setSelectedCourse(studentCourses[0] || '');
    if (!activeStudentId) return () => { isCurrent = false; };

    getGrades(activeStudentId)
      .then((studentGrades) => { if (isCurrent) setGrades(studentGrades); })
      .catch((loadError) => { if (isCurrent) setError(loadError.message || 'Could not load results.'); });
    return () => { isCurrent = false; };
  }, [activeStudentId, studentCourses]);

  useEffect(() => {
    setScore(currentScore);
  }, [activeStudentId, selectedCourse, currentScore]);

  const handleSave = async (event) => {
    event.preventDefault();
    if (!activeStudentId || !selectedCourse) return;
    setSaving(true);
    setError('');
    setMessage('');
    try {
      const savedGrade = await saveGrade(selectedTeacher.id, activeStudentId, selectedCourse, score);
      setGrades((current) => [...current.filter((grade) => grade.course !== selectedCourse), savedGrade]);
      setMessage(`Result saved. Calculated grade: ${savedGrade.grade}.`);
    } catch (saveError) {
      setError(saveError.message || 'Could not save result.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className={styles.page}>
      <header>
        <h1>Enter Student Results</h1>
        <p>Enter a score for a course the student is enrolled in. The system calculates the letter grade.</p>
      </header>

      {error && <p className={styles.error} role="alert">{error}</p>}
      {message && <p className={styles.success} role="status">{message}</p>}
      {loading ? <p role="status">Loading teachers and students…</p> : teachers.length === 0 ? (
        <p className={styles.empty}>No active teacher records are available.</p>
      ) : assignedSections.length === 0 ? (
        <p className={styles.empty}>This teacher has no assigned sections. Assign sections in Teacher Management first.</p>
      ) : eligibleStudents.length === 0 ? (
        <p className={styles.empty}>There are no active students in this teacher’s assigned sections.</p>
      ) : (
        <>
          <form className={styles.form} onSubmit={handleSave}>
            <label>Teacher
              <select value={selectedTeacher?.id || ''} onChange={(event) => { setSelectedTeacherId(event.target.value); setSelectedStudentId(''); setMessage(''); }}>
                {teachers.map((teacher) => <option key={teacher.id} value={teacher.id}>{teacher.name}</option>)}
              </select>
            </label>
            <div className={styles.assignedSections}><strong>Assigned sections</strong><span>{assignedSections.join(', ')}</span></div>
            <label>Student
              <select value={selectedStudent?.id || ''} onChange={(event) => { setSelectedStudentId(event.target.value); setMessage(''); }}>
                {eligibleStudents.map((student) => <option key={student.id} value={student.id}>{student.name} — {student.section}</option>)}
              </select>
            </label>
            <label>Enrolled course
              <select value={selectedCourse} onChange={(event) => { setSelectedCourse(event.target.value); setMessage(''); }} disabled={!studentCourses.length}>
                {studentCourses.map((course) => <option key={course} value={course}>{course}</option>)}
              </select>
            </label>
            <label>Result (0–100)
              <input type="number" min="0" max="100" step="0.1" value={score} onChange={(event) => { setScore(event.target.value); setMessage(''); }} required disabled={!selectedCourse} />
            </label>
            <div className={styles.gradePreview}>
              <span>Calculated grade</span>
              <strong>{score === '' ? '—' : getLetterGrade(score)}</strong>
            </div>
            <button type="submit" disabled={!selectedCourse || saving}>
              {saving ? 'Saving…' : currentGrade ? 'Update result' : 'Save result'}
            </button>
          </form>

          <section className={styles.scale}>
            <h2>Grade scale</h2>
            <p>A+ 90–100 · A 85–89.9 · A− 80–84.9 · B+ 75–79.9 · B 70–74.9 · B− 65–69.9 · C+ 60–64.9 · C 55–59.9 · C− 50–54.9 · D 40–49.9 · F below 40</p>
          </section>

          <section className={styles.results}>
            <h2>Results for {selectedStudent.name}</h2>
            {studentCourses.length ? (
              <div className={styles.tableWrap}>
                <table>
                  <thead><tr><th scope="col">Course</th><th scope="col">Result</th><th scope="col">Grade</th><th scope="col">Last updated</th></tr></thead>
                  <tbody>{studentCourses.map((course) => {
                    const grade = grades.find((entry) => entry.course === course);
                    return <tr key={course}><th scope="row">{course}</th><td>{grade ? `${grade.score}%` : '—'}</td><td>{grade?.grade || 'No grade yet'}</td><td>{grade ? formatDate(grade.updatedAt) : '—'}</td></tr>;
                  })}</tbody>
                </table>
              </div>
            ) : <p>This student has no enrolled courses. Enroll them in the Student Dashboard before entering a result.</p>}
          </section>
        </>
      )}
    </section>
  );
}

export default TeacherResults;
