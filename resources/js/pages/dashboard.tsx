import { ShiftTimingCard } from '@/components/shift-timing-card';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import AppLayout from '@/layouts/app-layout';
import { type AttendanceRecord, type BreadcrumbItem, type CompanyHoliday, type LeaveBalance, type LeaveRequest, type SharedData } from '@/types';
import { Head, Link, useForm, usePage } from '@inertiajs/react';
import {
    AlertCircle,
    ArrowUpRight,
    Building2,
    Calendar,
    CalendarDays,
    Check,
    CheckCircle2,
    Clock,
    FileText,
    LogIn,
    LogOut,
    Sparkles,
    UserCheck,
    Users,
    X,
} from 'lucide-react';
import { useEffect, useState } from 'react';

const breadcrumbs: BreadcrumbItem[] = [
    {
        title: 'Dashboard',
        href: '/dashboard',
    },
];

interface DashboardProps {
    todayAttendance: AttendanceRecord | null;
    leaveBalances: LeaveBalance[];
    upcomingHolidays: CompanyHoliday[];
    recentAttendances: AttendanceRecord[];
    pendingApprovals: LeaveRequest[];
    stats: {
        days_present_this_month: number;
        pending_leaves_count: number;
        total_leave_balance: number;
        total_employees?: number;
        present_today?: number;
        pending_approvals_count?: number;
        total_tenants?: number;
    };
    hasUsedMonthlyEarlyCheckout?: boolean;
}

