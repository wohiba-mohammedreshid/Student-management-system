import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { DoorOpen, Eye, GraduationCap, Pencil, Plus, School, Trash2, UserRound, UsersRound } from 'lucide-react';
import toast from 'react-hot-toast';
import { createClass, deleteClass, getClasses, updateClass } from '../../api/classApi';
import { getStudents } from '../../api/studentApi';
import { getTeachers } from '../../api/teacherApi';
import { getCourses } from '../../api/courseApi';
import Button from '../../components/common/Button';
import Modal from '../../components/common/Modal';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import LoadingSkeleton from '../../components/common/LoadingSkeleton';
import styles from './Classes.module.css';

const blankClass = { name: '', grade: '', room: '', teacherIds: [], studentIds: [], courseIds: [] };

function Classes() {
  const [classes, setClasses] = useState([]);
  const [students, setStudents] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [detailClass, setDetailClass] = useState(null);
  const [editingClass, setEditingClass] = useState(null);
  const [formData, setFormData] = useState(blankClass);
  const [saving, setSaving] = useState(false);
  const [query, setQuery] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const [classRecords, studentResult, teacherRecords, courseRecords] = await Promise.all([getClasses(), getStudents(1, 10000), getTeachers(), getCourses()]);
      setClasses(classRecords);
      setStudents(studentResult.data);
      setTeachers(teacherRecords);
      setCourses(courseRecords);
      setError('');
    } catch (loadError) {
      setError(loadError.message || 'Could not load class records.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { refresh(); }, [refresh]);

  const filteredClasses = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return normalizedQuery ? classes.filter((schoolClass) => `${schoolClass.name} ${schoolClass.grade} ${schoolClass.room}`.toLowerCase().includes(normalizedQuery)) : classes;
  }, [classes, query]);
  const assignedStudentCount = classes.reduce((total, schoolClass) => total + schoolClass.studentIds.length, 0);
  const assignedTeacherCount = new Set(classes.flatMap((schoolClass) => schoolClass.teacherIds)).size;
  const unassignedStudentCount = students.filter((student) => student.status === 'Active' && !classes.some((schoolClass) => schoolClass.name === student.section)).length;

  const openCreateForm = () => { setEditingClass(null); setFormData({ ...blankClass }); setError(''); setFormOpen(true); };
  const openEditForm = (schoolClass) => {
    setEditingClass(schoolClass);
    setFormData({ name: schoolClass.name, grade: schoolClass.grade || '', room: schoolClass.room || '', teacherIds: [...schoolClass.teacherIds], studentIds: [...schoolClass.studentIds], courseIds: [...(schoolClass.courseIds || [])] });
    setError(''); setFormOpen(true);
  };
  const toggleAssignment = (field, id) => setFormData((current) => ({ ...current, [field]: current[field].includes(id) ? current[field].filter((value) => value !== id) : [...current[field], id] }));

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSaving(true); setError('');
    try {
      if (editingClass) await updateClass(editingClass.id, formData);
      else await createClass(formData);
      setFormOpen(false);
      await refresh();
      toast.success(editingClass ? 'Class details updated.' : 'Class created.');
    } catch (saveError) {
      setError(saveError.message || 'Could not save class.');
      toast.error(saveError.message || 'Could not save class.');
    } finally { setSaving(false); }
  };

  const handleDelete = (schoolClass) => setDeleteTarget(schoolClass);
  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteClass(deleteTarget.id);
      if (detailClass?.id === deleteTarget.id) setDetailClass(null);
      await refresh();
      setDeleteTarget(null);
      toast.success('Class deleted.');
    } catch (deleteError) {
      setError(deleteError.message || 'Could not delete class.');
      toast.error(deleteError.message || 'Could not delete class.');
    } finally { setDeleting(false); }
  };

  const viewDetails = (schoolClass) => setDetailClass(schoolClass);
  const getTeacher = (id) => teachers.find((teacher) => teacher.id === id);
  const getStudent = (id) => students.find((student) => student.id === id);

  return (
    <section className={styles.page}>
      <header className={styles.header}>
        <div><span className={styles.eyebrow}>ACADEMIC ORGANIZATION</span><h1>Class Management</h1><p>Create classes, organize rosters, and assign teachers.</p></div>
        <Button type="button" onClick={openCreateForm}><Plus size={16} /> Create class</Button>
      </header>

      <div className={styles.summaryGrid}>
        <article className={styles.summaryCard}><span className={`${styles.summaryIcon} ${styles.blue}`}><School size={18} /></span><div><small>Total classes</small><strong>{classes.length}</strong></div></article>
        <article className={styles.summaryCard}><span className={`${styles.summaryIcon} ${styles.violet}`}><UsersRound size={18} /></span><div><small>Students assigned</small><strong>{assignedStudentCount}</strong></div></article>
        <article className={styles.summaryCard}><span className={`${styles.summaryIcon} ${styles.mint}`}><GraduationCap size={18} /></span><div><small>Teachers assigned</small><strong>{assignedTeacherCount}</strong></div></article>
        <article className={styles.summaryCard}><span className={`${styles.summaryIcon} ${styles.amber}`}><UserRound size={18} /></span><div><small>Active students unassigned</small><strong>{unassignedStudentCount}</strong></div></article>
      </div>

      <div className={styles.toolbar}><div><h2>Your classes</h2><p>{classes.length} class groups in your institution</p></div><label className={styles.search}><span className="sr-only">Search classes</span><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search classes..." /><span aria-hidden="true">⌕</span></label></div>
      {error && !formOpen && <p className={styles.error} role="alert">{error}</p>}
      {loading ? <LoadingSkeleton label="Loading class records" variant="cards" count={3} /> : filteredClasses.length ? (
        <div className={styles.classGrid}>
          {filteredClasses.map((schoolClass, index) => {
            const assignedTeachers = schoolClass.teacherIds.map(getTeacher).filter(Boolean);
            const assignedStudents = schoolClass.studentIds.map(getStudent).filter(Boolean);
            return <article className={styles.classCard} key={schoolClass.id}>
              <div className={styles.cardTop}><span className={`${styles.classIcon} ${[styles.classBlue, styles.classViolet, styles.classMint, styles.classAmber][index % 4]}`}><School size={20} /></span><div className={styles.cardActions}><button type="button" aria-label={`View ${schoolClass.name} details`} title="View details" onClick={() => viewDetails(schoolClass)}><Eye size={15} /></button><button type="button" aria-label={`Edit ${schoolClass.name}`} title="Edit class" onClick={() => openEditForm(schoolClass)}><Pencil size={15} /></button><button type="button" aria-label={`Delete ${schoolClass.name}`} title="Delete class" onClick={() => handleDelete(schoolClass)}><Trash2 size={15} /></button></div></div>
              <button className={styles.classTitle} type="button" onClick={() => viewDetails(schoolClass)}>{schoolClass.name}</button>
              <p className={styles.classSubtitle}>{schoolClass.grade || 'Grade not set'}{schoolClass.room ? ` · ${schoolClass.room}` : ''}</p>
              <div className={styles.classStats}><span><UsersRound size={14} /> {assignedStudents.length} students</span><span><GraduationCap size={14} /> {assignedTeachers.length} teachers</span><span><School size={14} /> {schoolClass.courseIds?.length || 0} courses</span></div>
              <div className={styles.teacherAvatars}>{assignedTeachers.length ? assignedTeachers.slice(0, 3).map((teacher) => <span key={teacher.id} title={teacher.name}>{teacher.name.split(' ').map((part) => part[0]).slice(0, 2).join('').toUpperCase()}</span>) : <small>No teachers assigned</small>}{assignedTeachers.length > 3 && <small>+{assignedTeachers.length - 3} more</small>}</div>
              <button className={styles.detailsLink} type="button" onClick={() => viewDetails(schoolClass)}>Class details <span>→</span></button>
            </article>;
          })}
        </div>
      ) : <div className={styles.empty}><School size={25} /><strong>{query ? 'No matching classes' : 'No classes yet'}</strong><span>{query ? 'Try a different search.' : 'Create your first class to begin assigning teachers and students.'}</span>{!query && <Button type="button" onClick={openCreateForm}><Plus size={15} /> Create class</Button>}</div>}

      <Modal isOpen={formOpen} onClose={() => !saving && setFormOpen(false)}>
        <div className={styles.modalHead}><span className={styles.modalIcon}><School size={18} /></span><div><h2>{editingClass ? 'Edit class' : 'Create a class'}</h2><p>Set class details and assign its teaching team and student roster.</p></div></div>
        {error && <p className={styles.error} role="alert">{error}</p>}
        <form className={styles.form} onSubmit={handleSubmit}>
          <div className={styles.formGrid}><label>Class name<input value={formData.name} onChange={(event) => setFormData((current) => ({ ...current, name: event.target.value }))} placeholder="e.g. Section D" required /></label><label>Grade or year<input value={formData.grade} onChange={(event) => setFormData((current) => ({ ...current, grade: event.target.value }))} placeholder="e.g. Grade 10" /></label><label className={styles.fullWidth}>Room<input value={formData.room} onChange={(event) => setFormData((current) => ({ ...current, room: event.target.value }))} placeholder="e.g. Room 204" /></label></div>
          <fieldset className={styles.assignmentFieldset}><legend><GraduationCap size={15} /> Assign teachers <span>{formData.teacherIds.length} selected</span></legend><div className={styles.assignmentList}>{teachers.map((teacher) => <label className={styles.assignmentOption} key={teacher.id}><input type="checkbox" checked={formData.teacherIds.includes(teacher.id)} onChange={() => toggleAssignment('teacherIds', teacher.id)} /><span className={styles.optionAvatar}>{teacher.name.split(' ').map((part) => part[0]).slice(0, 2).join('').toUpperCase()}</span><span><strong>{teacher.name}</strong><small>{teacher.subjects?.join(', ') || 'No subjects listed'}</small></span><i>{teacher.status}</i></label>)}{!teachers.length && <p className={styles.listEmpty}>Add a teacher profile before assigning a teaching team.</p>}</div></fieldset>
          <fieldset className={styles.assignmentFieldset}><legend><UsersRound size={15} /> Assign students <span>{formData.studentIds.length} selected</span></legend><p className={styles.assignmentHint}>Students assigned here will move from their current class.</p><div className={styles.assignmentList}>{students.map((student) => <label className={styles.assignmentOption} key={student.id}><input type="checkbox" checked={formData.studentIds.includes(student.id)} onChange={() => toggleAssignment('studentIds', student.id)} /><span className={styles.optionAvatar}>{student.name.split(' ').map((part) => part[0]).slice(0, 2).join('').toUpperCase()}</span><span><strong>{student.name}</strong><small>{student.email}</small></span><i>{student.section || 'Unassigned'}</i></label>)}{!students.length && <p className={styles.listEmpty}>No students are available to assign.</p>}</div></fieldset>
          <div className={styles.formActions}><button type="button" onClick={() => setFormOpen(false)} disabled={saving}>Cancel</button><Button type="submit" disabled={saving}>{saving ? 'Saving…' : editingClass ? 'Save changes' : 'Create class'}</Button></div>
        </form>
      </Modal>

      <Modal isOpen={Boolean(detailClass)} onClose={() => setDetailClass(null)}>
        {detailClass && <div className={styles.detailPanel}><div className={styles.detailHero}><span className={styles.classIcon}><School size={21} /></span><div><span className={styles.eyebrow}>CLASS PROFILE</span><h2>{detailClass.name}</h2><p>{detailClass.grade || 'Grade not set'}{detailClass.room ? ` · ${detailClass.room}` : ''}</p></div><button type="button" onClick={() => { setDetailClass(null); openEditForm(detailClass); }}><Pencil size={14} /> Edit</button></div>
          <div className={styles.detailSummary}><span><UsersRound size={16} /><strong>{detailClass.studentIds.length}</strong><small>students</small></span><span><GraduationCap size={16} /><strong>{detailClass.teacherIds.length}</strong><small>teachers</small></span><span><DoorOpen size={16} /><strong>{detailClass.room || '—'}</strong><small>classroom</small></span></div>
          <section className={styles.detailSection}><h3><School size={15} /> Courses</h3>{detailClass.courseIds?.length ? <div className={styles.detailCourses}>{detailClass.courseIds.map((id) => courses.find((course) => course.id === id)).filter(Boolean).map((course) => <span key={course.id}>{course.name}</span>)}</div> : <p className={styles.listEmpty}>No courses are assigned to this class.</p>}</section>
          <section className={styles.detailSection}><h3><GraduationCap size={15} /> Teaching team</h3>{detailClass.teacherIds.length ? <div className={styles.memberList}>{detailClass.teacherIds.map(getTeacher).filter(Boolean).map((teacher) => <div className={styles.memberRow} key={teacher.id}><span className={styles.optionAvatar}>{teacher.name.split(' ').map((part) => part[0]).slice(0, 2).join('').toUpperCase()}</span><span><strong>{teacher.name}</strong><small>{teacher.subjects?.join(', ') || 'No subjects listed'}</small></span></div>)}</div> : <p className={styles.listEmpty}>No teachers are assigned to this class.</p>}</section>
          <section className={styles.detailSection}><h3><UsersRound size={15} /> Student roster</h3>{detailClass.studentIds.length ? <div className={styles.memberList}>{detailClass.studentIds.map(getStudent).filter(Boolean).map((student) => <div className={styles.memberRow} key={student.id}><span className={styles.optionAvatar}>{student.name.split(' ').map((part) => part[0]).slice(0, 2).join('').toUpperCase()}</span><span><strong>{student.name}</strong><small>{student.email}</small></span><i>{student.status}</i></div>)}</div> : <p className={styles.listEmpty}>No students are assigned to this class.</p>}</section>
        </div>}
      </Modal>
      <ConfirmDialog isOpen={Boolean(deleteTarget)} title={`Delete ${deleteTarget?.name || 'class'}?`} message={deleteTarget?.studentIds.length ? `${deleteTarget.studentIds.length} students will become unassigned and teacher assignments will be cleared.` : 'This class will be removed from your institution.'} confirmLabel="Delete class" busy={deleting} onClose={() => !deleting && setDeleteTarget(null)} onConfirm={confirmDelete} />
    </section>
  );
}

export default Classes;
