// TODO: Implement Academic types
export interface Department {
  id: number;
  name: string;
  code: string;
  description?: string;
  headOfDepartmentId?: number;
}

export interface Course {
  id: number;
  courseCode: string;
  name: string;
  description?: string;
  credits: number;
  departmentId: number;
  facultyId?: number;
  maxStudents: number;
}

export interface Enrollment {
  id: number;
  studentId: number;
  courseId: number;
  semesterId: number;
  enrollmentDate: string;
  status: string;
}

export interface Attendance {
  id: number;
  studentId: number;
  courseId: number;
  date: string;
  status: 'present' | 'absent' | 'late' | 'excused';
  remarks?: string;
}

export interface Grade {
  id: number;
  studentId: number;
  courseId: number;
  assessmentType: string;
  marksObtained: number;
  maxMarks: number;
  gradeLetter?: string;
  gradePoint?: number;
}

export interface Semester {
  id: number;
  name: string;
  academicYear: string;
  startDate: string;
  endDate: string;
  isCurrent: boolean;
}