export default function Dashboard({
    todayAttendance,
    leaveBalances = [],
    upcomingHolidays = [],
    recentAttendances = [],
    pendingApprovals = [],
    stats,
    hasUsedMonthlyEarlyCheckout = false,
}: DashboardProps) {
    const { auth, flash } = usePage<SharedData>().props;
    const user = auth?.user;
    const isHrOrAdmin = user?.is_hr_admin || user?.is_system_admin;

    // Live clock
    const [currentTime, setCurrentTime] = useState<string>('');
    const [currentDate, setCurrentDate] = useState<string>('');

    useEffect(() => {
        const updateTime = () => {
            const now = new Date();
            setCurrentTime(now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
            setCurrentDate(now.toLocaleDateString([], { weekday: 'long', month: 'short', day: 'numeric', year: 'numeric' }));
        };
        updateTime();
        const interval = setInterval(updateTime, 1000);
        return () => clearInterval(interval);
    }, []);

    // Check-in Form
    const [checkInDialogOpen, setCheckInDialogOpen] = useState(false);
    const checkInForm = useForm({
        notes: '',
    });

    const handleCheckIn = (e: React.FormEvent) => {
        e.preventDefault();
        checkInForm.post('/attendance/check-in', {
            onSuccess: () => {
                setCheckInDialogOpen(false);
                checkInForm.reset();
            },
        });
    };

    // Check-out Form
    const [checkOutDialogOpen, setCheckOutDialogOpen] = useState(false);
    const checkOutForm = useForm({
        is_early_checkout: false,
        early_checkout_reason: '',
    });
    const handleCheckOut = (e?: React.FormEvent) => {
        if (e) {
            e.preventDefault();
        }
        checkOutForm.post('/attendance/check-out', {
            onSuccess: () => {
                setCheckOutDialogOpen(false);
                checkOutForm.reset();
            },
        });
    };

    // Quick Approve / Reject for HR Admin
    const approveForm = useForm({});
    const handleApprove = (id: number) => {
        approveForm.post(`/leaves/requests/${id}/approve`);
    };

    const [rejectDialogOpen, setRejectDialogOpen] = useState<number | null>(null);
    const rejectForm = useForm({
        reason: '',
    });
    const handleReject = (e: React.FormEvent, id: number) => {
        e.preventDefault();
        rejectForm.post(`/leaves/requests/${id}/reject`, {
            onSuccess: () => {
                setRejectDialogOpen(null);
                rejectForm.reset();
            },
        });
    };

    const isCheckedIn = !!todayAttendance?.check_in_at;
    const isCheckedOut = !!todayAttendance?.check_out_at;

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="HRMS Dashboard" />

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

                {/* Hero Greeting Card */}
                <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-neutral-900 via-neutral-800 to-neutral-900 p-6 text-white shadow-xl md:p-8 dark:border dark:border-neutral-800">
                    <div className="bg-primary/20 pointer-events-none absolute top-0 right-0 -mt-10 -mr-10 size-64 rounded-full blur-3xl" />
                    <div className="relative z-10 flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
                        <div>
                            <div className="mb-2 flex flex-wrap items-center gap-2">
                                <Badge variant="secondary" className="border-white/10 bg-white/10 text-white backdrop-blur-md hover:bg-white/20">
                                    <Building2 className="mr-1 size-3" />
                                    {user?.tenant?.name || 'Enterprise'}
                                </Badge>
                                <Badge variant="outline" className="border-white/20 text-white/80">
                                    {user?.roles?.[0] || 'Employee'}
                                </Badge>
                                {user?.department && (
                                    <Badge variant="outline" className="border-white/20 text-white/80">
                                        {user.department}
                                    </Badge>
                                )}
                            </div>
                            <h1 className="text-2xl font-bold tracking-tight md:text-3xl">Welcome back, {user?.name}! 👋</h1>
                            <p className="mt-1 text-sm text-neutral-300">
                                {user?.job_title ? `${user.job_title} • ` : ''}
                                {currentDate} • <span className="text-primary-foreground font-mono">{currentTime}</span>
                            </p>
                            {user?.manager && (
                                <div className="mt-3 flex w-fit flex-wrap items-center gap-2 rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-xs text-neutral-200 backdrop-blur-sm">
                                    <UserCheck className="size-3.5 text-blue-400" />
                                    <span className="text-neutral-400">Reporting Officer:</span>
                                    <span className="font-semibold text-white">{user.manager.name}</span>
                                    {user.manager.job_title && <span className="text-neutral-400">({user.manager.job_title})</span>}
                                    <Link href="/team" className="ml-1 text-blue-300 underline underline-offset-2 hover:text-white">
                                        View Team →
                                    </Link>
                                </div>
                            )}
                        </div>

                        {/* Interactive Clock In/Out Hero Button */}
                        <div className="flex flex-col items-center gap-3 rounded-xl border border-white/10 bg-white/5 p-3 backdrop-blur-md sm:flex-row">
                            <div className="px-2 text-center sm:text-left">
                                <span className="block text-xs font-semibold tracking-wider text-neutral-400 uppercase">Today's Attendance</span>
                                <div className="mt-0.5 flex items-center gap-2">
                                    <div
                                        className={`size-2.5 rounded-full ${
                                            isCheckedIn && !isCheckedOut
                                                ? 'animate-pulse bg-emerald-400'
                                                : isCheckedOut
                                                  ? 'bg-neutral-400'
                                                  : 'bg-amber-400'
                                        }`}
                                    />
                                    <span className="text-sm font-medium">
                                        {isCheckedIn && !isCheckedOut
                                            ? `Clocked In (${todayAttendance?.check_in_at ? new Date(todayAttendance.check_in_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''})`
                                            : isCheckedOut
                                              ? `Clocked Out (${todayAttendance?.total_hours || 0} hrs)`
                                              : 'Not Clocked In'}
                                    </span>
                                </div>
                            </div>

                            <div className="flex w-full gap-2 sm:w-auto">
                                {!isCheckedIn ? (
                                    <Dialog open={checkInDialogOpen} onOpenChange={setCheckInDialogOpen}>
                                        <DialogTrigger asChild>
                                            <Button className="w-full bg-emerald-500 font-medium text-white shadow-md hover:bg-emerald-600 sm:w-auto">
                                                <LogIn className="mr-1.5 size-4" />
                                                Clock In
                                            </Button>
                                        </DialogTrigger>
                                        <DialogContent>
                                            <DialogHeader>
                                                <DialogTitle>Clock In for Today</DialogTitle>
                                                <DialogDescription>
                                                    Record your attendance for {currentDate}. Optional notes can describe your work focus or location.
                                                </DialogDescription>
                                            </DialogHeader>
                                            <form onSubmit={handleCheckIn} className="space-y-4 pt-2">
                                                <div className="space-y-2">
                                                    <Label htmlFor="notes">Work Notes / Location (Optional)</Label>
                                                    <Input
                                                        id="notes"
                                                        placeholder="e.g. Working from Office / Remote"
                                                        value={checkInForm.data.notes}
                                                        onChange={(e) => checkInForm.setData('notes', e.target.value)}
                                                    />
                                                    {checkInForm.errors.attendance && (
                                                        <p className="text-xs text-red-500">{checkInForm.errors.attendance}</p>
                                                    )}
                                                </div>
                                                <DialogFooter>
                                                    <Button type="button" variant="outline" onClick={() => setCheckInDialogOpen(false)}>
                                                        Cancel
                                                    </Button>
                                                    <Button
                                                        type="submit"
                                                        disabled={checkInForm.processing}
                                                        className="bg-emerald-600 text-white hover:bg-emerald-700"
                                                    >
                                                        Confirm Clock In
                                                    </Button>
                                                </DialogFooter>
                                            </form>
                                        </DialogContent>
                                    </Dialog>
                                ) : !isCheckedOut ? (
                                    <Dialog open={checkOutDialogOpen} onOpenChange={setCheckOutDialogOpen}>
                                        <DialogTrigger asChild>
                                            <Button
                                                variant="destructive"
                                                className="w-full font-medium shadow-md sm:w-auto"
                                            >
                                                <LogOut className="mr-1.5 size-4" />
                                                Clock Out
                                            </Button>
                                        </DialogTrigger>
                                        <DialogContent>
                                            <DialogHeader>
                                                <DialogTitle>Clock Out for Today</DialogTitle>
                                                <DialogDescription>
                                                    Confirm recording your departure for {currentDate}.
                                                </DialogDescription>
                                            </DialogHeader>
                                            <form onSubmit={handleCheckOut} className="space-y-4 pt-2">
                                                {user?.tenant?.early_checkout_enabled && (
                                                    <div className="bg-muted/30 space-y-3 rounded-lg border p-3.5">
                                                        <div className="flex items-start justify-between gap-3">
                                                            <div className="space-y-1">
                                                                <div className="flex items-center gap-2">
                                                                    <Label htmlFor="dash-early-co" className="cursor-pointer text-sm font-semibold">
                                                                        Apply 3-Hour Early Checkout
                                                                    </Label>
                                                                    <Badge variant="outline" className="border-purple-500/40 bg-purple-500/10 text-[10px] text-purple-600">
                                                                        Once a Month
                                                                    </Badge>
                                                                </div>
                                                                <p className="text-muted-foreground text-xs">
                                                                    {hasUsedMonthlyEarlyCheckout
                                                                        ? 'You have already used your monthly 3-hour early checkout allowance for this month.'
                                                                        : 'Check out up to 3 hours early using your organization’s monthly allowance (Available: 1/1).'}
                                                                </p>
                                                            </div>
                                                            <input
                                                                id="dash-early-co"
                                                                type="checkbox"
                                                                disabled={hasUsedMonthlyEarlyCheckout}
                                                                checked={checkOutForm.data.is_early_checkout}
                                                                onChange={(e) => checkOutForm.setData('is_early_checkout', e.target.checked)}
                                                                className="text-purple-600 focus:ring-purple-500 mt-0.5 size-4 rounded border-neutral-300 disabled:opacity-40"
                                                            />
                                                        </div>

                                                        {checkOutForm.data.is_early_checkout && (
                                                            <div className="space-y-1.5 border-t pt-2">
                                                                <Label htmlFor="dash-early-reason" className="text-xs font-medium">
                                                                    Early Checkout Reason (Optional)
                                                                </Label>
                                                                <Input
                                                                    id="dash-early-reason"
                                                                    placeholder="e.g. Doctor appointment, family emergency..."
                                                                    value={checkOutForm.data.early_checkout_reason}
                                                                    onChange={(e) => checkOutForm.setData('early_checkout_reason', e.target.value)}
                                                                />
                                                            </div>
                                                        )}
                                                    </div>
                                                )}

                                                <DialogFooter>
                                                    <Button type="button" variant="outline" onClick={() => setCheckOutDialogOpen(false)}>
                                                        Cancel
                                                    </Button>
                                                    <Button
                                                        type="submit"
                                                        variant="destructive"
                                                        disabled={checkOutForm.processing}
                                                    >
                                                        Confirm Clock Out
                                                    </Button>
                                                </DialogFooter>
                                            </form>
                                        </DialogContent>
                                    </Dialog>
                                ) : (
                                    <Badge variant="outline" className="border-white/20 px-3 py-1.5 text-white/80">
                                        Shift Completed
                                    </Badge>
                                )}
                            </div>
                        </div>
                    </div>
                </div>

                {/* Metric Summary Grid */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <Card className="transition-shadow hover:shadow-md">
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-muted-foreground text-sm font-medium">Days Present This Month</CardTitle>
                            <div className="flex size-8 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-600">
                                <Clock className="size-4" />
                            </div>
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">{stats.days_present_this_month}</div>
                            <p className="text-muted-foreground mt-1 text-xs">In {new Date().toLocaleString('default', { month: 'long' })}</p>
                        </CardContent>
                    </Card>

                    <Card className="transition-shadow hover:shadow-md">
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-muted-foreground text-sm font-medium">Available Leave Days</CardTitle>
                            <div className="flex size-8 items-center justify-center rounded-lg bg-blue-500/10 text-blue-600">
                                <CalendarDays className="size-4" />
                            </div>
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">{stats.total_leave_balance}</div>
                            <p className="text-muted-foreground mt-1 text-xs">Across all leave categories</p>
                        </CardContent>
                    </Card>

                    <Card className="transition-shadow hover:shadow-md">
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-muted-foreground text-sm font-medium">My Pending Requests</CardTitle>
                            <div className="flex size-8 items-center justify-center rounded-lg bg-amber-500/10 text-amber-600">
                                <Calendar className="size-4" />
                            </div>
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">{stats.pending_leaves_count}</div>
                            <p className="text-muted-foreground mt-1 text-xs">Awaiting approval</p>
                        </CardContent>
                    </Card>

                    {isHrOrAdmin ? (
                        <Card className="border-primary/20 bg-primary/5 transition-shadow hover:shadow-md">
                            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                <CardTitle className="text-primary text-sm font-medium">Team Approvals Pending</CardTitle>
                                <div className="bg-primary/10 text-primary flex size-8 items-center justify-center rounded-lg">
                                    <Users className="size-4" />
                                </div>
                            </CardHeader>
                            <CardContent>
                                <div className="text-primary text-2xl font-bold">{stats.pending_approvals_count ?? 0}</div>
                                <p className="text-muted-foreground mt-1 text-xs">Requires HR review</p>
                            </CardContent>
                        </Card>
                    ) : (
                        <Card className="transition-shadow hover:shadow-md">
                            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                <CardTitle className="text-muted-foreground text-sm font-medium">Next Company Holiday</CardTitle>
                                <div className="flex size-8 items-center justify-center rounded-lg bg-purple-500/10 text-purple-600">
                                    <Sparkles className="size-4" />
                                </div>
                            </CardHeader>
                            <CardContent>
                                <div className="truncate text-base font-bold">{upcomingHolidays[0]?.name || 'None Upcoming'}</div>
                                <p className="text-muted-foreground mt-1 text-xs">
                                    {upcomingHolidays[0]
                                        ? new Date(upcomingHolidays[0].date).toLocaleDateString([], { month: 'short', day: 'numeric' })
                                        : 'Check back later'}
                                </p>
                            </CardContent>
                        </Card>
                    )}
                </div>

                {/* Main Content 2-Column Layout */}
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                    {/* Left 2 Columns: Leave Balances & Recent Activity / Approvals */}
                    <div className="space-y-6 lg:col-span-2">
                        {/* Leave Balances Card */}
                        <Card>
                            <CardHeader className="flex flex-row items-center justify-between">
                                <div>
                                    <CardTitle>Leave Balances</CardTitle>
                                    <CardDescription>Your current allocated vs used leaves for the year</CardDescription>
                                </div>
                                <Button size="sm" asChild>
                                    <Link href="/leaves">
                                        Apply for Leave
                                        <ArrowUpRight className="ml-1 size-4" />
                                    </Link>
                                </Button>
                            </CardHeader>
                            <CardContent>
                                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-4">
                                    {leaveBalances.map((balance) => {
                                        const available = balance.available_days ?? balance.total_days - balance.used_days;
                                        const percentage = Math.min(100, Math.round((balance.used_days / (balance.total_days || 1)) * 100));

                                        return (
                                            <div
                                                key={balance.id}
                                                className="bg-card/50 hover:bg-muted/30 flex flex-col justify-between rounded-xl border p-4 transition-colors"
                                            >
                                                <div>
                                                    <span className="text-muted-foreground block text-xs font-semibold tracking-wider capitalize uppercase">
                                                        {balance.leave_type} Leave
                                                    </span>
                                                    <div className="mt-1 flex items-baseline gap-1">
                                                        <span className="text-2xl font-bold">{available}</span>
                                                        <span className="text-muted-foreground text-xs">/ {balance.total_days} days</span>
                                                    </div>
                                                </div>
                                                <div className="mt-3">
                                                    <div className="bg-muted h-1.5 w-full overflow-hidden rounded-full">
                                                        <div
                                                            className={`h-full rounded-full ${
                                                                percentage > 80 ? 'bg-red-500' : percentage > 50 ? 'bg-amber-500' : 'bg-emerald-500'
                                                            }`}
                                                            style={{ width: `${percentage}%` }}
                                                        />
                                                    </div>
                                                    <span className="text-muted-foreground mt-1 block text-[11px]">
                                                        {balance.used_days} days used
                                                    </span>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            </CardContent>
                        </Card>

                        {/* Pending Approvals Table for HR Admin */}
                        {isHrOrAdmin && pendingApprovals.length > 0 && (
                            <Card className="border-primary/20 shadow-sm">
                                <CardHeader className="flex flex-row items-center justify-between">
                                    <div>
                                        <CardTitle className="text-primary flex items-center gap-2">
                                            <Users className="size-5" />
                                            Pending Leave Approvals
                                        </CardTitle>
                                        <CardDescription>Review and respond to pending employee requests</CardDescription>
                                    </div>
                                    <Button variant="ghost" size="sm" asChild>
                                        <Link href="/leaves">View all</Link>
                                    </Button>
                                </CardHeader>
                                <CardContent>
                                    <div className="overflow-x-auto">
                                        <table className="w-full text-left text-sm">
                                            <thead className="text-muted-foreground border-b text-xs uppercase">
                                                <tr>
                                                    <th className="px-3 py-2.5">Employee</th>
                                                    <th className="px-3 py-2.5">Type</th>
                                                    <th className="px-3 py-2.5">Dates</th>
                                                    <th className="px-3 py-2.5">Days</th>
                                                    <th className="px-3 py-2.5 text-right">Actions</th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y">
                                                {pendingApprovals.map((req) => (
                                                    <tr key={req.id} className="hover:bg-muted/30">
                                                        <td className="px-3 py-3 font-medium">{req.user?.name || `User #${req.user_id}`}</td>
                                                        <td className="px-3 py-3 capitalize">
                                                            <Badge variant="outline">{req.leave_type}</Badge>
                                                        </td>
                                                        <td className="text-muted-foreground px-3 py-3 text-xs whitespace-nowrap">
                                                            {req.start_date} to {req.end_date}
                                                        </td>
                                                        <td className="px-3 py-3 font-semibold">{req.days}</td>
                                                        <td className="px-3 py-3 text-right">
                                                            <div className="flex items-center justify-end gap-1.5">
                                                                <Button
                                                                    size="sm"
                                                                    variant="outline"
                                                                    className="h-8 text-emerald-600 hover:bg-emerald-50 hover:text-emerald-700 dark:hover:bg-emerald-950/40"
                                                                    onClick={() => handleApprove(req.id)}
                                                                    disabled={approveForm.processing}
                                                                >
                                                                    <Check className="mr-1 size-3.5" />
                                                                    Approve
                                                                </Button>
                                                                <Button
                                                                    size="sm"
                                                                    variant="outline"
                                                                    className="h-8 text-red-600 hover:bg-red-50 hover:text-red-700 dark:hover:bg-red-950/40"
                                                                    onClick={() => setRejectDialogOpen(req.id)}
                                                                >
                                                                    <X className="mr-1 size-3.5" />
                                                                    Reject
                                                                </Button>
                                                            </div>
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                </CardContent>
                            </Card>
                        )}

                        {/* Recent Attendance Logs */}
                        <Card>
                            <CardHeader className="flex flex-row items-center justify-between">
                                <div>
                                    <CardTitle>Recent Attendance History</CardTitle>
                                    <CardDescription>Your logged shifts from recent workdays</CardDescription>
                                </div>
                                <Button variant="ghost" size="sm" asChild>
                                    <Link href="/attendance">Full History</Link>
                                </Button>
                            </CardHeader>
                            <CardContent>
                                {recentAttendances.length === 0 ? (
                                    <p className="text-muted-foreground py-6 text-center text-sm">
                                        No recent attendance records found. Clock in to record your day!
                                    </p>
                                ) : (
                                    <div className="overflow-x-auto">
                                        <table className="w-full text-left text-sm">
                                            <thead className="text-muted-foreground border-b text-xs uppercase">
                                                <tr>
                                                    <th className="px-3 py-2.5">Date</th>
                                                    <th className="px-3 py-2.5">Clock In</th>
                                                    <th className="px-3 py-2.5">Clock Out</th>
                                                    <th className="px-3 py-2.5">Hours</th>
                                                    <th className="px-3 py-2.5">Status</th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y">
                                                {recentAttendances.map((rec) => (
                                                    <tr key={rec.id} className="hover:bg-muted/30">
                                                        <td className="px-3 py-3 font-medium whitespace-nowrap">
                                                            {new Date(rec.date).toLocaleDateString([], {
                                                                month: 'short',
                                                                day: 'numeric',
                                                                weekday: 'short',
                                                            })}
                                                        </td>
                                                        <td className="text-muted-foreground px-3 py-3">
                                                            {rec.check_in_at
                                                                ? new Date(rec.check_in_at).toLocaleTimeString([], {
                                                                      hour: '2-digit',
                                                                      minute: '2-digit',
                                                                  })
                                                                : '-'}
                                                        </td>
                                                        <td className="text-muted-foreground px-3 py-3">
                                                            {rec.check_out_at
                                                                ? new Date(rec.check_out_at).toLocaleTimeString([], {
                                                                      hour: '2-digit',
                                                                      minute: '2-digit',
                                                                  })
                                                                : '-'}
                                                        </td>
                                                        <td className="px-3 py-3 font-mono">{rec.total_hours ? `${rec.total_hours}h` : '-'}</td>
                                                        <td className="px-3 py-3">
                                                            <div className="flex items-center gap-1.5 flex-wrap">
                                                                <Badge
                                                                    variant="outline"
                                                                    className={
                                                                        rec.status === 'present'
                                                                            ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-600 capitalize'
                                                                            : rec.status === 'half_day'
                                                                              ? 'border-amber-500/40 bg-amber-500/10 text-amber-600 capitalize'
                                                                              : 'border-neutral-500/40 text-neutral-600 capitalize'
                                                                    }
                                                                >
                                                                    {rec.status}
                                                                </Badge>
                                                                {rec.is_early_checkout && (
                                                                    <Badge
                                                                        variant="outline"
                                                                        className="border-purple-500/40 bg-purple-500/10 text-[10px] text-purple-600"
                                                                    >
                                                                        3h Early Out
                                                                    </Badge>
                                                                )}
                                                            </div>
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                )}
                            </CardContent>
                        </Card>
                    </div>

                    {/* Right Column: Upcoming Holidays & Fast Links */}
                    <div className="space-y-6">
                        {/* Keka Shift Timing & Schedule Card */}
                        <ShiftTimingCard shift={user?.shift} attendanceRecord={todayAttendance} />

                        {/* Upcoming Holidays Card */}
                        <Card>
                            <CardHeader className="flex flex-row items-center justify-between pb-3">
                                <CardTitle className="flex items-center gap-2">
                                    <Calendar className="text-primary size-4" />
                                    Upcoming Holidays
                                </CardTitle>
                                <Button variant="ghost" size="sm" asChild>
                                    <Link href="/holidays">Calendar</Link>
                                </Button>
                            </CardHeader>
                            <CardContent className="space-y-3">
                                {upcomingHolidays.length === 0 ? (
                                    <p className="text-muted-foreground py-4 text-center text-sm">No upcoming holidays scheduled.</p>
                                ) : (
                                    upcomingHolidays.map((holiday) => {
                                        const hDate = new Date(holiday.date);
                                        const now = new Date();
                                        const diffDays = Math.ceil((hDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));

                                        return (
                                            <div
                                                key={holiday.id}
                                                className="bg-card/60 hover:bg-muted/40 flex items-center justify-between rounded-lg border p-3 transition-colors"
                                            >
                                                <div className="flex items-center gap-3">
                                                    <div className="bg-primary/10 text-primary flex size-10 flex-col items-center justify-center rounded-lg font-bold">
                                                        <span className="text-[10px] leading-none uppercase">
                                                            {hDate.toLocaleString('default', { month: 'short' })}
                                                        </span>
                                                        <span className="mt-0.5 text-sm leading-none">{hDate.getDate()}</span>
                                                    </div>
                                                    <div>
                                                        <span className="block text-sm leading-tight font-semibold">{holiday.name}</span>
                                                        <span className="text-muted-foreground text-xs">
                                                            {hDate.toLocaleDateString([], { weekday: 'long' })}
                                                        </span>
                                                    </div>
                                                </div>
                                                <Badge variant="secondary" className="text-xs">
                                                    {diffDays === 0 ? 'Today' : diffDays === 1 ? 'Tomorrow' : `In ${diffDays}d`}
                                                </Badge>
                                            </div>
                                        );
                                    })
                                )}
                            </CardContent>
                        </Card>

                        {/* Quick Module Shortcuts */}
                        <Card>
                            <CardHeader>
                                <CardTitle>Quick Access</CardTitle>
                                <CardDescription>Key management & self-service links</CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-2">
                                <Link
                                    href="/attendance"
                                    className="hover:bg-muted/50 flex items-center justify-between rounded-lg border p-3 transition-colors"
                                >
                                    <div className="flex items-center gap-3">
                                        <Clock className="size-4 text-emerald-600" />
                                        <span className="text-sm font-medium">Daily Punch Records</span>
                                    </div>
                                    <ArrowUpRight className="text-muted-foreground size-4" />
                                </Link>

                                <Link
                                    href="/team"
                                    className="hover:bg-muted/50 flex items-center justify-between rounded-lg border p-3 transition-colors"
                                >
                                    <div className="flex items-center gap-3">
                                        <Users className="size-4 text-indigo-600" />
                                        <span className="text-sm font-medium">My Team & Reporting</span>
                                    </div>
                                    <ArrowUpRight className="text-muted-foreground size-4" />
                                </Link>

                                <Link
                                    href="/documents"
                                    className="hover:bg-muted/50 flex items-center justify-between rounded-lg border p-3 transition-colors"
                                >
                                    <div className="flex items-center gap-3">
                                        <FileText className="size-4 text-amber-600" />
                                        <span className="text-sm font-medium">Document Vault</span>
                                    </div>
                                    <ArrowUpRight className="text-muted-foreground size-4" />
                                </Link>

                                <Link
                                    href="/leaves"
                                    className="hover:bg-muted/50 flex items-center justify-between rounded-lg border p-3 transition-colors"
                                >
                                    <div className="flex items-center gap-3">
                                        <CalendarDays className="size-4 text-blue-600" />
                                        <span className="text-sm font-medium">Apply / Track Leaves</span>
                                    </div>
                                    <ArrowUpRight className="text-muted-foreground size-4" />
                                </Link>

                                {isHrOrAdmin && (
                                    <>
                                        <Link
                                            href="/employees"
                                            className="hover:bg-muted/50 flex items-center justify-between rounded-lg border p-3 transition-colors"
                                        >
                                            <div className="flex items-center gap-3">
                                                <Users className="size-4 text-purple-600" />
                                                <span className="text-sm font-medium">Employee Directory</span>
                                            </div>
                                            <ArrowUpRight className="text-muted-foreground size-4" />
                                        </Link>

                                        <Link
                                            href="/reports"
                                            className="hover:bg-muted/50 flex items-center justify-between rounded-lg border p-3 transition-colors"
                                        >
                                            <div className="flex items-center gap-3">
                                                <Sparkles className="size-4 text-amber-600" />
                                                <span className="text-sm font-medium">Monthly Attendance Reports</span>
                                            </div>
                                            <ArrowUpRight className="text-muted-foreground size-4" />
                                        </Link>
                                    </>
                                )}
                            </CardContent>
                        </Card>
                    </div>
                </div>

                {/* Reject Reason Modal for HR Admin */}
                {rejectDialogOpen !== null && (
                    <Dialog open={true} onOpenChange={() => setRejectDialogOpen(null)}>
                        <DialogContent>
                            <DialogHeader>
                                <DialogTitle>Reject Leave Request</DialogTitle>
                                <DialogDescription>
                                    Please provide a reason for rejecting this leave request so the employee understands.
                                </DialogDescription>
                            </DialogHeader>
                            <form onSubmit={(e) => handleReject(e, rejectDialogOpen)} className="space-y-4">
                                <div className="space-y-2">
                                    <Label htmlFor="reject-reason">Reason for Rejection</Label>
                                    <Input
                                        id="reject-reason"
                                        required
                                        placeholder="e.g. Critical project delivery during requested period"
                                        value={rejectForm.data.reason}
                                        onChange={(e) => rejectForm.setData('reason', e.target.value)}
                                    />
                                </div>
                                <DialogFooter>
                                    <Button type="button" variant="outline" onClick={() => setRejectDialogOpen(null)}>
                                        Cancel
                                    </Button>
                                    <Button type="submit" variant="destructive" disabled={rejectForm.processing}>
                                        Reject Request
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
