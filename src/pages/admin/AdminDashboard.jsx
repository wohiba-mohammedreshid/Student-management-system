import React from 'react';
import { ArrowRight, ChartNoAxesCombined, GraduationCap, School, Sparkles, UsersRound } from 'lucide-react';
import { AttendanceChart, EnrollmentChart } from '../../components/charts';
import { useSchoolOverview } from '../../hooks/useSchoolOverview';
import { formatDate } from '../../utils/dateUtils';
import LoadingSkeleton from '../../components/common/LoadingSkeleton';
import styles from '../Dashboards.module.css';

function AdminDashboard({ onNavigate }) {
  const { students, teachers, classes, attendance, date, loading, error } = useSchoolOverview();
  const activeStudents = students.filter((student) => student.status === 'Active');
  const marked = activeStudents.filter((student) => attendance[student.id]).length;
  const present = activeStudents.filter((student) => attendance[student.id] === 'Present').length;
  const late = activeStudents.filter((student) => attendance[student.id] === 'Late').length;
  const absent = activeStudents.filter((student) => attendance[student.id] === 'Absent').length;
  const pending = Math.max(activeStudents.length - marked, 0);
  const completion = activeStudents.length ? Math.round((marked / activeStudents.length) * 100) : 0;
  const attendanceRate = activeStudents.length ? `${((present + late) / activeStudents.length * 100).toFixed(1)}%` : '0%';
  const metricCards = [
    { label: 'Total Students', value: students.length.toLocaleString(), icon: UsersRound, note: `${activeStudents.length} active students`, theme: 'blueStat' },
    { label: 'Total Teachers', value: teachers.length.toLocaleString(), icon: GraduationCap, note: `${teachers.filter((teacher) => teacher.status === 'Active').length} active teachers`, theme: 'purpleStat' },
    { label: 'Total Classes', value: classes.length.toLocaleString(), icon: School, note: 'Class groups in this demo', theme: 'mintStat' },
    { label: "Today's Attendance", value: attendanceRate, icon: ChartNoAxesCombined, note: `${present + late} present or late of ${activeStudents.length} active`, theme: 'amberStat' },
  ];
  const sectionCounts = classes.map((schoolClass) => ({ section: schoolClass.name, count: students.filter((student) => student.section === schoolClass.name).length }));
  const attendanceData = activeStudents.length
    ? [{ name: 'Present', value: present, color: '#16A34A' }, { name: 'Late', value: late, color: '#0EA5E9' }, { name: 'Absent', value: absent, color: '#DC2626' }, { name: 'Not marked', value: pending, color: '#F59E0B' }]
    : [{ name: 'No students', value: 1, color: '#E5E7EB' }];
  const chartColors = ['#2563EB', '#7C3AED', '#0EA5E9', '#F59E0B'];

  return (
    <section className={styles.page}>
      <header className={styles.adminWelcome}>
        <div className={styles.bannerOrb} aria-hidden="true"><i /><i /><i /></div>
        <div className={styles.adminWelcomeCopy}>
          <span className={styles.bannerEyebrow}><Sparkles size={13} /> INSTITUTION OVERVIEW</span>
          <h1>Good Morning,<br />Administrator! <span>✦</span></h1>
          <p>Here's what's happening in your institution today.</p>
          <span className={styles.bannerLive}><i /> Live institution snapshot</span>
        </div>
        <div className={styles.bannerSide}><span className={styles.bannerDateLabel}>{new Date(`${date}T12:00:00`).toLocaleDateString(undefined, { weekday: 'long' })}</span><strong>{formatDate(date)}</strong><button className={styles.bannerAction} type="button" onClick={() => onNavigate('students')}>Add a student <ArrowRight size={15} /></button></div>
      </header>
      {error && <p className={styles.error} role="alert">{error}</p>}
      {loading ? <LoadingSkeleton label="Loading institution overview" variant="cards" count={4} /> : (
        <>
          <div className={`${styles.stats} ${styles.adminStats}`}>
            {metricCards.map(({ label, value, icon: Icon, note, theme }) => <article className={`${styles.stat} ${styles.metricCard} ${styles[theme]}`} key={label}><div className={styles.statTop}><span className={styles.statIcon}><Icon size={19} strokeWidth={1.8} /></span><span className={styles.metricDelta}>Demo data</span></div><span className={styles.statLabel}>{label}</span><div className={styles.statValue}>{value}</div><div className={styles.statFoot}><span className={styles.metricFootDot} /> {note}</div></article>)}
          </div>

          <div className={styles.contentGrid}>
            <article className={styles.panel}>
              <div className={styles.panelHeading}><div><h2>Attendance overview</h2><p>Daily check-in progress for active students</p></div><button type="button" className={styles.moreButton} onClick={() => onNavigate('attendance')}>View attendance <span>↗</span></button></div>
              <div className={styles.attendanceBody}>
                <div className={styles.donutWrap}><div className={styles.donutChart}><AttendanceChart data={attendanceData} /><div className={styles.donutCenter}><strong>{completion}<small>%</small></strong><span>marked</span></div></div><span className={styles.donutCaption}>of active students</span></div>
                <div className={styles.legendList}><div className={styles.legendRow}><span className={`${styles.legendDot} ${styles.presentDot}`} /><span>Present</span><strong>{present}</strong></div><div className={styles.legendRow}><span className={`${styles.legendDot} ${styles.lateDot}`} /><span>Late</span><strong>{late}</strong></div><div className={styles.legendRow}><span className={`${styles.legendDot} ${styles.absentDot}`} /><span>Absent</span><strong>{absent}</strong></div><div className={styles.legendRow}><span className={`${styles.legendDot} ${styles.pendingDot}`} /><span>Not marked</span><strong>{pending}</strong></div><div className={styles.legendNote}>Attendance is recorded for {formatDate(date)}.</div></div>
              </div>
            </article>
            <article className={styles.panel}>
              <div className={styles.panelHeading}><div><h2>Students by section</h2><p>How your student community is distributed</p></div><span className={styles.panelBadge}>{students.length} total</span></div>
              <div className={styles.sectionChart}><EnrollmentChart data={sectionCounts} colors={chartColors} /></div>
              <button type="button" className={styles.panelLink} onClick={() => onNavigate('students')}>Explore student records <span>→</span></button>
            </article>
          </div>

          <div className={styles.bottomGrid}>
            <article className={styles.panel}><div className={styles.panelHeading}><div><h2>Recently enrolled</h2><p>Your latest student records</p></div><button type="button" className={styles.moreButton} onClick={() => onNavigate('students')}>All students <span>↗</span></button></div>
              {students.length ? <div className={styles.studentList}>{students.slice(0, 4).map((student, index) => <div className={styles.studentRow} key={student.id}><span className={`${styles.studentAvatar} ${[styles.avatarBlue, styles.avatarMint, styles.avatarPink, styles.avatarGold][index % 4]}`}>{(student.name || 'S').split(' ').map((part) => part[0]).slice(0, 2).join('').toUpperCase()}</span><div className={styles.studentIdentity}><strong>{student.name}</strong><span>{student.email}</span></div><span className={styles.studentSection}>{student.section || 'Unassigned'}</span><span className={`${styles.statusPill} ${student.status === 'Active' ? styles.statusActive : styles.statusOther}`}><i />{student.status}</span></div>)}</div> : <p className={styles.emptyState}>No student records yet. Add a student to get started.</p>}
            </article>
            <article className={`${styles.panel} ${styles.quickPanel}`}><div className={styles.panelHeading}><div><h2>Quick actions</h2><p>Jump back into your daily tasks</p></div></div><div className={styles.quickActions}><button type="button" onClick={() => onNavigate('students')}><span className={styles.quickIconBlue}>＋</span><span><strong>Manage students</strong><small>Add, update, or find a student</small></span><b>→</b></button><button type="button" onClick={() => onNavigate('teachers')}><span className={styles.quickIconMint}>♧</span><span><strong>Manage teachers</strong><small>View your teaching staff</small></span><b>→</b></button><button type="button" onClick={() => onNavigate('attendance')}><span className={styles.quickIconGold}>◷</span><span><strong>Take attendance</strong><small>Update today’s classroom roll</small></span><b>→</b></button></div></article>
          </div>
        </>
      )}
    </section>
  );
}

export default AdminDashboard;
