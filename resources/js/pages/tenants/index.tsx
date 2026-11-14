import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import AppLayout from '@/layouts/app-layout';
import { type BreadcrumbItem, type PaginatedData, type SharedData, type TenantModel } from '@/types';
import { Head, router, useForm, usePage } from '@inertiajs/react';
import { AlertCircle, Building2, CheckCircle2, Globe, Plus, Users } from 'lucide-react';
import { useState } from 'react';

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Dashboard', href: '/dashboard' },
    { title: 'Tenants', href: '/tenants' },
];

interface TenantsIndexProps {
    tenants: PaginatedData<TenantModel>;
}

const timezones = [
    'UTC',
    'America/New_York',
    'America/Chicago',
    'America/Los_Angeles',
    'Europe/London',
    'Europe/Paris',
    'Asia/Dubai',
    'Asia/Kolkata',
    'Asia/Singapore',
    'Asia/Tokyo',
    'Australia/Sydney',
];

export default function TenantsIndex({ tenants }: TenantsIndexProps) {
    const { flash } = usePage<SharedData>().props;

    // Create Tenant Modal
    const [createModalOpen, setCreateModalOpen] = useState(false);
    const createForm = useForm({
        name: '',
        domain: '',
        timezone: 'UTC',
        early_checkout_enabled: false,
    });

    const handleCreateTenant = (e: React.FormEvent) => {
        e.preventDefault();
        createForm.post('/tenants', {
            onSuccess: () => {
                setCreateModalOpen(false);
                createForm.reset();
            },
        });
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Multi-Tenant Administration" />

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
                        <div className="mb-1 flex items-center gap-2">
                            <h1 className="text-2xl font-bold tracking-tight">Tenant Organizations</h1>
                            <Badge variant="outline" className="border-purple-300 bg-purple-50 text-purple-600 dark:bg-purple-950/40">
                                System Admin
                            </Badge>
                        </div>
                        <p className="text-muted-foreground text-sm">Manage tenant companies, custom domains, and isolated database contexts</p>
                    </div>

                    <Dialog open={createModalOpen} onOpenChange={setCreateModalOpen}>
                        <DialogTrigger asChild>
                            <Button className="shadow-md">
                                <Plus className="mr-1.5 size-4" />
                                Add Tenant Company
                            </Button>
                        </DialogTrigger>
                        <DialogContent className="sm:max-w-md">
                            <DialogHeader>
                                <DialogTitle>Add Tenant Company</DialogTitle>
                                <DialogDescription>
                                    Provision an isolated organization tenant on the HRMS single database architecture.
                                </DialogDescription>
                            </DialogHeader>
                            <form onSubmit={handleCreateTenant} className="space-y-4 pt-2">
                                <div className="space-y-1.5">
                                    <Label htmlFor="ten-name">Company Name</Label>
                                    <Input
                                        id="ten-name"
                                        required
                                        placeholder="e.g. Cyberdyne Systems"
                                        value={createForm.data.name}
                                        onChange={(e) => createForm.setData('name', e.target.value)}
                                    />
                                    {createForm.errors.name && <span className="text-xs text-red-500">{createForm.errors.name}</span>}
                                </div>

                                <div className="space-y-1.5">
                                    <Label htmlFor="ten-domain">Subdomain / Domain</Label>
                                    <Input
                                        id="ten-domain"
                                        required
                                        placeholder="cyberdyne.hrms.test"
                                        value={createForm.data.domain}
                                        onChange={(e) => createForm.setData('domain', e.target.value)}
                                    />
                                    {createForm.errors.domain && <span className="text-xs text-red-500">{createForm.errors.domain}</span>}
                                </div>

                                <div className="space-y-1.5">
                                    <Label htmlFor="ten-tz">Timezone</Label>
                                    <Select value={createForm.data.timezone} onValueChange={(val) => createForm.setData('timezone', val)}>
                                        <SelectTrigger id="ten-tz">
                                            <SelectValue placeholder="Select Timezone" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {timezones.map((tz) => (
                                                <SelectItem key={tz} value={tz}>
                                                    {tz}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                    {createForm.errors.timezone && <span className="text-xs text-red-500">{createForm.errors.timezone}</span>}
                                </div>

                                <div className="flex items-center justify-between rounded-lg border p-3">
                                    <div className="space-y-0.5">
                                        <Label htmlFor="create-eco" className="text-sm font-medium cursor-pointer">
                                            3-Hour Early Checkout
                                        </Label>
                                        <p className="text-muted-foreground text-xs">Allow employees to take 3-hour checkout once a month</p>
                                    </div>
                                    <input
                                        id="create-eco"
                                        type="checkbox"
                                        checked={createForm.data.early_checkout_enabled}
                                        onChange={(e) => createForm.setData('early_checkout_enabled', e.target.checked)}
                                        className="text-primary focus:ring-primary size-4 rounded border-neutral-300"
                                    />
                                </div>

                                <DialogFooter>
                                    <Button type="button" variant="outline" onClick={() => setCreateModalOpen(false)}>
                                        Cancel
                                    </Button>
                                    <Button type="submit" disabled={createForm.processing}>
                                        Create Tenant
                                    </Button>
                                </DialogFooter>
                            </form>
                        </DialogContent>
                    </Dialog>
                </div>

                {/* Tenants Table Card */}
                <Card className="shadow-sm">
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2 text-lg">
                            <Building2 className="size-5" />
                            Provisioned Tenants ({tenants.total})
                        </CardTitle>
                        <CardDescription>Each tenant's data is strictly isolated via Spatie Laravel Multi-Tenancy</CardDescription>
                    </CardHeader>
                    <CardContent>
                        {tenants.data.length === 0 ? (
                            <p className="text-muted-foreground py-10 text-center text-sm">No tenants found.</p>
                        ) : (
                            <div className="overflow-x-auto">
                                <table className="w-full text-left text-sm">
                                    <thead className="text-muted-foreground bg-muted/40 border-b text-xs uppercase">
                                        <tr>
                                            <th className="px-4 py-3">Organization</th>
                                            <th className="px-4 py-3">Domain</th>
                                            <th className="px-4 py-3">Timezone</th>
                                            <th className="px-4 py-3">Early Checkout (3h/mo)</th>
                                            <th className="px-4 py-3">Total Users</th>
                                            <th className="px-4 py-3">Created At</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y">
                                        {tenants.data.map((tenant) => (
                                            <tr key={tenant.id} className="hover:bg-muted/20">
                                                <td className="text-foreground px-4 py-3 font-bold">
                                                    <div className="flex items-center gap-2.5">
                                                        <div className="bg-primary/10 text-primary flex size-8 items-center justify-center rounded-lg text-xs font-bold">
                                                            {tenant.name.slice(0, 2).toUpperCase()}
                                                        </div>
                                                        <div>
                                                            <span>{tenant.name}</span>
                                                            <span className="text-muted-foreground block font-mono text-xs">ID: #{tenant.id}</span>
                                                        </div>
                                                    </div>
                                                </td>
                                                <td className="text-muted-foreground px-4 py-3">
                                                    <div className="flex items-center gap-1.5 font-mono text-xs">
                                                        <Globe className="text-primary size-3.5" />
                                                        {tenant.domain}
                                                    </div>
                                                </td>
                                                <td className="px-4 py-3 font-mono text-xs">{tenant.timezone}</td>
                                                <td className="px-4 py-3">
                                                    <div className="flex items-center gap-2">
                                                        <Badge
                                                            variant="outline"
                                                            className={
                                                                tenant.early_checkout_enabled
                                                                    ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-600'
                                                                    : 'border-neutral-500/30 text-neutral-500'
                                                            }
                                                        >
                                                            {tenant.early_checkout_enabled ? 'Enabled' : 'Disabled'}
                                                        </Badge>
                                                        <Button
                                                            variant={tenant.early_checkout_enabled ? 'outline' : 'secondary'}
                                                            size="sm"
                                                            className="h-7 text-xs"
                                                            onClick={() => router.patch(`/tenants/${tenant.id}/toggle-early-checkout`, {}, { preserveScroll: true })}
                                                        >
                                                            {tenant.early_checkout_enabled ? 'Disable' : 'Enable'}
                                                        </Button>
                                                    </div>
                                                </td>
                                                <td className="px-4 py-3 font-medium">
                                                    <div className="flex items-center gap-1 text-xs">
                                                        <Users className="text-muted-foreground size-3.5" />
                                                        {tenant.users_count !== undefined ? `${tenant.users_count} users` : '—'}
                                                    </div>
                                                </td>
                                                <td className="text-muted-foreground px-4 py-3 text-xs whitespace-nowrap">
                                                    {new Date(tenant.created_at).toLocaleDateString([], {
                                                        month: 'short',
                                                        day: 'numeric',
                                                        year: 'numeric',
                                                    })}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}

                        {/* Pagination Links */}
                        {tenants.last_page > 1 && (
                            <div className="mt-4 flex items-center justify-between border-t pt-4">
                                <span className="text-muted-foreground text-xs">
                                    Showing page {tenants.current_page} of {tenants.last_page}
                                </span>
                                <div className="flex gap-1">
                                    {tenants.links.map((link, idx) => (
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
        </AppLayout>
    );
}
