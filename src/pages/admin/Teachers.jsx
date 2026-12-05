import React, { useCallback, useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { createTeacher, deleteTeacher, getTeachers, updateTeacher } from '../../api/teacherApi';
import { getClasses } from '../../api/classApi';
import Button from '../../components/common/Button';
import Modal from '../../components/common/Modal';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import LoadingSkeleton from '../../components/common/LoadingSkeleton';
import SearchBar from '../../components/common/SearchBar';
import Pagination from '../../components/common/Pagination';
import DataTable from '../../components/common/DataTable';
import PageHeader from '../../components/common/PageHeader';
import styles from './Teachers.module.css';

const emptyTeacher = { name: '', email: '', password: '', phone: '', subjectsText: '', sections: [], status: 'Active' };

function teacherToForm(teacher) {
  return {
    name: teacher.name || '',
    email: teacher.email || '',
    password: '',
    phone: teacher.phone || '',
    subjectsText: (teacher.subjects || []).join(', '),
    sections: Array.isArray(teacher.sections) ? [...teacher.sections] : [],
    status: teacher.status || 'Active',
  };
}

function Teachers() {
  const [teachers, setTeachers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [currentTeacher, setCurrentTeacher] = useState(null);
  const [profileTeacher, setProfileTeacher] = useState(null);
  const [classes, setClasses] = useState([]);
  const [formData, setFormData] = useState(emptyTeacher);
  const [saving, setSaving] = useState(false);
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [sortOrder, setSortOrder] = useState('name-asc');
  const [page, setPage] = useState(1);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const refreshTeachers = useCallback(async () => {
    setLoading(true);
    try {
      const [teacherRecords, classRecords] = await Promise.all([getTeachers(), getClasses()]);
      setTeachers(teacherRecords);
      setClasses(classRecords);
      setError('');
    } catch (loadError) {
      setError(loadError.message || 'Could not load teachers.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { refreshTeachers(); }, [refreshTeachers]);

  const openAddForm = () => {
    setCurrentTeacher(null);
    setFormData({ ...emptyTeacher });
    setError('');
    setIsFormOpen(true);
  };

  const openEditForm = (teacher) => {
    setCurrentTeacher(teacher);
    setFormData(teacherToForm(teacher));
    setError('');
    setIsFormOpen(true);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setSaving(true);
    const teacherData = {
      name: formData.name.trim(),
      email: formData.email.trim(),
      phone: formData.phone.trim(),
      subjects: formData.subjectsText.split(',').map((subject) => subject.trim()).filter(Boolean),
      sections: formData.sections,
      status: formData.status,
    };
    if (formData.password) teacherData.password = formData.password;

    try {
      if (currentTeacher) await updateTeacher(currentTeacher.id, teacherData);
      else await createTeacher(teacherData);
      setFormData({ ...emptyTeacher });
      setIsFormOpen(false);
      setPage(1);
      await refreshTeachers();
      toast.success(currentTeacher ? 'Teacher profile updated.' : 'Teacher added.');
    } catch (saveError) {
      setError(saveError.message || 'Could not save teacher.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = (teacher) => setDeleteTarget(teacher);
  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteTeacher(deleteTarget.id);
      setPage(1);
      await refreshTeachers();
      setDeleteTarget(null);
      toast.success('Teacher profile deleted.');
    } catch (deleteError) {
      setError(deleteError.message || 'Could not delete teacher.');
      toast.error(deleteError.message || 'Could not delete teacher.');
    } finally { setDeleting(false); }
  };

  const filteredTeachers = useMemo(() => {
    const term = query.trim().toLowerCase();
    return teachers.filter((teacher) => (statusFilter === 'All' || teacher.status === statusFilter) && (!term || [teacher.name, teacher.email, teacher.phone, teacher.status, ...(teacher.subjects || []), ...(teacher.sections || [])].join(' ').toLowerCase().includes(term)))
      .sort((left, right) => sortOrder === 'name-desc' ? right.name.localeCompare(left.name) : sortOrder === 'status' ? left.status.localeCompare(right.status) || left.name.localeCompare(right.name) : left.name.localeCompare(right.name));
  }, [teachers, query, statusFilter, sortOrder]);
  const pageSize = 8;
  const pageTeachers = filteredTeachers.slice((page - 1) * pageSize, page * pageSize);
  const tableColumns = [
    { key: 'name', label: 'Name', render: (teacher) => <button className={styles.profileLink} type="button" onClick={() => setProfileTeacher(teacher)}>{teacher.name}</button> },
    { key: 'email', label: 'Email' }, { key: 'phone', label: 'Phone', render: (teacher) => teacher.phone || '—' },
    { key: 'subjects', label: 'Subjects', render: (teacher) => teacher.subjects?.join(', ') || '—' },
    { key: 'sections', label: 'Sections', render: (teacher) => teacher.sections?.join(', ') || 'No sections assigned' },
    { key: 'status', label: 'Status', render: (teacher) => <span className={teacher.status === 'Active' ? styles.active : styles.inactive}>{teacher.status}</span> },
    { key: 'actions', label: 'Actions', render: (teacher) => <div className={styles.actions}><button type="button" onClick={() => setProfileTeacher(teacher)}>Profile</button><button type="button" onClick={() => openEditForm(teacher)}>Edit</button><button type="button" onClick={() => handleDelete(teacher)}>Delete</button></div> },
  ];

  const updateField = (event) => {
    const { name, value } = event.target;
    setFormData((current) => ({ ...current, [name]: value }));
  };

  const toggleSection = (section) => {
    setFormData((current) => ({
      ...current,
      sections: current.sections.includes(section)
        ? current.sections.filter((assignedSection) => assignedSection !== section)
        : [...current.sections, section],
    }));
  };

  return (
    <section className={styles.page}>
      <PageHeader title="Teacher Management" description="Manage teacher profiles, subject assignments, and class responsibilities." actions={<Button type="button" onClick={openAddForm}>Add teacher</Button>} />

      {error && <p className={styles.error} role="alert">{error}</p>}
      <div className={styles.directoryTools}><SearchBar label="Search teachers" value={query} onChange={(value) => { setQuery(value); setPage(1); }} placeholder="Search teachers, subjects, or classes..." /><label>Status<select value={statusFilter} onChange={(event) => { setStatusFilter(event.target.value); setPage(1); }}><option>All</option><option>Active</option><option>Inactive</option></select></label><label>Sort by<select value={sortOrder} onChange={(event) => { setSortOrder(event.target.value); setPage(1); }}><option value="name-asc">Name A–Z</option><option value="name-desc">Name Z–A</option><option value="status">Status</option></select></label><span>{filteredTeachers.length} teachers</span></div>
      {loading ? <LoadingSkeleton label="Loading teachers" variant="table" count={5} /> : filteredTeachers.length === 0 ? (
        <p className={styles.empty}>{query || statusFilter !== 'All' ? 'No teachers match your search and filters.' : 'No teachers yet. Add a teacher to get started.'}</p>
      ) : (
        <><DataTable columns={tableColumns} rows={pageTeachers} rowKey={(teacher) => teacher.id} wrapperClassName={styles.tableWrap} className={styles.table} emptyMessage="No matching teachers." /><Pagination label="Teacher list pages" currentPage={page} totalItems={filteredTeachers.length} itemsPerPage={pageSize} onPageChange={setPage} /></>
      )}

      <Modal isOpen={isFormOpen} onClose={() => setIsFormOpen(false)}>
        <h2>{currentTeacher ? 'Edit Teacher' : 'Add Teacher'}</h2>
        {error && <p className={styles.error} role="alert">{error}</p>}
        <form className={styles.form} onSubmit={handleSubmit}>
          <label>Name<input name="name" value={formData.name} onChange={updateField} required /></label>
          <label>Email<input type="email" name="email" value={formData.email} onChange={updateField} required /></label>
          <label>{currentTeacher ? 'Set or reset login password (leave blank to keep it)' : 'Initial password (at least 12 characters)'}<input type="password" name="password" value={formData.password} onChange={updateField} autoComplete="new-password" minLength={12} maxLength={256} required={!currentTeacher} /></label>
          <label>Phone<input type="tel" name="phone" value={formData.phone} onChange={updateField} /></label>
          <label>Subjects, separated by commas<input name="subjectsText" value={formData.subjectsText} onChange={updateField} placeholder="Math, Science" /></label>
          <fieldset className={styles.sectionFieldset}>
            <legend>Sections taught (choose one or more)</legend>
            <div className={styles.sectionChecks}>
              {classes.map((schoolClass) => (
                <label key={schoolClass.id}>
                  <input type="checkbox" checked={formData.sections.includes(schoolClass.name)} onChange={() => toggleSection(schoolClass.name)} />
                  {schoolClass.name}
                </label>
              ))}
            </div>
          </fieldset>
          <label>Status<select name="status" value={formData.status} onChange={updateField}><option>Active</option><option>Inactive</option></select></label>
          <div className={styles.formActions}>
            <button type="button" onClick={() => setIsFormOpen(false)} disabled={saving}>Cancel</button>
            <Button type="submit" disabled={saving}>{saving ? 'Saving…' : 'Save Teacher'}</Button>
          </div>
        </form>
      </Modal>

      <Modal isOpen={Boolean(profileTeacher)} onClose={() => setProfileTeacher(null)}>
        {profileTeacher && <div className={styles.profilePanel}>
          <div className={styles.profileHeader}><span className={styles.profileAvatar}>{profileTeacher.name.split(' ').map((part) => part[0]).slice(0, 2).join('').toUpperCase()}</span><div><span className={styles.profileEyebrow}>TEACHER PROFILE</span><h2>{profileTeacher.name}</h2><span className={profileTeacher.status === 'Active' ? styles.active : styles.inactive}>{profileTeacher.status}</span></div></div>
          <dl className={styles.profileDetails}><div><dt>Email</dt><dd>{profileTeacher.email}</dd></div><div><dt>Phone</dt><dd>{profileTeacher.phone || 'Not provided'}</dd></div></dl>
          <section className={styles.profileSection}><h3>Subject assignments</h3><div className={styles.subjectTags}>{profileTeacher.subjects?.length ? profileTeacher.subjects.map((subject) => <span key={subject}>{subject}</span>) : <p>No subjects assigned.</p>}</div></section>
          <section className={styles.profileSection}><h3>Assigned classes</h3><div className={styles.subjectTags}>{profileTeacher.sections?.length ? profileTeacher.sections.map((section) => { const assignedClass = classes.find((schoolClass) => schoolClass.name === section); return <span key={section}>{section}{assignedClass?.grade ? ` · ${assignedClass.grade}` : ''}</span>; }) : <p>No classes assigned.</p>}</div></section>
          <button className={styles.profileEdit} type="button" onClick={() => { setProfileTeacher(null); openEditForm(profileTeacher); }}>Edit teacher profile</button>
        </div>}
      </Modal>
      <ConfirmDialog isOpen={Boolean(deleteTarget)} title={`Delete ${deleteTarget?.name || 'teacher'}?`} message="This removes the teacher profile and its account access from the demo workspace." confirmLabel="Delete teacher" busy={deleting} onClose={() => !deleting && setDeleteTarget(null)} onConfirm={confirmDelete} />
    </section>
  );
}

export default Teachers;
