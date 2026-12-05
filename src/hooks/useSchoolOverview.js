import { useEffect, useState } from 'react';
import { getStudents } from '../api/studentApi';
import { getAttendance } from '../api/attendanceApi';
import { getTeachers } from '../api/teacherApi';
import { getClasses } from '../api/classApi';
import { getLocalDate } from '../utils/dateUtils';

export function useSchoolOverview({ includeTeachers = true } = {}) {
  const [students, setStudents] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [classes, setClasses] = useState([]);
  const [attendance, setAttendance] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const date = getLocalDate();

  useEffect(() => {
    let isCurrent = true;
    setLoading(true);
    const teacherRequest = includeTeachers ? getTeachers() : Promise.resolve([]);
    Promise.all([getStudents(1, 10000), getAttendance(date), teacherRequest, getClasses()])
      .then(([result, dayAttendance, teacherRecords, classRecords]) => {
        if (!isCurrent) return;
        setStudents(result.data);
        setAttendance(dayAttendance);
        setTeachers(teacherRecords);
        setClasses(classRecords);
        setError('');
      })
      .catch((loadError) => {
        if (isCurrent) setError(loadError.message || 'Could not load dashboard data.');
      })
      .finally(() => {
        if (isCurrent) setLoading(false);
      });

    return () => { isCurrent = false; };
  }, [date, includeTeachers]);

  return { students, teachers, classes, attendance, date, loading, error };
}
