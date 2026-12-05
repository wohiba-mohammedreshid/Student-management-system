import { renderHook, waitFor } from '@testing-library/react';
import { getStudents } from '../api/studentApi';
import { getAttendance } from '../api/attendanceApi';
import { getTeachers } from '../api/teacherApi';
import { getClasses } from '../api/classApi';
import { useSchoolOverview } from './useSchoolOverview';

jest.mock('../api/studentApi', () => ({ getStudents: jest.fn() }));
jest.mock('../api/attendanceApi', () => ({ getAttendance: jest.fn() }));
jest.mock('../api/teacherApi', () => ({ getTeachers: jest.fn() }));
jest.mock('../api/classApi', () => ({ getClasses: jest.fn() }));

test('does not request teacher records for the student dashboard', async () => {
  getStudents.mockResolvedValue({ data: [] });
  getAttendance.mockResolvedValue({});
  getTeachers.mockResolvedValue([]);
  getClasses.mockResolvedValue([]);

  const { result } = renderHook(() => useSchoolOverview({ includeTeachers: false }));
  await waitFor(() => expect(result.current.loading).toBe(false));

  expect(getTeachers).not.toHaveBeenCalled();
});
