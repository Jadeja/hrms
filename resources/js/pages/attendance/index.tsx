import { ShiftTimingCard } from '@/components/shift-timing-card';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import AppLayout from '@/layouts/app-layout';
import { type AttendanceRecord, type BreadcrumbItem, type PaginatedData, type SharedData } from '@/types';
import { Head, router, useForm, usePage } from '@inertiajs/react';
import { AlertCircle, CalendarCheck, CheckCircle2, Clock, Filter, LogIn, LogOut, RotateCcw, Timer, Users } from 'lucide-react';
import { useEffect, useState } from 'react';

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Dashboard', href: '/dashboard' },
    { title: 'Attendance', href: '/attendance' },
];

interface DailyPunchRecord {
    id: number;
    date: string;
    formatted_date: string;
    day_name: string;
    is_weekend: boolean;
    check_in_at: string | null;
    check_in_time: string | null;
    check_out_at: string | null;
    check_out_time: string | null;
    total_hours: number;
    formatted_hours: string;
    status: 'present' | 'half_day' | 'absent' | 'late';
    is_late: boolean;
    is_early_checkout?: boolean;
    early_checkout_reason?: string | null;
    notes?: string | null;
    shift: string;
}

interface MonthlyStats {
    month_label: string;
    selected_month: string;
    days_present: number;
    late_days: number;
    half_days: number;
    early_checkouts_count?: number;
    total_hours: number;
    avg_daily_hours: number;
    on_time_percentage: number;
}

interface AttendancePageProps {
    todayAttendance: AttendanceRecord | null;
    records: PaginatedData<AttendanceRecord>;
    myDailyPunchRecords?: DailyPunchRecord[];
    monthlyStats?: MonthlyStats;
    hasUsedMonthlyEarlyCheckout?: boolean;
    isHrOrAdmin: boolean;
    filters: {
        date?: string;
        status?: string;
        all_employees?: boolean;
        month?: string;
    };
}

