import { NavMain } from '@/components/nav-main';
import { NavUser } from '@/components/nav-user';
import { Sidebar, SidebarContent, SidebarFooter, SidebarHeader, SidebarMenu, SidebarMenuButton, SidebarMenuItem } from '@/components/ui/sidebar';
import { type NavItem, type SharedData } from '@/types';
import { Link, usePage } from '@inertiajs/react';
import { Building, Calendar, CalendarDays, Clock, FileBarChart, FileText, LayoutGrid, Users, UsersRound } from 'lucide-react';
import AppLogo from './app-logo';

export function AppSidebar() {
    const { auth } = usePage<SharedData>().props;
    const user = auth?.user;

    const mainNavItems: NavItem[] = [
        {
            title: 'Dashboard',
            url: '/dashboard',
            icon: LayoutGrid,
        },
        {
            title: 'My Team',
            url: '/team',
            icon: UsersRound,
        },
        {
            title: 'Attendance',
            url: '/attendance',
            icon: Clock,
        },
        {
            title: 'Leaves',
            url: '/leaves',
            icon: CalendarDays,
        },
        {
            title: 'Documents',
            url: '/documents',
            icon: FileText,
        },
        {
            title: 'Company Holidays',
            url: '/holidays',
            icon: Calendar,
        },
    ];

    if (user?.is_hr_admin || user?.is_system_admin) {
        mainNavItems.push(
            {
                title: 'Employees',
                url: '/employees',
                icon: Users,
            },
            {
                title: 'Attendance Reports',
                url: '/reports',
                icon: FileBarChart,
            },
        );
    }

    if (user?.is_system_admin) {
        mainNavItems.push({
            title: 'Tenants',
            url: '/tenants',
            icon: Building,
        });
    }

    return (
        <Sidebar collapsible="icon" variant="inset">
            <SidebarHeader>
                <SidebarMenu>
                    <SidebarMenuItem>
                        <SidebarMenuButton size="lg" asChild>
                            <Link href="/dashboard" prefetch>
                                <AppLogo />
                            </Link>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                </SidebarMenu>
            </SidebarHeader>

            <SidebarContent>
                <NavMain items={mainNavItems} />
            </SidebarContent>

            <SidebarFooter>
                <NavUser />
            </SidebarFooter>
        </Sidebar>
    );
}
