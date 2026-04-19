import React, { useEffect, useMemo, useRef, useState, useDeferredValue, startTransition } from 'react';
import { createRoot } from 'react-dom/client';
import axios from 'axios';
import { Html5Qrcode, Html5QrcodeScanner } from 'html5-qrcode';
import { Area, AreaChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import {
    Activity,
    AlertTriangle,
    BadgeDollarSign,
    Bell,
    CalendarClock,
    Check,
    CheckCheck,
    CreditCard,
    Dumbbell,
    LayoutDashboard,
    LogOut,
    Plus,
    QrCode,
    Receipt,
    ScanLine,
    Search,
    Settings,
    Shield,
    SlidersHorizontal,
    Sparkles,
    UserCircle2,
    Users,
} from 'lucide-react';

axios.defaults.headers.common['X-Requested-With'] = 'XMLHttpRequest';
axios.defaults.headers.common['X-CSRF-TOKEN'] = document.querySelector('meta[name="csrf-token"]')?.content;
axios.defaults.withCredentials = true;

const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'members', label: 'Members', icon: Users, permission: 'view_members' },
    { id: 'plans', label: 'Plans', icon: Dumbbell, permission: 'manage_plans' },
    { id: 'payments', label: 'Payments', icon: CreditCard, permission: 'view_payments' },
    { id: 'attendance', label: 'Attendance', icon: ScanLine, permission: 'view_attendance' },
    { id: 'trainers', label: 'Trainers', icon: UserCircle2, permission: 'manage_trainers' },
    { id: 'reports', label: 'Reports', icon: Receipt, permission: 'view_reports' },
    { id: 'users', label: 'Users', icon: Shield, permission: 'manage_users' },
    { id: 'settings', label: 'Settings', icon: Settings, permission: 'manage_settings' },
];

const formStyle = 'w-full rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-white placeholder:text-neutral-500 outline-none transition focus:border-sky-400';
const buttonPrimary = 'inline-flex items-center justify-center rounded-2xl bg-gradient-to-r from-red-500 to-sky-500 px-4 py-2 text-sm font-semibold text-white shadow-lg shadow-red-500/20 transition hover:scale-[1.01]';
const buttonSecondary = 'inline-flex items-center justify-center rounded-2xl border border-white/10 bg-white/5 px-4 py-2 text-sm font-semibold text-white transition hover:border-sky-400/40 hover:bg-white/10';
const planChartColors = ['#ef4444', '#38bdf8', '#f59e0b', '#22c55e', '#a855f7', '#fb7185', '#14b8a6'];
const membershipPlanTemplates = {
    DAY: {
        plan_code: 'DAY',
        name: 'Daily Pass',
        price: '250',
        duration_days: '1',
        description: 'One-day full gym access',
        perks_text: 'Gym floor, Locker access',
    },
    MON: {
        plan_code: 'MON',
        name: 'Monthly Plan',
        price: '1800',
        duration_days: '30',
        description: 'Most popular monthly membership',
        perks_text: 'Unlimited visits, Free assessment',
    },
    QTR: {
        plan_code: 'QTR',
        name: '3 Months Plan',
        price: '4800',
        duration_days: '90',
        description: 'Quarterly membership with savings',
        perks_text: 'Unlimited visits, Body scan',
    },
    ANN: {
        plan_code: 'ANN',
        name: 'Annual Plan',
        price: '16800',
        duration_days: '365',
        description: 'Best value premium membership',
        perks_text: 'Unlimited visits, Priority support, 2 PT sessions',
    },
    PTP: {
        plan_code: 'PTP',
        name: 'Personal Training Package',
        price: '6500',
        duration_days: '30',
        description: 'Plan plus focused training package',
        perks_text: '8 PT sessions, Nutrition guide',
    },
};

const api = {
    get: (url, config = {}) => axios.get(`/api${url}`, config).then((res) => res.data),
    post: (url, data, config = {}) => axios.post(`/api${url}`, data, config).then((res) => res.data),
    put: (url, data, config = {}) => axios.put(`/api${url}`, data, config).then((res) => res.data),
    delete: (url) => axios.delete(`/api${url}`).then((res) => res.data),
};

function cn(...parts) {
    return parts.filter(Boolean).join(' ');
}

function currency(value) {
    return new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP' }).format(Number(value || 0));
}

function getFormErrorState(error) {
    const response = error?.response?.data;
    return {
        message: response?.message || 'Please review the highlighted fields.',
        errors: response?.errors || {},
    };
}

function fieldClass(errors, field, extra = '') {
    return cn(formStyle, errors?.[field]?.length ? 'border-red-400/70 focus:border-red-400' : '', extra);
}

function FieldError({ errors, field }) {
    if (!errors?.[field]?.length) return null;
    return <p className="mt-1 text-xs text-red-300">{errors[field][0]}</p>;
}

function FormAlert({ message }) {
    if (!message) return null;
    return <div className="rounded-2xl border border-red-400/30 bg-red-500/10 px-4 py-3 text-sm text-red-200">{message}</div>;
}

function formatDateForInput(value) {
    if (!value) return '';
    if (typeof value === 'string') return value.slice(0, 10);

    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? '' : date.toISOString().slice(0, 10);
}

function formatDateDisplay(value) {
    if (!value) return 'N/A';
    const date = new Date(value);
    return Number.isNaN(date.getTime())
        ? String(value).slice(0, 10)
        : new Intl.DateTimeFormat('en-PH', { month: 'short', day: '2-digit', year: 'numeric' }).format(date);
}