export default function AttendanceIndex({
    todayAttendance,
    records,
    myDailyPunchRecords = [],
    monthlyStats,
    hasUsedMonthlyEarlyCheckout = false,
    isHrOrAdmin,
    filters,
}: AttendancePageProps) {
    const { flash, auth } = usePage<SharedData>().props;
    const user = auth?.user;

    // Active View Tab: 'punches' (My Daily Punch Records), 'tracker' (Live Punch Clock), 'team' (Team Logs for HR)
    const [activeTab, setActiveTab] = useState<'punches' | 'tracker' | 'team'>('punches');

    // Live Clock
    const [currentTime, setCurrentTime] = useState<string>('');
    const [currentDate, setCurrentDate] = useState<string>('');

    useEffect(() => {
        const updateTime = () => {
            const now = new Date();
            setCurrentTime(now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
            setCurrentDate(now.toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }));
        };
        updateTime();
        const interval = setInterval(updateTime, 1000);
        return () => clearInterval(interval);
    }, []);

    // Clock-in Form
    const [checkInDialogOpen, setCheckInDialogOpen] = useState(false);
    const checkInForm = useForm({ notes: '' });
    const handleCheckIn = (e: React.FormEvent) => {
        e.preventDefault();
        checkInForm.post('/attendance/check-in', {
            onSuccess: () => {
                setCheckInDialogOpen(false);
                checkInForm.reset();
            },
        });
    };

    // Clock-out Form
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

    // Filters state
    const [filterDate, setFilterDate] = useState(filters.date || '');
    const [filterStatus, setFilterStatus] = useState(filters.status || 'all');
    const [filterAllEmployees, setFilterAllEmployees] = useState(filters.all_employees || false);
    const [selectedMonth, setSelectedMonth] = useState(filters.month || new Date().toISOString().slice(0, 7));

    const applyFilters = (monthOverride?: string) => {
        router.get(
            '/attendance',
            {
                date: filterDate || undefined,
                status: filterStatus === 'all' ? undefined : filterStatus,
                all_employees: filterAllEmployees ? '1' : undefined,
                month: monthOverride || selectedMonth,
            },
            { preserveState: true },
        );
    };

    const handleMonthChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const m = e.target.value;
        setSelectedMonth(m);
        applyFilters(m);
    };

    const resetFilters = () => {
        setFilterDate('');
        setFilterStatus('all');
        setFilterAllEmployees(false);
        router.get('/attendance', {}, { preserveState: true });
    };

    const isCheckedIn = !!todayAttendance?.check_in_at;
    const isCheckedOut = !!todayAttendance?.check_out_at;

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Attendance Management & Daily Punch Records" />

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

                {/* Header & Quick Clock-In/Out Widget */}
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <h1 className="text-2xl font-bold tracking-tight">Attendance & Daily Punches</h1>
                        <p className="text-muted-foreground text-sm">
                            Real-time shift tracking, punctuality monitoring, and daily in/out activity logs
                        </p>
                    </div>

                    <div className="flex items-center gap-3">
                        {!isCheckedIn ? (
                            <Dialog open={checkInDialogOpen} onOpenChange={setCheckInDialogOpen}>
                                <DialogTrigger asChild>
                                    <Button className="bg-emerald-600 text-white shadow-md hover:bg-emerald-700">
                                        <LogIn className="mr-1.5 size-4" />
                                        Clock In Now
                                    </Button>
                                </DialogTrigger>
                                <DialogContent>
                                    <DialogHeader>
                                        <DialogTitle>Clock In for Today</DialogTitle>
                                        <DialogDescription>
                                            Record your check-in time for {currentDate}. Optional notes describe your task focus or desk.
                                        </DialogDescription>
                                    </DialogHeader>
                                    <form onSubmit={handleCheckIn} className="space-y-4 pt-2">
                                        <div className="space-y-2">
                                            <Label htmlFor="att-notes">Work Notes / Location (Optional)</Label>
                                            <Input
                                                id="att-notes"
                                                placeholder="e.g. Office Desk #4 / Remote"
                                                value={checkInForm.data.notes}
                                                onChange={(e) => checkInForm.setData('notes', e.target.value)}
                                            />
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
                                    <Button variant="destructive" className="shadow-md">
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
                                                            <Label htmlFor="att-early-co" className="cursor-pointer text-sm font-semibold">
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
                                                        id="att-early-co"
                                                        type="checkbox"
                                                        disabled={hasUsedMonthlyEarlyCheckout}
                                                        checked={checkOutForm.data.is_early_checkout}
                                                        onChange={(e) => checkOutForm.setData('is_early_checkout', e.target.checked)}
                                                        className="text-purple-600 focus:ring-purple-500 mt-0.5 size-4 rounded border-neutral-300 disabled:opacity-40"
                                                    />
                                                </div>

                                                {checkOutForm.data.is_early_checkout && (
                                                    <div className="space-y-1.5 border-t pt-2">
                                                        <Label htmlFor="att-early-reason" className="text-xs font-medium">
                                                            Early Checkout Reason (Optional)
                                                        </Label>
                                                        <Input
                                                            id="att-early-reason"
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
                            <Badge variant="outline" className="border-neutral-500/40 px-3 py-1.5 text-neutral-600">
                                Shift Completed Today
                            </Badge>
                        )}
                    </div>
                </div>

                {/* Navigation Tabs (Keka HR Style) */}
                <div className="border-border flex border-b">
                    <button
                        type="button"
                        onClick={() => setActiveTab('punches')}
                        className={`-mb-px flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-medium transition-colors ${
                            activeTab === 'punches' ? 'border-primary text-primary' : 'text-muted-foreground hover:text-foreground border-transparent'
                        }`}
                    >
                        <CalendarCheck className="size-4" />
                        My Daily In & Out Punch Records
                    </button>

                    <button
                        type="button"
                        onClick={() => setActiveTab('tracker')}
                        className={`-mb-px flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-medium transition-colors ${
                            activeTab === 'tracker' ? 'border-primary text-primary' : 'text-muted-foreground hover:text-foreground border-transparent'
                        }`}
                    >
                        <Timer className="size-4" />
                        Live Punch Clock & Shift Schedule
                    </button>

                    {isHrOrAdmin && (
                        <button
                            type="button"
                            onClick={() => setActiveTab('team')}
                            className={`-mb-px flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-medium transition-colors ${
                                activeTab === 'team'
                                    ? 'border-primary text-primary'
                                    : 'text-muted-foreground hover:text-foreground border-transparent'
                            }`}
                        >
                            <Users className="size-4" />
                            Team Attendance Logs
                        </button>
                    )}
                </div>

                {/* TAB 1: My Daily In & Out Punch Records */}
                {activeTab === 'punches' && (
                    <div className="space-y-6">
                        {/* Month Selector Toolbar & Summary Metrics */}
                        {monthlyStats && (
                            <div className="space-y-4">
                                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                                    <div className="flex items-center gap-3">
                                        <h2 className="text-lg font-bold">{monthlyStats.month_label} Activity</h2>
                                        <input
                                            type="month"
                                            value={selectedMonth}
                                            onChange={handleMonthChange}
                                            className="border-input bg-background rounded-md border px-3 py-1 text-xs font-medium shadow-xs"
                                        />
                                    </div>
                                    <span className="text-muted-foreground text-xs">
                                        Punctuality Policy: 15-min grace period (Late marked after 09:15 AM)
                                    </span>
                                </div>

                                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5 xl:grid-cols-6">
                                    <Card className="shadow-xs">
                                        <CardContent className="p-4">
                                            <span className="text-muted-foreground block text-xs">Days Worked</span>
                                            <span className="text-foreground mt-1 block text-2xl font-bold">{monthlyStats.days_present}</span>
                                            <span className="text-muted-foreground text-[11px]">Days present</span>
                                        </CardContent>
                                    </Card>

                                    <Card className="shadow-xs">
                                        <CardContent className="p-4">
                                            <span className="text-muted-foreground block text-xs">On-Time Rate</span>
                                            <span className="mt-1 block text-2xl font-bold text-emerald-600">{monthlyStats.on_time_percentage}%</span>
                                            <span className="text-muted-foreground text-[11px]">Punctuality score</span>
                                        </CardContent>
                                    </Card>

                                    <Card className="shadow-xs">
                                        <CardContent className="p-4">
                                            <span className="text-muted-foreground block text-xs">Late Arrivals</span>
                                            <span className="mt-1 block text-2xl font-bold text-amber-600">{monthlyStats.late_days}</span>
                                            <span className="text-muted-foreground text-[11px]">After 09:15 AM</span>
                                        </CardContent>
                                    </Card>

                                    <Card className="shadow-xs">
                                        <CardContent className="p-4">
                                            <span className="text-muted-foreground block text-xs">Total Hours</span>
                                            <span className="text-primary mt-1 block text-2xl font-bold">{monthlyStats.total_hours}h</span>
                                            <span className="text-muted-foreground text-[11px]">Gross logged time</span>
                                        </CardContent>
                                    </Card>

                                    <Card className="shadow-xs">
                                        <CardContent className="p-4">
                                            <span className="text-muted-foreground block text-xs">Avg Daily Hours</span>
                                            <span className="text-foreground mt-1 block text-2xl font-bold">{monthlyStats.avg_daily_hours}h</span>
                                            <span className="text-muted-foreground text-[11px]">Per workday</span>
                                        </CardContent>
                                    </Card>

                                    {user?.tenant?.early_checkout_enabled && (
                                        <Card className="shadow-xs">
                                            <CardContent className="p-4">
                                                <span className="text-muted-foreground block text-xs">3h Early Out</span>
                                                <span className="mt-1 block text-2xl font-bold text-purple-600">
                                                    {monthlyStats.early_checkouts_count || 0}/1
                                                </span>
                                                <span className="text-muted-foreground text-[11px]">
                                                    {(monthlyStats.early_checkouts_count || 0) > 0 ? 'Used this month' : '1 Available'}
                                                </span>
                                            </CardContent>
                                        </Card>
                                    )}
                                </div>
                            </div>
                        )}

                        {/* Daily Punch Logs Table */}
                        <Card className="shadow-sm">
                            <CardHeader className="pb-3">
                                <CardTitle className="flex items-center gap-2 text-base">
                                    <Clock className="text-primary size-4" />
                                    Daily In & Out Punch Timeline
                                </CardTitle>
                                <CardDescription>Detailed record of every clock in, clock out, and total hours logged</CardDescription>
                            </CardHeader>
                            <CardContent>
                                {myDailyPunchRecords.length === 0 ? (
                                    <p className="text-muted-foreground py-12 text-center text-sm">
                                        No punch records logged for {monthlyStats?.month_label || 'this period'}. Use the Clock In button above to
                                        start tracking.
                                    </p>
                                ) : (
                                    <div className="overflow-x-auto">
                                        <table className="w-full text-left text-sm">
                                            <thead className="bg-muted/40 text-muted-foreground border-b text-xs uppercase">
                                                <tr>
                                                    <th className="px-4 py-3">Date & Day</th>
                                                    <th className="px-4 py-3">Shift Timing</th>
                                                    <th className="px-4 py-3">First In (Punch In)</th>
                                                    <th className="px-4 py-3">Last Out (Punch Out)</th>
                                                    <th className="px-4 py-3">Total Work Hours</th>
                                                    <th className="px-4 py-3">Punctuality Status</th>
                                                    <th className="px-4 py-3">Notes</th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y">
                                                {myDailyPunchRecords.map((rec) => (
                                                    <tr key={rec.id} className="hover:bg-muted/20">
                                                        <td className="px-4 py-3 font-semibold whitespace-nowrap">
                                                            <div>{rec.formatted_date}</div>
                                                            <div className="text-muted-foreground text-xs font-normal">{rec.day_name}</div>
                                                        </td>
                                                        <td className="text-muted-foreground px-4 py-3 text-xs whitespace-nowrap">{rec.shift}</td>
                                                        <td className="px-4 py-3 whitespace-nowrap">
                                                            {rec.check_in_time ? (
                                                                <div className="flex items-center gap-2">
                                                                    <div className="size-2 rounded-full bg-emerald-500" />
                                                                    <span className="text-foreground font-mono font-bold">{rec.check_in_time}</span>
                                                                    {rec.is_late && (
                                                                        <Badge
                                                                            variant="outline"
                                                                            className="border-amber-500/40 bg-amber-500/10 text-[10px] text-amber-600"
                                                                        >
                                                                            Late
                                                                        </Badge>
                                                                    )}
                                                                </div>
                                                            ) : (
                                                                <span className="text-muted-foreground text-xs">—</span>
                                                            )}
                                                        </td>
                                                        <td className="px-4 py-3 whitespace-nowrap">
                                                            {rec.check_out_time ? (
                                                                <div className="flex items-center gap-2">
                                                                    <div className="size-2 rounded-full bg-neutral-400" />
                                                                    <span className="text-foreground font-mono font-bold">{rec.check_out_time}</span>
                                                                </div>
                                                            ) : rec.check_in_at ? (
                                                                <Badge variant="secondary" className="animate-pulse text-[11px]">
                                                                    Currently Working
                                                                </Badge>
                                                            ) : (
                                                                <span className="text-muted-foreground text-xs">—</span>
                                                            )}
                                                        </td>
                                                        <td className="px-4 py-3 whitespace-nowrap">
                                                            <div className="font-mono font-semibold">{rec.formatted_hours}</div>
                                                            {rec.total_hours > 0 && (
                                                                <div className="bg-muted mt-1 h-1.5 w-24 overflow-hidden rounded-full">
                                                                    <div
                                                                        className={`h-full rounded-full ${
                                                                            rec.total_hours >= 8 ? 'bg-emerald-500' : 'bg-amber-500'
                                                                        }`}
                                                                        style={{
                                                                            width: `${Math.min(100, Math.round((rec.total_hours / 9) * 100))}%`,
                                                                        }}
                                                                    />
                                                                </div>
                                                            )}
                                                        </td>
                                                        <td className="px-4 py-3">
                                                            <div className="flex items-center gap-1.5 flex-wrap">
                                                                <Badge
                                                                    variant="outline"
                                                                    className={
                                                                        rec.status === 'present'
                                                                            ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-600 capitalize'
                                                                            : rec.status === 'late'
                                                                              ? 'border-amber-500/40 bg-amber-500/10 text-amber-600 capitalize'
                                                                              : rec.status === 'half_day'
                                                                                ? 'border-amber-500/40 bg-amber-500/10 text-amber-600 capitalize'
                                                                                : 'border-neutral-500/40 text-neutral-600 capitalize'
                                                                    }
                                                                >
                                                                    {rec.status === 'present' ? 'On Time' : rec.status}
                                                                </Badge>
                                                                {rec.is_early_checkout && (
                                                                    <Badge
                                                                        variant="outline"
                                                                        className="border-purple-500/40 bg-purple-500/10 text-[10px] text-purple-600"
                                                                        title={rec.early_checkout_reason || '3-Hour Early Checkout'}
                                                                    >
                                                                        3h Early Out
                                                                    </Badge>
                                                                )}
                                                            </div>
                                                        </td>
                                                        <td className="text-muted-foreground max-w-xs truncate px-4 py-3 text-xs">
                                                            {rec.early_checkout_reason ? (
                                                                <span>
                                                                    <span className="font-semibold text-purple-600 dark:text-purple-400">[Early Checkout]</span> {rec.early_checkout_reason}
                                                                    {rec.notes ? ` • ${rec.notes}` : ''}
                                                                </span>
                                                            ) : (
                                                                rec.notes || '—'
                                                            )}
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
                )}

                {/* TAB 2: Live Punch Clock & Shift Schedule */}
                {activeTab === 'tracker' && (
                    <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                        <Card className="shadow-sm lg:col-span-2">
                            <CardHeader>
                                <CardTitle className="text-xl">Daily Attendance Punch</CardTitle>
                                <CardDescription>Track your work hours accurately with real-time in/out logging</CardDescription>
                            </CardHeader>
                            <CardContent className="flex flex-col items-center justify-between gap-6 pt-2 sm:flex-row">
                                <div>
                                    <div className="font-mono text-4xl font-extrabold tracking-tight">{currentTime || '--:--:--'}</div>
                                    <div className="text-muted-foreground mt-1 text-sm">{currentDate}</div>
                                    <div className="mt-3 flex items-center gap-2">
                                        <Badge
                                            variant="outline"
                                            className={
                                                isCheckedIn && !isCheckedOut
                                                    ? 'border-emerald-500 bg-emerald-500/10 text-emerald-600'
                                                    : isCheckedOut
                                                      ? 'border-neutral-500 text-neutral-600'
                                                      : 'border-amber-500 bg-amber-500/10 text-amber-600'
                                            }
                                        >
                                            {isCheckedIn && !isCheckedOut ? 'Currently Working' : isCheckedOut ? 'Shift Ended' : 'Not Clocked In'}
                                        </Badge>
                                        {todayAttendance?.total_hours && (
                                            <span className="text-muted-foreground text-xs">Total logged: {todayAttendance.total_hours} hrs</span>
                                        )}
                                    </div>
                                </div>

                                <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
                                    {!isCheckedIn ? (
                                        <Button
                                            size="lg"
                                            className="bg-emerald-600 font-medium text-white shadow-md hover:bg-emerald-700"
                                            onClick={() => setCheckInDialogOpen(true)}
                                        >
                                            <LogIn className="mr-2 size-4" />
                                            Clock In Now
                                        </Button>
                                    ) : !isCheckedOut ? (
                                        <Button
                                            size="lg"
                                            variant="destructive"
                                            onClick={handleCheckOut}
                                            disabled={checkOutForm.processing}
                                            className="font-medium shadow-md"
                                        >
                                            <LogOut className="mr-2 size-4" />
                                            Clock Out Now
                                        </Button>
                                    ) : (
                                        <Button disabled variant="outline" size="lg">
                                            Shift Done for Today
                                        </Button>
                                    )}
                                </div>
                            </CardContent>
                        </Card>

                        {/* Keka Shift Timing & Schedule Card */}
                        <ShiftTimingCard shift={user?.shift} attendanceRecord={todayAttendance} />
                    </div>
                )}

                {/* TAB 3: Team Logs (for HR Admin) */}
                {isHrOrAdmin && activeTab === 'team' && (
                    <div className="space-y-6">
                        {/* Filter Controls Card */}
                        <Card className="shadow-sm">
                            <CardHeader className="pb-3">
                                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                                    <div>
                                        <CardTitle className="flex items-center gap-2 text-base">
                                            <Filter className="size-4" />
                                            Attendance Filters
                                        </CardTitle>
                                        <CardDescription>Filter records by date, status, or organization staff</CardDescription>
                                    </div>
                                    <div className="flex gap-2">
                                        <Button size="sm" onClick={() => applyFilters()}>
                                            Apply Filters
                                        </Button>
                                        <Button size="sm" variant="outline" onClick={resetFilters}>
                                            <RotateCcw className="mr-1 size-3.5" />
                                            Reset
                                        </Button>
                                    </div>
                                </div>
                            </CardHeader>
                            <CardContent>
                                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                                    <div className="space-y-1.5">
                                        <Label htmlFor="date-filter">Specific Date</Label>
                                        <Input id="date-filter" type="date" value={filterDate} onChange={(e) => setFilterDate(e.target.value)} />
                                    </div>

                                    <div className="space-y-1.5">
                                        <Label htmlFor="status-filter">Attendance Status</Label>
                                        <Select value={filterStatus} onValueChange={setFilterStatus}>
                                            <SelectTrigger id="status-filter">
                                                <SelectValue placeholder="All Statuses" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="all">All Statuses</SelectItem>
                                                <SelectItem value="present">Present (On-Time)</SelectItem>
                                                <SelectItem value="late">Late Arrival</SelectItem>
                                                <SelectItem value="half_day">Half Day</SelectItem>
                                                <SelectItem value="absent">Absent</SelectItem>
                                            </SelectContent>
                                        </Select>
                                    </div>

                                    <div className="flex flex-col justify-end space-y-1.5">
                                        <div className="flex items-center gap-2 pt-5">
                                            <input
                                                id="all-emp-filter"
                                                type="checkbox"
                                                className="text-primary focus:ring-primary size-4 rounded border-neutral-300"
                                                checked={filterAllEmployees}
                                                onChange={(e) => setFilterAllEmployees(e.target.checked)}
                                            />
                                            <Label htmlFor="all-emp-filter" className="cursor-pointer text-sm font-normal">
                                                View all organization employees
                                            </Label>
                                        </div>
                                    </div>
                                </div>
                            </CardContent>
                        </Card>

                        {/* Paginated Team Records Table */}
                        <Card className="shadow-sm">
                            <CardHeader>
                                <CardTitle className="text-base">Logged Records ({records.total})</CardTitle>
                            </CardHeader>
                            <CardContent>
                                {records.data.length === 0 ? (
                                    <p className="text-muted-foreground py-10 text-center text-sm">
                                        No attendance records match the selected filters.
                                    </p>
                                ) : (
                                    <div className="overflow-x-auto">
                                        <table className="w-full text-left text-sm">
                                            <thead className="bg-muted/40 text-muted-foreground border-b text-xs uppercase">
                                                <tr>
                                                    {isHrOrAdmin && <th className="px-4 py-3">Employee</th>}
                                                    <th className="px-4 py-3">Date</th>
                                                    <th className="px-4 py-3">Clock In</th>
                                                    <th className="px-4 py-3">Clock Out</th>
                                                    <th className="px-4 py-3">Total Hours</th>
                                                    <th className="px-4 py-3">Status</th>
                                                    <th className="px-4 py-3">Notes</th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y">
                                                {records.data.map((rec) => (
                                                    <tr key={rec.id} className="hover:bg-muted/20">
                                                        {isHrOrAdmin && (
                                                            <td className="px-4 py-3 font-semibold">{rec.user?.name || `User #${rec.user_id}`}</td>
                                                        )}
                                                        <td className="text-muted-foreground px-4 py-3 whitespace-nowrap">
                                                            {new Date(rec.date).toLocaleDateString([], {
                                                                month: 'short',
                                                                day: 'numeric',
                                                                year: 'numeric',
                                                                weekday: 'short',
                                                            })}
                                                        </td>
                                                        <td className="px-4 py-3">
                                                            {rec.check_in_at
                                                                ? new Date(rec.check_in_at).toLocaleTimeString([], {
                                                                      hour: '2-digit',
                                                                      minute: '2-digit',
                                                                  })
                                                                : '—'}
                                                        </td>
                                                        <td className="px-4 py-3">
                                                            {rec.check_out_at
                                                                ? new Date(rec.check_out_at).toLocaleTimeString([], {
                                                                      hour: '2-digit',
                                                                      minute: '2-digit',
                                                                  })
                                                                : '—'}
                                                        </td>
                                                        <td className="px-4 py-3 font-mono font-medium">
                                                            {rec.total_hours ? `${rec.total_hours} hrs` : 'In Progress'}
                                                        </td>
                                                        <td className="px-4 py-3">
                                                            <div className="flex items-center gap-1.5 flex-wrap">
                                                                <Badge
                                                                    variant="outline"
                                                                    className={
                                                                        rec.status === 'present'
                                                                            ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-600 capitalize'
                                                                            : rec.status === 'late'
                                                                              ? 'border-amber-500/40 bg-amber-500/10 text-amber-600 capitalize'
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
                                                                        title={rec.early_checkout_reason || '3-Hour Early Checkout'}
                                                                    >
                                                                        3h Early Out
                                                                    </Badge>
                                                                )}
                                                            </div>
                                                        </td>
                                                        <td className="text-muted-foreground max-w-xs truncate px-4 py-3 text-xs">
                                                            {rec.early_checkout_reason ? (
                                                                <span>
                                                                    <span className="font-semibold text-purple-600 dark:text-purple-400">[Early Checkout]</span> {rec.early_checkout_reason}
                                                                    {rec.notes ? ` • ${rec.notes}` : ''}
                                                                </span>
                                                            ) : (
                                                                rec.notes || '—'
                                                            )}
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                )}

                                {/* Pagination */}
                                {records.last_page > 1 && (
                                    <div className="flex items-center justify-between border-t pt-4">
                                        <span className="text-muted-foreground text-xs">
                                            Showing page {records.current_page} of {records.last_page}
                                        </span>
                                        <div className="flex gap-1">
                                            {records.links.map((link, idx) => (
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
                    </div>
                )}
            </div>
        </AppLayout>
    );
}
