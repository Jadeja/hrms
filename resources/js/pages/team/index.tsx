import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { useInitials } from '@/hooks/use-initials';
import AppLayout from '@/layouts/app-layout';
import { formatDateRange, formatDateWithWeekday } from '@/lib/utils';
import { type BreadcrumbItem, type PaginatedData, type SharedData } from '@/types';
import { Head, router, usePage } from '@inertiajs/react';
import {
    Briefcase,
    Building2,
    Calendar,
    CalendarOff,
    Clock,
    Crown,
    Mail,
    Repeat,
    RotateCcw,
    Search,
    Sparkles,
    UserCheck,
    Users,
    UsersRound,
} from 'lucide-react';
import { useState } from 'react';

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Dashboard', href: '/dashboard' },
    { title: 'My Team', href: '/team' },
];

interface ManagerProfile {
    id: number;
    name: string;
    email: string;
    department: string;
    job_title: string;
    shift: string;
    roles: string[];
    today_status: 'clocked_in' | 'shift_completed' | 'on_leave' | 'offline';
}

interface TeamMemberProfile {
    id: number;
    name: string;
    email: string;
    department: string;
    job_title: string;
    shift: string;
    is_current_user: boolean;
    roles: string[];
    manager?: {
        id: number;
        name: string;
    } | null;
    today_status: 'clocked_in' | 'shift_completed' | 'on_leave' | 'offline';
}

interface DepartmentLeaveDayOff {
    id: number;
    user_id: number;
    user_name: string;
    job_title: string;
    leave_type: string;
    start_date: string;
    end_date: string;
    days: number;
    reason: string;
}

interface DepartmentHolidayDayOff {
    id: number;
    name: string;
    date: string;
    is_recurring: boolean;
}

interface DepartmentDayOffsData {
    department: string;
    month: string;
    month_label: string;
    leaves: DepartmentLeaveDayOff[];
    holidays: DepartmentHolidayDayOff[];
}

interface TeamIndexProps {
    manager: ManagerProfile | null;
    directReports: TeamMemberProfile[];
    members: PaginatedData<TeamMemberProfile>;
    departments: string[];
    isHrOrAdmin: boolean;
    userDepartment: string;
    departmentDayOffs: DepartmentDayOffsData;
    stats: {
        total_members: number;
        present_today: number;
        on_leave_today: number;
        departments_count: number;
    };
    filters: {
        department: string;
        search?: string;
        month?: string;
    };
}

