<?php

declare(strict_types=1);

namespace App\Http\Controllers\Web;

use App\Http\Controllers\Controller;
use App\Models\EmployeeDocument;
use App\Models\Tenant;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response;
use Spatie\RouteAttributes\Attributes\Delete;
use Spatie\RouteAttributes\Attributes\Get;
use Spatie\RouteAttributes\Attributes\Middleware;
use Spatie\RouteAttributes\Attributes\Patch;
use Spatie\RouteAttributes\Attributes\Post;
use Spatie\RouteAttributes\Attributes\Prefix;
use Symfony\Component\HttpFoundation\Response as SymfonyResponse;

#[Prefix('documents')]
#[Middleware(['web', 'auth', 'tenant'])]
class DocumentController extends Controller
{
    private const array VALID_CATEGORIES = [
        'identity',
        'financial',
        'education',
        'reference',
        'other',
    ];

    #[Get('', name: 'documents.index')]
    public function index(Request $request): Response
    {
        $user = $request->user();
        /** @var Tenant $tenant */
        $tenant = $request->attributes->get('tenant') ?? Tenant::current();
        $isHrOrAdmin = $user->isHrAdmin() || $user->isSystemAdmin();

        $query = EmployeeDocument::with(['user', 'uploader'])
            ->where('tenant_id', $tenant->id);

        // Regular employees can only see their own documents
        if (! $isHrOrAdmin) {
            $query->where('user_id', $user->id);
        } elseif ($request->filled('user_id') && $request->input('user_id') !== 'all') {
            $query->where('user_id', (int) $request->input('user_id'));
        }

        if ($request->filled('category') && $request->input('category') !== 'all') {
            $query->where('category', $request->string('category')->value());
        }

        if ($request->filled('search')) {
            $search = $request->string('search')->value();
            $query->where(function ($sub) use ($search): void {
                $sub->where('title', 'like', "%{$search}%")
                    ->orWhere('document_number', 'like', "%{$search}%")
                    ->orWhere('file_name', 'like', "%{$search}%");
            });
        }

        $documents = $query->latest()
            ->paginate(12)
            ->through(fn (EmployeeDocument $doc): array => [
                'id' => $doc->id,
                'tenant_id' => $doc->tenant_id,
                'user_id' => $doc->user_id,
                'user' => [
                    'id' => $doc->user->id,
                    'name' => $doc->user->name,
                    'email' => $doc->user->email,
                    'department' => $doc->user->department ?? 'General',
                ],
                'uploaded_by_id' => $doc->uploaded_by_id,
                'uploader' => [
                    'id' => $doc->uploader->id,
                    'name' => $doc->uploader->name,
                ],
                'category' => $doc->category,
                'title' => $doc->title,
                'document_number' => $doc->document_number,
                'file_name' => $doc->file_name,
                'file_size' => $doc->file_size,
                'formatted_size' => $doc->formattedFileSize(),
                'file_type' => $doc->file_type,
                'expiry_date' => $doc->expiry_date?->toDateString(),
                'status' => $doc->status,
                'notes' => $doc->notes,
                'created_at' => $doc->created_at?->toIso8601String(),
            ])
            ->withQueryString();

        // Calculate counts per category
        $countsQuery = EmployeeDocument::where('tenant_id', $tenant->id);
        if (! $isHrOrAdmin) {
            $countsQuery->where('user_id', $user->id);
        }
        $categoryCounts = [
            'all' => (clone $countsQuery)->count(),
            'identity' => (clone $countsQuery)->where('category', 'identity')->count(),
            'financial' => (clone $countsQuery)->where('category', 'financial')->count(),
            'education' => (clone $countsQuery)->where('category', 'education')->count(),
            'reference' => (clone $countsQuery)->where('category', 'reference')->count(),
            'other' => (clone $countsQuery)->where('category', 'other')->count(),
        ];

        // Available employees for HR filter/assignment
        $tenantEmployees = [];
        if ($isHrOrAdmin) {
            $tenantEmployees = User::where('tenant_id', $tenant->id)
                ->orderBy('name')
                ->get(['id', 'name', 'email', 'department'])
                ->toArray();
        }

        return Inertia::render('documents/index', [
            'documents' => $documents,
            'categoryCounts' => $categoryCounts,
            'categories' => self::VALID_CATEGORIES,
            'tenantEmployees' => $tenantEmployees,
            'isHrOrAdmin' => $isHrOrAdmin,
            'filters' => [
                'category' => $request->query('category') ?? 'all',
                'user_id' => $request->query('user_id') ?? 'all',
                'search' => $request->query('search'),
            ],
        ]);
    }

