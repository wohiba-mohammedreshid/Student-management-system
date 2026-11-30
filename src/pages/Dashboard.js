import React from 'react';

function Dashboard({ onNavigate }) {
  return (
    <section>
      <h1>Dashboard</h1>
      <p>Use the student list to view and manage student records.</p>
      <button type="button" onClick={() => onNavigate('students')}>Open students</button>
    </section>
  );
}

export default Dashboard;
