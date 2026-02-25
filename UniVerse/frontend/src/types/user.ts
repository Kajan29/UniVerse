// TODO: Implement User types
export interface User {
  id: number;
  email: string;
  firstName: string;
  lastName: string;
  userType: 'Student' | 'Faculty' | 'Admin';
}

export interface Student extends User {
  studentId: string;
  departmentId: number;
  currentSemester: number;
  status: string;
}

export interface Faculty extends User {
  facultyId: string;
  departmentId: number;
  designation: string;
  specialization?: string;
}

export interface Admin extends User {
  department: string;
  role: string;
}
