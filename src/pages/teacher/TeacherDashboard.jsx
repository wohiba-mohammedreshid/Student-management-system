import React, { useEffect, useState } from 'react';
import PerformanceChart from '../../components/charts/PerformanceChart';
import { ArrowRight, BookOpenCheck, CalendarCheck2, CalendarDays, ChevronRight, Clock3, GraduationCap, NotebookPen, UsersRound } from 'lucide-react';
import { getClasses } from '../../api/classApi';
import { getAttendanceHistory } from '../../api/attendanceApi';
import { getExams } from '../../api/examApi';
import { getAllGradeRows } from '../../api/gradeApi';
import { useSchoolOverview } from '../../hooks/useSchoolOverview';
import { formatDate } from '../../utils/dateUtils';
import LoadingSkeleton from '../../components/common/LoadingSkeleton';
import MetricCard from '../../components/common/MetricCard';
import styles from './TeacherDashboard.module.css';

const dateKey = (date) => { const offset = date.getTimezoneOffset(); return new Date(date.getTime() - offset * 60000).toISOString().slice(0, 10); };
const initials = (name = '') => name.split(' ').map((part) => part[0]).slice(0, 2).join('').toUpperCase() || 'S';

function TeacherDashboard({ onNavigate, teacherId }) {
  const { students, teachers, attendance, date, loading, error } = useSchoolOverview();
  const [classes, setClasses] = useState([]); const [exams, setExams] = useState([]); const [gradeRows, setGradeRows] = useState([]); const [attendanceHistory, setAttendanceHistory] = useState([]);
  const [selectedTeacherId, setSelectedTeacherId] = useState('');
  useEffect(() => {
    let current = true;
    Promise.all([getClasses(), getExams(), getAllGradeRows(), getAttendanceHistory(dateKey(new Date(Date.now() - 30 * 86400000)), dateKey(new Date()))])
      .then(([classRows, examRows, marks, records]) => { if (current) { setClasses(classRows); setExams(examRows); setGradeRows(marks); setAttendanceHistory(records); } })
      .catch(() => {});
    return () => { current = false; };
  }, []);

  const activeTeachers = teachers.filter((teacher) => teacher.status === 'Active');
  const selectedTeacher = activeTeachers.find((teacher) => teacher.id === (teacherId || selectedTeacherId)) || activeTeachers[0];
  const assignedSections = selectedTeacher?.sections || [];
  const sectionSet = new Set(assignedSections);
  const teacherClasses = classes.filter((schoolClass) => sectionSet.has(schoolClass.name));
  const activeStudents = students.filter((student) => student.status === 'Active' && sectionSet.has(student.section));
  const studentIds = new Set(activeStudents.map((student) => student.id));
  const presentToday = activeStudents.filter((student) => attendance[student.id] === 'Present').length;
  const absentToday = activeStudents.filter((student) => attendance[student.id] === 'Absent').length;
  const markedToday = activeStudents.filter((student) => Boolean(attendance[student.id])).length;
  const attendanceRate = markedToday ? Math.round((presentToday / markedToday) * 100) : 0;
  const myGrades = gradeRows.filter((row) => studentIds.has(row.studentId));
  const performance = Object.entries(myGrades.reduce((groups, row) => { (groups[row.course] ||= []).push(Number(row.score)); return groups; }, {})).map(([subject, values]) => ({ subject, average: Math.round(values.reduce((sum, value) => sum + value, 0) / values.length), count: values.length }));
  const upcomingExams = exams.filter((exam) => exam.status === 'Open' && (!exam.endDate || exam.endDate >= date)).sort((a, b) => (a.startDate || '9999').localeCompare(b.startDate || '9999')).slice(0, 4);
  const recentAttendance = attendanceHistory.flatMap(({ date: recordDate, statuses }) => Object.entries(statuses).filter(([id]) => studentIds.has(id)).map(([id, status]) => ({ date: recordDate, student: students.find((item) => item.id === id), status }))).filter((row) => row.student).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 6);
  const activities = [
    ...myGrades.map((row) => ({ id: `grade-${row.studentId}-${row.course}-${row.updatedAt}`, date: row.updatedAt, icon: GraduationCap, title: `Result posted for ${row.studentName}`, detail: `${row.course} · ${row.score}% (${row.grade})`, tone: 'violet' })),
    ...recentAttendance.map((row) => ({ id: `attendance-${row.student.id}-${row.date}`, date: row.date, icon: CalendarCheck2, title: `Attendance updated for ${row.student.name}`, detail: `${row.student.section} · ${row.status}`, tone: row.status === 'Absent' ? 'rose' : 'mint' })),
  ].sort((a, b) => String(b.date).localeCompare(String(a.date))).slice(0, 5);

  return <section className={styles.page}>
    <header className={styles.welcome}><div><span className={styles.eyebrow}>TEACHER WORKSPACE</span><h1>Good morning{selectedTeacher ? `, ${selectedTeacher.name.split(' ')[0]}` : ''}! <span>✳</span></h1><p>Here’s your classroom snapshot for today.</p></div><div className={styles.datePill}><CalendarDays size={16} /><span><small>TODAY</small><strong>{formatDate(date)}</strong></span></div></header>
    {error && <p className={styles.error} role="alert">{error}</p>}
    {loading ? <LoadingSkeleton label="Loading teaching dashboard" variant="cards" count={4} /> : !selectedTeacher ? <div className={styles.empty}><UsersRound size={23} /><strong>No active teacher profile</strong><span>An administrator can add a profile and assign your classes.</span></div> : <>
      {!teacherId && activeTeachers.length > 1 && <label className={styles.demoSelect}><span>PREVIEW TEACHER</span><select value={selectedTeacher.id} onChange={(event) => setSelectedTeacherId(event.target.value)}>{activeTeachers.map((teacher) => <option key={teacher.id} value={teacher.id}>{teacher.name}</option>)}</select></label>}
      <section className={styles.hero}><div className={styles.heroCopy}><span className={styles.heroTag}><NotebookPen size={14} /> YOUR TEACHING DAY</span><h2>Make today a great day to learn.</h2><p>Your classes and student progress are ready when you are.</p><div className={styles.heroButtons}><button type="button" onClick={() => onNavigate('attendance')}><CalendarCheck2 size={15} /> Take attendance</button><button type="button" onClick={() => onNavigate('results')}>Enter results <ArrowRight size={15} /></button></div></div><div className={styles.heroArt}><span className={styles.artOrbit} /><span className={styles.artBook}><BookOpenCheck size={38} /></span><span className={styles.artDotOne} /><span className={styles.artDotTwo} /></div></section>

      <div className={styles.stats}><MetricCard label="Assigned classes" value={teacherClasses.length || assignedSections.length} detail={assignedSections.slice(0, 2).join(' · ') || 'No classes assigned'} icon={BookOpenCheck} tone="blue" /><MetricCard label="Total students" value={activeStudents.length} detail="Across your class groups" icon={UsersRound} tone="violet" /><MetricCard label="Today's attendance" value={`${attendanceRate}%`} detail={`${presentToday} present · ${absentToday} absent · ${activeStudents.length - markedToday} to mark`} icon={CalendarCheck2} tone="mint" /><MetricCard label="Upcoming exams" value={upcomingExams.length} detail="Open assessments" icon={Clock3} tone="gold" /></div>

      <div className={styles.mainGrid}><article className={styles.panel}><div className={styles.panelHead}><div><h2>Student performance</h2><p>Average score by subject from your classes</p></div><button type="button" onClick={() => onNavigate('results')}>View results <ChevronRight size={15} /></button></div><div className={styles.chart}>{performance.length ? <PerformanceChart data={performance} xKey="subject" variant="area" /> : <div className={styles.chartEmpty}><GraduationCap size={20} /><span>Results will appear here after marks are entered.</span></div>}</div></article>
        <article className={styles.panel}><div className={styles.panelHead}><div><h2>Upcoming examinations</h2><p>Assessments open for your students</p></div><button type="button" onClick={() => onNavigate('examinations')}>All exams <ChevronRight size={15} /></button></div>{upcomingExams.length ? <div className={styles.examList}>{upcomingExams.map((exam, index) => <div className={styles.examRow} key={exam.id}><span className={`${styles.examIcon} ${[styles.examBlue,styles.examViolet,styles.examMint,styles.examGold][index % 4]}`}><BookOpenCheck size={17} /></span><span className={styles.examInfo}><strong>{exam.name}</strong><small>{exam.term} · {exam.academicYear}</small></span><span className={styles.examDate}>{exam.startDate ? formatDate(exam.startDate) : 'Scheduled'}<small>{exam.courses.length} subjects</small></span></div>)}</div> : <div className={styles.quietEmpty}>No upcoming examinations have been scheduled.</div>}</article></div>

      <div className={styles.bottomGrid}><article className={styles.panel}><div className={styles.panelHead}><div><h2>Recent attendance</h2><p>Latest class register updates</p></div><button type="button" onClick={() => onNavigate('attendance')}>Open register <ChevronRight size={15} /></button></div>{recentAttendance.length ? <div className={styles.attendanceList}>{recentAttendance.map((row, index) => <div className={styles.attendanceRow} key={`${row.student.id}-${row.date}-${index}`}><span className={`${styles.avatar} ${[styles.avatarBlue,styles.avatarMint,styles.avatarViolet][index % 3]}`}>{initials(row.student.name)}</span><span className={styles.person}><strong>{row.student.name}</strong><small>{row.student.section} · {formatDate(row.date)}</small></span><span className={`${styles.badge} ${styles[`status${row.status}`] || ''}`}>{row.status}</span></div>)}</div> : <div className={styles.quietEmpty}>Attendance records will appear here once a register is saved.</div>}</article>
        <article className={styles.panel}><div className={styles.panelHead}><div><h2>Recent activity</h2><p>Latest updates from your classes</p></div><span className={styles.liveTag}><i /> Live overview</span></div>{activities.length ? <div className={styles.activityList}>{activities.map((activity) => { const Icon = activity.icon; return <div className={styles.activityRow} key={activity.id}><span className={`${styles.activityIcon} ${styles[activity.tone]}`}><Icon size={15} /></span><span><strong>{activity.title}</strong><small>{activity.detail}</small></span><time>{formatDate(String(activity.date).slice(0, 10))}</time></div>; })}</div> : <div className={styles.quietEmpty}>Classroom activity will show up here.</div>}</article></div>

      <article className={styles.classPanel}><div className={styles.panelHead}><div><h2>My classes</h2><p>Your assigned classrooms and current rosters</p></div><button type="button" onClick={() => onNavigate('teacherClasses')}>View all classes <ChevronRight size={15} /></button></div>{teacherClasses.length ? <div className={styles.classCards}>{teacherClasses.slice(0, 4).map((schoolClass, index) => { const classStudents = activeStudents.filter((student) => student.section === schoolClass.name); return <div className={styles.classCard} key={schoolClass.id}><span className={`${styles.classMark} ${[styles.classBlue,styles.classViolet,styles.classMint,styles.classGold][index % 4]}`}><BookOpenCheck size={18} /></span><div><strong>{schoolClass.name}</strong><small>{schoolClass.grade || 'Class group'}{schoolClass.room ? ` · ${schoolClass.room}` : ''}</small></div><span className={styles.classCount}>{classStudents.length} students</span><button type="button" aria-label={`View ${schoolClass.name}`} onClick={() => onNavigate('teacherClasses')}><ArrowRight size={15} /></button></div>; })}</div> : <div className={styles.quietEmpty}>No classes are assigned to this teacher profile yet.</div>}</article>
    </>}
  </section>;
}

export default TeacherDashboard;
