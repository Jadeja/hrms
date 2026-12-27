import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import AppLayout from '@/layouts/app-layout';
import { formatDateTime } from '@/lib/utils';
import { type BreadcrumbItem, type MonthlyAttendanceReport, type PaginatedData, type SharedData } from '@/types';
import { Head, router, useForm, usePage } from '@inertiajs/react';
import { AlertCircle, CheckCircle2, Eye, FileBarChart, Loader2, Plus, RotateCw, Sparkles } from 'lucide-react';
import { useState } from 'react';

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Dashboard', href: '/dashboard' },
    { title: 'Attendance Reports', href: '/reports' },
];

interface ReportsIndexProps {
    reports: PaginatedData<MonthlyAttendanceReport>;
    currentMonth: number;
    currentYear: number;
}

const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

export default function ReportsIndex({ reports, currentMonth, currentYear }: ReportsIndexProps) {
    const { flash } = usePage<SharedData>().props;

    // Generate Modal state
    const [generateModalOpen, setGenerateModalOpen] = useState(false);
    const generateForm = useForm({
        month: currentMonth.toString(),
        year: currentYear.toString(),
    });

    const handleGenerate = (e: React.FormEvent) => {
        e.preventDefault();
        generateForm.post('/reports/generate', {
            onSuccess: () => {
                setGenerateModalOpen(false);
            },
        });
    };

    // View Report Detail Modal
    const [selectedReport, setSelectedReport] = useState<MonthlyAttendanceReport | null>(null);

    const refreshList = () => {
        router.reload({ only: ['reports'] });
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Monthly Attendance Reports" />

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

                {/* Header */}
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <h1 className="text-2xl font-bold tracking-tight">Attendance Reports</h1>
                        <p className="text-muted-foreground text-sm">
                            Asynchronously aggregated monthly attendance summaries and employee audit trails
                        </p>
                    </div>

                    <div className="flex items-center gap-2">
                        <Button variant="outline" size="sm" onClick={refreshList}>
                            <RotateCw className="mr-1.5 size-4" />
                            Refresh Status
                        </Button>

                        <Dialog open={generateModalOpen} onOpenChange={setGenerateModalOpen}>
                            <DialogTrigger asChild>
                                <Button className="shadow-md">
                                    <Plus className="mr-1.5 size-4" />
                                    Generate Report
                                </Button>
                            </DialogTrigger>
                            <DialogContent className="sm:max-w-md">
                                <DialogHeader>
                                    <DialogTitle>Generate Monthly Report</DialogTitle>
                                    <DialogDescription>
                                        Dispatches a high-performance background queue worker to aggregate all employee shift logs and calculations
                                        for the selected month.
                                    </DialogDescription>
                                </DialogHeader>
                                <form onSubmit={handleGenerate} className="space-y-4 pt-2">
                                    <div className="space-y-1.5">
                                        <Label htmlFor="rep-month">Target Month</Label>
                                        <Select value={generateForm.data.month} onValueChange={(val) => generateForm.setData('month', val)}>
                                            <SelectTrigger id="rep-month">
                                                <SelectValue placeholder="Select Month" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                {months.map((m, idx) => (
                                                    <SelectItem key={idx + 1} value={(idx + 1).toString()}>
                                                        {m}
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                        {generateForm.errors.month && <span className="text-xs text-red-500">{generateForm.errors.month}</span>}
                                    </div>

                                    <div className="space-y-1.5">
                                        <Label htmlFor="rep-year">Year</Label>
                                        <Input
                                            id="rep-year"
                                            type="number"
                                            min={2020}
                                            max={2050}
                                            required
                                            value={generateForm.data.year}
                                            onChange={(e) => generateForm.setData('year', e.target.value)}
                                        />
                                        {generateForm.errors.year && <span className="text-xs text-red-500">{generateForm.errors.year}</span>}
                                    </div>

                                    <div className="bg-primary/5 border-primary/20 text-muted-foreground flex gap-2 rounded-lg border p-3 text-xs">
                                        <Sparkles className="text-primary mt-0.5 size-4 shrink-0" />
                                        <span>
                                            Processes tenant-scoped records asynchronously via Redis queue with automatic retries and exponential
                                            backoff.
                                        </span>
                                    </div>

                                    <DialogFooter>
                                        <Button type="button" variant="outline" onClick={() => setGenerateModalOpen(false)}>
                                            Cancel
                                        </Button>
                                        <Button type="submit" disabled={generateForm.processing}>
                                            Queue Report
                                        </Button>
                                    </DialogFooter>
                                </form>
                            </DialogContent>
                        </Dialog>
                    </div>
                </div>

                {/* Reports Table Card */}
                <Card className="shadow-sm">
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2 text-lg">
                            <FileBarChart className="size-5" />
                            Generated Monthly Reports ({reports.total})
                        </CardTitle>
                        <CardDescription>Historical generated reports with real-time status and summary aggregates</CardDescription>
                    </CardHeader>
                    <CardContent>
                        {reports.data.length === 0 ? (
                            <p className="text-muted-foreground py-10 text-center text-sm">
                                No attendance reports generated yet. Click "Generate Report" above to compile a monthly summary!
                            </p>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="w-full text-left text-sm">
                                    <thead className="text-muted-foreground bg-muted/40 border-b text-xs uppercase">
                                        <tr>
                                            <th className="px-4 py-3">Period</th>
                                            <th className="px-4 py-3">Status</th>
                                            <th className="px-4 py-3">Employees Evaluated</th>
                                            <th className="px-4 py-3">Present / Absent / Late</th>
                                            <th className="px-4 py-3">Requested At</th>
                                            <th className="px-4 py-3 text-right">Action</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y">
                                        {reports.data.map((report) => {
                                            const monthName = months[report.month - 1] || `Month ${report.month}`;
                                            const summary = report.summary_data || {};

                                            return (
                                                <tr key={report.id} className="hover:bg-muted/20">
                                                    <td className="text-foreground px-4 py-3 font-bold">
                                                        {monthName} {report.year}
                                                    </td>
                                                    <td className="px-4 py-3">
                                                        <Badge
                                                            variant="outline"
                                                            className={`capitalize ${
                                                                report.status === 'completed'
                                                                    ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-600'
                                                                    : report.status === 'processing' || report.status === 'pending'
                                                                      ? 'animate-pulse border-amber-500/40 bg-amber-500/10 text-amber-600'
                                                                      : 'border-red-500/40 bg-red-500/10 text-red-600'
                                                            }`}
                                                        >
                                                            {report.status === 'processing' || report.status === 'pending' ? (
                                                                <Loader2 className="mr-1 size-3 animate-spin" />
                                                            ) : null}
                                                            {report.status}
                                                        </Badge>
                                                    </td>
                                                    <td className="px-4 py-3 font-medium">
                                                        {summary.total_employees !== undefined ? `${summary.total_employees} staff` : '—'}
                                                    </td>
                                                    <td className="px-4 py-3 font-mono text-xs">
                                                        {report.status === 'completed' ? (
                                                            <div className="flex gap-2">
                                                                <span className="font-semibold text-emerald-600">
                                                                    {summary.total_present_days || 0} Present
                                                                </span>
                                                                <span>•</span>
                                                                <span className="text-neutral-500">{summary.total_absent_days || 0} Absent</span>
                                                                <span>•</span>
                                                                <span className="text-amber-600">{summary.total_late_days || 0} Late</span>
                                                            </div>
                                                        ) : (
                                                            <span className="text-muted-foreground italic">Aggregating...</span>
                                                        )}
                                                    </td>
                                                    <td className="text-muted-foreground px-4 py-3 text-xs whitespace-nowrap">
                                                        {new Date(report.created_at).toLocaleString([], {
                                                            month: 'short',
                                                            day: 'numeric',
                                                            hour: '2-digit',
                                                            minute: '2-digit',
                                                        })}
                                                    </td>
                                                    <td className="px-4 py-3 text-right">
                                                        <Button
                                                            size="sm"
                                                            variant="outline"
                                                            disabled={report.status !== 'completed'}
                                                            onClick={() => setSelectedReport(report)}
                                                        >
                                                            <Eye className="mr-1 size-3.5" />
                                                            View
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
                        {reports.last_page > 1 && (
                            <div className="mt-4 flex items-center justify-between border-t pt-4">
                                <span className="text-muted-foreground text-xs">
                                    Showing page {reports.current_page} of {reports.last_page}
                                </span>
                                <div className="flex gap-1">
                                    {reports.links.map((link, idx) => (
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

                {/* Report Detail Modal */}
                {selectedReport && (
                    <Dialog open={true} onOpenChange={() => setSelectedReport(null)}>
                        <DialogContent className="sm:max-w-xl">
                            <DialogHeader>
                                <DialogTitle>
                                    Attendance Report: {months[selectedReport.month - 1]} {selectedReport.year}
                                </DialogTitle>
                                <DialogDescription>Aggregated metrics and audit details for tenant organization.</DialogDescription>
                            </DialogHeader>

                            <div className="space-y-4 pt-2">
                                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                                    <div className="bg-card rounded-lg border p-3 text-center">
                                        <span className="text-muted-foreground block text-xs">Staff</span>
                                        <span className="text-primary text-xl font-bold">{selectedReport.summary_data?.total_employees || 0}</span>
                                    </div>
                                    <div className="bg-card rounded-lg border p-3 text-center">
                                        <span className="text-muted-foreground block text-xs">Present Shifts</span>
                                        <span className="text-xl font-bold text-emerald-600">
                                            {selectedReport.summary_data?.total_present_days || 0}
                                        </span>
                                    </div>
                                    <div className="bg-card rounded-lg border p-3 text-center">
                                        <span className="text-muted-foreground block text-xs">Absences</span>
                                        <span className="text-xl font-bold text-neutral-500">
                                            {selectedReport.summary_data?.total_absent_days || 0}
                                        </span>
                                    </div>
                                    <div className="bg-card rounded-lg border p-3 text-center">
                                        <span className="text-muted-foreground block text-xs">Late Logs</span>
                                        <span className="text-xl font-bold text-amber-600">{selectedReport.summary_data?.total_late_days || 0}</span>
                                    </div>
                                </div>

                                <div className="bg-muted/30 space-y-2 rounded-lg border p-4 text-xs">
                                    <div className="flex justify-between border-b py-1">
                                        <span className="text-muted-foreground">Report Identifier</span>
                                        <span className="font-mono">#{selectedReport.id}</span>
                                    </div>
                                    <div className="flex justify-between border-b py-1">
                                        <span className="text-muted-foreground">Records Processed</span>
                                        <span className="font-semibold">{selectedReport.summary_data?.records_processed ?? 'All'}</span>
                                    </div>
                                    <div className="flex justify-between py-1">
                                        <span className="text-muted-foreground">Completed At</span>
                                        <span>{selectedReport.generated_at ? formatDateTime(selectedReport.generated_at) : '—'}</span>
                                    </div>
                                </div>
                            </div>

                            <DialogFooter>
                                <Button onClick={() => setSelectedReport(null)}>Close</Button>
                            </DialogFooter>
                        </DialogContent>
                    </Dialog>
                )}
            </div>
        </AppLayout>
    );
}
