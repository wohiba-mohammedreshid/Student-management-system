// src/components/StudentList.js
import React from 'react';
import StudentCard from './studentCard';
import LoadingSkeleton from './LoadingSkeleton';
import styles from './StudentList.module.css';

const StudentList = ({ 
  students, 
  loading, 
  error, 
  onEdit, 
  onDelete 
}) => {
  if (loading) return <LoadingSkeleton label="Loading student records" variant="cards" count={4} />;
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