function formatRelativeTime(value) {
    if (!value) return '';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '';

    const diff = Date.now() - date.getTime();
    const minutes = Math.floor(diff / 60000);
    if (minutes < 1) return 'Just now';
    if (minutes < 60) return `${minutes}m ago`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours}h ago`;
    const days = Math.floor(hours / 24);
    return `${days}d ago`;
}

function labeledField(label, hint) {
    return (
        <div className="mb-2">
            <div className="text-sm font-medium text-white">{label}</div>
            {hint ? <div className="text-xs text-neutral-500">{hint}</div> : null}
        </div>
    );
}

function MemberAvatar({ src, name, className = 'h-20 w-20', textClassName = 'text-xs' }) {
    const [failed, setFailed] = useState(false);
    const initials = (name || 'Member')
        .split(' ')
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part[0]?.toUpperCase() || '')
        .join('') || 'M';

    return (
        <div className={cn(className, 'overflow-hidden rounded-3xl border border-white/10 bg-white/5')}>
            {src && !failed ? (
                <img
                    src={src}
                    alt={name}
                    className="h-full w-full object-cover"
                    onError={() => setFailed(true)}
                />
            ) : (
                <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-red-500/15 to-sky-500/15 text-white">
                    <div className={cn('font-semibold tracking-[0.2em]', textClassName)}>{initials}</div>
                </div>
            )}
        </div>
    );
}

function normalizeMemberForm(member = {}, fallbackPlanId = '') {
    return {
        full_name: member.full_name || '',
        gender: member.gender || 'Male',
        age: member.age || 25,
        contact_number: member.contact_number || '',
        email: member.email || '',
        address: member.address || '',
        emergency_contact: member.emergency_contact || '',
        plan_id: member.plan_id || member.plan?.id || fallbackPlanId || '',
        trainer_id: member.trainer_id || member.trainer?.id || '',
        start_date: formatDateForInput(member.start_date) || new Date().toISOString().slice(0, 10),
        expiration_date: formatDateForInput(member.expiration_date),
        status: member.status || 'active',
        notes: member.notes || '',
        photo: null,
    };
}

function hasPermission(user, permission) {
    if (!permission) return true;
    if (user?.role?.name === 'admin') return true;
    return user?.permissions?.includes(permission);
}

function App() {
    const [user, setUser] = useState(null);
    const [page, setPage] = useState('dashboard');
    const [loading, setLoading] = useState(true);
    const [notifications, setNotifications] = useState({ unread_count: 0, items: [] });
    const [error, setError] = useState('');

    useEffect(() => {
        api.get('/csrf-cookie').catch(() => {});
        api.get('/me')
            .then((data) => {
                setUser(data.user);
                setLoading(false);
            })
            .catch(() => setLoading(false));
    }, []);

    useEffect(() => {
        if (!user) return;
        api.get('/notifications').then(setNotifications).catch(() => {});
    }, [user]);

    if (loading) {
        return <div className="flex min-h-screen items-center justify-center bg-neutral-950 text-white">Loading system...</div>;
    }

    if (!user) {
        return <AuthScreen onLoggedIn={(nextUser) => setUser(nextUser)} error={error} setError={setError} />;
    }

    const visibleNav = navItems.filter((item) => hasPermission(user, item.permission));
    const active = visibleNav.find((item) => item.id === page) ? page : visibleNav[0]?.id || 'dashboard';
    const CurrentPage = {
        dashboard: DashboardPage,
        members: MembersPage,
        plans: PlansPage,
        payments: PaymentsPage,
        attendance: AttendancePage,
        trainers: TrainersPage,
        reports: ReportsPage,
        users: UsersPage,
        settings: SettingsPage,
    }[active];

    return (
        <div className="min-h-screen bg-[radial-gradient(circle_at_top,_rgba(59,130,246,0.22),_transparent_30%),radial-gradient(circle_at_right,_rgba(239,68,68,0.16),_transparent_25%),linear-gradient(180deg,_#05070d,_#09090b_55%,_#020617)] text-white">
            <div className="aurora-orb red" />
            <div className="aurora-orb blue" />
            <div className="mx-auto flex min-h-screen max-w-[1600px] gap-6 px-4 py-4 lg:px-6">
                <aside className="glass-card hidden w-72 shrink-0 rounded-[2rem] p-5 lg:flex lg:flex-col">
                    <div className="mb-8 rounded-[1.75rem] border border-white/10 bg-gradient-to-br from-white/8 to-white/[0.03] p-5">
                        <div className="mb-5 flex items-center justify-between">
                            <div className="flex items-center gap-3">
                                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-red-500/25 via-red-500/10 to-sky-400/20 text-white shadow-lg shadow-sky-950/40">
                                    <Dumbbell size={18} />
                                </div>
                                <div>
                                    <div className="text-[11px] uppercase tracking-[0.38em] text-sky-300">Premium Admin</div>
                                </div>
                            </div>
                            <div className="rounded-full border border-sky-400/20 bg-sky-400/10 p-2 text-sky-200">
                                <Sparkles size={14} />
                            </div>
                        </div>
                        <h1 className="max-w-[11ch] text-[2rem] font-semibold leading-[1.05] tracking-tight text-white">
                            Gym Membership System
                        </h1>
                    </div>
                    <div className="mb-3 px-1 text-[11px] uppercase tracking-[0.3em] text-neutral-500">Navigation</div>
                    <nav className="space-y-1.5">
                        {visibleNav.map((item) => {
                            const Icon = item.icon;
                            return (
                                <button
                                    key={item.id}
                                    onClick={() => startTransition(() => setPage(item.id))}
                                    className={cn(
                                        'group flex w-full items-center gap-3 rounded-2xl px-3.5 py-3 text-left text-sm transition',
                                        active === item.id
                                            ? 'border border-white/10 bg-gradient-to-r from-red-500/18 via-white/5 to-sky-500/18 text-white shadow-lg shadow-sky-950/30'
                                            : 'border border-transparent text-neutral-400 hover:border-white/8 hover:bg-white/6 hover:text-white'
                                    )}
                                >
                                    <div
                                        className={cn(
                                            'flex h-10 w-10 items-center justify-center rounded-xl transition',
                                            active === item.id
                                                ? 'bg-white/10 text-white'
                                                : 'bg-white/[0.03] text-neutral-400 group-hover:bg-white/8 group-hover:text-white'
                                        )}
                                    >
                                        <Icon size={18} />
                                    </div>
                                    <div className="flex-1">
                                        <div className="font-medium">{item.label}</div>
                                    </div>
                                    {active === item.id && <div className="h-2.5 w-2.5 rounded-full bg-sky-300 shadow-[0_0_16px_rgba(125,211,252,0.8)]" />}
                                </button>
                            );
                        })}
                    </nav>
                    <div className="mt-auto rounded-[1.75rem] border border-white/10 bg-gradient-to-br from-white/6 to-transparent p-4">
                        <div className="flex items-center gap-3">
                            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-red-500/20 to-sky-500/20 text-white">
                                <UserCircle2 size={22} />
                            </div>
                            <div className="min-w-0">
                                <div className="truncate text-sm font-semibold text-white">{user.name}</div>
                                <div className="mt-1 text-[11px] uppercase tracking-[0.28em] text-neutral-500">{user.role?.label}</div>
                            </div>
                        </div>
                    </div>
                </aside>

                <div className="flex-1">
                    <header className="glass-card relative z-30 mb-6 overflow-visible flex flex-col gap-4 rounded-[2rem] px-5 py-4 md:flex-row md:items-center md:justify-between">
                        <div>
                            <div className="text-xs uppercase tracking-[0.3em] text-sky-300">Operations Console</div>
                            <div className="mt-2 text-2xl font-semibold">{visibleNav.find((item) => item.id === active)?.label ?? 'Dashboard'}</div>
                            <div className="mt-3 lg:hidden">
                                <select className={cn(formStyle, 'max-w-xs')} value={active} onChange={(e) => setPage(e.target.value)}>
                                    {visibleNav.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
                                </select>
                            </div>
                        </div>
                        <div className="relative z-40 flex flex-wrap items-center gap-3 overflow-visible">
                            <NotificationPanel notifications={notifications} setNotifications={setNotifications} />
                            <ProfileMenu user={user} onUpdate={setUser} />
                            <button
                                className={buttonSecondary}
                                onClick={async () => {
                                    await api.post('/logout');
                                    setUser(null);
                                }}
                            >
                                <LogOut size={16} className="mr-2" />
                                Logout
                            </button>
                        </div>
                    </header>

                    <main>
                        <CurrentPage user={user} />
                    </main>
                </div>
            </div>
        </div>
    );
}

function AuthScreen({ onLoggedIn, error, setError }) {
    const [mode, setMode] = useState('login');
    const [form, setForm] = useState({ email: 'admin@gym.local', password: 'password123', remember: true, token: '', password_confirmation: '' });
    const [busy, setBusy] = useState(false);

    const submit = async (event) => {
        event.preventDefault();
        setBusy(true);
        setError('');

        try {
            if (mode === 'login') {
                const data = await api.post('/login', form);
                onLoggedIn(data.user);
            } else if (mode === 'forgot') {
                const data = await api.post('/forgot-password', { email: form.email });
                setError(data.message);
            } else {
                const data = await api.post('/reset-password', form);
                setError(data.message);
            }
        } catch (submitError) {
            setError(submitError.response?.data?.message || 'Unable to process request.');
        } finally {
            setBusy(false);
        }
    };

    return (
        <div className="flex min-h-screen items-center justify-center bg-[radial-gradient(circle_at_top_left,_rgba(239,68,68,0.24),_transparent_28%),radial-gradient(circle_at_bottom_right,_rgba(59,130,246,0.22),_transparent_26%),linear-gradient(180deg,_#020617,_#09090b)] px-4">
            <div className="grid w-full max-w-6xl gap-6 lg:grid-cols-[1.2fr_0.9fr]">
                <section className="rounded-[2.5rem] border border-white/10 bg-white/5 p-8 backdrop-blur-xl">
                    <div className="text-xs uppercase tracking-[0.4em] text-sky-300">Gym Suite</div>
                    <h1 className="mt-4 max-w-xl text-5xl font-semibold leading-tight">Run memberships, payments, attendance, trainers, and reports from one premium dashboard.</h1>
                    <div className="mt-8 grid gap-4 md:grid-cols-3">
                        {[
                            ['Role-Based Access', 'Admin, staff, and observer workflows with guarded actions.'],
                            ['Revenue & Reports', 'PDF receipts, CSV exports, charts, and advanced query analytics.'],
                            ['Attendance by QR', 'Manual and QR-based check-ins with live daily monitoring.'],
                        ].map(([title, description]) => (
                            <div key={title} className="rounded-3xl border border-white/10 bg-black/20 p-5">
                                <div className="text-lg font-semibold">{title}</div>
                                <p className="mt-2 text-sm text-neutral-400">{description}</p>
                            </div>
                        ))}
                    </div>
                </section>

                <form onSubmit={submit} className="rounded-[2.5rem] border border-white/10 bg-black/30 p-8 backdrop-blur-xl">
                    <div className="text-sm uppercase tracking-[0.35em] text-red-300">{mode === 'login' ? 'Secure Access' : mode === 'forgot' ? 'Forgot Password' : 'Reset Password'}</div>
                    <div className="mt-2 text-3xl font-semibold">{mode === 'login' ? 'Welcome back' : 'Credential Recovery'}</div>
                    <div className="mt-6 space-y-4">
                        <input className={formStyle} placeholder="Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
                        {mode !== 'forgot' && <input className={formStyle} placeholder="Password" type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />}
                        {mode === 'reset' && (
                            <>
                                <input className={formStyle} placeholder="Reset Token" value={form.token} onChange={(e) => setForm({ ...form, token: e.target.value })} />
                                <input className={formStyle} placeholder="Confirm Password" type="password" value={form.password_confirmation} onChange={(e) => setForm({ ...form, password_confirmation: e.target.value })} />
                            </>
                        )}
                    </div>
                    {mode === 'login' && (
                        <label className="mt-4 flex items-center gap-2 text-sm text-neutral-300">
                            <input type="checkbox" checked={form.remember} onChange={(e) => setForm({ ...form, remember: e.target.checked })} />
                            Remember me
                        </label>
                    )}
                    {error && <div className="mt-4 rounded-2xl border border-red-400/30 bg-red-500/10 px-4 py-3 text-sm text-red-200">{error}</div>}
                    <button className={cn(buttonPrimary, 'mt-6 w-full')} disabled={busy}>{busy ? 'Please wait...' : mode === 'login' ? 'Login' : mode === 'forgot' ? 'Send Reset Email' : 'Reset Password'}</button>
                    <div className="mt-6 flex gap-3 text-sm text-neutral-400">
                        <button type="button" onClick={() => setMode('login')}>Login</button>
                        <button type="button" onClick={() => setMode('forgot')}>Forgot password</button>
                        <button type="button" onClick={() => setMode('reset')}>Reset form</button>
                    </div>
                    <div className="mt-8 rounded-3xl border border-white/10 bg-white/5 p-4 text-sm text-neutral-300">
                        Demo logins: `admin@gym.local`, `staff@gym.local`, `observer@gym.local` with password `password123`.
                    </div>
                </form>
            </div>
        </div>
    );
}

function NotificationPanel({ notifications, setNotifications }) {
    const [open, setOpen] = useState(false);
    const panelRef = useRef(null);

    useEffect(() => {
        if (!open) return undefined;

        const handleClickOutside = (event) => {
            if (!panelRef.current?.contains(event.target)) {
                setOpen(false);
            }
        };

        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, [open]);

    const markOneRead = async (id) => {
        await api.post(`/notifications/${id}/read`);
        setNotifications((current) => ({
            unread_count: Math.max(0, (current.unread_count || 0) - 1),
            items: current.items.map((item) => item.id === id ? { ...item, read_at: new Date().toISOString() } : item),
        }));
    };

    const markAllRead = async () => {
        await api.post('/notifications/read-all');
        setNotifications((current) => ({
            unread_count: 0,
            items: current.items.map((item) => ({ ...item, read_at: item.read_at || new Date().toISOString() })),
        }));
    };

    return (
        <div className="relative z-50" ref={panelRef}>
            <button
                className={cn(
                    buttonSecondary,
                    'relative rounded-[1.25rem] px-4 py-2.5',
                    open ? 'border-sky-400/30 bg-sky-400/10 text-white' : ''
                )}
                onClick={() => setOpen((value) => !value)}
            >
                <Bell size={16} className="mr-2" />
                Notifications
                {notifications.unread_count > 0 && (
                    <span className="ml-2 rounded-full bg-gradient-to-r from-red-500 to-pink-500 px-2 py-0.5 text-xs text-white shadow-lg shadow-red-500/30">
                        {notifications.unread_count}
                    </span>
                )}
            </button>
            {open && (
                <div className="glass-card absolute right-0 top-[calc(100%+0.75rem)] z-50 w-[22rem] rounded-[1.75rem] p-4 shadow-2xl shadow-black/50">
                    <div className="mb-3 flex items-center justify-between gap-3 border-b border-white/8 pb-3">
                        <div>
                            <div className="text-sm font-semibold text-white">Notifications</div>
                            <div className="text-xs text-neutral-500">
                                {notifications.unread_count ? `${notifications.unread_count} unread alerts` : 'All caught up'}
                            </div>
                        </div>
                        {!!notifications.unread_count && (
                            <button className={cn(buttonSecondary, 'px-3 py-2 text-xs')} onClick={markAllRead}>
                                <CheckCheck size={14} className="mr-2" />
                                Read all
                            </button>
                        )}
                    </div>
                    <div className="max-h-96 space-y-3 overflow-y-auto pr-1">
                        {notifications.items?.length ? notifications.items.map((item) => (
                            <div key={item.id} className={cn('rounded-2xl border p-3 transition', item.read_at ? 'border-white/10 bg-white/5' : 'border-sky-400/20 bg-sky-500/10 shadow-lg shadow-sky-950/20')}>
                                <div className="flex items-start justify-between gap-3">
                                    <div>
                                        <div className="text-sm font-medium text-white">{item.data.title}</div>
                                        <div className="mt-1 text-xs text-neutral-400">{item.data.message}</div>
                                        <div className="mt-2 flex items-center gap-2 text-[11px] uppercase tracking-[0.2em] text-neutral-500">
                                            <span>{item.read_at ? 'Read' : 'Unread'}</span>
                                            <span className="h-1 w-1 rounded-full bg-white/20" />
                                            <span>{formatRelativeTime(item.created_at)}</span>
                                        </div>
                                    </div>
                                    {!item.read_at && (
                                        <button className={cn(buttonSecondary, 'h-9 min-w-9 px-0')} onClick={() => markOneRead(item.id)} title="Mark as read">
                                            <Check size={14} />
                                        </button>
                                    )}
                                </div>
                            </div>
                        )) : (
                            <div className="rounded-2xl border border-dashed border-white/10 bg-white/5 p-5 text-center">
                                <div className="text-sm font-medium text-white">No notifications yet</div>
                                <div className="mt-1 text-xs text-neutral-500">System alerts, reminders, and activity updates will appear here.</div>
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}

function ProfileMenu({ user, onUpdate }) {
    const [open, setOpen] = useState(false);
    const [profile, setProfile] = useState({ name: user.name, email: user.email, phone: user.phone || '', avatar: null, current_password: '', password: '', password_confirmation: '' });
    const [profileErrors, setProfileErrors] = useState({});
    const [profileMessage, setProfileMessage] = useState('');
    const [passwordErrors, setPasswordErrors] = useState({});
    const [passwordMessage, setPasswordMessage] = useState('');

    useEffect(() => {
        setProfile((current) => ({
            ...current,
            name: user.name,
            email: user.email,
            phone: user.phone || '',
            avatar: null,
        }));
    }, [user]);

    return (
        <>
            <button className={buttonSecondary} onClick={() => setOpen(true)}>
                <UserCircle2 size={16} className="mr-2" />
                Profile
            </button>
            <Modal title="Profile Settings" open={open} onClose={() => setOpen(false)}>
                <div className="grid gap-6 xl:grid-cols-[340px_minmax(0,1fr)]">
                    <aside className="space-y-4 rounded-[1.6rem] border border-white/10 bg-white/5 p-5">
                        <div className="text-sm font-semibold text-white">Account Preview</div>
                        <div className="rounded-[1.4rem] border border-white/8 bg-black/20 p-5">
                            <div className="flex items-center gap-4">
                                <MemberAvatar
                                    src={profile.avatar ? URL.createObjectURL(profile.avatar) : user.avatar_url}
                                    name={profile.name || user.name}
                                    className="h-24 w-24"
                                    textClassName="text-base"
                                />
                                <div className="min-w-0">
                                    <div className="truncate text-lg font-semibold text-white">{profile.name || 'Your Name'}</div>
                                    <div className="mt-1 text-sm text-neutral-400">{user.role?.label || 'User'}</div>
                                    <div className="mt-2 text-xs uppercase tracking-[0.22em] text-neutral-500">
                                        {user.last_login_at ? `Last login ${formatRelativeTime(user.last_login_at)}` : 'No recent login data'}
                                    </div>
                                </div>
                            </div>
                        </div>
                        <div>
                            {labeledField('Profile Photo', 'Upload a square image for the header and profile preview')}
                            <input
                                className={fieldClass(profileErrors, 'avatar')}
                                type="file"
                                accept="image/*"
                                onChange={(e) => setProfile({ ...profile, avatar: e.target.files?.[0] || null })}
                            />
                            <FieldError errors={profileErrors} field="avatar" />
                        </div>
                    </aside>
                    <div className="space-y-4">
                        <section className="rounded-[1.6rem] border border-white/10 bg-white/5 p-5">
                            <div className="mb-4 text-sm font-semibold text-white">Basic Information</div>
                            <FormAlert message={profileMessage} />
                            <div className="grid gap-4 md:grid-cols-2">
                                <div>
                                    {labeledField('Full Name', 'This will appear in the sidebar and activity logs')}
                                    <input className={fieldClass(profileErrors, 'name')} placeholder="Your full name" value={profile.name} onChange={(e) => setProfile({ ...profile, name: e.target.value })} />
                                    <FieldError errors={profileErrors} field="name" />
                                </div>
                                <div>
                                    {labeledField('Phone Number', 'Optional contact number for staff reference')}
                                    <input className={fieldClass(profileErrors, 'phone')} placeholder="09171234567" value={profile.phone} onChange={(e) => setProfile({ ...profile, phone: e.target.value })} />
                                    <FieldError errors={profileErrors} field="phone" />
                                </div>
                            </div>
                            <div className="mt-4">
                                {labeledField('Email Address', 'Used for sign-in and notifications')}
                                <input className={fieldClass(profileErrors, 'email')} placeholder="name@gym.com" value={profile.email} onChange={(e) => setProfile({ ...profile, email: e.target.value })} />
                                <FieldError errors={profileErrors} field="email" />
                            </div>
                            <button
                                className={cn(buttonPrimary, 'mt-5')}
                                onClick={async () => {
                                    try {
                                        setProfileErrors({});
                                        setProfileMessage('');
                                        const body = new FormData();
                                        body.append('name', profile.name);
                                        body.append('email', profile.email);
                                        body.append('phone', profile.phone || '');
                                        if (profile.avatar) body.append('avatar', profile.avatar);
                                        const data = await axios.post('/api/profile?_method=PUT', body, { headers: { 'Content-Type': 'multipart/form-data' } }).then((res) => res.data);
                                        onUpdate(data.user);
                                        setProfile((current) => ({ ...current, avatar: null }));
                                        setOpen(false);
                                    } catch (error) {
                                        const next = getFormErrorState(error);
                                        setProfileErrors(next.errors);
                                        setProfileMessage(next.message);
                                    }
                                }}
                            >
                                Save Profile
                            </button>
                        </section>
                        <section className="rounded-[1.6rem] border border-white/10 bg-white/5 p-5">
                            <div className="mb-4 text-sm font-semibold text-white">Security</div>
                            <FormAlert message={passwordMessage} />
                            <div className="grid gap-4 md:grid-cols-2">
                                <div className="md:col-span-2">
                                    {labeledField('Current Password', 'Enter your current password to confirm this change')}
                                    <input className={fieldClass(passwordErrors, 'current_password')} placeholder="Current Password" type="password" value={profile.current_password} onChange={(e) => setProfile({ ...profile, current_password: e.target.value })} />
                                    <FieldError errors={passwordErrors} field="current_password" />
                                </div>
                                <div>
                                    {labeledField('New Password', 'Use at least 8 characters')}
                                    <input className={fieldClass(passwordErrors, 'password')} placeholder="New Password" type="password" value={profile.password} onChange={(e) => setProfile({ ...profile, password: e.target.value })} />
                                    <FieldError errors={passwordErrors} field="password" />
                                </div>
                                <div>
                                    {labeledField('Confirm Password', 'Repeat the new password exactly')}
                                    <input className={fieldClass(passwordErrors, 'password_confirmation')} placeholder="Confirm Password" type="password" value={profile.password_confirmation} onChange={(e) => setProfile({ ...profile, password_confirmation: e.target.value })} />
                                    <FieldError errors={passwordErrors} field="password_confirmation" />
                                </div>
                            </div>
                            <button
                                className={cn(buttonSecondary, 'mt-5')}
                                onClick={async () => {
                                    try {
                                        setPasswordErrors({});
                                        setPasswordMessage('');
                                        await api.put('/change-password', {
                                            current_password: profile.current_password,
                                            password: profile.password,
                                            password_confirmation: profile.password_confirmation,
                                        });
                                        setProfile((current) => ({
                                            ...current,
                                            current_password: '',
                                            password: '',
                                            password_confirmation: '',
                                        }));
                                        setOpen(false);
                                    } catch (error) {
                                        const next = getFormErrorState(error);
                                        setPasswordErrors(next.errors);
                                        setPasswordMessage(next.message);
                                    }
                                }}
                            >
                                Change Password
                            </button>
                        </section>
                    </div>
                </div>
            </Modal>
        </>
    );
}

function DashboardPage() {
    const [data, setData] = useState(null);
    useEffect(() => { api.get('/dashboard').then(setData); }, []);
    if (!data) return <Card>Loading dashboard...</Card>;

    const stats = [
        ['Total Members', data.cards.total_members, Users],
        ['Active Members', data.cards.active_members, Activity],
        ['Expired Memberships', data.cards.expired_memberships, CalendarClock],
        ["Today's Check-ins", data.cards.todays_checkins, QrCode],
        ['Monthly Revenue', currency(data.cards.monthly_revenue), BadgeDollarSign],
        ['New Members This Month', data.cards.new_members_this_month, UserCircle2],
    ];

    return (
        <div className="space-y-6">
            <section className="dashboard-hero stagger-in rounded-[2rem] p-6 md:p-7">
                <div className="relative z-10 grid gap-6 xl:grid-cols-[1.3fr_0.7fr] xl:items-end">
                    <div>
                        <div className="eyebrow mb-3">Live Overview</div>
                        <h2 className="max-w-xl text-3xl font-semibold leading-tight md:text-4xl">
                            Stronger operations, cleaner tracking, and faster front-desk flow.
                        </h2>
                        <p className="mt-3 max-w-2xl text-sm leading-6 text-neutral-300 md:text-base">
                            Monitor revenue, attendance, active memberships, and expiring accounts from a single dynamic workspace built for daily gym operations.
                        </p>
                        <div className="mt-5 flex flex-wrap gap-3">
                            <DashboardPill label="Today" value={`${data.cards.todays_checkins} check-ins`} />
                            <DashboardPill label="Revenue" value={currency(data.cards.monthly_revenue)} />
                            <DashboardPill label="Active" value={`${data.cards.active_members} members`} />
                        </div>
                    </div>
                    <div className="grid gap-3 sm:grid-cols-3 xl:grid-cols-1">
                        <MiniMetric label="Expiring Soon" value={data.expiringSoon.length} accent="from-red-500/20 to-red-500/5" />
                        <MiniMetric label="New This Month" value={data.cards.new_members_this_month} accent="from-sky-500/20 to-sky-500/5" />
                        <MiniMetric label="Plans in Use" value={data.planDistribution.filter((item) => Number(item.total) > 0).length} accent="from-emerald-500/20 to-emerald-500/5" />
                    </div>
                </div>
            </section>
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {stats.map(([label, value, Icon]) => <StatCard key={label} label={label} value={value} Icon={Icon} />)}
            </div>
            <div className="grid gap-6 xl:grid-cols-[1.35fr_0.8fr]">
                <Card title="Revenue Trend">
                    <ChartBox>
                        <ResponsiveContainer width="100%" height={280}>
                            <AreaChart data={data.revenueTrend}>
                                <defs><linearGradient id="revenueFill" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#38bdf8" stopOpacity={0.6} /><stop offset="95%" stopColor="#38bdf8" stopOpacity={0} /></linearGradient></defs>
                                <CartesianGrid stroke="rgba(255,255,255,0.08)" vertical={false} />
                                <XAxis dataKey="month" stroke="#71717a" />
                                <YAxis stroke="#71717a" />
                                <Tooltip />
                                <Area type="monotone" dataKey="total" stroke="#38bdf8" fill="url(#revenueFill)" />
                            </AreaChart>
                        </ResponsiveContainer>
                    </ChartBox>
                </Card>
                <Card title="Plan Distribution">
                    <ChartBox>
                        <ResponsiveContainer width="100%" height={280}>
                            <PieChart>
                                <Pie data={data.planDistribution} dataKey="total" nameKey="name" outerRadius={95}>
                                    {data.planDistribution.map((entry, index) => (
                                        <Cell key={`${entry.name}-${index}`} fill={planChartColors[index % planChartColors.length]} />
                                    ))}
                                </Pie>
                                <Tooltip />
                            </PieChart>
                        </ResponsiveContainer>
                    </ChartBox>
                </Card>
            </div>
            <Card title="Expiring Soon">
                <Table
                    columns={['Member', 'Plan', 'Trainer', 'Expiration']}
                    rows={data.expiringSoon.map((item) => [item.full_name, item.plan?.name, item.trainer?.full_name || 'Unassigned', formatDateDisplay(item.expiration_date)])}
                />
            </Card>
        </div>
    );
}

function MembersPage({ user }) {
    const [payload, setPayload] = useState({ data: [], meta: {}, plans: [] });
    const [detail, setDetail] = useState(null);
    const [trainers, setTrainers] = useState([]);
    const [plans, setPlans] = useState([]);
    const [open, setOpen] = useState(false);
    const [renewOpen, setRenewOpen] = useState(false);
    const [editing, setEditing] = useState(null);
    const [search, setSearch] = useState('');
    const [status, setStatus] = useState('');
    const deferredSearch = useDeferredValue(search);
    const [form, setForm] = useState(normalizeMemberForm());
    const [formErrors, setFormErrors] = useState({});
    const [formMessage, setFormMessage] = useState('');
    const [renewErrors, setRenewErrors] = useState({});
    const [renewMessage, setRenewMessage] = useState('');

    const load = () => api.get('/members', { params: { search: deferredSearch, status } }).then(setPayload);
    useEffect(() => {
        load();
        api.get('/trainers').then(setTrainers);
        api.get('/plan-options').then((items) => setPlans(items || []));
    }, [deferredSearch, status]);

    const submit = async () => {
        const body = new FormData();
        [
            'full_name',
            'gender',
            'age',
            'contact_number',
            'email',
            'address',
            'emergency_contact',
            'plan_id',
            'trainer_id',
            'start_date',
            'expiration_date',
            'status',
            'notes',
        ].forEach((key) => body.append(key, form[key] ?? ''));
        if (form.photo) body.append('photo', form.photo);
        try {
            setFormErrors({});
            setFormMessage('');
            if (editing) await axios.post(`/api/members/${editing.id}?_method=PUT`, body, { headers: { 'Content-Type': 'multipart/form-data' } });
            else await axios.post('/api/members', body, { headers: { 'Content-Type': 'multipart/form-data' } });
            setOpen(false);
            resetForm();
            load();
        } catch (error) {
            const next = getFormErrorState(error);
            setFormErrors(next.errors);
            setFormMessage(next.message);
        }
    };

    const resetForm = () => {
        setEditing(null);
        setForm(normalizeMemberForm({}, plans[0]?.id || ''));
        setFormErrors({});
        setFormMessage('');
    };

    return (
        <div className="space-y-6">
            <Toolbar
                search={search}
                setSearch={setSearch}
                extra={<select className={formStyle} value={status} onChange={(e) => setStatus(e.target.value)}><option value="">All Status</option><option value="active">Active</option><option value="expired">Expired</option></select>}
                action={hasPermission(user, 'manage_members') ? { label: 'Add Member', onClick: () => { resetForm(); setOpen(true); } } : null}
            />
            <div className="grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
                <Card title="Member Directory">
                    <Table
                        columns={['Member ID', 'Name', 'Plan', 'Status', 'Expiration', 'Actions']}
                        rows={payload.data.map((member) => [
                            member.member_id,
                            member.full_name,
                            member.plan?.name || 'No plan',
                            member.status,
                            formatDateDisplay(member.expiration_date),
                            <div className="flex gap-2" key={member.id}>
                                <button className={buttonSecondary} onClick={() => api.get(`/members/${member.id}`).then(setDetail)}>View</button>
                                {hasPermission(user, 'manage_members') && <button className={buttonSecondary} onClick={() => {
                                    setEditing(member);
                                    setForm(normalizeMemberForm(member, plans[0]?.id || ''));
                                    setOpen(true);
                                }}>Edit</button>}
                                {hasPermission(user, 'manage_members') && <button className={buttonSecondary} onClick={async () => {
                                    if (!window.confirm(`Delete ${member.full_name}? This action cannot be undone.`)) return;
                                    await api.delete(`/members/${member.id}`);
                                    if (detail?.id === member.id) setDetail(null);
                                    load();
                                }}>Delete</button>}
                            </div>,
                        ])}
                    />
                </Card>
                <Card title="Member Profile">
                    {detail ? (
                        <div className="space-y-4 text-sm">
                            <div className="flex items-start gap-4">
                                <MemberAvatar src={detail.photo_url} name={detail.full_name} />
                                <div>
                                    <div className="text-xl font-semibold">{detail.full_name}</div>
                                    <div className="mt-1 text-xs uppercase tracking-[0.22em] text-neutral-500">{detail.member_id}</div>
                                </div>
                            </div>
                            <div className="grid gap-2 text-neutral-300">
                                <div>Email: {detail.email || 'N/A'}</div>
                                <div>Plan: {detail.plan?.name || 'N/A'}</div>
                                <div>Trainer: {detail.trainer?.full_name || 'N/A'}</div>
                                <div>Status: {detail.status}</div>
                            </div>
                            <div className="flex flex-wrap gap-2">
                                <a className={buttonSecondary} href={`/api/members/${detail.id}/qr`} target="_blank" rel="noreferrer">View QR</a>
                                {hasPermission(user, 'manage_members') && <button className={buttonPrimary} onClick={() => setRenewOpen(true)}>Renew Membership</button>}
                            </div>
                        </div>
                    ) : <div className="text-sm text-neutral-400">Select a member to view details.</div>}
                </Card>
            </div>

            <Modal title={editing ? 'Edit Member' : 'Register Member'} open={open} onClose={() => setOpen(false)}>
                <FormAlert message={formMessage} />
                <div className="mb-5 flex items-center gap-4 rounded-3xl border border-white/10 bg-white/5 p-4">
                    <MemberAvatar
                        src={form.photo ? URL.createObjectURL(form.photo) : editing?.photo_url}
                        name={form.full_name || editing?.full_name || 'Member'}
                    />
                    <div>
                        <div className="text-sm font-medium text-white">Member Photo</div>
                        <div className="text-xs text-neutral-500">Upload a clear front-facing photo for profile display.</div>
                    </div>
                </div>
                <div className="grid gap-3 md:grid-cols-2">
                    {[
                        ['full_name', 'Full Name', 'Example: Juan Dela Cruz'],
                        ['contact_number', 'Contact Number', 'Example: 09171234567'],
                        ['email', 'Email Address', 'Example: juan@gym.com'],
                        ['emergency_contact', 'Emergency Contact', 'Example: Maria Cruz - 09181234567'],
                    ].map(([field, label, hint]) => (
                        <div key={field}>
                            {labeledField(label, hint)}
                            <input className={fieldClass(formErrors, field)} placeholder={hint} value={form[field] || ''} onChange={(e) => setForm({ ...form, [field]: e.target.value })} />
                            <FieldError errors={formErrors} field={field} />
                        </div>
                    ))}
                    <div>
                        {labeledField('Address', 'Example: 123 Mabini St., Barangay San Isidro, Quezon City')}
                        <textarea className={fieldClass(formErrors, 'address', 'min-h-24 resize-none')} placeholder="Example: 123 Mabini St., Barangay San Isidro, Quezon City" value={form.address || ''} onChange={(e) => setForm({ ...form, address: e.target.value })} />
                        <FieldError errors={formErrors} field="address" />
                    </div>
                    <div>
                        {labeledField('Notes', 'Example: Prefers morning workouts and strength training')}
                        <textarea className={fieldClass(formErrors, 'notes', 'min-h-24 resize-none')} placeholder="Example: Prefers morning workouts and strength training" value={form.notes || ''} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
                        <FieldError errors={formErrors} field="notes" />
                    </div>
                    <div>
                        {labeledField('Age', 'Example: 24')}
                        <input className={fieldClass(formErrors, 'age')} placeholder="Example: 24" type="number" value={form.age || ''} onChange={(e) => setForm({ ...form, age: e.target.value })} />
                        <FieldError errors={formErrors} field="age" />
                    </div>
                    <div>
                        {labeledField('Gender', 'Select the member gender')}
                        <select className={fieldClass(formErrors, 'gender')} value={form.gender || 'Male'} onChange={(e) => setForm({ ...form, gender: e.target.value })}><option>Male</option><option>Female</option><option>Other</option></select>
                        <FieldError errors={formErrors} field="gender" />
                    </div>
                    <div>
                        {labeledField('Membership Plan', 'Choose the active membership package')}
                        <select className={fieldClass(formErrors, 'plan_id')} value={form.plan_id || ''} onChange={(e) => setForm({ ...form, plan_id: e.target.value })}>
                            <option value="">Select a membership plan</option>
                            {plans.map((plan) => <option key={plan.id} value={plan.id}>{plan.name}</option>)}
                        </select>
                        <FieldError errors={formErrors} field="plan_id" />
                    </div>
                    <div>
                        {labeledField('Assigned Trainer', 'Optional: link a trainer to this member')}
                        <select className={fieldClass(formErrors, 'trainer_id')} value={form.trainer_id || ''} onChange={(e) => setForm({ ...form, trainer_id: e.target.value })}><option value="">No trainer</option>{trainers.map((trainer) => <option key={trainer.id} value={trainer.id}>{trainer.full_name}</option>)}</select>
                        <FieldError errors={formErrors} field="trainer_id" />
                    </div>
                    <div>
                        {labeledField('Start Date', 'Membership start date')}
                        <input className={fieldClass(formErrors, 'start_date')} type="date" value={form.start_date || ''} onChange={(e) => setForm({ ...form, start_date: e.target.value })} />
                        <FieldError errors={formErrors} field="start_date" />
                    </div>
                    <div>
                        {labeledField('Expiration Date', 'Leave as is or set a custom end date')}
                        <input className={fieldClass(formErrors, 'expiration_date')} type="date" value={form.expiration_date || ''} onChange={(e) => setForm({ ...form, expiration_date: e.target.value })} />
                        <FieldError errors={formErrors} field="expiration_date" />
                    </div>
                    <div>
                        {labeledField('Status', 'Current membership status')}
                        <select className={fieldClass(formErrors, 'status')} value={form.status || 'active'} onChange={(e) => setForm({ ...form, status: e.target.value })}><option>active</option><option>expired</option><option>inactive</option></select>
                        <FieldError errors={formErrors} field="status" />
                    </div>
                    <div>
                        {labeledField('Upload Photo', 'Accepted: JPG, PNG up to 2MB')}
                        <input className={fieldClass(formErrors, 'photo')} type="file" accept="image/*" onChange={(e) => setForm({ ...form, photo: e.target.files[0] })} />
                        <FieldError errors={formErrors} field="photo" />
                    </div>
                </div>
                <button className={cn(buttonPrimary, 'mt-4')} onClick={submit}>Save Member</button>
            </Modal>

            <Modal title="Renew Membership" open={renewOpen} onClose={() => setRenewOpen(false)}>
                <div className="space-y-3">
                    <FormAlert message={renewMessage} />
                    <div>
                        <select className={fieldClass(renewErrors, 'plan_id')} onChange={(e) => setForm({ ...form, plan_id: e.target.value })} value={form.plan_id}>
                            <option value="">Select a membership plan</option>
                            {plans.map((plan) => <option key={plan.id} value={plan.id}>{plan.name}</option>)}
                        </select>
                        <FieldError errors={renewErrors} field="plan_id" />
                    </div>
                    <div>
                        <input className={fieldClass(renewErrors, 'amount')} placeholder="Amount" type="number" onChange={(e) => setForm({ ...form, amount: e.target.value })} />
                        <FieldError errors={renewErrors} field="amount" />
                    </div>
                    <button className={buttonPrimary} onClick={async () => {
                        try {
                            setRenewErrors({});
                            setRenewMessage('');
                            await api.post(`/members/${detail.id}/renew`, { plan_id: form.plan_id, amount: form.amount || 0 });
                            setRenewOpen(false);
                            api.get(`/members/${detail.id}`).then(setDetail);
                            load();
                        } catch (error) {
                            const next = getFormErrorState(error);
                            setRenewErrors(next.errors);
                            setRenewMessage(next.message);
                        }
                    }}>Renew Now</button>
                </div>
            </Modal>
        </div>
    );
}

function PlansPage() {
    const [items, setItems] = useState([]);
    const [open, setOpen] = useState(false);
    const [editing, setEditing] = useState(null);
    const [form, setForm] = useState({
        template: '',
        plan_code: '',
        name: '',
        price: '',
        duration_days: '',
        description: '',
        perks_text: '',
        is_active: true,
    });
    const [formErrors, setFormErrors] = useState({});
    const [formMessage, setFormMessage] = useState('');

    const load = () => api.get('/plans').then(setItems);
    useEffect(() => { load(); }, []);

    const openCreate = () => {
        setEditing(null);
        setForm({
            template: '',
            plan_code: '',
            name: '',
            price: '',
            duration_days: '',
            description: '',
            perks_text: '',
            is_active: true,
        });
        setFormErrors({});
        setFormMessage('');
        setOpen(true);
    };

    const openEdit = (item) => {
        setEditing(item);
        setForm({
            template: item.plan_code in membershipPlanTemplates ? item.plan_code : '',
            plan_code: item.plan_code || '',
            name: item.name || '',
            price: item.price || '',
            duration_days: item.duration_days || '',
            description: item.description || '',
            perks_text: Array.isArray(item.perks) ? item.perks.join(', ') : '',
            is_active: item.is_active ?? true,
        });
        setFormErrors({});
        setFormMessage('');
        setOpen(true);
    };

    const save = async () => {
        try {
            setFormErrors({});
            setFormMessage('');
            const payload = {
                plan_code: form.plan_code,
                name: form.name,
                price: form.price,
                duration_days: form.duration_days,
                description: form.description,
                perks: form.perks_text.split(',').map((item) => item.trim()).filter(Boolean),
                is_active: form.is_active,
            };
            if (editing) await api.put(`/plans/${editing.id}`, payload);
            else await api.post('/plans', payload);
            setOpen(false);
            load();
        } catch (error) {
            const next = getFormErrorState(error);
            setFormErrors(next.errors);
            setFormMessage(next.message);
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex justify-end">
                <button className={buttonPrimary} onClick={openCreate}>
                    <Plus size={16} className="mr-2" />
                    Add Membership Plan
                </button>
            </div>
            <Card title="Membership Plans">
                <Table
                    columns={['Code', 'Name', 'Price', 'Duration', 'Status', 'Actions']}
                    rows={items.map((item) => [
                        item.plan_code,
                        item.name,
                        currency(item.price),
                        `${item.duration_days} days`,
                        item.is_active ? 'Active' : 'Inactive',
                        <div className="flex gap-2" key={item.id}>
                            <button className={buttonSecondary} onClick={() => openEdit(item)}>Edit</button>
                            <button className={buttonSecondary} onClick={async () => {
                                if (!window.confirm(`Delete ${item.name}? This action cannot be undone.`)) return;
                                await api.delete(`/plans/${item.id}`);
                                load();
                            }}>Delete</button>
                        </div>,
                    ])}
                />
            </Card>
            <Modal title={editing ? 'Edit Membership Plan' : 'Add Membership Plan'} open={open} onClose={() => setOpen(false)}>
                <FormAlert message={formMessage} />
                <div className="grid gap-4 md:grid-cols-2">
                    <div className="md:col-span-2">
                        {labeledField('Plan Type', 'Choose a preset to auto-fill the common membership details')}
                        <select
                            className={fieldClass(formErrors, 'template')}
                            value={form.template}
                            onChange={(e) => {
                                const templateKey = e.target.value;
                                if (!templateKey) {
                                    setForm((current) => ({ ...current, template: '' }));
                                    return;
                                }
                                const template = membershipPlanTemplates[templateKey];
                                setForm((current) => ({
                                    ...current,
                                    template: templateKey,
                                    ...template,
                                }));
                            }}
                        >
                            <option value="">Custom Plan</option>
                            <option value="DAY">Daily Pass</option>
                            <option value="MON">Monthly Plan</option>
                            <option value="QTR">3 Months Plan</option>
                            <option value="ANN">Annual Plan</option>
                            <option value="PTP">Personal Training Package</option>
                        </select>
                        <FieldError errors={formErrors} field="template" />
                    </div>
                    <div>
                        {labeledField('Plan Code', 'Example: MON, ANN, PTP')}
                        <select className={fieldClass(formErrors, 'plan_code')} value={form.plan_code} onChange={(e) => setForm({ ...form, plan_code: e.target.value })}>
                            <option value="">Select code</option>
                            <option value="DAY">DAY</option>
                            <option value="MON">MON</option>
                            <option value="QTR">QTR</option>
                            <option value="ANN">ANN</option>
                            <option value="PTP">PTP</option>
                            <option value="CUS">CUS</option>
                        </select>
                        <FieldError errors={formErrors} field="plan_code" />
                    </div>
                    <div>
                        {labeledField('Plan Name', 'Example: Monthly Plan')}
                        <select className={fieldClass(formErrors, 'name')} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })}>
                            <option value="">Select plan name</option>
                            <option value="Daily Pass">Daily Pass</option>
                            <option value="Monthly Plan">Monthly Plan</option>
                            <option value="3 Months Plan">3 Months Plan</option>
                            <option value="Annual Plan">Annual Plan</option>
                            <option value="Personal Training Package">Personal Training Package</option>
                            <option value="Custom Plan">Custom Plan</option>
                        </select>
                        <FieldError errors={formErrors} field="name" />
                    </div>
                    <div>
                        {labeledField('Price', 'Example: 1800')}
                        <input className={fieldClass(formErrors, 'price')} type="number" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} />
                        <FieldError errors={formErrors} field="price" />
                    </div>
                    <div>
                        {labeledField('Duration', 'Example: 30 days')}
                        <select className={fieldClass(formErrors, 'duration_days')} value={form.duration_days} onChange={(e) => setForm({ ...form, duration_days: e.target.value })}>
                            <option value="">Select duration</option>
                            <option value="1">1 day</option>
                            <option value="7">7 days</option>
                            <option value="15">15 days</option>
                            <option value="30">30 days</option>
                            <option value="60">60 days</option>
                            <option value="90">90 days</option>
                            <option value="180">180 days</option>
                            <option value="365">365 days</option>
                        </select>
                        <FieldError errors={formErrors} field="duration_days" />
                    </div>
                    <div className="md:col-span-2">
                        {labeledField('Description', 'Short summary of what the member gets')}
                        <select className={fieldClass(formErrors, 'description')} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })}>
                            <option value="">Select description</option>
                            <option value="One-day full gym access">One-day full gym access</option>
                            <option value="Most popular monthly membership">Most popular monthly membership</option>
                            <option value="Quarterly membership with savings">Quarterly membership with savings</option>
                            <option value="Best value premium membership">Best value premium membership</option>
                            <option value="Plan plus focused training package">Plan plus focused training package</option>
                            <option value="Custom membership plan">Custom membership plan</option>
                        </select>
                        <FieldError errors={formErrors} field="description" />
                    </div>
                    <div className="md:col-span-2">
                        {labeledField('Plan Inclusions', 'Choose the included benefits or type your own')}
                        <select className={fieldClass(formErrors, 'perks_text')} value={form.perks_text} onChange={(e) => setForm({ ...form, perks_text: e.target.value })}>
                            <option value="">Select inclusions</option>
                            <option value="Gym floor, Locker access">Gym floor, Locker access</option>
                            <option value="Unlimited visits, Free assessment">Unlimited visits, Free assessment</option>
                            <option value="Unlimited visits, Body scan">Unlimited visits, Body scan</option>
                            <option value="Unlimited visits, Priority support, 2 PT sessions">Unlimited visits, Priority support, 2 PT sessions</option>
                            <option value="8 PT sessions, Nutrition guide">8 PT sessions, Nutrition guide</option>
                        </select>
                        <FieldError errors={formErrors} field="perks" />
                    </div>
                    <div className="md:col-span-2">
                        {labeledField('Availability', 'Choose whether this plan can be assigned to members')}
                        <select className={fieldClass(formErrors, 'is_active')} value={String(form.is_active)} onChange={(e) => setForm({ ...form, is_active: e.target.value === 'true' })}>
                            <option value="true">Active</option>
                            <option value="false">Inactive</option>
                        </select>
                        <FieldError errors={formErrors} field="is_active" />
                    </div>
                </div>
                <div className="mt-5 flex justify-end">
                    <button className={buttonPrimary} onClick={save}>Save Plan</button>
                </div>
            </Modal>
        </div>
    );
}

function TrainersPage() {
    return <SimpleCrudPage endpoint="/trainers" title="Trainers" fields={['full_name', 'email', 'contact_number', 'specialty', 'monthly_rate', 'status', 'hire_date']} multipart />;
}

function UsersPage() {
    const [roles, setRoles] = useState([]);
    useEffect(() => { api.get('/users').then((data) => setRoles(data.roles || [])); }, []);
    return <SimpleCrudPage endpoint="/users" title="System Users" fields={['name', 'email', 'phone', 'password']} extraFields={(form, setForm) => <select className={formStyle} value={form.role_id || ''} onChange={(e) => setForm({ ...form, role_id: e.target.value })}>{roles.map((role) => <option key={role.id} value={role.id}>{role.label}</option>)}</select>} />;
}

function PaymentsPage({ user }) {
    const [payload, setPayload] = useState({ data: [], meta: {} });
    const [members, setMembers] = useState([]);
    const [plans, setPlans] = useState([]);
    const [search, setSearch] = useState('');
    const [open, setOpen] = useState(false);
    const [editing, setEditing] = useState(null);
    const [form, setForm] = useState({ member_id: '', plan_id: '', amount: '', payment_date: new Date().toISOString().slice(0, 10), method: 'Cash', status: 'paid', notes: '' });
    const [formErrors, setFormErrors] = useState({});
    const [formMessage, setFormMessage] = useState('');

    const load = () => api.get('/payments', { params: { search } }).then(setPayload);
    useEffect(() => {
        load();
        api.get('/members').then((data) => setMembers(data.data || []));
        api.get('/plan-options').then((items) => setPlans(items || []));
    }, [search]);

    const openCreate = () => {
        setEditing(null);
        setForm({
            member_id: members[0]?.id || '',
            plan_id: plans[0]?.id || '',
            amount: plans[0]?.price || '',
            payment_date: new Date().toISOString().slice(0, 10),
            method: 'Cash',
            status: 'paid',
            notes: '',
        });
        setFormErrors({});
        setFormMessage('');
        setOpen(true);
    };

    const openEdit = (payment) => {
        setEditing(payment);
        setForm({
            member_id: payment.member_id || payment.member?.id || '',
            plan_id: payment.plan_id || payment.plan?.id || '',
            amount: payment.amount || '',
            payment_date: formatDateForInput(payment.payment_date),
            method: payment.method || 'Cash',
            status: payment.status || 'paid',
            notes: payment.notes || '',
        });
        setFormErrors({});
        setFormMessage('');
        setOpen(true);
    };

    return (
        <div className="space-y-6">
            <Toolbar search={search} setSearch={setSearch} action={hasPermission(user, 'manage_payments') ? { label: 'Record Payment', onClick: openCreate } : null} />
            <Card title="Payments">
                <Table
                    columns={['Payment ID', 'Member', 'Amount', 'Method', 'Date', 'Actions']}
                    rows={payload.data.map((payment) => [
                        payment.payment_id,
                        payment.member?.full_name,
                        currency(payment.amount),
                        payment.method,
                        payment.payment_date,
                        <div className="flex gap-2" key={payment.id}>
                            <a className={buttonSecondary} href={`/api/payments/${payment.id}/receipt`} target="_blank" rel="noreferrer">Receipt</a>
                            {hasPermission(user, 'manage_payments') && <button className={buttonSecondary} onClick={() => openEdit(payment)}>Edit</button>}
                        </div>,
                    ])}
                />
            </Card>
            <Modal title={editing ? 'Edit Payment' : 'Record Payment'} open={open} onClose={() => setOpen(false)}>
                <FormAlert message={formMessage} />
                <div className="grid gap-3 md:grid-cols-2">
                    <div>
                        {labeledField('Member', 'Choose the member making the payment')}
                        <select className={fieldClass(formErrors, 'member_id')} value={form.member_id || ''} onChange={(e) => setForm({ ...form, member_id: e.target.value })}>{members.map((member) => <option key={member.id} value={member.id}>{member.full_name}</option>)}</select>
                        <FieldError errors={formErrors} field="member_id" />
                    </div>
                    <div>
                        {labeledField('Membership Plan', 'Select the plan being paid for')}
                        <select
                            className={fieldClass(formErrors, 'plan_id')}
                            value={form.plan_id || ''}
                            onChange={(e) => {
                                const selectedPlan = plans.find((plan) => String(plan.id) === String(e.target.value));
                                setForm({
                                    ...form,
                                    plan_id: e.target.value,
                                    amount: selectedPlan ? selectedPlan.price : form.amount,
                                });
                            }}
                        >
                            <option value="">No plan</option>
                            {plans.map((plan) => <option key={plan.id} value={plan.id}>{plan.name}</option>)}
                        </select>
                        <FieldError errors={formErrors} field="plan_id" />
                    </div>
                    <div>
                        {labeledField('Amount', 'Enter the amount received')}
                        <input className={fieldClass(formErrors, 'amount')} type="number" placeholder="Amount" value={form.amount || ''} onChange={(e) => setForm({ ...form, amount: e.target.value })} />
                        <FieldError errors={formErrors} field="amount" />
                    </div>
                    <div>
                        {labeledField('Payment Date', 'Date the payment was received')}
                        <input className={fieldClass(formErrors, 'payment_date')} type="date" value={formatDateForInput(form.payment_date) || ''} onChange={(e) => setForm({ ...form, payment_date: e.target.value })} />
                        <FieldError errors={formErrors} field="payment_date" />
                    </div>
                    <div>
                        {labeledField('Method', 'Choose how the member paid')}
                        <select className={fieldClass(formErrors, 'method')} value={form.method || 'Cash'} onChange={(e) => setForm({ ...form, method: e.target.value })}><option>Cash</option><option>GCash</option><option>Card</option></select>
                        <FieldError errors={formErrors} field="method" />
                    </div>
                    <div>
                        {labeledField('Status', 'Mark the payment state')}
                        <select className={fieldClass(formErrors, 'status')} value={form.status || 'paid'} onChange={(e) => setForm({ ...form, status: e.target.value })}><option>paid</option><option>pending</option><option>void</option></select>
                        <FieldError errors={formErrors} field="status" />
                    </div>
                    <div className="md:col-span-2">
                        {labeledField('Notes', 'Optional remarks for this payment')}
                        <input className={fieldClass(formErrors, 'notes')} placeholder="Notes" value={form.notes || ''} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
                        <FieldError errors={formErrors} field="notes" />
                    </div>
                </div>
                <button className={cn(buttonPrimary, 'mt-4')} onClick={async () => {
                    try {
                        setFormErrors({});
                        setFormMessage('');
                        const payloadToSave = {
                            member_id: form.member_id,
                            amount: form.amount,
                            payment_date: form.payment_date,
                            method: form.method,
                            status: form.status,
                            notes: form.notes,
                        };

                        if (form.plan_id) {
                            payloadToSave.plan_id = form.plan_id;
                        }

                        if (editing) await api.put(`/payments/${editing.id}`, payloadToSave);
                        else await api.post('/payments', payloadToSave);
                        setOpen(false);
                        load();
                    } catch (error) {
                        const next = getFormErrorState(error);
                        setFormErrors(next.errors);
                        setFormMessage(next.message);
                    }
                }}>Save Payment</button>
            </Modal>
        </div>
    );
}

function AttendancePage({ user }) {
    const [today, setToday] = useState({ logs: [], count: 0, inactive_30_days: 0 });
    const [logs, setLogs] = useState({ data: [] });
    const [members, setMembers] = useState([]);
    const [memberId, setMemberId] = useState('');
    const [scannerOpen, setScannerOpen] = useState(false);
    const load = () => {
        api.get('/attendance/today').then(setToday);
        api.get('/attendance').then(setLogs);
        api.get('/members').then((data) => { setMembers(data.data); setMemberId(data.data[0]?.id || ''); });
    };
    useEffect(() => { load(); }, []);

    return (
        <div className="space-y-6">
            <div className="grid gap-4 md:grid-cols-3">
                <StatCard label="Today's Check-ins" value={today.count} Icon={ScanLine} />
                <StatCard label="Members Absent 30 Days" value={today.inactive_30_days} Icon={CalendarClock} />
                <StatCard label="Manual or QR Attendance" value="Enabled" Icon={QrCode} />
            </div>
            <Card title="Check-in Console">
                <div className="flex flex-wrap gap-3">
                    <select className={formStyle} value={memberId} onChange={(e) => setMemberId(e.target.value)}>{members.map((member) => <option key={member.id} value={member.id}>{member.full_name}</option>)}</select>
                    {hasPermission(user, 'manage_attendance') && <button className={buttonPrimary} onClick={async () => { await api.post('/attendance/manual', { member_id: memberId }); load(); }}>Manual Check-in</button>}
                    <button className={buttonSecondary} onClick={() => setScannerOpen(true)}>Open QR Scanner</button>
                </div>
            </Card>
            <Card title="Today's Attendance">
                <Table columns={['Member', 'Method', 'Time In']} rows={today.logs.map((log) => [log.member?.full_name, log.check_in_method, log.time_in])} />
            </Card>
            <Modal title="QR Scanner" open={scannerOpen} onClose={() => setScannerOpen(false)}>
                <QrScanner onResult={async (token) => { await api.post('/attendance/scan', { qr_code_token: token }); setScannerOpen(false); load(); }} />
            </Modal>
            <Card title="Attendance Logs">
                <Table columns={['Date', 'Member', 'Method', 'Status']} rows={logs.data.map((log) => [log.attendance_date, log.member?.full_name, log.check_in_method, log.status])} />
            </Card>
        </div>
    );
}

function ReportsPage() {
    const [reports, setReports] = useState(null);
    const [advanced, setAdvanced] = useState(null);
    useEffect(() => {
        api.get('/reports').then(setReports);
        api.get('/reports/queries/advanced').then(setAdvanced);
    }, []);
    if (!reports || !advanced) return <Card>Loading reports...</Card>;
    return (
        <div className="space-y-6">
            <Card title="Report Center">
                <div className="mb-4 flex items-center gap-3 text-sm text-neutral-400">
                    <SlidersHorizontal size={16} className="text-sky-300" />
                    Download reports and exports from here.
                </div>
                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
                    <a className={cn(buttonPrimary, 'w-full')} href="/api/reports/pdf/members" target="_blank" rel="noreferrer">Member List PDF</a>
                    <a className={cn(buttonPrimary, 'w-full')} href="/api/reports/pdf/payments" target="_blank" rel="noreferrer">Payment Report PDF</a>
                    <a className={cn(buttonSecondary, 'w-full')} href="/api/members/export">Export Members CSV</a>
                    <a className={cn(buttonSecondary, 'w-full')} href="/api/payments/export">Export Payments CSV</a>
                </div>
            </Card>
            <Card title="Advanced SQL Insights">
                <div className="grid gap-4 md:grid-cols-2">
                    <InsightBox title="Top Paying Members" items={advanced.top_paying_members.map((item) => `${item.full_name} - ${currency(item.total_paid)}`)} />
                    <InsightBox title="Payment Totals by Method" items={advanced.payment_totals_by_method.map((item) => `${item.method} - ${currency(item.total)}`)} />
                    <InsightBox title="Members with No Attendance for 30 Days" items={advanced.members_no_attendance_30_days.map((item) => item.full_name)} />
                    <InsightBox title="Attendance Frequency Ranking" items={advanced.attendance_frequency_ranking.map((item) => `${item.full_name} - ${item.visits} visits`)} />
                </div>
            </Card>
            <Card title="Monthly Revenue">
                <ChartBox>
                    <ResponsiveContainer width="100%" height={280}>
                        <AreaChart data={reports.monthly_revenue}>
                            <CartesianGrid stroke="rgba(255,255,255,0.08)" vertical={false} />
                            <XAxis dataKey="month" stroke="#71717a" />
                            <YAxis stroke="#71717a" />
                            <Tooltip />
                            <Area dataKey="total" stroke="#ef4444" fill="rgba(239,68,68,.25)" />
                        </AreaChart>
                    </ResponsiveContainer>
                </ChartBox>
            </Card>
        </div>
    );
}

function SettingsPage() {
    const [data, setData] = useState(null);
    const [settings, setSettings] = useState([]);
    useEffect(() => { api.get('/settings').then((payload) => { setData(payload); setSettings(payload.settings); }); }, []);
    if (!data) return <Card>Loading settings...</Card>;
    return (
        <div className="space-y-6">
            <Card title="System Settings">
                <p className="mb-4 text-sm text-neutral-400">
                    Update the basic gym details used around the system. These values help with email headers, receipts, and internal setup.
                </p>
                <div className="space-y-3">
                    {settings.map((setting, index) => (
                        <div key={setting.id} className="grid gap-3 md:grid-cols-[0.8fr_1fr]">
                            <input className={formStyle} value={setting.key} disabled />
                            <input className={formStyle} value={setting.value || ''} onChange={(e) => {
                                const next = [...settings];
                                next[index] = { ...setting, value: e.target.value };
                                setSettings(next);
                            }} />
                        </div>
                    ))}
                    <div className="flex gap-3">
                        <button className={buttonPrimary} onClick={() => api.put('/settings', { settings })}>Save Settings</button>
                        <button className={buttonSecondary} onClick={() => api.post('/settings/backup')}>Backup Database</button>
                    </div>
                </div>
            </Card>
            <div className="grid gap-6 xl:grid-cols-2">
                <Card title="Activity Logs">
                    <p className="mb-4 text-sm text-neutral-400">Recent actions done by staff and admins.</p>
                    <Table columns={['Action', 'Description', 'User']} rows={data.activity_logs.map((item) => [item.action, item.description, item.user?.name || 'System'])} />
                </Card>
                <Card title="Report Logs">
                    <p className="mb-4 text-sm text-neutral-400">A list of generated reports and exports.</p>
                    <Table columns={['Report', 'Generated By', 'Generated At']} rows={data.report_logs.map((item) => [item.report_type, item.user?.name || 'System', item.generated_at])} />
                </Card>
            </div>
        </div>
    );
}

function SimpleCrudPage({ endpoint, title, fields, extraFields, multipart = false }) {
    const [items, setItems] = useState([]);
    const [open, setOpen] = useState(false);
    const [editing, setEditing] = useState(null);
    const [form, setForm] = useState({});
    const [formErrors, setFormErrors] = useState({});
    const [formMessage, setFormMessage] = useState('');
    useEffect(() => { api.get(endpoint).then((data) => setItems(data.data || data)); }, [endpoint]);
    const load = () => api.get(endpoint).then((data) => setItems(data.data || data));
    return (
        <div className="space-y-6">
            <div className="flex justify-end"><button className={buttonPrimary} onClick={() => { setEditing(null); setForm({}); setOpen(true); }}>Add {title.slice(0, -1)}</button></div>
            <Card title={title}>
                <Table columns={[...fields, 'Actions']} rows={items.map((item) => [
                    ...fields.map((field) => item[field]),
                    <div className="flex gap-2" key={item.id}>
                        <button className={buttonSecondary} onClick={() => { setEditing(item); setForm(item); setOpen(true); }}>Edit</button>
                        <button className={buttonSecondary} onClick={async () => {
                            if (!window.confirm(`Delete this ${title.slice(0, -1).toLowerCase()}? This action cannot be undone.`)) return;
                            await api.delete(`${endpoint}/${item.id}`);
                            load();
                        }}>Delete</button>
                    </div>,
                ])} />
            </Card>
            <Modal title={editing ? `Edit ${title.slice(0, -1)}` : `Add ${title.slice(0, -1)}`} open={open} onClose={() => setOpen(false)}>
                <FormAlert message={formMessage} />
                <div className="grid gap-3 md:grid-cols-2">
                    {fields.map((field) => (
                        <div key={field}>
                            <input className={fieldClass(formErrors, field)} type={field.includes('date') ? 'date' : field.includes('price') || field.includes('rate') || field.includes('days') ? 'number' : 'text'} placeholder={field.replace('_', ' ')} value={field.includes('date') ? formatDateForInput(form[field]) : form[field] || ''} onChange={(e) => setForm({ ...form, [field]: e.target.value })} />
                            <FieldError errors={formErrors} field={field} />
                        </div>
                    ))}
                    {extraFields?.(form, setForm)}
                    {multipart && <div><input className={fieldClass(formErrors, 'photo')} type="file" accept="image/*" onChange={(e) => setForm({ ...form, photo: e.target.files[0] })} /><FieldError errors={formErrors} field="photo" /></div>}
                </div>
                <button className={cn(buttonPrimary, 'mt-4')} onClick={async () => {
                    try {
                        setFormErrors({});
                        setFormMessage('');
                        if (multipart) {
                            const body = new FormData();
                            Object.entries(form).forEach(([key, value]) => value !== undefined && value !== null && body.append(key, value));
                            if (editing) await axios.post(`/api${endpoint}/${editing.id}?_method=PUT`, body, { headers: { 'Content-Type': 'multipart/form-data' } });
                            else await axios.post(`/api${endpoint}`, body, { headers: { 'Content-Type': 'multipart/form-data' } });
                        } else if (editing) {
                            await api.put(`${endpoint}/${editing.id}`, form);
                        } else {
                            await api.post(endpoint, form);
                        }
                        setOpen(false);
                        load();
                    } catch (error) {
                        const next = getFormErrorState(error);
                        setFormErrors(next.errors);
                        setFormMessage(next.message);
                    }
                }}>Save</button>
            </Modal>
        </div>
    );
}

function Toolbar({ search, setSearch, extra, action }) {
    return (
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div className="flex flex-1 items-center gap-3">
                <div className="relative w-full max-w-xl">
                    <Search className="pointer-events-none absolute left-4 top-3.5 text-neutral-500" size={16} />
                    <input className={cn(formStyle, 'pl-11')} placeholder="Search..." value={search} onChange={(e) => setSearch(e.target.value)} />
                </div>
                {extra}
            </div>
            {action && <button className={buttonPrimary} onClick={action.onClick}>{action.label}</button>}
        </div>
    );
}

function Card({ title, children }) {
    return (
        <section className="glass-card stagger-in rounded-[2rem] p-5">
            {title && (
                <div className="section-title">
                    <div>
                        <div className="eyebrow">Workspace</div>
                        <div className="mt-1 text-lg font-semibold">{title}</div>
                    </div>
                </div>
            )}
            {children}
        </section>
    );
}

function StatCard({ label, value, Icon }) {
    return (
        <Card>
            <div className="flex items-start justify-between gap-4">
                <div>
                    <div className="text-sm uppercase tracking-[0.18em] text-neutral-500">{label}</div>
                    <div className="mt-3 text-3xl font-semibold tracking-tight">{value}</div>
                    <div className="mt-3 h-1.5 w-16 rounded-full bg-gradient-to-r from-red-400/60 to-sky-400/60" />
                </div>
                <div className="metric-glow rounded-[1.2rem] bg-gradient-to-br from-red-500/20 via-white/5 to-sky-500/20 p-3.5">
                    <Icon size={20} />
                </div>
            </div>
        </Card>
    );
}

function Table({ columns, rows }) {
    return (
        <div className="table-shell overflow-hidden rounded-3xl">
            <div className="overflow-x-auto">
                <table className="min-w-full text-left text-sm">
                    <thead className="text-neutral-400">
                        <tr>{columns.map((column) => <th key={column} className="px-4 py-3 font-medium">{column}</th>)}</tr>
                    </thead>
                    <tbody>
                        {rows.length ? rows.map((row, index) => (
                            <tr key={index} className="border-t border-white/10">
                                {row.map((cell, cellIndex) => <td key={cellIndex} className="px-4 py-3 align-top text-neutral-200">{cell}</td>)}
                            </tr>
                        )) : (
                            <tr className="border-t border-white/10">
                                <td colSpan={columns.length} className="px-4 py-8 text-center text-sm text-neutral-500">
                                    No records found.
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
}

function Modal({ open, onClose, title, children }) {
    useEffect(() => {
        if (!open) return undefined;

        const handleEscape = (event) => {
            if (event.key === 'Escape') {
                onClose();
            }
        };

        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        document.addEventListener('keydown', handleEscape);

        return () => {
            document.body.style.overflow = previousOverflow;
            document.removeEventListener('keydown', handleEscape);
        };
    }, [open, onClose]);

    if (!open) return null;
    return (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-[radial-gradient(circle_at_top,_rgba(56,189,248,0.12),_transparent_20%),rgba(0,0,0,0.74)] p-4 backdrop-blur-sm" onClick={onClose}>
            <div className="flex min-h-full items-start justify-center py-4">
            <div className="glass-card my-4 w-full max-w-5xl rounded-[2rem] p-6" onClick={(event) => event.stopPropagation()}>
                <div className="mb-4 flex items-center justify-between rounded-[1.4rem] border border-white/8 bg-black/20 px-4 py-3">
                    <div className="text-xl font-semibold">{title}</div>
                    <button className={buttonSecondary} onClick={onClose}>Close</button>
                </div>
                {children}
            </div>
            </div>
        </div>
    );
}

function InsightBox({ title, items }) {
    return (
        <div className="glass-card rounded-3xl p-4">
            <div className="mb-3 flex items-center justify-between">
                <div className="font-semibold">{title}</div>
                <div className="rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] uppercase tracking-[0.18em] text-neutral-500">
                    Insight
                </div>
            </div>
            <div className="space-y-2 text-sm text-neutral-300">
                {items.length ? items.map((item) => <div key={item}>{item}</div>) : <div>No data available.</div>}
            </div>
        </div>
    );
}

function ChartBox({ children }) {
    return <div className="glass-card rounded-3xl p-3">{children}</div>;
}

function DashboardPill({ label, value }) {
    return (
        <div className="rounded-full border border-white/10 bg-white/8 px-4 py-2 backdrop-blur-sm">
            <span className="text-[11px] uppercase tracking-[0.24em] text-neutral-400">{label}</span>
            <span className="ml-2 text-sm font-medium text-white">{value}</span>
        </div>
    );
}

function MiniMetric({ label, value, accent }) {
    return (
        <div className={cn('rounded-[1.4rem] border border-white/10 bg-gradient-to-br p-4', accent)}>
            <div className="text-xs uppercase tracking-[0.24em] text-neutral-400">{label}</div>
            <div className="mt-2 text-2xl font-semibold tracking-tight">{value}</div>
        </div>
    );
}

function QrScanner({ onResult }) {
    const id = useMemo(() => `qr-reader-${Math.random().toString(36).slice(2)}`, []);
    const saved = useRef(onResult);
    const [fileStatus, setFileStatus] = useState('');
    saved.current = onResult;

    useEffect(() => {
        const scanner = new Html5QrcodeScanner(id, { fps: 10, qrbox: { width: 220, height: 220 } }, false);
        scanner.render((decodedText) => {
            saved.current(decodedText);
            scanner.clear().catch(() => {});
        }, () => {});

        return () => scanner.clear().catch(() => {});
    }, [id]);

    const handleFileUpload = async (event) => {
        const file = event.target.files?.[0];
        if (!file) return;

        try {
            const html5QrCode = new Html5Qrcode(id);
            const decodedText = await html5QrCode.scanFile(file, true);
            setFileStatus('QR image decoded successfully.');
            saved.current(decodedText);
        } catch (error) {
            setFileStatus('Unable to read that QR image. Try a clearer screenshot or photo.');
        }
    };

    return (
        <div className="space-y-4">
            <div id={id} className="min-h-[320px]" />
            <div className="rounded-3xl border border-white/10 bg-white/5 p-4">
                <div className="mb-2 flex items-center gap-2 text-sm font-medium">
                    <AlertTriangle size={15} className="text-sky-300" />
                    Upload member QR image
                </div>
                <label className={cn(buttonPrimary, 'cursor-pointer')}>
                    <Plus size={14} className="mr-2" />
                    Upload QR Image
                    <input className="hidden" type="file" accept="image/*" onChange={handleFileUpload} />
                </label>
                <p className="mt-2 text-xs text-neutral-400">
                    Yes, this works. You can upload a screenshot or image of a member QR code and the system will use it for check-in.
                </p>
                {fileStatus && <p className="mt-2 text-xs text-sky-300">{fileStatus}</p>}
            </div>
        </div>
    );
}

createRoot(document.getElementById('root')).render(<App />);
