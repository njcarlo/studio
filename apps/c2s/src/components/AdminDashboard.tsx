'use client';

import CustomSelect from '@/components/CustomSelect';
import DashboardWelcomeBanner from '@/components/DashboardWelcomeBanner';
import ActionMenu, { ActionIcons } from '@/components/ActionMenu';
import { WorkerSinceValue } from '@/components/WorkerIdentityBits';
import ConfirmModal from '@/components/ConfirmModal';
import FormModalHeader from '@/components/FormModalHeader';
import SideDrawerHeader from '@/components/SideDrawerHeader';
import { useEffect, useState } from 'react';
import { useConfirm } from '@/lib/confirm-context';
import TransferDepartmentModal, { type TransferDepartmentResult } from '@/components/TransferDepartmentModal';
import AddMenteeModal from '@/components/AddMenteeModal';
import type { Mentee } from '@/lib/data';
import {
    ADMIN_WORKERS, ROLE_TEMPLATES, C2S_PERMISSIONS, AUDIT_LOGS, ADMIN_NOTIFICATIONS,
    GROUP_CAPACITY_CONFIGS, ORG_MINISTRIES, ADMIN_GROWTH_DATA, ADMIN_MINISTRY_PERF,
    DEPARTMENTS, MINISTRY_DEPARTMENTS,
    type Department,
    type AdminWorker, type RoleTemplate, type AuditLog, type AdminNotification,
    type OrgMinistry, type OrgCluster,
    getDepartmentOfWorker,
} from '@/lib/admin-data';
import {
    MH_CLUSTERS, MH_ALL_MENTORS, MH_COORDINATORS, MH_POTENTIAL_MENTEES, MH_ACTIVE_MENTEES_LIST,
    COORD_GROUPS, C2S_GROUPS,
    type MHActiveMentee,
} from '@/lib/data';
import { useSatellites, type SatelliteChurch } from '@/lib/satellite-context';
import { SidebarCollapseButton, SidebarNavList, SidebarSettingsDropdown, SettingsPageView, useScrollToTop, type MySettingsSection, type SidebarNavEntry } from '@/components/SettingsModal';
import { SidebarBrandHeader, DashboardTopHeader } from '@/components/DashboardHeader';
import { exportToCsv } from '@/lib/export-csv';
import dynamic from 'next/dynamic';
import type { ClusterMapGroup } from '@/components/ClusterMap';
import {
    ResponsiveContainer, AreaChart, Area, BarChart, Bar, LineChart, Line,
    PieChart, Pie, Cell, Tooltip, Legend, CartesianGrid, XAxis, YAxis,
} from 'recharts';

const ClusterMapDynamic = dynamic(() => import('@/components/ClusterMap'), { ssr: false });

// ─── Helpers ──────────────────────────────────────────────────────────────────
const AVATAR_COLORS = ['#D97706', '#D97706', '#0284C7', '#e67700', '#D97706', '#1971c2'];

// Shared ministry department <CustomSelect> — always in sync with MINISTRY_DEPARTMENTS
function MinistryDeptSelect({
    value, onChange, className,
}: { value: string; onChange: (v: string) => void; className?: string }) {
    return (
        <CustomSelect value={value} onChange={e => onChange(e.target.value)}
            className={className ?? 'text-xs border border-gray-200 rounded-xl px-3 py-2 bg-white focus:outline-none focus:ring-2 focus:ring-[#D97706] text-gray-700'}>
            <option value="All">All Ministries</option>
            {DEPARTMENTS.map(dept => (
                <optgroup key={dept} label={dept.toUpperCase()}>
                    {MINISTRY_DEPARTMENTS[dept].map(m => (
                        <option key={m} value={m}>{m}</option>
                    ))}
                </optgroup>
            ))}
        </CustomSelect>
    );
}
function avatarColor(id: string) {
    let h = 0;
    for (let i = 0; i < id.length; i++) h = id.charCodeAt(i) + ((h << 5) - h);
    return AVATAR_COLORS[Math.abs(h) % AVATAR_COLORS.length];
}

const TS = {
    borderRadius: '10px', border: 'none',
    boxShadow: '0 4px 16px rgba(0,0,0,0.10)', fontSize: '12px', padding: '8px 14px',
};

const ROLE_LABEL: Record<string, string> = {
    ministry_head: 'Ministry Head',
    cluster_head: 'Cluster Head',
    c2s_coordinator: 'Coordinator',
    mentor: 'Mentor',
    department_head: 'Department Head',
};
const ROLE_COLOR: Record<string, string> = {
    ministry_head: '#D97706',
    cluster_head: '#0284C7',
    c2s_coordinator: '#15803D',
    mentor: '#92400E',
    department_head: '#0284C7',
};

// ─── Sidebar Nav ──────────────────────────────────────────────────────────────
type AdminNav =
    | 'dashboard'
    | 'org'
    | 'workers'
    | 'groups'
    | 'potential_mentees'
    | 'active_mentees'
    | 'c2s_home'
    | 'reports_growth'
    | 'reports_ministry'
    | 'reports_map'
    | 'notifications'
    | 'audit'
    | 'settings'
    | 'rbac';

interface NavItem {
    key: AdminNav;
    label: string;
    icon: string;
    iconKind?: 'fill' | 'stroke';
    badge?: number;
    section?: string;
}

const ADMIN_NAV: NavItem[] = [
    { key: 'dashboard', label: 'Dashboard', section: 'OVERVIEW', icon: 'M4 6H2v14c0 1.1.9 2 2 2h14v-2H4V6zm16-4H8c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm0 14H8V4h12v12zm-2-4H10v-2h8v2zm-4 4H10v-2h4v2zm4-8H10V6h8v2z' },
    { key: 'org', label: 'Departments', section: 'OVERVIEW', icon: 'M17 12h-5v5h5v-5zM16 1v2H8V1H6v2H5c-1.11 0-1.99.9-1.99 2L3 19c0 1.1.89 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2h-1V1h-2zm3 18H5V8h14v11z' },
    { key: 'workers', label: 'Workers', section: 'PEOPLE', icon: 'M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5c-1.66 0-3 1.34-3 3s1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5C6.34 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.97 1.97 3.45V19h6v-2.5c0-2.33-4.67-3.5-7-3.5z' },
    { key: 'groups', label: 'C2S Groups', section: 'C2S', icon: 'M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z' },
    { key: 'potential_mentees', label: 'Potential Mentees', section: 'C2S', icon: 'M15 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm-9-2V7H4v3H1v2h3v3h2v-3h3v-2H6zm9 4c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z' },
    { key: 'active_mentees', label: 'Active Mentees', section: 'C2S', icon: 'M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z' },
    { key: 'c2s_home', label: 'C2S Home Groups', section: 'C2S', icon: 'M12 3L1 9l11 6 9-4.91V17h2V9L12 3zM5 13.18v4L12 21l7-3.82v-4L12 17l-7-3.82z' },
    { key: 'reports_growth', label: 'Growth Analytics', section: 'ANALYTICS', iconKind: 'stroke', icon: 'M3 17l6-6 4 4 8-8 M17 7h4v4' },
    { key: 'reports_ministry', label: 'Ministry Reports', section: 'ANALYTICS', iconKind: 'stroke', icon: 'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z M14 2v6h6 M8 17v-3 M12 17v-5 M16 17v-1' },
    { key: 'reports_map', label: 'Interactive Map', section: 'ANALYTICS', iconKind: 'stroke', icon: 'M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3V6z M9 3v15 M15 6v15' },
    { key: 'notifications', label: 'Notifications', section: 'SYSTEM', icon: 'M12 22c1.1 0 2-.9 2-2h-4c0 1.1.9 2 2 2zm6-6v-5c0-3.07-1.63-5.64-4.5-6.32V4c0-.83-.67-1.5-1.5-1.5s-1.5.67-1.5 1.5v.68C7.64 5.36 6 7.92 6 11v5l-2 2v1h16v-1l-2-2z' },
    { key: 'audit', label: 'Audit Logs', section: 'SYSTEM', icon: 'M9 5H7c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h10c1.1 0 2-.9 2-2V7c0-1.1-.9-2-2-2h-2c0-1.1-.9-2-2-2s-2 .9-2 2zm2 0h2v1h-2V5zm1 12l-3-3 1.41-1.41L12 14.17l4.59-4.58L18 11l-6 6z' },
];

// ─── Stat Card ────────────────────────────────────────────────────────────────
function StatCard({ label, value, sub, icon }: { label: string; value: string | number; sub: string; color?: string; icon: string }) {
    return (
        <div className="kpi-card c2s-kpi-card bg-white rounded-2xl border border-[#E2E8E5]">
            <div className="c2s-kpi-card-top">
                <p className="c2s-kpi-label">{label}</p>
                <div className="kpi-icon-badge c2s-kpi-badge">
                    <svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor"><path d={icon} /></svg>
                </div>
            </div>
            <div className="c2s-kpi-bottom">
                <p className="kpi-value c2s-kpi-number">{typeof value === 'number' ? value.toLocaleString() : value}</p>
                <p className="text-xs text-[#64748B] dark:text-[#9BA7B4] mt-1.5">{sub}</p>
            </div>
        </div>
    );
}

// ─── Section Header ───────────────────────────────────────────────────────────
function SectionHeader({ title, sub, action }: { title: string; sub?: string; action?: React.ReactNode }) {
    return (
        <div className="flex flex-wrap items-start justify-between gap-3 mb-6">
            <div className="min-w-0">
                <h1 className="text-[1.75rem] font-extrabold tracking-[0.02em] uppercase text-gray-900 leading-tight">{title}</h1>
                {sub && <p className="text-sm text-gray-400 mt-1">{sub}</p>}
            </div>
            {action}
        </div>
    );
}

