// src/components/StudentList.js
import React from 'react';
import StudentCard from './studentCard';
import LoadingSpinner from './LoadingSpinner';
import styles from './StudentList.module.css';

const StudentList = ({ 
  students, 
  loading, 
  error, 
  onEdit, 
  onDelete 
}) => {
  if (loading) return <LoadingSpinner />;
  if (error) return <div className={styles.error}>{error}</div>;
  if (!students.length) return <div className={styles.empty}>No students found</div>;

  return (
    <div className={styles.grid}>
      {students.map(student => (
        <StudentCard
          key={student.id}
          student={student}
          onEdit={onEdit}
          onDelete={onDelete}
        />
      ))}
    </div>
  );
};

export default StudentList;
