import React, { useEffect, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import toast, { Toaster } from 'react-hot-toast';
import { getCurrentUser, signInDemoAccount, signOut } from '../api/authApi';
import Login from '../pages/auth/Login';
import Home from '../pages/Home';
import Students from '../pages/admin/Students';
import Teachers from '../pages/admin/Teachers';
import Classes from '../pages/admin/Classes';
import Courses from '../pages/admin/Courses';
import Attendance from '../pages/admin/Attendance';
import AdminDashboard from '../pages/admin/AdminDashboard';
import StudentDashboard from '../pages/student/StudentDashboard';
import TeacherDashboard from '../pages/teacher/TeacherDashboard';
import TeacherResults from '../pages/teacher/Results';
import Analytics from '../pages/admin/Reports';
import Examinations from '../pages/admin/Examinations';
import Settings from '../pages/admin/Settings';
import Announcements from '../pages/admin/Announcements';
import TeacherClasses from '../pages/teacher/TeacherClasses';
import TeacherStudents from '../pages/teacher/TeacherStudents';
import Layout from '../components/layout/DashboardLayout';

const homePageByRole = { admin: 'adminDashboard', teacher: 'teacherDashboard', student: 'studentDashboard' };
const allowedPagesByRole = {
  admin: ['adminDashboard', 'students', 'teachers', 'classes', 'courses', 'attendance', 'examinations', 'results', 'announcements', 'analytics', 'settings'],
  teacher: ['teacherDashboard', 'teacherClasses', 'teacherStudents', 'attendance', 'examinations', 'results', 'settings'],
  student: ['studentDashboard', 'settings'],
};
const pathsByPage = {
  adminDashboard: '/app/overview', teacherDashboard: '/app/overview', studentDashboard: '/app/overview',
  students: '/app/students', teachers: '/app/teachers', classes: '/app/classes', courses: '/app/courses', attendance: '/app/attendance',
  teacherClasses: '/app/my-classes', teacherStudents: '/app/my-students', examinations: '/app/examinations', results: '/app/results', announcements: '/app/announcements', analytics: '/app/analytics', settings: '/app/settings',
};
const pagesByPath = {
  '/app/overview': { admin: 'adminDashboard', teacher: 'teacherDashboard', student: 'studentDashboard' },
  '/app/students': 'students', '/app/teachers': 'teachers', '/app/classes': 'classes', '/app/courses': 'courses', '/app/attendance': 'attendance',
  '/app/my-classes': 'teacherClasses', '/app/my-students': 'teacherStudents', '/app/examinations': 'examinations', '/app/results': 'results', '/app/announcements': 'announcements', '/app/analytics': 'analytics', '/app/settings': 'settings',
};

function Portal({ user, onSignOut, onSwitchAccount, onUpdateUser }) {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const routePage = pagesByPath[pathname];
  const currentPage = typeof routePage === 'object' ? routePage[user.role] : routePage;
  const allowedPages = allowedPagesByRole[user.role] || [];
  const homePage = homePageByRole[user.role];

  if (!currentPage || !allowedPages.includes(currentPage)) {
    return <Navigate replace to={pathsByPage[homePage] || '/'} />;
  }

  const onNavigate = (page) => {
    if (allowedPages.includes(page)) navigate(pathsByPage[page]);
  };
  const page = {
    adminDashboard: <AdminDashboard onNavigate={onNavigate} />,
    studentDashboard: <StudentDashboard studentId={user.role === 'student' ? user.id : undefined} />,
    teacherDashboard: <TeacherDashboard onNavigate={onNavigate} teacherId={user.role === 'teacher' ? user.id : undefined} />,
    results: <TeacherResults teacherId={user.role === 'teacher' ? user.id : undefined} />,
    students: <Students />,
    teachers: <Teachers />,
    classes: <Classes />,
    courses: <Courses />,
    attendance: <Attendance user={user} />,
    analytics: <Analytics />,
    announcements: <Announcements />,
    examinations: <Examinations onNavigate={onNavigate} user={user} />,
    settings: <Settings user={user} onUpdateUser={onUpdateUser} initialSection={user.role === 'teacher' ? 'profile' : 'institution'} />,
    teacherClasses: <TeacherClasses teacherId={user.id} />,
    teacherStudents: <TeacherStudents teacherId={user.id} />,
  }[currentPage];

  return <Layout role={user.role} user={user} currentPage={currentPage} onNavigate={onNavigate} onSwitchAccount={onSwitchAccount} onSignOut={onSignOut}>{page}</Layout>;
}

function AppRoutesContent() {
  const [user, setUser] = useState(null);
  const [sessionLoading, setSessionLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    let current = true;
    getCurrentUser()
      .then((signedInUser) => { if (current) setUser(signedInUser); })
      .catch(() => { if (current) setUser(null); })
      .finally(() => { if (current) setSessionLoading(false); });
    return () => { current = false; };
  }, []);

  const handleSignIn = async (credentials) => {
    const signedInUser = await signInDemoAccount(credentials);
    setUser(signedInUser);
    navigate('/app/overview');
    toast.success(`Welcome, ${signedInUser.name}`);
  };

  const handleSignOut = async () => {
    await signOut();
    setUser(null);
    navigate('/');
    toast.success('You have signed out.');
  };

  const handleSwitchAccount = async () => {
    await signOut();
    setUser(null);
    navigate('/login');
  };

  const handleUpdateUser = (updates) => {
    setUser((current) => ({ ...current, ...updates }));
  };

  if (sessionLoading) return <main className="loading-state" role="status">Checking your session…</main>;

  return (
    <>
      <Routes>
        <Route path="/" element={user ? <Navigate replace to="/app/overview" /> : <Home onSignIn={() => navigate('/login')} />} />
        <Route path="/login" element={user ? <Navigate replace to="/app/overview" /> : <Login onSignIn={handleSignIn} onBack={() => navigate('/')} />} />
        <Route path="/app/*" element={user ? <Portal user={user} onSignOut={handleSignOut} onSwitchAccount={handleSwitchAccount} onUpdateUser={handleUpdateUser} /> : <Navigate replace to="/login" />} />
        <Route path="*" element={<Navigate replace to={user ? '/app/overview' : '/'} />} />
      </Routes>
      <Toaster position="top-right" toastOptions={{ duration: 3500, style: { borderRadius: '12px', background: '#0F172A', color: '#fff', fontSize: '13px' }, success: { iconTheme: { primary: '#2563EB', secondary: '#fff' } } }} />
    </>
  );
}

function AppRoutes() {
  return <BrowserRouter><AppRoutesContent /></BrowserRouter>;
}

export default AppRoutes;
