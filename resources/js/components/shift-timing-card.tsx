import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { type AttendanceRecord } from '@/types';
import { AlertCircle, CheckCircle2, Clock, Coffee, ShieldCheck, Sun, Timer } from 'lucide-react';
import { useEffect, useState } from 'react';

interface ShiftTimingCardProps {
    shift?: string;
    attendanceRecord?: AttendanceRecord | null;
    className?: string;
}

export function ShiftTimingCard({ shift = 'General Shift (09:00 AM - 06:00 PM)', attendanceRecord, className = '' }: ShiftTimingCardProps) {
    const isCheckedIn = !!attendanceRecord?.check_in_at;
    const isCheckedOut = !!attendanceRecord?.check_out_at;
    const status = attendanceRecord?.status;

    // Parse shift timings from string if available
    const shiftMatch = shift.match(/^(.*?)\s*\((.*?)\s*-\s*(.*?)\)$/);
    const shiftName = shiftMatch ? shiftMatch[1].trim() : shift;
    const shiftStartStr = shiftMatch ? shiftMatch[2].trim() : '09:00 AM';
    const shiftEndStr = shiftMatch ? shiftMatch[3].trim() : '06:00 PM';

    // Live elapsed timer for active shift
    const [elapsedMinutes, setElapsedMinutes] = useState<number>(0);

    useEffect(() => {
        const updateElapsed = () => {
            if (isCheckedIn && !isCheckedOut && attendanceRecord?.check_in_at) {
                const start = new Date(attendanceRecord.check_in_at).getTime();
                const now = new Date().getTime();
                const diffMins = Math.max(0, Math.floor((now - start) / (1000 * 60)));
                setElapsedMinutes(diffMins);
            } else if (isCheckedOut && attendanceRecord?.total_hours) {
                setElapsedMinutes(Math.round(attendanceRecord.total_hours * 60));
            } else {
                setElapsedMinutes(0);
            }
        };

        updateElapsed();
        const interval = setInterval(updateElapsed, 30000); // every 30s
        return () => clearInterval(interval);
    }, [isCheckedIn, isCheckedOut, attendanceRecord]);

    const totalShiftMinutes = 9 * 60; // 9 hours
    const progressPercent = Math.min(100, Math.round((elapsedMinutes / totalShiftMinutes) * 100));

    const elapsedHours = Math.floor(elapsedMinutes / 60);
    const elapsedRemainderMins = elapsedMinutes % 60;

    // Check punctuality based on 09:15 AM standard threshold
    const getPunctualityBadge = () => {
        if (isCheckedIn) {
            if (status === 'late') {
                return (
                    <Badge variant="outline" className="border-amber-500/40 bg-amber-500/10 font-medium text-amber-600">
                        <AlertCircle className="mr-1 size-3" />
                        Late Arrival
                    </Badge>
                );
            }
            return (
                <Badge variant="outline" className="border-emerald-500/40 bg-emerald-500/10 font-medium text-emerald-600">
                    <CheckCircle2 className="mr-1 size-3" />
                    On Time
                </Badge>
            );
        }

        const now = new Date();
        const currentHour = now.getHours();
        const currentMinute = now.getMinutes();
        const isPastGrace = currentHour > 9 || (currentHour === 9 && currentMinute > 15);

        if (isPastGrace) {
            return (
                <Badge variant="outline" className="border-amber-500/40 bg-amber-500/10 font-medium text-amber-600">
                    <AlertCircle className="mr-1 size-3" />
                    Past 9:15 AM Grace
                </Badge>
            );
        }

        return (
            <Badge variant="outline" className="border-blue-500/40 bg-blue-500/10 font-medium text-blue-600">
                <ShieldCheck className="mr-1 size-3" />
                Grace Active (Until 9:15 AM)
            </Badge>
        );
    };

    return (
        <Card className={`border-border/80 overflow-hidden shadow-sm ${className}`}>
            <CardHeader className="bg-muted/20 border-b pb-3">
                <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                        <div className="bg-primary/10 text-primary flex size-9 items-center justify-center rounded-lg">
                            <Clock className="size-4" />
                        </div>
                        <div>
                            <CardTitle className="text-base font-semibold">{shiftName}</CardTitle>
                            <CardDescription className="text-xs">
                                {shiftStartStr} - {shiftEndStr} • 9.0 hrs/day
                            </CardDescription>
                        </div>
                    </div>
                    {getPunctualityBadge()}
                </div>
            </CardHeader>

            <CardContent className="space-y-4 pt-4 text-sm">
                {/* Workday Timeline Progress Bar */}
                <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                        <span className="text-muted-foreground flex items-center gap-1 font-medium">
                            <Timer className="size-3.5" />
                            Workday Progress
                        </span>
                        <span className="text-foreground font-semibold">
                            {isCheckedOut
                                ? `${attendanceRecord?.total_hours || 0} hrs completed`
                                : isCheckedIn
                                  ? `${elapsedHours}h ${elapsedRemainderMins}m logged (${progressPercent}%)`
                                  : 'Not yet started'}
                        </span>
                    </div>

                    <div className="bg-muted relative h-2.5 w-full overflow-hidden rounded-full">
                        <div
                            className={`h-full rounded-full transition-all duration-700 ${
                                isCheckedOut
                                    ? 'bg-neutral-500'
                                    : progressPercent >= 90
                                      ? 'bg-emerald-500'
                                      : progressPercent >= 50
                                        ? 'bg-primary'
                                        : 'bg-blue-500'
                            }`}
                            style={{ width: `${progressPercent}%` }}
                        />
                    </div>

                    {/* Timeline markers */}
                    <div className="text-muted-foreground flex justify-between text-[10px]">
                        <span>{shiftStartStr}</span>
                        <span className="text-center font-mono">Break (1:00 PM)</span>
                        <span>{shiftEndStr}</span>
                    </div>
                </div>

                {/* Shift Details Grid */}
                <div className="bg-muted/40 grid grid-cols-2 gap-2 rounded-lg p-2.5 text-xs">
                    <div>
                        <span className="text-muted-foreground block text-[11px]">Clock-In Grace</span>
                        <span className="text-foreground font-semibold">15 mins (09:15 AM)</span>
                    </div>
                    <div>
                        <span className="text-muted-foreground block text-[11px]">Full Day Minimum</span>
                        <span className="text-foreground font-semibold">8.0 hrs worked</span>
                    </div>
                    <div>
                        <span className="text-muted-foreground block text-[11px]">Half Day Cutoff</span>
                        <span className="text-foreground font-semibold">Under 4.5 hrs</span>
                    </div>
                    <div>
                        <span className="text-muted-foreground block text-[11px]">Work Days</span>
                        <span className="text-foreground font-semibold">Mon - Fri (Sat/Sun Off)</span>
                    </div>
                </div>

                {/* Clock Status Summary */}
                {isCheckedIn ? (
                    <div className="border-border/60 flex items-center justify-between rounded-lg border p-2.5 text-xs">
                        <div className="flex items-center gap-2">
                            <Sun className="size-4 text-amber-500" />
                            <div>
                                <span className="text-foreground font-medium">
                                    Checked in at{' '}
                                    {new Date(attendanceRecord.check_in_at!).toLocaleTimeString([], {
                                        hour: '2-digit',
                                        minute: '2-digit',
                                    })}
                                </span>
                                {attendanceRecord.notes && (
                                    <span className="text-muted-foreground block max-w-[200px] truncate text-[11px]">
                                        Note: {attendanceRecord.notes}
                                    </span>
                                )}
                            </div>
                        </div>
                        {isCheckedOut && (
                            <Badge variant="secondary" className="text-[11px]">
                                Clocked Out
                            </Badge>
                        )}
                    </div>
                ) : (
                    <div className="text-muted-foreground flex items-center gap-2 text-xs">
                        <Coffee className="size-3.5 shrink-0" />
                        <span>Ready to start your shift. Use the punch button above to clock in.</span>
                    </div>
                )}
            </CardContent>
        </Card>
    );
}
