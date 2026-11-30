import React from 'react';

const links = [
  ['adminDashboard', 'Admin Dashboard'],
  ['studentDashboard', 'Student Dashboard'],
  ['teacherDashboard', 'Teacher Dashboard'],
  ['results', 'Enter Results'],
  ['students', 'Students'],
  ['teachers', 'Teachers'],
  ['attendance', 'Attendance'],
  ['analytics', 'Analytics'],
];

function Layout({ children, currentPage, onNavigate }) {
  return (
    <div className="app-shell">
      <header className="app-header">
        <p className="app-brand"><strong>Student Management</strong></p>
        <nav className="app-nav" aria-label="Main navigation">
          {links.map(([page, label]) => (
            <button
              key={page}
              type="button"
              aria-current={currentPage === page ? 'page' : undefined}
              onClick={() => onNavigate(page)}
            >
              {label}
            </button>
          ))}
        </nav>
      </header>
      <main className="app-main">{children}</main>
    </div>
  );
}

export default Layout;
