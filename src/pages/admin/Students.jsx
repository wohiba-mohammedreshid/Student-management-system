// src/pages/Students.js
import React, { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { getClasses } from '../../api/classApi';
import { useStudents } from '../../hooks/useStudents';
import StudentList from '../../components/common/studentList';
import StudentForm from '../../components/common/studentForm';
import SearchBar from '../../components/common/SearchBar';
import Pagination from '../../components/common/Pagination';
import Modal from '../../components/common/Modal';
import Button from '../../components/common/Button';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import PageHeader from '../../components/common/PageHeader';
import styles from './Students.module.css';

const Students = () => {
  const {
    students,
    loading,
    error,
    pagination,
    searchTerm,
    setSearchTerm,
    setPage,
    setLimit,
    addStudent,
    editStudent,
    removeStudent,
    refreshStudents
  } = useStudents();

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [currentStudent, setCurrentStudent] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [classes, setClasses] = useState([]);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let isCurrent = true;
    getClasses().then((records) => { if (isCurrent) setClasses(records); }).catch(() => {});
    return () => { isCurrent = false; };
  }, []);

  const handleAddStudent = () => {
    setCurrentStudent(null);
    setIsFormOpen(true);
  };

  const handleEditStudent = (student) => {
    setCurrentStudent(student);
    setIsFormOpen(true);
  };

  const handleDeleteStudent = (id) => setDeleteTarget(students.find((student) => student.id === id) || { id, name: 'student' });
  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try { await removeStudent(deleteTarget.id); setDeleteTarget(null); toast.success('Student record deleted.'); }
    catch (deleteError) { toast.error(deleteError.message || 'Could not delete this student.'); }
    finally { setDeleting(false); }
  };

  const handleSubmit = async (studentData) => {
    setIsSubmitting(true);
    try {
      if (currentStudent) {
        await editStudent(currentStudent.id, studentData);
        toast.success('Student profile updated.');
      } else {
        await addStudent(studentData);
        toast.success('Student added.');
      }
      setIsFormOpen(false);
      refreshStudents();
      return true;
    } catch (err) {
      toast.error(err.message || 'Could not save the student record.');
      return false;
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className={styles.container}>
      <PageHeader title="Student Management" description="Find student records, manage enrollments, and keep profiles up to date." actions={<Button onClick={handleAddStudent} variant="primary">Add new student</Button>} />

      <div className={styles.toolbar}>
        <SearchBar 
          value={searchTerm}
          onChange={setSearchTerm}
          placeholder="Search students..."
        />
        <div className={styles.paginationControls}>
          <select 
            value={pagination.limit} 
            onChange={(e) => setLimit(Number(e.target.value))}
            className={styles.limitSelect}
          >
            <option value={5}>5 per page</option>
            <option value={10}>10 per page</option>
            <option value={20}>20 per page</option>
            <option value={50}>50 per page</option>
          </select>
          <Pagination
            label="Student list pages"
            currentPage={pagination.page}
            totalItems={pagination.total}
            itemsPerPage={pagination.limit}
            onPageChange={setPage}
          />
        </div>
      </div>

      <StudentList
        students={students}
        loading={loading}
        error={error}
        onEdit={handleEditStudent}
        onDelete={handleDeleteStudent}
      />

      <Modal isOpen={isFormOpen} onClose={() => setIsFormOpen(false)}>
        <h2>{currentStudent ? 'Edit Student' : 'Add New Student'}</h2>
        <StudentForm
          initialData={currentStudent}
          onSubmit={handleSubmit}
          onCancel={() => setIsFormOpen(false)}
          isSubmitting={isSubmitting}
          classes={classes}
        />
      </Modal>
      <ConfirmDialog isOpen={Boolean(deleteTarget)} title={`Delete ${deleteTarget?.name || 'student'}?`} message="This removes the student profile and its enrollment record from the demo workspace." confirmLabel="Delete student" busy={deleting} onClose={() => !deleting && setDeleteTarget(null)} onConfirm={confirmDelete} />
    </div>
  );
};

export default Students;
