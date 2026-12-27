import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import AppLayout from '@/layouts/app-layout';
import { formatDateRange } from '@/lib/utils';
import { type BreadcrumbItem, type LeaveBalance, type LeaveRequest, type PaginatedData, type SharedData } from '@/types';
import { Head, router, useForm, usePage } from '@inertiajs/react';
import { AlertCircle, CalendarDays, Check, CheckCircle2, Plus, Trash2, Users, X } from 'lucide-react';
import { useState } from 'react';

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Dashboard', href: '/dashboard' },
    { title: 'Leaves', href: '/leaves' },
];

interface LeavesIndexProps {
    balances: LeaveBalance[];
    myRequests: PaginatedData<LeaveRequest>;
    pendingApprovals: PaginatedData<LeaveRequest> | null;
    leaveTypes: string[];
    isHrOrAdmin: boolean;
}

export default function LeavesIndex({ balances = [], myRequests, pendingApprovals, leaveTypes = [], isHrOrAdmin }: LeavesIndexProps) {
    const { flash } = usePage<SharedData>().props;

    // Apply Leave Modal state
    const [applyModalOpen, setApplyModalOpen] = useState(false);
    const applyForm = useForm({
        leave_type: leaveTypes[0] || 'casual',
        start_date: '',
        end_date: '',
        reason: '',
    });

    // Calculate requested days
    const calculateDays = (): number => {
        if (!applyForm.data.start_date || !applyForm.data.end_date) return 0;
        const start = new Date(applyForm.data.start_date);
        const end = new Date(applyForm.data.end_date);
        if (end < start) return 0;
        const diffTime = Math.abs(end.getTime() - start.getTime());
        return Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;
    };

    const requestedDays = calculateDays();

    const handleApply = (e: React.FormEvent) => {
        e.preventDefault();
        applyForm.post('/leaves/requests', {
            onSuccess: () => {
                setApplyModalOpen(false);
                applyForm.reset();
            },
        });
    };

    // HR Approval actions
    const approveForm = useForm({});
    const handleApprove = (id: number) => {
        approveForm.post(`/leaves/requests/${id}/approve`);
    };

    const [rejectDialogOpen, setRejectDialogOpen] = useState<number | null>(null);
    const rejectForm = useForm({ reason: '' });
    const handleReject = (e: React.FormEvent, id: number) => {
        e.preventDefault();
        rejectForm.post(`/leaves/requests/${id}/reject`, {
            onSuccess: () => {
                setRejectDialogOpen(null);
                rejectForm.reset();
            },
        });
    };

    // Cancel / Delete leave confirmation modal
    const [cancelLeaveDialogOpen, setCancelLeaveDialogOpen] = useState<LeaveRequest | null>(null);
    const cancelForm = useForm({});
    const handleConfirmCancel = () => {
        if (!cancelLeaveDialogOpen) return;
        cancelForm.delete(`/leaves/requests/${cancelLeaveDialogOpen.id}`, {
            onSuccess: () => {
                setCancelLeaveDialogOpen(null);
            },
        });
    };

    const [activeTab, setActiveTab] = useState<'my' | 'approvals'>('my');

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Leave Management" />

            <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 p-4 md:p-6">
                {/* Flash Notifications */}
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

                {/* Top Section: Balances & Quick Apply Button */}
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <h1 className="text-2xl font-bold tracking-tight">Leave Management</h1>
                        <p className="text-muted-foreground text-sm">View allocated quotas, request time off, and track approvals</p>
                    </div>

                    <Dialog open={applyModalOpen} onOpenChange={setApplyModalOpen}>
                        <DialogTrigger asChild>
                            <Button className="shadow-md">
                                <Plus className="mr-1.5 size-4" />
                                Apply for Leave
                            </Button>
                        </DialogTrigger>
                        <DialogContent className="sm:max-w-md">
                            <DialogHeader>
                                <DialogTitle>Apply for Leave</DialogTitle>
                                <DialogDescription>
                                    Submit your time-off request. Overlapping dates or exceeding quotas will be validated automatically.
                                </DialogDescription>
                            </DialogHeader>
                            <form onSubmit={handleApply} className="space-y-4 pt-2">
                                {applyForm.errors.leave_type && (
                                    <Alert variant="destructive" className="py-2 text-xs">
                                        <AlertCircle className="size-4" />
                                        <AlertDescription>{applyForm.errors.leave_type}</AlertDescription>
                                    </Alert>
                                )}

                                <div className="space-y-1.5">
                                    <Label htmlFor="leave_type">Leave Type</Label>
                                    <Select value={applyForm.data.leave_type} onValueChange={(val) => applyForm.setData('leave_type', val)}>
                                        <SelectTrigger id="leave_type" className="capitalize">
                                            <SelectValue placeholder="Select type" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {leaveTypes.map((type) => (
                                                <SelectItem key={type} value={type} className="capitalize">
                                                    {type} Leave
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>

                                <div className="grid grid-cols-2 gap-3">
                                    <div className="space-y-1.5">
                                        <Label htmlFor="start_date">Start Date</Label>
                                        <Input
                                            id="start_date"
                                            type="date"
                                            required
                                            value={applyForm.data.start_date}
                                            onChange={(e) => applyForm.setData('start_date', e.target.value)}
                                        />
                                        {applyForm.errors.start_date && <span className="text-xs text-red-500">{applyForm.errors.start_date}</span>}
                                    </div>
                                    <div className="space-y-1.5">
                                        <Label htmlFor="end_date">End Date</Label>
                                        <Input
                                            id="end_date"
                                            type="date"
                                            required
                                            value={applyForm.data.end_date}
                                            onChange={(e) => applyForm.setData('end_date', e.target.value)}
                                        />
                                        {applyForm.errors.end_date && <span className="text-xs text-red-500">{applyForm.errors.end_date}</span>}
                                    </div>
                                </div>

                                {requestedDays > 0 && (
                                    <div className="bg-muted/60 flex items-center justify-between rounded-lg p-2.5 text-xs">
                                        <span className="text-muted-foreground">Total duration requested:</span>
                                        <span className="text-primary text-sm font-bold">
                                            {requestedDays} {requestedDays === 1 ? 'day' : 'days'}
                                        </span>
                                    </div>
                                )}

                                <div className="space-y-1.5">
                                    <Label htmlFor="reason">Reason for Absence</Label>
                                    <Input
                                        id="reason"
                                        required
                                        placeholder="Brief explanation for your manager"
                                        value={applyForm.data.reason}
                                        onChange={(e) => applyForm.setData('reason', e.target.value)}
                                    />
                                    {applyForm.errors.reason && <span className="text-xs text-red-500">{applyForm.errors.reason}</span>}
                                </div>

                                <DialogFooter>
                                    <Button type="button" variant="outline" onClick={() => setApplyModalOpen(false)}>
                                        Cancel
                                    </Button>
                                    <Button type="submit" disabled={applyForm.processing}>
                                        Submit Request
                                    </Button>
                                </DialogFooter>
                            </form>
                        </DialogContent>
                    </Dialog>
                </div>

                {/* Leave Balances Grid */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    {balances.map((balance) => {
                        const available = balance.available_days ?? balance.total_days - balance.used_days;
                        const percentage = Math.min(100, Math.round((balance.used_days / (balance.total_days || 1)) * 100));

                        return (
                            <Card key={balance.id} className="shadow-sm">
                                <CardHeader className="pb-2">
                                    <div className="flex items-center justify-between">
                                        <CardTitle className="text-sm font-semibold capitalize">{balance.leave_type} Leave</CardTitle>
                                        <Badge variant="outline" className="text-xs capitalize">
                                            {balance.leave_type}
                                        </Badge>
                                    </div>
                                </CardHeader>
                                <CardContent>
                                    <div className="flex items-baseline gap-1.5">
                                        <span className="text-foreground text-3xl font-extrabold">{available}</span>
                                        <span className="text-muted-foreground text-sm">/ {balance.total_days} days left</span>
                                    </div>
                                    <div className="mt-3">
                                        <div className="bg-muted h-2 w-full overflow-hidden rounded-full">
                                            <div
                                                className={`h-full rounded-full transition-all duration-500 ${
                                                    percentage > 80 ? 'bg-red-500' : percentage > 50 ? 'bg-amber-500' : 'bg-emerald-500'
                                                }`}
                                                style={{ width: `${percentage}%` }}
                                            />
                                        </div>
                                        <div className="text-muted-foreground mt-1.5 flex justify-between text-xs">
                                            <span>{balance.used_days} days taken</span>
                                            <span>{available} available</span>
                                        </div>
                                    </div>
                                </CardContent>
                            </Card>
                        );
                    })}
                </div>

                {/* Tabs Switcher for HR Admin */}
                {isHrOrAdmin && pendingApprovals && (
                    <div className="border-border flex border-b">
                        <button
                            type="button"
                            onClick={() => setActiveTab('my')}
                            className={`-mb-px flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-medium transition-colors ${
                                activeTab === 'my' ? 'border-primary text-primary' : 'text-muted-foreground hover:text-foreground border-transparent'
                            }`}
                        >
                            <CalendarDays className="size-4" />
                            My Leave Requests
                        </button>
                        <button
                            type="button"
                            onClick={() => setActiveTab('approvals')}
                            className={`-mb-px flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-medium transition-colors ${
                                activeTab === 'approvals'
                                    ? 'border-primary text-primary'
                                    : 'text-muted-foreground hover:text-foreground border-transparent'
                            }`}
                        >
                            <Users className="size-4" />
                            Team Approvals
                            {pendingApprovals.total > 0 && (
                                <Badge variant="secondary" className="bg-primary/10 text-primary text-xs">
                                    {pendingApprovals.total}
                                </Badge>
                            )}
                        </button>
                    </div>
                )}

                {/* Team Approvals Table (For HR Admin) */}
                {isHrOrAdmin && activeTab === 'approvals' && pendingApprovals && (
                    <Card className="shadow-sm">
                        <CardHeader>
                            <CardTitle>Pending Team Leave Requests</CardTitle>
                            <CardDescription>Approve or reject time-off requests submitted by tenant employees</CardDescription>
                        </CardHeader>
                        <CardContent>
                            {pendingApprovals.data.length === 0 ? (
                                <p className="text-muted-foreground py-10 text-center text-sm">
                                    No pending leave requests awaiting approval. All caught up! 🎉
                                </p>
                            ) : (
                                <div className="overflow-x-auto">
                                    <table className="w-full text-left text-sm">
                                        <thead className="text-muted-foreground bg-muted/40 border-b text-xs uppercase">
                                            <tr>
                                                <th className="px-4 py-3">Employee</th>
                                                <th className="px-4 py-3">Leave Type</th>
                                                <th className="px-4 py-3">Dates</th>
                                                <th className="px-4 py-3">Duration</th>
                                                <th className="px-4 py-3">Reason</th>
                                                <th className="px-4 py-3 text-right">Actions</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y">
                                            {pendingApprovals.data.map((req) => (
                                                <tr key={req.id} className="hover:bg-muted/20">
                                                    <td className="text-primary px-4 py-3 font-semibold">
                                                        {req.user?.name || `Employee #${req.user_id}`}
                                                    </td>
                                                    <td className="px-4 py-3 capitalize">
                                                        <Badge variant="outline">{req.leave_type}</Badge>
                                                    </td>
                                                    <td className="text-muted-foreground px-4 py-3 whitespace-nowrap">
                                                        {formatDateRange(req.start_date, req.end_date)}
                                                    </td>
                                                    <td className="px-4 py-3 font-bold">{req.days} days</td>
                                                    <td className="text-muted-foreground max-w-xs truncate px-4 py-3 text-xs">{req.reason}</td>
                                                    <td className="px-4 py-3 text-right">
                                                        <div className="flex items-center justify-end gap-2">
                                                            <Button
                                                                size="sm"
                                                                className="bg-emerald-600 text-white hover:bg-emerald-700"
                                                                onClick={() => handleApprove(req.id)}
                                                                disabled={approveForm.processing}
                                                            >
                                                                <Check className="mr-1 size-3.5" />
                                                                Approve
                                                            </Button>
                                                            <Button size="sm" variant="destructive" onClick={() => setRejectDialogOpen(req.id)}>
                                                                <X className="mr-1 size-3.5" />
                                                                Reject
                                                            </Button>
                                                            <Button
                                                                size="sm"
                                                                variant="outline"
                                                                className="text-muted-foreground hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40"
                                                                onClick={() => setCancelLeaveDialogOpen(req)}
                                                                title="Cancel/Delete request"
                                                            >
                                                                <Trash2 className="size-3.5" />
                                                            </Button>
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
                )}

                {/* My Requests Table */}
                {activeTab === 'my' && (
                    <Card className="shadow-sm">
                        <CardHeader>
                            <CardTitle>My Leave History</CardTitle>
                            <CardDescription>Track your submitted leave requests and their review status</CardDescription>
                        </CardHeader>
                        <CardContent>
                            {myRequests.data.length === 0 ? (
                                <p className="text-muted-foreground py-10 text-center text-sm">
                                    You have not submitted any leave requests yet. Click "Apply for Leave" above to request time off!
                                </p>
                            ) : (
                                <div className="overflow-x-auto">
                                    <table className="w-full text-left text-sm">
                                        <thead className="text-muted-foreground bg-muted/40 border-b text-xs uppercase">
                                            <tr>
                                                <th className="px-4 py-3">Type</th>
                                                <th className="px-4 py-3">Dates</th>
                                                <th className="px-4 py-3">Days</th>
                                                <th className="px-4 py-3">Reason</th>
                                                <th className="px-4 py-3">Status</th>
                                                <th className="px-4 py-3">Reviewed By</th>
                                                <th className="px-4 py-3 text-right">Actions</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y">
                                            {myRequests.data.map((req) => (
                                                <tr key={req.id} className="hover:bg-muted/20">
                                                    <td className="px-4 py-3 font-semibold capitalize">{req.leave_type} Leave</td>
                                                    <td className="text-muted-foreground px-4 py-3 whitespace-nowrap">
                                                        {formatDateRange(req.start_date, req.end_date)}
                                                    </td>
                                                    <td className="px-4 py-3 font-medium">{req.days} days</td>
                                                    <td className="text-muted-foreground max-w-xs truncate px-4 py-3 text-xs">{req.reason}</td>
                                                    <td className="px-4 py-3">
                                                        <Badge
                                                            variant="outline"
                                                            className={
                                                                req.status === 'approved'
                                                                    ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-600'
                                                                    : req.status === 'pending'
                                                                      ? 'border-amber-500/40 bg-amber-500/10 text-amber-600'
                                                                      : 'border-red-500/40 bg-red-500/10 text-red-600'
                                                            }
                                                        >
                                                            {req.status}
                                                        </Badge>
                                                    </td>
                                                    <td className="text-muted-foreground px-4 py-3 text-xs">
                                                        {req.approver?.name ? (
                                                            <span>{req.approver.name}</span>
                                                        ) : req.rejection_reason ? (
                                                            <span className="text-red-500 italic">"{req.rejection_reason}"</span>
                                                        ) : (
                                                            '—'
                                                        )}
                                                    </td>
                                                    <td className="px-4 py-3 text-right">
                                                        {req.status === 'pending' ? (
                                                            <Button
                                                                variant="outline"
                                                                size="sm"
                                                                className="h-7 gap-1 text-xs text-red-600 hover:bg-red-50 hover:text-red-700 dark:hover:bg-red-950/40"
                                                                onClick={() => setCancelLeaveDialogOpen(req)}
                                                            >
                                                                <Trash2 className="size-3" />
                                                                Cancel
                                                            </Button>
                                                        ) : isHrOrAdmin ? (
                                                            <Button
                                                                variant="ghost"
                                                                size="sm"
                                                                className="text-muted-foreground h-7 hover:text-red-600"
                                                                onClick={() => setCancelLeaveDialogOpen(req)}
                                                                title="Delete leave request"
                                                            >
                                                                <Trash2 className="size-3.5" />
                                                            </Button>
                                                        ) : (
                                                            <span className="text-muted-foreground text-xs">—</span>
                                                        )}
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            )}

                            {/* Pagination Links */}
                            {myRequests.last_page > 1 && (
                                <div className="mt-4 flex items-center justify-between border-t pt-4">
                                    <span className="text-muted-foreground text-xs">
                                        Showing page {myRequests.current_page} of {myRequests.last_page}
                                    </span>
                                    <div className="flex gap-1">
                                        {myRequests.links.map((link, idx) => (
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
                )}

                {/* Reject Modal */}
                {rejectDialogOpen !== null && (
                    <Dialog open={true} onOpenChange={() => setRejectDialogOpen(null)}>
                        <DialogContent>
                            <DialogHeader>
                                <DialogTitle>Reject Leave Request</DialogTitle>
                                <DialogDescription>
                                    Please provide a brief reason so the employee knows why their request was rejected.
                                </DialogDescription>
                            </DialogHeader>
                            <form onSubmit={(e) => handleReject(e, rejectDialogOpen)} className="space-y-4">
                                <div className="space-y-2">
                                    <Label htmlFor="reject-reason">Reason</Label>
                                    <Input
                                        id="reject-reason"
                                        required
                                        placeholder="e.g. Schedule clash with major team deliverables"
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

                {/* Cancel / Delete Confirmation Dialog Modal */}
                {cancelLeaveDialogOpen && (
                    <Dialog open={true} onOpenChange={() => setCancelLeaveDialogOpen(null)}>
                        <DialogContent className="sm:max-w-md">
                            <DialogHeader>
                                <DialogTitle>Cancel Leave Request</DialogTitle>
                                <DialogDescription>
                                    Are you sure you want to cancel the{' '}
                                    <strong className="text-foreground">{cancelLeaveDialogOpen.days} day(s)</strong> of{' '}
                                    <strong className="text-foreground capitalize">{cancelLeaveDialogOpen.leave_type} Leave</strong> scheduled for{' '}
                                    <strong className="text-foreground">
                                        {formatDateRange(cancelLeaveDialogOpen.start_date, cancelLeaveDialogOpen.end_date)}
                                    </strong>
                                    ?
                                    {cancelLeaveDialogOpen.status === 'approved' && (
                                        <span className="mt-2 block text-xs font-medium text-emerald-600 dark:text-emerald-400">
                                            ✓ The deducted leave balance will be automatically restored to your account upon cancellation.
                                        </span>
                                    )}
                                </DialogDescription>
                            </DialogHeader>
                            <DialogFooter className="mt-2">
                                <Button type="button" variant="outline" onClick={() => setCancelLeaveDialogOpen(null)}>
                                    Keep Request
                                </Button>
                                <Button type="button" variant="destructive" disabled={cancelForm.processing} onClick={handleConfirmCancel}>
                                    Cancel Request
                                </Button>
                            </DialogFooter>
                        </DialogContent>
                    </Dialog>
                )}
            </div>
        </AppLayout>
    );
}