// ─── Worker Detail Slide-Over ─────────────────────────────────────────────────
function WorkerDetailPanel({
    worker,
    onClose,
    onSave,
    onOpenTransfer,
}: {
    worker: AdminWorker;
    onClose: () => void;
    onSave: (updated: AdminWorker) => void;
    onOpenTransfer?: (worker: AdminWorker) => void;
}) {
    const { confirmAction } = useConfirm();
    const [activeTab, setActiveTab] = useState<'info' | 'permissions'>('info');

    // Editable draft state
    const [draftRole, setDraftRole] = useState<AdminWorker['c2sRole']>(worker.c2sRole);
    const [draftPerms, setDraftPerms] = useState<string[]>([...worker.permissions]);
    const [editingRole, setEditingRole] = useState(false);
    const [saved, setSaved] = useState(false);
    const [applyingTemplate, setApplyingTemplate] = useState(false);
    const [selectedTemplates, setSelectedTemplates] = useState<string[]>(() => {
        // Pre-select the template matching the worker's current role
        const match = ROLE_TEMPLATES.find(rt =>
            (worker.c2sRole === 'ministry_head' && rt.name === 'Ministry Head') ||
            (worker.c2sRole === 'cluster_head' && rt.name === 'Cluster Head') ||
            (worker.c2sRole === 'c2s_coordinator' && rt.name === 'C2S Coordinator') ||
            (worker.c2sRole === 'mentor' && rt.name === 'Mentor')
        );
        return match ? [match.id] : [];
    });

    const permGroups = [...new Set(C2S_PERMISSIONS.map(p => p.group))];
    const hasChanges =
        draftRole !== worker.c2sRole ||
        JSON.stringify([...draftPerms].sort()) !== JSON.stringify([...worker.permissions].sort());

    function togglePerm(key: string) {
        setDraftPerms(prev =>
            prev.includes(key) ? prev.filter(k => k !== key) : [...prev, key]
        );
    }

    function toggleTemplateSelection(rtId: string) {
        const newSelected = selectedTemplates.includes(rtId)
            ? selectedTemplates.filter(id => id !== rtId)
            : [...selectedTemplates, rtId];
        setSelectedTemplates(newSelected);
        // Merge permissions from all selected templates
        const mergedPerms = [...new Set(
            ROLE_TEMPLATES
                .filter(rt => newSelected.includes(rt.id))
                .flatMap(rt => rt.permissions)
        )];
        setDraftPerms(mergedPerms);
    }

    function handleSave() {
        if (!hasChanges) return;
        confirmAction({
            title: 'Save Worker Changes?',
            description: `Apply the updated role and permission settings for ${worker.name}?`,
            confirmLabel: 'Save Changes',
            onConfirm: () => {
                const updated: AdminWorker = {
                    ...worker,
                    c2sRole: draftRole,
                    permissions: draftPerms,
                };
                onSave(updated);
                setSaved(true);
                setTimeout(() => { setSaved(false); }, 1800);
            },
        });
    }

    function handleRoleSelect(role: AdminWorker['c2sRole']) {
        setDraftRole(role);
        // Auto-apply the matching role template permissions
        const match = ROLE_TEMPLATES.find(rt =>
            rt.name.toLowerCase().replace(' ', '_') === role ||
            (role === 'ministry_head' && rt.name === 'Ministry Head') ||
            (role === 'cluster_head' && rt.name === 'Cluster Head') ||
            (role === 'c2s_coordinator' && rt.name === 'C2S Coordinator') ||
            (role === 'mentor' && rt.name === 'Mentor')
        );
        if (match) {
            setDraftPerms([...match.permissions]);
            setSelectedTemplates([match.id]);
        } else {
            setSelectedTemplates([]);
        }
        setEditingRole(false);
    }

    const ALL_ROLES: { value: AdminWorker['c2sRole']; label: string; color: string }[] = [
        { value: 'c2s_coordinator', label: 'Coor', color: '#D97706' },
        { value: 'mentor', label: 'Worker', color: '#0284C7' },
    ];

    return (
        <>
            <div className="fixed inset-0 z-[9999] bg-black/55 backdrop-blur-[2px]" onClick={onClose} />
            <div className="fixed top-0 right-0 bottom-0 z-[10000] w-[500px] max-w-full bg-white dark:bg-[#1A2026] border-l border-[#E2E8E5] dark:border-[#2A323D] shadow-2xl flex flex-col overflow-hidden">

                <SideDrawerHeader
                    leading={
                        <div className="w-11 h-11 rounded-full bg-white/16 border border-white/25 flex items-center justify-center text-white text-sm font-black">
                            {worker.initials}
                        </div>
                    }
                    title={worker.name}
                    subtitle={worker.email}
                    onClose={onClose}
                />

                {/* Tab switcher */}
                <div className="flex border-b border-[#E2E8E5] dark:border-[#2A323D] bg-[#F8FAFC] dark:bg-[#151A20] shrink-0">
                    {(['info', 'permissions'] as const).map(t => (
                        <button key={t} onClick={() => setActiveTab(t)}
                            className={`flex-1 py-3 text-sm font-semibold transition-colors cursor-pointer ${activeTab === t
                                ? 'text-[#0284C7] dark:text-[#38BDF8] border-b-2 border-[#0284C7] dark:border-[#38BDF8] bg-white dark:bg-[#1A2026]'
                                : 'text-[#64748B] dark:text-[#9BA7B4] hover:text-[#181F26] dark:hover:text-[#E6EDF3]'
                                }`}>
                            {t === 'info' ? 'Worker Info' : 'Manage Permissions'}
                        </button>
                    ))}
                </div>

                {/* Body */}
                <div className="flex-1 overflow-y-auto px-6 py-5">

                    {/* ── Worker Info Tab ── */}
                    {activeTab === 'info' && (
                        <div className="flex flex-col gap-5">

                            {/* Status badges row */}
                            <div className="flex items-center gap-2 flex-wrap">
                                {draftRole && (
                                    <span className="text-[11px] font-bold px-3 py-1 rounded-full text-white" style={{ background: ROLE_COLOR[draftRole] ?? '#D97706' }}>
                                        {ROLE_LABEL[draftRole]}
                                    </span>
                                )}
                                <span className={`text-[11px] font-bold px-3 py-1 rounded-full text-white ${worker.status === 'Active' ? 'bg-[#16a34a]' : 'bg-gray-400'}`}>
                                    {worker.status}
                                </span>
                                <span className={`text-[11px] font-bold px-3 py-1 rounded-full text-white ${worker.workerIdStatus === 'Approved' ? 'bg-[#1971c2]' : worker.workerIdStatus === 'Pending' ? 'bg-[#e67700]' : 'bg-gray-400'}`}>
                                    Worker ID: {worker.workerIdStatus}
                                </span>
                                {hasChanges && (
                                    <span className="text-[10px] font-bold px-2.5 py-1 rounded-full bg-[#e67700] text-white">Unsaved changes</span>
                                )}
                            </div>

                            {/* Static details */}
                            <section className="rounded-xl border border-gray-100 overflow-hidden" style={{ background: 'var(--bg-subtle)' }}>
                                <p className="text-[9px] font-semibold text-gray-400 uppercase tracking-widest px-4 pt-3 pb-2">Details</p>
                                <div className="divide-y divide-gray-100">
                                    <div className="flex items-center justify-between gap-3 px-4 py-2.5">
                                        <span className="text-xs text-gray-500">Worker ID</span>
                                        <span className="text-xs font-bold text-[#181F26] dark:text-[#E6EDF3] tabular-nums">{worker.workerId}</span>
                                    </div>
                                    <div className="flex items-center justify-between gap-3 px-4 py-2.5">
                                        <span className="text-xs text-gray-500">Worker Since (ID Issued)</span>
                                        <WorkerSinceValue createdAt={worker.workerIdCreatedAt} className="text-xs justify-end" />
                                    </div>
                                    {[
                                        { label: 'Phone', value: worker.phone },
                                        { label: 'Department', value: getDepartmentOfWorker(worker) },
                                        { label: 'Cluster/Unit', value: worker.cluster ?? worker.ministry ?? '—' },
                                    ].map(r => (
                                        <div key={r.label} className="flex items-center justify-between px-4 py-2.5">
                                            <span className="text-xs text-gray-500">{r.label}</span>
                                            <span className="text-xs font-medium text-gray-800">{r.value}</span>
                                        </div>
                                    ))}
                                </div>
                            </section>

                            {/* ── Department & Ministry Assignment Section ── */}
                            <section className="rounded-xl border border-gray-100 overflow-hidden">
                                <div className="flex items-center justify-between px-4 py-3" style={{ background: 'var(--bg-subtle)' }}>
                                    <div>
                                        <p className="text-xs font-bold text-gray-700 uppercase tracking-widest">Department & Ministry</p>
                                        <p className="text-[10px] text-gray-400 mt-0.5">Organizational unit and ministry scope</p>
                                    </div>
                                    {onOpenTransfer && (
                                        <button
                                            type="button"
                                            onClick={() => onOpenTransfer(worker)}
                                            className="text-[11px] font-bold px-3.5 py-1.5 rounded-xl bg-[#0284C7] text-white hover:bg-[#0369A1] focus:outline-none focus:ring-4 focus:ring-[#0284C7]/25 transition-all flex items-center gap-1.5 shadow-2xs cursor-pointer"
                                        >
                                            <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="currentColor">
                                                <path d="M6.99 11L3 15l3.99 4v-3H14v-2H6.99v-3zM21 9l-3.99-4v3H10v2h7.01v3L21 9z" />
                                            </svg>
                                            Transfer Dept
                                        </button>
                                    )}
                                </div>
                                <div className="p-4 flex items-center justify-between bg-white">
                                    <div className="flex items-center gap-3">
                                        <div className="w-9 h-9 rounded-xl bg-[#FEF3C7] text-[#D97706] flex items-center justify-center font-bold text-sm shrink-0">
                                            🏢
                                        </div>
                                        <div>
                                            <div className="flex items-center gap-2">
                                                <p className="text-xs font-bold text-gray-900">{getDepartmentOfWorker(worker)}</p>
                                                <span className="text-[9px] font-bold px-2 py-0.5 rounded-full bg-[#E0F2FE] text-[#0369A1] border border-[#BAE6FD]">
                                                    Active Assignment
                                                </span>
                                            </div>
                                            <p className="text-[11px] text-gray-500 mt-0.5">{worker.cluster || worker.ministry || 'General Cluster'}</p>
                                        </div>
                                    </div>
                                </div>
                            </section>

                            {/* ── Edit C2S Role ── */}
                            <section className="rounded-xl border border-gray-100 overflow-hidden">
                                <div className="flex items-center justify-between px-4 py-3" style={{ background: 'var(--bg-subtle)' }}>
                                    <p className="text-xs font-bold text-gray-700 uppercase tracking-widest">C2S Role</p>
                                    <button
                                        type="button"
                                        onClick={() => setEditingRole(!editingRole)}
                                        className={`text-[11px] font-bold px-3 py-1 rounded-full transition-colors cursor-pointer ${editingRole
                                            ? 'bg-gray-200 text-gray-700 dark:bg-[#2A323D] dark:text-[#E6EDF3]'
                                            : 'bg-[rgba(2,132,199,0.10)] text-[#0284C7] hover:bg-[rgba(2,132,199,0.16)] dark:bg-[rgba(56,189,248,0.16)] dark:text-[#38BDF8]'
                                            }`}>
                                        {editingRole ? 'Cancel' : 'Edit Role'}
                                    </button>
                                </div>

                                {!editingRole ? (
                                    /* Read-only role display */
                                    <div className="px-4 py-3 flex items-center gap-3">
                                        {draftRole ? (
                                            <>
                                                <div className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0" style={{ background: (ROLE_COLOR[draftRole] ?? '#D97706') + '18' }}>
                                                    <svg width="14" height="14" viewBox="0 0 24 24" fill={ROLE_COLOR[draftRole] ?? '#D97706'}><path d="M12 1L3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-9-4z" /></svg>
                                                </div>
                                                <div>
                                                    <p className="text-sm font-bold text-gray-900">{ROLE_LABEL[draftRole]}</p>
                                                    <p className="text-[10px] text-gray-400 mt-0.5">
                                                        {draftPerms.length} permission{draftPerms.length !== 1 ? 's' : ''} assigned
                                                    </p>
                                                </div>
                                            </>
                                        ) : (
                                            <p className="text-sm text-gray-400 italic">No C2S role assigned</p>
                                        )}
                                    </div>
                                ) : (
                                    /* Role picker */
                                    <div className="p-3 flex flex-col gap-2">
                                        <p className="text-[10px] text-gray-400 mb-1">
                                            Selecting a role will auto-apply its default permissions. You can fine-tune them in the Permissions tab.
                                        </p>
                                        {ALL_ROLES.map(r => (
                                            <button
                                                key={r.value}
                                                type="button"
                                                onClick={() => handleRoleSelect(r.value)}
                                                className={`flex items-center gap-3 p-3 rounded-xl border-2 text-left transition-colors cursor-pointer ${draftRole === r.value ? 'border-[#0284C7] bg-[rgba(2,132,199,0.08)] dark:border-[#38BDF8] dark:bg-[rgba(56,189,248,0.14)]' : 'border-gray-100 bg-white dark:bg-[#1A2026] hover:border-gray-200'}`}>
                                                <div className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0" style={{ background: r.color + '18' }}>
                                                    <svg width="14" height="14" viewBox="0 0 24 24" fill={r.color}><path d="M12 1L3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-9-4z" /></svg>
                                                </div>
                                                <div className="flex-1">
                                                    <p className="text-sm font-bold text-gray-900">{r.label}</p>
                                                    <p className="text-[10px] text-gray-400 mt-0.5">
                                                        {ROLE_TEMPLATES.find(t =>
                                                            t.name === r.label ||
                                                            (r.value === 'c2s_coordinator' && t.name === 'C2S Coordinator')
                                                        )?.permissions.length ?? 0} default permissions
                                                    </p>
                                                </div>
                                                {draftRole === r.value && (
                                                    <svg className="w-4 h-4 text-[#0284C7] dark:text-[#38BDF8] shrink-0" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z" /></svg>
                                                )}
                                            </button>
                                        ))}
                                        <button
                                            type="button"
                                            onClick={() => handleRoleSelect(undefined)}
                                            className={`flex items-center gap-3 p-3 rounded-xl border-2 text-left transition-colors cursor-pointer ${draftRole === undefined ? 'border-[#0284C7] bg-[rgba(2,132,199,0.08)] dark:border-[#38BDF8] dark:bg-[rgba(56,189,248,0.14)]' : 'border-gray-100 bg-white dark:bg-[#1A2026] hover:border-gray-200'}`}>
                                            <div className="w-8 h-8 rounded-xl bg-gray-100 flex items-center justify-center shrink-0">
                                                <svg width="14" height="14" viewBox="0 0 24 24" fill="#9ca3af"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm5 11H7v-2h10v2z" /></svg>
                                            </div>
                                            <p className="text-sm font-semibold text-gray-500">Remove Role</p>
                                        </button>
                                    </div>
                                )}
                            </section>

                            {/* ── Read-only Account Status Indicator ── */}
                            <section className="rounded-xl border border-gray-100 overflow-hidden">
                                <div className="px-4 py-3" style={{ background: 'var(--bg-subtle)' }}>
                                    <p className="text-xs font-bold text-gray-700 uppercase tracking-widest">Account Status</p>
                                </div>
                                <div className="px-4 py-3 flex items-center justify-between gap-3">
                                    <div>
                                        <p className="text-sm font-semibold text-gray-900">
                                            {worker.status === 'Active' ? 'Worker is Active' : 'Worker is Inactive'}
                                        </p>
                                        <p className="text-[11px] text-gray-400 mt-0.5">
                                            {worker.status === 'Active'
                                                ? 'Can log in and access C2S features based on assigned role & permissions'
                                                : 'Account status is managed centrally'}
                                        </p>
                                    </div>
                                    <span
                                        data-pill="true"
                                        className={`shrink-0 text-[11px] font-semibold px-2.5 py-1 rounded-full border ${worker.status === 'Active'
                                            ? 'bg-[#DCFCE7] text-[#15803D] border-[#BBF7D0]'
                                            : 'bg-gray-100 text-gray-600 border-gray-200'}`}
                                    >
                                        {worker.status}
                                    </span>
                                </div>
                            </section>
                        </div>
                    )}

                    {/* ── Permissions Tab ── */}
                    {activeTab === 'permissions' && (
                        <div className="flex flex-col gap-5">
                            {/* Apply template strip */}
                            <div className="rounded-xl border border-gray-100 overflow-hidden">
                                <button
                                    type="button"
                                    onClick={() => setApplyingTemplate(!applyingTemplate)}
                                    className="w-full flex items-center justify-between px-4 py-3 hover:bg-gray-100 transition-colors cursor-pointer" style={{ background: 'var(--bg-subtle)' }}>
                                    <div className="flex items-center gap-2">
                                        <svg className="w-4 h-4 text-[#0284C7] dark:text-[#38BDF8]" viewBox="0 0 24 24" fill="currentColor"><path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-7 14l-5-5 1.41-1.41L12 14.17l7.59-7.59L21 8l-9 9z" /></svg>
                                        <p className="text-xs font-bold text-gray-700">Apply Role Template</p>
                                    </div>
                                    <svg className={`w-4 h-4 text-gray-400 transition-transform ${applyingTemplate ? 'rotate-180' : ''}`} viewBox="0 0 24 24" fill="currentColor"><path d="M7 10l5 5 5-5z" /></svg>
                                </button>
                                {applyingTemplate && (
                                    <div className="p-3 flex flex-col gap-2 border-t border-gray-100">
                                        <p className="text-[10px] text-gray-400 mb-1 px-1">Select roles to apply — permissions from all checked roles will be merged.</p>
                                        {ROLE_TEMPLATES.map(rt => {
                                            const checked = selectedTemplates.includes(rt.id);
                                            return (
                                                <button key={rt.id} type="button" onClick={() => toggleTemplateSelection(rt.id)}
                                                    className={`flex items-center justify-between px-3 py-2.5 rounded-xl border transition-colors text-left cursor-pointer ${checked ? 'border-[#0284C7]/40 bg-[rgba(2,132,199,0.08)] dark:border-[#38BDF8]/50 dark:bg-[rgba(56,189,248,0.14)]' : 'border-gray-100 hover:border-[#0284C7]/30 hover:bg-[rgba(2,132,199,0.05)]'}`}>
                                                    <div className="flex items-center gap-2.5">
                                                        {/* Checkbox indicator */}
                                                        <div className={`w-4 h-4 rounded flex items-center justify-center shrink-0 border transition-colors ${checked ? 'bg-[#0284C7] border-[#0284C7]' : 'border-gray-300 bg-white'}`}>
                                                            {checked && <svg className="w-2.5 h-2.5 text-white" viewBox="0 0 24 24" fill="currentColor"><path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z" /></svg>}
                                                        </div>
                                                        <div className="w-6 h-6 rounded-lg flex items-center justify-center shrink-0" style={{ background: rt.color + '18' }}>
                                                            <svg width="12" height="12" viewBox="0 0 24 24" fill={rt.color}><path d="M12 1L3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-9-4z" /></svg>
                                                        </div>
                                                        <span className="text-xs font-semibold text-gray-800">{rt.name}</span>
                                                    </div>
                                                    <span className="text-[10px] text-gray-400">{rt.permissions.length} perms</span>
                                                </button>
                                            );
                                        })}
                                    </div>
                                )}
                            </div>

                            <p className="text-xs text-gray-500 -mt-1">
                                <span className="font-semibold text-gray-800">{draftPerms.length}</span> of {C2S_PERMISSIONS.length} permissions enabled for {worker.name}.
                            </p>

                            {/* Permission groups */}
                            {permGroups.map(group => {
                                const perms = C2S_PERMISSIONS.filter(p => p.group === group);
                                const enabledCount = perms.filter(p => draftPerms.includes(p.key)).length;
                                const allEnabled = enabledCount === perms.length;
                                return (
                                    <div key={group}>
                                        {/* Group header with select-all */}
                                        <div className="flex items-center justify-between mb-2">
                                            <p className="text-xs font-bold text-gray-700 uppercase tracking-widest">{group}</p>
                                            <div className="flex items-center gap-2">
                                                <span className="text-[10px] text-gray-400">{enabledCount}/{perms.length}</span>
                                                <button
                                                    onClick={() => {
                                                        if (allEnabled) {
                                                            setDraftPerms(prev => prev.filter(k => !perms.find(p => p.key === k)));
                                                        } else {
                                                            setDraftPerms(prev => [...new Set([...prev, ...perms.map(p => p.key)])]);
                                                        }
                                                    }}
                                                    className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full transition-colors cursor-pointer ${allEnabled ? 'bg-[rgba(2,132,199,0.12)] text-[#0284C7] hover:bg-[rgba(2,132,199,0.18)] dark:bg-[rgba(56,189,248,0.18)] dark:text-[#38BDF8]' : 'bg-[#f3f4f6] text-gray-500 hover:bg-gray-200 dark:bg-[#222933] dark:text-[#9BA7B4]'}`}>
                                                    {allEnabled ? 'Deselect all' : 'Select all'}
                                                </button>
                                            </div>
                                        </div>
                                        <div className="flex flex-col gap-1.5">
                                            {perms.map(p => {
                                                const enabled = draftPerms.includes(p.key);
                                                return (
                                                    <button
                                                        key={p.key}
                                                        type="button"
                                                        onClick={() => togglePerm(p.key)}
                                                        className={`flex items-start gap-3 p-3 rounded-xl border text-left transition-all cursor-pointer ${enabled ? 'border-[#0284C7]/35 bg-[rgba(2,132,199,0.07)] dark:border-[#38BDF8]/45 dark:bg-[rgba(56,189,248,0.14)]' : 'border-gray-100 bg-white dark:bg-[#1A2026] hover:border-gray-200'}`}>
                                                        <div className={`w-4 h-4 rounded flex items-center justify-center shrink-0 mt-0.5 border transition-colors ${enabled ? 'bg-[#0284C7] border-[#0284C7]' : 'border-gray-300 bg-white'}`}>
                                                            {enabled && <svg className="w-2.5 h-2.5 text-white" viewBox="0 0 24 24" fill="currentColor"><path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z" /></svg>}
                                                        </div>
                                                        <div className="flex-1 min-w-0">
                                                            <p className={`text-[11px] font-mono font-semibold ${enabled ? 'text-[#0284C7] dark:text-[#38BDF8]' : 'text-gray-600 dark:text-[#9BA7B4]'}`}>{p.label}</p>
                                                            <p className="text-[10px] text-gray-400 mt-0.5">{p.description}</p>
                                                        </div>
                                                    </button>
                                                );
                                            })}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>

                {/* Footer */}
                <div className="px-6 py-4 border-t border-[#E2E8E5] dark:border-[#2A323D] bg-[#F8FAFC] dark:bg-[#151A20] flex gap-3 shrink-0">
                    <button
                        type="button"
                        onClick={onClose}
                        className="flex-1 text-sm font-semibold text-[#181F26] dark:text-[#E6EDF3] bg-white dark:bg-[#1F262E] border border-[#E2E8E5] dark:border-[#2A323D] py-2.5 rounded-xl hover:bg-slate-50 dark:hover:bg-[#27303A] transition-colors cursor-pointer">
                        Cancel
                    </button>
                    <button
                        type="button"
                        disabled={!hasChanges}
                        onClick={handleSave}
                        className={`flex-1 text-sm font-semibold text-white py-2.5 rounded-xl transition-colors ${saved ? 'bg-[#15803D] hover:bg-[#166534]' : 'bg-[#0284C7] hover:bg-[#0369A1]'} ${!hasChanges ? 'opacity-45 cursor-not-allowed' : 'cursor-pointer'}`}>
                        {saved ? '✓ Saved!' : 'Save Changes'}
                    </button>
                </div>
            </div>
        </>
    );
}

// ─── Shared C2S Home Applications State ───────────────────────────────────────
type HomeGroupStatus = 'Pending' | 'Approved' | 'Recommended' | 'Rejected';

interface AdminHomeGroup {
    id: string;
    name: string;
    barangay: string;
    schedule: string;
    potential: number;
    coordinator: string;
    submitted: string;
    status: HomeGroupStatus;
}

const INITIAL_HOME_GROUPS: AdminHomeGroup[] = [
    { id: 'hg1', name: 'Santos Family Home', barangay: 'Burol', schedule: 'Wed 7:00 PM', potential: 6, coordinator: 'Rosa Castillo', submitted: 'Aug 10, 2026', status: 'Pending' },
    { id: 'hg2', name: 'Villanueva Home Group', barangay: 'Paliparan III', schedule: 'Sat 4:00 PM', potential: 5, coordinator: 'Ben Macaraeg', submitted: 'Aug 11, 2026', status: 'Pending' },
    { id: 'hg3', name: 'Reyes Household', barangay: 'Sampaloc I', schedule: 'Fri 7:00 PM', potential: 4, coordinator: 'Sofia Aguila', submitted: 'Aug 9, 2026', status: 'Recommended' },
    { id: 'hg4', name: 'Cruz Home Fellowship', barangay: 'Langkaan I', schedule: 'Thu 7:00 PM', potential: 7, coordinator: 'Patricia Bautista', submitted: 'Aug 7, 2026', status: 'Approved' },
    { id: 'hg5', name: 'Aquino Family Circle', barangay: 'Salitran III', schedule: 'Sun 4:00 PM', potential: 3, coordinator: 'Ferdinand Ramos', submitted: 'Aug 13, 2026', status: 'Pending' },
    { id: 'hg6', name: 'Dela Cruz Gatherings', barangay: 'San Agustin I', schedule: 'Tue 7:00 PM', potential: 5, coordinator: 'Maricel Santos', submitted: 'Aug 6, 2026', status: 'Approved' },
];

// ─── ADMIN DASHBOARD OVERVIEW ────────────────────────────────────────────────
function DashboardTab({
    homeGroups,
    onUpdateHomeGroupStatus,
    onOpenHomeGroupsTab,
}: {
    homeGroups: AdminHomeGroup[];
    onUpdateHomeGroupStatus: (id: string, status: 'Approved' | 'Rejected') => void;
    onOpenHomeGroupsTab: () => void;
}) {
    const { confirmAction } = useConfirm();
    const [reviewingApp, setReviewingApp] = useState<AdminHomeGroup | null>(null);

    /* ── data ── */
    const totalActive = MH_ACTIVE_MENTEES_LIST.length;
    const totalGroups = COORD_GROUPS.length;
    const communityBased = COORD_GROUPS.filter(g => g.type === 'Community-based').length;
    const churchBased = COORD_GROUPS.filter(g => g.type === 'Church-based').length;
    const onlineGroups = Math.round(totalGroups * 0.35);
    const faceToFace = totalGroups - onlineGroups;

    const safePct = (n: number, d: number) =>
        d > 0 ? `${Math.round((n / d) * 100)}%` : '—';

    const communityMentees = totalGroups > 0
        ? Math.round(totalActive * (communityBased / totalGroups)) : 0;
    const churchMentees = totalActive - communityMentees;
    const f2fMentees = Math.round(totalActive * (faceToFace / Math.max(totalGroups, 1)));
    const onlineMentees = totalActive - f2fMentees;

    const totalHomeGroups = homeGroups.length;
    const pendingApps = homeGroups.filter(h => h.status === 'Pending');
    const pendingCount = pendingApps.length;
    const approvedCount = homeGroups.filter(h => h.status === 'Approved').length;
    const recommendedCount = homeGroups.filter(h => h.status === 'Recommended').length;

    // ── Department donut data — from ORG_MINISTRIES ──────────────────────────
    const DEPT_COLORS: Record<string, string> = {
        'Worship': '#1e3a6e',
        'Outreach': '#e8952a',
        'Relationship': '#b22222',
        'Discipleship': '#2d7a2d',
        'Administration': '#1a1a1a',
    };

    const donutData = ORG_MINISTRIES.map(m => ({
        name: m.name.replace(' Ministry', ''),
        value: m.totalWorkers,   // use workers so all 5 depts show (Admin has 0 mentees)
        workers: m.totalWorkers,
        mentors: m.totalMentors,
        color: DEPT_COLORS[m.name.replace(' Ministry', '')] ?? '#9ca3af',
    }));

    const totalMentees = donutData.reduce((s, d) => s + d.value, 0);
    const totalWorkers = donutData.reduce((s, d) => s + d.workers, 0);
    const totalMentors = donutData.reduce((s, d) => s + d.mentors, 0);

    /* external label with leader line — matches reference image */
    const RADIAN = Math.PI / 180;
    function OuterLabel({
        cx, cy, midAngle, outerRadius, percent,
    }: {
        cx: number; cy: number; midAngle: number;
        outerRadius: number; percent: number; name: string;
    }) {
        if (percent < 0.03) return null;
        const sin = Math.sin(-midAngle * RADIAN);
        const cos = Math.cos(-midAngle * RADIAN);
        const sx = cx + (outerRadius + 6) * cos;
        const sy = cy + (outerRadius + 6) * sin;
        const mx = cx + (outerRadius + 26) * cos;
        const my = cy + (outerRadius + 26) * sin;
        const ex = mx + (cos >= 0 ? 14 : -14);
        const ey = my;
        const anchor = cos >= 0 ? 'start' : 'end';
        return (
            <g>
                <path d={`M${sx},${sy}L${mx},${my}L${ex},${ey}`}
                    stroke="#c8cdd6" fill="none" strokeWidth={1} />
                <circle cx={ex} cy={ey} r={2} fill="#c8cdd6" />
                <text x={ex + (cos >= 0 ? 5 : -5)} y={ey}
                    textAnchor={anchor} dominantBaseline="central"
                    fontSize={11} fill="#6b7280" fontWeight="500">
                    {`${(percent * 100).toFixed(0)}%`}
                </text>
            </g>
        );
    }


    return (
        <div className="flex flex-col gap-4">

            {/* ── Welcome Banner ─────────────────────────────────────────── */}
            <DashboardWelcomeBanner fallbackRole="admin" className="!mb-0" />

            {/* ── SECTION 1 · Summary Cards ──────────────────────────────── */}
            <div className="c2s-kpi-shell">
                <div className="c2s-kpi-grid">
                    {([
                        {
                            label: 'Total Active Mentees', value: totalActive,
                            sub: 'Church-wide C2S mentees',
                            color: '#D97706', bg: '#FEF3C7',
                            icon: 'M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5c-1.66 0-3 1.34-3 3s1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5C6.34 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.97 1.97 3.45V19h6v-2.5c0-2.33-4.67-3.5-7-3.5z',
                        },
                        {
                            label: 'Total C2S Groups', value: totalGroups,
                            sub: 'Church & community based',
                            color: '#e67700', bg: '#fff3e0',
                            icon: 'M4 6H2v14c0 1.1.9 2 2 2h14v-2H4V6zm16-4H8c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm0 14H8V4h12v12z',
                        },
                        {
                            label: 'C2S Home Groups', value: totalHomeGroups,
                            sub: `${approvedCount} approved · ${recommendedCount} recommended`,
                            color: '#0284C7', bg: '#FEF3C7',
                            icon: 'M12 3L1 9l11 6 9-4.91V17h2V9L12 3zM5 13.18v4L12 21l7-3.82v-4L12 17l-7-3.82z',
                        },
                        {
                            label: 'Pending Applications', value: pendingCount,
                            sub: 'C2S Home awaiting review',
                            color: pendingCount > 0 ? '#D97706' : '#0284C7',
                            bg: '#FEF3C7',
                            icon: pendingCount > 0
                                ? 'M1 21h22L12 2 1 21zm12-3h-2v-2h2v2zm0-4h-2v-4h2v4z'
                                : 'M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z',
                        },
                    ] as const).map(k => (
                        <div key={k.label} className="kpi-card c2s-kpi-card bg-white border border-[#E2E8E5] rounded-2xl">
                            <div className="c2s-kpi-card-top">
                                <p className="c2s-kpi-label">{k.label}</p>
                                <div className="kpi-icon-badge c2s-kpi-badge">
                                    <svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor">
                                        <path d={k.icon} />
                                    </svg>
                                </div>
                            </div>
                            <div className="c2s-kpi-bottom">
                                <p className="kpi-value c2s-kpi-number">{k.value.toLocaleString()}</p>
                                <p className="text-xs text-[#64748B] dark:text-[#9BA7B4] mt-1.5 leading-snug break-words">{k.sub}</p>
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            {/* ── SECTION 2 · C2S Overview ───────────────────────────────── */}
            <div className="bg-white border border-gray-100 rounded-xl"
                style={{ boxShadow: '0 1px 3px rgba(0,0,0,0.06)' }}>

                {/* card header */}
                <div className="px-6 pt-5 pb-4 border-b border-gray-100">
                    <p className="text-sm font-semibold text-gray-900">C2S Overview</p>
                    <p className="text-xs text-gray-400 mt-0.5">Worker and mentor distribution by department.</p>
                </div>

                <div className="px-6 pb-6">

                    {/* ── Centered donut chart ── */}
                    <div className="flex justify-center pt-6 pb-1">
                        <ResponsiveContainer width={360} height={290}>
                            <PieChart>
                                <Pie
                                    data={donutData}
                                    cx="50%" cy="50%"
                                    innerRadius={70} outerRadius={110}
                                    dataKey="value"
                                    labelLine={false}
                                    label={OuterLabel}
                                    strokeWidth={3}
                                    stroke="#fff">
                                    {donutData.map((d, i) => <Cell key={i} fill={d.color} />)}
                                </Pie>
                                <Tooltip contentStyle={TS} formatter={(v: number, n: string) => [v, n]} />
                            </PieChart>
                        </ResponsiveContainer>
                    </div>

                    {/* ── Legend centered below chart ── */}
                    <div className="flex flex-wrap justify-center gap-x-6 gap-y-2 pb-6">
                        {donutData.map(d => (
                            <div key={d.name} className="flex items-center gap-2">
                                <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: d.color }} />
                                <span className="text-xs text-gray-500">{d.name}</span>
                            </div>
                        ))}
                    </div>

                    {/* ── Table 1: Department breakdown ── */}
                    <div className="overflow-x-auto mb-6">
                        <table className="w-full table-auto text-xs">
                            <colgroup>
                                <col className="w-[28%]" />
                                <col className="w-[18%]" />
                                <col className="w-[18%]" />
                                <col className="w-[18%]" />
                                <col className="w-[18%]" />
                            </colgroup>
                            <thead>
                                <tr className="table-header-row">
                                    {['Department', 'Workers', 'Mentors', 'C2S Coordinators', 'Total'].map(h => (
                                        <th key={h} className="text-left text-[12px] font-bold uppercase tracking-wider px-6 py-4">
                                            {h}
                                        </th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody>
                                {donutData.map((d, i) => {
                                    const coordinators = ORG_MINISTRIES[i]?.clusters.length ?? 0;
                                    return (
                                        <tr key={d.name} className="transition-colors">
                                            <td className="px-6 py-4 font-bold text-[#181F26] dark:text-[#E6EDF3] text-left">{d.name}</td>
                                            <td className="px-6 py-4 text-[#64748B] dark:text-[#9BA7B4] text-left tabular-nums">{d.workers.toLocaleString()}</td>
                                            <td className="px-6 py-4 text-[#64748B] dark:text-[#9BA7B4] text-left tabular-nums">{d.mentors.toLocaleString()}</td>
                                            <td className="px-6 py-4 text-[#64748B] dark:text-[#9BA7B4] text-left tabular-nums">{coordinators}</td>
                                            <td className="px-6 py-4 text-[#64748B] dark:text-[#9BA7B4] text-left tabular-nums">{(d.workers + d.mentors + coordinators).toLocaleString()}</td>
                                        </tr>
                                    );
                                })}
                                <tr className="table-total-row">
                                    <td className="px-6 py-4 font-bold text-[#181F26] dark:text-[#E6EDF3] text-left">Total</td>
                                    <td className="px-6 py-4 font-bold text-[#181F26] dark:text-[#E6EDF3] text-left tabular-nums">{totalWorkers.toLocaleString()}</td>
                                    <td className="px-6 py-4 font-bold text-[#181F26] dark:text-[#E6EDF3] text-left tabular-nums">{totalMentors.toLocaleString()}</td>
                                    <td className="px-6 py-4 font-bold text-[#181F26] dark:text-[#E6EDF3] text-left tabular-nums">
                                        {ORG_MINISTRIES.reduce((s, m) => s + m.clusters.length, 0)}
                                    </td>
                                    <td className="px-6 py-4 font-bold text-[#181F26] dark:text-[#E6EDF3] text-left tabular-nums">
                                        {(totalWorkers + totalMentors + ORG_MINISTRIES.reduce((s, m) => s + m.clusters.length, 0)).toLocaleString()}
                                    </td>
                                </tr>
                            </tbody>
                        </table>
                    </div>

                    {/* ── C2S Group Distribution — image-2 layout ── */}
                    <div className="border-t border-gray-100 pt-5">
                        <p className="text-sm font-semibold text-gray-900 mb-0.5">C2S Groups</p>
                        <p className="text-xs text-gray-400 mb-4">Where discipleship groups meet.</p>

                        {/* Stat tiles row — Church-based + Community-based */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-5">
                            {[
                                {
                                    label: 'Church-based', value: churchBased,
                                    sub: 'Meeting in COG Satellite Churches',
                                    color: '#1971c2', bg: '#dbeafe',
                                    icon: 'M12 3L2 12h3v8h6v-5h2v5h6v-8h3L12 3zm0 2.7L19 12v7h-4v-5H9v5H5v-7l7-6.3z',
                                },
                                {
                                    label: 'Community-based', value: communityBased,
                                    sub: 'Meeting in barangays & homes',
                                    color: '#0284C7', bg: '#FEF3C7',
                                    icon: 'M12 3L1 9l11 6 9-4.91V17h2V9L12 3zM5 13.18v4L12 21l7-3.82v-4L12 17l-7-3.82z',
                                },
                            ].map(t => (
                                <div key={t.label}
                                    className="flex items-start sm:items-center gap-3.5 rounded-xl border border-gray-100 dark:border-[#334155] dark:!bg-[#1E293B] p-4 min-w-0"
                                    style={{ background: t.bg + '55' }}>
                                    <div className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0 dark:!bg-[#162032]"
                                        style={{ background: t.bg }}>
                                        <svg width="20" height="20" viewBox="0 0 24 24" fill={t.color}>
                                            <path d={t.icon} />
                                        </svg>
                                    </div>
                                    <div className="min-w-0 flex-1">
                                        <p className="text-xs text-gray-500 mb-0.5 font-medium">{t.label}</p>
                                        <p className="text-2xl sm:text-3xl font-black leading-tight" style={{ color: t.color }}>
                                            {t.value}
                                        </p>
                                        <p className="text-xs text-gray-400 mt-0.5 leading-snug">{t.sub}</p>
                                    </div>
                                </div>
                            ))}
                        </div>

                        {/* Department × Group-type table */}
                        <div className="overflow-x-auto mb-6">
                            <table className="w-full table-auto text-xs">
                                <colgroup>
                                    <col className="w-[31%]" />
                                    <col className="w-[23%]" />
                                    <col className="w-[23%]" />
                                    <col className="w-[23%]" />
                                </colgroup>
                                <thead>
                                    <tr className="table-header-row">
                                        {['Department', 'Church-Based', 'Community-Based', 'Total'].map(h => (
                                            <th key={h} className="text-left text-[12px] font-bold uppercase tracking-wider px-6 py-4">
                                                {h}
                                            </th>
                                        ))}
                                    </tr>
                                </thead>
                                <tbody>
                                    {donutData.map(d => {
                                        const cb = Math.round(d.value * (churchBased / Math.max(totalGroups, 1)));
                                        const cm = d.value - cb;
                                        return (
                                            <tr key={d.name} className="transition-colors">
                                                <td className="px-6 py-4 font-bold text-[#181F26] dark:text-[#E6EDF3] text-left">{d.name}</td>
                                                <td className="px-6 py-4 text-[#64748B] dark:text-[#9BA7B4] text-left tabular-nums">{cb}</td>
                                                <td className="px-6 py-4 text-[#64748B] dark:text-[#9BA7B4] text-left tabular-nums">{cm}</td>
                                                <td className="px-6 py-4 text-[#64748B] dark:text-[#9BA7B4] text-left tabular-nums">{d.value}</td>
                                            </tr>
                                        );
                                    })}
                                    <tr className="table-total-row">
                                        <td className="px-6 py-4 font-bold text-[#181F26] dark:text-[#E6EDF3] text-left">Total</td>
                                        <td className="px-6 py-4 font-bold text-[#181F26] dark:text-[#E6EDF3] text-left tabular-nums">{churchBased}</td>
                                        <td className="px-6 py-4 font-bold text-[#181F26] dark:text-[#E6EDF3] text-left tabular-nums">{communityBased}</td>
                                        <td className="px-6 py-4 font-bold text-[#181F26] dark:text-[#E6EDF3] text-left tabular-nums">{totalGroups}</td>
                                    </tr>
                                </tbody>
                            </table>
                        </div>

                        {/* Meeting mode stat tiles — Face-to-Face + Online */}
                        <p className="text-sm font-semibold text-gray-900 mb-0.5">Meeting Mode</p>
                        <p className="text-xs text-gray-400 mb-4">How mentee sessions are conducted.</p>
                        <div className="grid grid-cols-2 gap-3 mb-5">
                            {[
                                {
                                    label: 'Face-to-Face', value: faceToFace,
                                    sub: 'In-person group sessions',
                                    color: '#D97706', bg: '#FEF3C7',
                                    icon: 'M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5c-1.66 0-3 1.34-3 3s1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5C6.34 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.97 1.97 3.45V19h6v-2.5c0-2.33-4.67-3.5-7-3.5z',
                                },
                                {
                                    label: 'Online', value: onlineGroups,
                                    sub: 'Virtual group sessions',
                                    color: '#D97706', bg: '#FEF3C7',
                                    icon: 'M17 10.5V7c0-.55-.45-1-1-1H4c-.55 0-1 .45-1 1v10c0 .55.45 1 1 1h12c.55 0 1-.45 1-1v-3.5l4 4v-11l-4 4z',
                                },
                            ].map(t => (
                                <div key={t.label}
                                    className="flex items-center gap-3 rounded-xl border border-gray-100 dark:border-[#334155] dark:!bg-[#1E293B] px-4 py-3.5"
                                    style={{ background: t.color + '10' }}>
                                    <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                                        style={{ background: t.color + '20' }}>
                                        <svg width="18" height="18" viewBox="0 0 24 24" fill={t.color}>
                                            <path d={t.icon} />
                                        </svg>
                                    </div>
                                    <div>
                                        <p className="text-[11px] text-gray-500 mb-0.5">{t.label}</p>
                                        <p className="text-2xl font-bold leading-none" style={{ color: t.color }}>
                                            {t.value}
                                        </p>
                                        <p className="text-[10px] text-gray-400 mt-0.5">{t.sub}</p>
                                    </div>
                                </div>
                            ))}
                        </div>

                        {/* Department × Meeting-mode table */}
                        <div className="overflow-x-auto">
                            <table className="w-full table-auto text-xs">
                                <colgroup>
                                    <col className="w-[31%]" />
                                    <col className="w-[23%]" />
                                    <col className="w-[23%]" />
                                    <col className="w-[23%]" />
                                </colgroup>
                                <thead>
                                    <tr className="table-header-row">
                                        {['Department', 'Face-to-Face', 'Online', 'Total'].map(h => (
                                            <th key={h} className="text-left text-[12px] font-bold uppercase tracking-wider px-6 py-4">
                                                {h}
                                            </th>
                                        ))}
                                    </tr>
                                </thead>
                                <tbody>
                                    {donutData.map(d => {
                                        const online = Math.round(d.value * (onlineGroups / Math.max(totalGroups, 1)));
                                        const f2f = d.value - online;
                                        return (
                                            <tr key={d.name} className="transition-colors">
                                                <td className="px-6 py-4 font-bold text-[#181F26] dark:text-[#E6EDF3] text-left">{d.name}</td>
                                                <td className="px-6 py-4 text-[#64748B] dark:text-[#9BA7B4] text-left tabular-nums">{f2f}</td>
                                                <td className="px-6 py-4 text-[#64748B] dark:text-[#9BA7B4] text-left tabular-nums">{online}</td>
                                                <td className="px-6 py-4 text-[#64748B] dark:text-[#9BA7B4] text-left tabular-nums">{d.value}</td>
                                            </tr>
                                        );
                                    })}
                                    <tr className="table-total-row">
                                        <td className="px-6 py-4 font-bold text-[#181F26] dark:text-[#E6EDF3] text-left">Total</td>
                                        <td className="px-6 py-4 font-bold text-[#181F26] dark:text-[#E6EDF3] text-left tabular-nums">{faceToFace}</td>
                                        <td className="px-6 py-4 font-bold text-[#181F26] dark:text-[#E6EDF3] text-left tabular-nums">{onlineGroups}</td>
                                        <td className="px-6 py-4 font-bold text-[#181F26] dark:text-[#E6EDF3] text-left tabular-nums">{totalGroups}</td>
                                    </tr>
                                </tbody>
                            </table>
                        </div>
                    </div>

                </div>
            </div>

            {/* ── SECTION 3 · Pending C2S Home Applications ─────────────── */}
            <div className="bg-white border border-gray-100 rounded-xl"
                style={{ boxShadow: '0 1px 3px rgba(0,0,0,0.06)' }}>

                {/* card header */}
                <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
                    <div>
                        <p className="text-sm font-semibold text-gray-900">Pending C2S Home Applications</p>
                        <p className="text-xs text-gray-400 mt-0.5">Home group applications awaiting admin review.</p>
                    </div>
                    {pendingCount > 0 ? (
                        <span className="shrink-0 ml-4 text-[11px] font-bold px-2.5 py-1 rounded-full bg-[#FEF3C7] text-[#D97706]">
                            {pendingCount} Pending
                        </span>
                    ) : (
                        <span className="shrink-0 ml-4 text-[11px] font-bold px-2.5 py-1 rounded-full bg-[#dcfce7] text-[#166534]">
                            All clear
                        </span>
                    )}
                </div>

                {pendingCount === 0 ? (
                    /* empty state */
                    <div className="flex items-center gap-3 px-6 py-8">
                        <div className="w-8 h-8 rounded-full bg-[#dcfce7] flex items-center justify-center shrink-0">
                            <svg className="w-4 h-4 text-[#0284C7]" viewBox="0 0 24 24" fill="currentColor">
                                <path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z" />
                            </svg>
                        </div>
                        <div>
                            <p className="text-sm font-semibold text-gray-700">No pending applications</p>
                            <p className="text-xs text-gray-400">All C2S Home applications have been reviewed.</p>
                        </div>
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full table-auto text-xs">
                            <colgroup>
                                <col className="w-[24%]" />
                                <col className="w-[15%]" />
                                <col className="w-[20%]" />
                                <col className="w-[17%]" />
                                <col className="w-[16%]" />
                                <col className="w-[8%]" />
                            </colgroup>
                            <thead>
                                <tr className="table-header-row">
                                    {['Home Group', 'Barangay', 'Coordinator', 'Date Submitted', 'Status', 'Action'].map((h, idx, arr) => (
                                        <th key={h}
                                            className={`text-[12px] font-bold uppercase tracking-widest px-6 py-4 ${idx === arr.length - 1 ? 'table-col-center text-center' : 'text-left'}`}>
                                            {h}
                                        </th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody>
                                {pendingApps.map(app => (
                                    <tr key={app.id} className="transition-colors">
                                        <td className="px-6 py-4 font-bold text-[#181F26] dark:text-[#E6EDF3] text-left">{app.name}</td>
                                        <td className="px-6 py-4 text-[#64748B] dark:text-[#9BA7B4] text-left">{app.barangay}</td>
                                        <td className="px-6 py-4 text-[#64748B] dark:text-[#9BA7B4] text-left">{app.coordinator}</td>
                                        <td className="px-6 py-4 text-[#64748B] dark:text-[#9BA7B4] text-left tabular-nums">{app.submitted}</td>
                                        <td className="px-6 py-4 text-left">
                                            <span className="inline-flex items-center justify-center text-[10px] font-semibold px-2.5 py-1 rounded-full bg-[#fef9c3] text-[#92400e]">
                                                Pending
                                            </span>
                                        </td>
                                        <td className="px-6 py-4 table-col-center text-center">
                                            <ActionMenu
                                                ariaLabel={`${app.name} actions`}
                                                items={[
                                                    { label: 'Review', icon: ActionIcons.clipboard, tone: 'positive', onClick: () => setReviewingApp(app) },
                                                ]}
                                            />
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            {/* ── Review C2S Home Application Modal ─────────────────────── */}
            {reviewingApp && (
                <div
                    className="fixed inset-0 z-[10000] bg-black/50 flex items-center justify-center p-4"
                    onClick={() => setReviewingApp(null)}
                >
                    <div
                        className="bg-white rounded-2xl border border-gray-100 shadow-2xl w-full max-w-md overflow-hidden"
                        onClick={e => e.stopPropagation()}
                    >
                        <div className="px-6 py-4 border-b border-gray-100 flex items-start justify-between gap-3">
                            <div>
                                <h3 className="text-base font-bold text-gray-900">{reviewingApp.name}</h3>
                                <p className="text-xs text-gray-500 mt-0.5">C2S Home Application</p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setReviewingApp(null)}
                                className="text-gray-400 hover:text-gray-700 p-1 rounded-lg transition-colors"
                                aria-label="Close review modal"
                            >
                                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor">
                                    <path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z" />
                                </svg>
                            </button>
                        </div>

                        <div className="p-6 space-y-4">
                            <div className="rounded-xl border border-gray-100 overflow-hidden" style={{ background: 'var(--bg-subtle)' }}>
                                <div className="divide-y divide-gray-100">
                                    {[
                                        { label: 'Barangay', value: reviewingApp.barangay },
                                        { label: 'Schedule', value: reviewingApp.schedule },
                                        { label: 'Potential Mentees', value: `${reviewingApp.potential} prospective members` },
                                        { label: 'Coordinator', value: reviewingApp.coordinator },
                                        { label: 'Date Submitted', value: reviewingApp.submitted },
                                    ].map(row => (
                                        <div key={row.label} className="flex items-center justify-between px-4 py-2.5 gap-3">
                                            <span className="text-xs text-gray-500">{row.label}</span>
                                            <span className="text-xs font-semibold text-gray-900 text-right">{row.value}</span>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            <div className="flex items-center justify-between gap-2 pt-1">
                                <button
                                    type="button"
                                    onClick={() => {
                                        setReviewingApp(null);
                                        onOpenHomeGroupsTab();
                                    }}
                                    className="text-xs font-semibold text-[#0284C7] hover:underline"
                                >
                                    Open C2S Home Groups →
                                </button>
                                <div className="flex items-center gap-2">
                                    <button
                                        type="button"
                                        onClick={() => {
                                            const target = reviewingApp;
                                            setReviewingApp(null);
                                            confirmAction({
                                                variant: 'danger',
                                                title: 'Reject Home Group Application?',
                                                description: `Reject "${target.name}" submitted by ${target.coordinator}?`,
                                                confirmLabel: 'Reject',
                                                onConfirm: () => {
                                                    onUpdateHomeGroupStatus(target.id, 'Rejected');
                                                },
                                            });
                                        }}
                                        className="px-3.5 py-2 rounded-xl text-xs font-semibold border border-red-200 text-red-600 hover:bg-red-50 transition-colors"
                                    >
                                        Reject
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            const target = reviewingApp;
                                            setReviewingApp(null);
                                            confirmAction({
                                                title: 'Approve Home Group Application?',
                                                description: `Approve "${target.name}" (${target.barangay}) and list it as an active C2S Home group?`,
                                                confirmLabel: 'Approve',
                                                onConfirm: () => {
                                                    onUpdateHomeGroupStatus(target.id, 'Approved');
                                                },
                                            });
                                        }}
                                        className="px-[1.375rem] py-[0.625rem] rounded-xl text-xs font-bold text-white bg-[#0E5B52] hover:bg-[#09423B] focus:outline-none focus:ring-4 focus:ring-[#0E5B52]/25 transition-colors cursor-pointer"
                                    >
                                        Approve
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}

        </div>
    );
}


const DEPT_ACCENT_COLORS: Record<string, string> = {
    Worship: '#0284C7',
    Outreach: '#D97706',
    Relationship: '#DC2626',
    Discipleship: '#16A34A',
    Administration: '#1B2432',
};

type DeptClusterModalState =
    | { kind: 'dept-head'; ministryId: string; ministryName: string; currentHead: string }
    | { kind: 'add-cluster'; ministryId: string; ministryName: string }
    | { kind: 'cluster-head'; ministryId: string; clusterId: string; clusterName: string; roleLabel: string; currentPerson: string }
    | { kind: 'cluster-coord'; ministryId: string; clusterId: string; clusterName: string; currentPerson: string };

interface DerivedClusterGroup {
    id: string;
    name: string;
    mentorName: string;
    mentorInitials: string;
    schedule: string;
    location: string;
    members: number;
    capacity: number;
    status: 'Open' | 'Full' | 'Closed';
}

function getClusterGroupsForView(
    cluster: OrgCluster,
    mentors: AdminWorker[]
): DerivedClusterGroup[] {
    if (cluster.groupCount === 0) return [];
    const matchedCoord = COORD_GROUPS.filter(
        (g) =>
            g.name.toLowerCase().includes(cluster.name.toLowerCase()) ||
            mentors.some((m) => m.name.toLowerCase() === g.mentor.toLowerCase())
    );
    if (matchedCoord.length > 0) {
        return matchedCoord.map((g) => ({
            id: g.id,
            name: g.name,
            mentorName: g.mentor,
            mentorInitials: g.mentorInitials,
            schedule: g.schedule,
            location: g.satellite ? `${g.barangay} · ${g.satellite}` : g.barangay,
            members: g.members,
            capacity: g.capacity,
            status: g.status,
        }));
    }

    const schedules = [
        'Friday · 7:00 PM',
        'Saturday · 4:00 PM',
        'Wednesday · 7:00 PM',
        'Sunday · 1:30 PM',
        'Thursday · 7:00 PM',
    ];
    const hubs = [
        'Main Campus',
        'Burol Main Hub',
        'Salitran III',
        'Paliparan III',
        'San Agustin I',
    ];
    const count = Math.min(cluster.groupCount, 5);
    return Array.from({ length: count }, (_, idx) => {
        const mentor = mentors[idx % Math.max(mentors.length, 1)];
        const mentorName = mentor?.name ?? cluster.clusterHead;
        const mentorInitials = mentor?.initials ?? cluster.clusterHeadInitials;
        const capacity = 10;
        const rawMembers = Math.max(1, Math.round(cluster.menteeCount / Math.max(cluster.groupCount, 1)));
        const members = Math.min(capacity, idx === 0 ? Math.min(capacity, rawMembers + 1) : rawMembers);
        return {
            id: `${cluster.id}-grp-${idx + 1}`,
            name: `${cluster.name} Group ${idx + 1}`,
            mentorName,
            mentorInitials,
            schedule: schedules[idx % schedules.length],
            location: hubs[idx % hubs.length],
            members,
            capacity,
            status: members >= capacity ? 'Full' : 'Open',
        };
    });
}

function OrgStructureTab({
    workers = ADMIN_WORKERS,
    onTransferWorker,
    onNavigate,
    onNotifyAction,
}: {
    workers?: AdminWorker[];
    onTransferWorker?: (worker: AdminWorker) => void;
    onNavigate?: (nav: AdminNav) => void;
    onNotifyAction?: (title: string, desc: string, auditAction?: string, auditTarget?: string) => void;
}) {
    const [ministries, setMinistries] = useState<OrgMinistry[]>(() => ORG_MINISTRIES);
    const [expandedMinistries, setExpandedMinistries] = useState<Set<string>>(() => new Set());
    const [expandedCluster, setExpandedCluster] = useState<string | null>(null);
    const [searchQuery, setSearchQuery] = useState('');
    const [modalState, setModalState] = useState<DeptClusterModalState | null>(null);
    const [drawerCluster, setDrawerCluster] = useState<{
        ministryName: string;
        deptColor: string;
        unitHeadLabel: string;
        cluster: OrgCluster;
    } | null>(null);

    // Modal form state
    const [draftPerson, setDraftPerson] = useState('');
    const [newClusterName, setNewClusterName] = useState('');
    const [newClusterHead, setNewClusterHead] = useState('');
    const [newClusterCoord, setNewClusterCoord] = useState('');

    const q = searchQuery.trim().toLowerCase();

    function toggleMinistry(id: string) {
        setExpandedMinistries((prev) => {
            const next = new Set(prev);
            if (next.has(id)) next.delete(id);
            else next.add(id);
            return next;
        });
    }

    function openDeptHeadModal(ministry: OrgMinistry, deptName: string) {
        setDraftPerson(ministry.head);
        setModalState({
            kind: 'dept-head',
            ministryId: ministry.id,
            ministryName: deptName,
            currentHead: ministry.head,
        });
    }

    function openAddClusterModal(ministry: OrgMinistry, deptName: string) {
        setNewClusterName('');
        setNewClusterHead('');
        setNewClusterCoord('');
        setModalState({
            kind: 'add-cluster',
            ministryId: ministry.id,
            ministryName: deptName,
        });
    }

    function openClusterLeaderModal(
        kind: 'cluster-head' | 'cluster-coord',
        ministryId: string,
        cluster: OrgCluster,
        roleLabel: string
    ) {
        setDraftPerson(kind === 'cluster-head' ? cluster.clusterHead : cluster.coordinator);
        setModalState(
            kind === 'cluster-head'
                ? { kind, ministryId, clusterId: cluster.id, clusterName: cluster.name, roleLabel, currentPerson: cluster.clusterHead }
                : { kind, ministryId, clusterId: cluster.id, clusterName: cluster.name, currentPerson: cluster.coordinator }
        );
    }

    function handleExportMinistry(ministry: OrgMinistry, deptName: string) {
        exportToCsv(
            `c2s-${deptName.toLowerCase()}-roster.csv`,
            ['Department', 'Department Head', 'Cluster / Ministry', 'Head', 'C2S Coordinator', 'Mentors', 'Mentees', 'Groups'],
            ministry.clusters.map((c) => [
                deptName,
                ministry.head,
                c.name,
                c.clusterHead,
                c.coordinator,
                c.mentorCount,
                c.menteeCount,
                c.groupCount,
            ])
        );
        onNotifyAction?.(
            `${deptName} Roster Exported`,
            `Downloaded CSV roster covering ${ministry.clusters.length} units under ${deptName}.`,
            'Exported Department Roster',
            deptName
        );
    }

    function makeInitials(name: string) {
        const parts = name.trim().split(/\s+/).filter(Boolean);
        if (parts.length === 0) return '??';
        if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
        return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
    }

    function handleModalSubmit(e: React.FormEvent) {
        e.preventDefault();
        if (!modalState) return;

        if (modalState.kind === 'dept-head') {
            const clean = draftPerson.trim();
            if (!clean) return;
            setMinistries((prev) =>
                prev.map((m) =>
                    m.id === modalState.ministryId
                        ? { ...m, head: clean, headInitials: makeInitials(clean) }
                        : m
                )
            );
            onNotifyAction?.(
                'Department Head Updated',
                `${clean} is now assigned as Head of ${modalState.ministryName}.`,
                'Updated Department Head',
                `${modalState.ministryName} -> ${clean}`
            );
        } else if (modalState.kind === 'add-cluster') {
            const name = newClusterName.trim();
            if (!name) return;
            const head = newClusterHead.trim() || 'TBD Leader';
            const coord = newClusterCoord.trim() || 'Unassigned';
            const newCluster: OrgCluster = {
                id: `cl-${Date.now()}`,
                name,
                clusterHead: head,
                clusterHeadInitials: makeInitials(head),
                clusterHeadColor: '#1B2432',
                coordinator: coord,
                coordinatorInitials: makeInitials(coord),
                coordinatorColor: '#D97706',
                mentorCount: 0,
                menteeCount: 0,
                groupCount: 0,
            };
            setMinistries((prev) =>
                prev.map((m) =>
                    m.id === modalState.ministryId
                        ? { ...m, clusters: [...m.clusters, newCluster] }
                        : m
                )
            );
            setExpandedMinistries((prev) => new Set(prev).add(modalState.ministryId));
            onNotifyAction?.(
                'New Unit Added',
                `Added "${name}" under ${modalState.ministryName}.`,
                'Added Ministry Cluster',
                `${modalState.ministryName} / ${name}`
            );
        } else if (modalState.kind === 'cluster-head') {
            const clean = draftPerson.trim();
            if (!clean) return;
            setMinistries((prev) =>
                prev.map((m) =>
                    m.id === modalState.ministryId
                        ? {
                            ...m,
                            clusters: m.clusters.map((c) =>
                                c.id === modalState.clusterId
                                    ? { ...c, clusterHead: clean, clusterHeadInitials: makeInitials(clean) }
                                    : c
                            ),
                        }
                        : m
                )
            );
            onNotifyAction?.(
                `${modalState.roleLabel} Updated`,
                `${clean} assigned to ${modalState.clusterName}.`,
                'Assigned Cluster Head',
                `${modalState.clusterName} -> ${clean}`
            );
        } else if (modalState.kind === 'cluster-coord') {
            const clean = draftPerson.trim();
            if (!clean) return;
            setMinistries((prev) =>
                prev.map((m) =>
                    m.id === modalState.ministryId
                        ? {
                            ...m,
                            clusters: m.clusters.map((c) =>
                                c.id === modalState.clusterId
                                    ? { ...c, coordinator: clean, coordinatorInitials: makeInitials(clean) }
                                    : c
                            ),
                        }
                        : m
                )
            );
            onNotifyAction?.(
                'C2S Coordinator Assigned',
                `${clean} assigned as C2S Coordinator for ${modalState.clusterName}.`,
                'Assigned C2S Coordinator',
                `${modalState.clusterName} -> ${clean}`
            );
        }

        setModalState(null);
    }

    const filteredMinistries = ministries
        .map((ministry) => {
            const ministryDeptName = ministry.name.replace(' Ministry', '') as Department;
            const ministryMatchesSearch =
                !q ||
                ministryDeptName.toLowerCase().includes(q) ||
                ministry.name.toLowerCase().includes(q) ||
                ministry.head.toLowerCase().includes(q);

            const matchingClusters = ministry.clusters.filter((cluster) => {
                const clusterMentors = workers.filter(
                    (w) =>
                        w.cluster === cluster.name ||
                        (getDepartmentOfWorker(w) === ministryDeptName && w.cluster === cluster.name)
                );
                const mentorMatch = clusterMentors.some((w) => w.name.toLowerCase().includes(q));
                const clusterTextMatch =
                    cluster.name.toLowerCase().includes(q) ||
                    cluster.clusterHead.toLowerCase().includes(q) ||
                    cluster.coordinator.toLowerCase().includes(q) ||
                    mentorMatch;

                const matchesSearch = !q || ministryMatchesSearch || clusterTextMatch;
                return matchesSearch;
            });

            return {
                ministry,
                ministryDeptName,
                matchingClusters,
                hasDirectClusterMatch:
                    Boolean(q) &&
                    ministry.clusters.some((cluster) => {
                        const clusterMentors = workers.filter(
                            (w) =>
                                w.cluster === cluster.name ||
                                (getDepartmentOfWorker(w) === ministryDeptName && w.cluster === cluster.name)
                        );
                        return (
                            cluster.name.toLowerCase().includes(q) ||
                            cluster.clusterHead.toLowerCase().includes(q) ||
                            cluster.coordinator.toLowerCase().includes(q) ||
                            clusterMentors.some((w) => w.name.toLowerCase().includes(q))
                        );
                    }),
            };
        })
        .filter((entry) => entry.matchingClusters.length > 0);

    return (
        <div>
            {/* Inline Quick Action Modal */}
            {modalState && (
                <>
                    <div className="fixed inset-0 z-[9998] bg-black/55 backdrop-blur-[2px]" onClick={() => setModalState(null)} />
                    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-3 sm:p-4" onClick={() => setModalState(null)}>
                        <div
                            onClick={(e) => e.stopPropagation()}
                            className="w-full max-w-md max-h-[90vh] rounded-2xl shadow-2xl flex flex-col overflow-hidden border-0"
                            style={{ backgroundColor: 'transparent', border: 'none' }}
                        >
                            <FormModalHeader
                                title={
                                    <>
                                        {modalState.kind === 'dept-head' && 'Change Department Head'}
                                        {modalState.kind === 'add-cluster' && 'Add Ministry / Cluster'}
                                        {modalState.kind === 'cluster-head' && `Assign ${modalState.roleLabel}`}
                                        {modalState.kind === 'cluster-coord' && 'Assign C2S Coordinator'}
                                    </>
                                }
                                subtitle={
                                    'clusterName' in modalState
                                        ? `Unit: ${modalState.clusterName}`
                                        : `Department: ${modalState.ministryName}`
                                }
                                onClose={() => setModalState(null)}
                            />

                            <form
                                id="admin-quick-modal-form"
                                data-no-confirm
                                onSubmit={handleModalSubmit}
                                className="overflow-y-auto flex-1 min-h-0 bg-white dark:bg-[#1A2026] p-5 sm:p-6 space-y-4"
                            >
                                {modalState.kind === 'add-cluster' ? (
                                    <div className="space-y-3.5">
                                        <div>
                                            <label className="block text-xs font-semibold text-[#181F26] dark:text-slate-200 mb-1.5">Cluster / Ministry Name</label>
                                            <input
                                                type="text"
                                                required
                                                value={newClusterName}
                                                onChange={(e) => setNewClusterName(e.target.value)}
                                                placeholder="e.g. Media & Production"
                                                className="w-full h-10 border border-[#E2E8E5] dark:border-[#2A323D] rounded-[0.625rem] px-3.5 text-sm text-[#181F26] dark:text-[#E6EDF3] bg-white dark:bg-[#222933] focus:outline-none focus:border-[#0284C7] focus:ring-2 focus:ring-[#0284C7]/20 transition-all"
                                            />
                                        </div>
                                        <div>
                                            <label className="block text-xs font-semibold text-[#181F26] dark:text-slate-200 mb-1.5">Cluster / Ministry Head</label>
                                            <input
                                                type="text"
                                                value={newClusterHead}
                                                onChange={(e) => setNewClusterHead(e.target.value)}
                                                placeholder="Full name"
                                                className="w-full h-10 border border-[#E2E8E5] dark:border-[#2A323D] rounded-[0.625rem] px-3.5 text-sm text-[#181F26] dark:text-[#E6EDF3] bg-white dark:bg-[#222933] focus:outline-none focus:border-[#0284C7] focus:ring-2 focus:ring-[#0284C7]/20 transition-all"
                                            />
                                        </div>
                                        <div>
                                            <label className="block text-xs font-semibold text-[#181F26] dark:text-slate-200 mb-1.5">C2S Coordinator</label>
                                            <input
                                                type="text"
                                                value={newClusterCoord}
                                                onChange={(e) => setNewClusterCoord(e.target.value)}
                                                placeholder="Full name"
                                                className="w-full h-10 border border-[#E2E8E5] dark:border-[#2A323D] rounded-[0.625rem] px-3.5 text-sm text-[#181F26] dark:text-[#E6EDF3] bg-white dark:bg-[#222933] focus:outline-none focus:border-[#0284C7] focus:ring-2 focus:ring-[#0284C7]/20 transition-all"
                                            />
                                        </div>
                                    </div>
                                ) : (
                                    <div className="space-y-3.5">
                                        <div>
                                            <label className="block text-xs font-semibold text-[#181F26] dark:text-slate-200 mb-1.5">Select Existing Worker (optional)</label>
                                            <CustomSelect
                                                value=""
                                                onChange={(e) => {
                                                    if (e.target.value) setDraftPerson(e.target.value);
                                                }}
                                                className="w-full h-10 text-sm border border-[#E2E8E5] dark:border-[#2A323D] rounded-[0.625rem] px-3.5 bg-white dark:bg-[#222933] text-[#181F26] dark:text-[#E6EDF3]"
                                            >
                                                <option value="">Choose from active C2S workers...</option>
                                                {workers.map((w) => (
                                                    <option key={w.id} value={w.name}>
                                                        {w.name} ({w.ministry})
                                                    </option>
                                                ))}
                                            </CustomSelect>
                                        </div>
                                        <div>
                                            <label className="block text-xs font-semibold text-[#181F26] dark:text-slate-200 mb-1.5">Assigned Leader Name</label>
                                            <input
                                                type="text"
                                                required
                                                value={draftPerson}
                                                onChange={(e) => setDraftPerson(e.target.value)}
                                                placeholder="Enter full name"
                                                className="w-full h-10 border border-[#E2E8E5] dark:border-[#2A323D] rounded-[0.625rem] px-3.5 text-sm text-[#181F26] dark:text-[#E6EDF3] bg-white dark:bg-[#222933] focus:outline-none focus:border-[#0284C7] focus:ring-2 focus:ring-[#0284C7]/20 transition-all"
                                            />
                                        </div>
                                    </div>
                                )}
                            </form>

                            <div className="shrink-0 bg-white dark:bg-[#1A2026] border-t border-[#E2E8E5] dark:border-[#2A323D] px-5 sm:px-6 py-3.5 flex items-center justify-end gap-2.5">
                                <button
                                    type="button"
                                    onClick={() => setModalState(null)}
                                    className="px-[1.375rem] py-[0.625rem] rounded-xl border border-[#E2E8E5] dark:border-[#2A323D] bg-white dark:bg-[#1A2026] text-xs font-bold text-[#181F26] dark:text-[#E6EDF3] hover:bg-gray-50 dark:hover:bg-[#222933] focus:outline-none focus:ring-4 focus:ring-[#0284C7]/25 transition-colors cursor-pointer"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    form="admin-quick-modal-form"
                                    className="px-[1.375rem] py-[0.625rem] rounded-xl bg-[#0284C7] hover:bg-[#0369A1] focus:outline-none focus:ring-4 focus:ring-[#0284C7]/25 text-white text-xs font-bold shadow-sm transition-colors cursor-pointer"
                                >
                                    Save Assignment
                                </button>
                            </div>
                        </div>
                    </div>
                </>
            )}

            {/* Slide-Over Cluster Mentors & C2S Groups Drawer */}
            {drawerCluster && (() => {
                const { cluster, ministryName, deptColor, unitHeadLabel } = drawerCluster;
                const drawerMentors = workers.filter(
                    (w) =>
                        w.cluster === cluster.name ||
                        (getDepartmentOfWorker(w) === ministryName && w.cluster === cluster.name)
                );
                const drawerGroups = getClusterGroupsForView(cluster, drawerMentors);

                return (
                    <>
                        <div className="fixed inset-0 z-[9998] bg-black/55 backdrop-blur-[2px]" onClick={() => setDrawerCluster(null)} />
                        <div className="fixed top-0 right-0 bottom-0 z-[9999] w-[520px] max-w-full bg-white dark:bg-[#1A2026] shadow-2xl flex flex-col overflow-hidden border-l border-[#E2E8E5] dark:border-[#2A323D]">
                            <SideDrawerHeader
                                leading={<div className="w-2 h-10 rounded-full shrink-0" style={{ background: deptColor }} />}
                                title={cluster.name}
                                subtitle={<span className="text-[11px] font-semibold uppercase tracking-wider text-white/85">{ministryName}</span>}
                                onClose={() => setDrawerCluster(null)}
                            />

                            <div className="flex-1 overflow-y-auto p-6 space-y-5">
                                {/* Leadership strip */}
                                <div className="bg-[#F5F2EC] rounded-xl p-4 border border-[#E7E5E4] grid grid-cols-1 sm:grid-cols-2 gap-3">
                                    <div className="flex items-center gap-2.5">
                                        <div className="w-8 h-8 rounded-full bg-[#1B2432] text-white flex items-center justify-center text-xs font-bold shrink-0">
                                            {cluster.clusterHeadInitials}
                                        </div>
                                        <div className="min-w-0">
                                            <p className="text-[10px] font-bold uppercase tracking-wider text-[#6B665F]">{unitHeadLabel}</p>
                                            <p className="text-xs font-semibold text-[#292524] truncate">{cluster.clusterHead}</p>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-2.5">
                                        <div className="w-8 h-8 rounded-full bg-[#0284C7] text-white flex items-center justify-center text-xs font-bold shrink-0">
                                            {cluster.coordinatorInitials}
                                        </div>
                                        <div className="min-w-0">
                                            <p className="text-[10px] font-bold uppercase tracking-wider text-[#6B665F]">C2S Coordinator</p>
                                            <p className="text-xs font-semibold text-[#292524] truncate">{cluster.coordinator}</p>
                                        </div>
                                    </div>
                                </div>

                                {/* C2S Groups list */}
                                <div>
                                    <div className="flex items-center justify-between mb-2.5">
                                        <p className="text-xs font-bold uppercase tracking-wider text-[#292524]">
                                            C2S Groups ({drawerGroups.length})
                                        </p>
                                        {onNavigate && (
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setDrawerCluster(null);
                                                    onNavigate('groups');
                                                }}
                                                className="text-xs font-semibold text-[#0284C7] dark:text-[#38BDF8] hover:underline cursor-pointer"
                                            >
                                                Open All C2S Groups →
                                            </button>
                                        )}
                                    </div>
                                    {drawerGroups.length > 0 ? (
                                        <div className="space-y-2.5">
                                            {drawerGroups.map((g) => {
                                                const pct = Math.min(100, Math.round((g.members / g.capacity) * 100));
                                                return (
                                                    <div key={g.id} className="bg-[#F5F2EC] rounded-xl p-3.5 border border-[#E7E5E4] space-y-2">
                                                        <div className="flex items-start justify-between gap-2">
                                                            <div className="min-w-0">
                                                                <p className="text-sm font-bold text-[#292524]">{g.name}</p>
                                                                <p className="text-xs text-[#6B665F] mt-0.5">Mentor: {g.mentorName}</p>
                                                            </div>
                                                            <span
                                                                data-pill="true"
                                                                className={`text-[10px] font-semibold px-2.5 py-0.5 rounded-full whitespace-nowrap ${g.status === 'Open'
                                                                    ? 'bg-[#DCFCE7] text-[#15803D] border border-[#BBF7D0]'
                                                                    : 'bg-[#FEF3C7] text-[#B45309] border border-[#FDE68A]'
                                                                    }`}
                                                            >
                                                                {g.status}
                                                            </span>
                                                        </div>
                                                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#6B665F]">
                                                            <span>Location: <span className="font-medium text-[#292524]">{g.location}</span></span>
                                                            <span>Schedule: <span className="font-medium text-[#292524]">{g.schedule}</span></span>
                                                        </div>
                                                        <div>
                                                            <div className="flex items-center justify-between text-[11px] font-semibold text-[#6B665F] mb-1">
                                                                <span>Capacity</span>
                                                                <span className="text-[#292524]">{g.members} / {g.capacity} Mentees</span>
                                                            </div>
                                                            <div className="w-full h-1.5 rounded-full bg-[#E7E5E4] overflow-hidden">
                                                                <div className="h-full rounded-full bg-[#0284C7]" style={{ width: `${pct}%` }} />
                                                            </div>
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    ) : (
                                        <p className="text-xs text-[#6B665F] bg-[#F5F2EC] rounded-xl p-4 border border-[#E7E5E4] italic">
                                            No active C2S groups in this unit yet.
                                        </p>
                                    )}
                                </div>

                                {/* Mentors & Workers */}
                                <div>
                                    <p className="text-xs font-bold uppercase tracking-wider text-[#292524] mb-2.5">
                                        Assigned C2S Mentors & Workers ({drawerMentors.length})
                                    </p>
                                    {drawerMentors.length > 0 ? (
                                        <div className="space-y-2">
                                            {drawerMentors.map((m) => (
                                                <div key={m.id} className="rounded-xl p-3 border border-[#E7E5E4] bg-[#F5F2EC] flex items-center justify-between gap-2">
                                                    <div className="flex items-center gap-2.5 min-w-0">
                                                        <div className="w-7 h-7 rounded-full bg-[#1B2432] text-white flex items-center justify-center text-[10px] font-bold shrink-0">
                                                            {m.initials}
                                                        </div>
                                                        <div className="min-w-0">
                                                            <p className="text-xs font-bold text-[#292524] truncate">{m.name}</p>
                                                            <p className="text-[11px] text-[#6B665F] truncate">{m.c2sRole ? ROLE_LABEL[m.c2sRole] : 'Worker'} · <span className="font-semibold text-[#181F26] dark:text-[#E6EDF3]">{m.workerId}</span></p>
                                                        </div>
                                                    </div>
                                                    {onTransferWorker && (
                                                        <ActionMenu
                                                            ariaLabel={`${m.name} actions`}
                                                            items={[
                                                                {
                                                                    label: 'Transfer',
                                                                    icon: ActionIcons.transfer,
                                                                    onClick: () => {
                                                                        setDrawerCluster(null);
                                                                        onTransferWorker(m);
                                                                    },
                                                                },
                                                            ]}
                                                        />
                                                    )}
                                                </div>
                                            ))}
                                        </div>
                                    ) : (
                                        <p className="text-xs text-[#6B665F] italic">No mentors currently assigned to this unit.</p>
                                    )}
                                </div>
                            </div>
                        </div>
                    </>
                );
            })()}

            <SectionHeader title="Departments" sub="WORDA — all clusters, heads, coordinators, and assigned mentors" />

            {/* Clean Search Input */}
            <div className="mb-5">
                <div className="relative w-full sm:w-96">
                    <svg className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <circle cx="11" cy="11" r="8" />
                        <line x1="21" y1="21" x2="16.65" y2="16.65" />
                    </svg>
                    <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Search department, cluster, head, or mentor..."
                        className="w-full bg-white border border-[#E7E5E4] rounded-xl pl-10 pr-8 py-2.5 text-sm text-[#292524] placeholder:text-gray-400 focus:outline-none focus:border-[#D97706] focus:ring-2 focus:ring-[#FEF3C7] transition-colors shadow-sm"
                    />
                    {searchQuery && (
                        <button
                            type="button"
                            onClick={() => setSearchQuery('')}
                            aria-label="Clear search"
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-gray-400 hover:text-gray-700"
                        >
                            ✕
                        </button>
                    )}
                </div>
            </div>

            {filteredMinistries.length === 0 ? (
                <div className="bg-white rounded-2xl border border-[#E7E5E4] p-10 text-center">
                    <p className="text-sm font-semibold text-[#292524]">No matching departments or clusters</p>
                    <p className="text-xs text-[#6B665F] mt-1">Try adjusting your search term.</p>
                </div>
            ) : (
                <div className="flex flex-col gap-4">
                    {filteredMinistries.map(({ ministry, ministryDeptName, matchingClusters, hasDirectClusterMatch }) => {
                        const deptColor = DEPT_ACCENT_COLORS[ministryDeptName] ?? ministry.headColor;
                        const unitHeadLabel =
                            ministryDeptName === 'Administration'
                                ? 'Section Head'
                                : ministryDeptName === 'Worship' || ministryDeptName === 'Discipleship'
                                    ? 'Ministry Head'
                                    : 'Cluster Head';
                        const isMinistryOpen =
                            expandedMinistries.has(ministry.id) ||
                            (Boolean(q) && hasDirectClusterMatch);
                        const deptMenuKey = `dept:${ministry.id}`;

                        return (
                            <div key={ministry.id} className="c2s-accordion-card overflow-visible">
                                {/* Ministry header */}
                                <div className={`c2s-accordion-header ${isMinistryOpen ? 'is-open' : ''}`}>
                                    <button
                                        type="button"
                                        className="c2s-accordion-title-btn flex-1 flex items-center gap-3.5 min-w-0 text-left cursor-pointer"
                                        onClick={() => toggleMinistry(ministry.id)}
                                    >
                                        <div className="w-10 h-10 rounded-full flex items-center justify-center text-white font-black text-sm shrink-0" style={{ background: deptColor }}>
                                            {ministryDeptName[0]}
                                        </div>
                                        <div className="min-w-0 flex flex-col items-start text-left">
                                            <p className="font-bold text-[#181F26] dark:text-[#E6EDF3] text-base truncate w-full text-left">{ministryDeptName}</p>
                                            <p className="text-xs text-[#64748B] dark:text-[#9BA7B4] mt-0.5 truncate w-full text-left">Head: {ministry.head}</p>
                                        </div>
                                    </button>

                                    <div className="c2s-accordion-metrics-grid">
                                        <div className="c2s-accordion-metric">
                                            <span className="c2s-accordion-metric-value">{ministry.totalWorkers}</span>
                                            <span className="c2s-accordion-metric-label">Workers</span>
                                        </div>
                                        <div className="c2s-accordion-metric">
                                            <button
                                                type="button"
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    if (onNavigate) onNavigate('workers');
                                                    else toggleMinistry(ministry.id);
                                                }}
                                                title="View C2S Workers / Mentors"
                                                className="c2s-accordion-metric-value hover:underline cursor-pointer"
                                            >
                                                {ministry.totalMentors}
                                            </button>
                                            <span className="c2s-accordion-metric-label">Mentors</span>
                                        </div>
                                        <div className="c2s-accordion-metric">
                                            <span className="c2s-accordion-metric-value">{ministry.totalMentees}</span>
                                            <span className="c2s-accordion-metric-label">Mentees</span>
                                        </div>
                                        <div className="c2s-accordion-metric">
                                            <button
                                                type="button"
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    if (onNavigate) onNavigate('groups');
                                                    else toggleMinistry(ministry.id);
                                                }}
                                                title="View C2S Groups"
                                                className="c2s-accordion-metric-value hover:underline cursor-pointer"
                                            >
                                                {ministry.totalGroups}
                                            </button>
                                            <span className="c2s-accordion-metric-label">Groups</span>
                                        </div>

                                        {/* Department Quick Actions */}
                                        <div onClick={(e) => e.stopPropagation()} className="c2s-accordion-action flex items-center justify-center w-8 h-8">
                                            <ActionMenu
                                                ariaLabel={`${ministryDeptName} actions`}
                                                items={[
                                                    { label: 'Change Department Head', icon: ActionIcons.edit, onClick: () => openDeptHeadModal(ministry, ministryDeptName) },
                                                    { label: 'Add Cluster / Ministry', icon: ActionIcons.plus, onClick: () => openAddClusterModal(ministry, ministryDeptName) },
                                                    { label: 'Export Roster (CSV)', icon: ActionIcons.download, tone: 'positive', onClick: () => handleExportMinistry(ministry, ministryDeptName) },
                                                ]}
                                            />
                                        </div>

                                        <button
                                            type="button"
                                            onClick={() => toggleMinistry(ministry.id)}
                                            aria-label={`Toggle ${ministryDeptName}`}
                                            aria-expanded={isMinistryOpen}
                                            className="c2s-accordion-chevron"
                                        >
                                            <svg className={`w-4 h-4 transition-transform duration-150 ${isMinistryOpen ? 'rotate-180' : ''}`} viewBox="0 0 24 24" fill="currentColor"><path d="M7 10l5 5 5-5z" /></svg>
                                        </button>
                                    </div>
                                </div>

                                {/* Clusters */}
                                {isMinistryOpen && (
                                    <div className="border-t border-[#E2E8E5] dark:border-[#2A323D]">
                                        {matchingClusters.map((cluster, ci) => {
                                            const clusterMentors = workers.filter(
                                                (w) =>
                                                    w.cluster === cluster.name ||
                                                    (getDepartmentOfWorker(w) === ministryDeptName && w.cluster === cluster.name)
                                            );
                                            const clusterGroups = getClusterGroupsForView(cluster, clusterMentors);
                                            const clusterMatchesQuery =
                                                Boolean(q) &&
                                                (cluster.name.toLowerCase().includes(q) ||
                                                    cluster.clusterHead.toLowerCase().includes(q) ||
                                                    cluster.coordinator.toLowerCase().includes(q) ||
                                                    clusterMentors.some((w) => w.name.toLowerCase().includes(q)));
                                            const isClusterOpen =
                                                expandedCluster === cluster.id ||
                                                (Boolean(q) && clusterMentors.some((w) => w.name.toLowerCase().includes(q)));
                                            const clusterMenuKey = `cluster:${cluster.id}`;

                                            return (
                                                <div
                                                    key={cluster.id}
                                                    className={`${ci > 0 ? 'border-t border-[#E2E8E5] dark:border-[#2A323D]' : ''} ${clusterMatchesQuery ? 'bg-[#FFFBEB] dark:bg-[rgba(217,119,6,0.08)]' : ''}`}
                                                >
                                                    <div className="c2s-cluster-accordion-header flex items-center justify-between gap-4 px-6 py-[1.125rem] hover:bg-[#F8FAFC] dark:hover:bg-[#222933] transition-colors">
                                                        <div className="c2s-accordion-title-btn flex-1 flex items-center gap-3.5 min-w-0">
                                                            {/* Far-Left 3px Vertical Accent Bar */}
                                                            <div className="w-[3px] self-stretch min-h-[2.75rem] rounded-full shrink-0" style={{ background: deptColor }} />

                                                            <button
                                                                type="button"
                                                                className="flex-1 grid grid-cols-1 md:grid-cols-[minmax(0,1fr)_minmax(200px,0.9fr)] items-start md:items-center gap-3 md:gap-5 text-left min-w-0 cursor-pointer"
                                                                onClick={() => setExpandedCluster((prev) => (prev === cluster.id ? null : cluster.id))}
                                                            >
                                                                {/* Left: 40x40 Avatar directly beside stacked left-aligned text block */}
                                                                <div className="flex items-center gap-3.5 min-w-0 text-left">
                                                                    <div className="w-10 h-10 rounded-full bg-[#181F26] text-white flex items-center justify-center text-xs font-bold shrink-0">
                                                                        {cluster.clusterHeadInitials}
                                                                    </div>
                                                                    <div className="min-w-0 flex flex-col items-start text-left">
                                                                        <div className="flex items-center gap-2 min-w-0">
                                                                            <p className="text-sm font-bold text-[#181F26] dark:text-[#E6EDF3] truncate text-left">{cluster.name}</p>
                                                                            {clusterMatchesQuery && (
                                                                                <span data-pill="true" className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#FEF3C7] text-[#B45309] border border-[#FDE68A]">
                                                                                    Match
                                                                                </span>
                                                                            )}
                                                                        </div>
                                                                        <p className="text-xs text-[#64748B] dark:text-[#9BA7B4] mt-0.5 truncate text-left">
                                                                            {cluster.clusterHead} <span className="text-gray-300 dark:text-slate-600">·</span> {unitHeadLabel}
                                                                        </p>
                                                                    </div>
                                                                </div>

                                                                {/* Middle: Aligned Coordinator column */}
                                                                <div className="flex items-center gap-2.5 min-w-0">
                                                                    <div className="w-7 h-7 rounded-full bg-[#0E5B52] text-white flex items-center justify-center text-[10px] font-bold shrink-0">
                                                                        {cluster.coordinatorInitials}
                                                                    </div>
                                                                    <span className="text-xs text-[#64748B] dark:text-[#9BA7B4] truncate">
                                                                        <span className="font-semibold text-[#181F26] dark:text-[#E6EDF3]">{cluster.coordinator}</span> <span className="text-gray-300 dark:text-slate-600">·</span> C2S Coordinator
                                                                    </span>
                                                                </div>
                                                            </button>
                                                        </div>

                                                        {/* Right: Shared fixed CSS Grid locking columns cleanly under Department row */}
                                                        <div className="c2s-accordion-metrics-grid c2s-cluster-metrics-grid">
                                                            <span className="c2s-cluster-spacer" aria-hidden="true" />
                                                            <div className="c2s-accordion-metric">
                                                                <span className="c2s-accordion-metric-value">{clusterMentors.length || cluster.mentorCount}</span>
                                                                <span className="c2s-accordion-metric-label">Mentors</span>
                                                            </div>
                                                            <div className="c2s-accordion-metric">
                                                                <span className="c2s-accordion-metric-value">{cluster.menteeCount}</span>
                                                                <span className="c2s-accordion-metric-label">Mentees</span>
                                                            </div>
                                                            <div className="c2s-accordion-metric">
                                                                <span className="c2s-accordion-metric-value">{cluster.groupCount}</span>
                                                                <span className="c2s-accordion-metric-label">Groups</span>
                                                            </div>

                                                            {/* Cluster Quick Actions */}
                                                            <div onClick={(e) => e.stopPropagation()} className="c2s-accordion-action flex items-center justify-center w-8 h-8">
                                                                <ActionMenu
                                                                    ariaLabel={`${cluster.name} quick actions`}
                                                                    items={[
                                                                        { label: `Change ${unitHeadLabel}`, icon: ActionIcons.edit, onClick: () => openClusterLeaderModal('cluster-head', ministry.id, cluster, unitHeadLabel) },
                                                                        { label: 'Assign C2S Coordinator', icon: ActionIcons.userPlus, onClick: () => openClusterLeaderModal('cluster-coord', ministry.id, cluster, 'C2S Coordinator') },
                                                                        { label: 'Manage Groups & Mentors', icon: ActionIcons.users, tone: 'positive', onClick: () => setDrawerCluster({ ministryName: ministryDeptName, deptColor, unitHeadLabel, cluster }) },
                                                                    ]}
                                                                />
                                                            </div>

                                                            <button
                                                                type="button"
                                                                aria-label={`Expand ${cluster.name}`}
                                                                aria-expanded={isClusterOpen}
                                                                onClick={() => setExpandedCluster((prev) => (prev === cluster.id ? null : cluster.id))}
                                                                className="c2s-accordion-chevron"
                                                            >
                                                                <svg className={`w-4 h-4 transition-transform duration-150 ${isClusterOpen ? 'rotate-180' : ''}`} viewBox="0 0 24 24" fill="currentColor"><path d="M7 10l5 5 5-5z" /></svg>
                                                            </button>
                                                        </div>
                                                    </div>

                                                    {/* 3rd-Level Details: Mentors & C2S Groups */}
                                                    {isClusterOpen && (
                                                        <div className="px-4 sm:px-6 pb-6 pt-2 flex flex-col gap-4">

                                                            {/* C2S Groups under this Cluster */}
                                                            <div className="cluster-groups-surface space-y-4">
                                                                <div className="flex items-center justify-between">
                                                                    <p className="text-xs font-bold text-[#181F26] dark:text-[#E6EDF3] uppercase tracking-wider">
                                                                        C2S Groups ({clusterGroups.length})
                                                                    </p>
                                                                    {cluster.groupCount === 0 && (
                                                                        <span data-pill="true" className="text-[10px] font-semibold px-2.5 py-0.5 rounded-full bg-[#FEF3C7] text-[#B45309] border border-[#FDE68A]">
                                                                            Needs Setup
                                                                        </span>
                                                                    )}
                                                                </div>

                                                                {clusterGroups.length > 0 ? (
                                                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                                                        {clusterGroups.map((grp) => {
                                                                            const fillPct = Math.min(100, Math.round((grp.members / grp.capacity) * 100));
                                                                            return (
                                                                                <div key={grp.id} className="cluster-group-card flex flex-col justify-between gap-3">
                                                                                    <div className="flex items-start justify-between gap-2">
                                                                                        <div className="min-w-0">
                                                                                            <p className="text-sm font-bold text-[#181F26] dark:text-[#E6EDF3] truncate">{grp.name}</p>
                                                                                            <p className="text-xs text-gray-500 dark:text-[#9BA7B4] mt-0.5 truncate">Mentor: {grp.mentorName}</p>
                                                                                        </div>
                                                                                        <span
                                                                                            data-pill="true"
                                                                                            className={`text-[10px] font-semibold px-2.5 py-0.5 rounded-full whitespace-nowrap shrink-0 ${grp.status === 'Open'
                                                                                                ? 'bg-[#DCFCE7] text-[#15803D] border border-[#BBF7D0]'
                                                                                                : 'bg-[#FEF3C7] text-[#B45309] border border-[#FDE68A]'
                                                                                                }`}
                                                                                        >
                                                                                            {grp.status}
                                                                                        </span>
                                                                                    </div>
                                                                                    <div className="text-xs text-gray-500 dark:text-[#9BA7B4] space-y-1">
                                                                                        <p>Location: <span className="font-medium text-[#181F26] dark:text-[#E6EDF3]">{grp.location}</span></p>
                                                                                        <p>Schedule: <span className="font-medium text-[#181F26] dark:text-[#E6EDF3]">{grp.schedule}</span></p>
                                                                                    </div>
                                                                                    <div className="pt-1">
                                                                                        <div className="flex items-center justify-between text-xs font-semibold text-gray-500 dark:text-[#9BA7B4] mb-1.5">
                                                                                            <span>Mentees</span>
                                                                                            <span className="text-[#181F26] dark:text-[#E6EDF3]">{grp.members} / {grp.capacity}</span>
                                                                                        </div>
                                                                                        <div className="w-full h-1.5 rounded-full bg-gray-200 dark:bg-[#2A323D] overflow-hidden">
                                                                                            <div className="h-full rounded-full bg-[#181F26] dark:bg-[#0E5B52] transition-all duration-300" style={{ width: `${fillPct}%` }} />
                                                                                        </div>
                                                                                    </div>
                                                                                </div>
                                                                            );
                                                                        })}
                                                                    </div>
                                                                ) : (
                                                                    <p className="text-xs text-gray-500 dark:text-[#9BA7B4] italic">
                                                                        No C2S groups launched in {cluster.name} yet.
                                                                    </p>
                                                                )}
                                                            </div>

                                                            {/* Assigned Mentors / Workers */}
                                                            <div className="cluster-groups-surface space-y-3">
                                                                <p className="text-xs font-bold text-[#181F26] dark:text-[#E6EDF3] uppercase tracking-wider">
                                                                    Assigned C2S Mentors &amp; Workers ({clusterMentors.length})
                                                                </p>

                                                                {clusterMentors.length > 0 ? (
                                                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                                                        {clusterMentors.map((m) => {
                                                                            const mentorMatched = Boolean(q) && m.name.toLowerCase().includes(q);
                                                                            return (
                                                                                <div
                                                                                    key={m.id}
                                                                                    className={`cluster-group-card flex items-center justify-between gap-2 transition-colors ${mentorMatched
                                                                                        ? '!border-[#FDE68A]'
                                                                                        : ''
                                                                                        }`}
                                                                                >
                                                                                    <div className="flex items-center gap-2.5 min-w-0">
                                                                                        <div className="w-8 h-8 rounded-full flex items-center justify-center text-white text-[10px] font-black shrink-0" style={{ background: m.color }}>
                                                                                            {m.initials}
                                                                                        </div>
                                                                                        <div className="min-w-0">
                                                                                            <p className="text-xs font-bold text-[#181F26] dark:text-[#E6EDF3] truncate">{m.name}</p>
                                                                                            <p className="text-[11px] text-gray-500 dark:text-[#9BA7B4] truncate">{m.c2sRole ? ROLE_LABEL[m.c2sRole] : 'Worker'} · <span className="font-semibold text-[#181F26] dark:text-[#E6EDF3]">{m.workerId}</span></p>
                                                                                        </div>
                                                                                    </div>
                                                                                    {onTransferWorker && (
                                                                                        <ActionMenu
                                                                                            ariaLabel={`${m.name} actions`}
                                                                                            items={[
                                                                                                { label: 'Transfer', icon: ActionIcons.transfer, onClick: () => onTransferWorker(m) },
                                                                                            ]}
                                                                                        />
                                                                                    )}
                                                                                </div>
                                                                            );
                                                                        })}
                                                                    </div>
                                                                ) : (
                                                                    <p className="text-xs text-gray-500 dark:text-[#9BA7B4] italic py-1">No mentors currently assigned to this unit.</p>
                                                                )}
                                                            </div>
                                                        </div>
                                                    )}
                                                </div>
                                            );
                                        })}
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
}

// ─── Workers Tab ──────────────────────────────────────────────────────────────
function WorkersTab({
    workers,
    setWorkers,
    onTransferWorker,
}: {
    workers: AdminWorker[];
    setWorkers: React.Dispatch<React.SetStateAction<AdminWorker[]>>;
    onTransferWorker: (worker: AdminWorker) => void;
}) {
    const [search, setSearch] = useState('');
    const [deptFilter, setDeptFilter] = useState('All');
    const [roleFilter, setRoleFilter] = useState('All');
    const [viewingWorker, setViewingWorker] = useState<AdminWorker | null>(null);

    const roleMap: Record<string, string> = {
        'Department Head': 'department_head',
        'Ministry Head': 'ministry_head',
        'Cluster Head': 'cluster_head',
        'Coordinator': 'c2s_coordinator',
        'Mentor': 'mentor',
    };

    const filtered = workers.filter(w => {
        const ms = search.toLowerCase();
        const deptMatch = deptFilter === 'All' || getDepartmentOfWorker(w) === deptFilter;
        const roleMatch = roleFilter === 'All' || w.c2sRole === roleMap[roleFilter];
        const textMatch = w.name.toLowerCase().includes(ms) ||
            w.workerId.toLowerCase().includes(ms) ||
            w.email.toLowerCase().includes(ms) ||
            (w.cluster ?? '').toLowerCase().includes(ms) ||
            getDepartmentOfWorker(w).toLowerCase().includes(ms);
        return deptMatch && roleMatch && textMatch;
    });

    function handleSave(updated: AdminWorker) {
        setWorkers(prev => prev.map(w => w.id === updated.id ? updated : w));
        setViewingWorker(updated);
    }

    const activeCount = workers.filter(w => w.status === 'Active').length;
    const pendingId = workers.filter(w => w.workerIdStatus === 'Pending').length;

    return (
        <div>
            {viewingWorker && (
                <WorkerDetailPanel
                    worker={viewingWorker}
                    onClose={() => setViewingWorker(null)}
                    onSave={handleSave}
                    onOpenTransfer={w => {
                        setViewingWorker(null);
                        onTransferWorker(w);
                    }}
                />
            )}
            <SectionHeader title="Workers" sub="All workers with C2S access across ministries and departments." />

            {/* Summary */}
            <div className="c2s-kpi-shell mb-6">
                <div className="c2s-kpi-grid">
                    <StatCard label="Total Workers" value={workers.length} sub="All C2S workers" color="#D97706" icon="M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5c-1.66 0-3 1.34-3 3s1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5C6.34 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.97 1.97 3.45V19h6v-2.5c0-2.33-4.67-3.5-7-3.5z" />
                    <StatCard label="Active" value={activeCount} sub="Currently active" color="#0284C7" icon="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z" />
                    <StatCard label="Pending ID" value={pendingId} sub="Worker ID requests" color="#e67700" icon="M20 4H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 14H4v-6h16v6zm0-10H4V6h16v2z" />
                </div>
            </div>

            {/* Filters */}
            <div className="flex flex-wrap items-center gap-2 mb-5">
                <div className="relative">
                    <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><circle cx="11" cy="11" r="8" /><path strokeLinecap="round" d="M21 21l-4.35-4.35" /></svg>
                    <input type="text" placeholder="Search name, email, cluster..." value={search} onChange={e => setSearch(e.target.value)}
                        className="pl-9 pr-3 py-2 text-xs border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#D97706] w-full sm:w-60 bg-white" />
                </div>
                <CustomSelect value={deptFilter} onChange={e => setDeptFilter(e.target.value)}
                    className="text-xs border border-gray-200 rounded-xl px-3 py-2 bg-white focus:outline-none focus:ring-2 focus:ring-[#D97706] text-gray-700 font-medium">
                    <option value="All">All Departments</option>
                    {DEPARTMENTS.map(dept => (
                        <option key={dept} value={dept}>{dept}</option>
                    ))}
                </CustomSelect>
                <CustomSelect value={roleFilter} onChange={e => setRoleFilter(e.target.value)}
                    className="text-xs border border-gray-200 rounded-xl px-3 py-2 bg-white focus:outline-none focus:ring-2 focus:ring-[#D97706] text-gray-700">
                    <option value="All">All Roles</option>
                    <option value="Department Head">Department Head</option>
                    <option value="Ministry Head">Ministry Head</option>
                    <option value="Cluster Head">Cluster Head</option>
                    <option value="Coordinator">Coordinator</option>
                    <option value="Mentor">Mentor</option>
                </CustomSelect>
                <span className="ml-auto text-xs text-gray-400">{filtered.length} worker{filtered.length !== 1 ? 's' : ''}</span>
            </div>

            {/* Mobile cards */}
            <div className="sm:hidden bg-white rounded-2xl border border-gray-100 divide-y divide-gray-100 overflow-hidden" style={{ boxShadow: '0 1px 4px rgba(0,0,0,0.06)' }}>
                {filtered.length === 0 && <div className="p-12 text-center text-sm text-gray-400">No workers found</div>}
                {filtered.map(w => (
                    <div key={w.id} className="p-4 flex flex-col gap-2">
                        <div className="flex items-center gap-2.5">
                            <div className="w-10 h-10 rounded-full flex items-center justify-center text-white text-[10px] font-black shrink-0" style={{ background: w.color }}>{w.initials}</div>
                            <div className="flex-1 min-w-0">
                                <p className="font-semibold text-gray-900 truncate">{w.name}</p>
                                <p className="text-[10px] text-gray-400 truncate">{w.email}</p>
                            </div>
                        </div>
                        <div className="flex flex-wrap gap-x-2 gap-y-1 text-xs text-gray-500">
                            <span className="font-bold text-gray-700 px-2 py-0.5 rounded bg-gray-100 text-[10px]">{getDepartmentOfWorker(w)}</span>
                            <span>·</span>
                            <span>{w.cluster || w.ministry}</span>
                        </div>
                        <div className="pt-1 inline-flex items-center gap-2">
                            <span className="font-bold text-[#181F26] dark:text-[#E6EDF3] text-xs tabular-nums">{w.workerId}</span>
                            <span className={`inline-flex items-center justify-center leading-none text-[10px] font-bold px-2 py-0.5 rounded-full text-white ${w.workerIdStatus === 'Approved' ? 'bg-[#1971c2]' : w.workerIdStatus === 'Pending' ? 'bg-[#e67700]' : 'bg-gray-400'}`}>
                                {w.workerIdStatus}
                            </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-2 pt-1">
                            {w.c2sRole && <span className="text-[10px] font-bold px-2 py-0.5 rounded-full text-white" style={{ background: ROLE_COLOR[w.c2sRole] ?? '#D97706' }}>{ROLE_LABEL[w.c2sRole]}</span>}
                            <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full text-white ${w.status === 'Active' ? 'bg-[#16a34a]' : 'bg-gray-400'}`}>{w.status}</span>
                            <div className="ml-auto">
                                <ActionMenu
                                    ariaLabel={`${w.name} actions`}
                                    items={[
                                        { label: 'Transfer', icon: ActionIcons.transfer, onClick: () => onTransferWorker(w) },
                                        { label: 'Manage', icon: ActionIcons.edit, onClick: () => setViewingWorker(w) },
                                    ]}
                                />
                            </div>
                        </div>
                    </div>
                ))}
            </div>

            {/* Desktop table */}
            <div className="hidden sm:block bg-white rounded-2xl border border-gray-100 overflow-hidden" style={{ boxShadow: '0 1px 4px rgba(0,0,0,0.06)' }}>
                <div className="overflow-x-auto">
                    <table className="w-full table-auto text-xs">
                        <colgroup>
                            <col className="w-[25%]" />
                            <col className="w-[12%]" />
                            <col className="w-[12%]" />
                            <col className="w-[15%]" />
                            <col className="w-[11%]" />
                            <col className="w-[18%]" />
                            <col className="w-[7%]" />
                        </colgroup>
                        <thead>
                            <tr className="table-header-row">{['Worker', 'Department', 'Ministry / Cluster', 'C2S Role', 'Status', 'Worker ID', 'Actions'].map((h, idx, arr) => (
                                <th key={h} className={`text-[12px] font-bold uppercase tracking-widest px-6 py-4 ${idx === arr.length - 1 ? 'table-col-center text-center' : 'text-left'}`}>{h}</th>
                            ))}</tr>
                        </thead>
                        <tbody>
                            {filtered.map(w => (
                                <tr key={w.id} className="transition-colors">
                                    <td className="px-6 py-4 text-left">
                                        <div className="flex items-center justify-start gap-2.5">
                                            <div className="w-8 h-8 rounded-full flex items-center justify-center text-white text-[10px] font-black shrink-0" style={{ background: w.color }}>{w.initials}</div>
                                            <div className="text-left min-w-0">
                                                <p className="font-bold text-[#181F26] dark:text-[#E6EDF3] truncate">{w.name}</p>
                                                <p className="text-[11px] text-[#64748B] dark:text-[#9BA7B4] truncate">{w.email}</p>
                                            </div>
                                        </div>
                                    </td>
                                    <td className="px-6 py-4 font-semibold text-[#181F26] dark:text-[#E6EDF3] text-left">
                                        <span className="inline-flex items-center justify-center px-2 py-0.5 rounded-md bg-gray-100 text-gray-700 text-[11px]">
                                            {getDepartmentOfWorker(w)}
                                        </span>
                                    </td>
                                    <td className="px-6 py-4 text-[#64748B] dark:text-[#9BA7B4] text-left">{w.cluster ?? w.ministry ?? '—'}</td>
                                    <td className="px-6 py-4 text-left">
                                        {w.c2sRole ? (
                                            <span className="inline-flex items-center justify-center leading-none text-[10px] font-bold px-2.5 py-1 rounded-full text-white" style={{ background: ROLE_COLOR[w.c2sRole] ?? '#D97706' }}>{ROLE_LABEL[w.c2sRole]}</span>
                                        ) : <span className="text-[#64748B]">—</span>}
                                    </td>
                                    <td className="px-6 py-4 text-left">
                                        <span className={`inline-flex items-center justify-center leading-none text-[10px] font-bold px-2.5 py-1 rounded-full text-white ${w.status === 'Active' ? 'bg-[#16a34a]' : 'bg-gray-400'}`}>{w.status}</span>
                                    </td>
                                    <td className="px-6 py-4 text-left">
                                        <div className="inline-flex items-center gap-2">
                                            <span className="font-bold text-[#181F26] dark:text-[#E6EDF3] tabular-nums">{w.workerId}</span>
                                            <span className={`inline-flex items-center justify-center leading-none text-[10px] font-bold px-2 py-0.5 rounded-full text-white ${w.workerIdStatus === 'Approved' ? 'bg-[#1971c2]' : w.workerIdStatus === 'Pending' ? 'bg-[#e67700]' : 'bg-gray-400'}`}>
                                                {w.workerIdStatus}
                                            </span>
                                        </div>
                                    </td>
                                    <td className="px-6 py-4 table-col-center text-center">
                                        <ActionMenu
                                            ariaLabel={`${w.name} actions`}
                                            items={[
                                                { label: 'Transfer', icon: ActionIcons.transfer, onClick: () => onTransferWorker(w) },
                                                { label: 'Manage', icon: ActionIcons.edit, onClick: () => setViewingWorker(w) },
                                            ]}
                                        />
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                    {filtered.length === 0 && <div className="p-12 text-center text-sm text-gray-400">No workers found</div>}
                </div>
            </div>
        </div>
    );
}

// ─── RBAC Tab ─────────────────────────────────────────────────────────────────
function RBACTab() {
    const [view, setView] = useState<'templates' | 'workers'>('templates');
    const [expandedTemplate, setExpandedTemplate] = useState<string | null>(null);
    const permGroups = [...new Set(C2S_PERMISSIONS.map(p => p.group))];

    return (
        <div>
            <SectionHeader title="RBAC & Permissions" sub="Role templates, worker permissions, and component-level access control." />
            <div className="flex gap-2 mb-6">
                {(['templates', 'workers'] as const).map(t => (
                    <button key={t} onClick={() => setView(t)}
                        className={`text-xs font-semibold px-4 py-2 rounded-full border transition-colors ${view === t ? 'bg-[#D97706] text-white border-[#D97706]' : 'bg-white text-gray-500 border-gray-200 hover:border-gray-300'}`}>
                        {t === 'templates' ? 'Role Templates' : 'Worker Permissions'}
                    </button>
                ))}
            </div>

            {view === 'templates' && (
                <div className="flex flex-col gap-4">
                    {ROLE_TEMPLATES.map(rt => {
                        const isTemplateOpen = expandedTemplate === rt.id;
                        return (
                        <div key={rt.id} className="c2s-accordion-card overflow-hidden">
                            <button className={`c2s-accordion-header w-full text-left cursor-pointer ${isTemplateOpen ? 'is-open' : ''}`}
                                onClick={() => setExpandedTemplate(prev => prev === rt.id ? null : rt.id)}>
                                <div className="c2s-accordion-title-btn flex items-center gap-4 min-w-0">
                                    <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0" style={{ background: rt.color + '18' }}>
                                        <svg width="18" height="18" viewBox="0 0 24 24" fill={rt.color}><path d="M12 1L3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-9-4z" /></svg>
                                    </div>
                                    <div className="min-w-0">
                                        <p className="font-bold text-[#181F26] dark:text-[#E6EDF3] truncate">{rt.name}</p>
                                        <p className="text-xs text-[#64748B] dark:text-[#9BA7B4] mt-0.5 truncate">{rt.description}</p>
                                    </div>
                                </div>
                                <div className="c2s-accordion-metrics-grid-2">
                                    <div className="c2s-accordion-metric">
                                        <span className="c2s-accordion-metric-value" style={{ color: rt.color }}>{rt.permissions.length}</span>
                                        <span className="c2s-accordion-metric-label">Permissions</span>
                                    </div>
                                    <div className="c2s-accordion-metric">
                                        <span className="c2s-accordion-metric-value">{rt.workerCount}</span>
                                        <span className="c2s-accordion-metric-label">Workers</span>
                                    </div>
                                    <span className="c2s-accordion-chevron" aria-hidden="true">
                                        <svg className={`w-4 h-4 transition-transform duration-150 ${isTemplateOpen ? 'rotate-180' : ''}`} viewBox="0 0 24 24" fill="currentColor"><path d="M7 10l5 5 5-5z" /></svg>
                                    </span>
                                </div>
                            </button>
                            {isTemplateOpen && (
                                <div className="border-t border-[#E2E8E5] dark:border-[#2A323D] px-6 py-5">
                                    <p className="text-xs font-bold text-gray-500 uppercase tracking-widest mb-3">Permissions in this template</p>
                                    <div className="flex flex-wrap gap-2">
                                        {rt.permissions.map(pk => {
                                            const p = C2S_PERMISSIONS.find(x => x.key === pk);
                                            return (
                                                <div key={pk} className="flex flex-col border border-gray-100 rounded-xl px-3 py-2" style={{ background: 'var(--bg-subtle)' }}>
                                                    <span className="text-[11px] font-mono font-semibold text-gray-800">{pk}</span>
                                                    {p && <span className="text-[10px] text-gray-400 mt-0.5">{p.description}</span>}
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>
                            )}
                        </div>
                        );
                    })}
                </div>
            )}

            {view === 'workers' && (
                <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden" style={{ boxShadow: '0 1px 4px rgba(0,0,0,0.06)' }}>
                    <div className="px-6 py-4 border-b border-gray-50">
                        <p className="text-sm font-bold text-gray-800">All C2S Permissions</p>
                        <p className="text-xs text-gray-400 mt-0.5">Component-level access matrix</p>
                    </div>
                    {permGroups.map(group => {
                        const perms = C2S_PERMISSIONS.filter(p => p.group === group);
                        return (
                            <div key={group} className="border-t border-gray-50">
                                <div className="px-6 py-2" style={{ background: 'var(--bg-subtle)' }}>
                                    <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">{group}</p>
                                </div>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-0 divide-y divide-gray-50">
                                    {perms.map(p => (
                                        <div key={p.key} className="flex items-center justify-between px-6 py-3">
                                            <div>
                                                <p className="text-[11px] font-mono font-semibold text-gray-800">{p.label}</p>
                                                <p className="text-[10px] text-gray-400">{p.description}</p>
                                            </div>
                                            <span className="text-[9px] font-bold px-2 py-0.5 rounded-full bg-[#FEF3C7] text-[#D97706] ml-4 shrink-0">{p.group}</span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
}

// ─── C2S Groups Tab ───────────────────────────────────────────────────────────
function GroupsTab() {
    const [typeFilter, setTypeFilter] = useState<'All' | 'Community-based' | 'Church-based'>('All');
    const [statusFilter, setStatusFilter] = useState<'All' | 'Open' | 'Full' | 'Closed'>('All');
    const [modeFilter, setModeFilter] = useState<'All' | 'Online' | 'Face-to-Face'>('All');
    const [search, setSearch] = useState('');

    const filtered = COORD_GROUPS.filter(g =>
        (typeFilter === 'All' || g.type === typeFilter) &&
        (statusFilter === 'All' || g.status === statusFilter) &&
        (g.name.toLowerCase().includes(search.toLowerCase()) ||
            g.barangay.toLowerCase().includes(search.toLowerCase()) ||
            (g.satellite ?? '').toLowerCase().includes(search.toLowerCase()))
    );

    const openCount = COORD_GROUPS.filter(g => g.status === 'Open').length;
    const fullCount = COORD_GROUPS.filter(g => g.status === 'Full').length;
    const closedCount = COORD_GROUPS.filter(g => g.status === 'Closed').length;
    const communityCount = COORD_GROUPS.filter(g => g.type === 'Community-based').length;
    const churchCount = COORD_GROUPS.filter(g => g.type === 'Church-based').length;

    return (
        <div>
            <SectionHeader title="C2S Groups" sub="All groups across the ministry — availability, capacity, and type." />
            <div className="c2s-kpi-shell mb-6">
                <div className="c2s-kpi-grid">
                    {[
                        { label: 'Total Groups', value: COORD_GROUPS.length, icon: 'M4 6H2v14c0 1.1.9 2 2 2h14v-2H4V6zm16-4H8c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm0 14H8V4h12v12z' },
                        { label: 'Open', value: openCount, icon: 'M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z' },
                        { label: 'Full', value: fullCount, icon: 'M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5c-1.66 0-3 1.34-3 3s1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5C6.34 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5z' },
                        { label: 'Closed', value: closedCount, icon: 'M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z' },
                        { label: 'Community-based', value: communityCount, icon: 'M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z' },
                    ].map(s => (
                        <div key={s.label} className="kpi-card c2s-kpi-card bg-white rounded-2xl border border-[#E2E8E5]">
                            <div className="c2s-kpi-card-top">
                                <p className="c2s-kpi-label">{s.label}</p>
                                <div className="kpi-icon-badge c2s-kpi-badge">
                                    <svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor"><path d={s.icon} /></svg>
                                </div>
                            </div>
                            <div className="c2s-kpi-bottom">
                                <p className="kpi-value c2s-kpi-number">{s.value}</p>
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 mb-5">
                <div className="relative w-full sm:w-64">
                    <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><circle cx="11" cy="11" r="8" /><path strokeLinecap="round" d="M21 21l-4.35-4.35" /></svg>
                    <input type="text" placeholder="Search group, barangay, or satellite..." value={search} onChange={e => setSearch(e.target.value)}
                        className="pl-9 pr-3 py-2 text-xs border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0E5B52] w-full bg-white" />
                </div>
                <CustomSelect value={typeFilter} onChange={e => setTypeFilter(e.target.value as any)}
                    className="text-xs border border-gray-200 rounded-xl px-3 py-2 bg-white focus:outline-none focus:ring-2 focus:ring-[#D97706] text-gray-700">
                    <option value="All">All Types</option>
                    <option value="Community-based">Community-based</option>
                    <option value="Church-based">Church-based</option>
                </CustomSelect>
                <CustomSelect value={modeFilter} onChange={e => setModeFilter(e.target.value as any)}
                    className="text-xs border border-gray-200 rounded-xl px-3 py-2 bg-white focus:outline-none focus:ring-2 focus:ring-[#D97706] text-gray-700">
                    <option value="All">All Meeting Modes</option>
                    <option value="Online">Online C2S</option>
                    <option value="Face-to-Face">Face-to-Face C2S</option>
                </CustomSelect>
                <CustomSelect value={statusFilter} onChange={e => setStatusFilter(e.target.value as any)}
                    className="text-xs border border-gray-200 rounded-xl px-3 py-2 bg-white focus:outline-none focus:ring-2 focus:ring-[#D97706] text-gray-700">
                    <option value="All">All Statuses</option>
                    <option value="Open">Open</option>
                    <option value="Full">Full</option>
                    <option value="Closed">Closed</option>
                </CustomSelect>
                <span className="ml-auto text-xs text-gray-400">{filtered.length} group{filtered.length !== 1 ? 's' : ''}</span>
            </div>

            {/* Mobile cards */}
            <div className="sm:hidden bg-white rounded-2xl border border-gray-100 divide-y divide-gray-100 overflow-hidden" style={{ boxShadow: '0 1px 4px rgba(0,0,0,0.06)' }}>
                {filtered.length === 0 && <div className="p-12 text-center text-sm text-gray-400">No groups found</div>}
                {filtered.map(g => {
                    const pct = Math.round((g.members / g.capacity) * 100);
                    return (
                        <div key={g.id} className="p-4 flex flex-col gap-2">
                            <div className="flex items-center justify-between gap-2">
                                <span className="font-bold text-gray-900 text-sm leading-tight">{g.name}</span>
                                <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full shrink-0 text-white ${g.status === 'Open' ? 'bg-[#16a34a]' : g.status === 'Full' ? 'bg-[#e67700]' : 'bg-gray-400'}`}>{g.status}</span>
                            </div>
                            <div className="flex items-center gap-2">
                                <div className="w-6 h-6 rounded-full flex items-center justify-center text-white text-[9px] font-black shrink-0" style={{ background: g.mentorColor }}>{g.mentorInitials}</div>
                                <span className="text-xs text-gray-600">{g.mentor}</span>
                                <span className={`ml-auto text-[10px] font-semibold px-2 py-0.5 rounded-full ${g.type === 'Community-based' ? 'bg-[#0284C7] text-white' : 'bg-[#1971c2] text-white'}`}>{g.type}</span>
                            </div>
                            <p className="text-xs text-gray-500">{g.type === 'Church-based' ? (g.satellite ?? '—') : g.barangay} · {g.schedule}</p>
                            <div className="flex items-center gap-2">
                                <div className="flex-1 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                                    <div className="h-full rounded-full" style={{ width: `${pct}%`, background: pct >= 100 ? '#e67700' : '#0284C7' }} />
                                </div>
                                <span className="text-xs text-gray-600">{g.members}/{g.capacity}</span>
                                <span className={`text-xs font-bold ${g.availableSlots > 0 ? 'text-[#0284C7]' : 'text-[#e67700]'}`}>{g.availableSlots} open</span>
                            </div>
                        </div>
                    );
                })}
            </div>
            {/* Desktop table */}
            <div className="hidden sm:block bg-white rounded-2xl border border-gray-100 overflow-hidden" style={{ boxShadow: '0 1px 4px rgba(0,0,0,0.06)' }}>
                <div className="overflow-x-auto">
                    <table className="w-full table-auto text-xs">
                        <colgroup>
                            <col className="w-[15%]" />
                            <col className="w-[14%]" />
                            <col className="w-[11%]" />
                            <col className="w-[13%]" />
                            <col className="w-[11%]" />
                            <col className="w-[7%]" />
                            <col className="w-[7%]" />
                            <col className="w-[9%]" />
                            <col className="w-[13%]" />
                        </colgroup>
                        <thead>
                            <tr className="table-header-row">
                                {['Group', 'Mentor'].map((h) => (
                                    <th key={h} className="text-left text-[12px] font-bold uppercase tracking-widest px-6 py-4">{h}</th>
                                ))}
                                {typeFilter === 'All' && (
                                    <th className="text-left text-[12px] font-bold uppercase tracking-widest px-6 py-4">Barangay / Satellite</th>
                                )}
                                {typeFilter === 'Community-based' && (
                                    <th className="text-left text-[12px] font-bold uppercase tracking-widest px-6 py-4">Barangay</th>
                                )}
                                {typeFilter === 'Church-based' && (
                                    <th className="text-left text-[12px] font-bold uppercase tracking-widest px-6 py-4">Satellite</th>
                                )}
                                {['Type', 'Members', 'Capacity', 'Available', 'Status', 'Schedule'].map(h => (
                                    <th key={h} className="text-left text-[12px] font-bold uppercase tracking-widest px-6 py-4">{h}</th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {filtered.map(g => {
                                const pct = Math.round((g.members / g.capacity) * 100);
                                return (
                                    <tr key={g.id} className="transition-colors">
                                        <td className="px-6 py-4 font-bold text-[#181F26] dark:text-[#E6EDF3] text-left">{g.name}</td>
                                        <td className="px-6 py-4 text-left">
                                            <div className="flex items-center justify-start gap-2">
                                                <div className="w-6 h-6 rounded-full flex items-center justify-center text-white text-[9px] font-black shrink-0" style={{ background: g.mentorColor }}>{g.mentorInitials}</div>
                                                <span className="font-semibold text-[#181F26] dark:text-[#E6EDF3]">{g.mentor}</span>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4 text-[#64748B] dark:text-[#9BA7B4] text-left">
                                            {g.type === 'Church-based' ? (g.satellite ?? '—') : g.barangay}
                                        </td>
                                        <td className="px-6 py-4 text-left">
                                            <span className={`inline-flex items-center justify-center text-[10px] font-semibold px-2.5 py-1 rounded-full leading-none ${g.type === 'Community-based' ? 'bg-[#0284C7] text-white' : 'bg-[#1971c2] text-white'}`}>{g.type}</span>
                                        </td>
                                        <td className="px-6 py-4 text-left">
                                            <div className="flex items-center justify-start gap-2">
                                                <div className="w-16 h-1.5 bg-gray-100 rounded-full overflow-hidden shrink-0">
                                                    <div className="h-full rounded-full" style={{ width: `${pct}%`, background: pct >= 100 ? '#e67700' : '#0284C7' }} />
                                                </div>
                                                <span className="font-semibold text-[#64748B] dark:text-[#9BA7B4] tabular-nums">{g.members}</span>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4 text-left text-[#64748B] dark:text-[#9BA7B4] tabular-nums">{g.capacity}</td>
                                        <td className="px-6 py-4 text-left font-bold tabular-nums" style={{ color: g.availableSlots > 0 ? '#0284C7' : '#e67700' }}>{g.availableSlots}</td>
                                        <td className="px-6 py-4 text-left">
                                            <span className={`inline-flex items-center justify-center text-[10px] font-bold px-2.5 py-1 rounded-full leading-none text-white ${g.status === 'Open' ? 'bg-[#16a34a]' : g.status === 'Full' ? 'bg-[#e67700]' : 'bg-gray-400'}`}>{g.status}</span>
                                        </td>
                                        <td className="px-6 py-4 text-[#64748B] dark:text-[#9BA7B4] text-left">{g.schedule}</td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                    {filtered.length === 0 && <div className="p-12 text-center text-sm text-gray-400">No groups found</div>}
                </div>
            </div>
        </div>
    );
}

// ─── Potential Mentees Tab ────────────────────────────────────────────────────
function PotentialMenteesTab() {
    const [deptFilter, setDeptFilter] = useState('All');
    const [statusFilter, setStatusFilter] = useState('All');
    const [search, setSearch] = useState('');

    const statuses = ['All', 'New', 'Waiting for Assignment', 'Assigned to Mentor', 'Interview Scheduled', 'Interview Completed', 'Accepted'];

    const STATUS_STYLE: Record<string, string> = {
        'New': 'bg-[#1971c2] text-white',
        'Waiting for Assignment': 'bg-[#FEF3C7] text-[#B45309] border border-[#FDE68A]',
        'Assigned to Mentor': 'bg-[#D97706] text-white',
        'Interview Scheduled': 'bg-[#D97706] text-white',
        'Interview Completed': 'bg-[#0284C7] text-white',
        'Accepted': 'bg-[#16a34a] text-white',
    };

    const filtered = MH_POTENTIAL_MENTEES.filter(m =>
        (deptFilter === 'All' || m.cluster === deptFilter) &&
        (statusFilter === 'All' || m.status === statusFilter) &&
        (m.name.toLowerCase().includes(search.toLowerCase()) || m.barangay.toLowerCase().includes(search.toLowerCase()))
    );

    return (
        <div>
            <SectionHeader title="Potential Mentees" sub="All incoming potential mentees across every department." />
            <div className="c2s-kpi-shell mb-6">
                <div className="c2s-kpi-grid">
                    {[
                        { label: 'Total', value: MH_POTENTIAL_MENTEES.length, icon: 'M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5c-1.66 0-3 1.34-3 3s1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5C6.34 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5z' },
                        { label: 'New', value: MH_POTENTIAL_MENTEES.filter(m => m.status === 'New').length, icon: 'M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z' },
                        { label: 'Accepted', value: MH_POTENTIAL_MENTEES.filter(m => m.status === 'Accepted').length, icon: 'M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z' },
                    ].map(s => (
                        <div key={s.label} className="kpi-card c2s-kpi-card bg-white rounded-2xl border border-[#E2E8E5]">
                            <div className="c2s-kpi-card-top">
                                <p className="c2s-kpi-label">{s.label}</p>
                                <div className="kpi-icon-badge c2s-kpi-badge">
                                    <svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor"><path d={s.icon} /></svg>
                                </div>
                            </div>
                            <div className="c2s-kpi-bottom">
                                <p className="kpi-value c2s-kpi-number">{s.value}</p>
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 mb-5">
                <div className="relative w-full sm:w-64">
                    <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><circle cx="11" cy="11" r="8" /><path strokeLinecap="round" d="M21 21l-4.35-4.35" /></svg>
                    <input type="text" placeholder="Search name or barangay..." value={search} onChange={e => setSearch(e.target.value)}
                        className="pl-9 pr-3 py-2 text-xs border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0E5B52] w-full bg-white" />
                </div>
                <MinistryDeptSelect value={deptFilter} onChange={setDeptFilter} />
                <CustomSelect value={statusFilter} onChange={e => setStatusFilter(e.target.value)}
                    className="text-xs border border-gray-200 rounded-xl px-3 py-2 bg-white focus:outline-none focus:ring-2 focus:ring-[#D97706] text-gray-700">
                    {statuses.map(s => <option key={s} value={s}>{s === 'All' ? 'All Statuses' : s}</option>)}
                </CustomSelect>
                <span className="ml-auto text-xs text-gray-400">{filtered.length} result{filtered.length !== 1 ? 's' : ''}</span>
            </div>

            {/* Mobile cards */}
            <div className="sm:hidden bg-white rounded-2xl border border-gray-100 divide-y divide-gray-100 overflow-hidden" style={{ boxShadow: '0 1px 4px rgba(0,0,0,0.06)' }}>
                {filtered.length === 0 && <div className="p-12 text-center text-sm text-gray-400">No potential mentees found</div>}
                {filtered.map(m => (
                    <div key={m.id} className="p-4 flex flex-col gap-2">
                        <div className="flex items-center gap-2.5">
                            <div className="w-9 h-9 rounded-full flex items-center justify-center text-white text-[9px] font-black shrink-0" style={{ background: avatarColor(m.id) }}>{m.initials}</div>
                            <div className="flex-1 min-w-0">
                                <p className="font-semibold text-gray-900 truncate">{m.name}</p>
                                <p className="text-[10px] text-gray-400">{m.age} · {m.gender} · {m.barangay}</p>
                            </div>
                            <span className={`inline-flex items-center whitespace-nowrap leading-none text-[10px] font-bold px-2.5 py-1 rounded-full shrink-0 ${STATUS_STYLE[m.status] ?? 'bg-gray-100 text-gray-600'}`}>{m.status}</span>
                        </div>
                        <div className="flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-gray-500">
                            <span>{m.cluster}</span>
                            <span>{m.coordinator}</span>
                            {m.mentor !== '—' && <span>{m.mentor}</span>}
                        </div>
                        <div className="flex items-center justify-between gap-2">
                            <span className={`inline-flex items-center whitespace-nowrap leading-none text-[10px] font-bold px-2.5 py-1 rounded-full ${m.source === 'From C2S Group Finder' ? 'bg-[#E0F2FE] text-[#0369A1]' : 'bg-[#FEF3C7] text-[#D97706]'}`}>
                                {m.source === 'From C2S Group Finder' ? 'Finder' : 'Recommended'}
                            </span>
                            <span className="text-[10px] text-gray-400">{m.dateSubmitted}</span>
                        </div>
                    </div>
                ))}
            </div>
            {/* Desktop table */}
            <div className="hidden sm:block bg-white rounded-2xl border border-gray-100 overflow-hidden" style={{ boxShadow: '0 1px 4px rgba(0,0,0,0.06)' }}>
                <div className="overflow-x-auto">
                    <table className="w-full table-auto text-xs">
                        <colgroup>
                            <col className="w-[15%]" />
                            <col className="w-[5%]" />
                            <col className="w-[7%]" />
                            <col className="w-[9%]" />
                            <col className="w-[11%]" />
                            <col className="w-[11%]" />
                            <col className="w-[9%]" />
                            <col className="w-[10%]" />
                            <col className="w-[14%]" />
                            <col className="w-[9%]" />
                        </colgroup>
                        <thead>
                            <tr className="table-header-row">{['Name', 'Age', 'Gender', 'Cluster', 'Coordinator', 'Mentor', 'Barangay', 'Source', 'Status', 'Submitted'].map(h => (
                                <th key={h} className="text-left text-[12px] font-bold uppercase tracking-widest px-6 py-4">{h}</th>
                            ))}</tr>
                        </thead>
                        <tbody>
                            {filtered.map(m => (
                                <tr key={m.id} className="transition-colors">
                                    <td className="px-6 py-4 text-left">
                                        <div className="flex items-center justify-start gap-2">
                                            <div className="w-7 h-7 rounded-full flex items-center justify-center text-white text-[9px] font-black shrink-0" style={{ background: avatarColor(m.id) }}>{m.initials}</div>
                                            <span className="font-bold text-[#181F26] dark:text-[#E6EDF3]">{m.name}</span>
                                        </div>
                                    </td>
                                    <td className="px-6 py-4 text-[#64748B] dark:text-[#9BA7B4] text-left tabular-nums">{m.age}</td>
                                    <td className="px-6 py-4 text-[#64748B] dark:text-[#9BA7B4] text-left">{m.gender}</td>
                                    <td className="px-6 py-4 text-[#181F26] dark:text-[#E6EDF3] font-semibold text-left">{m.cluster}</td>
                                    <td className="px-6 py-4 text-[#64748B] dark:text-[#9BA7B4] text-left">{m.coordinator}</td>
                                    <td className="px-6 py-4 text-[#64748B] dark:text-[#9BA7B4] text-left">{m.mentor}</td>
                                    <td className="px-6 py-4 text-[#64748B] dark:text-[#9BA7B4] text-left">{m.barangay}</td>
                                    <td className="px-6 py-4 text-left">
                                        <span className={`inline-flex items-center justify-center leading-none text-[10px] font-bold px-2.5 py-1 rounded-full ${m.source === 'From C2S Group Finder' ? 'bg-[#E0F2FE] text-[#0369A1]' : 'bg-[#FEF3C7] text-[#D97706]'}`}>
                                            {m.source === 'From C2S Group Finder' ? 'Finder' : 'Recommended'}
                                        </span>
                                    </td>
                                    <td className="px-6 py-4 text-left">
                                        <span className={`inline-flex items-center justify-center leading-none text-[10px] font-bold px-2.5 py-1 rounded-full ${STATUS_STYLE[m.status] ?? 'bg-gray-100 text-gray-600'}`}>{m.status}</span>
                                    </td>
                                    <td className="px-6 py-4 text-[#64748B] dark:text-[#9BA7B4] text-left tabular-nums">{m.dateSubmitted}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                    {filtered.length === 0 && <div className="p-12 text-center text-sm text-gray-400">No potential mentees found</div>}
                </div>
            </div>
        </div>
    );
}

// ─── Active Mentees Tab ───────────────────────────────────────────────────────
function ActiveMenteesTab() {
    const [clusterFilter, setClusterFilter] = useState('All');
    const [search, setSearch] = useState('');
    const [showAddModal, setShowAddModal] = useState(false);
    const [localMentees, setLocalMentees] = useState<MHActiveMentee[]>(() => [...MH_ACTIVE_MENTEES_LIST]);
    const [toastMsg, setToastMsg] = useState<string | null>(null);

    const filtered = localMentees.filter(m =>
        (clusterFilter === 'All' || m.cluster === clusterFilter) &&
        (m.name.toLowerCase().includes(search.toLowerCase()) || m.barangay.toLowerCase().includes(search.toLowerCase()))
    );

    function handleAddSuccess(newMentee: Mentee) {
        // Convert Mentee shape to MHActiveMentee shape
        const mhMentee: MHActiveMentee = {
            id: newMentee.id,
            initials: newMentee.initials,
            name: newMentee.name,
            cluster: newMentee.assignedGroup ?? 'General',
            coordinator: '—',
            mentor: '—',
            barangay: '—',
            module: newMentee.module ?? 'Module 1',
            progress: newMentee.progress ?? 0,
        };
        setLocalMentees(prev => [mhMentee, ...prev]);
        setToastMsg(`${newMentee.name} successfully added as a mentee.`);
        setTimeout(() => setToastMsg(null), 4000);
    }

    return (
        <div>
            {/* Add Mentee Modal */}
            {showAddModal && (
                <AddMenteeModal
                    defaultGroup="Orchard Residences"
                    onClose={() => setShowAddModal(false)}
                    onSuccess={handleAddSuccess}
                />
            )}

            {/* Success Toast */}
            {toastMsg && (
                <div
                    role="status"
                    aria-live="polite"
                    className="fixed bottom-6 right-6 z-[10000] flex items-center gap-3 bg-white border border-gray-200 shadow-2xl rounded-2xl px-5 py-3.5 animate-in fade-in slide-in-from-bottom-4 duration-300"
                    style={{ boxShadow: '0 10px 30px rgba(0,0,0,0.15)' }}
                >
                    <div className="w-8 h-8 rounded-full bg-green-100 flex items-center justify-center text-green-600 shrink-0">
                        <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor">
                            <path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z" />
                        </svg>
                    </div>
                    <div>
                        <p className="text-sm font-bold text-gray-900 leading-tight">Mentee Added</p>
                        <p className="text-xs text-gray-500 mt-0.5">{toastMsg}</p>
                    </div>
                    <button
                        onClick={() => setToastMsg(null)}
                        className="ml-2 text-gray-400 hover:text-gray-700 p-1 text-base leading-none transition-colors"
                        aria-label="Dismiss"
                    >×</button>
                </div>
            )}

            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 mb-6">
                <div>
                    <h1 className="text-[1.75rem] font-extrabold tracking-[0.02em] uppercase text-gray-900 leading-tight">Mentees</h1>
                    <p className="text-sm text-gray-400 mt-1">All active mentees across every department and ministry.</p>
                </div>
                <button
                    type="button"
                    onClick={() => setShowAddModal(true)}
                    className="inline-flex items-center justify-center gap-1.5 h-[2.375rem] px-[1.125rem] py-2 bg-[#0E5B52] hover:bg-[#09423B] focus:outline-none focus:ring-4 focus:ring-[#0E5B52]/25 text-white font-semibold rounded-[0.625rem] text-[0.8125rem] leading-none transition-all shadow-sm shrink-0 self-start sm:self-auto active:scale-95 cursor-pointer"
                >
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z" />
                    </svg>
                    Add Mentee
                </button>
            </div>

            {/* Stats */}
            <div className="c2s-kpi-shell mb-6">
                <div className="c2s-kpi-grid">
                    {[
                        { label: 'Total Active', value: localMentees.length, icon: 'M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5c-1.66 0-3 1.34-3 3s1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5C6.34 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5z' },
                        { label: 'Departments', value: MH_CLUSTERS.length, icon: 'M4 6H2v14c0 1.1.9 2 2 2h14v-2H4V6zm16-4H8c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm0 14H8V4h12v12z' },
                        { label: 'Mentors', value: MH_ALL_MENTORS.filter(m => m.status === 'Active').length, icon: 'M12 1L3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-9-4z' },
                        { label: 'Avg Progress', value: Math.round(localMentees.reduce((s, m) => s + (m.progress ?? 0), 0) / (localMentees.length || 1)) + '%', icon: 'M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z' },
                    ].map(s => (
                        <div key={s.label} className="kpi-card c2s-kpi-card bg-white rounded-2xl border border-[#E2E8E5]">
                            <div className="c2s-kpi-card-top">
                                <p className="c2s-kpi-label">{s.label}</p>
                                <div className="kpi-icon-badge c2s-kpi-badge">
                                    <svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor"><path d={s.icon} /></svg>
                                </div>
                            </div>
                            <div className="c2s-kpi-bottom">
                                <p className="kpi-value c2s-kpi-number">{s.value}</p>
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 mb-5">
                <div className="relative w-full sm:w-64">
                    <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><circle cx="11" cy="11" r="8" /><path strokeLinecap="round" d="M21 21l-4.35-4.35" /></svg>
                    <input type="text" placeholder="Search name or barangay..." value={search} onChange={e => setSearch(e.target.value)}
                        className="pl-9 pr-3 py-2 text-xs border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0E5B52] w-full bg-white" />
                </div>
                <MinistryDeptSelect value={clusterFilter} onChange={setClusterFilter} />
                <span className="ml-auto text-xs text-gray-400">{filtered.length} mentees</span>
            </div>

            {/* Mobile cards */}
            <div className="sm:hidden bg-white rounded-2xl border border-gray-100 divide-y divide-gray-100 overflow-hidden" style={{ boxShadow: '0 1px 4px rgba(0,0,0,0.06)' }}>
                {filtered.length === 0 && <div className="p-12 text-center text-sm text-gray-400">No active mentees found</div>}
                {filtered.map(m => (
                    <div key={m.id} className="p-4 flex flex-col gap-2">
                        <div className="flex items-center gap-2.5">
                            <div className="w-9 h-9 rounded-full flex items-center justify-center text-white text-[9px] font-black shrink-0" style={{ background: avatarColor(m.id) }}>{m.initials}</div>
                            <div className="flex-1 min-w-0">
                                <p className="font-semibold text-gray-900 truncate">{m.name}</p>
                                <p className="text-[10px] text-gray-400 truncate">{m.barangay ?? '—'} · {m.cluster ?? '—'}</p>
                            </div>
                        </div>
                        <p className="text-xs text-gray-500">{m.coordinator ?? '—'} · {m.mentor ?? '—'}</p>
                        <div>
                            <p className="text-[10px] text-gray-400 mb-1">{m.module ?? '—'}</p>
                            <div className="flex items-center gap-2">
                                <div className="flex-1 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                                    <div className="h-full rounded-full" style={{ width: `${m.progress ?? 0}%`, background: '#D97706' }} />
                                </div>
                                <span className="text-xs font-semibold text-gray-700">{m.progress ?? 0}%</span>
                            </div>
                        </div>
                    </div>
                ))}
            </div>
            {/* Desktop table */}
            <div className="hidden sm:block bg-white rounded-2xl border border-gray-100 overflow-hidden" style={{ boxShadow: '0 1px 4px rgba(0,0,0,0.06)' }}>
                <div className="overflow-x-auto">
                    <table className="w-full table-auto text-xs">
                        <colgroup>
                            <col className="w-[20%]" />
                            <col className="w-[11%]" />
                            <col className="w-[16%]" />
                            <col className="w-[16%]" />
                            <col className="w-[12%]" />
                            <col className="w-[11%]" />
                            <col className="w-[14%]" />
                        </colgroup>
                        <thead>
                            <tr className="table-header-row">{['Name', 'Cluster', 'Coordinator', 'Mentor', 'Barangay', 'Module', 'Progress'].map(h => (
                                <th key={h} className="text-left text-[12px] font-bold uppercase tracking-widest px-6 py-4">{h}</th>
                            ))}</tr>
                        </thead>
                        <tbody>
                            {filtered.map(m => (
                                <tr key={m.id} className="transition-colors">
                                    <td className="px-6 py-4 text-left">
                                        <div className="flex items-center justify-start gap-2">
                                            <div className="w-7 h-7 rounded-full flex items-center justify-center text-white text-[9px] font-black shrink-0" style={{ background: avatarColor(m.id) }}>{m.initials}</div>
                                            <span className="font-bold text-[#181F26] dark:text-[#E6EDF3]">{m.name}</span>
                                        </div>
                                    </td>
                                    <td className="px-6 py-4 text-[#181F26] dark:text-[#E6EDF3] font-semibold text-left">{m.cluster ?? '—'}</td>
                                    <td className="px-6 py-4 text-[#64748B] dark:text-[#9BA7B4] text-left">{m.coordinator ?? '—'}</td>
                                    <td className="px-6 py-4 text-[#64748B] dark:text-[#9BA7B4] text-left">{m.mentor ?? '—'}</td>
                                    <td className="px-6 py-4 text-[#64748B] dark:text-[#9BA7B4] text-left">{m.barangay ?? '—'}</td>
                                    <td className="px-6 py-4 text-[#64748B] dark:text-[#9BA7B4] text-left">{m.module ?? '—'}</td>
                                    <td className="px-6 py-4 text-left">
                                        <div className="flex items-center justify-start gap-2">
                                            <div className="flex-1 h-1.5 bg-gray-100 rounded-full overflow-hidden min-w-[56px]">
                                                <div className="h-full rounded-full" style={{ width: `${m.progress ?? 0}%`, background: '#D97706' }} />
                                            </div>
                                            <span className="text-[11px] font-semibold text-[#64748B] dark:text-[#9BA7B4] shrink-0 tabular-nums">{m.progress ?? 0}%</span>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                    {filtered.length === 0 && <div className="p-12 text-center text-sm text-gray-400">No active mentees found</div>}
                </div>
            </div>
        </div>
    );
}

// ─── C2S Home Groups Tab ──────────────────────────────────────────────────────
function C2SHomeTab({
    homeGroups,
    onUpdateHomeGroupStatus,
}: {
    homeGroups: AdminHomeGroup[];
    onUpdateHomeGroupStatus: (id: string, status: 'Approved' | 'Rejected') => void;
}) {
    const [filter, setFilter] = useState<'All' | HomeGroupStatus>('All');
    const [homeSearch, setHomeSearch] = useState('');
    const [confirmAction, setConfirmAction] = useState<{ id: string; action: 'approve' | 'reject'; name: string } | null>(null);

    const STATUS_STYLE: Record<string, string> = {
        'Pending': 'bg-[#FEF3C7] text-[#B45309] border border-[#FDE68A]',
        'Approved': 'bg-[#16a34a] text-white',
        'Recommended': 'bg-[#D97706] text-white',
        'Rejected': 'bg-red-100 text-red-700 border border-red-200',
    };
    const filtered = homeGroups.filter(h =>
        (filter === 'All' || h.status === filter) &&
        (homeSearch === '' || h.name.toLowerCase().includes(homeSearch.toLowerCase()) || h.barangay.toLowerCase().includes(homeSearch.toLowerCase()))
    );

    return (
        <div>
            {/* Confirmation dialog */}
            <ConfirmModal
                open={Boolean(confirmAction)}
                variant={confirmAction?.action === 'reject' ? 'danger' : 'default'}
                icon={confirmAction?.action === 'reject' ? 'warning' : 'check'}
                title={confirmAction?.action === 'approve' ? 'Approve Home Group?' : 'Reject Home Group?'}
                description={
                    confirmAction?.action === 'approve' ? (
                        <>
                            Approve <strong className="font-semibold text-[#181F26] dark:text-[#E6EDF3]">{confirmAction?.name}</strong> and list it as an active C2S Home group? The coordinator will be notified.
                        </>
                    ) : (
                        <>
                            Reject <strong className="font-semibold text-[#181F26] dark:text-[#E6EDF3]">{confirmAction?.name}</strong>? The coordinator will be notified of this decision.
                        </>
                    )
                }
                cancelLabel="Cancel"
                confirmLabel={confirmAction?.action === 'approve' ? 'Yes, Approve' : 'Yes, Reject'}
                onCancel={() => setConfirmAction(null)}
                onConfirm={() => {
                    if (!confirmAction) return;
                    onUpdateHomeGroupStatus(
                        confirmAction.id,
                        confirmAction.action === 'approve' ? 'Approved' : 'Rejected'
                    );
                    setConfirmAction(null);
                }}
            />

            <SectionHeader title="C2S Home Groups" sub="Home group applications, approvals, and active C2S Home groups." />
            <div className="c2s-kpi-shell mb-6">
                <div className="c2s-kpi-grid">
                    {[
                        { label: 'Total', value: homeGroups.length, icon: 'M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z' },
                        { label: 'Approved', value: homeGroups.filter(h => h.status === 'Approved').length, icon: 'M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z' },
                        { label: 'Pending', value: homeGroups.filter(h => h.status === 'Pending').length, icon: 'M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z' },
                        { label: 'Recommended', value: homeGroups.filter(h => h.status === 'Recommended').length, icon: 'M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5c-1.66 0-3 1.34-3 3s1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5C6.34 5 5 6.34 5 8s1.34 3 3 3z' },
                    ].map(s => (
                        <div key={s.label} className="kpi-card c2s-kpi-card bg-white rounded-2xl border border-[#E2E8E5]">
                            <div className="c2s-kpi-card-top">
                                <p className="c2s-kpi-label">{s.label}</p>
                                <div className="kpi-icon-badge c2s-kpi-badge">
                                    <svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor"><path d={s.icon} /></svg>
                                </div>
                            </div>
                            <div className="c2s-kpi-bottom">
                                <p className="kpi-value c2s-kpi-number">{s.value}</p>
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 mb-5">
                <div className="relative">
                    <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><circle cx="11" cy="11" r="8" /><path strokeLinecap="round" d="M21 21l-4.35-4.35" /></svg>
                    <input type="text" placeholder="Search home groups..." value={homeSearch} onChange={e => setHomeSearch(e.target.value)}
                        className="pl-9 pr-3 py-2 text-xs border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#D97706] w-56 bg-white" />
                </div>
                <CustomSelect value={filter} onChange={e => setFilter(e.target.value as any)}
                    className="text-xs border border-gray-200 rounded-xl px-3 py-2 bg-white focus:outline-none focus:ring-2 focus:ring-[#D97706] text-gray-700">
                    <option value="All">All Statuses</option>
                    <option value="Pending">Pending</option>
                    <option value="Approved">Approved</option>
                    <option value="Recommended">Recommended</option>
                    <option value="Rejected">Rejected</option>
                </CustomSelect>
                <span className="ml-auto text-xs text-gray-400">{filtered.length} home group{filtered.length !== 1 ? 's' : ''}</span>
            </div>

            {/* Mobile cards */}
            <div className="sm:hidden bg-white rounded-2xl border border-gray-100 divide-y divide-gray-100 overflow-hidden" style={{ boxShadow: '0 1px 4px rgba(0,0,0,0.06)' }}>
                {filtered.length === 0 && <div className="p-12 text-center text-sm text-gray-400">No home groups found</div>}
                {filtered.map(h => (
                    <div key={h.id} className="p-4 flex flex-col gap-2">
                        <div className="flex items-start justify-between gap-2">
                            <div>
                                <p className="font-bold text-gray-900 text-sm">{h.name}</p>
                                <p className="text-xs text-gray-500">{h.barangay} · {h.schedule}</p>
                            </div>
                            <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full shrink-0 ${STATUS_STYLE[h.status]}`}>{h.status}</span>
                        </div>
                        <div className="flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-gray-500">
                            <span>Potential: <span className="font-semibold text-[#D97706]">{h.potential}</span></span>
                            <span>{h.coordinator}</span>
                            <span>{h.submitted}</span>
                        </div>
                        <div className="flex items-center justify-end pt-1">
                            <ActionMenu
                                ariaLabel={`${h.name} actions`}
                                items={[
                                    { label: 'Approve', icon: ActionIcons.approve, tone: 'positive', onClick: () => setConfirmAction({ id: h.id, action: 'approve', name: h.name }) },
                                    { label: 'Reject', icon: ActionIcons.reject, tone: 'destructive', onClick: () => setConfirmAction({ id: h.id, action: 'reject', name: h.name }) },
                                ]}
                            />
                        </div>
                    </div>
                ))}
            </div>
            {/* Desktop table */}
            <div className="hidden sm:block bg-white rounded-2xl border border-gray-100 overflow-hidden" style={{ boxShadow: '0 1px 4px rgba(0,0,0,0.06)' }}>
                <div className="overflow-x-auto">
                    <table className="w-full table-auto text-xs">
                        <colgroup>
                            <col className="w-[19%]" />
                            <col className="w-[12%]" />
                            <col className="w-[13%]" />
                            <col className="w-[8%]" />
                            <col className="w-[16%]" />
                            <col className="w-[13%]" />
                            <col className="w-[12%]" />
                            <col className="w-[7%]" />
                        </colgroup>
                        <thead>
                            <tr className="table-header-row">{['Home Group', 'Barangay', 'Schedule', 'Potential', 'Coordinator', 'Submitted', 'Status', 'Actions'].map((h, idx, arr) => (
                                <th key={h} className={`text-[12px] font-bold uppercase tracking-widest px-6 py-4 ${idx === arr.length - 1 ? 'table-col-center text-center' : 'text-left'}`}>{h}</th>
                            ))}</tr>
                        </thead>
                        <tbody>
                            {filtered.map(h => (
                                <tr key={h.id} className="transition-colors">
                                    <td className="px-6 py-4 font-bold text-[#181F26] dark:text-[#E6EDF3] text-left">{h.name}</td>
                                    <td className="px-6 py-4 text-[#64748B] dark:text-[#9BA7B4] text-left">{h.barangay}</td>
                                    <td className="px-6 py-4 text-[#64748B] dark:text-[#9BA7B4] text-left">{h.schedule}</td>
                                    <td className="px-6 py-4 text-left font-semibold text-[#D97706] tabular-nums">{h.potential}</td>
                                    <td className="px-6 py-4 text-[#64748B] dark:text-[#9BA7B4] text-left">{h.coordinator}</td>
                                    <td className="px-6 py-4 text-[#64748B] dark:text-[#9BA7B4] text-left tabular-nums">{h.submitted}</td>
                                    <td className="px-6 py-4 text-left">
                                        <span className={`inline-flex items-center justify-center leading-none text-[10px] font-bold px-2.5 py-1 rounded-full ${STATUS_STYLE[h.status]}`}>{h.status}</span>
                                    </td>
                                    <td className="px-6 py-4 table-col-center text-center">
                                        <ActionMenu
                                            ariaLabel={`${h.name} actions`}
                                            items={[
                                                { label: 'Approve', icon: ActionIcons.approve, tone: 'positive', onClick: () => setConfirmAction({ id: h.id, action: 'approve', name: h.name }) },
                                                { label: 'Reject', icon: ActionIcons.reject, tone: 'destructive', onClick: () => setConfirmAction({ id: h.id, action: 'reject', name: h.name }) },
                                            ]}
                                        />
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                    {filtered.length === 0 && <div className="p-12 text-center text-sm text-gray-400">No home groups found</div>}
                </div>
            </div>
        </div>
    );
}

// ─── Reports Tab ──────────────────────────────────────────────────────────────
function ReportsTab({ reportType }: { reportType: 'growth' | 'ministry' | 'map' }) {
    const [mapFilter, setMapFilter] = useState<'All' | 'Open' | 'Full'>('All');

    const allMapGroups: ClusterMapGroup[] = COORD_GROUPS
        .filter(g => g.type === 'Community-based' && (mapFilter === 'All' || g.status === mapFilter))
        .map((g, i) => ({
            id: g.id, name: g.name, barangay: g.barangay, type: g.type,
            members: g.members, capacity: g.capacity, mentor: g.mentor, status: g.status,
            lat: 14.3294 + (i * 0.008), lng: 120.9367 + (i * 0.006),
        }));

    function handleExportCsv() {
        if (reportType === 'growth') {
            exportToCsv(
                'c2s-growth-analytics.csv',
                ['Month', 'Active Mentees', 'Mentors', 'Groups'],
                ADMIN_GROWTH_DATA.map((d) => [d.month, d.mentees, d.mentors, d.groups]),
            );
            return;
        }
        if (reportType === 'ministry') {
            exportToCsv(
                'c2s-ministry-performance.csv',
                ['Ministry', 'Mentors', 'Groups', 'Mentees (F2F)', 'Mentees (Online)', 'Total Mentees'],
                ADMIN_MINISTRY_PERF.map((r) => [
                    r.name,
                    r.mentors,
                    r.groups,
                    Math.round(r.mentees * 0.65),
                    Math.round(r.mentees * 0.35),
                    r.mentees,
                ]),
            );
            return;
        }
        exportToCsv(
            'c2s-interactive-map-groups.csv',
            ['Group Name', 'Barangay', 'Type', 'Members', 'Capacity', 'Mentor', 'Status'],
            allMapGroups.map((g) => [g.name, g.barangay, g.type, g.members, g.capacity, g.mentor, g.status]),
        );
    }

    return (
        <div>
            <SectionHeader
                title="Reports & Analytics"
                sub="Ministry-wide statistics, growth trends, and interactive maps."
                action={
                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            onClick={handleExportCsv}
                            className="inline-flex items-center justify-center gap-1.5 h-[2.375rem] px-[1.125rem] py-2 text-[0.8125rem] font-semibold text-[#181F26] dark:text-[#E6EDF3] border border-[#E2E8E5] dark:border-[#2A323D] rounded-[0.625rem] bg-white dark:bg-[#1A2026] hover:bg-[#F8FAFC] dark:hover:bg-[#222933] transition-colors leading-none cursor-pointer"
                        >
                            <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor"><path d="M19 9h-4V3H9v6H5l7 7 7-7zm-8 2V5h2v6h1.17L12 13.17 9.83 11H11zm-6 7h14v2H5z" /></svg>
                            Export CSV / Excel
                        </button>
                    </div>
                }
            />

            {/* KPI summary */}
            <div className="c2s-kpi-shell mb-6">
                <div className="c2s-kpi-grid">
                    {[
                        { label: 'Active Mentees', value: MH_ACTIVE_MENTEES_LIST.length, sub: 'In discipleship', icon: 'M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5c-1.66 0-3 1.34-3 3s1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5C6.34 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5z' },
                        { label: 'Active Mentors', value: MH_ALL_MENTORS.filter(m => m.status === 'Active').length, sub: 'Across ministries', icon: 'M12 1L3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-9-4z' },
                        { label: 'Clusters', value: MH_CLUSTERS.length, sub: 'Active clusters', icon: 'M4 6H2v14c0 1.1.9 2 2 2h14v-2H4V6zm16-4H8c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm0 14H8V4h12v12z' },
                        { label: 'Potential Mentees', value: MH_POTENTIAL_MENTEES.length, sub: 'Awaiting process', icon: 'M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z' },
                    ].map(s => (
                        <div key={s.label} className="kpi-card c2s-kpi-card bg-white rounded-2xl border border-[#E2E8E5]">
                            <div className="c2s-kpi-card-top">
                                <p className="c2s-kpi-label">{s.label}</p>
                                <div className="kpi-icon-badge c2s-kpi-badge">
                                    <svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor"><path d={s.icon} /></svg>
                                </div>
                            </div>
                            <div className="c2s-kpi-bottom">
                                <p className="kpi-value c2s-kpi-number">{s.value}</p>
                                <p className="text-xs text-[#64748B] dark:text-[#9BA7B4] mt-1.5">{s.sub}</p>
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            {reportType === 'growth' && (
                <div className="flex flex-col gap-5">
                    <div className="bg-white rounded-2xl border border-gray-100 p-6" style={{ boxShadow: '0 1px 4px rgba(0,0,0,0.06)' }}>
                        <p className="text-sm font-semibold text-gray-800 mb-4">C2S Growth — Mentees, Mentors & Groups</p>
                        <ResponsiveContainer width="100%" height={240}>
                            <AreaChart data={ADMIN_GROWTH_DATA} margin={{ top: 10, right: 20, left: -16, bottom: 0 }}>
                                <defs>
                                    <linearGradient id="rf1" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#D97706" stopOpacity={0.15} /><stop offset="95%" stopColor="#D97706" stopOpacity={0} /></linearGradient>
                                    <linearGradient id="rf2" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#0284C7" stopOpacity={0.15} /><stop offset="95%" stopColor="#0284C7" stopOpacity={0} /></linearGradient>
                                </defs>
                                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" vertical={false} />
                                <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#9ca3af' }} axisLine={false} tickLine={false} />
                                <YAxis tick={{ fontSize: 11, fill: '#9ca3af' }} axisLine={false} tickLine={false} />
                                <Tooltip contentStyle={TS} />
                                <Legend iconType="plainline" iconSize={14} wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }} />
                                <Area type="monotone" dataKey="mentees" name="Active Mentees" stroke="#D97706" strokeWidth={2} fill="url(#rf1)" dot={false} />
                                <Area type="monotone" dataKey="mentors" name="Mentors" stroke="#0284C7" strokeWidth={2} fill="url(#rf2)" dot={false} />
                                <Line type="monotone" dataKey="groups" name="Groups" stroke="#D97706" strokeWidth={2} dot={false} />
                            </AreaChart>
                        </ResponsiveContainer>
                    </div>
                    <div className="bg-white rounded-2xl border border-gray-100 p-6" style={{ boxShadow: '0 1px 4px rgba(0,0,0,0.06)' }}>
                        <p className="text-sm font-semibold text-gray-800 mb-4">Performance by Cluster</p>
                        <ResponsiveContainer width="100%" height={220}>
                            <BarChart data={MH_CLUSTERS.map(c => ({ name: c.name.replace('Cluster ', 'C'), active: c.totalActiveMentees, potential: c.totalPotentialMentees, mentors: c.totalMentors }))} margin={{ top: 10, right: 20, left: -16, bottom: 0 }}>
                                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" vertical={false} />
                                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#9ca3af' }} axisLine={false} tickLine={false} />
                                <YAxis tick={{ fontSize: 11, fill: '#9ca3af' }} axisLine={false} tickLine={false} />
                                <Tooltip contentStyle={TS} />
                                <Legend iconSize={12} wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }} />
                                <Bar dataKey="active" name="Active Mentees" fill="#D97706" radius={[3, 3, 0, 0]} barSize={18} />
                                <Bar dataKey="potential" name="Potential Mentees" fill="#e67700" fillOpacity={0.7} radius={[3, 3, 0, 0]} barSize={18} />
                                <Bar dataKey="mentors" name="Mentors" fill="#0284C7" fillOpacity={0.6} radius={[3, 3, 0, 0]} barSize={18} />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </div>
            )}

            {reportType === 'ministry' && (
                <>
                    {/* Mobile cards */}
                    <div className="sm:hidden bg-white rounded-2xl border border-gray-100 overflow-hidden" style={{ boxShadow: '0 1px 4px rgba(0,0,0,0.06)' }}>
                        <div className="px-4 py-3 border-b border-gray-50">
                            <p className="text-sm font-bold text-gray-800">Ministry Performance Report</p>
                        </div>
                        <div className="divide-y divide-gray-100">
                            {ADMIN_MINISTRY_PERF.map(r => (
                                <div key={r.name} className="p-4 flex flex-col gap-1.5">
                                    <p className="font-semibold text-gray-900">{r.name}</p>
                                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs">
                                        <span><span className="text-gray-400">Mentors: </span><span className="font-semibold text-[#0284C7]">{r.mentors}</span></span>
                                        <span><span className="text-gray-400">Groups: </span><span className="font-semibold text-[#D97706]">{r.groups}</span></span>
                                        <span><span className="text-gray-400">F2F: </span><span className="text-gray-600">{Math.round(r.mentees * 0.65)}</span></span>
                                        <span><span className="text-gray-400">Online: </span><span className="text-gray-600">{Math.round(r.mentees * 0.35)}</span></span>
                                        <span><span className="text-gray-400">Total: </span><span className="font-bold text-gray-900">{r.mentees}</span></span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                    {/* Desktop table */}
                    <div className="hidden sm:block overflow-x-auto bg-white rounded-2xl border border-gray-100 overflow-hidden" style={{ boxShadow: '0 1px 4px rgba(0,0,0,0.06)' }}>
                        <div className="px-6 py-4 border-b border-gray-50">
                            <p className="text-sm font-bold text-gray-800">Ministry Performance Report</p>
                        </div>
                        <div className="overflow-x-auto">
                            <table className="w-full table-auto text-xs">
                                <colgroup>
                                    <col className="w-[25%]" />
                                    <col className="w-[13%]" />
                                    <col className="w-[13%]" />
                                    <col className="w-[16%]" />
                                    <col className="w-[17%]" />
                                    <col className="w-[16%]" />
                                </colgroup>
                                <thead>
                                    <tr className="table-header-row">{['Ministry', 'Mentors', 'Groups', 'Mentees (F2F)', 'Mentees (Online)', 'Total Mentees'].map(h => (
                                        <th key={h} className="text-left text-[12px] font-bold uppercase tracking-widest px-6 py-4">{h}</th>
                                    ))}</tr>
                                </thead>
                                <tbody>
                                    {ADMIN_MINISTRY_PERF.map(r => (
                                        <tr key={r.name} className="transition-colors">
                                            <td className="px-6 py-4 font-bold text-[#181F26] dark:text-[#E6EDF3] text-left">{r.name}</td>
                                            <td className="px-6 py-4 text-[#64748B] dark:text-[#9BA7B4] font-semibold text-left tabular-nums">{r.mentors}</td>
                                            <td className="px-6 py-4 text-[#64748B] dark:text-[#9BA7B4] font-semibold text-left tabular-nums">{r.groups}</td>
                                            <td className="px-6 py-4 text-[#64748B] dark:text-[#9BA7B4] text-left tabular-nums">{Math.round(r.mentees * 0.65)}</td>
                                            <td className="px-6 py-4 text-[#64748B] dark:text-[#9BA7B4] text-left tabular-nums">{Math.round(r.mentees * 0.35)}</td>
                                            <td className="px-6 py-4 font-bold text-[#181F26] dark:text-[#E6EDF3] text-left tabular-nums">{r.mentees}</td>
                                        </tr>
                                    ))}
                                    <tr className="table-total-row">
                                        <td className="px-6 py-4 font-bold text-[#181F26] dark:text-[#E6EDF3] text-left">Total</td>
                                        <td className="px-6 py-4 font-bold text-[#181F26] dark:text-[#E6EDF3] text-left tabular-nums">{ADMIN_MINISTRY_PERF.reduce((s, r) => s + r.mentors, 0)}</td>
                                        <td className="px-6 py-4 font-bold text-[#181F26] dark:text-[#E6EDF3] text-left tabular-nums">{ADMIN_MINISTRY_PERF.reduce((s, r) => s + r.groups, 0)}</td>
                                        <td className="px-6 py-4 font-bold text-[#181F26] dark:text-[#E6EDF3] text-left tabular-nums">{Math.round(ADMIN_MINISTRY_PERF.reduce((s, r) => s + r.mentees, 0) * 0.65)}</td>
                                        <td className="px-6 py-4 font-bold text-[#181F26] dark:text-[#E6EDF3] text-left tabular-nums">{Math.round(ADMIN_MINISTRY_PERF.reduce((s, r) => s + r.mentees, 0) * 0.35)}</td>
                                        <td className="px-6 py-4 font-bold text-[#181F26] dark:text-[#E6EDF3] text-left tabular-nums">{ADMIN_MINISTRY_PERF.reduce((s, r) => s + r.mentees, 0)}</td>
                                    </tr>
                                </tbody>
                            </table>
                        </div>
                    </div>
                </>
            )}

            {reportType === 'map' && (
                <div>
                    <div className="flex flex-wrap gap-2 mb-4">
                        <CustomSelect
                            value={mapFilter}
                            onChange={e => setMapFilter(e.target.value as any)}
                            className="min-w-[180px]"
                        >
                            <option value="All">All Community-based</option>
                            <option value="Open">Available</option>
                            <option value="Full">Full</option>
                        </CustomSelect>
                    </div>
                    <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden mb-4 map-container" style={{ boxShadow: '0 1px 4px rgba(0,0,0,0.06)' }}>
                        <ClusterMapDynamic groups={allMapGroups} accentColor="#047857" />
                    </div>
                    <div className="flex items-center gap-6 mb-4">
                        <div className="flex items-center gap-2"><div className="w-4 h-4 rounded-full bg-[#047857]" /><span className="text-xs text-gray-600 font-medium">Community-based</span></div>
                        <p className="text-xs text-gray-400 ml-auto">Click a marker for group details</p>
                    </div>
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                        {allMapGroups.map(g => (
                            <div key={g.id} className="bg-white rounded-2xl border border-gray-100 p-4 flex items-center gap-4">
                                <div className="w-10 h-10 rounded-full flex items-center justify-center text-white text-xs font-black shrink-0 shadow" style={{ background: '#047857' }}>{g.members}</div>
                                <div className="flex-1 min-w-0">
                                    <p className="font-bold text-gray-900 text-sm">{g.name}</p>
                                    <p className="text-xs text-gray-400 mt-0.5">{g.barangay} · {g.mentor}</p>
                                </div>
                                <div className="text-right shrink-0">
                                    <span className="text-[10px] font-semibold px-2.5 py-1 rounded-full bg-[#E0F2FE] text-[#0369A1]">{g.type}</span>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
}

// ─── Notifications Tab ────────────────────────────────────────────────────────
function NotificationsTab({
    notifs: externalNotifs,
    setNotifs: externalSetNotifs,
}: {
    notifs?: AdminNotification[];
    setNotifs?: React.Dispatch<React.SetStateAction<AdminNotification[]>>;
}) {
    const [localNotifs, setLocalNotifs] = useState<AdminNotification[]>(ADMIN_NOTIFICATIONS);
    const notifs = externalNotifs || localNotifs;
    const setNotifs = externalSetNotifs || setLocalNotifs;
    const [typeFilter, setTypeFilter] = useState<'All' | AdminNotification['type']>('All');
    const unread = notifs.filter(n => !n.read).length;

    const NOTIF_CONFIG: Record<string, { bg: string; color: string; icon: string }> = {
        worker_id: { bg: '#FEF3C7', color: '#D97706', icon: 'M20 4H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 14H4v-6h16v6zm0-10H4V6h16v2z' },
        new_registration: { bg: '#FEF3C7', color: '#D97706', icon: 'M15 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm-9-2V7H4v3H1v2h3v3h2v-3h3v-2H6zm9 4c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z' },
        assignment_update: { bg: '#FEF3C7', color: '#0284C7', icon: 'M12 5V1L7 6l5 5V7c3.31 0 6 2.69 6 6s-2.69 6-6 6-6-2.69-6-6H4c0 4.42 3.58 8 8 8s8-3.58 8-8-3.58-8-8-8z' },
        hub_update: { bg: '#FEF3C7', color: '#0284C7', icon: 'M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z' },
        system_alert: { bg: '#fee2e2', color: '#D97706', icon: 'M1 21h22L12 2 1 21zm12-3h-2v-2h2v2zm0-4h-2v-4h2v4z' },
    };
    const PRIORITY_STYLE: Record<string, string> = {
        high: 'bg-[#fee2e2] text-[#991b1b]',
        medium: 'bg-[#fef9c3] text-[#92400e]',
        low: 'bg-[#f3f4f6] text-[#6b7280]',
    };

    const filtered = notifs.filter(n => typeFilter === 'All' || n.type === typeFilter);

    return (
        <div>
            <div className="flex items-start justify-between mb-6">
                <div>
                    <h1 className="text-[1.75rem] font-extrabold tracking-[0.02em] uppercase text-gray-900 leading-tight">Notifications</h1>
                    <p className="text-sm text-gray-400 mt-1">{unread > 0 ? `${unread} unread` : 'All caught up'}</p>
                </div>
                {unread > 0 && (
                    <button onClick={() => setNotifs(prev => prev.map(n => ({ ...n, read: true })))}
                        className="text-xs font-semibold text-[#D97706] hover:underline">Mark all as read</button>
                )}
            </div>

            <div className="flex flex-col gap-3">
                {notifs.map(n => {
                    const cfg = NOTIF_CONFIG[n.type] ?? NOTIF_CONFIG.system_alert;
                    return (
                        <div key={n.id}
                            onClick={() => setNotifs(prev => prev.map(x => x.id === n.id ? { ...x, read: true } : x))}
                            className={`bg-white rounded-2xl border px-5 py-4 flex items-start gap-4 cursor-pointer transition-colors ${n.read ? 'border-gray-100' : 'border-[#D97706]/25 shadow-sm'}`}>
                            <div className="w-10 h-10 rounded-full flex items-center justify-center shrink-0" style={{ background: cfg.bg }}>
                                <svg className="w-5 h-5" viewBox="0 0 24 24" fill={cfg.color}><path d={cfg.icon} /></svg>
                            </div>
                            <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2 mb-1">
                                    <p className="text-xs font-bold text-gray-800">{n.title}</p>
                                    <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full ${PRIORITY_STYLE[n.priority]}`}>{n.priority}</span>
                                    {!n.read && <span className="text-[9px] font-bold px-2 py-0.5 rounded-full bg-[#FEF3C7] text-[#D97706]">New</span>}
                                </div>
                                <p className={`text-xs leading-relaxed ${n.read ? 'text-gray-500' : 'text-gray-800'}`}>{n.text}</p>
                                <p className="text-[10px] text-gray-400 mt-1">{n.time}</p>
                            </div>
                            {!n.read && <div className="w-2 h-2 rounded-full bg-[#D97706] shrink-0 mt-1.5" />}
                        </div>
                    );
                })}
                {filtered.length === 0 && (
                    <div className="bg-white rounded-2xl border border-gray-100 p-12 text-center">
                        <p className="text-sm text-gray-400">No notifications found</p>
                    </div>
                )}
            </div>
        </div>
    );
}

// ─── Audit Logs Tab ───────────────────────────────────────────────────────────
function AuditLogsTab({
    logs = AUDIT_LOGS,
}: {
    logs?: AuditLog[];
}) {
    const [typeFilter, setTypeFilter] = useState<'All' | AuditLog['type']>('All');
    const [severityFilter, setSeverityFilter] = useState<'All' | 'info' | 'warning' | 'critical'>('All');
    const [search, setSearch] = useState('');

    const LOG_CONFIG: Record<string, { bg: string; color: string; icon: string }> = {
        user_activity: { bg: '#dbeafe', color: '#1d4ed8', icon: 'M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z' },
        assignment: { bg: '#FEF3C7', color: '#0284C7', icon: 'M12 5V1L7 6l5 5V7c3.31 0 6 2.69 6 6s-2.69 6-6 6-6-2.69-6-6H4c0 4.42 3.58 8 8 8s8-3.58 8-8-3.58-8-8-8z' },
        rbac_change: { bg: '#FEF3C7', color: '#D97706', icon: 'M12 1L3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-9-4z' },
        worker_id: { bg: '#FEF3C7', color: '#D97706', icon: 'M20 4H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 14H4v-6h16v6zm0-10H4V6h16v2z' },
        group_change: { bg: '#fef9c3', color: '#92400e', icon: 'M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z' },
        church_in: { bg: '#dcfce7', color: '#15803d', icon: 'M12 3L2 12h3v8h6v-5h2v5h6v-8h3L12 3zm0 2.7L19 12v7h-4v-5H9v5H5v-7l7-6.3z' },
        system: { bg: '#f3f4f6', color: '#6b7280', icon: 'M19.14 12.94c.04-.3.06-.61.06-.94s-.02-.64-.07-.94l2.03-1.58a.49.49 0 0 0 .12-.61l-1.92-3.32a.49.49 0 0 0-.59-.22l-2.39.96a7.03 7.03 0 0 0-1.62-.94l-.36-2.54A.484.484 0 0 0 14 4h-3.84c-.24 0-.43.17-.47.41l-.36 2.54c-.59.24-1.13.57-1.62.94l-2.39-.96a.48.48 0 0 0-.59.22L2.74 8.87a.47.47 0 0 0 .12.61l2.03 1.58c-.05.3-.07.62-.07.94s.02.64.07.94l-2.03 1.58a.47.47 0 0 0-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.37 1.04.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.47-.41l.36-2.54c.59-.24 1.13-.57 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32a.47.47 0 0 0-.12-.61l-2.01-1.58zM12 15.6c-1.98 0-3.6-1.62-3.6-3.6s1.62-3.6 3.6-3.6 3.6 1.62 3.6 3.6-1.62 3.6-3.6 3.6z' },
    };

    const SEVERITY_STYLE: Record<string, string> = {
        info: 'bg-[#dbeafe] text-[#1d4ed8]',
        warning: 'bg-[#fef9c3] text-[#92400e]',
        critical: 'bg-[#fee2e2] text-[#991b1b]',
    };

    const TYPE_LABELS: Record<string, string> = {
        user_activity: 'User Activity',
        assignment: 'Assignment',
        rbac_change: 'RBAC Change',
        worker_id: 'Worker ID',
        group_change: 'Group Change',
        church_in: 'Church-in',
        system: 'System',
    };

    const filtered = logs.filter(l =>
        (typeFilter === 'All' || l.type === typeFilter) &&
        (severityFilter === 'All' || l.severity === severityFilter) &&
        (l.actor.toLowerCase().includes(search.toLowerCase()) ||
            l.action.toLowerCase().includes(search.toLowerCase()) ||
            l.target.toLowerCase().includes(search.toLowerCase()))
    );

    return (
        <div>
            <SectionHeader title="Audit Logs" sub="Track all user activity, RBAC changes, assignment history, and system events." />

            {/* Summary pills */}
            <div className="c2s-kpi-shell mb-6">
                <div className="c2s-kpi-grid">
                    {[
                        { label: 'Total Events', value: logs.length, icon: 'M9 5H7c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h10c1.1 0 2-.9 2-2V7c0-1.1-.9-2-2-2h-2c0-1.1-.9-2-2-2s-2 .9-2 2zm2 0h2v1h-2V5z' },
                        { label: 'Church-ins', value: logs.filter(l => l.type === 'church_in').length, icon: 'M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z' },
                        { label: 'Critical', value: logs.filter(l => l.severity === 'critical').length, icon: 'M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z' },
                        { label: 'Warnings', value: logs.filter(l => l.severity === 'warning').length, icon: 'M1 21h22L12 2 1 21zm12-3h-2v-2h2v2zm0-4h-2v-4h2v4z' },
                        { label: 'RBAC Changes', value: logs.filter(l => l.type === 'rbac_change').length, icon: 'M12 1L3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-9-4z' },
                    ].map(s => (
                        <div key={s.label} className="kpi-card c2s-kpi-card bg-white rounded-2xl border border-[#E2E8E5]">
                            <div className="c2s-kpi-card-top">
                                <p className="c2s-kpi-label">{s.label}</p>
                                <div className="kpi-icon-badge c2s-kpi-badge">
                                    <svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor"><path d={s.icon} /></svg>
                                </div>
                            </div>
                            <div className="c2s-kpi-bottom">
                                <p className="kpi-value c2s-kpi-number">{s.value}</p>
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            {/* Filters */}
            <div className="flex flex-wrap items-center gap-2 mb-5">
                <div className="relative w-full sm:w-auto">
                    <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><circle cx="11" cy="11" r="8" /><path strokeLinecap="round" d="M21 21l-4.35-4.35" /></svg>
                    <input type="text" placeholder="Search actor, action, target..." value={search} onChange={e => setSearch(e.target.value)}
                        className="pl-9 pr-3 py-2 text-xs border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#D97706] w-full sm:w-60 bg-white" />
                </div>
                <CustomSelect value={typeFilter} onChange={e => setTypeFilter(e.target.value as any)}
                    className="text-xs border border-gray-200 rounded-xl px-3 py-2 bg-white focus:outline-none focus:ring-2 focus:ring-[#D97706] text-gray-700">
                    <option value="All">All Types</option>
                    <option value="church_in">Church-in</option>
                    <option value="user_activity">User Activity</option>
                    <option value="assignment">Assignment</option>
                    <option value="rbac_change">Permission Change</option>
                    <option value="worker_id">Worker ID</option>
                    <option value="group_change">Group Change</option>
                    <option value="system">System</option>
                </CustomSelect>
                <CustomSelect value={severityFilter} onChange={e => setSeverityFilter(e.target.value as any)}
                    className="text-xs border border-gray-200 rounded-xl px-3 py-2 bg-white focus:outline-none focus:ring-2 focus:ring-[#D97706] text-gray-700">
                    <option value="All">All Statuses</option>
                    <option value="info">Info</option>
                    <option value="warning">Warning</option>
                    <option value="critical">Critical</option>
                </CustomSelect>
                <span className="ml-auto text-xs text-gray-400">{filtered.length} event{filtered.length !== 1 ? 's' : ''}</span>
            </div>

            {/* Log list */}
            <div className="flex flex-col gap-2">
                {filtered.map(l => {
                    const cfg = LOG_CONFIG[l.type] ?? LOG_CONFIG.system;
                    return (
                        <div key={l.id} className={`bg-white rounded-2xl border p-4 flex items-start gap-4 ${l.severity === 'critical' ? 'border-red-100' : l.severity === 'warning' ? 'border-yellow-100' : 'border-gray-100'}`}
                            style={{ boxShadow: '0 1px 3px rgba(0,0,0,0.04)' }}>
                            <div className="w-9 h-9 rounded-full flex items-center justify-center shrink-0" style={{ background: cfg.bg }}>
                                <svg className="w-4 h-4" viewBox="0 0 24 24" fill={cfg.color}><path d={cfg.icon} /></svg>
                            </div>
                            <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2 flex-wrap mb-1">
                                    <div className="w-6 h-6 rounded-full flex items-center justify-center text-white text-[9px] font-black shrink-0" style={{ background: l.actorColor }}>{l.actorInitials}</div>
                                    <span className="text-xs font-bold text-gray-900">{l.actor}</span>
                                    <span className="text-xs text-gray-400">→</span>
                                    <span className="text-xs font-semibold text-gray-700">{l.action}</span>
                                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full" style={{ background: cfg.bg, color: cfg.color }}>{TYPE_LABELS[l.type]}</span>
                                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full capitalize ${SEVERITY_STYLE[l.severity]}`}>{l.severity}</span>
                                </div>
                                <p className="text-xs text-gray-600 leading-relaxed">
                                    <span className="font-semibold text-gray-800">{l.target}</span> — {l.detail}
                                </p>
                                <p className="text-[10px] text-gray-400 mt-1">{l.timestamp}</p>
                            </div>
                        </div>
                    );
                })}
                {filtered.length === 0 && (
                    <div className="bg-white rounded-2xl border border-gray-100 p-12 text-center">
                        <p className="text-sm text-gray-400">No audit logs found</p>
                    </div>
                )}
            </div>
        </div>
    );
}

// ─── Role Template Row (used inside Settings RBAC section) ───────────────────
function RoleTemplateRow({ rt }: { rt: typeof ROLE_TEMPLATES[0] }) {
    const [expanded, setExpanded] = useState(false);
    return (
        <div className="c2s-accordion-card overflow-hidden">
            <button
                type="button"
                className={`c2s-accordion-header w-full text-left cursor-pointer ${expanded ? 'is-open' : ''}`}
                onClick={() => setExpanded(p => !p)}>
                <div className="c2s-accordion-title-btn flex items-center gap-3 min-w-0">
                    <div className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0" style={{ background: rt.color + '18' }}>
                        <svg width="14" height="14" viewBox="0 0 24 24" fill={rt.color}><path d="M12 1L3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-9-4z" /></svg>
                    </div>
                    <div className="min-w-0">
                        <p className="text-sm font-bold text-[#181F26] dark:text-[#E6EDF3] truncate">{rt.name}</p>
                        <p className="text-xs text-[#64748B] dark:text-[#9BA7B4] truncate">{rt.description}</p>
                    </div>
                </div>
                <div className="c2s-accordion-metrics-grid-2">
                    <div className="c2s-accordion-metric">
                        <span className="c2s-accordion-metric-value" style={{ color: rt.color }}>{rt.permissions.length}</span>
                        <span className="c2s-accordion-metric-label">Permissions</span>
                    </div>
                    <div className="c2s-accordion-metric">
                        <span className="c2s-accordion-metric-value">{rt.workerCount}</span>
                        <span className="c2s-accordion-metric-label">Workers</span>
                    </div>
                    <span className="c2s-accordion-chevron" aria-hidden="true">
                        <svg className={`w-4 h-4 transition-transform duration-150 ${expanded ? 'rotate-180' : ''}`} viewBox="0 0 24 24" fill="currentColor"><path d="M7 10l5 5 5-5z" /></svg>
                    </span>
                </div>
            </button>
            {expanded && (
                <div className="px-6 py-4 border-t border-[#E2E8E5] dark:border-[#2A323D]">
                    <p className="text-[9px] font-bold text-gray-400 uppercase tracking-widest mb-2">Permissions</p>
                    <div className="flex flex-wrap gap-1.5">
                        {rt.permissions.map(pk => {
                            const p = C2S_PERMISSIONS.find(x => x.key === pk);
                            return (
                                <div key={pk} className="bg-white border border-gray-100 rounded-lg px-2.5 py-1.5">
                                    <p className="text-[10px] font-mono font-semibold text-gray-700">{pk}</p>
                                    {p && <p className="text-[9px] text-gray-400 mt-0.5">{p.description}</p>}
                                </div>
                            );
                        })}
                    </div>
                </div>
            )}
        </div>
    );
}

// ─── Subdivisions Section Component ─────────────────────────────────────────
const HOA_DATA = [
    { barangay: 'Burol I', subs: ['Town & Country Ph. 1', 'Windward Hills'] },
    { barangay: 'Burol III', subs: ['Acacia Homes', 'Tierra Verde', 'Windsor Homes'] },
    { barangay: 'Burol', subs: ['Amaris Homes Dasma Ph. 2', 'Chester Place', 'Corner Stone', 'Cresent Hills', 'Summerwind Village Phase IV', 'Villa Isabel Village', 'Villa Nicasia'] },
    { barangay: 'Fatima I', subs: ['Umakap Ka'] },
    { barangay: 'Langkaan I', subs: ['Abot Kamay', 'Cedarwood', 'Grand Garden Villas', 'Kazari Residence', 'Westwood Highlands', 'Pamela Homes', 'Pueblo Cillo', 'Tierra Vista Ayana Ph. 1', 'Tierra Vista Ayana Ph. 2', 'Tierra Vista', 'Villa Elena Ph. 1', 'Villa Elena Ph. 2', 'Village Park', 'Ville De Soleil Ph. 1', 'Ville De Soleil Ph. 2', 'West Beverly Hills'] },
    { barangay: 'Langkaan II', subs: ['Cityhomes Resortville 1', 'Cityhomes Resortville 2', 'Greenbreze Village 1', 'Greenbreze Village 2', 'Valle Verde', 'Solar Homes Ph. 3'] },
    { barangay: 'Paliparan I', subs: ['Carissa Homes Dasmariñas', 'Dasmariñas Royale Village', 'Greenwoods Village Ph. 1', 'La Meseta', 'Nostalji Enclave', 'Pacific Parkplace Village', 'San Marino Square', 'Terra Alta Homes', 'Tierra Bonita', 'The Island Park'] },
    { barangay: 'Paliparan II', subs: ['Camella Dasmariñas', 'Mabuhay Homes 2000 Ph. 1,2&4', 'Mabuhay Homes 2000 Ph. 3', 'Amalfi', 'St. Joseph Ridge View'] },
    { barangay: 'Paliparan III', subs: ['Bahay Karangalan', 'Bahay Katuparan', 'Mabuhay City Dasmariñas Ph. 1-4', 'Ph. 2 Extension Mabuhay City'] },
    { barangay: 'Sabang', subs: ['Dasmariñas Townsville', 'Dexterville Classic', 'Golden Ville 1', 'Golden Ville 2', 'Greensborough', 'Sunnydale Homes', 'Sunrise Hills', 'United Southplains'] },
    { barangay: 'Salawag', subs: ['Armstrong Village', 'Avida Residences Dasmariñas', 'Avida Sta. Cecilia', 'City of San Marino', 'Diamond Village (Dasma 2)', 'Fairway View', 'Golden City Dasma 1 Ph. 1-5', 'Golden City Dasma 3 Ph. 6,7&8', 'Golden City Dasma 4 Ph. 9&10', 'Greenmeadows @ The Orchard', 'Mabuhay Homes 2000 Ph. V', 'North & South Dasma Garden Villas', 'Raintree (Raintree & Oakridge)', 'San Marino Classic', 'San Marino Heights', 'Avida Sta. Catalina Village Ph. 1', 'Avida Sta. Catalina Village Ph. 2', 'Avida Sta. Catalina Village Ph. 3', 'The Promenade Residences', 'Upehco', 'Viva Homes Estates', 'Westridge Residences'] },
    { barangay: 'Salitran I', subs: ['Da-Ra Homes', 'Diamond Village', 'Southfields Executive Village'] },
    { barangay: 'Salitran II', subs: ['Amaris Homes Dasma Ph. 1', 'Arcontica Village', 'Cresta Bonita', 'Fiesta South', 'Ivory Crest Village', 'Sunny Crest Village', 'United Southplains', 'Villa Remedios'] },
    { barangay: 'Salitran III', subs: ["Cardinal's Dasmariñas Village Ph. 1", "First United Homeowners Ass. Inc. Cardinal's Dasmariñas Village Ph. 2", 'Molino Homes', 'Munting Nayon', 'South Garden Homes', 'St. Anthony Village', 'Summer Meadows', 'Summerwind Village 1', 'Summerwind Village 2', 'Summerwind Village 3'] },
    { barangay: 'Salitran IV', subs: ['Andrea Ville Homes Ph. 1', 'Andrea Ville Homes Ph. 2', 'Garden Grove', 'Mango Village', 'South Meridian Ph. 1', 'South Meridian Ph. 2', 'South Meridian Ph. 3', 'Town & Country Ph. 2'] },
    { barangay: 'Sampaloc I', subs: ["Cardinal's Dasmaville", 'Kingsland Village', 'Metrogate Dasmariñas II', 'Doña Mercedes Village', 'La Mediterranea'] },
    { barangay: 'Sampaloc II', subs: ['Caragao', 'Don Gregorio Heights I', 'Greenfield Heights', 'Regency Executive Townhomes', 'Washington Place', 'Mahogany', 'Blessed Ville', 'Greensite', '11th Avenue', 'Munting Antipolo'] },
    { barangay: 'Sampaloc III', subs: ['Airmens Village', 'Carmel Heights Royale', 'Cityview II Dasmariñas', 'Fatima Heights', 'Gawad Kalinga SMDC Bayanihan Village', 'Greenbreze Village 4', 'Greenwoods', 'Ligayaville', "Seamen's Village", 'Villa Linda'] },
    { barangay: 'Sampaloc IV', subs: ['Bahay Pangarap 2000', 'Cityhomes Dasmariñas', 'St. Charbel South', 'University Hills Estate'] },
    { barangay: 'San Agustin I', subs: ['Metrogate Dasmariñas', "Robinson's Vineyard Ph. 2", "Robinson's Vineyard Ph. 3", "Robinson's Vineyard Ph. 4", 'Solar Homes Ph. 1', 'Solar Homes Ph. 2', 'Vine Village', 'The Villas @ Dasmariñas Highland', 'Greenbreze Village 3'] },
    { barangay: 'San Agustin II', subs: ['Augustine Grove', 'Manuela Ville', 'Southcrest Village', 'Via Verde Village'] },
    { barangay: 'San Agustin III', subs: ['Villa Catalina', 'Villa Luisa Homes Ph. 1', 'Villa Luisa Homes Ph. 2', 'Villa Luisa Homes Ph. 3', 'Villa Luisa Homes Ph. 4'] },
    { barangay: 'San Jose', subs: ['Del Remedios', 'Emerald Crest', 'Fiesta Homes', 'Lagmay', 'Medina Ville', 'Satellite Homes I', 'Satellite Homes 2', 'Satellite Homes 3', "St. Mary's Homes", 'United Southplains', 'Vista Bonita', 'Wood Estate'] },
    { barangay: 'San Manuel II', subs: ['Congressional South'] },
    { barangay: 'San Nicolas II', subs: ['Dexterville Royale'] },
    { barangay: 'Saint Peter I', subs: ['Postal Village'] },
    { barangay: 'Zone I-B', subs: ['Agustina Village', 'Don Gregorio Heights II', 'San Lorenzo Heights'] },
    { barangay: 'Zone III', subs: ['Dasmariñas Executive Village', 'Deniella Homes', 'Roseville Subdivision', 'Kahaya'] },
];

// ─── Shared Validation Helpers ───────────────────────────────────────────────

/** Inline field error message */
function FieldError({ msg }: { msg: string }) {
    return (
        <p className="text-xs text-red-500 font-medium flex items-center gap-1">
            <svg className="w-3 h-3 shrink-0" viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z" />
            </svg>
            {msg}
        </p>
    );
}

/** Inline save success */
function SavedBadge() {
    return (
        <p className="text-xs text-green-600 font-semibold flex items-center gap-1">
            <svg className="w-3 h-3 shrink-0" viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z" />
            </svg>
            Saved successfully
        </p>
    );
}

/** Generic confirmation dialog for any delete/remove action */
function ConfirmDialog({
    title, message, warning,
    confirmLabel = 'Yes, Remove',
    onConfirm, onCancel,
}: {
    title: string;
    message: React.ReactNode;
    warning?: string;
    confirmLabel?: string;
    confirmColor?: string;
    onConfirm: () => void;
    onCancel: () => void;
}) {
    return (
        <ConfirmModal
            open
            variant="danger"
            icon="trash"
            title={title}
            description={message}
            extra={
                warning ? (
                    <p className="text-xs font-medium text-[#E11D48] text-center">{warning}</p>
                ) : undefined
            }
            cancelLabel="Cancel"
            confirmLabel={confirmLabel}
            onConfirm={onConfirm}
            onCancel={onCancel}
        />
    );
}

// ─── Base Barangay Data and City Helpers ─────────────────────────────────────
const BASE_BARANGAY_DATA: Record<string, string[]> = {
    'Dasmariñas City': [
        'Burol', 'Burol I', 'Burol II', 'Burol III', 'Datu Esmael',
        'Emmanuel Bergado I', 'Emmanuel Bergado II',
        'Fatima I', 'Fatima II', 'Fatima III', 'H-2',
        'Langkaan I', 'Langkaan II', 'Luzviminda I', 'Luzviminda II',
        'Paliparan I', 'Paliparan II', 'Paliparan III', 'Sabang',
        'Saint Peter I', 'Saint Peter II', 'Salawag',
        'Salitran I', 'Salitran II', 'Salitran III', 'Salitran IV',
        'Sampaloc I', 'Sampaloc II', 'Sampaloc III', 'Sampaloc IV', 'Sampaloc V',
        'San Agustin I', 'San Agustin II', 'San Agustin III',
        'San Andres I', 'San Andres II',
        'San Antonio De Padua I', 'San Antonio De Padua II',
        'San Dionisio', 'San Esteban', 'San Francisco I', 'San Francisco II',
        'San Isidro Labrador I', 'San Isidro Labrador II',
        'San Jose', 'San Juan', 'San Lorenzo Ruiz I', 'San Lorenzo Ruiz II',
        'San Luis I', 'San Luis II', 'San Manuel I', 'San Manuel II', 'San Mateo',
        'San Miguel I', 'San Miguel II', 'San Nicolas I', 'San Nicolas II',
        'San Roque', 'San Simon',
        'Santa Cristina I', 'Santa Cristina II', 'Santa Cruz I', 'Santa Cruz II',
        'Santa Fe', 'Santa Lucia', 'Santa Maria',
        'Santo Cristo', 'Santo Niño I', 'Santo Niño II',
        'Victoria Reyes', 'Zone I', 'Zone I-B', 'Zone II', 'Zone III', 'Zone IV',
    ],
    'Silang': [
        'Acacia', 'Adlas', 'Anahaw I', 'Anahaw II',
        'Balite I', 'Balite II', 'Balubad', 'Banaba', 'Batas',
        'Biga I', 'Biga II', 'Biluso', 'Bucal', 'Buho', 'Bulihan',
        'Cabangaan', 'Carmen',
        'Hoyo', 'Hukay', 'Iba', 'Inchican',
        'Ipil I', 'Ipil II', 'Kalubkob', 'Kaong',
        'Lalaan I', 'Lalaan II', 'Litlit', 'Lucsuhin', 'Lumil',
        'Maguyam', 'Malabag', 'Malaking Tatyao', 'Mataas Na Burol', 'Munting Ilog',
        'Narra I', 'Narra II', 'Narra III',
        'Paligawan', 'Pasong Langka',
        'Poblacion Barangay I', 'Poblacion Barangay II', 'Poblacion Barangay III',
        'Poblacion Barangay IV', 'Poblacion Barangay V',
        'Pooc I', 'Pooc II', 'Pulong Bunga', 'Pulong Saging', 'Puting Kahoy',
        'Sabutan', 'San Miguel I', 'San Miguel II', 'San Vicente I', 'San Vicente II',
        'Santol', 'Tartaria', 'Tibig', 'Toledo',
        'Tubuan I', 'Tubuan II', 'Tubuan III', 'Ulat', 'Yakal',
    ],
    'Trece Martires City': [
        'Aguado', 'Cabezas', 'Cabuco', 'Conchu', 'De Ocampo',
        'Gregorio', 'Hugo Perez', 'Inocencio', 'Lallana',
        'Lapidario', 'Luciano', 'Osorio', 'San Agustin',
    ],
};

const CITY_COLORS: Record<string, { bg: string; text: string; border: string }> = {
    'Dasmariñas City': { bg: '#FEF3C7', text: '#D97706', border: '#FDE68A' },
    'Silang': { bg: '#FEF3C7', text: '#D97706', border: '#d4c9f9' },
    'Trece Martires City': { bg: '#FEF3C7', text: '#0284C7', border: '#a7f3e0' },
    'Tagaytay City': { bg: '#fef3c7', text: '#92400E', border: '#fde68a' },
    'Tagaytay': { bg: '#fef3c7', text: '#92400E', border: '#fde68a' },
    'General Trias': { bg: '#FEF3C7', text: '#0369a1', border: '#bae6fd' },
    'Imus City': { bg: '#fce7f3', text: '#be185d', border: '#fbcfe8' },
    'Bacoor City': { bg: '#ecfdf5', text: '#1E293B', border: '#a7f3d0' },
};

function getCityColor(city: string) {
    if (CITY_COLORS[city]) return CITY_COLORS[city];
    return { bg: '#f0fdf4', text: '#15803d', border: '#bbf7d0' };
}

function getMergedBarangays(satellites: SatelliteChurch[], customAdditions: Record<string, string[]> = {}): Record<string, string[]> {
    const data: Record<string, string[]> = {};

    // Base data
    Object.keys(BASE_BARANGAY_DATA).forEach(c => {
        data[c] = [...BASE_BARANGAY_DATA[c]];
    });

    // Merge from satellites (including dynamic cities like Tagaytay City, etc.)
    satellites.forEach(sat => {
        const cityName = sat.city || (sat.name.toLowerCase().includes('tagaytay') ? 'Tagaytay City' : 'Dasmariñas City');
        if (!data[cityName]) {
            data[cityName] = [];
        }
        if (sat.barangay && !data[cityName].includes(sat.barangay)) {
            data[cityName] = [sat.barangay, ...data[cityName]];
        }
    });

    // Custom additions
    Object.keys(customAdditions).forEach(c => {
        if (!data[c]) data[c] = [];
        customAdditions[c].forEach(b => {
            if (!data[c].includes(b)) data[c].push(b);
        });
    });

    return data;
}

// ─── Subdivisions Section ─────────────────────────────────────────────────────
function SubdivisionsSection({ onSave, saved }: { onSave: () => void; saved: boolean }) {
    const { satellites } = useSatellites();
    const mergedBarangayData = getMergedBarangays(satellites);
    const [barangayFilter, setBarangayFilter] = useState('');
    const [subsDropdown, setSubsDropdown] = useState('');
    const [newSubName, setNewSubName] = useState('');
    const [newSubBrgy, setNewSubBrgy] = useState('');
    const [addError, setAddError] = useState('');
    const [confirmRemove, setConfirmRemove] = useState<{ sub: string; barangay: string } | null>(null);

    const selectedGroup = HOA_DATA.find(g => g.barangay === barangayFilter);
    const totalSubs = HOA_DATA.reduce((s, g) => s + g.subs.length, 0);
    const allSubs = HOA_DATA.flatMap(g => g.subs.map(s => s.toLowerCase()));

    function handleAdd() {
        const trimmed = newSubName.trim();
        if (!trimmed) { setAddError('Subdivision name cannot be empty.'); return; }
        if (!newSubBrgy) { setAddError('Please select a barangay.'); return; }
        if (allSubs.includes(trimmed.toLowerCase())) { setAddError(`"${trimmed}" already exists.`); return; }
        setNewSubName(''); setNewSubBrgy(''); setAddError('');
        onSave();
    }

    return (
        <>
            {confirmRemove && (
                <ConfirmDialog
                    title="Remove Subdivision?"
                    message={<>Remove <strong>"{confirmRemove.sub}"</strong> from <strong>{confirmRemove.barangay}</strong>?</>}
                    warning="This will remove it from all group location options."
                    onConfirm={() => { setSubsDropdown(''); setConfirmRemove(null); onSave(); }}
                    onCancel={() => setConfirmRemove(null)}
                />
            )}
            <div className="flex flex-col gap-6">
                <div>
                    <h2 className="text-lg font-bold text-[#0F4C45] dark:text-slate-100 leading-snug">Subdivisions</h2>
                    <p className="text-sm text-[#6B665F] dark:text-slate-400 mt-1">Manage subdivisions used for C2S group location mapping. {totalSubs} total entries.</p>
                </div>

                {/* Add new */}
                <form onSubmit={e => { e.preventDefault(); handleAdd(); }} className="flex flex-col gap-1.5">
                    <div className="flex flex-col gap-2.5">
                        <input
                            type="text"
                            value={newSubName}
                            onChange={e => { setNewSubName(e.target.value); if (addError) setAddError(''); }}
                            placeholder="New subdivision name..."
                            className={`w-full bg-transparent border rounded-xl px-4 py-2.5 text-sm text-[#0F4C45] dark:text-slate-100 focus:outline-none focus:ring-2 ${addError ? 'border-red-400 focus:ring-red-300' : 'border-[#E2E8F0] dark:border-[#334155] focus:border-[#0D9488] focus:ring-[#0D9488]/20'}`}
                        />
                        <div className="flex items-center gap-2">
                            <CustomSelect
                                value={newSubBrgy}
                                onChange={e => { setNewSubBrgy(e.target.value); if (addError) setAddError(''); }}
                                className={`flex-1 min-w-0 border rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 bg-white text-gray-700 ${addError && !newSubBrgy ? 'border-red-400 focus:ring-red-300' : 'border-[#E2E8F0] focus:ring-[#0D9488]'}`}
                            >
                                <option value="">Select Barangay</option>
                                {Object.entries(mergedBarangayData).map(([city, brgys]) => (
                                    <optgroup key={city} label={city.toUpperCase()}>
                                        {brgys.map(b => <option key={b} value={b}>{b}</option>)}
                                    </optgroup>
                                ))}
                            </CustomSelect>
                            <button type="submit" className="px-[1.375rem] py-[0.625rem] text-sm font-bold text-white rounded-xl bg-[#0E5B52] hover:bg-[#09423B] focus:outline-none focus:ring-4 focus:ring-[#0E5B52]/25 transition-colors shrink-0 shadow-sm cursor-pointer">Add</button>
                        </div>
                    </div>
                    {addError ? <FieldError msg={addError} /> : saved && <SavedBadge />}
                </form>

                <hr className="my-2 border-[#E2E8F0] dark:border-[#334155]" />

                {/* Browse by barangay */}
                <div className="flex flex-col gap-3">
                    <CustomSelect value={barangayFilter} onChange={e => { setBarangayFilter(e.target.value); setSubsDropdown(''); }}
                        className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#D97706] bg-white text-gray-700">
                        <option value="">— Select a barangay to browse subdivisions —</option>
                        {Object.entries(mergedBarangayData).map(([city, brgys]) => (
                            <optgroup key={city} label={city.toUpperCase()}>
                                {brgys.map(b => {
                                    const hoaGroup = HOA_DATA.find(g => g.barangay === b);
                                    return <option key={b} value={b}>{b}{hoaGroup ? ` (${hoaGroup.subs.length})` : ''}</option>;
                                })}
                            </optgroup>
                        ))}
                    </CustomSelect>

                    {selectedGroup && (
                        <div className="rounded-xl border border-gray-100 overflow-hidden">
                            <div className="px-4 py-2.5 border-b border-gray-100 flex items-center justify-between" style={{ background: 'var(--bg-subtle)' }}>
                                <p className="text-xs font-bold text-gray-600 uppercase tracking-widest">{selectedGroup.barangay}</p>
                                <span className="text-xs text-gray-400">{selectedGroup.subs.length} subdivisions</span>
                            </div>
                            <CustomSelect value={subsDropdown} onChange={e => setSubsDropdown(e.target.value)}
                                className="w-full border-0 border-b border-gray-100 px-4 py-2.5 text-sm focus:outline-none bg-white text-gray-700">
                                <option value="">— Select a subdivision —</option>
                                {selectedGroup.subs.map(s => <option key={s} value={s}>{s}</option>)}
                            </CustomSelect>
                            {subsDropdown && (
                                <div className="flex items-center justify-between px-4 py-3 bg-[#FEF3C7]">
                                    <span className="text-sm font-semibold text-gray-800">{subsDropdown}</span>
                                    <ActionMenu
                                        ariaLabel={`${subsDropdown} actions`}
                                        items={[
                                            { label: 'Remove', icon: ActionIcons.trash, tone: 'destructive', onClick: () => setConfirmRemove({ sub: subsDropdown, barangay: selectedGroup.barangay }) },
                                        ]}
                                    />
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </div>
        </>
    );
}

// ─── Barangays Section Component ──────────────────────────────────────────────
function BarangaysSection({ onSave, saved }: { onSave: () => void; saved: boolean }) {
    const { satellites } = useSatellites();
    const [customAdditions, setCustomAdditions] = useState<Record<string, string[]>>({});
    const [selectedCity, setSelectedCity] = useState('');
    const [selectedBarangay, setSelectedBarangay] = useState('');
    const [newBrgyName, setNewBrgyName] = useState('');
    const [newBrgyCity, setNewBrgyCity] = useState('');
    const [addError, setAddError] = useState('');
    const [confirmRemove, setConfirmRemove] = useState<{ barangay: string; city: string } | null>(null);

    const mergedData = getMergedBarangays(satellites, customAdditions);
    const cities = Object.keys(mergedData);
    const allBarangays = cities.flatMap(c => (mergedData[c] || []).map(b => b.toLowerCase()));

    function handleAdd() {
        const trimmed = newBrgyName.trim();
        const cityTrimmed = newBrgyCity.trim();
        if (!trimmed) { setAddError('Barangay name cannot be empty.'); return; }
        if (!cityTrimmed) { setAddError('Please select or enter a city / municipality.'); return; }
        if (allBarangays.includes(trimmed.toLowerCase())) { setAddError(`"${trimmed}" already exists.`); return; }

        setCustomAdditions(prev => {
            const list = prev[cityTrimmed] ? [...prev[cityTrimmed], trimmed] : [trimmed];
            return { ...prev, [cityTrimmed]: list };
        });
        setNewBrgyName(''); setNewBrgyCity(''); setAddError('');
        onSave();
    }

    function handleSelect(city: string, barangay: string) {
        setSelectedCity(city);
        setSelectedBarangay(barangay);
    }

    function handleClear() {
        setSelectedCity('');
        setSelectedBarangay('');
    }

    return (
        <>
            {confirmRemove && (
                <ConfirmDialog
                    title="Remove Barangay?"
                    message={<>Remove <strong>"{confirmRemove.barangay}"</strong> from <strong>{confirmRemove.city}</strong>?</>}
                    warning="This will remove it from all group and subdivision options."
                    onConfirm={() => { handleClear(); setConfirmRemove(null); onSave(); }}
                    onCancel={() => setConfirmRemove(null)}
                />
            )}
            <div className="flex flex-col gap-6">
                <div>
                    <h2 className="text-lg font-bold text-[#0F4C45] dark:text-slate-100 leading-snug">Barangays</h2>
                    <p className="text-sm text-[#6B665F] dark:text-slate-400 mt-1">
                        {cities.map(c => `${c} (${mergedData[c].length})`).join(' · ')}
                    </p>
                </div>

                {/* Add new */}
                <form onSubmit={e => { e.preventDefault(); handleAdd(); }} className="flex flex-col gap-1.5">
                    <div className="flex flex-wrap sm:flex-nowrap items-center gap-2">
                        <input
                            type="text"
                            value={newBrgyName}
                            onChange={e => { setNewBrgyName(e.target.value); if (addError) setAddError(''); }}
                            placeholder="New barangay name..."
                            className={`flex-1 min-w-[180px] bg-transparent border rounded-xl px-4 py-2.5 text-sm text-[#0F4C45] dark:text-slate-100 focus:outline-none focus:ring-2 ${addError ? 'border-red-400 focus:ring-red-300' : 'border-[#E2E8F0] dark:border-[#334155] focus:border-[#0D9488] focus:ring-[#0D9488]/20'}`}
                        />
                        <CustomSelect
                            value={newBrgyCity}
                            onChange={e => { setNewBrgyCity(e.target.value); if (addError) setAddError(''); }}
                            className={`border rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 bg-white text-gray-700 ${addError && !newBrgyCity ? 'border-red-400 focus:ring-red-300' : 'border-[#E2E8F0] focus:ring-[#0D9488]'}`}
                        >
                            <option value="">Select City / Municipality</option>
                            {cities.map(c => <option key={c} value={c}>{c}</option>)}
                        </CustomSelect>
                        <button type="submit" className="px-[1.375rem] py-[0.625rem] text-sm font-bold text-white rounded-xl bg-[#0E5B52] hover:bg-[#09423B] focus:outline-none focus:ring-4 focus:ring-[#0E5B52]/25 transition-colors shrink-0 shadow-sm cursor-pointer">Add</button>
                    </div>
                    {addError ? <FieldError msg={addError} /> : saved && <SavedBadge />}
                </form>

                <hr className="my-2 border-[#E2E8F0] dark:border-[#334155]" />

                {/* One block per city — non-clickable header + dropdown */}
                <div className="flex flex-col gap-4">
                    {cities.map(city => {
                        const c = getCityColor(city);
                        const isThisSelected = selectedCity === city;
                        const anotherSelected = selectedCity !== '' && selectedCity !== city;

                        return (
                            <div key={city} className={`rounded-xl border overflow-hidden transition-opacity ${anotherSelected ? 'opacity-40 pointer-events-none' : ''}`}
                                style={{ borderColor: c.border }}>
                                {/* Non-clickable city label */}
                                <div className="px-4 py-3 flex items-center justify-between"
                                    style={{ background: c.bg, borderBottom: `1px solid ${c.border}` }}>
                                    <p className="text-sm font-bold uppercase tracking-widest" style={{ color: c.text }}>{city}</p>
                                    <span className="text-xs font-semibold" style={{ color: c.text }}>{mergedData[city].length} barangays</span>
                                </div>
                                {/* Dropdown */}
                                <div className="p-3 bg-white">
                                    <CustomSelect
                                        value={isThisSelected ? selectedBarangay : ''}
                                        onChange={e => e.target.value ? handleSelect(city, e.target.value) : handleClear()}
                                        className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#D97706] bg-white text-gray-700">
                                        <option value="">— Select a barangay —</option>
                                        {mergedData[city].map(b => <option key={b} value={b}>{b}</option>)}
                                    </CustomSelect>
                                </div>
                                {/* Selected action row */}
                                {isThisSelected && selectedBarangay && (
                                    <div className="flex items-center justify-between px-4 py-2.5 border-t border-gray-100" style={{ background: 'var(--bg-subtle)' }}>
                                        <span className="text-sm font-semibold text-gray-800">{selectedBarangay}</span>
                                        <ActionMenu
                                            ariaLabel={`${selectedBarangay} actions`}
                                            items={[
                                                { label: 'Remove', icon: ActionIcons.trash, tone: 'destructive', onClick: () => setConfirmRemove({ barangay: selectedBarangay, city }) },
                                            ]}
                                        />
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>
            </div>
        </>
    );
}

// ─── Satellites Section Component ───────────────────────────────────────────
function SatellitesSection({ onSave, saved }: { onSave: () => void; saved: boolean }) {
    const { satellites, activeSatellites, addSatellite, updateSatellite, deleteSatellite } = useSatellites();
    const [search, setSearch] = useState('');
    const [statusFilter, setStatusFilter] = useState<'All' | 'Active' | 'Inactive'>('All');
    const [showAddModal, setShowAddModal] = useState(false);
    const [editingSat, setEditingSat] = useState<SatelliteChurch | null>(null);
    const [confirmRemove, setConfirmRemove] = useState<SatelliteChurch | null>(null);
    const [toast, setToast] = useState<string | null>(null);

    // Form fields — Satellite Name, Municipality / City, Barangay, and Address
    const [formName, setFormName] = useState('');
    const [formCity, setFormCity] = useState('');
    const [formBarangay, setFormBarangay] = useState('');
    const [formAddress, setFormAddress] = useState('');
    const [formError, setFormError] = useState('');

    const knownCities = Array.from(new Set([
        'Dasmariñas City', 'Silang', 'Trece Martires City', 'Tagaytay City',
        ...satellites.map(s => s.city).filter(Boolean) as string[],
    ]));

    function resetForm() {
        setFormName('');
        setFormCity('Dasmariñas City');
        setFormBarangay('');
        setFormAddress('');
        setFormError('');
    }

    function openAdd() {
        resetForm();
        setShowAddModal(true);
    }

    function openEdit(sat: SatelliteChurch) {
        setEditingSat(sat);
        setFormName(sat.name);
        setFormCity(sat.city || 'Dasmariñas City');
        setFormBarangay(sat.barangay);
        setFormAddress(sat.address || '');
        setFormError('');
    }

    function handleSaveSatellite(e: React.FormEvent) {
        e.preventDefault();
        const name = formName.trim();
        const city = formCity.trim();
        const barangay = formBarangay.trim();
        const address = formAddress.trim();

        if (!name) { setFormError('Satellite Name is required.'); return; }
        if (!city) { setFormError('Municipality / City is required.'); return; }
        if (!barangay) { setFormError('Barangay is required.'); return; }

        if (editingSat) {
            updateSatellite(editingSat.id, {
                name,
                city,
                barangay,
                address,
            });
            setEditingSat(null);
            setToast('Satellite updated successfully.');
        } else {
            addSatellite({
                name,
                city,
                barangay,
                address,
                status: 'Active',
                code: name.replace(/[^a-zA-Z0-9]/g, '').slice(0, 8).toUpperCase() || 'SAT',
                leader: 'Assigned Leader',
            });
            setShowAddModal(false);
            setToast('Satellite successfully added.');
        }

        onSave();
        setTimeout(() => setToast(null), 3500);
    }

    function handleToggleStatus(sat: SatelliteChurch) {
        const nextStatus = sat.status === 'Active' ? 'Inactive' : 'Active';
        updateSatellite(sat.id, { status: nextStatus });
        setToast(`Satellite marked as ${nextStatus}.`);
        onSave();
        setTimeout(() => setToast(null), 3000);
    }

    function confirmDeleteSatellite() {
        if (!confirmRemove) return;
        deleteSatellite(confirmRemove.id);
        setConfirmRemove(null);
        setToast('Satellite removed.');
        onSave();
        setTimeout(() => setToast(null), 3000);
    }

    const filtered = satellites.filter(s => {
        const matchesStatus = statusFilter === 'All' || s.status === statusFilter;
        const q = search.toLowerCase();
        const matchesQuery = !search ||
            s.name.toLowerCase().includes(q) ||
            (s.city && s.city.toLowerCase().includes(q)) ||
            s.barangay.toLowerCase().includes(q) ||
            (s.address && s.address.toLowerCase().includes(q));
        return matchesStatus && matchesQuery;
    });

    const isSatelliteAssigned = (sat: SatelliteChurch): boolean => {
        return COORD_GROUPS.some(g => (g.satellite && g.satellite.toLowerCase() === sat.name.toLowerCase()) || (g.satellite && sat.name.toLowerCase().includes(g.satellite.toLowerCase()))) ||
            C2S_GROUPS.some(g => (g.satelliteName && g.satelliteName === sat.name) || (g.satelliteId === sat.id) || (g.name.toLowerCase().includes(sat.name.toLowerCase())));
    };

    return (
        <>
            {/* Toast */}
            {toast && (
                <div className="fixed bottom-6 right-6 z-[10001] flex items-center gap-3 bg-white border border-gray-200 shadow-2xl rounded-2xl px-5 py-3.5 animate-in fade-in duration-300">
                    <div className="w-8 h-8 rounded-full bg-green-100 flex items-center justify-center text-green-600 shrink-0">
                        <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor"><path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z" /></svg>
                    </div>
                    <p className="text-sm font-semibold text-gray-800">{toast}</p>
                </div>
            )}

            {/* Remove Confirmation */}
            {confirmRemove && (
                <ConfirmDialog
                    title="Remove Satellite?"
                    message={<>Are you sure you want to remove <strong>"{confirmRemove.name}"</strong>?</>}
                    warning={isSatelliteAssigned(confirmRemove) ? 'This satellite is currently assigned to one or more groups. Are you sure you want to remove it?' : undefined}
                    onConfirm={confirmDeleteSatellite}
                    onCancel={() => setConfirmRemove(null)}
                />
            )}

            {/* Add / Edit Modal — with Municipality / City */}
            {(showAddModal || editingSat) && (
                <div className="fixed inset-0 z-[9999] bg-black/55 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-4"
                    onClick={() => { if (!editingSat) setShowAddModal(false); else setEditingSat(null); }}>
                    <div
                        className="rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] flex flex-col overflow-hidden relative border-0"
                        style={{ backgroundColor: 'transparent', border: 'none' }}
                        onClick={e => e.stopPropagation()}
                    >
                        <FormModalHeader
                            title={editingSat ? 'Edit Satellite Church' : 'Add Satellite Church'}
                            subtitle={
                                editingSat
                                    ? 'Update satellite details. Added municipality/city will sync to System Settings Barangays.'
                                    : 'New satellite and its municipality/city will automatically sync to Barangays and Mentor group creation.'
                            }
                            onClose={() => { if (!editingSat) setShowAddModal(false); else setEditingSat(null); }}
                            icon={
                                <svg className="w-4 h-4 sm:w-5 sm:h-5" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                                    <path d="M12 2L8 6v2H4v14h16V8h-4V6l-4-4zm0 2.83L14 6.83V8h-4V6.83l2-2zM6 10h12v10h-4v-5h-4v5H6V10z" />
                                </svg>
                            }
                        />

                        <form id="admin-satellite-form" onSubmit={handleSaveSatellite} className="overflow-y-auto flex-1 min-h-0 bg-white dark:bg-[#1A2026] p-5 sm:p-6 flex flex-col gap-4">
                            {formError && (
                                <div className="p-3 rounded-xl bg-red-50 border border-red-200">
                                    <FieldError msg={formError} />
                                </div>
                            )}

                            {/* Satellite Name */}
                            <div className="flex flex-col gap-1.5">
                                <label className="text-xs font-semibold text-[#181F26] dark:text-slate-200">
                                    Satellite Name <span className="text-[#DC2626]">*</span>
                                </label>
                                <input
                                    type="text"
                                    value={formName}
                                    onChange={e => { setFormName(e.target.value); if (formError) setFormError(''); }}
                                    placeholder="e.g. COG TAGAYTAY"
                                    className="h-10 border border-[#E2E8E5] dark:border-[#2A323D] bg-white dark:bg-[#222933] rounded-[0.625rem] px-3.5 text-sm text-[#181F26] dark:text-[#E6EDF3] focus:outline-none focus:border-[#0284C7] focus:ring-2 focus:ring-[#0284C7]/20 transition-all"
                                />
                            </div>

                            {/* Municipality / City */}
                            <div className="flex flex-col gap-1.5">
                                <label className="text-xs font-semibold text-[#181F26] dark:text-slate-200">
                                    Municipality / City <span className="text-[#DC2626]">*</span>
                                </label>
                                <input
                                    type="text"
                                    list="known-cities-list"
                                    value={formCity}
                                    onChange={e => { setFormCity(e.target.value); if (formError) setFormError(''); }}
                                    placeholder="e.g. Tagaytay City, Dasmariñas City, Silang..."
                                    className="h-10 border border-[#E2E8E5] dark:border-[#2A323D] bg-white dark:bg-[#222933] rounded-[0.625rem] px-3.5 text-sm text-[#181F26] dark:text-[#E6EDF3] focus:outline-none focus:border-[#0284C7] focus:ring-2 focus:ring-[#0284C7]/20 transition-all"
                                />
                                <datalist id="known-cities-list">
                                    {knownCities.map(c => <option key={c} value={c} />)}
                                </datalist>
                            </div>

                            {/* Barangay */}
                            <div className="flex flex-col gap-1.5">
                                <label className="text-xs font-semibold text-[#181F26] dark:text-slate-200">
                                    Barangay <span className="text-[#DC2626]">*</span>
                                </label>
                                <input
                                    type="text"
                                    value={formBarangay}
                                    onChange={e => { setFormBarangay(e.target.value); if (formError) setFormError(''); }}
                                    placeholder="e.g. Tagaytay, Kaybagal, Burol Main..."
                                    className="h-10 border border-[#E2E8E5] dark:border-[#2A323D] bg-white dark:bg-[#222933] rounded-[0.625rem] px-3.5 text-sm text-[#181F26] dark:text-[#E6EDF3] focus:outline-none focus:border-[#0284C7] focus:ring-2 focus:ring-[#0284C7]/20 transition-all"
                                />
                            </div>

                            {/* Address / Location */}
                            <div className="flex flex-col gap-1.5">
                                <label className="text-xs font-semibold text-[#181F26] dark:text-slate-200">Address / Location</label>
                                <input
                                    type="text"
                                    value={formAddress}
                                    onChange={e => setFormAddress(e.target.value)}
                                    placeholder="e.g. Tagaytay Rotonda, Aguinaldo Hwy"
                                    className="h-10 border border-[#E2E8E5] dark:border-[#2A323D] bg-white dark:bg-[#222933] rounded-[0.625rem] px-3.5 text-sm text-[#181F26] dark:text-[#E6EDF3] focus:outline-none focus:border-[#0284C7] focus:ring-2 focus:ring-[#0284C7]/20 transition-all"
                                />
                            </div>
                        </form>

                        <div className="shrink-0 bg-white dark:bg-[#1A2026] border-t border-[#E2E8E5] dark:border-[#2A323D] px-5 sm:px-6 py-3.5 flex items-center justify-end gap-3">
                            <button
                                type="button"
                                onClick={() => { if (!editingSat) setShowAddModal(false); else setEditingSat(null); }}
                                className="px-[1.375rem] py-[0.625rem] text-sm font-bold text-[#181F26] dark:text-[#E6EDF3] bg-white dark:bg-[#1A2026] border border-[#E2E8E5] dark:border-[#2A323D] rounded-xl hover:bg-gray-50 dark:hover:bg-[#222933] focus:outline-none focus:ring-4 focus:ring-[#0284C7]/25 transition-colors cursor-pointer"
                            >
                                Cancel
                            </button>
                            <button
                                type="submit"
                                form="admin-satellite-form"
                                className="px-[1.375rem] py-[0.625rem] text-sm font-bold text-white rounded-xl bg-[#0284C7] hover:bg-[#0369A1] focus:outline-none focus:ring-4 focus:ring-[#0284C7]/25 transition-colors cursor-pointer"
                            >
                                {editingSat ? 'Save Changes' : 'Add Satellite'}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            <div className="flex flex-col gap-6">
                {/* Section Header */}
                <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
                    <div>
                        <h2 className="text-lg font-bold text-[#0F4C45] dark:text-slate-100 leading-snug">Satellite Churches</h2>
                        <p className="text-sm text-[#6B665F] dark:text-slate-400 mt-1">
                            Total ({satellites.length}) · Active ({activeSatellites.length}) · Inactive ({satellites.length - activeSatellites.length})
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={openAdd}
                        className="inline-flex items-center justify-center gap-1.5 h-[2.375rem] px-[1.125rem] py-2 text-[0.8125rem] font-semibold text-white rounded-[0.625rem] bg-[#0E5B52] hover:bg-[#09423B] focus:outline-none focus:ring-4 focus:ring-[#0E5B52]/25 shadow-sm leading-none transition-colors self-start sm:self-auto cursor-pointer"
                    >
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor">
                            <path d="M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z" />
                        </svg>
                        Add Satellite
                    </button>
                </div>

                <hr className="my-1 border-[#E2E8F0] dark:border-[#334155]" />

                {/* Filter and Search Bar */}
                <div className="flex flex-wrap items-center gap-3">
                    <div className="relative flex-1 min-w-[220px]">
                        <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><circle cx="11" cy="11" r="8" /><path strokeLinecap="round" d="M21 21l-4.35-4.35" /></svg>
                        <input
                            type="text"
                            placeholder="Search by satellite name, municipality, city, barangay, or address..."
                            value={search}
                            onChange={e => setSearch(e.target.value)}
                            className="w-full pl-9 pr-3 py-2 text-xs border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#D97706] bg-white"
                        />
                    </div>
                    <CustomSelect
                        value={statusFilter}
                        onChange={e => setStatusFilter(e.target.value as any)}
                        className="text-xs border border-gray-200 rounded-xl px-3 py-2 bg-white focus:outline-none focus:ring-2 focus:ring-[#D97706] text-gray-700"
                    >
                        <option value="All">All Statuses ({satellites.length})</option>
                        <option value="Active">Active Only ({activeSatellites.length})</option>
                        <option value="Inactive">Inactive Only ({satellites.length - activeSatellites.length})</option>
                    </CustomSelect>
                </div>

                {/* Satellites List */}
                <div className="rounded-xl border border-gray-100 overflow-hidden bg-white">
                    {filtered.length === 0 ? (
                        <div className="p-10 text-center text-sm text-gray-400">
                            No satellite churches found matching your criteria.
                        </div>
                    ) : (
                        <div className="divide-y divide-gray-100">
                            {filtered.map(sat => {
                                const isActive = sat.status === 'Active';
                                return (
                                    <div key={sat.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-gray-50/60 transition-colors">
                                        <div className="flex items-start gap-3">
                                            <div className="w-10 h-10 rounded-xl flex items-center justify-center text-white font-bold text-xs shrink-0 mt-0.5"
                                                style={{ background: isActive ? '#D97706' : '#9ca3af' }}>
                                                {sat.name.slice(0, 3).toUpperCase()}
                                            </div>
                                            <div>
                                                <div className="flex items-center gap-2 flex-wrap">
                                                    <p className="text-sm font-bold text-gray-900">{sat.name}</p>
                                                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${isActive ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
                                                        {sat.status || 'Active'}
                                                    </span>
                                                </div>
                                                <p className="text-xs text-gray-500 mt-1">
                                                    <span className="font-semibold text-gray-700">Municipality / City:</span> {sat.city || 'Dasmariñas City'}
                                                    {' · '}
                                                    <span className="font-semibold text-gray-700">Barangay:</span> {sat.barangay}
                                                    {sat.address && <> · <span className="font-semibold text-gray-700">Address:</span> {sat.address}</>}
                                                </p>
                                            </div>
                                        </div>

                                        {/* Actions */}
                                        <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
                                            <ActionMenu
                                                ariaLabel={`${sat.name} actions`}
                                                items={[
                                                    { label: 'Edit', icon: ActionIcons.edit, onClick: () => openEdit(sat) },
                                                    {
                                                        label: isActive ? 'Deactivate' : 'Activate',
                                                        icon: isActive ? ActionIcons.reject : ActionIcons.approve,
                                                        onClick: () => handleToggleStatus(sat),
                                                    },
                                                    {
                                                        label: 'Delete',
                                                        icon: ActionIcons.trash,
                                                        tone: 'destructive',
                                                        onClick: () => setConfirmRemove(sat),
                                                    },
                                                ]}
                                            />
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
            </div>
        </>
    );
}

// ─── Ministries Section Component ────────────────────────────────────────────
// DEPARTMENTS and Department type are imported from admin-data

const DEPT_COLORS: Record<Department, { bg: string; text: string; border: string; dot: string }> = {
    Worship: { bg: '#e8edf5', text: '#1e3a6e', border: '#c0cce0', dot: '#1e3a6e' },
    Outreach: { bg: '#fff4e0', text: '#e8952a', border: '#ffd89b', dot: '#e8952a' },
    Relationship: { bg: '#fbeaea', text: '#b22222', border: '#f0b8b8', dot: '#b22222' },
    Discipleship: { bg: '#e8f5e9', text: '#2d7a2d', border: '#b8ddb8', dot: '#2d7a2d' },
    Administration: { bg: '#f0f0f0', text: '#1a1a1a', border: '#cccccc', dot: '#1a1a1a' },
};

// Pre-populated from the canonical MINISTRY_DEPARTMENTS list — editable at runtime
const INITIAL_MINISTRIES: Record<Department, string[]> = {
    Worship: [...MINISTRY_DEPARTMENTS.Worship],
    Outreach: [...MINISTRY_DEPARTMENTS.Outreach],
    Relationship: [...MINISTRY_DEPARTMENTS.Relationship],
    Discipleship: [...MINISTRY_DEPARTMENTS.Discipleship],
    Administration: [...MINISTRY_DEPARTMENTS.Administration],
};

function MinistriesSection({ onSave, saved }: { onSave: () => void; saved: boolean }) {
    const [activeDept, setActiveDept] = useState<Department>('Worship');
    const [ministries, setMinistries] = useState<Record<Department, string[]>>(INITIAL_MINISTRIES);
    const [newName, setNewName] = useState('');
    const [addError, setAddError] = useState('');

    const currentList = ministries[activeDept];
    const c = DEPT_COLORS[activeDept];

    function handleAdd() {
        const trimmed = newName.trim();
        if (!trimmed) { setAddError('Ministry name cannot be empty.'); return; }
        if (currentList.some(m => m.toLowerCase() === trimmed.toLowerCase())) {
            setAddError(`"${trimmed}" already exists under ${activeDept}.`); return;
        }
        setMinistries(prev => ({ ...prev, [activeDept]: [...prev[activeDept], trimmed] }));
        setNewName(''); setAddError('');
        onSave();
    }

    function confirmDeleteMinistry(name: string, dept: Department) {
        setMinistries(prev => ({ ...prev, [dept]: prev[dept].filter(m => m !== name) }));
        onSave();
    }

    const [confirmRemove, setConfirmRemove] = useState<{ name: string; dept: Department } | null>(null);

    return (
        <>
            {confirmRemove && (
                <ConfirmDialog
                    title="Remove Ministry?"
                    message={<>Remove <strong>"{confirmRemove.name}"</strong> from <strong>{confirmRemove.dept}</strong>?</>}
                    warning="Workers assigned to this ministry will need to be reassigned."
                    onConfirm={() => { confirmDeleteMinistry(confirmRemove.name, confirmRemove.dept); setConfirmRemove(null); }}
                    onCancel={() => setConfirmRemove(null)}
                />
            )}
            <div className="flex flex-col gap-6">
                <div>
                    <h2 className="text-lg font-bold text-[#0F4C45] dark:text-slate-100 leading-snug">Ministries</h2>
                    <p className="text-sm text-[#6B665F] dark:text-slate-400 mt-1">
                        Add or remove ministries per department. Total: {Object.values(ministries).reduce((s, a) => s + a.length, 0)} ministries
                    </p>
                </div>

                {/* Department tabs */}
                <div className="flex flex-wrap gap-2">
                    {DEPARTMENTS.map(dept => {
                        const dc = DEPT_COLORS[dept];
                        const isActive = activeDept === dept;
                        return (
                            <button key={dept} onClick={() => { setActiveDept(dept); setAddError(''); }}
                                className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-colors border ${isActive ? 'shadow-sm' : 'hover:opacity-80'
                                    }`}
                                style={{
                                    background: isActive ? dc.bg : 'white',
                                    color: dc.text,
                                    borderColor: isActive ? dc.border : '#e5e7eb',
                                }}>
                                <span className="w-2 h-2 rounded-full shrink-0" style={{ background: dc.dot }} />
                                {dept}
                                {ministries[dept].length > 0 && (
                                    <span className="text-[10px] px-1.5 py-0.5 rounded-full font-bold" style={{ background: dc.dot + '20', color: dc.dot }}>
                                        {ministries[dept].length}
                                    </span>
                                )}
                            </button>
                        );
                    })}
                </div>

                {/* Add new ministry */}
                <form onSubmit={e => { e.preventDefault(); handleAdd(); }} className="flex flex-col gap-1.5">
                    <div className="flex items-center gap-2">
                        <input
                            type="text"
                            value={newName}
                            onChange={e => { setNewName(e.target.value); if (addError) setAddError(''); }}
                            placeholder={`New ministry under ${activeDept}...`}
                            className={`flex-1 border rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 ${addError ? 'border-red-400 focus:ring-red-300' : 'border-gray-200 focus:ring-[#D97706]'
                                }`}
                        />
                        <button type="submit"
                            className="px-[1.375rem] py-[0.625rem] text-sm font-bold text-white rounded-xl bg-[#0E5B52] hover:bg-[#09423B] focus:outline-none focus:ring-4 focus:ring-[#0E5B52]/25 transition-colors shrink-0 cursor-pointer">
                            Add
                        </button>
                    </div>
                    {addError && <FieldError msg={addError} />}
                    {saved && !addError && <SavedBadge />}
                </form>

                {/* Ministry list for active department */}
                <div className="rounded-xl border overflow-hidden" style={{ borderColor: c.border }}>
                    <div className="px-4 py-3 flex items-center justify-between"
                        style={{ background: c.bg, borderBottom: `1px solid ${c.border}` }}>
                        <p className="text-sm font-bold uppercase tracking-widest" style={{ color: c.text }}>
                            {activeDept}
                        </p>
                        <span className="text-xs font-semibold" style={{ color: c.text }}>
                            {currentList.length} {currentList.length === 1 ? 'ministry' : 'ministries'}
                        </span>
                    </div>

                    {currentList.length === 0 ? (
                        <div className="px-4 py-8 bg-white text-center">
                            <p className="text-sm text-gray-400">No ministries yet. Add one above.</p>
                        </div>
                    ) : (
                        <div className="bg-white">
                            {currentList.map((ministry, idx) => (
                                <div key={ministry}
                                    className={`flex items-center justify-between px-4 py-3 ${idx < currentList.length - 1 ? 'border-b border-gray-100' : ''}`}>
                                    <div className="flex items-center gap-2.5">
                                        <div className="w-2 h-2 rounded-full shrink-0" style={{ background: c.dot }} />
                                        <span className="text-sm font-semibold text-gray-800">{ministry}</span>
                                    </div>
                                    <ActionMenu
                                        ariaLabel={`${ministry} actions`}
                                        items={[
                                            { label: 'Remove', icon: ActionIcons.trash, tone: 'destructive', onClick: () => setConfirmRemove({ name: ministry, dept: activeDept }) },
                                        ]}
                                    />
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </>
    );
}

// ─── Roles Section ────────────────────────────────────────────────────────────
interface CustomAdminRole {
    name: string;
    color: string;
    perms: number;
    workers: number;
    permissions: string[];
}

const ROLES_STORAGE_KEY = 'c2s_admin_roles_v1';

const INITIAL_ROLES: CustomAdminRole[] = [
    {
        name: 'Coor',
        color: '#D97706',
        perms: 5,
        workers: 6,
        permissions: [
            'c2s:dashboard',
            'c2s:coord_view',
            'c2s:assign_mentees',
            'c2s:manage_potential',
            'c2s:reports',
        ],
    },
    {
        name: 'Worker',
        color: '#0284C7',
        perms: 2,
        workers: 9,
        permissions: [
            'c2s:mentor_view',
            'c2s:manage_mentees',
        ],
    },
];

function RolesSection({ onSave, saved }: { onSave: () => void; saved: boolean }) {
    const [roles, setRoles] = useState<CustomAdminRole[]>(INITIAL_ROLES);
    const [newRoleName, setNewRoleName] = useState('');
    const [addError, setAddError] = useState('');
    const [confirmRemove, setConfirmRemove] = useState<string | null>(null);
    const [editingRole, setEditingRole] = useState<CustomAdminRole | null>(null);
    const [draftPerms, setDraftPerms] = useState<string[]>([]);

    useEffect(() => {
        try {
            const raw = window.localStorage.getItem(ROLES_STORAGE_KEY);
            if (!raw) return;
            const parsed = JSON.parse(raw) as CustomAdminRole[];
            if (Array.isArray(parsed) && parsed.length > 0) {
                setRoles(parsed.map((r) => ({
                    ...r,
                    permissions: Array.isArray(r.permissions) ? r.permissions : [],
                    perms: Array.isArray(r.permissions) ? r.permissions.length : (r.perms ?? 0),
                })));
            }
        } catch {
            // ignore storage parse failures
        }
    }, []);

    useEffect(() => {
        if (!editingRole) return;
        function handleKeyDown(e: KeyboardEvent) {
            if (e.key === 'Escape') {
                setEditingRole(null);
            }
        }
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [editingRole]);

    function persistRoles(next: CustomAdminRole[]) {
        setRoles(next);
        try {
            window.localStorage.setItem(ROLES_STORAGE_KEY, JSON.stringify(next));
        } catch {
            // ignore storage write failures
        }
    }

    function openEditPermissions(role: CustomAdminRole) {
        setEditingRole(role);
        setDraftPerms([...role.permissions]);
    }

    function togglePermission(permKey: string) {
        setDraftPerms((prev) =>
            prev.includes(permKey) ? prev.filter((k) => k !== permKey) : [...prev, permKey]
        );
    }

    function saveRolePermissions() {
        if (!editingRole) return;
        const uniquePerms = Array.from(new Set(draftPerms));
        const next = roles.map((r) =>
            r.name === editingRole.name
                ? { ...r, permissions: uniquePerms, perms: uniquePerms.length }
                : r
        );
        persistRoles(next);
        setEditingRole(null);
        onSave();
    }

    function handleAdd() {
        const trimmed = newRoleName.trim();
        if (!trimmed) { setAddError('Role name cannot be empty.'); return; }
        if (roles.some(r => r.name.toLowerCase() === trimmed.toLowerCase())) {
            setAddError(`"${trimmed}" already exists.`); return;
        }
        const colors = ['#0284C7', '#D97706', '#e67700', '#1971c2', '#D97706'];
        persistRoles([...roles, {
            name: trimmed,
            color: colors[roles.length % colors.length],
            perms: 0,
            workers: 0,
            permissions: [],
        }]);
        setNewRoleName(''); setAddError('');
        onSave();
    }

    function confirmDeleteRole() {
        if (!confirmRemove) return;
        persistRoles(roles.filter(r => r.name !== confirmRemove));
        setConfirmRemove(null);
        onSave();
    }

    const permissionGroups = [...new Set(C2S_PERMISSIONS.map((p) => p.group))];

    return (
        <>
            {confirmRemove && (
                <ConfirmDialog
                    title="Remove Role?"
                    message={<>Remove role <strong>"{confirmRemove}"</strong>?</>}
                    warning="Workers assigned this role will lose their permissions until reassigned."
                    onConfirm={confirmDeleteRole}
                    onCancel={() => setConfirmRemove(null)}
                />
            )}

            {editingRole && (
                <div
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="c2s-edit-role-perms-title"
                    className="fixed inset-0 z-[12000] flex items-center justify-center p-4"
                    style={{
                        backgroundColor: 'rgba(15, 23, 42, 0.45)',
                        backdropFilter: 'blur(4px)',
                        WebkitBackdropFilter: 'blur(4px)',
                    }}
                    onClick={() => setEditingRole(null)}
                >
                    <div
                        className="relative w-full max-w-2xl bg-white dark:bg-[#1A2026] border border-[#E2E8E5] dark:border-[#2A323D] shadow-2xl flex flex-col overflow-hidden"
                        style={{ borderRadius: '1.5rem' }}
                        onClick={(e) => e.stopPropagation()}
                    >
                        {/* Modal Header */}
                        <div className="px-6 sm:px-8 pt-6 pb-4 border-b border-[#E2E8E5] dark:border-[#2A323D] flex items-start justify-between gap-4">
                            <div className="min-w-0">
                                <h3
                                    id="c2s-edit-role-perms-title"
                                    className="text-lg sm:text-xl font-bold text-[#181F26] dark:text-[#E6EDF3] leading-snug"
                                >
                                    Edit Permissions — {editingRole.name}
                                </h3>
                                <p className="text-sm text-[#475569] dark:text-[#9BA7B4] mt-1">
                                    {draftPerms.length} of {C2S_PERMISSIONS.length} permissions enabled across system modules
                                </p>
                            </div>
                            <button
                                type="button"
                                data-confirm-modal-btn="true"
                                aria-label="Close"
                                onClick={() => setEditingRole(null)}
                                className="w-8 h-8 rounded-full flex items-center justify-center text-[#64748B] hover:bg-slate-100 dark:hover:bg-[#222933] transition-colors shrink-0 cursor-pointer"
                            >
                                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                    <line x1="18" y1="6" x2="6" y2="18" />
                                    <line x1="6" y1="6" x2="18" y2="18" />
                                </svg>
                            </button>
                        </div>

                        {/* Quick Utility Strip */}
                        <div className="px-6 sm:px-8 py-3 bg-[#F8FAFC] dark:bg-[#161B22] border-b border-[#E2E8E5] dark:border-[#2A323D] flex items-center justify-between gap-3">
                            <span className="text-xs font-semibold text-[#475569] dark:text-[#9BA7B4]">
                                Select modules and capabilities for <strong className="text-[#181F26] dark:text-[#E6EDF3]">{editingRole.name}</strong>
                            </span>
                            <div className="flex items-center gap-3 shrink-0">
                                <button
                                    type="button"
                                    onClick={() => setDraftPerms(C2S_PERMISSIONS.map((p) => p.key))}
                                    className="text-xs font-semibold text-[#0E5B52] dark:text-[#5EEAD4] hover:underline cursor-pointer"
                                >
                                    Select All
                                </button>
                                <span className="text-[#E2E8E5] dark:text-[#2A323D]">|</span>
                                <button
                                    type="button"
                                    onClick={() => setDraftPerms([])}
                                    className="text-xs font-semibold text-[#64748B] dark:text-[#9BA7B4] hover:underline cursor-pointer"
                                >
                                    Clear All
                                </button>
                            </div>
                        </div>

                        {/* Grouped Permissions Checklist */}
                        <div className="px-6 sm:px-8 py-5 max-h-[56vh] overflow-y-auto space-y-5">
                            {permissionGroups.map((group) => {
                                const groupPerms = C2S_PERMISSIONS.filter((p) => p.group === group);
                                const enabledInGroup = groupPerms.filter((p) => draftPerms.includes(p.key)).length;
                                return (
                                    <div key={group}>
                                        <div className="flex items-center justify-between mb-2 px-1">
                                            <p className="text-xs font-bold uppercase tracking-wider text-[#0E5B52] dark:text-[#2A9D8F]">
                                                {group}
                                            </p>
                                            <span className="text-[11px] font-semibold text-[#64748B] dark:text-[#9BA7B4]">
                                                {enabledInGroup}/{groupPerms.length}
                                            </span>
                                        </div>
                                        <div className="rounded-2xl border border-[#E2E8E5] dark:border-[#2A323D] divide-y divide-[#E2E8E5] dark:divide-[#2A323D] overflow-hidden">
                                            {groupPerms.map((p) => {
                                                const checked = draftPerms.includes(p.key);
                                                return (
                                                    <label
                                                        key={p.key}
                                                        className={`flex items-center justify-between gap-4 px-4 py-3 cursor-pointer transition-colors ${checked
                                                            ? 'bg-[rgba(14,91,82,0.06)] dark:bg-[rgba(42,157,143,0.12)]'
                                                            : 'bg-white dark:bg-[#1A2026] hover:bg-[#F8FAFC] dark:hover:bg-[#222933]'
                                                            }`}
                                                    >
                                                        <div className="min-w-0">
                                                            <p className="text-xs font-mono font-semibold text-[#181F26] dark:text-[#E6EDF3]">
                                                                {p.label}
                                                            </p>
                                                            <p className="text-xs text-[#475569] dark:text-[#9BA7B4] mt-0.5">
                                                                {p.description}
                                                            </p>
                                                        </div>
                                                        <input
                                                            type="checkbox"
                                                            checked={checked}
                                                            onChange={() => togglePermission(p.key)}
                                                            className="w-4 h-4 rounded accent-[#0E5B52] cursor-pointer shrink-0"
                                                        />
                                                    </label>
                                                );
                                            })}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>

                        {/* Modal Footer */}
                        <div className="px-6 sm:px-8 py-4 border-t border-[#E2E8E5] dark:border-[#2A323D] bg-[#F8FAFC] dark:bg-[#161B22] flex items-center justify-end gap-3">
                            <button
                                type="button"
                                data-confirm-modal-btn="true"
                                onClick={() => setEditingRole(null)}
                                className="px-5 py-2 rounded-[0.625rem] border border-[#E2E8E5] dark:border-[#2A323D] bg-white dark:bg-[#1A2026] text-[#181F26] dark:text-[#E6EDF3] text-[0.8125rem] font-semibold leading-none hover:bg-[#F8FAFC] dark:hover:bg-[#222933] transition-colors cursor-pointer inline-flex items-center justify-center"
                                style={{ height: '2.375rem' }}
                            >
                                Cancel
                            </button>
                            <button
                                type="button"
                                data-confirm-modal-btn="true"
                                onClick={saveRolePermissions}
                                className="px-5 py-2 rounded-[0.625rem] bg-[#0284C7] hover:bg-[#0369A1] text-white text-[0.8125rem] font-semibold leading-none transition-colors cursor-pointer inline-flex items-center justify-center"
                                style={{ height: '2.375rem' }}
                            >
                                Save Permissions
                            </button>
                        </div>
                    </div>
                </div>
            )}

            <div className="flex flex-col gap-6">
                <div>
                    <h2 className="text-lg font-bold text-[#0F4C45] dark:text-slate-100 leading-snug">Roles</h2>
                    <p className="text-sm text-[#6B665F] dark:text-slate-400 mt-1">Add and manage custom roles. New roles appear in Permissions for configuration.</p>
                </div>

                <form onSubmit={e => { e.preventDefault(); handleAdd(); }} className="flex flex-col gap-1.5">
                    <div className="flex items-center gap-2">
                        <input
                            type="text"
                            value={newRoleName}
                            onChange={e => { setNewRoleName(e.target.value); if (addError) setAddError(''); }}
                            placeholder="New role name (e.g. Zone Leader)..."
                            className={`flex-1 bg-transparent border rounded-xl px-4 py-2.5 text-sm text-[#0F4C45] dark:text-slate-100 focus:outline-none focus:ring-2 ${addError ? 'border-red-400 focus:ring-red-300' : 'border-[#E2E8F0] dark:border-[#334155] focus:border-[#0D9488] focus:ring-[#0D9488]/20'}`}
                        />
                        <button type="submit" className="px-[1.375rem] py-[0.625rem] text-sm font-bold text-white rounded-xl bg-[#0E5B52] hover:bg-[#09423B] focus:outline-none focus:ring-4 focus:ring-[#0E5B52]/25 transition-colors shrink-0 shadow-sm cursor-pointer">
                            Add Role
                        </button>
                    </div>
                    {addError ? <FieldError msg={addError} /> : saved && <SavedBadge />}
                </form>

                <hr className="my-2 border-[#E2E8F0] dark:border-[#334155]" />

                <div className="flex flex-col gap-3">
                    {roles.map(role => (
                        <div
                            key={role.name}
                            className="flex items-center justify-between p-4 rounded-xl bg-[#F8FAFC] dark:bg-[#222933] border border-[#E2E8E5] dark:border-[#2A323D]"
                        >
                            <div className="flex items-center gap-3">
                                <div className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0" style={{ background: role.color + '20' }}>
                                    <svg width="14" height="14" viewBox="0 0 24 24" fill={role.color}><path d="M12 1L3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-9-4z" /></svg>
                                </div>
                                <div>
                                    <p className="text-sm font-bold text-[#181F26] dark:text-[#E6EDF3]">{role.name}</p>
                                    <p className="text-xs text-[#64748B] dark:text-[#9BA7B4]">{role.perms} permissions · {role.workers} worker{role.workers !== 1 ? 's' : ''}</p>
                                </div>
                            </div>
                            <div className="flex items-center gap-2">
                                <span className="text-xs font-bold px-2 py-0.5 rounded-full" style={{ background: role.color + '20', color: role.color }}>Active</span>
                                <ActionMenu
                                    ariaLabel={`${role.name} actions`}
                                    items={[
                                        { label: 'Edit Permissions', icon: ActionIcons.shield, onClick: () => openEditPermissions(role) },
                                        { label: 'Remove', icon: ActionIcons.trash, tone: 'destructive', onClick: () => setConfirmRemove(role.name) },
                                    ]}
                                />
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </>
    );
}

// ─── Settings Tab ─────────────────────────────────────────────────────────────
function SettingsTab({ initialSection }: { initialSection?: 'c2s_config' | 'otp' | 'notifications' | 'capacity' | 'labels' | 'rbac' | 'satellites' | 'subdivisions' | 'barangays' | 'roles' | 'ministries' }) {
    const [activeSection, setActiveSection] = useState<'c2s_config' | 'otp' | 'notifications' | 'capacity' | 'labels' | 'rbac' | 'satellites' | 'subdivisions' | 'barangays' | 'roles' | 'ministries'>(initialSection ?? 'c2s_config');

    // Local state for settings forms
    const [defaultGroupType, setDefaultGroupType] = useState<'Community-based' | 'Church-based'>('Community-based');
    const [otpExpiry, setOtpExpiry] = useState(10);
    const [otpLength, setOtpLength] = useState(6);
    const [otpDelivery, setOtpDelivery] = useState<'SMS' | 'Email' | 'Both'>('SMS');
    const [otpEnabled, setOtpEnabled] = useState(true);
    const [notifEmail, setNotifEmail] = useState(true);
    const [notifInApp, setNotifInApp] = useState(true);
    const [notifWorkerID, setNotifWorkerID] = useState(true);
    const [notifAssignment, setNotifAssignment] = useState(true);
    const [notifCapacity, setNotifCapacity] = useState(true);
    const [capacityConfigs, setCapacityConfigs] = useState(GROUP_CAPACITY_CONFIGS);
    const [saved, setSaved] = useState(false);

    function handleSave() {
        setSaved(true);
        setTimeout(() => setSaved(false), 2000);
    }

    const sections = [
        { key: 'c2s_config', label: 'C2S Configuration' },
        { key: 'otp', label: 'OTP Settings' },
        { key: 'notifications', label: 'Notification Settings' },
        { key: 'capacity', label: 'Group Capacity' },
        { key: 'labels', label: 'Status / Labels' },
        { key: 'rbac', label: 'Permissions' },
        { key: 'satellites', label: 'Satellites' },
        { key: 'subdivisions', label: 'Subdivisions' },
        { key: 'barangays', label: 'Barangays' },
        { key: 'roles', label: 'Roles' },
        { key: 'ministries', label: 'Ministries' },
    ] as const;

    function renderSysHeading(_badge: string, title: string, desc: string) {
        return (
            <div className="mb-6">
                <h2 className="text-[1.25rem] sm:text-[1.375rem] font-bold tracking-[-0.015em] text-[#0F4C45] dark:text-slate-100 leading-snug mb-[0.375rem]">{title}</h2>
                <p className="text-[0.9375rem] text-[#6B665F] dark:text-slate-400 leading-[1.5] max-w-[65ch]">{desc}</p>
            </div>
        );
    }

    return (
        <div className="w-full">
            <SectionHeader title="System Settings" sub="Configure C2S system behavior, OTP, notifications, and group rules." />
            <div className="flex flex-col lg:flex-row items-start gap-6">
                {/* Left nav */}
                <aside className="w-full lg:w-56 shrink-0 flex flex-row lg:flex-col flex-wrap gap-1">
                    {sections.map(s => (
                        <button
                            key={s.key}
                            type="button"
                            onClick={() => setActiveSection(s.key)}
                            className={`text-left px-4 py-2.5 rounded-xl text-sm font-semibold transition-colors ${activeSection === s.key
                                ? 'bg-[#0D9488] text-white shadow-sm'
                                : 'text-gray-500 hover:bg-white/70 dark:hover:bg-white/5 hover:text-[#0F4C45] dark:hover:text-slate-200'
                                }`}
                        >
                            {s.label}
                        </button>
                    ))}
                </aside>

                {/* Full-Width Elevated Main Card */}
                <div
                    className="flex-1 w-full bg-white dark:bg-[#1E293B] rounded-[20px] border border-[#E2E8F0] dark:border-[#334155] p-8"
                    style={{ boxShadow: '0 10px 28px -6px rgba(15, 76, 69, 0.07), 0 4px 12px -2px rgba(15, 23, 42, 0.04)' }}
                >

                    {activeSection === 'c2s_config' && (
                        <form onSubmit={e => { e.preventDefault(); handleSave(); }} className="w-full">
                            {renderSysHeading(
                                'MINISTRY IDENTITY',
                                'C2S Configuration',
                                'Core ministry naming, group onboarding rules, and church-wide system defaults.'
                            )}

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mt-6">
                                {[
                                    { label: 'Ministry Name', value: 'Connect2Souls Outreach Ministry', type: 'text' },
                                    { label: 'Church Name', value: 'Church of God Dasmariñas', type: 'text' },
                                    { label: 'Max Preferred Groups', value: '2', type: 'number' },
                                    { label: 'Mentee Interview Req.', value: 'Required before acceptance', type: 'text' },
                                ].map(f => (
                                    <div key={f.label} className="w-full flex flex-col gap-1.5">
                                        <label className="text-xs font-semibold text-[#0F4C45] dark:text-slate-200">{f.label}</label>
                                        <input
                                            type={f.type}
                                            defaultValue={f.value}
                                            className="w-full bg-transparent border border-[#E2E8F0] dark:border-[#334155] rounded-xl px-4 py-2.5 text-sm text-[#0F4C45] dark:text-slate-100 focus:outline-none focus:border-[#0D9488] focus:ring-2 focus:ring-[#0D9488]/20 transition-colors"
                                        />
                                    </div>
                                ))}
                            </div>

                            <hr className="my-8 border-[#E2E8F0] dark:border-[#334155]" />

                            {renderSysHeading(
                                'DEFAULT GROUP MODE',
                                'Default Fellowship Group Type',
                                'Choose the primary C2S group structure highlighted when onboarding new mentors and clusters.'
                            )}

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mt-6">
                                {([
                                    {
                                        key: 'Community-based' as const,
                                        desc: 'Neighborhood, subdivision, and barangay outreach groups plotted on interactive maps.',
                                        barA: 'bg-[#0D9488]/30 w-3/4',
                                        barB: 'bg-[#0F4C45]/15 w-1/2',
                                    },
                                    {
                                        key: 'Church-based' as const,
                                        desc: 'Satellite-hosted discipleship fellowships anchored on campus schedules.',
                                        barA: 'bg-[#0D9488]/30 w-2/3',
                                        barB: 'bg-[#0F4C45]/15 w-3/5',
                                    },
                                ]).map((opt) => {
                                    const selected = defaultGroupType === opt.key;
                                    return (
                                        <button
                                            key={opt.key}
                                            type="button"
                                            onClick={() => setDefaultGroupType(opt.key)}
                                            className={`relative text-left rounded-2xl p-5 transition-all flex flex-col gap-4 cursor-pointer ${selected
                                                ? 'border-2 border-[#0D9488] ring-4 ring-[#0D9488]/15 bg-[#F0FDFA]/50 dark:bg-[#14B8A6]/10'
                                                : 'border border-[#E2E8F0] dark:border-[#334155] bg-white dark:bg-[#0F172A]/40 hover:border-[#0D9488]/50'
                                                }`}
                                        >
                                            <div className="flex items-start justify-between gap-3">
                                                <div className="flex items-center gap-3 min-w-0">
                                                    <div className="w-10 h-10 rounded-xl bg-[#F0FDFA] dark:bg-[#14B8A6]/15 text-[#0F766E] dark:text-[#2DD4BF] flex items-center justify-center shrink-0">
                                                        <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor">
                                                            <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z" />
                                                        </svg>
                                                    </div>
                                                    <div className="min-w-0">
                                                        <p className="text-sm font-bold text-[#0F4C45] dark:text-slate-100">{opt.key}</p>
                                                        <p className="text-xs text-[#6B665F] dark:text-slate-400 mt-0.5">{opt.desc}</p>
                                                    </div>
                                                </div>
                                                <span
                                                    data-pill="true"
                                                    className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${selected ? 'bg-[#0D9488] text-white' : 'border border-[#CBD5E1] dark:border-[#475569] text-transparent'
                                                        }`}
                                                >
                                                    ✓
                                                </span>
                                            </div>
                                            <div className="rounded-xl border border-[#E2E8F0] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0F172A] p-3 space-y-2">
                                                <div className={`h-2 rounded-full ${opt.barA}`} />
                                                <div className={`h-1.5 rounded-full ${opt.barB}`} />
                                            </div>
                                        </button>
                                    );
                                })}
                            </div>

                            <hr className="my-8 border-[#E2E8F0] dark:border-[#334155]" />

                            <div className="flex justify-end">
                                <button type="submit" className="px-[1.375rem] py-[0.625rem] text-sm font-bold text-white rounded-xl bg-[#0E5B52] hover:bg-[#09423B] focus:outline-none focus:ring-4 focus:ring-[#0E5B52]/25 transition-colors shadow-sm cursor-pointer">
                                    {saved ? '✓ Saved!' : 'Save Configuration'}
                                </button>
                            </div>
                        </form>
                    )}

                    {activeSection === 'otp' && (
                        <form onSubmit={e => { e.preventDefault(); handleSave(); }} className="w-full">
                            {renderSysHeading(
                                'VERIFICATION',
                                'OTP Authentication Policy',
                                'Control whether worker sign-ins require one-time password verification.'
                            )}

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mt-6">
                                {[
                                    {
                                        active: otpEnabled,
                                        title: 'Require OTP Verification',
                                        desc: 'Enforce one-time verification codes for worker authentication.',
                                        onClick: () => setOtpEnabled(true),
                                    },
                                    {
                                        active: !otpEnabled,
                                        title: 'Standard Password Access',
                                        desc: 'Allow direct Worker ID and password login without OTP prompts.',
                                        onClick: () => setOtpEnabled(false),
                                    },
                                ].map((mode) => (
                                    <button
                                        key={mode.title}
                                        type="button"
                                        onClick={mode.onClick}
                                        className={`relative text-left rounded-2xl p-5 transition-all flex flex-col gap-4 cursor-pointer ${mode.active
                                            ? 'border-2 border-[#0D9488] ring-4 ring-[#0D9488]/15 bg-[#F0FDFA]/50 dark:bg-[#14B8A6]/10'
                                            : 'border border-[#E2E8F0] dark:border-[#334155] bg-white dark:bg-[#0F172A]/40 hover:border-[#0D9488]/50'
                                            }`}
                                    >
                                        <div className="flex items-start justify-between gap-3">
                                            <div className="flex items-center gap-3 min-w-0">
                                                <div className="w-10 h-10 rounded-xl bg-[#F0FDFA] dark:bg-[#14B8A6]/15 text-[#0F766E] dark:text-[#2DD4BF] flex items-center justify-center shrink-0">
                                                    <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor">
                                                        <path d="M12 1L3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-9-4z" />
                                                    </svg>
                                                </div>
                                                <div className="min-w-0">
                                                    <p className="text-sm font-bold text-[#0F4C45] dark:text-slate-100">{mode.title}</p>
                                                    <p className="text-xs text-[#6B665F] dark:text-slate-400 mt-0.5">{mode.desc}</p>
                                                </div>
                                            </div>
                                            <span
                                                data-pill="true"
                                                className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${mode.active ? 'bg-[#0D9488] text-white' : 'border border-[#CBD5E1] dark:border-[#475569] text-transparent'
                                                    }`}
                                            >
                                                ✓
                                            </span>
                                        </div>
                                        <div className="rounded-xl border border-[#E2E8F0] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0F172A] p-3 flex items-center gap-2">
                                            <span className="h-2 w-8 rounded-full bg-[#0D9488]/40" />
                                            <span className="h-2 w-8 rounded-full bg-[#0D9488]/25" />
                                            <span className="h-2 w-8 rounded-full bg-[#0F4C45]/15 dark:bg-slate-600" />
                                        </div>
                                    </button>
                                ))}
                            </div>

                            <hr className="my-8 border-[#E2E8F0] dark:border-[#334155]" />

                            {renderSysHeading(
                                'PARAMETERS',
                                'Token Expiry, Length & Delivery',
                                'Customize OTP code format, validity duration, and dispatch channel.'
                            )}

                            <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mt-6">
                                <div className="flex flex-col gap-1.5">
                                    <label className="text-xs font-semibold text-[#0F4C45] dark:text-slate-200">OTP Expiry (minutes)</label>
                                    <input
                                        type="number"
                                        value={otpExpiry}
                                        min={1}
                                        max={60}
                                        onChange={e => setOtpExpiry(Number(e.target.value))}
                                        className="w-full bg-transparent border border-[#E2E8F0] dark:border-[#334155] rounded-xl px-4 py-2.5 text-sm text-[#0F4C45] dark:text-slate-100 focus:outline-none focus:border-[#0D9488] focus:ring-2 focus:ring-[#0D9488]/20"
                                    />
                                </div>
                                <div className="flex flex-col gap-1.5">
                                    <label className="text-xs font-semibold text-[#0F4C45] dark:text-slate-200">OTP Length</label>
                                    <div className="flex flex-wrap gap-2">
                                        {[4, 6, 8].map(n => (
                                            <button
                                                type="button"
                                                key={n}
                                                onClick={() => setOtpLength(n)}
                                                className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors ${otpLength === n
                                                    ? 'bg-[#0D9488] text-white border-[#0D9488]'
                                                    : 'bg-white dark:bg-[#0F172A] text-[#0F4C45] dark:text-slate-300 border-[#E2E8F0] dark:border-[#334155]'
                                                    }`}
                                            >
                                                {n} digits
                                            </button>
                                        ))}
                                    </div>
                                </div>
                                <div className="flex flex-col gap-1.5">
                                    <label className="text-xs font-semibold text-[#0F4C45] dark:text-slate-200">Delivery Method</label>
                                    <div className="flex flex-wrap gap-2">
                                        {(['SMS', 'Email', 'Both'] as const).map(m => (
                                            <button
                                                type="button"
                                                key={m}
                                                onClick={() => setOtpDelivery(m)}
                                                className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors ${otpDelivery === m
                                                    ? 'bg-[#0D9488] text-white border-[#0D9488]'
                                                    : 'bg-white dark:bg-[#0F172A] text-[#0F4C45] dark:text-slate-300 border-[#E2E8F0] dark:border-[#334155]'
                                                    }`}
                                            >
                                                {m}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            </div>

                            <hr className="my-8 border-[#E2E8F0] dark:border-[#334155]" />

                            <div className="flex justify-end">
                                <button type="submit" className="px-[1.375rem] py-[0.625rem] text-sm font-bold text-white rounded-xl bg-[#0E5B52] hover:bg-[#09423B] focus:outline-none focus:ring-4 focus:ring-[#0E5B52]/25 transition-colors shadow-sm cursor-pointer">
                                    {saved ? '✓ Saved!' : 'Save OTP Settings'}
                                </button>
                            </div>
                        </form>
                    )}

                    {activeSection === 'notifications' && (
                        <form onSubmit={e => { e.preventDefault(); handleSave(); }} className="w-full">
                            {renderSysHeading(
                                'DELIVERY CHANNELS',
                                'Notification Channels',
                                'Select the active communication channels for ministry updates and system alerts.'
                            )}

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mt-6">
                                {[
                                    {
                                        label: 'Email Notifications',
                                        desc: 'Deliver summary alerts and worker approval notices via email.',
                                        value: notifEmail,
                                        setter: setNotifEmail,
                                    },
                                    {
                                        label: 'In-App Notifications',
                                        desc: 'Display real-time notification badges directly in C2S dashboards.',
                                        value: notifInApp,
                                        setter: setNotifInApp,
                                    },
                                ].map(c => (
                                    <button
                                        key={c.label}
                                        type="button"
                                        onClick={() => c.setter(!c.value)}
                                        className={`relative text-left rounded-2xl p-5 transition-all flex flex-col gap-4 cursor-pointer ${c.value
                                            ? 'border-2 border-[#0D9488] ring-4 ring-[#0D9488]/15 bg-[#F0FDFA]/50 dark:bg-[#14B8A6]/10'
                                            : 'border border-[#E2E8F0] dark:border-[#334155] bg-white dark:bg-[#0F172A]/40 hover:border-[#0D9488]/50'
                                            }`}
                                    >
                                        <div className="flex items-start justify-between gap-3">
                                            <div className="min-w-0">
                                                <p className="text-sm font-bold text-[#0F4C45] dark:text-slate-100">{c.label}</p>
                                                <p className="text-xs text-[#6B665F] dark:text-slate-400 mt-0.5">{c.desc}</p>
                                            </div>
                                            <span
                                                data-pill="true"
                                                className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${c.value ? 'bg-[#0D9488] text-white' : 'border border-[#CBD5E1] dark:border-[#475569] text-transparent'
                                                    }`}
                                            >
                                                ✓
                                            </span>
                                        </div>
                                        <div className="rounded-xl border border-[#E2E8F0] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0F172A] p-3 flex items-center gap-2">
                                            <span className={`w-2 h-2 rounded-full ${c.value ? 'bg-[#0D9488]' : 'bg-slate-300'}`} />
                                            <span className="h-2 w-28 rounded-full bg-[#0F4C45]/15 dark:bg-slate-600" />
                                        </div>
                                    </button>
                                ))}
                            </div>

                            <hr className="my-8 border-[#E2E8F0] dark:border-[#334155]" />

                            {renderSysHeading(
                                'EVENT TRIGGERS',
                                'Notify on System Events',
                                'Choose which operational milestones trigger notifications to coordinators and leaders.'
                            )}

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mt-6">
                                {[
                                    { label: 'Worker ID Requests', desc: 'When a worker submits a Worker ID request', value: notifWorkerID, setter: setNotifWorkerID },
                                    { label: 'Mentee Assignments', desc: 'When a mentee is assigned to a mentor', value: notifAssignment, setter: setNotifAssignment },
                                    { label: 'Capacity Alerts', desc: 'When a group reaches 90% or 100% capacity', value: notifCapacity, setter: setNotifCapacity },
                                ].map(e => (
                                    <button
                                        key={e.label}
                                        type="button"
                                        onClick={() => e.setter(!e.value)}
                                        className={`relative text-left rounded-2xl p-5 transition-all flex items-start justify-between gap-3 cursor-pointer ${e.value
                                            ? 'border-2 border-[#0D9488] ring-4 ring-[#0D9488]/15 bg-[#F0FDFA]/50 dark:bg-[#14B8A6]/10'
                                            : 'border border-[#E2E8F0] dark:border-[#334155] bg-white dark:bg-[#0F172A]/40 hover:border-[#0D9488]/50'
                                            }`}
                                    >
                                        <div className="min-w-0">
                                            <p className="text-sm font-bold text-[#0F4C45] dark:text-slate-100">{e.label}</p>
                                            <p className="text-xs text-[#6B665F] dark:text-slate-400 mt-1">{e.desc}</p>
                                        </div>
                                        <span
                                            data-pill="true"
                                            className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${e.value ? 'bg-[#0D9488] text-white' : 'border border-[#CBD5E1] dark:border-[#475569] text-transparent'
                                                }`}
                                        >
                                            ✓
                                        </span>
                                    </button>
                                ))}
                            </div>

                            <hr className="my-8 border-[#E2E8F0] dark:border-[#334155]" />

                            <div className="flex justify-end">
                                <button type="submit" className="px-[1.375rem] py-[0.625rem] text-sm font-bold text-white rounded-xl bg-[#0E5B52] hover:bg-[#09423B] focus:outline-none focus:ring-4 focus:ring-[#0E5B52]/25 transition-colors shadow-sm cursor-pointer">
                                    {saved ? '✓ Saved!' : 'Save Notification Settings'}
                                </button>
                            </div>
                        </form>
                    )}

                    {activeSection === 'capacity' && (
                        <form onSubmit={e => { e.preventDefault(); handleSave(); }} className="w-full">
                            {renderSysHeading(
                                'GROUP LIMITS',
                                'Group Capacity Settings',
                                'Define default and hard-maximum capacities per group type.'
                            )}

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mt-6">
                                {capacityConfigs.map((cfg, i) => (
                                    <div key={cfg.id} data-settings-card="true" className="p-5 rounded-2xl border border-[#E2E8F0] dark:border-[#334155] bg-[#F8FAFC] dark:bg-[#0F172A]">
                                        <p className="text-sm font-bold text-[#0F4C45] dark:text-slate-100 mb-3">{cfg.label}</p>
                                        <div className="grid grid-cols-1 min-[360px]:grid-cols-3 gap-3">
                                            {[
                                                { label: 'Min', field: 'defaultMin' as const },
                                                { label: 'Default', field: 'defaultMax' as const },
                                                { label: 'Hard Max', field: 'hardMax' as const },
                                            ].map(f => (
                                                <div key={f.label} className="flex flex-col gap-1">
                                                    <label className="text-[10px] font-bold text-[#6B665F] dark:text-slate-400 uppercase tracking-widest">{f.label}</label>
                                                    <input type="number" value={cfg[f.field]} min={1}
                                                        onChange={e => {
                                                            const updated = [...capacityConfigs];
                                                            updated[i] = { ...cfg, [f.field]: Number(e.target.value) };
                                                            setCapacityConfigs(updated);
                                                        }}
                                                        className="w-full bg-transparent border border-[#E2E8F0] dark:border-[#334155] rounded-xl px-2.5 py-2 text-sm text-[#0F4C45] dark:text-slate-100 focus:outline-none focus:border-[#0D9488] focus:ring-2 focus:ring-[#0D9488]/20" />
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                ))}
                            </div>

                            <hr className="my-8 border-[#E2E8F0] dark:border-[#334155]" />

                            <div className="flex justify-end">
                                <button type="submit" className="px-[1.375rem] py-[0.625rem] text-sm font-bold text-white rounded-xl bg-[#0E5B52] hover:bg-[#09423B] focus:outline-none focus:ring-4 focus:ring-[#0E5B52]/25 transition-colors shadow-sm cursor-pointer">
                                    {saved ? '✓ Saved!' : 'Save Capacity Settings'}
                                </button>
                            </div>
                        </form>
                    )}

                    {activeSection === 'labels' && (
                        <form onSubmit={e => { e.preventDefault(); handleSave(); }} className="w-full">
                            {renderSysHeading(
                                'WORKFLOW TAGS',
                                'Status & Label Settings',
                                'Customize workflow status labels used across mentoring, group, and application boards.'
                            )}

                            <div className="space-y-6 mt-6">
                                {[
                                    {
                                        category: 'Potential Mentee Statuses',
                                        items: ['New', 'Waiting for Assignment', 'Assigned to Mentor', 'Interview Scheduled', 'Accepted'],
                                    },
                                    {
                                        category: 'Group Statuses',
                                        items: ['Open', 'Full', 'Closed'],
                                    },
                                    {
                                        category: 'Worker Statuses',
                                        items: ['Active', 'Inactive'],
                                    },
                                    {
                                        category: 'Home Group Application Statuses',
                                        items: ['Pending', 'Approved', 'Recommended', 'Rejected'],
                                    },
                                ].map((cat, idx) => (
                                    <div key={cat.category}>
                                        {idx > 0 && <hr className="mb-6 border-[#E2E8F0] dark:border-[#334155]" />}
                                        <p className="text-xs font-bold text-[#6B665F] dark:text-slate-400 uppercase tracking-widest mb-3">{cat.category}</p>
                                        <div className="flex flex-wrap gap-2">
                                            {cat.items.map(item => (
                                                <div key={item} data-settings-card="true" className="flex items-center gap-2 border border-[#E2E8F0] dark:border-[#334155] rounded-xl px-3.5 py-2 bg-[#F8FAFC] dark:bg-[#0F172A]">
                                                    <span className="text-sm font-semibold text-[#0F4C45] dark:text-slate-200">{item}</span>
                                                    <button type="button" className="text-gray-400 hover:text-[#0D9488] transition-colors">
                                                        <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="currentColor"><path d="M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04c.39-.39.39-1.02 0-1.41l-2.34-2.34a1 1 0 0 0-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z" /></svg>
                                                    </button>
                                                </div>
                                            ))}
                                            <button type="button" className="flex items-center gap-1 bg-transparent border border-dashed border-[#CBD5E1] dark:border-[#475569] rounded-xl px-3.5 py-2 text-sm text-[#6B665F] hover:border-[#0D9488] hover:text-[#0D9488] transition-colors">
                                                <svg className="w-3 h-3" viewBox="0 0 24 24" fill="currentColor"><path d="M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z" /></svg>
                                                Add
                                            </button>
                                        </div>
                                    </div>
                                ))}
                            </div>

                            <hr className="my-8 border-[#E2E8F0] dark:border-[#334155]" />

                            <div className="flex justify-end">
                                <button type="submit" className="px-[1.375rem] py-[0.625rem] text-sm font-bold text-white rounded-xl bg-[#0E5B52] hover:bg-[#09423B] focus:outline-none focus:ring-4 focus:ring-[#0E5B52]/25 transition-colors shadow-sm cursor-pointer">
                                    {saved ? '✓ Saved!' : 'Save Label Settings'}
                                </button>
                            </div>
                        </form>
                    )}

                    {activeSection === 'rbac' && (
                        <div className="w-full">
                            {renderSysHeading(
                                'ACCESS CONTROL',
                                'Permissions & Role Templates',
                                'Role templates and the full permission matrix for all C2S roles.'
                            )}

                            {/* Role Templates */}
                            <div className="mt-6">
                                <p className="text-xs font-bold text-[#6B665F] dark:text-slate-400 uppercase tracking-widest mb-3">Role Templates</p>
                                <div className="flex flex-col gap-3">
                                    {ROLE_TEMPLATES.map(rt => (
                                        <RoleTemplateRow key={rt.id} rt={rt} />
                                    ))}
                                </div>
                            </div>

                            <hr className="my-8 border-[#E2E8F0] dark:border-[#334155]" />

                            {/* Full permission matrix */}
                            <div>
                                <p className="text-xs font-bold text-[#6B665F] dark:text-slate-400 uppercase tracking-widest mb-3">All Permissions</p>
                                {[...new Set(C2S_PERMISSIONS.map(p => p.group))].map(group => (
                                    <div key={group} className="mb-4">
                                        <p className="text-xs font-bold text-[#0F766E] dark:text-[#2DD4BF] uppercase tracking-widest mb-2 px-1">{group}</p>
                                        <div className="rounded-2xl border border-[#E2E8F0] dark:border-[#334155] overflow-hidden">
                                            {C2S_PERMISSIONS.filter(p => p.group === group).map((p, i, arr) => (
                                                <div key={p.key} className={`flex items-center justify-between px-4 py-3 ${i < arr.length - 1 ? 'border-b border-[#E2E8F0] dark:border-[#334155]' : ''}`}>
                                                    <div>
                                                        <p className="text-xs font-mono font-semibold text-[#0F4C45] dark:text-slate-100">{p.label}</p>
                                                        <p className="text-xs text-[#6B665F] dark:text-slate-400">{p.description}</p>
                                                    </div>
                                                    <div className="flex gap-1 ml-3 flex-wrap justify-end">
                                                        {ROLE_TEMPLATES.filter(rt => rt.permissions.includes(p.key)).map(rt => (
                                                            <span key={rt.id} data-pill="true" className="text-[10px] font-bold px-2 py-0.5 rounded-full" style={{ background: rt.color + '18', color: rt.color }}>
                                                                {rt.name.split(' ')[0]}
                                                            </span>
                                                        ))}
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {activeSection === 'satellites' && (
                        <SatellitesSection onSave={handleSave} saved={saved} />
                    )}

                    {activeSection === 'subdivisions' && (
                        <SubdivisionsSection onSave={handleSave} saved={saved} />
                    )}

                    {activeSection === 'barangays' && (
                        <BarangaysSection onSave={handleSave} saved={saved} />
                    )}

                    {activeSection === 'ministries' && (
                        <MinistriesSection onSave={handleSave} saved={saved} />
                    )}

                    {activeSection === 'roles' && (
                        <RolesSection onSave={handleSave} saved={saved} />
                    )}
                </div>
            </div>
        </div>
    );
}

// ─── Main AdminDashboard Component ───────────────────────────────────────────
export default function AdminDashboard() {
    const [activeNav, setActiveNav] = useState<AdminNav>('dashboard');
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
    const [settingsSection, setSettingsSection] = useState<MySettingsSection | null>(null);
    useScrollToTop(`${activeNav}:${settingsSection ?? ''}`);

    // Shared state across tabs
    const [workers, setWorkers] = useState<AdminWorker[]>(ADMIN_WORKERS);
    const [homeGroups, setHomeGroups] = useState<AdminHomeGroup[]>(INITIAL_HOME_GROUPS);
    const [auditLogs, setAuditLogs] = useState<AuditLog[]>(AUDIT_LOGS);
    const [notifications, setNotifications] = useState<AdminNotification[]>(ADMIN_NOTIFICATIONS);

    function handleHomeGroupStatusUpdate(id: string, status: 'Approved' | 'Rejected') {
        const target = homeGroups.find(h => h.id === id);
        setHomeGroups(prev => prev.map(h => (h.id === id ? { ...h, status } : h)));
        if (target) {
            setAuditLogs(prev => [
                {
                    id: `al-${Date.now()}`,
                    type: 'rbac_change',
                    actor: 'C2S Admin',
                    actorInitials: 'CA',
                    actorColor: '#D97706',
                    action: status === 'Approved' ? 'Home Group Approved' : 'Home Group Rejected',
                    target: target.name,
                    detail: `${target.name} (${target.barangay}) was marked ${status} by C2S Admin.`,
                    timestamp: 'Just now',
                    severity: status === 'Approved' ? 'info' : 'warning',
                },
                ...prev,
            ]);
            setToast({
                title: `Application ${status}`,
                desc: `${target.name} has been ${status.toLowerCase()}.`,
            });
            setTimeout(() => setToast(null), 4000);
        }
    }

    // Transfer department modal & toast state
    const [transferringWorker, setTransferringWorker] = useState<AdminWorker | null>(null);
    const [toast, setToast] = useState<{ title: string; desc: string } | null>(null);

    const unreadNotifs = notifications.filter(n => !n.read).length;
    const pendingWorkerID = workers.filter(w => w.workerIdStatus === 'Pending').length;
    const criticalAudit = auditLogs.filter(l => l.severity === 'critical').length;

    function getBadge(key: AdminNav): number | undefined {
        if (key === 'notifications') return unreadNotifs || undefined;
        if (key === 'workers') return pendingWorkerID || undefined;
        if (key === 'audit') return criticalAudit || undefined;
        return undefined;
    }

    const navItem = (key: AdminNav) => {
        const found = ADMIN_NAV.find(n => n.key === key)!;
        return { key: found.key, label: found.label, icon: found.icon, iconKind: found.iconKind, badge: getBadge(key) };
    };

    const adminNavEntries: SidebarNavEntry[] = [
        { kind: 'item', item: navItem('dashboard') },
        { kind: 'item', item: navItem('org') },
        { kind: 'item', item: navItem('workers') },
        {
            kind: 'group',
            group: {
                id: 'c2s',
                label: 'C2S Management',
                icon: navItem('groups').icon,
                items: [navItem('groups'), navItem('potential_mentees'), navItem('active_mentees'), navItem('c2s_home')],
            },
        },
        {
            kind: 'group',
            group: {
                id: 'reports',
                label: 'Reports & Analytics',
                icon: 'M9 17H7v-7h2v7zm4 0h-2V7h2v10zm4 0h-2v-4h2v4zm2.5 2.1h-15V5h15v14.1zm0-16.1h-15c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h15c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2z',
                items: [navItem('reports_growth'), navItem('reports_ministry'), navItem('reports_map')],
            },
        },
        {
            kind: 'group',
            group: {
                id: 'system',
                label: 'System',
                icon: navItem('notifications').icon,
                items: [navItem('notifications'), navItem('audit')],
            },
        },
    ];

    function handleTransferConfirm(result: TransferDepartmentResult) {
        // 1. Update worker record
        setWorkers(prev => prev.map(w => {
            if (w.id === result.workerId) {
                return {
                    ...w,
                    department: result.toDepartment,
                    ministry: result.toDepartment,
                    cluster: result.toCluster,
                };
            }
            return w;
        }));

        // 2. Append to audit logs
        const newLog: AuditLog = {
            id: `al-${Date.now()}`,
            type: 'rbac_change',
            actor: 'C2S Admin',
            actorInitials: 'CA',
            actorColor: '#D97706',
            action: 'Transferred Department',
            target: result.workerName,
            detail: `Transferred from ${result.fromDepartment} (${result.fromCluster}) to ${result.toDepartment} (${result.toCluster}) · Reason: ${result.reason}`,
            timestamp: 'Just now',
            severity: 'info',
        };
        setAuditLogs(prev => [newLog, ...prev]);

        // 3. Append to system notifications
        const newNotif: AdminNotification = {
            id: `an-${Date.now()}`,
            type: 'worker_id',
            title: 'Department Transfer Completed',
            text: `${result.workerName} was successfully transferred to ${result.toDepartment} Ministry (${result.toCluster}).`,
            time: 'Just now',
            read: false,
            priority: 'medium',
        };
        setNotifications(prev => [newNotif, ...prev]);

        // 4. Show confirmation toast
        setToast({
            title: 'Department Transfer Successful',
            desc: `${result.workerName} is now assigned to ${result.toDepartment} (${result.toCluster}).`,
        });
        setTimeout(() => {
            setToast(null);
        }, 4500);
    }

    return (
        <div className="min-h-screen dashboard-shell relative" style={{ background: 'var(--bg-page)' }}>

            {/* ── Toast Notification Banner ── */}
            {toast && (
                <div className="fixed top-20 right-6 z-[11000] max-w-md bg-white border border-[#BAE6FD] rounded-2xl shadow-2xl p-4 flex items-start gap-3 animate-in fade-in slide-in-from-top-4 duration-300">
                    <div className="w-9 h-9 rounded-xl bg-[#E0F2FE] text-[#0369A1] flex items-center justify-center shrink-0 font-black">
                        ✓
                    </div>
                    <div className="flex-1 min-w-0">
                        <p className="text-xs font-bold text-gray-900">{toast.title}</p>
                        <p className="text-[11px] text-gray-600 mt-0.5 leading-relaxed">{toast.desc}</p>
                    </div>
                    <button
                        onClick={() => setToast(null)}
                        className="text-gray-400 hover:text-gray-600 p-1"
                    >
                        ✕
                    </button>
                </div>
            )}

            {/* ── Transfer Department Modal ── */}
            {transferringWorker && (
                <TransferDepartmentModal
                    worker={transferringWorker}
                    onClose={() => setTransferringWorker(null)}
                    onConfirm={handleTransferConfirm}
                />
            )}

            {/* Mobile overlay */}
            {sidebarOpen && (
                <div className="fixed inset-0 z-40 bg-black/50 md:hidden" onClick={() => setSidebarOpen(false)} />
            )}

            {/* ── Left Sidebar (full viewport height with brand header) ── */}
            <aside className={`sidebar-nav ${sidebarCollapsed ? 'w-72 md:w-[68px]' : 'w-72'} border-r flex flex-col pt-0 pb-4 fixed top-0 bottom-0 left-0 ${sidebarOpen ? 'z-50 translate-x-0' : 'z-40 -translate-x-full md:translate-x-0'} transition-all duration-200`}>

                <SidebarBrandHeader collapsed={sidebarCollapsed} />

                {/* MENU label + collapse toggle */}
                <div className={`flex items-center pt-4 mb-3 ${sidebarCollapsed ? 'justify-between px-5 md:justify-center md:px-0 md:mb-2' : 'justify-between px-4'}`}>
                    <p className={`text-[10px] font-bold text-gray-400 uppercase tracking-widest ${sidebarCollapsed ? 'md:hidden' : ''}`}>Menu</p>
                    <SidebarCollapseButton collapsed={sidebarCollapsed} onToggle={() => setSidebarCollapsed(c => !c)} />
                </div>

                <SidebarNavList
                    entries={adminNavEntries}
                    activeKey={!settingsSection ? activeNav : null}
                    collapsed={sidebarCollapsed}
                    onSelect={(key) => { setActiveNav(key as AdminNav); setSettingsSection(null); setSidebarOpen(false); }}
                />
                {/* Settings dropdown at bottom */}
                <SidebarSettingsDropdown
                    label="Settings"
                    activeSection={settingsSection}
                    collapsed={sidebarCollapsed}
                    onExpandSidebar={() => setSidebarCollapsed(false)}
                    extraItem={{
                        label: 'System Settings',
                        active: !settingsSection && (activeNav === 'settings' || activeNav === 'rbac'),
                        onClick: () => { setActiveNav('settings'); setSettingsSection(null); setSidebarOpen(false); },
                    }}
                    onSelect={(sec) => { setSettingsSection(sec); setSidebarOpen(false); }}
                />
            </aside>

            {/* ── Main Content ── */}
            <div className={`${sidebarCollapsed ? 'md:ml-[68px]' : 'md:ml-72'} pb-16 min-w-0 transition-[margin] duration-200`}>

                <DashboardTopHeader
                    pageTitle={settingsSection === 'profile' ? 'My Profile' : settingsSection ? 'Settings' : (activeNav === 'settings' || activeNav === 'rbac') ? 'System Settings' : ADMIN_NAV.find(n => n.key === activeNav)?.label ?? 'Dashboard'}
                    onOpenMenu={() => setSidebarOpen(true)}
                    onOpenProfile={() => { setSettingsSection('profile'); setSidebarOpen(false); }}
                />

                <div className="pt-4 md:pt-5 px-4 sm:px-6">
                    {settingsSection ? (
                        <SettingsPageView section={settingsSection} />
                    ) : (
                        <>
                            {activeNav === 'dashboard' && (
                                <DashboardTab
                                    homeGroups={homeGroups}
                                    onUpdateHomeGroupStatus={handleHomeGroupStatusUpdate}
                                    onOpenHomeGroupsTab={() => setActiveNav('c2s_home')}
                                />
                            )}
                            {activeNav === 'org' && (
                                <OrgStructureTab
                                    workers={workers}
                                    onTransferWorker={w => setTransferringWorker(w)}
                                    onNavigate={(nav) => setActiveNav(nav)}
                                    onNotifyAction={(title, desc, auditAction, auditTarget) => {
                                        if (auditAction && auditTarget) {
                                            setAuditLogs(prev => [
                                                {
                                                    id: `al-${Date.now()}`,
                                                    type: 'rbac_change',
                                                    actor: 'C2S Admin',
                                                    actorInitials: 'CA',
                                                    actorColor: '#D97706',
                                                    action: auditAction,
                                                    target: auditTarget,
                                                    detail: desc,
                                                    timestamp: 'Just now',
                                                    severity: 'info',
                                                },
                                                ...prev,
                                            ]);
                                        }
                                        setToast({ title, desc });
                                        setTimeout(() => setToast(null), 4000);
                                    }}
                                />
                            )}
                            {activeNav === 'workers' && <WorkersTab workers={workers} setWorkers={setWorkers} onTransferWorker={w => setTransferringWorker(w)} />}
                            {activeNav === 'groups' && <GroupsTab />}
                            {activeNav === 'potential_mentees' && <PotentialMenteesTab />}
                            {activeNav === 'active_mentees' && <ActiveMenteesTab />}
                            {activeNav === 'c2s_home' && (
                                <C2SHomeTab
                                    homeGroups={homeGroups}
                                    onUpdateHomeGroupStatus={handleHomeGroupStatusUpdate}
                                />
                            )}
                            {(activeNav === 'reports_growth' || activeNav === 'reports_ministry' || activeNav === 'reports_map') && (
                                <ReportsTab
                                    reportType={
                                        activeNav === 'reports_ministry'
                                            ? 'ministry'
                                            : activeNav === 'reports_map'
                                                ? 'map'
                                                : 'growth'
                                    }
                                />
                            )}
                            {activeNav === 'notifications' && <NotificationsTab notifs={notifications} setNotifs={setNotifications} />}
                            {activeNav === 'audit' && <AuditLogsTab logs={auditLogs} />}
                            {(activeNav === 'settings' || activeNav === 'rbac') && <SettingsTab initialSection={activeNav === 'rbac' ? 'rbac' : undefined} />}
                        </>
                    )}
                </div>
            </div>
        </div>
    );
}
