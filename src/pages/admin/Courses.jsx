import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { BookOpenCheck, Eye, GraduationCap, Pencil, Plus, School } from 'lucide-react';
import toast from 'react-hot-toast';
import { createCourse, getCourses, updateCourse } from '../../api/courseApi';
import { getClasses } from '../../api/classApi';
import Button from '../../components/common/Button';
import Modal from '../../components/common/Modal';
import LoadingSkeleton from '../../components/common/LoadingSkeleton';
import styles from './Courses.module.css';

const emptyCourse = { name: '', code: '', description: '', classIds: [] };

function Courses() {
  const [courses, setCourses] = useState([]);
  const [classes, setClasses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [detailCourse, setDetailCourse] = useState(null);
  const [editingCourse, setEditingCourse] = useState(null);
  const [formData, setFormData] = useState(emptyCourse);
  const [saving, setSaving] = useState(false);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const [courseRecords, classRecords] = await Promise.all([getCourses(), getClasses()]);
      setCourses(courseRecords);
      setClasses(classRecords);
      setError('');
    } catch (loadError) { setError(loadError.message || 'Could not load courses.'); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { refresh(); }, [refresh]);
  const visibleCourses = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return normalizedQuery ? courses.filter((course) => `${course.name} ${course.code} ${course.description}`.toLowerCase().includes(normalizedQuery)) : courses;
  }, [courses, query]);
  const classAssignmentCount = courses.reduce((total, course) => total + course.classIds.length, 0);

  const openCreate = () => { setEditingCourse(null); setFormData({ ...emptyCourse }); setError(''); setFormOpen(true); };
  const openEdit = (course) => {
    setEditingCourse(course);
    setFormData({ name: course.name, code: course.code || '', description: course.description || '', classIds: [...course.classIds] });
    setError(''); setFormOpen(true);
  };
  const toggleClass = (classId) => setFormData((current) => ({ ...current, classIds: current.classIds.includes(classId) ? current.classIds.filter((id) => id !== classId) : [...current.classIds, classId] }));

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSaving(true); setError('');
    try {
      if (editingCourse) await updateCourse(editingCourse.id, formData);
      else await createCourse(formData);
      setFormOpen(false);
      await refresh();
      toast.success(editingCourse ? 'Course details updated.' : 'Course added to the catalog.');
    } catch (saveError) {
      setError(saveError.message || 'Could not save this course.');
      toast.error(saveError.message || 'Could not save this course.');
    } finally { setSaving(false); }
  };

  return (
    <section className={styles.page}>
      <header className={styles.header}><div><span className={styles.eyebrow}>ACADEMIC CATALOG</span><h1>Course Management</h1><p>Organize subjects and choose which classes can enroll.</p></div><Button type="button" onClick={openCreate}><Plus size={16} /> Add course</Button></header>

      <div className={styles.summaryGrid}><article><span className={styles.summaryIcon}><BookOpenCheck size={18} /></span><div><small>Courses in catalog</small><strong>{courses.length}</strong></div></article><article><span className={`${styles.summaryIcon} ${styles.violet}`}><School size={18} /></span><div><small>Class assignments</small><strong>{classAssignmentCount}</strong></div></article><article><span className={`${styles.summaryIcon} ${styles.mint}`}><GraduationCap size={18} /></span><div><small>Classes available</small><strong>{classes.length}</strong></div></article></div>

      <div className={styles.toolbar}><div><h2>Course catalog</h2><p>Courses are available to students in the assigned classes.</p></div><label className={styles.search}><span className="sr-only">Search courses</span><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search courses..." /><span>⌕</span></label></div>
      {error && !formOpen && <p className={styles.error} role="alert">{error}</p>}
      {loading ? <LoadingSkeleton label="Loading courses" variant="cards" count={4} /> : visibleCourses.length ? <div className={styles.courseGrid}>{visibleCourses.map((course, index) => {
        const assignedClasses = course.classIds.map((classId) => classes.find((schoolClass) => schoolClass.id === classId)).filter(Boolean);
        return <article className={styles.courseCard} key={course.id}>
          <div className={styles.cardTop}><span className={`${styles.courseIcon} ${[styles.blue, styles.violet, styles.mint, styles.amber][index % 4]}`}><BookOpenCheck size={19} /></span><div className={styles.actions}><button type="button" title="Course details" aria-label={`View ${course.name} details`} onClick={() => setDetailCourse(course)}><Eye size={15} /></button><button type="button" title="Edit course" aria-label={`Edit ${course.name}`} onClick={() => openEdit(course)}><Pencil size={15} /></button></div></div>
          <div className={styles.courseIdentity}><h3>{course.name}</h3>{course.code && <span>{course.code}</span>}</div>
          <p className={styles.description}>{course.description || 'Add a course description to share more context with your school community.'}</p>
          <div className={styles.classAssignments}><span>ASSIGNED CLASSES</span><div>{assignedClasses.length ? assignedClasses.slice(0, 3).map((schoolClass) => <i key={schoolClass.id}>{schoolClass.name}</i>) : <small>No classes assigned</small>}{assignedClasses.length > 3 && <small>+{assignedClasses.length - 3} more</small>}</div></div>
          <button className={styles.detailsLink} type="button" onClick={() => setDetailCourse(course)}>Course details <span>→</span></button>
        </article>;
      })}</div> : <div className={styles.empty}><BookOpenCheck size={25} /><strong>{query ? 'No matching courses' : 'No courses yet'}</strong><span>{query ? 'Try another search.' : 'Add a course and assign it to one or more classes.'}</span>{!query && <Button type="button" onClick={openCreate}><Plus size={15} /> Add course</Button>}</div>}

      <Modal isOpen={formOpen} onClose={() => !saving && setFormOpen(false)}>
        <div className={styles.modalHead}><span className={styles.modalIcon}><BookOpenCheck size={18} /></span><div><h2>{editingCourse ? 'Edit course' : 'Add a course'}</h2><p>Course assignments control which classes can take this subject.</p></div></div>
        {error && <p className={styles.error} role="alert">{error}</p>}
        <form className={styles.form} onSubmit={handleSubmit}>
          <div className={styles.formGrid}><label>Course name<input value={formData.name} onChange={(event) => setFormData((current) => ({ ...current, name: event.target.value }))} placeholder="e.g. Environmental Science" required /></label><label>Course code<input value={formData.code} onChange={(event) => setFormData((current) => ({ ...current, code: event.target.value }))} placeholder="e.g. SCI-201" /></label><label className={styles.fullWidth}>Description<textarea rows="3" value={formData.description} onChange={(event) => setFormData((current) => ({ ...current, description: event.target.value }))} placeholder="A short description for teachers and students" /></label></div>
          <fieldset className={styles.classFieldset}><legend>Assign to classes <span>{formData.classIds.length} selected</span></legend><p>Choose at least one class to offer this course.</p><div className={styles.classOptions}>{classes.map((schoolClass) => <label key={schoolClass.id}><input type="checkbox" checked={formData.classIds.includes(schoolClass.id)} onChange={() => toggleClass(schoolClass.id)} /><span><strong>{schoolClass.name}</strong><small>{schoolClass.grade || 'Grade not set'}</small></span><i>{schoolClass.studentIds.length} students</i></label>)}</div></fieldset>
          <div className={styles.formActions}><button type="button" onClick={() => setFormOpen(false)} disabled={saving}>Cancel</button><Button type="submit" disabled={saving || !formData.classIds.length}>{saving ? 'Saving…' : editingCourse ? 'Save changes' : 'Add course'}</Button></div>
        </form>
      </Modal>

      <Modal isOpen={Boolean(detailCourse)} onClose={() => setDetailCourse(null)}>
        {detailCourse && <div className={styles.detailPanel}><div className={styles.detailHeader}><span className={`${styles.courseIcon} ${styles.blue}`}><BookOpenCheck size={20} /></span><div><span className={styles.eyebrow}>COURSE DETAILS</span><h2>{detailCourse.name}</h2><p>{detailCourse.code || 'No course code'}</p></div><button type="button" onClick={() => { setDetailCourse(null); openEdit(detailCourse); }}><Pencil size={14} /> Edit</button></div><p className={styles.detailDescription}>{detailCourse.description || 'No description has been added.'}</p><section><h3>Assigned classes</h3>{detailCourse.classIds.length ? <div className={styles.detailClasses}>{detailCourse.classIds.map((id) => classes.find((schoolClass) => schoolClass.id === id)).filter(Boolean).map((schoolClass) => <article key={schoolClass.id}><School size={16} /><span><strong>{schoolClass.name}</strong><small>{schoolClass.grade || 'Grade not set'} · {schoolClass.studentIds.length} students</small></span></article>)}</div> : <p className={styles.noAssignments}>No classes assigned to this course.</p>}</section></div>}
      </Modal>
    </section>
  );
}

export default Courses;
