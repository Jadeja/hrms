import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useInitials } from '@/hooks/use-initials';
import AppLayout from '@/layouts/app-layout';
import { type BreadcrumbItem, type PaginatedData, type SharedData, type User } from '@/types';
import { Head, router, useForm, usePage } from '@inertiajs/react';
import { AlertCircle, CheckCircle2, Clock, Crown, Edit2, Mail, Plus, RotateCcw, Search, Shield, Users } from 'lucide-react';
import { useState } from 'react';

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Dashboard', href: '/dashboard' },
    { title: 'Employees', href: '/employees' },
];

const DEFAULT_SHIFTS = [
    'General Shift (09:00 AM - 06:00 PM)',
    'Morning Shift (07:00 AM - 04:00 PM)',
    'Evening Shift (01:00 PM - 10:00 PM)',
    'Night Shift (09:00 PM - 06:00 AM)',
];

const DEFAULT_DEPARTMENTS = [
    'Engineering',
    'Product & Design',
    'Human Resources',
    'Finance & Accounts',
    'Sales & Marketing',
    'Operations',
    'Executive',
];

interface ManagerOption {
    id: number;
    name: string;
    email: string;
    job_title?: string;
}

interface EmployeesIndexProps {
    employees: PaginatedData<User>;
    roles: string[];
    availableShifts?: string[];
    availableDepartments?: string[];
    availableManagers?: ManagerOption[];
    filters: {
        search?: string;
        role?: string;
    };
}

