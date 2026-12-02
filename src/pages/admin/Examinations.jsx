import React, { useCallback, useEffect, useState } from 'react';
import { ArrowRight, BookOpenCheck, CalendarDays, ClipboardList, GraduationCap, Plus } from 'lucide-react';
import toast from 'react-hot-toast';
import { createExam, getExams } from '../../api/examApi';
import { getCourses } from '../../api/courseApi';
import { getAllGradeRows } from '../../api/gradeApi';
import Button from '../../components/common/Button';
import Modal from '../../components/common/Modal';
import LoadingSkeleton from '../../components/common/LoadingSkeleton';
import styles from './Examinations.module.css';

const newExam = { name: '', term: 'Term 1', academicYear: String(new Date().getFullYear()), startDate: '', endDate: '', description: '', status: 'Open', courseIds: [] };

function Examinations({ onNavigate, user }) {
  const canManage = !user || user.role === 'admin';
  const [exams, setExams] = useState([]);
  const [courses, setCourses] = useState([]);
  const [gradeRows, setGradeRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [formData, setFormData] = useState(newExam);
  const [saving, setSaving] = useState(false);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const [examRecords, courseRecords, results] = await Promise.all([getExams(), getCourses(), getAllGradeRows()]);
      setExams(examRecords); setCourses(courseRecords); setGradeRows(results); setError('');
    } catch (loadError) { setError(loadError.message || 'Could not load examinations.'); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { refresh(); }, [refresh]);
  const openForm = () => { setFormData({ ...newExam, academicYear: String(new Date().getFullYear()) }); setError(''); setFormOpen(true); };
  const toggleCourse = (id) => setFormData((current) => ({ ...current, courseIds: current.courseIds.includes(id) ? current.courseIds.filter((courseId) => courseId !== id) : [...current.courseIds, id] }));

  const handleSubmit = async (event) => {
    event.preventDefault(); setSaving(true); setError('');
    try {
      await createExam(formData);
      setFormOpen(false); await refresh(); toast.success('Examination created.');
    } catch (saveError) { setError(saveError.message || 'Could not create examination.'); toast.error(saveError.message || 'Could not create examination.'); }
    finally { setSaving(false); }
  };

  const openCount = exams.filter((exam) => exam.status === 'Open').length;

  return (
    <section className={styles.page}>
      <header className={styles.header}><div><span className={styles.eyebrow}>ASSESSMENT CENTER</span><h1>{canManage ? 'Examination Management' : 'Upcoming examinations'}</h1><p>{canManage ? 'Create examinations and organize the subjects included in each assessment.' : 'View scheduled assessments and jump into entering student results.'}</p></div>{canManage && <Button type="button" onClick={openForm}><Plus size={16} /> Create examination</Button>}</header>
      <div className={styles.summaryGrid}><article><span className={styles.summaryIcon}><ClipboardList size={18} /></span><div><small>Total examinations</small><strong>{exams.length}</strong></div></article><article><span className={`${styles.summaryIcon} ${styles.mint}`}><CalendarDays size={18} /></span><div><small>Open for marks</small><strong>{openCount}</strong></div></article><article><span className={`${styles.summaryIcon} ${styles.violet}`}><BookOpenCheck size={18} /></span><div><small>Marks recorded</small><strong>{gradeRows.length}</strong></div></article><article><span className={`${styles.summaryIcon} ${styles.mint}`}><GraduationCap size={18} /></span><div><small>Completed</small><strong>{exams.filter((exam) => exam.status === 'Completed').length}</strong></div></article></div>
      {error && !formOpen && <p className={styles.error} role="alert">{error}</p>}
      {loading ? <LoadingSkeleton label="Loading examinations" variant="cards" count={3} /> : exams.length ? <div className={styles.examGrid}>{exams.map((exam, index) => {
        const markCount = gradeRows.filter((grade) => grade.examId === exam.id).length;
        return <article className={styles.examCard} key={exam.id}>
          <div className={styles.cardTop}><span className={`${styles.examIcon} ${[styles.blue, styles.violet, styles.mint][index % 3]}`}><ClipboardList size={20} /></span><span className={`${styles.status} ${exam.status === 'Open' ? styles.open : styles.completed}`}>{exam.status}</span></div>
          <h2>{exam.name}</h2><p className={styles.term}>{exam.term} · {exam.academicYear}</p>
          <div className={styles.dateLine}><CalendarDays size={14} /><span>{exam.startDate ? `${exam.startDate}${exam.endDate ? ` – ${exam.endDate}` : ''}` : 'Exam dates not set'}</span></div>
          {exam.description && <p className={styles.description}>{exam.description}</p>}
          <div className={styles.subjectBlock}><span>SUBJECTS · {exam.courses.length}</span><div>{exam.courses.slice(0, 4).map((course) => <i key={course.id}>{course.name}</i>)}{exam.courses.length > 4 && <small>+{exam.courses.length - 4}</small>}</div></div>
          <div className={styles.cardFoot}><span><GraduationCap size={14} /> {markCount} marks recorded</span><button type="button" onClick={() => onNavigate('results')} disabled={exam.status === 'Completed'}>{exam.status === 'Completed' ? 'Closed' : canManage ? 'Enter marks' : 'Open results'} <ArrowRight size={14} /></button></div>
        </article>;
      })}</div> : <div className={styles.empty}><ClipboardList size={25} /><strong>No examinations yet</strong><span>Create an examination and select its subjects to start recording marks.</span>{canManage && <Button type="button" onClick={openForm}><Plus size={15} /> Create examination</Button>}</div>}

      {canManage && <Modal isOpen={formOpen} onClose={() => !saving && setFormOpen(false)}>
        <div className={styles.modalHead}><span className={styles.modalIcon}><ClipboardList size={18} /></span><div><h2>Create examination</h2><p>Choose its academic period and subjects.</p></div></div>
        {error && <p className={styles.error} role="alert">{error}</p>}
        <form className={styles.form} onSubmit={handleSubmit}>
          <div className={styles.formGrid}><label>Examination name<input value={formData.name} onChange={(event) => setFormData((current) => ({ ...current, name: event.target.value }))} placeholder="e.g. Term 2 Midterm" required /></label><label>Term<select value={formData.term} onChange={(event) => setFormData((current) => ({ ...current, term: event.target.value }))}><option>Term 1</option><option>Term 2</option><option>Term 3</option><option>Midterm</option><option>Final</option></select></label><label>Academic year<input value={formData.academicYear} onChange={(event) => setFormData((current) => ({ ...current, academicYear: event.target.value }))} required /></label><label>Status<select value={formData.status} onChange={(event) => setFormData((current) => ({ ...current, status: event.target.value }))}><option value="Open">Open for marks</option><option value="Completed">Completed</option></select></label><label>Start date<input type="date" value={formData.startDate} onChange={(event) => setFormData((current) => ({ ...current, startDate: event.target.value }))} /></label><label>End date<input type="date" value={formData.endDate} min={formData.startDate || undefined} onChange={(event) => setFormData((current) => ({ ...current, endDate: event.target.value }))} /></label><label className={styles.fullWidth}>Description<textarea rows="2" value={formData.description} onChange={(event) => setFormData((current) => ({ ...current, description: event.target.value }))} placeholder="Optional notes for this examination" /></label></div>
          <fieldset className={styles.subjectFieldset}><legend>Subjects in this examination <span>{formData.courseIds.length} selected</span></legend><div className={styles.subjectList}>{courses.map((course) => <label key={course.id}><input type="checkbox" checked={formData.courseIds.includes(course.id)} onChange={() => toggleCourse(course.id)} /><span><strong>{course.name}</strong><small>{course.code || 'Subject'}</small></span></label>)}{!courses.length && <p>No courses available. Add courses first.</p>}</div></fieldset>
          <div className={styles.formActions}><button type="button" onClick={() => setFormOpen(false)} disabled={saving}>Cancel</button><Button type="submit" disabled={saving || !formData.courseIds.length}>{saving ? 'Creating…' : 'Create examination'}</Button></div>
        </form>
      </Modal>}
    </section>
  );
}

export default Examinations;
