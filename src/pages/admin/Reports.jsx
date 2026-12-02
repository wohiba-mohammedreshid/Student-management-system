import React, { useEffect, useMemo, useState } from 'react';
import PerformanceChart from '../../components/charts/PerformanceChart';
import { CalendarDays, Download, FileSpreadsheet, FileText, GraduationCap, UsersRound } from 'lucide-react';
import { getAttendanceHistory } from '../../api/attendanceApi';
import { getAllGradeRows } from '../../api/gradeApi';
import { getExams } from '../../api/examApi';
import { useSchoolOverview } from '../../hooks/useSchoolOverview';
import Button from '../../components/common/Button';
import styles from './Reports.module.css';

const today = new Date().toISOString().slice(0, 10);
const monthAgo = new Date(Date.now() - 29 * 86400000).toISOString().slice(0, 10);
const tabs = [['students', 'Student report'], ['attendance', 'Attendance report'], ['performance', 'Academic performance']];

function csvCell(value) { return `"${String(value ?? '').replace(/"/g, '""')}"`; }
function downloadRows(filename, headers, rows) {
  const content = [headers, ...rows].map((row) => row.map(csvCell).join(',')).join('\r\n');
  const blob = new Blob(['\uFEFF', content], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob); const anchor = document.createElement('a');
  anchor.href = url; anchor.download = filename; anchor.click(); URL.revokeObjectURL(url);
}
const prettyDate = (date) => date ? new Date(`${date}T00:00:00`).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }) : '—';

