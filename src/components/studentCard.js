// src/components/StudentCard.js
import React from 'react';
import styles from './StudentCard.module.css';

const StudentCard = ({ student, onEdit, onDelete }) => {
  return (
    <div className={styles.card}>
      <div className={styles.header}>
        <h3 className={styles.name}>{student.name}</h3>
        <span className={`${styles.status} ${styles[student.status.toLowerCase()]}`}>
          {student.status}
        </span>
      </div>
      
      <div className={styles.details}>
        <p><strong>Email:</strong> {student.email}</p>
        <p><strong>Phone:</strong> {student.phone}</p>
        <p><strong>Section:</strong> {student.section || 'Unassigned'}</p>
        <p><strong>Enrolled:</strong> {student.enrollmentDate ? new Date(student.enrollmentDate).toLocaleDateString() : '—'}</p>
        
        {student.courses?.length > 0 && (
          <div className={styles.courses}>
            <strong>Courses:</strong>
            <div className={styles.courseList}>
              {student.courses.map((course, index) => (
                <span key={index} className={styles.courseTag}>{course}</span>
              ))}
            </div>
          </div>
        )}
      </div>
      
      <div className={styles.actions}>
        <button 
          onClick={() => onEdit(student)}
          className={`${styles.button} ${styles.edit}`}
        >
          Edit
        </button>
        <button 
          onClick={() => onDelete(student.id)}
          className={`${styles.button} ${styles.delete}`}
        >
          Delete
        </button>
      </div>
    </div>
  );
};

export default StudentCard;
