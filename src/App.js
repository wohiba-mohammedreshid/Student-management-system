import React, { useState } from 'react';
import Students from './pages/students';
import Dashboard from './pages/Dashboard';
import Analytics from './pages/Analytics';
import Layout from './components/Layout';
import './App.css';

function App() {
  const [page, setPage] = useState('students');
  const pages = {
    dashboard: <Dashboard onNavigate={setPage} />,
    students: <Students />,
    analytics: <Analytics />,
  };

  return (
    <Layout currentPage={page} onNavigate={setPage}>
      {pages[page]}
    </Layout>
  );
}

export default App;
