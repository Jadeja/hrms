import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useInitials } from '@/hooks/use-initials';
import AppLayout from '@/layouts/app-layout';
import { type BreadcrumbItem, type EmployeeDocument, type PaginatedData, type SharedData } from '@/types';
import { Head, router, useForm, usePage } from '@inertiajs/react';
import {
    AlertCircle,
    CheckCircle2,
    Clock,
    Download,
    FileCheck2,
    FileText,
    FolderKanban,
    GraduationCap,
    Landmark,
    RotateCcw,
    Search,
    Shield,
    Trash2,
    Upload,
    UserCheck,
} from 'lucide-react';
import { useState } from 'react';

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Dashboard', href: '/dashboard' },
    { title: 'Documents', href: '/documents' },
];

interface TenantEmployeeItem {
    id: number;
    name: string;
    email: string;
    department?: string;
}

interface DocumentsIndexProps {
    documents: PaginatedData<EmployeeDocument>;
    categoryCounts: {
        all: number;
        identity: number;
        financial: number;
        education: number;
        reference: number;
        other: number;
    };
    categories: string[];
    tenantEmployees: TenantEmployeeItem[];
    isHrOrAdmin: boolean;
    filters: {
        category: string;
        user_id: string;
        search?: string;
    };
}

export default function DocumentsIndex({
    documents,
    categoryCounts,
    categories = [],
    tenantEmployees = [],
    isHrOrAdmin,
    filters,
}: DocumentsIndexProps) {
    const { flash, auth } = usePage<SharedData>().props;
    const currentUser = auth?.user;
    const getInitials = useInitials();

    // Upload Modal State
    const [uploadModalOpen, setUploadModalOpen] = useState(false);
    const uploadForm = useForm<{
        category: string;
        title: string;
        document_number: string;
        expiry_date: string;
        notes: string;
        file: File | null;
        user_id: string;
    }>({
        category: 'identity',
        title: '',
        document_number: '',
        expiry_date: '',
        notes: '',
        file: null,
        user_id: currentUser ? String(currentUser.id) : '',
    });

    const handleUpload = (e: React.FormEvent) => {
        e.preventDefault();
        uploadForm.post('/documents', {
            forceFormData: true,
            onSuccess: () => {
                setUploadModalOpen(false);
                uploadForm.reset();
            },
        });
    };

    // Delete Document Modal State
    const [deletingDoc, setDeletingDoc] = useState<EmployeeDocument | null>(null);
    const deleteForm = useForm({});

    const handleConfirmDelete = () => {
        if (!deletingDoc) return;
        deleteForm.delete(`/documents/${deletingDoc.id}`, {
            onSuccess: () => {
                setDeletingDoc(null);
            },
        });
    };

    // Filter controls
    const [selectedCategory, setSelectedCategory] = useState(filters.category || 'all');
    const [selectedEmployee, setSelectedEmployee] = useState(filters.user_id || 'all');
    const [searchTerm, setSearchTerm] = useState(filters.search || '');

    const applyFilters = (newCategory?: string, newEmployee?: string) => {
        const cat = newCategory !== undefined ? newCategory : selectedCategory;
        const emp = newEmployee !== undefined ? newEmployee : selectedEmployee;

        router.get(
            '/documents',
            {
                category: cat !== 'all' ? cat : undefined,
                user_id: emp !== 'all' ? emp : undefined,
                search: searchTerm || undefined,
            },
            { preserveState: true },
        );
    };

    const handleCategoryClick = (cat: string) => {
        setSelectedCategory(cat);
        applyFilters(cat, selectedEmployee);
    };

    const handleSearchSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        applyFilters();
    };

    const handleReset = () => {
        setSelectedCategory('all');
        setSelectedEmployee('all');
        setSearchTerm('');
        router.get('/documents', {}, { preserveState: true });
    };

    // Category styling & icons
    const getCategoryConfig = (cat: string) => {
        switch (cat) {
            case 'identity':
                return {
                    label: 'Identity Document',
                    icon: Shield,
                    badgeClass: 'border-blue-500/30 bg-blue-500/10 text-blue-600 dark:text-blue-400',
                    iconBg: 'bg-blue-500/10 text-blue-600',
                };
            case 'financial':
                return {
                    label: 'Financial & Banking',
                    icon: Landmark,
                    badgeClass: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
                    iconBg: 'bg-emerald-500/10 text-emerald-600',
                };
            case 'education':
                return {
                    label: 'Education & Degrees',
                    icon: GraduationCap,
                    badgeClass: 'border-purple-500/30 bg-purple-500/10 text-purple-600 dark:text-purple-400',
                    iconBg: 'bg-purple-500/10 text-purple-600',
                };
            case 'reference':
                return {
                    label: 'Work & Reference',
                    icon: UserCheck,
                    badgeClass: 'border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-400',
                    iconBg: 'bg-amber-500/10 text-amber-600',
                };
            default:
                return {
                    label: 'General Document',
                    icon: FileText,
                    badgeClass: 'border-neutral-500/30 bg-neutral-500/10 text-neutral-600',
                    iconBg: 'bg-muted text-foreground',
                };
        }
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Employee Documents" />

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

                {/* Header & Upload Modal Action */}
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <h1 className="text-2xl font-bold tracking-tight">Employee Documents</h1>
                        <p className="text-muted-foreground text-sm">
                            Manage and organize identity proofs, banking information, educational records, and references
                        </p>
                    </div>

                    <Dialog open={uploadModalOpen} onOpenChange={setUploadModalOpen}>
                        <DialogTrigger asChild>
                            <Button className="shadow-md">
                                <Upload className="mr-1.5 size-4" />
                                Upload Document
                            </Button>
                        </DialogTrigger>
                        <DialogContent className="sm:max-w-md">
                            <DialogHeader>
                                <DialogTitle>Upload Employee Document</DialogTitle>
                                <DialogDescription>
                                    Add an official document to the secure employee vault. Accepted: PDF, JPG, PNG, DOCX (up to 10MB).
                                </DialogDescription>
                            </DialogHeader>

                            <form onSubmit={handleUpload} className="space-y-4 pt-2">
                                {/* Employee Selector (for HR Admin) */}
                                {isHrOrAdmin && tenantEmployees.length > 0 && (
                                    <div className="space-y-1.5">
                                        <Label htmlFor="doc-user">Employee</Label>
                                        <Select value={uploadForm.data.user_id} onValueChange={(val) => uploadForm.setData('user_id', val)}>
                                            <SelectTrigger id="doc-user">
                                                <SelectValue placeholder="Select Staff Member" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                {tenantEmployees.map((emp) => (
                                                    <SelectItem key={emp.id} value={String(emp.id)}>
                                                        {emp.name} ({emp.department || 'General'})
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                        {uploadForm.errors.user_id && <span className="text-xs text-red-500">{uploadForm.errors.user_id}</span>}
                                    </div>
                                )}

                                {/* Category */}
                                <div className="space-y-1.5">
                                    <Label htmlFor="doc-category">Document Category</Label>
                                    <Select value={uploadForm.data.category} onValueChange={(val) => uploadForm.setData('category', val)}>
                                        <SelectTrigger id="doc-category">
                                            <SelectValue placeholder="Select Category" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="identity">Identity (Passport, National ID, PAN, Driving License)</SelectItem>
                                            <SelectItem value="financial">Financial (Bank Account, Void Cheque, Tax Form)</SelectItem>
                                            <SelectItem value="education">Education (Degree Certificate, Diplomas, Marksheets)</SelectItem>
                                            <SelectItem value="reference">Work & Reference (Relieving Letter, Experience, Resume)</SelectItem>
                                            <SelectItem value="other">Other Supporting Documents</SelectItem>
                                        </SelectContent>
                                    </Select>
                                    {uploadForm.errors.category && <span className="text-xs text-red-500">{uploadForm.errors.category}</span>}
                                </div>

                                {/* Title */}
                                <div className="space-y-1.5">
                                    <Label htmlFor="doc-title">Document Title / Name</Label>
                                    <Input
                                        id="doc-title"
                                        required
                                        placeholder="e.g. National Passport or B.S. Degree Certificate"
                                        value={uploadForm.data.title}
                                        onChange={(e) => uploadForm.setData('title', e.target.value)}
                                    />
                                    {uploadForm.errors.title && <span className="text-xs text-red-500">{uploadForm.errors.title}</span>}
                                </div>

                                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                    {/* Document Number */}
                                    <div className="space-y-1.5">
                                        <Label htmlFor="doc-number">Document / ID Number (Optional)</Label>
                                        <Input
                                            id="doc-number"
                                            placeholder="e.g. PASS-98214 or DEG-2022"
                                            value={uploadForm.data.document_number}
                                            onChange={(e) => uploadForm.setData('document_number', e.target.value)}
                                        />
                                    </div>

                                    {/* Expiry Date */}
                                    <div className="space-y-1.5">
                                        <Label htmlFor="doc-expiry">Expiry Date (Optional)</Label>
                                        <Input
                                            id="doc-expiry"
                                            type="date"
                                            value={uploadForm.data.expiry_date}
                                            onChange={(e) => uploadForm.setData('expiry_date', e.target.value)}
                                        />
                                    </div>
                                </div>

                                {/* File Input */}
                                <div className="space-y-1.5">
                                    <Label htmlFor="doc-file">Select Document File</Label>
                                    <Input
                                        id="doc-file"
                                        type="file"
                                        required
                                        accept=".pdf,.png,.jpg,.jpeg,.webp,.doc,.docx"
                                        onChange={(e) => {
                                            const file = e.target.files?.[0] || null;
                                            uploadForm.setData('file', file);
                                        }}
                                    />
                                    {uploadForm.errors.file && <span className="text-xs text-red-500">{uploadForm.errors.file}</span>}
                                    <span className="text-muted-foreground block text-[11px]">
                                        Max size 10MB. Files are protected with tenant encryption.
                                    </span>
                                </div>

                                {/* Notes */}
                                <div className="space-y-1.5">
                                    <Label htmlFor="doc-notes">Notes / Remarks (Optional)</Label>
                                    <Input
                                        id="doc-notes"
                                        placeholder="e.g. Verified against physical original"
                                        value={uploadForm.data.notes}
                                        onChange={(e) => uploadForm.setData('notes', e.target.value)}
                                    />
                                </div>

                                <DialogFooter>
                                    <Button type="button" variant="outline" onClick={() => setUploadModalOpen(false)}>
                                        Cancel
                                    </Button>
                                    <Button type="submit" disabled={uploadForm.processing}>
                                        Upload Document
                                    </Button>
                                </DialogFooter>
                            </form>
                        </DialogContent>
                    </Dialog>
                </div>

                {/* Category KPI Metric Tiles */}
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
                    <button
                        type="button"
                        onClick={() => handleCategoryClick('all')}
                        className={`flex flex-col items-start rounded-xl border p-3.5 text-left transition-all ${
                            selectedCategory === 'all'
                                ? 'border-primary/50 bg-primary/5 ring-primary/20 ring-2'
                                : 'bg-card/70 hover:bg-muted/30 border-border/70'
                        }`}
                    >
                        <div className="bg-primary/10 text-primary flex size-8 items-center justify-center rounded-lg">
                            <FolderKanban className="size-4" />
                        </div>
                        <span className="text-foreground mt-2 text-2xl font-bold">{categoryCounts.all}</span>
                        <span className="text-muted-foreground text-xs font-medium">All Records</span>
                    </button>

                    <button
                        type="button"
                        onClick={() => handleCategoryClick('identity')}
                        className={`flex flex-col items-start rounded-xl border p-3.5 text-left transition-all ${
                            selectedCategory === 'identity'
                                ? 'border-blue-500/50 bg-blue-500/5 ring-2 ring-blue-500/20'
                                : 'bg-card/70 hover:bg-muted/30 border-border/70'
                        }`}
                    >
                        <div className="flex size-8 items-center justify-center rounded-lg bg-blue-500/10 text-blue-600">
                            <Shield className="size-4" />
                        </div>
                        <span className="text-foreground mt-2 text-2xl font-bold">{categoryCounts.identity}</span>
                        <span className="text-muted-foreground text-xs font-medium">Identity Proofs</span>
                    </button>

                    <button
                        type="button"
                        onClick={() => handleCategoryClick('financial')}
                        className={`flex flex-col items-start rounded-xl border p-3.5 text-left transition-all ${
                            selectedCategory === 'financial'
                                ? 'border-emerald-500/50 bg-emerald-500/5 ring-2 ring-emerald-500/20'
                                : 'bg-card/70 hover:bg-muted/30 border-border/70'
                        }`}
                    >
                        <div className="flex size-8 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-600">
                            <Landmark className="size-4" />
                        </div>
                        <span className="text-foreground mt-2 text-2xl font-bold">{categoryCounts.financial}</span>
                        <span className="text-muted-foreground text-xs font-medium">Banking & Financial</span>
                    </button>

                    <button
                        type="button"
                        onClick={() => handleCategoryClick('education')}
                        className={`flex flex-col items-start rounded-xl border p-3.5 text-left transition-all ${
                            selectedCategory === 'education'
                                ? 'border-purple-500/50 bg-purple-500/5 ring-2 ring-purple-500/20'
                                : 'bg-card/70 hover:bg-muted/30 border-border/70'
                        }`}
                    >
                        <div className="flex size-8 items-center justify-center rounded-lg bg-purple-500/10 text-purple-600">
                            <GraduationCap className="size-4" />
                        </div>
                        <span className="text-foreground mt-2 text-2xl font-bold">{categoryCounts.education}</span>
                        <span className="text-muted-foreground text-xs font-medium">Education & Degrees</span>
                    </button>

                    <button
                        type="button"
                        onClick={() => handleCategoryClick('reference')}
                        className={`flex flex-col items-start rounded-xl border p-3.5 text-left transition-all ${
                            selectedCategory === 'reference'
                                ? 'border-amber-500/50 bg-amber-500/5 ring-2 ring-amber-500/20'
                                : 'bg-card/70 hover:bg-muted/30 border-border/70'
                        }`}
                    >
                        <div className="flex size-8 items-center justify-center rounded-lg bg-amber-500/10 text-amber-600">
                            <UserCheck className="size-4" />
                        </div>
                        <span className="text-foreground mt-2 text-2xl font-bold">{categoryCounts.reference}</span>
                        <span className="text-muted-foreground text-xs font-medium">Work & References</span>
                    </button>
                </div>

                {/* Search & Filter Toolbar */}
                <Card className="shadow-xs">
                    <CardContent className="pt-6">
                        <form onSubmit={handleSearchSubmit} className="flex flex-col gap-3 sm:flex-row">
                            <div className="relative flex-1">
                                <Search className="text-muted-foreground absolute top-2.5 left-3 size-4" />
                                <Input
                                    placeholder="Search by document title, document number, or filename..."
                                    className="pl-9"
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                />
                            </div>

                            {/* Employee Selector for HR Admin */}
                            {isHrOrAdmin && tenantEmployees.length > 0 && (
                                <Select
                                    value={selectedEmployee}
                                    onValueChange={(val) => {
                                        setSelectedEmployee(val);
                                        applyFilters(selectedCategory, val);
                                    }}
                                >
                                    <SelectTrigger className="w-full sm:w-52">
                                        <SelectValue placeholder="All Staff Members" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="all">All Staff Members</SelectItem>
                                        {tenantEmployees.map((emp) => (
                                            <SelectItem key={emp.id} value={String(emp.id)}>
                                                {emp.name}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            )}

                            <Button type="submit">Filter</Button>
                            <Button type="button" variant="outline" onClick={handleReset}>
                                <RotateCcw className="mr-1 size-4" />
                                Reset
                            </Button>
                        </form>
                    </CardContent>
                </Card>

                {/* Documents Grid */}
                <div className="space-y-4">
                    <div className="flex items-center justify-between">
                        <h2 className="text-muted-foreground text-xs font-semibold tracking-wider uppercase">Archived Records ({documents.total})</h2>
                        {selectedCategory !== 'all' && (
                            <Badge variant="outline" className="text-xs capitalize">
                                Filtered: {selectedCategory}
                            </Badge>
                        )}
                    </div>

                    {documents.data.length === 0 ? (
                        <Card>
                            <CardContent className="text-muted-foreground py-14 text-center">
                                <FileCheck2 className="text-muted-foreground/50 mx-auto mb-3 size-10" />
                                <p className="text-base font-semibold">No employee documents found</p>
                                <p className="mt-1 text-xs">
                                    Click "Upload Document" to add and categorize identity, banking, education, or work records.
                                </p>
                            </CardContent>
                        </Card>
                    ) : (
                        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                            {documents.data.map((doc) => {
                                const config = getCategoryConfig(doc.category);
                                const CategoryIcon = config.icon;

                                return (
                                    <Card
                                        key={doc.id}
                                        className="border-border/80 bg-card/60 relative flex flex-col justify-between overflow-hidden shadow-xs transition-all hover:shadow-md"
                                    >
                                        <CardHeader className="pb-3">
                                            <div className="flex items-start justify-between gap-3">
                                                <div className="flex items-center gap-2.5">
                                                    <div className={`flex size-10 shrink-0 items-center justify-center rounded-xl ${config.iconBg}`}>
                                                        <CategoryIcon className="size-5" />
                                                    </div>
                                                    <div>
                                                        <CardTitle className="line-clamp-1 text-base leading-snug font-semibold">
                                                            {doc.title}
                                                        </CardTitle>
                                                        <CardDescription className="text-xs">
                                                            {doc.document_number ? `ID: ${doc.document_number}` : config.label}
                                                        </CardDescription>
                                                    </div>
                                                </div>

                                                <Badge variant="outline" className={`shrink-0 text-[11px] capitalize ${config.badgeClass}`}>
                                                    {doc.category}
                                                </Badge>
                                            </div>
                                        </CardHeader>

                                        <CardContent className="space-y-3 pt-0 text-xs">
                                            {/* Staff Member info (for HR view) */}
                                            {isHrOrAdmin && doc.user && (
                                                <div className="bg-muted/40 flex items-center justify-between rounded-lg p-2 text-xs">
                                                    <div className="flex items-center gap-2">
                                                        <Avatar className="size-6 text-[10px]">
                                                            <AvatarFallback>{getInitials(doc.user.name)}</AvatarFallback>
                                                        </Avatar>
                                                        <span className="font-semibold">{doc.user.name}</span>
                                                    </div>
                                                    <span className="text-muted-foreground text-[11px]">{doc.user.department}</span>
                                                </div>
                                            )}

                                            {/* Metadata details */}
                                            <div className="text-muted-foreground grid grid-cols-2 gap-2 text-[11px]">
                                                <div>
                                                    <span>File:</span>{' '}
                                                    <span className="text-foreground block truncate font-medium">{doc.file_name}</span>
                                                </div>
                                                <div>
                                                    <span>Size:</span> <span className="text-foreground font-medium">{doc.formatted_size}</span>
                                                </div>
                                                <div>
                                                    <span>Uploaded:</span>{' '}
                                                    <span className="text-foreground font-medium">
                                                        {new Date(doc.created_at).toLocaleDateString([], {
                                                            month: 'short',
                                                            day: 'numeric',
                                                            year: 'numeric',
                                                        })}
                                                    </span>
                                                </div>
                                                <div>
                                                    <span>Status:</span>{' '}
                                                    <span
                                                        className={`font-semibold capitalize ${
                                                            doc.status === 'verified'
                                                                ? 'text-emerald-600'
                                                                : doc.status === 'rejected'
                                                                  ? 'text-red-600'
                                                                  : 'text-amber-600'
                                                        }`}
                                                    >
                                                        {doc.status}
                                                    </span>
                                                </div>
                                            </div>

                                            {doc.expiry_date && (
                                                <div className="text-muted-foreground flex items-center gap-1.5 text-[11px]">
                                                    <Clock className="size-3 text-amber-500" />
                                                    <span>
                                                        Valid through: <strong className="text-foreground">{doc.expiry_date}</strong>
                                                    </span>
                                                </div>
                                            )}

                                            {doc.notes && (
                                                <p className="text-muted-foreground bg-muted/30 rounded p-1.5 text-[11px] italic">"{doc.notes}"</p>
                                            )}

                                            {/* Action buttons */}
                                            <div className="border-border/60 flex items-center justify-between border-t pt-3">
                                                <Button size="sm" variant="outline" className="h-8 gap-1.5 text-xs" asChild>
                                                    <a href={`/documents/${doc.id}/download`} target="_blank" rel="noreferrer">
                                                        <Download className="size-3.5" />
                                                        Download
                                                    </a>
                                                </Button>

                                                <Button
                                                    size="sm"
                                                    variant="ghost"
                                                    className="text-muted-foreground h-8 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40"
                                                    onClick={() => setDeletingDoc(doc)}
                                                >
                                                    <Trash2 className="size-3.5" />
                                                </Button>
                                            </div>
                                        </CardContent>
                                    </Card>
                                );
                            })}
                        </div>
                    )}

                    {/* Pagination Links */}
                    {documents.last_page > 1 && (
                        <div className="flex items-center justify-between border-t pt-4">
                            <span className="text-muted-foreground text-xs">
                                Showing page {documents.current_page} of {documents.last_page}
                            </span>
                            <div className="flex gap-1">
                                {documents.links.map((link, idx) => (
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
                </div>

                {/* Delete Confirmation Dialog */}
                {deletingDoc && (
                    <Dialog open={true} onOpenChange={() => setDeletingDoc(null)}>
                        <DialogContent className="sm:max-w-md">
                            <DialogHeader>
                                <DialogTitle>Delete Document</DialogTitle>
                                <DialogDescription>
                                    Are you sure you want to delete <strong className="text-foreground">{deletingDoc.title}</strong> (
                                    {deletingDoc.file_name})? This file will be permanently removed.
                                </DialogDescription>
                            </DialogHeader>
                            <DialogFooter className="mt-2">
                                <Button type="button" variant="outline" onClick={() => setDeletingDoc(null)}>
                                    Keep Document
                                </Button>
                                <Button type="button" variant="destructive" disabled={deleteForm.processing} onClick={handleConfirmDelete}>
                                    Delete Document
                                </Button>
                            </DialogFooter>
                        </DialogContent>
                    </Dialog>
                )}
            </div>
        </AppLayout>
    );
}
