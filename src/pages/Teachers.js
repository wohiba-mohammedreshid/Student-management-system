import React, { useCallback, useEffect, useState } from 'react';
import { createTeacher, deleteTeacher, getTeachers, updateTeacher } from '../api/teacherApi';
import { sectionCatalog } from '../api/sectionCatalog';
import Button from '../components/Button';
import Modal from '../components/Modal';
import styles from './Teachers.module.css';

const emptyTeacher = { name: '', email: '', phone: '', subjectsText: '', sections: [], status: 'Active' };

function teacherToForm(teacher) {
  return {
    name: teacher.name || '',
    email: teacher.email || '',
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
  const [formData, setFormData] = useState(emptyTeacher);
  const [saving, setSaving] = useState(false);

  const refreshTeachers = useCallback(async () => {
    setLoading(true);
    try {
      setTeachers(await getTeachers());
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
    if (!formData.sections.length) {
      setError('Choose at least one section for this teacher.');
      return;
    }
    setSaving(true);
    const teacherData = {
      name: formData.name.trim(),
      email: formData.email.trim(),
      phone: formData.phone.trim(),
      subjects: formData.subjectsText.split(',').map((subject) => subject.trim()).filter(Boolean),
      sections: formData.sections,
      status: formData.status,
    };

    try {
      if (currentTeacher) await updateTeacher(currentTeacher.id, teacherData);
      else await createTeacher(teacherData);
      setIsFormOpen(false);
      await refreshTeachers();
    } catch (saveError) {
      setError(saveError.message || 'Could not save teacher.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (teacher) => {
    if (!window.confirm(`Delete ${teacher.name}?`)) return;
    try {
      await deleteTeacher(teacher.id);
      await refreshTeachers();
    } catch (deleteError) {
      setError(deleteError.message || 'Could not delete teacher.');
    }
  };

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
      <header className={styles.header}>
        <div><h1>Teacher Management</h1><p>Add, update, and remove teacher demo records.</p></div>
        <Button type="button" onClick={openAddForm}>Add Teacher</Button>
      </header>

      {error && <p className={styles.error} role="alert">{error}</p>}
      {loading ? <p role="status">Loading teachers…</p> : teachers.length === 0 ? (
        <p className={styles.empty}>No teachers yet. Add a teacher to get started.</p>
      ) : (
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead><tr><th scope="col">Name</th><th scope="col">Email</th><th scope="col">Phone</th><th scope="col">Subjects</th><th scope="col">Sections</th><th scope="col">Status</th><th scope="col">Actions</th></tr></thead>
            <tbody>{teachers.map((teacher) => (
              <tr key={teacher.id}>
                <th scope="row">{teacher.name}</th>
                <td>{teacher.email}</td><td>{teacher.phone || '—'}</td>
                <td>{teacher.subjects?.join(', ') || '—'}</td>
                <td>{teacher.sections?.join(', ') || 'No sections assigned'}</td>
                <td><span className={teacher.status === 'Active' ? styles.active : styles.inactive}>{teacher.status}</span></td>
                <td className={styles.actions}>
                  <button type="button" onClick={() => openEditForm(teacher)}>Edit</button>
                  <button type="button" onClick={() => handleDelete(teacher)}>Delete</button>
                </td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      )}

      <Modal isOpen={isFormOpen} onClose={() => setIsFormOpen(false)}>
        <h2>{currentTeacher ? 'Edit Teacher' : 'Add Teacher'}</h2>
        {error && <p className={styles.error} role="alert">{error}</p>}
        <form className={styles.form} onSubmit={handleSubmit}>
          <label>Name<input name="name" value={formData.name} onChange={updateField} required /></label>
          <label>Email<input type="email" name="email" value={formData.email} onChange={updateField} required /></label>
          <label>Phone<input type="tel" name="phone" value={formData.phone} onChange={updateField} /></label>
          <label>Subjects, separated by commas<input name="subjectsText" value={formData.subjectsText} onChange={updateField} placeholder="Math, Science" /></label>
          <fieldset className={styles.sectionFieldset}>
            <legend>Sections taught (choose one or more)</legend>
            <div className={styles.sectionChecks}>
              {sectionCatalog.map((section) => (
                <label key={section}>
                  <input type="checkbox" checked={formData.sections.includes(section)} onChange={() => toggleSection(section)} />
                  {section}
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
    </section>
  );
}

export default Teachers;
