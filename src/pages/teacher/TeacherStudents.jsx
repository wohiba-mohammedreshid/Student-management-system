import React from 'react';
import TeacherWorkspace from './TeacherWorkspace';

export default function TeacherStudents({ teacherId }) { return <TeacherWorkspace teacherId={teacherId} mode="students" />; }