export default function TeamIndex({
    manager,
    directReports = [],
    members,
    departments = [],
    isHrOrAdmin,
    userDepartment,
    departmentDayOffs,
    stats,
    filters,
}: TeamIndexProps) {
    const { auth } = usePage<SharedData>().props;
    const currentUser = auth?.user;
    const getInitials = useInitials();

    const [selectedDept, setSelectedDept] = useState(filters.department || (isHrOrAdmin ? 'all' : userDepartment));
    const [searchTerm, setSearchTerm] = useState(filters.search || '');
    const [selectedMonth, setSelectedMonth] = useState(filters.month || departmentDayOffs?.month || new Date().toISOString().slice(0, 7));

    const applyFilters = (dept?: string, monthOverride?: string) => {
        const d = dept !== undefined ? dept : selectedDept;
        const m = monthOverride !== undefined ? monthOverride : selectedMonth;
        router.get(
            '/team',
            {
                department: isHrOrAdmin && d !== 'all' ? d : undefined,
                search: searchTerm || undefined,
                month: m || undefined,
            },
            { preserveState: true, preserveScroll: true },
        );
    };

    const handleDeptChange = (dept: string) => {
        setSelectedDept(dept);
        applyFilters(dept, selectedMonth);
    };

    const handleMonthChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const m = e.target.value;
        setSelectedMonth(m);
        applyFilters(selectedDept, m);
    };

    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault();
        applyFilters();
    };

    const handleReset = () => {
        const defaultDept = isHrOrAdmin ? 'all' : userDepartment;
        setSelectedDept(defaultDept);
        setSearchTerm('');
        router.get('/team', { month: selectedMonth }, { preserveState: true });
    };

    const renderStatusBadge = (status: string) => {
        switch (status) {
            case 'clocked_in':
                return (
                    <Badge variant="outline" className="gap-1 border-emerald-500/40 bg-emerald-500/10 text-[11px] text-emerald-600">
                        <span className="size-1.5 animate-pulse rounded-full bg-emerald-500" />
                        Clocked In
                    </Badge>
                );
            case 'shift_completed':
                return (
                    <Badge variant="outline" className="border-neutral-500/40 text-[11px] text-neutral-600">
                        Shift Completed
                    </Badge>
                );
            case 'on_leave':
                return (
                    <Badge variant="outline" className="border-amber-500/40 bg-amber-500/10 text-[11px] text-amber-600">
                        On Leave Today
                    </Badge>
                );
            default:
                return (
                    <Badge variant="outline" className="text-muted-foreground border-neutral-400/40 text-[11px]">
                        Not Checked In
                    </Badge>
                );
        }
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="My Team & Department Day-Offs" />

            <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 p-4 md:p-6">
                {/* Header */}
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <h1 className="text-2xl font-bold tracking-tight">
                            {isHrOrAdmin ? 'My Team & Organization' : `${userDepartment} Team`}
                        </h1>
                        <p className="text-muted-foreground text-sm">
                            {isHrOrAdmin
                                ? 'View your reporting officer, direct reports, and collaborate across departments'
                                : `View your reporting manager, ${userDepartment} teammates, and monthly department day-offs`}
                        </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        <Badge variant="outline" className="px-3 py-1 font-medium">
                            <Briefcase className="text-primary mr-1.5 size-3.5" />
                            {userDepartment}
                        </Badge>
                        <Badge variant="secondary" className="px-3 py-1 font-medium">
                            <Building2 className="text-primary mr-1.5 size-3.5" />
                            {currentUser?.tenant?.name || 'Organization'}
                        </Badge>
                    </div>
                </div>

                {/* Team Metrics Summary */}
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                    <Card className="shadow-xs">
                        <CardHeader className="flex flex-row items-center justify-between pb-2">
                            <CardTitle className="text-muted-foreground text-xs font-medium">
                                {isHrOrAdmin ? 'Total Team Members' : 'Department Members'}
                            </CardTitle>
                            <Users className="text-primary size-4" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">{stats.total_members}</div>
                            <p className="text-muted-foreground mt-1 text-[11px]">
                                {isHrOrAdmin ? 'In your organization' : `In ${userDepartment}`}
                            </p>
                        </CardContent>
                    </Card>

                    <Card className="shadow-xs">
                        <CardHeader className="flex flex-row items-center justify-between pb-2">
                            <CardTitle className="text-muted-foreground text-xs font-medium">Present Today</CardTitle>
                            <UserCheck className="size-4 text-emerald-600" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold text-emerald-600">{stats.present_today}</div>
                            <p className="text-muted-foreground mt-1 text-[11px]">Actively working today</p>
                        </CardContent>
                    </Card>

                    <Card className="shadow-xs">
                        <CardHeader className="flex flex-row items-center justify-between pb-2">
                            <CardTitle className="text-muted-foreground text-xs font-medium">On Leave Today</CardTitle>
                            <Calendar className="size-4 text-amber-600" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold text-amber-600">{stats.on_leave_today}</div>
                            <p className="text-muted-foreground mt-1 text-[11px]">Approved time-off</p>
                        </CardContent>
                    </Card>

                    <Card className="shadow-xs">
                        <CardHeader className="flex flex-row items-center justify-between pb-2">
                            <CardTitle className="text-muted-foreground text-xs font-medium">
                                {isHrOrAdmin ? 'Active Departments' : 'Monthly Day-Offs'}
                            </CardTitle>
                            <CalendarOff className="size-4 text-blue-600" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">
                                {isHrOrAdmin
                                    ? stats.departments_count || departments.length
                                    : (departmentDayOffs?.leaves.length ?? 0) + (departmentDayOffs?.holidays.length ?? 0)}
                            </div>
                            <p className="text-muted-foreground mt-1 text-[11px]">
                                {isHrOrAdmin ? 'Functional business units' : `Scheduled in ${departmentDayOffs?.month_label}`}
                            </p>
                        </CardContent>
                    </Card>
                </div>

                {/* Section 1: Reporting Officer / Manager Hero Card */}
                <div className="space-y-3">
                    <div className="flex items-center gap-2">
                        <Crown className="size-4 text-amber-500" />
                        <h2 className="text-muted-foreground text-sm font-semibold tracking-wider uppercase">My Reporting Officer / Manager</h2>
                    </div>

                    {manager ? (
                        <Card className="border-primary/30 from-primary/5 via-card to-card overflow-hidden bg-gradient-to-r shadow-sm">
                            <CardContent className="flex flex-col gap-5 p-6 md:flex-row md:items-center md:justify-between">
                                <div className="flex items-center gap-4">
                                    <Avatar className="bg-primary/10 text-primary border-primary/20 size-16 border-2 text-xl font-bold">
                                        <AvatarFallback>{getInitials(manager.name)}</AvatarFallback>
                                    </Avatar>
                                    <div>
                                        <div className="flex flex-wrap items-center gap-2">
                                            <h3 className="text-xl font-bold">{manager.name}</h3>
                                            <Badge variant="secondary" className="text-xs">
                                                Reporting Manager
                                            </Badge>
                                            {renderStatusBadge(manager.today_status)}
                                        </div>
                                        <p className="text-foreground mt-0.5 text-sm font-medium">{manager.job_title}</p>
                                        <div className="text-muted-foreground mt-2 flex flex-wrap items-center gap-3 text-xs">
                                            <span className="text-foreground flex items-center gap-1 font-medium">
                                                <Briefcase className="text-primary size-3.5" />
                                                {manager.department}
                                            </span>
                                            <span>•</span>
                                            <span className="flex items-center gap-1">
                                                <Mail className="size-3.5" />
                                                {manager.email}
                                            </span>
                                            <span>•</span>
                                            <span className="flex items-center gap-1">
                                                <Clock className="size-3.5" />
                                                {manager.shift}
                                            </span>
                                        </div>
                                    </div>
                                </div>

                                <div className="flex items-center gap-2 pt-2 md:pt-0">
                                    <Button variant="outline" size="sm" asChild>
                                        <a href={`mailto:${manager.email}`}>
                                            <Mail className="mr-1.5 size-4" />
                                            Send Email
                                        </a>
                                    </Button>
                                </div>
                            </CardContent>
                        </Card>
                    ) : (
                        <Card className="bg-muted/30 border-dashed">
                            <CardContent className="flex items-center gap-3 p-5">
                                <div className="bg-primary/10 text-primary flex size-10 items-center justify-center rounded-full">
                                    <Sparkles className="size-5" />
                                </div>
                                <div>
                                    <h3 className="text-sm font-semibold">Executive Level / No Direct Manager Assigned</h3>
                                    <p className="text-muted-foreground text-xs">
                                        You report directly to top leadership or have executive administrative credentials.
                                    </p>
                                </div>
                            </CardContent>
                        </Card>
                    )}
                </div>

                {/* Section 2: Direct Reports (if user manages people) */}
                {directReports.length > 0 && (
                    <div className="space-y-3">
                        <div className="flex items-center gap-2">
                            <UsersRound className="text-primary size-4" />
                            <h2 className="text-muted-foreground text-sm font-semibold tracking-wider uppercase">
                                My Direct Reports ({directReports.length})
                            </h2>
                        </div>

                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                            {directReports.map((report) => (
                                <Card key={report.id} className="border-border/80 shadow-xs">
                                    <CardContent className="flex items-center justify-between p-4">
                                        <div className="flex items-center gap-3">
                                            <Avatar className="size-11 font-semibold">
                                                <AvatarFallback>{getInitials(report.name)}</AvatarFallback>
                                            </Avatar>
                                            <div>
                                                <div className="flex items-center gap-1.5">
                                                    <span className="text-sm leading-tight font-semibold">{report.name}</span>
                                                    {renderStatusBadge(report.today_status)}
                                                </div>
                                                <p className="text-muted-foreground mt-0.5 text-xs">{report.job_title}</p>
                                                <span className="text-muted-foreground mt-0.5 block text-[11px]">{report.department}</span>
                                            </div>
                                        </div>

                                        <Button size="icon" variant="ghost" className="size-8" asChild>
                                            <a href={`mailto:${report.email}`} title={`Email ${report.name}`}>
                                                <Mail className="size-4" />
                                            </a>
                                        </Button>
                                    </CardContent>
                                </Card>
                            ))}
                        </div>
                    </div>
                )}

                {/* Section 3: Department Monthly Day-Offs */}
                <Card className="shadow-sm">
                    <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                            <CardTitle className="flex items-center gap-2 text-lg">
                                <CalendarOff className="text-primary size-5" />
                                {departmentDayOffs.department} — Monthly Day-Offs ({departmentDayOffs.month_label})
                            </CardTitle>
                            <CardDescription>
                                Approved team leaves and company holidays for the {departmentDayOffs.department} department in{' '}
                                {departmentDayOffs.month_label}
                            </CardDescription>
                        </div>

                        <div className="flex items-center gap-2">
                            <label htmlFor="dept-dayoff-month" className="text-muted-foreground text-xs font-medium">
                                Month:
                            </label>
                            <input
                                id="dept-dayoff-month"
                                type="month"
                                value={selectedMonth}
                                onChange={handleMonthChange}
                                className="border-input bg-background rounded-md border px-3 py-1.5 text-xs font-medium shadow-xs"
                            />
                        </div>
                    </CardHeader>
                    <CardContent className="grid gap-6 md:grid-cols-2">
                        {/* Approved Department Leaves */}
                        <div className="space-y-3">
                            <div className="flex items-center justify-between">
                                <h3 className="text-muted-foreground text-xs font-semibold tracking-wider uppercase">
                                    Approved Team Leaves ({departmentDayOffs.leaves.length})
                                </h3>
                            </div>

                            {departmentDayOffs.leaves.length === 0 ? (
                                <div className="bg-muted/30 text-muted-foreground rounded-xl border border-dashed p-6 text-center text-xs">
                                    No approved leaves in {departmentDayOffs.department} for {departmentDayOffs.month_label}.
                                </div>
                            ) : (
                                <div className="space-y-2.5">
                                    {departmentDayOffs.leaves.map((leave) => (
                                        <div
                                            key={leave.id}
                                            className="bg-card hover:bg-muted/20 flex items-center justify-between gap-3 rounded-xl border p-3.5 transition-colors"
                                        >
                                            <div className="flex items-center gap-3">
                                                <Avatar className="bg-amber-500/10 text-amber-700 dark:text-amber-300 size-9 text-xs font-bold">
                                                    <AvatarFallback>{getInitials(leave.user_name)}</AvatarFallback>
                                                </Avatar>
                                                <div>
                                                    <div className="flex items-center gap-2">
                                                        <span className="text-sm font-semibold">{leave.user_name}</span>
                                                        <Badge variant="outline" className="text-[10px] capitalize">
                                                            {leave.leave_type}
                                                        </Badge>
                                                    </div>
                                                    <p className="text-muted-foreground text-xs">{leave.job_title}</p>
                                                </div>
                                            </div>

                                            <div className="text-right">
                                                <span className="block text-xs font-semibold whitespace-nowrap">
                                                    {formatDateRange(leave.start_date, leave.end_date)}
                                                </span>
                                                <span className="text-muted-foreground text-[11px]">
                                                    {leave.days} {leave.days === 1 ? 'day' : 'days'}
                                                </span>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>

                        {/* Company Holidays in Month */}
                        <div className="space-y-3">
                            <div className="flex items-center justify-between">
                                <h3 className="text-muted-foreground text-xs font-semibold tracking-wider uppercase">
                                    Company Holidays ({departmentDayOffs.holidays.length})
                                </h3>
                            </div>

                            {departmentDayOffs.holidays.length === 0 ? (
                                <div className="bg-muted/30 text-muted-foreground rounded-xl border border-dashed p-6 text-center text-xs">
                                    No company holidays scheduled for {departmentDayOffs.month_label}.
                                </div>
                            ) : (
                                <div className="space-y-2.5">
                                    {departmentDayOffs.holidays.map((holiday) => (
                                        <div
                                            key={holiday.id}
                                            className="bg-card hover:bg-muted/20 flex items-center justify-between gap-3 rounded-xl border p-3.5 transition-colors"
                                        >
                                            <div className="flex items-center gap-3">
                                                <div className="bg-primary/10 text-primary flex size-9 items-center justify-center rounded-lg">
                                                    <Calendar className="size-4" />
                                                </div>
                                                <div>
                                                    <span className="block text-sm font-semibold">{holiday.name}</span>
                                                    <span className="text-muted-foreground text-xs">{formatDateWithWeekday(holiday.date)}</span>
                                                </div>
                                            </div>

                                            {holiday.is_recurring && (
                                                <Badge variant="outline" className="text-muted-foreground gap-1 text-[10px]">
                                                    <Repeat className="size-3" />
                                                    Annual
                                                </Badge>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </CardContent>
                </Card>

                {/* Section 4: Department Team Members Directory */}
                <div className="space-y-4">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                            <h2 className="text-lg font-bold">{isHrOrAdmin ? 'Team Directory' : `${userDepartment} Team Members`}</h2>
                            <p className="text-muted-foreground text-xs">
                                {isHrOrAdmin
                                    ? 'Browse colleagues by department, role, or shift'
                                    : `Colleagues in your ${userDepartment} department`}
                            </p>
                        </div>
                    </div>

                    {/* Department Pills (HR/System Admin only) */}
                    {isHrOrAdmin && (
                        <div className="flex flex-wrap items-center gap-1.5 border-b pb-3">
                            <button
                                type="button"
                                onClick={() => handleDeptChange('all')}
                                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
                                    selectedDept === 'all'
                                        ? 'bg-primary text-primary-foreground shadow-xs'
                                        : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                                }`}
                            >
                                All Departments ({stats.total_members})
                            </button>

                            {departments.map((dept) => (
                                <button
                                    key={dept}
                                    type="button"
                                    onClick={() => handleDeptChange(dept)}
                                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
                                        selectedDept === dept
                                            ? 'bg-primary text-primary-foreground shadow-xs'
                                            : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                                    }`}
                                >
                                    {dept}
                                </button>
                            ))}
                        </div>
                    )}

                    {/* Search Toolbar */}
                    <form onSubmit={handleSearch} className="flex gap-2">
                        <div className="relative flex-1">
                            <Search className="text-muted-foreground absolute top-2.5 left-3 size-4" />
                            <Input
                                placeholder={
                                    isHrOrAdmin
                                        ? 'Search colleagues by name, role, or title...'
                                        : `Search ${userDepartment} colleagues by name or title...`
                                }
                                className="pl-9"
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                            />
                        </div>
                        <Button type="submit">Search</Button>
                        <Button type="button" variant="outline" onClick={handleReset}>
                            <RotateCcw className="mr-1 size-4" />
                            Reset
                        </Button>
                    </form>

                    {/* Team Members Grid */}
                    {members.data.length === 0 ? (
                        <Card>
                            <CardContent className="text-muted-foreground py-12 text-center text-sm">
                                <Users className="text-muted-foreground/60 mx-auto mb-2 size-8" />
                                <p className="font-semibold">No team members found</p>
                                <p className="mt-1 text-xs">Try adjusting your search keyword.</p>
                            </CardContent>
                        </Card>
                    ) : (
                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                            {members.data.map((member) => (
                                <Card
                                    key={member.id}
                                    className={`border-border/80 shadow-xs transition-all hover:shadow-md ${
                                        member.is_current_user ? 'ring-primary/20 bg-primary/5 ring-2' : ''
                                    }`}
                                >
                                    <CardContent className="space-y-3 p-5">
                                        <div className="flex items-start justify-between gap-3">
                                            <div className="flex items-center gap-3">
                                                <Avatar className="bg-primary/10 text-primary size-12 font-bold">
                                                    <AvatarFallback>{getInitials(member.name)}</AvatarFallback>
                                                </Avatar>
                                                <div>
                                                    <div className="flex items-center gap-1.5">
                                                        <h3 className="text-sm leading-tight font-bold">{member.name}</h3>
                                                        {member.is_current_user && (
                                                            <Badge variant="secondary" className="px-1.5 py-0 text-[10px]">
                                                                You
                                                            </Badge>
                                                        )}
                                                    </div>
                                                    <p className="text-muted-foreground mt-0.5 text-xs">{member.job_title}</p>
                                                    <Badge variant="outline" className="mt-1 text-[10px]">
                                                        {member.department}
                                                    </Badge>
                                                </div>
                                            </div>

                                            {renderStatusBadge(member.today_status)}
                                        </div>

                                        <div className="bg-muted/40 text-muted-foreground space-y-1.5 rounded-lg p-2.5 text-[11px]">
                                            <div className="flex items-center justify-between">
                                                <span>Shift:</span>
                                                <span className="text-foreground font-medium">{member.shift}</span>
                                            </div>
                                            {member.manager && (
                                                <div className="flex items-center justify-between">
                                                    <span>Reports To:</span>
                                                    <span className="text-foreground flex items-center gap-1 font-semibold">
                                                        <Crown className="size-3 text-amber-500" />
                                                        {member.manager.name}
                                                    </span>
                                                </div>
                                            )}
                                        </div>

                                        <div className="border-border/60 flex items-center justify-between border-t pt-3 text-xs">
                                            <span className="text-muted-foreground flex max-w-[190px] items-center gap-1 truncate text-[11px]">
                                                <Mail className="size-3 shrink-0" />
                                                {member.email}
                                            </span>

                                            <Button size="sm" variant="outline" className="h-7 text-xs" asChild>
                                                <a href={`mailto:${member.email}`}>Contact</a>
                                            </Button>
                                        </div>
                                    </CardContent>
                                </Card>
                            ))}
                        </div>
                    )}

                    {/* Pagination */}
                    {members.last_page > 1 && (
                        <div className="flex items-center justify-between border-t pt-4">
                            <span className="text-muted-foreground text-xs">
                                Showing page {members.current_page} of {members.last_page}
                            </span>
                            <div className="flex gap-1">
                                {members.links.map((link, idx) => (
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
                </div>
            </div>
        </AppLayout>
    );
}
