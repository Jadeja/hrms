import { Head, Link, useForm } from '@inertiajs/react';
import { Building2, CalendarCheck, CheckCircle2, Eye, EyeOff, LoaderCircle, Lock, Mail, ShieldCheck } from 'lucide-react';
import { FormEventHandler, useState } from 'react';

import AppLogoIcon from '@/components/app-logo-icon';
import InputError from '@/components/input-error';
import TextLink from '@/components/text-link';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

type LoginForm = {
    email: string;
    password: string;
    remember: boolean;
};

interface LoginProps {
    status?: string;
    canResetPassword: boolean;
}

export default function Login({ status, canResetPassword }: LoginProps) {
    const [showPassword, setShowPassword] = useState(false);

    const { data, setData, post, processing, errors, reset } = useForm<LoginForm>({
        email: '',
        password: '',
        remember: false,
    });

    const submit: FormEventHandler = (e) => {
        e.preventDefault();
        post(route('login'), {
            onFinish: () => reset('password'),
        });
    };

    return (
        <>
            <Head title="Sign in — HRMS Portal" />

            <div className="grid min-h-dvh bg-neutral-50 lg:grid-cols-2 dark:bg-neutral-950">
                {/* Left Brand & Highlights Panel */}
                <div className="relative hidden flex-col justify-between overflow-hidden bg-neutral-950 p-10 text-white lg:flex">
                    <div className="pointer-events-none absolute -top-24 -right-24 size-96 rounded-full bg-blue-600/20 blur-3xl" />
                    <div className="pointer-events-none absolute -bottom-24 -left-24 size-96 rounded-full bg-emerald-500/15 blur-3xl" />

                    <Link href={route('home')} className="relative z-10 flex items-center gap-3">
                        <div className="flex size-10 items-center justify-center rounded-xl bg-white text-neutral-950 shadow-sm">
                            <AppLogoIcon className="size-6 fill-current" />
                        </div>
                        <div>
                            <span className="block text-base font-bold tracking-tight">HRMS Portal</span>
                            <span className="block text-xs text-neutral-400">Multi-Tenant Workforce Suite</span>
                        </div>
                    </Link>

                    <div className="relative z-10 max-w-md space-y-6">
                        <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs font-medium text-neutral-200">
                            <ShieldCheck className="size-3.5 text-emerald-400" />
                            Isolated Enterprise Workspace
                        </div>

                        <h2 className="text-3xl leading-tight font-bold tracking-tight">
                            Manage your workday, team, and time-off in one place.
                        </h2>

                        <p className="text-sm leading-relaxed text-neutral-400">
                            Sign in to clock in/out, view your department roster and reporting manager, check monthly department day-offs, and manage
                            leave requests.
                        </p>

                        <div className="space-y-3 pt-2">
                            <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/5 p-3.5">
                                <CalendarCheck className="size-5 shrink-0 text-emerald-400" />
                                <div>
                                    <p className="text-sm font-medium">Real-time Attendance & Shifts</p>
                                    <p className="text-xs text-neutral-400">Daily punch logs, grace periods & 3h monthly early checkout</p>
                                </div>
                            </div>
                            <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/5 p-3.5">
                                <Building2 className="size-5 shrink-0 text-blue-400" />
                                <div>
                                    <p className="text-sm font-medium">Department Teams & Day-Offs</p>
                                    <p className="text-xs text-neutral-400">See your department colleagues, manager & monthly off days</p>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="relative z-10 flex items-center gap-4 text-xs text-neutral-500">
                        <span className="flex items-center gap-1.5">
                            <CheckCircle2 className="size-3.5 text-emerald-500" />
                            Role-Based Access
                        </span>
                        <span>•</span>
                        <span>Encrypted Sessions</span>
                    </div>
                </div>

                {/* Right Login Form Panel */}
                <div className="flex flex-col items-center justify-center p-6 sm:p-10">
                    <div className="w-full max-w-md space-y-6">
                        <div className="flex flex-col items-center text-center lg:items-start lg:text-left">
                            <Link href={route('home')} className="mb-4 flex items-center gap-2 lg:hidden">
                                <div className="flex size-9 items-center justify-center rounded-xl bg-neutral-900 text-white dark:bg-white dark:text-neutral-900">
                                    <AppLogoIcon className="size-5 fill-current" />
                                </div>
                                <span className="text-base font-bold">HRMS Portal</span>
                            </Link>
                            <h1 className="text-2xl font-bold tracking-tight text-neutral-900 dark:text-white">Welcome back</h1>
                            <p className="text-muted-foreground mt-1 text-sm">Enter your credentials to access your organization portal</p>
                        </div>

                        {status && (
                            <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm font-medium text-emerald-700 dark:text-emerald-300">
                                {status}
                            </div>
                        )}

                        <div className="rounded-2xl border border-neutral-200/80 bg-white p-6 shadow-sm sm:p-8 dark:border-neutral-800 dark:bg-neutral-900">
                            <form className="flex flex-col gap-5" onSubmit={submit}>
                                <div className="grid gap-2">
                                    <Label htmlFor="email">Work Email</Label>
                                    <div className="relative">
                                        <Mail className="text-muted-foreground pointer-events-none absolute top-2.5 left-3 size-4" />
                                        <Input
                                            id="email"
                                            type="email"
                                            required
                                            autoFocus
                                            tabIndex={1}
                                            autoComplete="email"
                                            value={data.email}
                                            onChange={(e) => setData('email', e.target.value)}
                                            placeholder="name@company.com"
                                            className="pl-9"
                                        />
                                    </div>
                                    <InputError message={errors.email} />
                                </div>

                                <div className="grid gap-2">
                                    <div className="flex items-center justify-between">
                                        <Label htmlFor="password">Password</Label>
                                        {canResetPassword && (
                                            <TextLink href={route('password.request')} className="text-xs font-medium" tabIndex={5}>
                                                Forgot password?
                                            </TextLink>
                                        )}
                                    </div>
                                    <div className="relative">
                                        <Lock className="text-muted-foreground pointer-events-none absolute top-2.5 left-3 size-4" />
                                        <Input
                                            id="password"
                                            type={showPassword ? 'text' : 'password'}
                                            required
                                            tabIndex={2}
                                            autoComplete="current-password"
                                            value={data.password}
                                            onChange={(e) => setData('password', e.target.value)}
                                            placeholder="Enter your password"
                                            className="pr-9 pl-9"
                                        />
                                        <button
                                            type="button"
                                            onClick={() => setShowPassword((prev) => !prev)}
                                            className="text-muted-foreground hover:text-foreground absolute top-2.5 right-3"
                                            aria-label={showPassword ? 'Hide password' : 'Show password'}
                                        >
                                            {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                                        </button>
                                    </div>
                                    <InputError message={errors.password} />
                                </div>

                                <div className="flex items-center space-x-2.5">
                                    <Checkbox
                                        id="remember"
                                        name="remember"
                                        checked={data.remember}
                                        onCheckedChange={(checked) => setData('remember', Boolean(checked))}
                                        tabIndex={3}
                                    />
                                    <Label htmlFor="remember" className="cursor-pointer text-sm font-normal">
                                        Keep me signed in
                                    </Label>
                                </div>

                                <Button type="submit" className="mt-1 h-10 w-full font-semibold" tabIndex={4} disabled={processing}>
                                    {processing && <LoaderCircle className="mr-2 size-4 animate-spin" />}
                                    Sign in
                                </Button>
                            </form>
                        </div>

                        <p className="text-muted-foreground text-center text-sm">
                            Don't have an account?{' '}
                            <TextLink href={route('register')} className="font-semibold" tabIndex={6}>
                                Create an account
                            </TextLink>
                        </p>
                    </div>
                </div>
            </div>
        </>
    );
}
