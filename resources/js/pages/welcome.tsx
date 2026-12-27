import AppLogoIcon from '@/components/app-logo-icon';
import { type SharedData } from '@/types';
import { Head, Link, usePage } from '@inertiajs/react';
import {
    ArrowRight,
    Building2,
    CalendarCheck,
    CalendarDays,
    CheckCircle2,
    Clock,
    FileCheck2,
    Lock,
    ShieldCheck,
    Sparkles,
    Users,
} from 'lucide-react';

const features = [
    {
        icon: Clock,
        title: 'Smart Attendance & Shifts',
        description:
            'Real-time clock in/out with 15-minute grace period tracking, shift schedules, and organization-configurable 3-hour monthly early checkout.',
        color: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
    },
    {
        icon: CalendarDays,
        title: 'Leave & Time-Off Engine',
        description:
            'Transaction-safe leave requests with automatic balance validation, overlap prevention, and one-click HR approval workflows.',
        color: 'bg-blue-500/10 text-blue-600 dark:text-blue-400',
    },
    {
        icon: Users,
        title: 'Department Teams & Day-Offs',
        description:
            'Focused department rosters with reporting manager visibility and a monthly department day-off calendar for effortless planning.',
        color: 'bg-purple-500/10 text-purple-600 dark:text-purple-400',
    },
    {
        icon: FileCheck2,
        title: 'Employee Document Vault',
        description:
            'Securely store identity, financial, education, and reference documents with verification statuses and expiry alerts.',
        color: 'bg-amber-500/10 text-amber-600 dark:text-amber-400',
    },
    {
        icon: Building2,
        title: 'Multi-Tenant Architecture',
        description:
            'Strict organization data isolation with role-based access control across System Admin, HR Admin, and Employee portals.',
        color: 'bg-cyan-500/10 text-cyan-600 dark:text-cyan-400',
    },
    {
        icon: CalendarCheck,
        title: 'Automated Monthly Reports',
        description:
            'Asynchronous attendance report generation and cached company holiday calendars built for fast, reliable enterprise operations.',
        color: 'bg-rose-500/10 text-rose-600 dark:text-rose-400',
    },
];

