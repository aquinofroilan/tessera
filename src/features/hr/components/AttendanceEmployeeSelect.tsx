import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import type { Employee } from '@/src/features/hr/types/employees';

type EmployeeSelectProps = Readonly<{
  id: string;
  employees: readonly Employee[];
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  allowAll?: boolean;
}>;

export const AttendanceEmployeeSelect = ({
  id,
  employees,
  value,
  onChange,
  disabled,
  allowAll,
}: EmployeeSelectProps) => {
  return (
    <div className="grid min-w-0 gap-1.5">
      <Label htmlFor={id}>Employee</Label>
      <Select
        value={value || (allowAll ? 'all' : undefined)}
        onValueChange={(next) => onChange(next === 'all' ? '' : next)}
        disabled={disabled}
      >
        <SelectTrigger id={id} className="w-full">
          <SelectValue placeholder="Select an employee" />
        </SelectTrigger>
        <SelectContent>
          {allowAll && <SelectItem value="all">All employees</SelectItem>}
          {employees.map((employee) => (
            <SelectItem key={employee.id} value={employee.id}>
              {employee.firstName} {employee.lastName} · {employee.employeeNumber}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
};