function Analytics() {
  const { students, loading: studentsLoading } = useSchoolOverview();
  const [tab, setTab] = useState('students'); const [grades, setGrades] = useState([]); const [exams, setExams] = useState([]);
  const [history, setHistory] = useState([]); const [fromDate, setFromDate] = useState(monthAgo); const [toDate, setToDate] = useState(today); const [examId, setExamId] = useState('all');
  useEffect(() => { Promise.all([getAllGradeRows(), getExams()]).then(([results, records]) => { setGrades(results); setExams(records); }).catch(() => {}); }, []);
  useEffect(() => { getAttendanceHistory(fromDate, toDate).then(setHistory).catch(() => setHistory([])); }, [fromDate, toDate]);

  const filteredGrades = useMemo(() => examId === 'all' ? grades : grades.filter((row) => row.examId === examId), [grades, examId]);
  const studentsWithStats = useMemo(() => students.map((student) => {
    const records = filteredGrades.filter((row) => row.studentId === student.id);
    return { ...student, average: records.length ? records.reduce((total, row) => total + Number(row.score), 0) / records.length : null, markCount: records.length };
  }), [students, filteredGrades]);
  const courseData = useMemo(() => Object.entries(filteredGrades.reduce((groups, row) => { const key = row.course || 'Other'; (groups[key] ||= []).push(Number(row.score)); return groups; }, {})).map(([course, scores]) => ({ course, average: Math.round(scores.reduce((sum, score) => sum + score, 0) / scores.length), entries: scores.length })).sort((a, b) => b.average - a.average), [filteredGrades]);
  const attendanceRows = useMemo(() => history.map(({ date, statuses }) => { const counts = Object.values(statuses).reduce((sum, status) => { const key = String(status).toLowerCase(); if (key.includes('present')) sum.present += 1; else if (key.includes('late')) sum.late += 1; else if (key.includes('absent')) sum.absent += 1; return sum; }, { present: 0, absent: 0, late: 0 }); return { date, ...counts, recorded: Object.keys(statuses).length }; }), [history]);

  const exportExcel = () => {
    if (tab === 'students') downloadRows('student-report.csv', ['Student', 'Email', 'Class', 'Status', 'Courses', 'Average', 'Marks'], studentsWithStats.map((row) => [row.name, row.email, row.section, row.status, (row.courses || []).join('; '), row.average == null ? '' : row.average.toFixed(1), row.markCount]));
    else if (tab === 'attendance') downloadRows('attendance-report.csv', ['Date', 'Present', 'Absent', 'Late', 'Students recorded'], attendanceRows.map((row) => [row.date, row.present, row.absent, row.late, row.recorded]));
    else downloadRows('academic-performance.csv', ['Examination', 'Subject', 'Average score', 'Marks'], filteredGrades.map((row) => [row.examName, row.course, row.score, row.grade]));
  };
  const exportPdf = () => window.print();

  return <section className={styles.page}>
    <header className={styles.header}><div><span className={styles.eyebrow}>INSTITUTION INSIGHTS</span><h1>Reports &amp; analytics</h1><p>Clear, practical snapshots of student records, attendance and academic outcomes.</p></div><div className={styles.actions}><Button variant="secondary" type="button" onClick={exportPdf}><FileText size={16} /> Print / Save as PDF</Button><Button type="button" onClick={exportExcel}><FileSpreadsheet size={16} /> Download CSV</Button></div></header>
    <div className={styles.tabs} role="tablist" aria-label="Report category">{tabs.map(([key, label]) => <button type="button" role="tab" aria-selected={tab === key} className={tab === key ? styles.activeTab : ''} key={key} onClick={() => setTab(key)}>{label}</button>)}</div>
    <div className={styles.reportHeading}><div><span className={styles.reportIcon}>{tab === 'students' ? <UsersRound size={18} /> : tab === 'attendance' ? <CalendarDays size={18} /> : <GraduationCap size={18} />}</span><div><h2>{tabs.find(([key]) => key === tab)?.[1]}</h2><p>{tab === 'students' ? 'Enrollment and subject results for each student.' : tab === 'attendance' ? 'Daily attendance activity across the selected date range.' : 'Average scores by subject and individual recorded marks.'}</p></div></div><span className={styles.updated}><Download size={14} /> Export reflects this view</span></div>
    {tab === 'students' && <div className={styles.panel}><div className={styles.panelTop}><div><h3>Student records</h3><p>{students.length} students · {filteredGrades.length} marks in selected scope</p></div><span className={styles.filterLabel}>Result set<select aria-label="Result set" value={examId} onChange={(event) => setExamId(event.target.value)}><option value="all">All examinations</option>{exams.map((exam) => <option key={exam.id} value={exam.id}>{exam.name}</option>)}</select></span></div><div className={styles.tableWrap}><table><thead><tr><th>Student</th><th>Class</th><th>Status</th><th>Courses</th><th>Average</th><th>Marks</th></tr></thead><tbody>{studentsWithStats.map((student) => <tr key={student.id}><td><strong>{student.name}</strong><small>{student.email}</small></td><td>{student.section || '—'}</td><td><span className={styles.studentStatus}>{student.status || 'Active'}</span></td><td>{(student.courses || []).length}</td><td>{student.average == null ? '—' : `${student.average.toFixed(1)}%`}</td><td>{student.markCount}</td></tr>)}{!studentsLoading && !studentsWithStats.length && <tr><td colSpan="6" className={styles.empty}>No student records available.</td></tr>}</tbody></table></div></div>}
    {tab === 'attendance' && <div className={styles.panel}><div className={styles.panelTop}><div><h3>Daily attendance</h3><p>Attendance saved for each date in this period.</p></div><div className={styles.dateFilters}><label>From<input type="date" value={fromDate} max={toDate} onChange={(event) => setFromDate(event.target.value)} /></label><label>To<input type="date" value={toDate} min={fromDate} onChange={(event) => setToDate(event.target.value)} /></label></div></div><div className={styles.tableWrap}><table><thead><tr><th>Date</th><th>Present</th><th>Absent</th><th>Late</th><th>Students recorded</th></tr></thead><tbody>{attendanceRows.map((row) => <tr key={row.date}><td><strong>{prettyDate(row.date)}</strong></td><td><span className={styles.present}>{row.present}</span></td><td><span className={styles.absent}>{row.absent}</span></td><td><span className={styles.late}>{row.late}</span></td><td>{row.recorded}</td></tr>)}{!attendanceRows.length && <tr><td colSpan="5" className={styles.empty}>No attendance has been recorded in this date range.</td></tr>}</tbody></table></div></div>}
    {tab === 'performance' && <><div className={styles.panel}><div className={styles.panelTop}><div><h3>Subject averages</h3><p>Average score and number of marks recorded per subject.</p></div><span className={styles.filterLabel}>Examination<select aria-label="Examination" value={examId} onChange={(event) => setExamId(event.target.value)}><option value="all">All examinations</option>{exams.map((exam) => <option key={exam.id} value={exam.id}>{exam.name}</option>)}</select></span></div><div className={styles.chartWrap}>{courseData.length ? <PerformanceChart data={courseData} xKey="course" /> : <div className={styles.emptyChart}>Marks will appear here once teachers record examination results.</div>}</div><div className={styles.tableWrap}><table><thead><tr><th>Subject</th><th>Average score</th><th>Recorded marks</th></tr></thead><tbody>{courseData.map((row) => <tr key={row.course}><td><strong>{row.course}</strong></td><td>{row.average}%</td><td>{row.entries}</td></tr>)}</tbody></table></div></div><div className={styles.panel}><div className={styles.panelTop}><div><h3>Student marks</h3><p>Grade calculation follows the school’s configured percentage scale.</p></div></div><div className={styles.tableWrap}><table><thead><tr><th>Student</th><th>Examination</th><th>Subject</th><th>Score</th><th>Grade</th></tr></thead><tbody>{filteredGrades.map((row, index) => <tr key={`${row.studentId}-${row.course}-${row.examId || 'legacy'}-${index}`}><td><strong>{row.studentName}</strong></td><td>{row.examName || 'General result'}</td><td>{row.course}</td><td>{Number(row.score).toFixed(1)}%</td><td><span className={styles.gradeBadge}>{row.grade}</span></td></tr>)}{!filteredGrades.length && <tr><td colSpan="5" className={styles.empty}>No marks match this examination.</td></tr>}</tbody></table></div></div></>}
  </section>;
}

export default Analytics;
