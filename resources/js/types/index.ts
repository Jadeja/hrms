import { LucideIcon } from 'lucide-react';

export interface TenantInfo {
    id: number;
    name: string;
    domain: string;
    timezone: string;
    early_checkout_enabled?: boolean;
}

export interface User {
    id: number;
    name: string;
    email: string;
    avatar?: string;
    tenant_id: number | null;
    roles?: string[];
    permissions?: string[];
    tenant?: TenantInfo | null;
    is_system_admin?: boolean;
    is_hr_admin?: boolean;
    is_employee?: boolean;
    shift?: string;
    department?: string;
    job_title?: string;
    manager_id?: number | null;
    manager?: {
        id: number;
        name: string;
        email: string;
        job_title?: string;
        department?: string;
        shift?: string;
    } | null;
    email_verified_at?: string | null;
    created_at?: string;
    updated_at?: string;
    [key: string]: unknown;
}

export interface EmployeeDocument {
    id: number;
    tenant_id: number;
    user_id: number;
    user?: User;
    uploaded_by_id: number;
    uploader?: User;
    category: 'identity' | 'financial' | 'education' | 'reference' | 'other';
    title: string;
    document_number?: string | null;
    file_path: string;
    file_name: string;
    file_size: number;
    file_type: string;
    expiry_date?: string | null;
    status: 'verified' | 'pending' | 'rejected';
    notes?: string | null;
    formatted_size?: string;
    created_at: string;
    updated_at: string;
}

export interface Auth {
    user: User | null;
}

export interface BreadcrumbItem {
    title: string;
    href: string;
}

export interface NavGroup {
    title: string;
    items: NavItem[];
}

export interface NavItem {
    title: string;
    url: string;
    icon?: LucideIcon | null;
    isActive?: boolean;
    badge?: string | number;
}

export interface FlashMessages {
    success?: string | null;
    error?: string | null;
}

export interface SharedData {
    name: string;
    quote: { message: string; author: string };
    auth: Auth;
    flash?: FlashMessages;
    [key: string]: unknown;
}

export interface PaginatedData<T> {
    data: T[];
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
    from: number | null;
    to: number | null;
    prev_page_url: string | null;
    next_page_url: string | null;
    links: {
        url: string | null;
        label: string;
        active: boolean;
    }[];
}

export interface AttendanceRecord {
    id: number;
    tenant_id: number;
    user_id: number;
    user?: User;
    date: string;
    check_in_at: string | null;
    check_out_at: string | null;
    total_hours: number | null;
    status: 'present' | 'half_day' | 'absent' | 'late';
    is_early_checkout?: boolean;
    early_checkout_reason?: string | null;
    notes?: string | null;
    created_at: string;
    updated_at: string;
}

export interface LeaveBalance {
    id: number;
    tenant_id: number;
    user_id: number;
    user?: User;
    leave_type: 'casual' | 'sick' | 'annual' | 'unpaid';
    total_days: number;
    used_days: number;
    available_days?: number;
    created_at: string;
    updated_at: string;
}

export interface LeaveRequest {
    id: number;
    tenant_id: number;
    user_id: number;
    user?: User;
    leave_type: 'casual' | 'sick' | 'annual' | 'unpaid';
    start_date: string;
    end_date: string;
    days: number;
    reason: string;
    status: 'pending' | 'approved' | 'rejected';
    approved_by?: number | null;
    approver?: User | null;
    approved_at?: string | null;
    rejection_reason?: string | null;
    created_at: string;
    updated_at: string;
}

export interface CompanyHoliday {
    id: number;
    tenant_id: number;
    name: string;
    date: string;
    is_recurring: boolean;
    created_at: string;
    updated_at: string;
}

export interface MonthlyAttendanceReport {
    id: number;
    tenant_id: number;
    month: number;
    year: number;
    status: 'pending' | 'processing' | 'completed' | 'failed';
    summary_data?: {
        total_employees?: number;
        total_present_days?: number;
        total_absent_days?: number;
        total_late_days?: number;
        records_processed?: number;
        [key: string]: unknown;
    } | null;
    error_message?: string | null;
    generated_at?: string | null;
    created_at: string;
    updated_at: string;
}

export interface TenantModel {
    id: number;
    name: string;
    domain: string;
    timezone: string;
    early_checkout_enabled?: boolean;
    users_count?: number;
    created_at: string;
    updated_at: string;
}
