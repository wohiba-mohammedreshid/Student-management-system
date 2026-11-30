import { useEffect, useState } from 'react';
import { getStudents } from '../api/studentApi';
import { getAttendance } from '../api/attendanceApi';
import { getTeachers } from '../api/teacherApi';
import { getLocalDate } from '../utils/dateUtils';

export function useSchoolOverview() {
  const [students, setStudents] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [attendance, setAttendance] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const date = getLocalDate();

  useEffect(() => {
    let isCurrent = true;
    setLoading(true);
    Promise.all([getStudents(1, 10000), getAttendance(date), getTeachers()])
      .then(([result, dayAttendance, teacherRecords]) => {
        if (!isCurrent) return;
        setStudents(result.data);
        setAttendance(dayAttendance);
        setTeachers(teacherRecords);
        setError('');
      })
      .catch((loadError) => {
        if (isCurrent) setError(loadError.message || 'Could not load dashboard data.');
      })
      .finally(() => {
        if (isCurrent) setLoading(false);
      });

    return () => { isCurrent = false; };
  }, [date]);

  return { students, teachers, attendance, date, loading, error };
}