    #[Post('', name: 'documents.store')]
    public function store(Request $request): RedirectResponse
    {
        $user = $request->user();
        /** @var Tenant $tenant */
        $tenant = $request->attributes->get('tenant') ?? Tenant::current();
        $isHrOrAdmin = $user->isHrAdmin() || $user->isSystemAdmin();

        $validated = $request->validate([
            'category' => ['required', 'string', 'in:'.implode(',', self::VALID_CATEGORIES)],
            'title' => ['required', 'string', 'max:255'],
            'document_number' => ['nullable', 'string', 'max:100'],
            'expiry_date' => ['nullable', 'date'],
            'notes' => ['nullable', 'string', 'max:1000'],
            'file' => ['required', 'file', 'max:10240', 'mimes:pdf,jpg,jpeg,png,webp,doc,docx'],
            'user_id' => ['nullable', 'integer', 'exists:users,id'],
        ]);

        $targetUserId = $user->id;
        if ($isHrOrAdmin && ! empty($validated['user_id'])) {
            $targetUserId = (int) $validated['user_id'];
        }

        $file = $request->file('file');
        $originalName = $file->getClientOriginalName();
        $fileSize = $file->getSize();
        $fileType = $file->getMimeType() ?: $file->getClientOriginalExtension();

        $path = $file->store("documents/{$tenant->id}/{$targetUserId}", 'public');

        EmployeeDocument::create([
            'tenant_id' => $tenant->id,
            'user_id' => $targetUserId,
            'uploaded_by_id' => $user->id,
            'category' => $validated['category'],
            'title' => $validated['title'],
            'document_number' => $validated['document_number'] ?? null,
            'file_path' => $path,
            'file_name' => $originalName,
            'file_size' => $fileSize,
            'file_type' => $fileType,
            'expiry_date' => $validated['expiry_date'] ?? null,
            'status' => $isHrOrAdmin ? 'verified' : 'pending',
            'notes' => $validated['notes'] ?? null,
        ]);

        return back()->with('success', 'Document uploaded and categorized successfully!');
    }

    #[Get('{document}/download', name: 'documents.download')]
    public function download(EmployeeDocument $document, Request $request): SymfonyResponse
    {
        $user = $request->user();
        /** @var Tenant $tenant */
        $tenant = $request->attributes->get('tenant') ?? Tenant::current();

        if ($document->tenant_id !== $tenant->id) {
            abort(403, 'Unauthorized access.');
        }

        if (! $user->isHrAdmin() && ! $user->isSystemAdmin() && $document->user_id !== $user->id) {
            abort(403, 'Unauthorized access.');
        }

        if (Storage::disk('public')->exists($document->file_path)) {
            return Storage::disk('public')->download($document->file_path, $document->file_name);
        }

        // If sample file doesn't exist on disk, generate a friendly text response
        $content = "HRMS Employee Document\nTitle: {$document->title}\nCategory: {$document->category}\nNumber: {$document->document_number}\nOwner ID: {$document->user_id}\nUploaded: {$document->created_at}";

        return response($content, 200, [
            'Content-Type' => 'text/plain',
            'Content-Disposition' => "attachment; filename=\"{$document->file_name}.txt\"",
        ]);
    }

    #[Delete('{document}', name: 'documents.destroy')]
    public function destroy(EmployeeDocument $document, Request $request): RedirectResponse
    {
        $user = $request->user();
        /** @var Tenant $tenant */
        $tenant = $request->attributes->get('tenant') ?? Tenant::current();

        if ($document->tenant_id !== $tenant->id) {
            abort(403, 'Unauthorized action.');
        }

        if (! $user->isHrAdmin() && ! $user->isSystemAdmin() && $document->user_id !== $user->id) {
            abort(403, 'Unauthorized action.');
        }

        if (Storage::disk('public')->exists($document->file_path)) {
            Storage::disk('public')->delete($document->file_path);
        }

        $document->delete();

        return back()->with('success', 'Document has been removed.');
    }

    #[Patch('{document}/status', name: 'documents.status', middleware: 'role:System Admin|HR Admin')]
    public function updateStatus(EmployeeDocument $document, Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'status' => ['required', 'string', 'in:verified,pending,rejected'],
            'notes' => ['nullable', 'string', 'max:500'],
        ]);

        $document->status = $validated['status'];
        if (isset($validated['notes'])) {
            $document->notes = $validated['notes'];
        }
        $document->save();

        return back()->with('success', "Document verification status updated to {$document->status}.");
    }
}
