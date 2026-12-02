export const courseCatalog = [
  'Mathematics',
  'Science',
  'English',
  'History',
  'Art',
  'Geography',
  'Computer Studies',
];

export const sectionCatalog = [
  'Section A',
  'Section B',
  'Section C',
];

export const mockStudents = [
  { id: 'demo-001', name: 'Student 1', email: 'student1@example.com', phone: '000-000-0001', enrollmentDate: '2024-01-15T00:00:00.000Z', status: 'Active', section: 'Section A', courses: ['Mathematics', 'Science'] },
  { id: 'demo-002', name: 'Student 2', email: 'student2@example.com', phone: '000-000-0002', enrollmentDate: '2024-02-02T00:00:00.000Z', status: 'Active', section: 'Section A', courses: ['English', 'History'] },
  { id: 'demo-003', name: 'Student 3', email: 'student3@example.com', phone: '000-000-0003', enrollmentDate: '2024-02-19T00:00:00.000Z', status: 'Inactive', section: 'Section A', courses: ['Science'] },
  { id: 'demo-004', name: 'Student 4', email: 'student4@example.com', phone: '000-000-0004', enrollmentDate: '2024-03-11T00:00:00.000Z', status: 'Active', section: 'Section A', courses: ['Mathematics', 'Art'] },
  { id: 'demo-005', name: 'Student 5', email: 'student5@example.com', phone: '000-000-0005', enrollmentDate: '2024-04-08T00:00:00.000Z', status: 'Graduated', section: 'Section B', courses: ['English', 'Computer Studies'] },
  { id: 'demo-006', name: 'Student 6', email: 'student6@example.com', phone: '000-000-0006', enrollmentDate: '2024-05-20T00:00:00.000Z', status: 'Active', section: 'Section B', courses: ['Geography', 'Science'] },
  { id: 'demo-007', name: 'Student 7', email: 'student7@example.com', phone: '000-000-0007', enrollmentDate: '2024-06-03T00:00:00.000Z', status: 'Inactive', section: 'Section B', courses: ['Mathematics'] },
  { id: 'demo-008', name: 'Student 8', email: 'student8@example.com', phone: '000-000-0008', enrollmentDate: '2024-07-17T00:00:00.000Z', status: 'Active', section: 'Section B', courses: ['History', 'Art'] },
  { id: 'demo-009', name: 'Student 9', email: 'student9@example.com', phone: '000-000-0009', enrollmentDate: '2024-08-25T00:00:00.000Z', status: 'Graduated', section: 'Section C', courses: ['Computer Studies'] },
  { id: 'demo-010', name: 'Student 10', email: 'student10@example.com', phone: '000-000-0010', enrollmentDate: '2024-09-09T00:00:00.000Z', status: 'Active', section: 'Section C', courses: ['English', 'Science'] },
  { id: 'demo-011', name: 'Student 11', email: 'student11@example.com', phone: '000-000-0011', enrollmentDate: '2024-10-14T00:00:00.000Z', status: 'Active', section: 'Section C', courses: ['Geography'] },
  { id: 'demo-012', name: 'Student 12', email: 'student12@example.com', phone: '000-000-0012', enrollmentDate: '2024-11-21T00:00:00.000Z', status: 'Inactive', section: 'Section C', courses: ['Mathematics', 'Computer Studies'] },
]

export const mockTeachers = [
  { id: 'demo-teacher-001', name: 'Teacher 1', email: 'teacher1@example.com', phone: '000-100-0001', subjects: ['Mathematics', 'Science'], sections: ['Section A', 'Section B'], status: 'Active' },
  { id: 'demo-teacher-002', name: 'Teacher 2', email: 'teacher2@example.com', phone: '000-100-0002', subjects: ['English', 'History'], sections: ['Section B', 'Section C'], status: 'Active' },
  { id: 'demo-teacher-003', name: 'Teacher 3', email: 'teacher3@example.com', phone: '000-100-0003', subjects: ['Art', 'Geography'], sections: ['Section C'], status: 'Inactive' },
]

export const mockClasses = [
  { id: 'class-section-a', name: 'Section A', grade: 'Grade 7', room: 'Room 101', teacherIds: [], studentIds: [], courseIds: ['course-mathematics', 'course-science', 'course-english', 'course-history', 'course-art'] },
  { id: 'class-section-b', name: 'Section B', grade: 'Grade 8', room: 'Room 102', teacherIds: [], studentIds: [], courseIds: ['course-mathematics', 'course-science', 'course-english', 'course-history', 'course-art', 'course-geography', 'course-computer-studies'] },
  { id: 'class-section-c', name: 'Section C', grade: 'Grade 9', room: 'Room 103', teacherIds: [], studentIds: [], courseIds: ['course-mathematics', 'course-science', 'course-english', 'course-geography', 'course-computer-studies'] },
]