export default function EmployeesIndex({
    employees,
    roles = [],
    availableShifts = DEFAULT_SHIFTS,
    availableDepartments = DEFAULT_DEPARTMENTS,
    availableManagers = [],
    filters,
}: EmployeesIndexProps) {
    const { flash } = usePage<SharedData>().props;
    const getInitials = useInitials();

    const shifts = availableShifts && availableShifts.length > 0 ? availableShifts : DEFAULT_SHIFTS;
    const departments = availableDepartments && availableDepartments.length > 0 ? availableDepartments : DEFAULT_DEPARTMENTS;

    // Helper to safely extract role string
    const getRoleName = (emp: User): string => {
        const firstRole = emp.roles?.[0];
        if (!firstRole) return 'Employee';
        if (typeof firstRole === 'object' && firstRole !== null && 'name' in firstRole) {
            return String((firstRole as { name: string }).name);
        }
        return String(firstRole);
    };

    // Add Employee Modal
    const [addModalOpen, setAddModalOpen] = useState(false);
    const addForm = useForm({
        name: '',
        email: '',
        password: '',
        role: roles[0] || 'Employee',
        shift: shifts[0],
        department: departments[0] || 'Engineering',
        job_title: '',
        manager_id: '',
    });

    const handleCreateEmployee = (e: React.FormEvent) => {
        e.preventDefault();
        addForm.post('/employees', {
            onSuccess: () => {
                setAddModalOpen(false);
                addForm.reset();
            },
        });
    };

    // Edit Employee Modal
    const [editModalOpen, setEditModalOpen] = useState(false);
    const [editingEmployee, setEditingEmployee] = useState<User | null>(null);
    const editForm = useForm({
        name: '',
        email: '',
        password: '',
        role: 'Employee',
        shift: shifts[0],
        department: 'Engineering',
        job_title: '',
        manager_id: 'none',
    });

    const handleOpenEdit = (emp: User) => {
        setEditingEmployee(emp);
        const role = getRoleName(emp);
        editForm.setData({
            name: emp.name,
            email: emp.email,
            password: '',
            role: roles.includes(role) ? role : roles[0] || 'Employee',
            shift: (emp.shift as string) || shifts[0],
            department: (emp.department as string) || departments[0] || 'Engineering',
            job_title: (emp.job_title as string) || '',
            manager_id: emp.manager_id ? String(emp.manager_id) : 'none',
        });
        editForm.clearErrors();
        setEditModalOpen(true);
    };

    const handleUpdateEmployee = (e: React.FormEvent) => {
        e.preventDefault();
        if (!editingEmployee) return;

        editForm
            .transform((data) => ({
                ...data,
                manager_id: data.manager_id === 'none' ? null : Number(data.manager_id),
            }))
            .put(`/employees/${editingEmployee.id}`, {
                onSuccess: () => {
                    setEditModalOpen(false);
                    setEditingEmployee(null);
                },
            });
    };

    // Search and Role Filters
    const [searchTerm, setSearchTerm] = useState(filters?.search || '');
    const [selectedRole, setSelectedRole] = useState(filters?.role || 'all');

    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault();
        router.get(
            '/employees',
            {
                search: searchTerm || undefined,
                role: selectedRole === 'all' ? undefined : selectedRole,
            },
            { preserveState: true },
        );
    };

    const handleReset = () => {
        setSearchTerm('');
        setSelectedRole('all');
        router.get('/employees', {}, { preserveState: true });
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Employee Directory" />

            <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 p-4 md:p-6">
                {/* Flash Messages */}
                {flash?.success && (
                    <Alert className="border-emerald-500/40 bg-emerald-500/10 text-emerald-900 dark:text-emerald-200">
                        <CheckCircle2 className="size-4 text-emerald-600 dark:text-emerald-400" />
                        <AlertTitle>Success</AlertTitle>
                        <AlertDescription>{flash.success}</AlertDescription>
                    </Alert>
                )}
                {flash?.error && (
                    <Alert className="border-red-500/40 bg-red-500/10 text-red-900 dark:text-red-200">
                        <AlertCircle className="size-4 text-red-600 dark:text-red-400" />
                        <AlertTitle>Notice</AlertTitle>
                        <AlertDescription>{flash.error}</AlertDescription>
                    </Alert>
                )}

                {/* Header with Title and Add Employee Modal */}
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <h1 className="text-2xl font-bold tracking-tight">Employee Directory</h1>
                        <p className="text-muted-foreground text-sm">
                            Manage staff profiles, department assignments, reporting officers, shift schedules, and leave allocations
                        </p>
                    </div>

                    <Dialog open={addModalOpen} onOpenChange={setAddModalOpen}>
                        <DialogTrigger asChild>
                            <Button className="shadow-md">
                                <Plus className="mr-1.5 size-4" />
                                Add Employee
                            </Button>
                        </DialogTrigger>
                        <DialogContent className="sm:max-w-lg">
                            <DialogHeader>
                                <DialogTitle>Add New Employee</DialogTitle>
                                <DialogDescription>
                                    Create a new staff member profile. Default leave quotas will be automatically initialized.
                                </DialogDescription>
                            </DialogHeader>
                            <form onSubmit={handleCreateEmployee} className="space-y-4 pt-2">
                                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                    <div className="space-y-1.5">
                                        <Label htmlFor="emp-name">Full Name</Label>
                                        <Input
                                            id="emp-name"
                                            required
                                            placeholder="e.g. Jane Doe"
                                            value={addForm.data.name}
                                            onChange={(e) => addForm.setData('name', e.target.value)}
                                        />
                                        {addForm.errors.name && <span className="text-xs text-red-500">{addForm.errors.name}</span>}
                                    </div>

                                    <div className="space-y-1.5">
                                        <Label htmlFor="emp-email">Work Email</Label>
                                        <Input
                                            id="emp-email"
                                            type="email"
                                            required
                                            placeholder="jane@company.com"
                                            value={addForm.data.email}
                                            onChange={(e) => addForm.setData('email', e.target.value)}
                                        />
                                        {addForm.errors.email && <span className="text-xs text-red-500">{addForm.errors.email}</span>}
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                    <div className="space-y-1.5">
                                        <Label htmlFor="emp-department">Department</Label>
                                        <Select value={addForm.data.department} onValueChange={(val) => addForm.setData('department', val)}>
                                            <SelectTrigger id="emp-department">
                                                <SelectValue placeholder="Select Department" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                {departments.map((d) => (
                                                    <SelectItem key={d} value={d}>
                                                        {d}
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                    </div>

                                    <div className="space-y-1.5">
                                        <Label htmlFor="emp-jobtitle">Designation / Job Title</Label>
                                        <Input
                                            id="emp-jobtitle"
                                            placeholder="e.g. Senior Software Engineer"
                                            value={addForm.data.job_title}
                                            onChange={(e) => addForm.setData('job_title', e.target.value)}
                                        />
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                    <div className="space-y-1.5">
                                        <Label htmlFor="emp-manager">Reporting Officer / Manager</Label>
                                        <Select value={addForm.data.manager_id} onValueChange={(val) => addForm.setData('manager_id', val)}>
                                            <SelectTrigger id="emp-manager">
                                                <SelectValue placeholder="Select Reporting Manager" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="">None / Direct Executive</SelectItem>
                                                {availableManagers.map((m) => (
                                                    <SelectItem key={m.id} value={String(m.id)}>
                                                        {m.name} {m.job_title ? `(${m.job_title})` : ''}
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                    </div>

                                    <div className="space-y-1.5">
                                        <Label htmlFor="emp-role">Access Role</Label>
                                        <Select value={addForm.data.role} onValueChange={(val) => addForm.setData('role', val)}>
                                            <SelectTrigger id="emp-role">
                                                <SelectValue placeholder="Select Role" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                {roles.map((role) => (
                                                    <SelectItem key={role} value={role}>
                                                        {role}
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                        {addForm.errors.role && <span className="text-xs text-red-500">{addForm.errors.role}</span>}
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                    <div className="space-y-1.5">
                                        <Label htmlFor="emp-shift">Shift Schedule</Label>
                                        <Select value={addForm.data.shift} onValueChange={(val) => addForm.setData('shift', val)}>
                                            <SelectTrigger id="emp-shift">
                                                <SelectValue placeholder="Select Shift" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                {shifts.map((s) => (
                                                    <SelectItem key={s} value={s}>
                                                        {s}
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                        {addForm.errors.shift && <span className="text-xs text-red-500">{addForm.errors.shift}</span>}
                                    </div>

                                    <div className="space-y-1.5">
                                        <Label htmlFor="emp-password">Initial Password</Label>
                                        <Input
                                            id="emp-password"
                                            type="password"
                                            required
                                            placeholder="At least 8 characters"
                                            value={addForm.data.password}
                                            onChange={(e) => addForm.setData('password', e.target.value)}
                                        />
                                        {addForm.errors.password && <span className="text-xs text-red-500">{addForm.errors.password}</span>}
                                    </div>
                                </div>

                                <div className="bg-muted/60 text-muted-foreground space-y-1 rounded-lg p-3 text-xs">
                                    <span className="text-foreground block font-semibold">Included Default Allowances:</span>
                                    <div>• Annual: 15 days • Sick: 10 days</div>
                                    <div>• Casual: 12 days • Unpaid: 30 days</div>
                                </div>

                                <DialogFooter>
                                    <Button type="button" variant="outline" onClick={() => setAddModalOpen(false)}>
                                        Cancel
                                    </Button>
                                    <Button type="submit" disabled={addForm.processing}>
                                        Create Employee
                                    </Button>
                                </DialogFooter>
                            </form>
                        </DialogContent>
                    </Dialog>
                </div>

                {/* Search & Filter Bar */}
                <Card className="shadow-sm">
                    <CardContent className="pt-6">
                        <form onSubmit={handleSearch} className="flex flex-col gap-3 sm:flex-row">
                            <div className="relative flex-1">
                                <Search className="text-muted-foreground absolute top-2.5 left-3 size-4" />
                                <Input
                                    placeholder="Search by name, email, department, or job title..."
                                    className="pl-9"
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                />
                            </div>

                            <Select value={selectedRole} onValueChange={setSelectedRole}>
                                <SelectTrigger className="w-full sm:w-48">
                                    <SelectValue placeholder="All Roles" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">All Roles</SelectItem>
                                    {roles.map((r) => (
                                        <SelectItem key={r} value={r}>
                                            {r}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>

                            <Button type="submit">Filter</Button>
                            <Button type="button" variant="outline" onClick={handleReset}>
                                <RotateCcw className="mr-1 size-4" />
                                Reset
                            </Button>
                        </form>
                    </CardContent>
                </Card>

                {/* Employees Table */}
                <Card className="shadow-sm">
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2 text-lg">
                            <Users className="size-5" />
                            Registered Staff Members ({employees.total})
                        </CardTitle>
                        <CardDescription>Directory of all organization staff, department, manager, and shift schedules</CardDescription>
                    </CardHeader>
                    <CardContent>
                        {employees.data.length === 0 ? (
                            <p className="text-muted-foreground py-10 text-center text-sm">No employees found matching the search criteria.</p>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="w-full text-left text-sm">
                                    <thead className="text-muted-foreground bg-muted/40 border-b text-xs uppercase">
                                        <tr>
                                            <th className="px-4 py-3">Employee</th>
                                            <th className="px-4 py-3">Department & Title</th>
                                            <th className="px-4 py-3">Reports To</th>
                                            <th className="px-4 py-3">Role</th>
                                            <th className="px-4 py-3">Shift Timing</th>
                                            <th className="px-4 py-3">Email</th>
                                            <th className="px-4 py-3 text-right">Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y">
                                        {employees.data.map((emp) => {
                                            const roleName = getRoleName(emp);
                                            const isSysAdmin =
                                                roleName === 'System Admin' ||
                                                (Array.isArray(emp.roles) &&
                                                    emp.roles.some(
                                                        (r: any) => (typeof r === 'object' && r !== null ? r.name : r) === 'System Admin',
                                                    ));
                                            const isHr =
                                                roleName === 'HR Admin' ||
                                                (Array.isArray(emp.roles) &&
                                                    emp.roles.some((r: any) => (typeof r === 'object' && r !== null ? r.name : r) === 'HR Admin'));

                                            return (
                                                <tr key={emp.id} className="hover:bg-muted/20">
                                                    <td className="px-4 py-3">
                                                        <div className="flex items-center gap-3">
                                                            <Avatar className="bg-primary/10 text-primary size-9 rounded-full font-bold">
                                                                <AvatarFallback>{getInitials(emp.name)}</AvatarFallback>
                                                            </Avatar>
                                                            <div>
                                                                <span className="block font-semibold">{emp.name}</span>
                                                                <span className="text-muted-foreground text-xs">ID: #{emp.id}</span>
                                                            </div>
                                                        </div>
                                                    </td>
                                                    <td className="px-4 py-3">
                                                        <span className="text-foreground block text-xs font-medium">
                                                            {(emp.job_title as string) || 'Team Member'}
                                                        </span>
                                                        <Badge variant="outline" className="mt-0.5 text-[10px]">
                                                            {(emp.department as string) || 'General'}
                                                        </Badge>
                                                    </td>
                                                    <td className="px-4 py-3 text-xs whitespace-nowrap">
                                                        {emp.manager ? (
                                                            <span className="text-foreground flex items-center gap-1 font-semibold">
                                                                <Crown className="size-3 shrink-0 text-amber-500" />
                                                                {emp.manager.name}
                                                            </span>
                                                        ) : (
                                                            <span className="text-muted-foreground italic">Direct / None</span>
                                                        )}
                                                    </td>
                                                    <td className="px-4 py-3">
                                                        <Badge
                                                            variant="outline"
                                                            className={
                                                                isSysAdmin
                                                                    ? 'border-purple-500/40 bg-purple-500/10 text-purple-600'
                                                                    : isHr
                                                                      ? 'border-blue-500/40 bg-blue-500/10 text-blue-600'
                                                                      : 'border-neutral-500/40 text-neutral-600'
                                                            }
                                                        >
                                                            <Shield className="mr-1 size-3" />
                                                            {roleName}
                                                        </Badge>
                                                    </td>
                                                    <td className="px-4 py-3">
                                                        <Badge variant="secondary" className="bg-muted text-xs font-normal whitespace-nowrap">
                                                            <Clock className="text-primary mr-1.5 size-3" />
                                                            {(emp.shift as string) || shifts[0]}
                                                        </Badge>
                                                    </td>
                                                    <td className="text-muted-foreground px-4 py-3 text-xs">
                                                        <div className="flex items-center gap-1.5">
                                                            <Mail className="size-3.5" />
                                                            {emp.email}
                                                        </div>
                                                    </td>
                                                    <td className="px-4 py-3 text-right">
                                                        <Button
                                                            variant="outline"
                                                            size="sm"
                                                            className="h-8 gap-1.5 text-xs"
                                                            onClick={() => handleOpenEdit(emp)}
                                                        >
                                                            <Edit2 className="size-3.5" />
                                                            Edit
                                                        </Button>
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                            </div>
                        )}

                        {/* Pagination Links */}
                        {employees.last_page > 1 && (
                            <div className="mt-4 flex items-center justify-between border-t pt-4">
                                <span className="text-muted-foreground text-xs">
                                    Showing page {employees.current_page} of {employees.last_page}
                                </span>
                                <div className="flex gap-1">
                                    {employees.links.map((link, idx) => (
                                        <Button
                                            key={idx}
                                            variant={link.active ? 'default' : 'outline'}
                                            size="sm"
                                            disabled={!link.url}
                                            onClick={() => link.url && router.get(link.url, {}, { preserveState: true })}
                                            dangerouslySetInnerHTML={{ __html: link.label }}
                                        />
                                    ))}
                                </div>
                            </div>
                        )}
                    </CardContent>
                </Card>

                {/* Edit Employee Dialog Modal */}
                {editingEmployee && (
                    <Dialog open={editModalOpen} onOpenChange={setEditModalOpen}>
                        <DialogContent className="sm:max-w-lg">
                            <DialogHeader>
                                <DialogTitle>Edit Employee: {editingEmployee.name}</DialogTitle>
                                <DialogDescription>
                                    Update personal info, department, reporting officer, shift timing, or credentials.
                                </DialogDescription>
                            </DialogHeader>
                            <form onSubmit={handleUpdateEmployee} className="space-y-4 pt-2">
                                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                    <div className="space-y-1.5">
                                        <Label htmlFor="edit-name">Full Name</Label>
                                        <Input
                                            id="edit-name"
                                            required
                                            value={editForm.data.name}
                                            onChange={(e) => editForm.setData('name', e.target.value)}
                                        />
                                        {editForm.errors.name && <span className="text-xs text-red-500">{editForm.errors.name}</span>}
                                    </div>

                                    <div className="space-y-1.5">
                                        <Label htmlFor="edit-email">Work Email</Label>
                                        <Input
                                            id="edit-email"
                                            type="email"
                                            required
                                            value={editForm.data.email}
                                            onChange={(e) => editForm.setData('email', e.target.value)}
                                        />
                                        {editForm.errors.email && <span className="text-xs text-red-500">{editForm.errors.email}</span>}
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                    <div className="space-y-1.5">
                                        <Label htmlFor="edit-dept">Department</Label>
                                        <Select value={editForm.data.department} onValueChange={(val) => editForm.setData('department', val)}>
                                            <SelectTrigger id="edit-dept">
                                                <SelectValue placeholder="Select Department" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                {departments.map((d) => (
                                                    <SelectItem key={d} value={d}>
                                                        {d}
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                    </div>

                                    <div className="space-y-1.5">
                                        <Label htmlFor="edit-job">Designation / Job Title</Label>
                                        <Input
                                            id="edit-job"
                                            value={editForm.data.job_title}
                                            onChange={(e) => editForm.setData('job_title', e.target.value)}
                                        />
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                    <div className="space-y-1.5">
                                        <Label htmlFor="edit-manager">Reporting Officer / Manager</Label>
                                        <Select value={editForm.data.manager_id} onValueChange={(val) => editForm.setData('manager_id', val)}>
                                            <SelectTrigger id="edit-manager">
                                                <SelectValue placeholder="Select Manager" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="none">None / Direct Executive</SelectItem>
                                                {availableManagers
                                                    .filter((m) => m.id !== editingEmployee.id)
                                                    .map((m) => (
                                                        <SelectItem key={m.id} value={String(m.id)}>
                                                            {m.name} {m.job_title ? `(${m.job_title})` : ''}
                                                        </SelectItem>
                                                    ))}
                                            </SelectContent>
                                        </Select>
                                    </div>

                                    <div className="space-y-1.5">
                                        <Label htmlFor="edit-role">Access Role</Label>
                                        <Select value={editForm.data.role} onValueChange={(val) => editForm.setData('role', val)}>
                                            <SelectTrigger id="edit-role">
                                                <SelectValue placeholder="Select Role" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                {roles.map((role) => (
                                                    <SelectItem key={role} value={role}>
                                                        {role}
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                        {editForm.errors.role && <span className="text-xs text-red-500">{editForm.errors.role}</span>}
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                    <div className="space-y-1.5">
                                        <Label htmlFor="edit-shift">Shift Schedule</Label>
                                        <Select value={editForm.data.shift} onValueChange={(val) => editForm.setData('shift', val)}>
                                            <SelectTrigger id="edit-shift">
                                                <SelectValue placeholder="Select Shift" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                {shifts.map((s) => (
                                                    <SelectItem key={s} value={s}>
                                                        {s}
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                        {editForm.errors.shift && <span className="text-xs text-red-500">{editForm.errors.shift}</span>}
                                    </div>

                                    <div className="space-y-1.5">
                                        <Label htmlFor="edit-password">
                                            New Password <span className="text-muted-foreground text-xs font-normal">(optional)</span>
                                        </Label>
                                        <Input
                                            id="edit-password"
                                            type="password"
                                            placeholder="Leave empty to keep existing password"
                                            value={editForm.data.password}
                                            onChange={(e) => editForm.setData('password', e.target.value)}
                                        />
                                        {editForm.errors.password && <span className="text-xs text-red-500">{editForm.errors.password}</span>}
                                    </div>
                                </div>

                                <DialogFooter>
                                    <Button
                                        type="button"
                                        variant="outline"
                                        onClick={() => {
                                            setEditModalOpen(false);
                                            setEditingEmployee(null);
                                        }}
                                    >
                                        Cancel
                                    </Button>
                                    <Button type="submit" disabled={editForm.processing}>
                                        Save Changes
                                    </Button>
                                </DialogFooter>
                            </form>
                        </DialogContent>
                    </Dialog>
                )}
            </div>
        </AppLayout>
    );
}