export default function Welcome() {
    const { auth } = usePage<SharedData>().props;

    return (
        <>
            <Head title="Enterprise HRMS — People, Attendance & Leave Management">
                <link rel="preconnect" href="https://fonts.bunny.net" />
                <link href="https://fonts.bunny.net/css?family=instrument-sans:400,500,600,700" rel="stylesheet" />
            </Head>

            <div className="min-h-screen bg-neutral-50 text-neutral-900 dark:bg-neutral-950 dark:text-neutral-50">
                {/* Top Navigation */}
                <header className="sticky top-0 z-30 border-b border-neutral-200/80 bg-white/80 backdrop-blur-md dark:border-neutral-800/80 dark:bg-neutral-950/80">
                    <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
                        <Link href="/" className="flex items-center gap-2.5">
                            <div className="flex size-9 items-center justify-center rounded-xl bg-neutral-900 text-white shadow-sm dark:bg-white dark:text-neutral-900">
                                <AppLogoIcon className="size-5 fill-current" />
                            </div>
                            <div>
                                <span className="block text-sm font-bold tracking-tight">HRMS Portal</span>
                                <span className="text-muted-foreground block text-[11px]">People & Attendance Suite</span>
                            </div>
                        </Link>

                        <nav className="hidden items-center gap-6 text-sm font-medium text-neutral-600 md:flex dark:text-neutral-400">
                            <a href="#features" className="transition-colors hover:text-neutral-900 dark:hover:text-white">
                                Modules
                            </a>
                            <a href="#security" className="transition-colors hover:text-neutral-900 dark:hover:text-white">
                                Multi-Tenancy
                            </a>
                        </nav>

                        <div className="flex items-center gap-2.5">
                            {auth.user ? (
                                <Link
                                    href={route('dashboard')}
                                    className="inline-flex items-center gap-1.5 rounded-lg bg-neutral-900 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-neutral-800 dark:bg-white dark:text-neutral-900 dark:hover:bg-neutral-200"
                                >
                                    Go to Dashboard
                                    <ArrowRight className="size-4" />
                                </Link>
                            ) : (
                                <>
                                    <Link
                                        href={route('login')}
                                        className="rounded-lg px-4 py-2 text-sm font-medium text-neutral-700 transition hover:bg-neutral-100 dark:text-neutral-200 dark:hover:bg-neutral-800"
                                    >
                                        Sign in
                                    </Link>
                                    <Link
                                        href={route('register')}
                                        className="inline-flex items-center gap-1.5 rounded-lg bg-neutral-900 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-neutral-800 dark:bg-white dark:text-neutral-900 dark:hover:bg-neutral-200"
                                    >
                                        Get Started
                                        <ArrowRight className="size-4" />
                                    </Link>
                                </>
                            )}
                        </div>
                    </div>
                </header>

                {/* Hero Section */}
                <section className="relative overflow-hidden border-b border-neutral-200/80 bg-white dark:border-neutral-800/80 dark:bg-neutral-950">
                    <div className="pointer-events-none absolute -top-24 left-1/2 h-96 w-[48rem] -translate-x-1/2 rounded-full bg-gradient-to-tr from-blue-500/10 via-emerald-500/10 to-purple-500/10 blur-3xl" />

                    <div className="relative mx-auto grid max-w-7xl gap-12 px-4 py-16 sm:px-6 md:py-24 lg:grid-cols-12 lg:items-center lg:px-8">
                        <div className="space-y-6 lg:col-span-6">
                            <div className="inline-flex items-center gap-2 rounded-full border border-neutral-200 bg-neutral-50 px-3 py-1 text-xs font-medium text-neutral-700 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-300">
                                <Sparkles className="size-3.5 text-blue-600 dark:text-blue-400" />
                                Multi-Tenant Human Resource Management System
                            </div>

                            <h1 className="text-4xl font-bold tracking-tight text-neutral-900 sm:text-5xl dark:text-white">
                                Modern HR operations,{' '}
                                <span className="bg-gradient-to-r from-blue-600 to-emerald-600 bg-clip-text text-transparent dark:from-blue-400 dark:to-emerald-400">
                                    built for clarity.
                                </span>
                            </h1>

                            <p className="max-w-xl text-base leading-relaxed text-neutral-600 sm:text-lg dark:text-neutral-400">
                                Manage attendance punches, shift timings, leave balances, department day-offs, and verified employee documents in one
                                isolated, role-aware workspace.
                            </p>

                            <div className="flex flex-wrap items-center gap-3 pt-2">
                                {auth.user ? (
                                    <Link
                                        href={route('dashboard')}
                                        className="inline-flex items-center gap-2 rounded-xl bg-neutral-900 px-6 py-3 text-sm font-semibold text-white shadow-md transition hover:bg-neutral-800 dark:bg-white dark:text-neutral-900 dark:hover:bg-neutral-200"
                                    >
                                        Open Workspace
                                        <ArrowRight className="size-4" />
                                    </Link>
                                ) : (
                                    <>
                                        <Link
                                            href={route('login')}
                                            className="inline-flex items-center gap-2 rounded-xl bg-neutral-900 px-6 py-3 text-sm font-semibold text-white shadow-md transition hover:bg-neutral-800 dark:bg-white dark:text-neutral-900 dark:hover:bg-neutral-200"
                                        >
                                            Sign in to Portal
                                            <ArrowRight className="size-4" />
                                        </Link>
                                        <Link
                                            href={route('register')}
                                            className="inline-flex items-center gap-2 rounded-xl border border-neutral-300 bg-white px-6 py-3 text-sm font-semibold text-neutral-800 transition hover:bg-neutral-50 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200 dark:hover:bg-neutral-800"
                                        >
                                            Create Account
                                        </Link>
                                    </>
                                )}
                            </div>

                            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-4 text-xs text-neutral-500 dark:text-neutral-400">
                                <span className="flex items-center gap-1.5">
                                    <CheckCircle2 className="size-4 text-emerald-500" />
                                    Role-based access control
                                </span>
                                <span className="flex items-center gap-1.5">
                                    <CheckCircle2 className="size-4 text-emerald-500" />
                                    Single-DB tenant isolation
                                </span>
                                <span className="flex items-center gap-1.5">
                                    <CheckCircle2 className="size-4 text-emerald-500" />
                                    Real-time attendance tracking
                                </span>
                            </div>
                        </div>

                        {/* Interactive-style Preview Card */}
                        <div className="lg:col-span-6">
                            <div className="rounded-2xl border border-neutral-200/90 bg-white p-5 shadow-xl dark:border-neutral-800 dark:bg-neutral-900">
                                <div className="mb-4 flex items-center justify-between border-b border-neutral-100 pb-3 dark:border-neutral-800">
                                    <div className="flex items-center gap-2.5">
                                        <div className="flex size-8 items-center justify-center rounded-lg bg-blue-600/10 text-blue-600 dark:text-blue-400">
                                            <Building2 className="size-4" />
                                        </div>
                                        <div>
                                            <p className="text-sm font-semibold">Acme Corporation</p>
                                            <p className="text-[11px] text-neutral-500">Engineering Department • General Shift</p>
                                        </div>
                                    </div>
                                    <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-2.5 py-1 text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                                        <span className="size-1.5 rounded-full bg-emerald-500" />
                                        Clocked In
                                    </span>
                                </div>

                                <div className="grid grid-cols-3 gap-3">
                                    <div className="rounded-xl border border-neutral-100 bg-neutral-50/70 p-3.5 dark:border-neutral-800 dark:bg-neutral-950/60">
                                        <span className="text-[11px] text-neutral-500">On-Time Rate</span>
                                        <p className="mt-1 text-xl font-bold text-emerald-600 dark:text-emerald-400">98%</p>
                                    </div>
                                    <div className="rounded-xl border border-neutral-100 bg-neutral-50/70 p-3.5 dark:border-neutral-800 dark:bg-neutral-950/60">
                                        <span className="text-[11px] text-neutral-500">Leave Balance</span>
                                        <p className="mt-1 text-xl font-bold">24 days</p>
                                    </div>
                                    <div className="rounded-xl border border-neutral-100 bg-neutral-50/70 p-3.5 dark:border-neutral-800 dark:bg-neutral-950/60">
                                        <span className="text-[11px] text-neutral-500">3h Early Out</span>
                                        <p className="mt-1 text-xl font-bold text-purple-600 dark:text-purple-400">1 / mo</p>
                                    </div>
                                </div>

                                <div className="mt-4 space-y-2.5 rounded-xl border border-neutral-100 bg-neutral-50/70 p-3.5 dark:border-neutral-800 dark:bg-neutral-950/60">
                                    <div className="flex items-center justify-between text-xs">
                                        <span className="font-semibold">Department Day-Offs This Month</span>
                                        <span className="text-neutral-500">Dec 2026</span>
                                    </div>
                                    <div className="flex items-center justify-between rounded-lg bg-white px-3 py-2 text-xs shadow-2xs dark:bg-neutral-900">
                                        <span className="font-medium">Alex Morgan • Casual Leave</span>
                                        <span className="text-neutral-500">Dec 30 – Jan 5</span>
                                    </div>
                                    <div className="flex items-center justify-between rounded-lg bg-white px-3 py-2 text-xs shadow-2xs dark:bg-neutral-900">
                                        <span className="font-medium">Reporting Manager • Sarah Connor</span>
                                        <span className="text-emerald-600 dark:text-emerald-400">Available</span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </section>

                {/* Features Grid */}
                <section id="features" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
                    <div className="mb-12 max-w-2xl">
                        <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">Everything your organization needs</h2>
                        <p className="mt-2 text-sm text-neutral-600 sm:text-base dark:text-neutral-400">
                            Designed for employees, HR administrators, and system-wide tenant operators.
                        </p>
                    </div>

                    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                        {features.map((feature) => {
                            const Icon = feature.icon;
                            return (
                                <div
                                    key={feature.title}
                                    className="rounded-2xl border border-neutral-200/80 bg-white p-6 shadow-xs transition hover:shadow-md dark:border-neutral-800 dark:bg-neutral-900"
                                >
                                    <div className={`mb-4 flex size-11 items-center justify-center rounded-xl ${feature.color}`}>
                                        <Icon className="size-5" />
                                    </div>
                                    <h3 className="text-base font-semibold">{feature.title}</h3>
                                    <p className="mt-2 text-sm leading-relaxed text-neutral-600 dark:text-neutral-400">{feature.description}</p>
                                </div>
                            );
                        })}
                    </div>
                </section>

                {/* Security & Roles Banner */}
                <section id="security" className="border-t border-neutral-200/80 bg-white py-14 dark:border-neutral-800 dark:bg-neutral-900/40">
                    <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-8 px-4 sm:px-6 md:flex-row md:items-center lg:px-8">
                        <div className="max-w-2xl space-y-2">
                            <div className="flex items-center gap-2 text-sm font-semibold text-blue-600 dark:text-blue-400">
                                <ShieldCheck className="size-4" />
                                Enterprise-Grade Isolation & Security
                            </div>
                            <h3 className="text-xl font-bold sm:text-2xl">Strict tenant boundaries with role-based access</h3>
                            <p className="text-sm text-neutral-600 dark:text-neutral-400">
                                Every organization operates in its own isolated tenant context with dedicated System Admin, HR Admin, and Employee
                                permissions.
                            </p>
                        </div>

                        <div className="flex items-center gap-3">
                            <div className="flex items-center gap-2 rounded-xl border border-neutral-200 bg-neutral-50 px-4 py-2.5 text-xs font-medium dark:border-neutral-800 dark:bg-neutral-900">
                                <Lock className="size-4 text-emerald-500" />
                                Sanctioned RBAC & Locking
                            </div>
                            {!auth.user && (
                                <Link
                                    href={route('login')}
                                    className="inline-flex items-center gap-1.5 rounded-xl bg-neutral-900 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-neutral-800 dark:bg-white dark:text-neutral-900"
                                >
                                    Sign in
                                    <ArrowRight className="size-4" />
                                </Link>
                            )}
                        </div>
                    </div>
                </section>

                {/* Footer */}
                <footer className="border-t border-neutral-200/80 py-6 text-center text-xs text-neutral-500 dark:border-neutral-800 dark:text-neutral-400">
                    © {new Date().getFullYear()} HRMS Portal. Multi-Tenant People & Attendance Platform.
                </footer>
            </div>
        </>
    );
}
