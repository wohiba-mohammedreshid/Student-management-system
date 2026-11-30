// src/pages/Students.js
import React, { useState } from 'react';
import { useStudents } from '../hooks/useStudents';
import StudentList from '../components/studentList';
import StudentForm from '../components/studentForm';
import SearchBar from '../components/SearchBar';
import Pagination from '../components/Pagination';
import Modal from '../components/Modal';
import Button from '../components/Button';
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

  const handleAddStudent = () => {
    setCurrentStudent(null);
    setIsFormOpen(true);
  };

  const handleEditStudent = (student) => {
    setCurrentStudent(student);
    setIsFormOpen(true);
  };

  const handleDeleteStudent = async (id) => {
    if (window.confirm('Are you sure you want to delete this student?')) {
      await removeStudent(id);
    }
  };

  const handleSubmit = async (studentData) => {
    setIsSubmitting(true);
    try {
      if (currentStudent) {
        await editStudent(currentStudent.id, studentData);
      } else {
        await addStudent(studentData);
      }
      setIsFormOpen(false);
      refreshStudents();
    } catch (err) {
      console.error('Error saving student:', err);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <h1>Student Management</h1>
        <Button onClick={handleAddStudent} variant="primary">
          Add New Student
        </Button>
      </div>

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
        />
      </Modal>
    </div>
  );
};

export default Students;
