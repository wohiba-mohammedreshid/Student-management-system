import { BookOpenCheck, CalendarCheck2, ChartNoAxesCombined, ClipboardList, GraduationCap, LayoutDashboard, Megaphone, School, Settings as SettingsIcon, UsersRound } from 'lucide-react';

export const linksByRole = {
  admin: [
    ['adminDashboard', 'Overview', LayoutDashboard], ['students', 'Students', UsersRound], ['teachers', 'Teachers', GraduationCap], ['classes', 'Classes', School], ['courses', 'Courses', BookOpenCheck],
    ['attendance', 'Attendance', CalendarCheck2], ['examinations', 'Examinations', ClipboardList], ['results', 'Results', BookOpenCheck], ['announcements', 'Announcements', Megaphone], ['analytics', 'Reports', ChartNoAxesCombined], ['settings', 'Settings', SettingsIcon],
  ],
  teacher: [['teacherDashboard', 'Dashboard', LayoutDashboard], ['teacherClasses', 'My Classes', School], ['teacherStudents', 'My Students', UsersRound], ['attendance', 'Attendance', CalendarCheck2], ['examinations', 'Examinations', ClipboardList], ['results', 'Results', BookOpenCheck], ['settings', 'Profile', SettingsIcon]],
  student: [['studentDashboard', 'My dashboard', LayoutDashboard], ['settings', 'Settings', SettingsIcon]],
};

export const pageTitles = {
  adminDashboard: 'Overview', students: 'Students', teachers: 'Teachers', classes: 'Classes', courses: 'Courses', attendance: 'Attendance', announcements: 'Announcements',
  teacherClasses: 'My Classes', teacherStudents: 'My Students', examinations: 'Examinations', results: 'Results', analytics: 'Reports', settings: 'Settings', teacherDashboard: 'Dashboard', studentDashboard: 'My dashboard',
};
