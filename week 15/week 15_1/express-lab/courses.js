// Starting data for the Courses API. It lives in memory, so changes
// (POST, PATCH, DELETE) last until the server restarts.
module.exports = [
  { code: 'CS101', name: 'Introduction to Computer Science', credits: 3, dept: 'CS', instructor: 'Dr. Toshpulatov' },
  { code: 'CS202', name: 'Data Structures', credits: 3, dept: 'CS', instructor: 'Dr. Kim' },
  { code: 'CS305', name: 'Web Programming', credits: 3, dept: 'CS', instructor: 'Dr. Toshpulatov' },
  { code: 'MATH201', name: 'Linear Algebra', credits: 3, dept: 'MATH', instructor: 'Dr. Park' },
  { code: 'ENG110', name: 'Academic English', credits: 2, dept: 'ENG', instructor: 'Prof. Lee' },
];
