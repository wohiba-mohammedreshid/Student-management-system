// src/hooks/useStudents.js
import { useState, useEffect, useCallback } from 'react';
import { 
  getStudents, 
  createStudent, 
  updateStudent, 
  deleteStudent 
} from '../api/studentApi';

export const useStudents = () => {
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 10,
    total: 0
  });
  const [searchTerm, setSearchTerm] = useState('');

  const fetchStudents = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { data, total, page, limit } = await getStudents(
        pagination.page, 
        pagination.limit, 
        searchTerm
      );
      setStudents(data);
      setPagination(prev => ({ ...prev, total, page, limit }));
    } catch (err) {
      setError(err.message || 'Failed to fetch students');
    } finally {
      setLoading(false);
    }
  }, [pagination.page, pagination.limit, searchTerm]);

  const addStudent = async (studentData) => {
    try {
      const newStudent = await createStudent(studentData);
      setStudents(prev => [newStudent, ...prev]);
      return newStudent;
    } catch (err) {
      throw new Error(err.message || 'Failed to add student');
    }
  };

  const editStudent = async (id, studentData) => {
    try {
      const updatedStudent = await updateStudent(id, studentData);
      setStudents(prev => 
        prev.map(student => 
          student.id === id ? updatedStudent : student
        )
      );
      return updatedStudent;
    } catch (err) {
      throw new Error(err.message || 'Failed to update student');
    }
  };

  const removeStudent = async (id) => {
    try {
      await deleteStudent(id);
      await fetchStudents();
    } catch (err) {
      throw new Error(err.message || 'Failed to delete student');
    }
  };

  useEffect(() => {
    fetchStudents();
  }, [fetchStudents]);

  return {
    students,
    loading,
    error,
    pagination,
    searchTerm,
    setSearchTerm,
    setPage: (page) => setPagination(prev => ({ ...prev, page })),
    setLimit: (limit) => setPagination(prev => ({ ...prev, limit, page: 1 })),
    addStudent,
    editStudent,
    removeStudent,
    refreshStudents: fetchStudents
  };
};
