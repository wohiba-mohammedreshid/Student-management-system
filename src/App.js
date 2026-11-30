import React, { useState } from 'react';
import Students from './pages/students';
import Teachers from './pages/Teachers';
import Attendance from './pages/Attendance';
import AdminDashboard from './pages/AdminDashboard';
import StudentDashboard from './pages/StudentDashboard';
import TeacherDashboard from './pages/TeacherDashboard';
import TeacherResults from './pages/TeacherResults';
import Analytics from './pages/Analytics';
import Layout from './components/Layout';
import './App.css';

function App() {
  const [page, setPage] = useState('adminDashboard');
  const pages = {
    adminDashboard: <AdminDashboard onNavigate={setPage} />,
    studentDashboard: <StudentDashboard />,
    teacherDashboard: <TeacherDashboard onNavigate={setPage} />,
    results: <TeacherResults />,
    students: <Students />,
    teachers: <Teachers />,
    attendance: <Attendance />,
    analytics: <Analytics />,
  };

  return (
    <Layout currentPage={page} onNavigate={setPage}>
      {pages[page]}
    </Layout>
  );
}

export default App;
