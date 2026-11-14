import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import AppLayout from '@/layouts/app-layout';
import { type BreadcrumbItem, type CompanyHoliday, type SharedData } from '@/types';
import { Head, router, useForm, usePage } from '@inertiajs/react';
import { AlertCircle, Calendar, CheckCircle2, Plus, Repeat, Trash2 } from 'lucide-react';
import { useState } from 'react';

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Dashboard', href: '/dashboard' },
    { title: 'Company Holidays', href: '/holidays' },
];

interface HolidaysIndexProps {
    holidays: CompanyHoliday[];
    year: number;
    isHrOrAdmin: boolean;
}

export default function HolidaysIndex({ holidays = [], year, isHrOrAdmin }: HolidaysIndexProps) {
    const { flash } = usePage<SharedData>().props;

    // Add Holiday Modal state
    const [addModalOpen, setAddModalOpen] = useState(false);
    const addForm = useForm({
        name: '',
        date: `${year}-01-01`,
        is_recurring: false,
    });

    const handleAddHoliday = (e: React.FormEvent) => {
        e.preventDefault();
        addForm.post('/holidays', {
            onSuccess: () => {
                setAddModalOpen(false);
                addForm.reset();
            },
        });
    };

    // Delete Holiday Confirmation state
    const [deletingHoliday, setDeletingHoliday] = useState<CompanyHoliday | null>(null);
    const deleteForm = useForm({});

    const handleConfirmDelete = () => {
        if (!deletingHoliday) return;
        deleteForm.delete(`/holidays/${deletingHoliday.id}`, {
            onSuccess: () => {
                setDeletingHoliday(null);
            },
        });
    };

    // Year selection
    const years = [year - 1, year, year + 1];
    const handleYearChange = (selectedYear: number) => {
        router.get('/holidays', { year: selectedYear }, { preserveState: true });
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Company Holidays" />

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

                {/* Header with year filter & add button */}
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <h1 className="text-2xl font-bold tracking-tight">Company Holidays</h1>
                        <p className="text-muted-foreground text-sm">Official company calendar and recognized holidays for {year}</p>
                    </div>

                    <div className="flex items-center gap-3">
                        {/* Year Selector Buttons */}
                        <div className="bg-muted/40 inline-flex rounded-lg border p-1">
                            {years.map((y) => (
                                <button
                                    key={y}
                                    type="button"
                                    onClick={() => handleYearChange(y)}
                                    className={`rounded-md px-3 py-1 text-xs font-semibold transition-all ${
                                        y === year ? 'bg-background text-foreground shadow-xs' : 'text-muted-foreground hover:text-foreground'
                                    }`}
                                >
                                    {y}
                                </button>
                            ))}
                        </div>

                        {/* Add Holiday Button (HR Admin) */}
                        {isHrOrAdmin && (
                            <Dialog open={addModalOpen} onOpenChange={setAddModalOpen}>
                                <DialogTrigger asChild>
                                    <Button className="shadow-md">
                                        <Plus className="mr-1.5 size-4" />
                                        Add Holiday
                                    </Button>
                                </DialogTrigger>
                                <DialogContent className="sm:max-w-md">
                                    <DialogHeader>
                                        <DialogTitle>Add Company Holiday</DialogTitle>
                                        <DialogDescription>Add a recognized holiday to the company schedule for {year}.</DialogDescription>
                                    </DialogHeader>
                                    <form onSubmit={handleAddHoliday} className="space-y-4 pt-2">
                                        <div className="space-y-1.5">
                                            <Label htmlFor="hol-name">Holiday Name</Label>
                                            <Input
                                                id="hol-name"
                                                required
                                                placeholder="e.g. Founder's Day / Eid / Diwali"
                                                value={addForm.data.name}
                                                onChange={(e) => addForm.setData('name', e.target.value)}
                                            />
                                            {addForm.errors.name && <span className="text-xs text-red-500">{addForm.errors.name}</span>}
                                        </div>

                                        <div className="space-y-1.5">
                                            <Label htmlFor="hol-date">Date</Label>
                                            <Input
                                                id="hol-date"
                                                type="date"
                                                required
                                                value={addForm.data.date}
                                                onChange={(e) => addForm.setData('date', e.target.value)}
                                            />
                                            {addForm.errors.date && <span className="text-xs text-red-500">{addForm.errors.date}</span>}
                                        </div>

                                        <div className="flex items-center gap-2 pt-1">
                                            <input
                                                id="hol-recurring"
                                                type="checkbox"
                                                className="text-primary focus:ring-primary size-4 rounded border-neutral-300"
                                                checked={addForm.data.is_recurring}
                                                onChange={(e) => addForm.setData('is_recurring', e.target.checked)}
                                            />
                                            <Label htmlFor="hol-recurring" className="cursor-pointer text-sm font-normal">
                                                Recurs every year on this day
                                            </Label>
                                        </div>

                                        <DialogFooter>
                                            <Button type="button" variant="outline" onClick={() => setAddModalOpen(false)}>
                                                Cancel
                                            </Button>
                                            <Button type="submit" disabled={addForm.processing}>
                                                Save Holiday
                                            </Button>
                                        </DialogFooter>
                                    </form>
                                </DialogContent>
                            </Dialog>
                        )}
                    </div>
                </div>

                {/* Holiday Cards Grid */}
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                    {holidays.length === 0 ? (
                        <div className="col-span-full">
                            <Card>
                                <CardContent className="text-muted-foreground py-12 text-center">
                                    <Calendar className="text-muted-foreground/60 mx-auto mb-2 size-8" />
                                    <p className="text-base font-semibold">No holidays scheduled for {year}</p>
                                    <p className="mt-1 text-xs">
                                        {isHrOrAdmin
                                            ? 'Click "Add Holiday" above to add official company holidays.'
                                            : 'Check back soon for updated holiday announcements.'}
                                    </p>
                                </CardContent>
                            </Card>
                        </div>
                    ) : (
                        holidays.map((holiday) => {
                            const hDate = new Date(holiday.date);
                            const now = new Date();
                            now.setHours(0, 0, 0, 0);
                            const diffDays = Math.ceil((hDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
                            const isPast = diffDays < 0;

                            return (
                                <Card
                                    key={holiday.id}
                                    className={`relative overflow-hidden transition-all hover:shadow-md ${
                                        isPast ? 'bg-muted/30 opacity-60' : 'bg-card'
                                    }`}
                                >
                                    <CardContent className="flex items-start justify-between gap-4 p-5">
                                        <div className="flex items-start gap-4">
                                            {/* Date Box */}
                                            <div
                                                className={`flex size-14 shrink-0 flex-col items-center justify-center rounded-xl border text-center font-bold ${
                                                    isPast ? 'bg-muted text-muted-foreground' : 'bg-primary/10 border-primary/20 text-primary'
                                                }`}
                                            >
                                                <span className="text-[10px] leading-none font-semibold uppercase">
                                                    {hDate.toLocaleString('default', { month: 'short' })}
                                                </span>
                                                <span className="mt-1 text-xl leading-none">{hDate.getDate()}</span>
                                            </div>

                                            {/* Details */}
                                            <div>
                                                <h3 className="text-base leading-tight font-semibold">{holiday.name}</h3>
                                                <p className="text-muted-foreground mt-1 text-xs">
                                                    {hDate.toLocaleDateString([], { weekday: 'long', year: 'numeric' })}
                                                </p>

                                                <div className="mt-2 flex items-center gap-2">
                                                    <Badge
                                                        variant="secondary"
                                                        className={`text-xs ${
                                                            diffDays === 0
                                                                ? 'border-emerald-500/20 bg-emerald-500/10 text-emerald-600'
                                                                : isPast
                                                                  ? 'bg-muted text-muted-foreground'
                                                                  : 'bg-primary/10 text-primary'
                                                        }`}
                                                    >
                                                        {diffDays === 0
                                                            ? 'Today 🎉'
                                                            : diffDays === 1
                                                              ? 'Tomorrow'
                                                              : isPast
                                                                ? 'Passed'
                                                                : `In ${diffDays} days`}
                                                    </Badge>

                                                    {holiday.is_recurring && (
                                                        <Badge variant="outline" className="text-muted-foreground flex items-center gap-1 text-xs">
                                                            <Repeat className="size-3" />
                                                            Annual
                                                        </Badge>
                                                    )}
                                                </div>
                                            </div>
                                        </div>

                                        {/* Action buttons (HR Admin) */}
                                        {isHrOrAdmin && (
                                            <Button
                                                variant="ghost"
                                                size="icon"
                                                className="text-muted-foreground size-8 shrink-0 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40"
                                                onClick={() => setDeletingHoliday(holiday)}
                                            >
                                                <Trash2 className="size-4" />
                                            </Button>
                                        )}
                                    </CardContent>
                                </Card>
                            );
                        })
                    )}
                </div>

                {/* Delete Holiday Confirmation Dialog */}
                {deletingHoliday && (
                    <Dialog open={true} onOpenChange={() => setDeletingHoliday(null)}>
                        <DialogContent className="sm:max-w-md">
                            <DialogHeader>
                                <DialogTitle>Delete Company Holiday</DialogTitle>
                                <DialogDescription>
                                    Are you sure you want to remove <strong className="text-foreground">{deletingHoliday.name}</strong> scheduled for{' '}
                                    <strong className="text-foreground">
                                        {new Date(deletingHoliday.date).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' })}
                                    </strong>{' '}
                                    from the company calendar? This cannot be undone.
                                </DialogDescription>
                            </DialogHeader>
                            <DialogFooter className="mt-2">
                                <Button type="button" variant="outline" onClick={() => setDeletingHoliday(null)}>
                                    Keep Holiday
                                </Button>
                                <Button type="button" variant="destructive" disabled={deleteForm.processing} onClick={handleConfirmDelete}>
                                    Delete Holiday
                                </Button>
                            </DialogFooter>
                        </DialogContent>
                    </Dialog>
                )}
            </div>
        </AppLayout>
    );
}
