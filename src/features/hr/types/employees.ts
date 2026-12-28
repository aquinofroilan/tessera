export type EmploymentStatus = 'ACTIVE' | 'ON_LEAVE' | 'TERMINATED';

export type Employee = Readonly<{
  id: string;
  employeeNumber: string;
  firstName: string;
  lastName: string;
  email: string | null;
  jobTitle: string | null;
  departmentId: string | null;
  hireDate: string;
  status: EmploymentStatus;
}>;
