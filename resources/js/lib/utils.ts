import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
    return twMerge(clsx(inputs));
}

export function parseDateLocal(value: string): Date {
    const match = value.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (match) {
        const [, year, month, day] = match;
        return new Date(Number(year), Number(month) - 1, Number(day));
    }

    return new Date(value);
}

export function formatDate(value: string): string {
    const d = parseDateLocal(value);
    if (Number.isNaN(d.getTime())) {
        return value;
    }

    return d.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
    });
}

export function formatDateWithWeekday(value: string): string {
    const d = parseDateLocal(value);
    if (Number.isNaN(d.getTime())) {
        return value;
    }

    return d.toLocaleDateString('en-US', {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
        year: 'numeric',
    });
}

export function formatDateTime(value: string): string {
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) {
        return value;
    }

    return d.toLocaleString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
    });
}

export function formatDateRange(startDate: string, endDate: string): string {
    const start = formatDate(startDate);
    const end = formatDate(endDate);

    return start === end ? start : `${start} – ${end}`;
}
