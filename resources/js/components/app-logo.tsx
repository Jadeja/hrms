import { SharedData } from '@/types';
import { usePage } from '@inertiajs/react';
import { Building2 } from 'lucide-react';

export default function AppLogo() {
    const { auth } = usePage<SharedData>().props;
    const tenantName = auth?.user?.tenant?.name || 'HRMS Enterprise';

    return (
        <>
            <div className="bg-primary text-primary-foreground flex aspect-square size-8 items-center justify-center rounded-lg shadow-sm">
                <Building2 className="size-4" />
            </div>
            <div className="ml-1 grid flex-1 text-left text-sm leading-tight">
                <span className="truncate font-semibold tracking-tight">{tenantName}</span>
                <span className="text-muted-foreground truncate text-xs">Human Resource System</span>
            </div>
        </>
    );
}
