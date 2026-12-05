// src/components/StudentForm.js
import React, { useState, useEffect } from 'react';
import styles from './StudentForm.module.css';

const createFormData = (student) => {
  const data = student || {};
  return {
    name: data.name || '',
    email: data.email || '',
    password: '',
    phone: data.phone || '',
    enrollmentDate: data.enrollmentDate
      ? data.enrollmentDate.split('T')[0]
      : new Date().toISOString().split('T')[0],
    status: data.status || 'Active',
    section: data.section || '',
    courses: Array.isArray(data.courses) ? [...data.courses] : [],
  };
};

const StudentForm = ({
  initialData = null, 
  onSubmit, 
  onCancel,
  isSubmitting,
  classes = [],
}) => {
  const [formData, setFormData] = useState(() => createFormData(initialData));
  const [newCourse, setNewCourse] = useState('');

  useEffect(() => {
    setFormData(createFormData(initialData));
    setNewCourse('');
  }, [initialData]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleAddCourse = () => {
    if (newCourse.trim() && !formData.courses.includes(newCourse.trim())) {
      setFormData(prev => ({
        ...prev,
        courses: [...prev.courses, newCourse.trim()]
      }));
      setNewCourse('');
    }
  };

  const handleRemoveCourse = (courseToRemove) => {
    setFormData(prev => ({
      ...prev,
      courses: prev.courses.filter(course => course !== courseToRemove)
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const saved = await onSubmit(formData);
    if (saved) setFormData((current) => ({ ...current, password: '' }));
  };

  return (
    <form onSubmit={handleSubmit} className={styles.form}>
      <div className={styles.formGroup}>
        <label htmlFor="name">Full Name</label>
        <input
          type="text"
          id="name"
          name="name"
          value={formData.name}
          onChange={handleChange}
          required
        />
      </div>

      <div className={styles.formGroup}>
        <label htmlFor="email">Email</label>
        <input
          type="email"
          id="email"
          name="email"
          value={formData.email}
          onChange={handleChange}
          required
        />
      </div>

      <div className={styles.formGroup}>
        <label htmlFor="password">{initialData ? 'Set or reset login password (leave blank to keep it)' : 'Initial password (at least 12 characters)'}</label>
        <input
          type="password"
          id="password"
          name="password"
          value={formData.password}
          onChange={handleChange}
          autoComplete="new-password"
          minLength={12}
          maxLength={256}
          required={!initialData}
        />
      </div>

      <div className={styles.formGroup}>
        <label htmlFor="phone">Phone</label>
        <input
          type="tel"
          id="phone"
          name="phone"
          value={formData.phone}
          onChange={handleChange}
          required
        />
      </div>

      <div className={styles.formGroup}>
        <label htmlFor="enrollmentDate">Enrollment Date</label>
        <input
          type="date"
          id="enrollmentDate"
          name="enrollmentDate"
          value={formData.enrollmentDate}
          onChange={handleChange}
          required
        />
      </div>

      <div className={styles.formGroup}>
        <label htmlFor="section">Section</label>
        <select
          id="section"
          name="section"
          value={formData.section}
          onChange={handleChange}
          required
        >
          <option value="">Select a section</option>
          {classes.map((schoolClass) => <option key={schoolClass.id || schoolClass.name} value={schoolClass.name}>{schoolClass.name}</option>)}
          {initialData && <option value="Unassigned">Unassigned</option>}
        </select>
      </div>

      <div className={styles.formGroup}>
        <label htmlFor="status">Status</label>
        <select
          id="status"
          name="status"
          value={formData.status}
          onChange={handleChange}
          required
        >
          <option value="Active">Active</option>
          <option value="Inactive">Inactive</option>
          <option value="Graduated">Graduated</option>
        </select>
      </div>

      <div className={styles.formGroup}>
        <label>Courses</label>
        <div className={styles.courseInput}>
          <input
            type="text"
            value={newCourse}
            onChange={(e) => setNewCourse(e.target.value)}
            placeholder="Add a course"
          />
          <button 
            type="button" 
            onClick={handleAddCourse}
            className={styles.addButton}
          >
            Add
          </button>
        </div>
        <div className={styles.courseList}>
          {formData.courses.map((course, index) => (
            <div key={index} className={styles.courseItem}>
              <span>{course}</span>
              <button 
                type="button" 
                onClick={() => handleRemoveCourse(course)}
                className={styles.removeButton}
              >
                ×
              </button>
            </div>
          ))}
        </div>
      </div>

      <div className={styles.formActions}>
        <button 
          type="button" 
          onClick={onCancel}
          className={styles.cancelButton}
          disabled={isSubmitting}
        >
          Cancel
        </button>
        <button 
          type="submit" 
          className={styles.submitButton}
          disabled={isSubmitting}
        >
          {isSubmitting ? 'Saving...' : 'Save Student'}
        </button>
      </div>
    </form>
  );
};

export default StudentForm;
