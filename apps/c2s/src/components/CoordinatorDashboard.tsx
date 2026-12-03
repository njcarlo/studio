'use client';

import CustomSelect from '@/components/CustomSelect';
import ModernDatePicker from '@/components/ModernDatePicker';
import ActionMenu, { ActionIcons } from '@/components/ActionMenu';
import ConfirmModal from '@/components/ConfirmModal';
import FormModalHeader from '@/components/FormModalHeader';
import SideDrawerHeader from '@/components/SideDrawerHeader';
import MentorProfileModal from '@/components/MentorProfileModal';
import { useState, useEffect } from 'react';
import { useAuth } from '@/lib/auth-context';
import {
    COORD_POTENTIAL_MENTEES, COORD_MENTORS, COORD_GROUPS, COORD_NOTIFICATIONS,
    type CoordPotentialMentee, type CoordMentor, type CoordGroup,
} from '@/lib/data';
import { HUB_APPLICATIONS_KEY } from '@/components/C2SHubModal';
import { SharedDashboardTab, CHURCH_WIDE_DATA } from '@/components/DashboardSharedWidgets';
import DashboardWelcomeBanner from '@/components/DashboardWelcomeBanner';
import type { ReactNode } from 'react';
import { SidebarCollapseButton, SidebarNavList, SidebarSettingsDropdown, SettingsPageView, useScrollToTop, type MySettingsSection, type SidebarNavEntry } from '@/components/SettingsModal';
import { SidebarBrandHeader, DashboardTopHeader } from '@/components/DashboardHeader';
import { exportToCsv } from '@/lib/export-csv';
import {
    ResponsiveContainer, PieChart, Pie, Cell, Tooltip, BarChart, Bar,
    LineChart, Line, CartesianGrid, XAxis, YAxis, Legend,
} from 'recharts';

const TOOLTIP_STYLE = {
    borderRadius: '10px', border: 'none',
    boxShadow: '0 4px 16px rgba(0,0,0,0.10)', fontSize: '12px', padding: '8px 14px',
};

// ─── Helpers ─────────────────────────────────────────────────────────────────
const AVATAR_COLORS = ['#D97706', '#D97706', '#1971c2', '#e67700', '#D97706'];
function avatarColor(id: string) {
    let h = 0;
    for (let i = 0; i < id.length; i++) h = id.charCodeAt(i) + ((h << 5) - h);
    return AVATAR_COLORS[Math.abs(h) % AVATAR_COLORS.length];
}

const STATUS_STYLE: Record<string, string> = {
    'New': 'bg-[#1d4ed8] text-white',
    'Waiting for Assignment': 'bg-[#FEF3C7] text-[#B45309] border border-[#FDE68A]',
    'Assigned to Mentor': 'bg-[#D97706] text-white',
    'Interview Scheduled': 'bg-[#D97706] text-white',
    'Interview Completed': 'bg-[#D97706] text-white',
    'Accepted': 'bg-[#166534] text-white',
};

export type CoordReportSection = 'assignment' | 'monthly' | 'barangay' | 'mentor';

const COORD_REPORT_NAV_ITEMS: { key: `reports_${CoordReportSection}`; label: string; iconKind: 'stroke'; icon: string }[] = [
    { key: 'reports_assignment', label: 'Assignment Reports', iconKind: 'stroke', icon: 'M9 11l3 3L22 4 M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11' },
    { key: 'reports_monthly', label: 'Monthly Potential', iconKind: 'stroke', icon: 'M3 17l6-6 4 4 8-8 M17 7h4v4' },
    { key: 'reports_barangay', label: 'Per Barangay', iconKind: 'stroke', icon: 'M3 21h18 M5 21V7l7-4 7 4v14 M9 21v-6h6v6' },
    { key: 'reports_mentor', label: 'Per Mentor', iconKind: 'stroke', icon: 'M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z' },
];

// ─── Nav ─────────────────────────────────────────────────────────────────────
const COORD_NAV = [
    { key: 'dashboard', label: 'Dashboard', icon: 'M4 6H2v14c0 1.1.9 2 2 2h14v-2H4V6zm16-4H8c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm0 14H8V4h12v12zm-2-4H10v-2h8v2zm-4 4H10v-2h4v2zm4-8H10V6h8v2z' },
    { key: 'notifs', label: 'Notifications', icon: 'M12 22c1.1 0 2-.9 2-2h-4c0 1.1.9 2 2 2zm6-6v-5c0-3.07-1.63-5.64-4.5-6.32V4c0-.83-.67-1.5-1.5-1.5s-1.5.67-1.5 1.5v.68C7.64 5.36 6 7.92 6 11v5l-2 2v1h16v-1l-2-2z' },
    { key: 'potential', label: 'Potential Mentees', icon: 'M15 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm-9-2V7H4v3H1v2h3v3h2v-3h3v-2H6zm9 4c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z' },
    { key: 'potential_c2s', label: 'Potential C2S Home', icon: 'M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z' },
    { key: 'mentors', label: 'Mentors', icon: 'M12 1L3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-9-4z' },
    { key: 'groups', label: 'C2S Groups', icon: 'M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5c-1.66 0-3 1.34-3 3s1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5C6.34 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.97 1.97 3.45V19h6v-2.5c0-2.33-4.67-3.5-7-3.5z' },
    { key: 'reports', label: 'Reports', icon: 'M9 17H7v-7h2v7zm4 0h-2V7h2v10zm4 0h-2v-4h2v4zm2.5 2.1h-15V5h15v14.1zm0-16.1h-15c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h15c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2z' },
];

// ─── Schedule Interview Modal ─────────────────────────────────────────────────
function InterviewModal({ name, onClose }: { name: string; onClose: () => void }) {
    const [date, setDate] = useState('');
    const [time, setTime] = useState('10:00');
    const [notes, setNotes] = useState('');
    const [done, setDone] = useState(false);
    return (
        <>
            <div className="fixed inset-0 z-[9999] bg-black/55 backdrop-blur-[2px]" onClick={onClose} />
            <div className="fixed inset-0 z-[10000] flex items-center justify-center p-3 sm:p-4" onClick={onClose}>
                <div
                    className="rounded-2xl shadow-2xl w-full max-w-md max-h-[90vh] flex flex-col overflow-hidden border-0"
                    style={{ backgroundColor: 'transparent', border: 'none' }}
                    onClick={e => e.stopPropagation()}
                >
                    <FormModalHeader
                        title="Schedule Interview"
                        subtitle={`For ${name}`}
                        onClose={onClose}
                        icon={
                            <svg className="w-4 h-4 sm:w-5 sm:h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                                <line x1="16" y1="2" x2="16" y2="6" />
                                <line x1="8" y1="2" x2="8" y2="6" />
                                <line x1="3" y1="10" x2="21" y2="10" />
                            </svg>
                        }
                    />
                    <div className="overflow-y-auto flex-1 min-h-0 bg-white dark:bg-[#1A2026] p-5 sm:p-6 flex flex-col gap-3.5">
                        <div>
                            <label htmlFor="interview-date-picker" className="block text-xs font-semibold text-[#181F26] dark:text-slate-200 mb-1.5">Interview Date</label>
                            <ModernDatePicker
                                id="interview-date-picker"
                                value={date}
                                onChange={setDate}
                                placeholder="Select interview date"
                            />
                        </div>
                        <div>
                            <label className="block text-xs font-semibold text-[#181F26] dark:text-slate-200 mb-1.5">Interview Time</label>
                            <input type="time" value={time} onChange={e => setTime(e.target.value)}
                                className="w-full h-10 bg-white dark:bg-[#222933] border border-[#E2E8E5] dark:border-[#2A323D] rounded-[0.625rem] px-3.5 text-sm text-[#181F26] dark:text-[#E6EDF3] focus:outline-none focus:ring-2 focus:ring-[#0284C7]/25 focus:border-[#0284C7]" />
                        </div>
                        <div>
                            <label className="block text-xs font-semibold text-[#181F26] dark:text-slate-200 mb-1.5">Notes</label>
                            <textarea rows={3} value={notes} onChange={e => setNotes(e.target.value)}
                                placeholder="Interview notes or preparation..."
                                className="w-full bg-white dark:bg-[#222933] border border-[#E2E8E5] dark:border-[#2A323D] rounded-[0.625rem] px-3.5 py-2.5 text-sm text-[#181F26] dark:text-[#E6EDF3] focus:outline-none focus:ring-2 focus:ring-[#0284C7]/25 focus:border-[#0284C7] resize-none" />
                        </div>
                    </div>
                    <div className="shrink-0 bg-white dark:bg-[#1A2026] border-t border-[#E2E8E5] dark:border-[#2A323D] px-5 sm:px-6 py-3.5 flex gap-3">
                        <button type="button" onClick={onClose} className="flex-1 text-sm font-bold text-[#181F26] dark:text-[#E6EDF3] bg-white dark:bg-[#1A2026] border border-[#E2E8E5] dark:border-[#2A323D] px-[1.375rem] py-[0.625rem] rounded-xl hover:bg-gray-50 dark:hover:bg-[#222933] focus:outline-none focus:ring-4 focus:ring-[#0284C7]/25 transition-colors cursor-pointer">Cancel</button>
                        <button
                            type="button"
                            onClick={() => { setDone(true); setTimeout(onClose, 900); }}
                            className="flex-1 text-sm font-bold text-white px-[1.375rem] py-[0.625rem] rounded-xl bg-[#0284C7] hover:bg-[#0369A1] focus:outline-none focus:ring-4 focus:ring-[#0284C7]/25 transition-colors cursor-pointer">
                            {done ? 'Scheduled!' : 'Schedule Interview'}
                        </button>
                    </div>
                </div>
            </div>
        </>
    );
}

// ─── Assign to Mentor Modal ───────────────────────────────────────────────────
function AssignMentorModal({ mentee, mentors, onClose, onAssign }: {
    mentee: CoordPotentialMentee;
    mentors: CoordMentor[];
    onClose: () => void;
    onAssign: (menteeId: string, mentorName: string) => void;
}) {
    const [selected, setSelected] = useState('');
    const available = mentors.filter(m => m.status === 'Active' && m.availableSlots > 0);

    return (
        <>
            <div className="fixed inset-0 z-[9999] bg-black/55 backdrop-blur-[2px]" onClick={onClose} />
            <div className="fixed inset-0 z-[10000] flex items-center justify-center p-3 sm:p-4" onClick={onClose}>
                <div
                    className="rounded-2xl shadow-2xl w-full max-w-md max-h-[90vh] flex flex-col overflow-hidden border-0"
                    style={{ backgroundColor: 'transparent', border: 'none' }}
                    onClick={e => e.stopPropagation()}
                >
                    <FormModalHeader
                        title="Assign to Mentor"
                        subtitle={<>For <span className="font-semibold text-white">{mentee.name}</span></>}
                        onClose={onClose}
                    />
                    <div className="overflow-y-auto flex-1 min-h-0 bg-white dark:bg-[#1A2026] p-5 sm:p-6 flex flex-col gap-4">
                        <div className="rounded-xl p-4 text-xs text-gray-600 dark:text-slate-300 border border-[#E2E8E5] dark:border-[#2A323D]" style={{ background: 'var(--bg-subtle)' }}>
                            <p className="font-semibold text-gray-800 dark:text-slate-100 mb-1">Preferred Groups</p>
                            <p>{mentee.preferredGroups.join(', ')}</p>
                        </div>
                        <div className="flex flex-col gap-2">
                            <p className="text-xs font-semibold text-[#181F26] dark:text-slate-200">Select Mentor</p>
                            {available.length === 0 && (
                                <p className="text-xs text-gray-400 italic">No available mentors with open slots.</p>
                            )}
                            {available.map(m => (
                                <label key={m.id} className={`flex items-center gap-3 p-3 rounded-xl border-2 cursor-pointer transition-colors ${selected === m.name ? 'border-[#0284C7] bg-[#F0F9FF] dark:bg-[#0284C7]/15' : 'border-gray-100 dark:border-[#2A323D] hover:border-gray-200'}`}>
                                    <input type="radio" name="mentor" value={m.name} checked={selected === m.name} onChange={() => setSelected(m.name)} className="sr-only" />
                                    <div className="w-8 h-8 rounded-full flex items-center justify-center text-white text-[10px] font-black shrink-0" style={{ background: m.color }}>{m.initials}</div>
                                    <div className="flex-1 min-w-0">
                                        <p className="text-sm font-semibold text-gray-900 dark:text-slate-100">{m.name}</p>
                                        <p className="text-xs text-gray-400">{m.group} · {m.availableSlots} slots left</p>
                                    </div>
                                    {selected === m.name && (
                                        <svg className="w-5 h-5 text-[#0284C7] dark:text-[#38BDF8] shrink-0" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z" /></svg>
                                    )}
                                </label>
                            ))}
                        </div>
                    </div>
                    <div className="shrink-0 bg-white dark:bg-[#1A2026] border-t border-[#E2E8E5] dark:border-[#2A323D] px-5 sm:px-6 py-3.5 flex gap-3">
                        <button type="button" onClick={onClose} className="flex-1 text-sm font-bold text-[#181F26] dark:text-[#E6EDF3] bg-white dark:bg-[#1A2026] border border-[#E2E8E5] dark:border-[#2A323D] px-[1.375rem] py-[0.625rem] rounded-xl hover:bg-gray-50 dark:hover:bg-[#222933] focus:outline-none focus:ring-4 focus:ring-[#0284C7]/25 transition-colors cursor-pointer">Cancel</button>
                        <button
                            type="button"
                            onClick={() => { if (selected) { onAssign(mentee.id, selected); onClose(); } }}
                            disabled={!selected}
                            className="flex-1 text-sm font-bold text-white px-[1.375rem] py-[0.625rem] rounded-xl bg-[#0284C7] hover:bg-[#0369A1] focus:outline-none focus:ring-4 focus:ring-[#0284C7]/25 transition-all cursor-pointer disabled:bg-[#0284C7] disabled:opacity-45 disabled:cursor-not-allowed">
                            Assign
                        </button>
                    </div>
                </div>
            </div>
        </>
    );
}

// ─── View Details Modal ───────────────────────────────────────────────────────
function ViewDetailsModal({ mentee, onClose, onAssign, onRecommend }: {
    mentee: CoordPotentialMentee;
    onClose: () => void;
    onAssign: () => void;
    onRecommend: () => void;
}) {
    return (
        <>
            <div className="fixed inset-0 z-[9999] bg-black/55 backdrop-blur-[2px]" onClick={onClose} />
            <div className="fixed top-0 right-0 bottom-0 z-[10000] w-[480px] max-w-full bg-white dark:bg-[#1A2026] border-l border-[#E2E8E5] dark:border-[#2A323D] shadow-2xl flex flex-col overflow-hidden">
                <SideDrawerHeader
                    title="Potential Mentee Details"
                    subtitle={`Submitted ${mentee.dateSubmitted}`}
                    onClose={onClose}
                />
                <div className="flex-1 overflow-y-auto px-6 py-5 flex flex-col gap-4">
                    {/* Identity */}
                    <div className="flex items-center gap-3">
                        <div className="w-12 h-12 rounded-full flex items-center justify-center text-white text-sm font-black shrink-0" style={{ background: avatarColor(mentee.id) }}>{mentee.initials}</div>
                        <div>
                            <div className="flex items-center gap-2">
                                <p className="font-bold text-gray-900 text-base">{mentee.name}</p>
                                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${STATUS_STYLE[mentee.status]}`}>{mentee.status}</span>
                            </div>
                            <p className="text-xs text-gray-400 mt-0.5">{mentee.age} · {mentee.gender} · {mentee.phone}</p>
                        </div>
                    </div>
                    {/* Personal Info */}
                    <section className="rounded-xl border border-gray-100 overflow-hidden" style={{ background: 'var(--bg-subtle)' }}>
                        <p className="text-[9px] font-semibold text-gray-400 uppercase tracking-widest px-4 pt-3 pb-2">Personal Information</p>
                        <div className="divide-y divide-gray-100">
                            {[
                                { label: 'Email', value: mentee.email },
                                { label: 'Phone', value: mentee.phone },
                                { label: 'Birthday', value: mentee.birthday },
                                { label: 'Barangay', value: mentee.barangay },
                                { label: 'Facebook', value: `Facebook.com/${mentee.facebook}` },
                                { label: 'First Attended', value: mentee.firstAttended },
                                { label: 'Source', value: mentee.source },
                                { label: 'Group Type', value: mentee.groupType },
                            ].map(r => (
                                <div key={r.label} className="flex items-center justify-between px-4 py-2.5">
                                    <span className="text-xs text-gray-500">{r.label}</span>
                                    <span className="text-xs font-medium text-gray-800">{r.value}</span>
                                </div>
                            ))}
                        </div>
                    </section>
                    {/* Preferred Groups */}
                    <section className="rounded-xl border border-gray-100 overflow-hidden" style={{ background: 'var(--bg-subtle)' }}>
                        <p className="text-[9px] font-semibold text-gray-400 uppercase tracking-widest px-4 pt-3 pb-2">Preferred Groups (up to 2)</p>
                        <div className="divide-y divide-gray-100">
                            {mentee.preferredGroups.map((g, i) => (
                                <div key={i} className="flex items-center justify-between px-4 py-2.5">
                                    <span className="text-xs text-gray-500">Choice {i + 1}</span>
                                    <span className="text-xs font-medium text-gray-800">{g}</span>
                                </div>
                            ))}
                        </div>
                    </section>
                    {/* Notes */}
                    <section className="rounded-xl border border-gray-100 px-4 py-3" style={{ background: 'var(--bg-subtle)' }}>
                        <p className="text-[9px] font-semibold text-gray-400 uppercase tracking-widest mb-2">Notes</p>
                        <p className="text-xs text-gray-600 leading-relaxed">{mentee.notes}</p>
                    </section>
                    {mentee.assignedMentor && (
                        <section className="rounded-xl bg-[rgba(2,132,199,0.08)] dark:bg-[rgba(56,189,248,0.14)] border border-[#0284C7]/20 dark:border-[#38BDF8]/30 px-4 py-3">
                            <p className="text-[9px] font-semibold text-[#0284C7] dark:text-[#38BDF8] uppercase tracking-widest mb-1">Assigned Mentor</p>
                            <p className="text-sm font-bold text-gray-900 dark:text-[#E6EDF3]">{mentee.assignedMentor}</p>
                        </section>
                    )}
                </div>
                {/* Footer */}
                <div className="px-6 py-4 border-t border-[#E2E8E5] dark:border-[#2A323D] bg-[#F8FAFC] dark:bg-[#151A20] flex gap-3 shrink-0">
                    <button type="button" onClick={onAssign} className="flex-1 text-sm font-bold text-white px-[1.375rem] py-[0.625rem] rounded-xl bg-[#0284C7] hover:bg-[#0369A1] focus:outline-none focus:ring-4 focus:ring-[#0284C7]/25 transition-colors cursor-pointer">
                        Assign to Mentor
                    </button>
                    <button type="button" onClick={onRecommend} className="flex-1 text-sm font-bold text-[#181F26] dark:text-[#E6EDF3] bg-white dark:bg-[#1F262E] border border-[#E2E8E5] dark:border-[#2A323D] hover:bg-slate-50 dark:hover:bg-[#27303A] px-[1.375rem] py-[0.625rem] rounded-xl focus:outline-none focus:ring-4 focus:ring-[#0284C7]/25 transition-colors cursor-pointer">
                        Recommend Group
                    </button>
                </div>
            </div>
        </>
    );
}

// ─── Recommend Group Modal ────────────────────────────────────────────────────
function RecommendGroupModal({ mentee, groups, onClose, onConfirm }: {
    mentee: CoordPotentialMentee;
    groups: CoordGroup[];
    onClose: () => void;
    onConfirm: (menteeId: string, groupName: string) => void;
}) {
    const [selected, setSelected] = useState('');
    const [done, setDone] = useState(false);
    const available = groups.filter(g => g.status === 'Open');
    return (
        <>
            <div className="fixed inset-0 z-[9999] bg-black/55 backdrop-blur-[2px]" onClick={onClose} />
            <div className="fixed inset-0 z-[10000] flex items-center justify-center p-3 sm:p-4" onClick={onClose}>
                <div
                    className="rounded-2xl shadow-2xl w-full max-w-md max-h-[90vh] flex flex-col overflow-hidden border-0"
                    style={{ backgroundColor: 'transparent', border: 'none' }}
                    onClick={e => e.stopPropagation()}
                >
                    <FormModalHeader
                        title="Recommend Another Group"
                        subtitle={<>For <span className="font-semibold text-white">{mentee.name}</span></>}
                        onClose={onClose}
                    />
                    <div className="overflow-y-auto flex-1 min-h-0 bg-white dark:bg-[#1A2026] p-5 sm:p-6 flex flex-col gap-2.5">
                        {available.map(g => (
                            <label key={g.id} className={`flex items-center gap-3 p-3 rounded-xl border-2 cursor-pointer transition-colors ${selected === g.name ? 'border-[#0E5B52] bg-[#F0FDFA] dark:bg-[#0E5B52]/15' : 'border-gray-100 dark:border-[#2A323D] hover:border-gray-200'}`}>
                                <input type="radio" name="group" value={g.name} checked={selected === g.name} onChange={() => setSelected(g.name)} className="sr-only" />
                                <div className="w-8 h-8 rounded-full flex items-center justify-center text-white text-[10px] font-black shrink-0" style={{ background: g.mentorColor }}>{g.mentorInitials}</div>
                                <div className="flex-1 min-w-0">
                                    <p className="text-sm font-semibold text-gray-900 dark:text-slate-100">{g.name}</p>
                                    <p className="text-xs text-gray-400">{g.barangay} · {g.availableSlots} slots · {g.type}</p>
                                </div>
                            </label>
                        ))}
                    </div>
                    <div className="shrink-0 bg-white dark:bg-[#1A2026] border-t border-[#E2E8E5] dark:border-[#2A323D] px-5 sm:px-6 py-3.5 flex gap-3">
                        <button type="button" onClick={onClose} className="flex-1 text-sm font-bold text-[#181F26] dark:text-[#E6EDF3] bg-white dark:bg-[#1A2026] border border-[#E2E8E5] dark:border-[#2A323D] px-[1.375rem] py-[0.625rem] rounded-xl hover:bg-gray-50 dark:hover:bg-[#222933] focus:outline-none focus:ring-4 focus:ring-[#0284C7]/25 transition-colors cursor-pointer">Cancel</button>
                        <button
                            type="button"
                            onClick={() => { if (selected) { setDone(true); setTimeout(() => { onConfirm(mentee.id, selected); onClose(); }, 800); } }}
                            disabled={!selected}
                            className="flex-1 text-sm font-bold text-white px-[1.375rem] py-[0.625rem] rounded-xl bg-[#0284C7] hover:bg-[#0369A1] focus:outline-none focus:ring-4 focus:ring-[#0284C7]/25 transition-all cursor-pointer disabled:bg-[#0284C7] disabled:opacity-45 disabled:cursor-not-allowed">
                            {done ? 'Recommended!' : 'Confirm'}
                        </button>
                    </div>
                </div>
            </div>
        </>
    );
}

// ─── Potential Mentees Tab ────────────────────────────────────────────────────
function PotentialMenteesTab({
    mentees, mentors, groups, statuses, onAssign, onStatusUpdate,
}: {
    mentees: CoordPotentialMentee[];
    mentors: CoordMentor[];
    groups: CoordGroup[];
    statuses: Record<string, CoordPotentialMentee['status']>;
    onAssign: (id: string, mentor: string) => void;
    onStatusUpdate: (id: string, status: CoordPotentialMentee['status']) => void;
}) {
    const [search, setSearch] = useState('');
    const [filter, setFilter] = useState<string>('All');
    const [viewingMentee, setViewingMentee] = useState<CoordPotentialMentee | null>(null);
    const [assigningMentee, setAssigningMentee] = useState<CoordPotentialMentee | null>(null);
    const [recommendingMentee, setRecommendingMentee] = useState<CoordPotentialMentee | null>(null);
    const [interviewMentee, setInterviewMentee] = useState<CoordPotentialMentee | null>(null);

    const STATUS_FILTERS = ['All', 'New', 'Waiting for Assignment', 'Assigned to Mentor', 'Interview Scheduled', 'Accepted'];

    const resolved = mentees.map(m => ({ ...m, status: (statuses[m.id] ?? m.status) as CoordPotentialMentee['status'] }));
    const filtered = resolved.filter(m => {
        const ms = search.toLowerCase();
        return (filter === 'All' || m.status === filter) &&
            (m.name.toLowerCase().includes(ms) || m.barangay.toLowerCase().includes(ms) || m.preferredGroups.some(g => g.toLowerCase().includes(ms)));
    });

    return (
        <div>
            {viewingMentee && (
                <ViewDetailsModal
                    mentee={{ ...viewingMentee, status: statuses[viewingMentee.id] ?? viewingMentee.status } as CoordPotentialMentee}
                    onClose={() => setViewingMentee(null)}
                    onAssign={() => { setViewingMentee(null); setAssigningMentee(viewingMentee); }}
                    onRecommend={() => { setViewingMentee(null); setRecommendingMentee(viewingMentee); }}
                />
            )}
            {interviewMentee && (
                <InterviewModal name={interviewMentee.name} onClose={() => setInterviewMentee(null)} />
            )}
            {assigningMentee && (
                <AssignMentorModal
                    mentee={assigningMentee}
                    mentors={mentors}
                    onClose={() => setAssigningMentee(null)}
                    onAssign={(id, mentor) => { onAssign(id, mentor); onStatusUpdate(id, 'Assigned to Mentor'); }}
                />
            )}
            {recommendingMentee && (
                <RecommendGroupModal
                    mentee={recommendingMentee}
                    groups={groups}
                    onClose={() => setRecommendingMentee(null)}
                    onConfirm={(id) => onStatusUpdate(id, 'Waiting for Assignment')}
                />
            )}

            <div className="mb-6">
                <h1 className="text-[1.75rem] font-extrabold tracking-[0.02em] uppercase text-gray-900 leading-tight">Potential Mentees</h1>
                <p className="text-sm text-gray-400 mt-1">All incoming potential mentees for this cluster.</p>
            </div>

            {/* Filters */}
            <div className="flex flex-wrap items-center gap-3 mb-5">
                <div className="relative w-full sm:w-64">
                    <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><circle cx="11" cy="11" r="8" /><path strokeLinecap="round" d="M21 21l-4.35-4.35" /></svg>
                    <input type="text" placeholder="Search name, barangay, group..." value={search} onChange={e => setSearch(e.target.value)}
                        className="pl-9 pr-3 py-2 text-xs border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#D97706] w-full bg-white" />
                </div>
                <CustomSelect
                    value={filter}
                    onChange={e => setFilter(e.target.value as any)}
                    className="text-xs font-semibold px-3 py-2 rounded-xl border border-gray-200 bg-white text-gray-700 focus:outline-none focus:ring-2 focus:ring-[#D97706] min-w-[130px]"
                >
                    {STATUS_FILTERS.map(f => (
                        <option key={f} value={f}>{f === 'All' ? 'All Statuses' : f}</option>
                    ))}
                </CustomSelect>
            </div>

            {/* Mobile cards */}
            <div className="flex flex-col gap-3 sm:hidden">
                {filtered.map(m => (
                    <div key={m.id} className="bg-white rounded-2xl border border-gray-200 p-4 flex flex-col gap-3">
                        <div className="flex items-center gap-3">
                            <div className="w-9 h-9 rounded-full flex items-center justify-center text-white text-[10px] font-bold shrink-0" style={{ background: avatarColor(m.id) }}>{m.initials}</div>
                            <div className="flex-1 min-w-0">
                                <p className="font-semibold text-gray-900 text-sm">{m.name}</p>
                                <p className="text-[11px] text-gray-400">{m.age} · {m.gender} · {m.barangay}</p>
                            </div>
                            <span className={`text-[10px] font-semibold px-2.5 py-1 rounded-full shrink-0 ${STATUS_STYLE[m.status]}`}>{m.status}</span>
                            <ActionMenu
                                ariaLabel={`${m.name} actions`}
                                items={[
                                    { label: 'View', icon: ActionIcons.view, onClick: () => setViewingMentee(m) },
                                    { label: 'Schedule Interview', icon: ActionIcons.calendar, tone: 'positive', onClick: () => setInterviewMentee(m) },
                                ]}
                            />
                        </div>
                        <div className="text-xs text-gray-600">
                            <p className="text-[10px] text-gray-400 uppercase tracking-wider mb-1">Preferred Groups</p>
                            {m.preferredGroups.map((g, i) => <p key={i}><span className="text-gray-400">{i + 1}.</span> {g}</p>)}
                        </div>
                        <div className="flex items-center gap-3 text-[11px]">
                            <span className={`font-semibold px-2 py-0.5 rounded-full ${m.groupType === 'Community-based' ? 'bg-[#D97706] text-white' : 'bg-[#1971c2] text-white'}`}>{m.groupType}</span>
                            <span className="text-gray-400">{m.dateSubmitted}</span>
                        </div>
                    </div>
                ))}
                {filtered.length === 0 && (
                    <div className="bg-white rounded-2xl border border-gray-200 p-12 text-center">
                        <p className="text-sm text-gray-400">No potential mentees found</p>
                    </div>
                )}
            </div>

            {/* Desktop table */}
            <div className="hidden sm:block bg-white rounded-2xl border border-gray-200 overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full table-auto text-sm">
                        <colgroup>
                            <col className="w-[20%]" />
                            <col className="w-[22%]" />
                            <col className="w-[12%]" />
                            <col className="w-[14%]" />
                            <col className="w-[11%]" />
                            <col className="w-[14%]" />
                            <col className="w-[7%]" />
                        </colgroup>
                        <thead>
                            <tr className="table-header-row">
                                {['Name', 'Preferred Group (max 2)', 'Barangay', 'Type', 'Date Submitted', 'Status', 'Actions'].map((h, idx, arr) => (
                                    <th key={h} className={`px-6 py-4 font-semibold ${idx === arr.length - 1 ? 'table-col-center text-center' : 'text-left'}`}>{h}</th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {filtered.map(m => (
                                <tr key={m.id} className="transition-colors">
                                    <td className="px-6 py-4 text-left">
                                        <div className="flex items-center justify-start gap-2.5">
                                            <div className="w-7 h-7 rounded-full flex items-center justify-center text-white text-[10px] font-semibold shrink-0" style={{ background: avatarColor(m.id) }}>{m.initials}</div>
                                            <div className="text-left min-w-0">
                                                <p className="font-bold text-[#181F26] dark:text-[#E6EDF3] text-xs">{m.name}</p>
                                                <p className="text-[11px] text-[#64748B] dark:text-[#9BA7B4]">{m.age} · {m.gender}</p>
                                            </div>
                                        </div>
                                    </td>
                                    <td className="px-6 py-4 text-left">
                                        <div className="flex flex-col items-start gap-0.5">
                                            {m.preferredGroups.map((g, i) => (
                                                <span key={i} className="text-[11px] text-[#181F26] dark:text-[#E6EDF3] leading-snug text-left">
                                                    <span className="text-[#64748B] dark:text-[#9BA7B4] mr-1">{i + 1}.</span>{g}
                                                </span>
                                            ))}
                                        </div>
                                    </td>
                                    <td className="px-6 py-4 text-xs font-semibold text-[#181F26] dark:text-[#E6EDF3] text-left">{m.barangay}</td>
                                    <td className="px-6 py-4 text-left">
                                        <span className={`inline-flex items-center justify-center text-[10px] font-semibold px-2.5 py-1 rounded-full leading-none ${m.groupType === 'Community-based' ? 'bg-[#D97706] text-white' : 'bg-[#1971c2] text-white'}`}>
                                            {m.groupType}
                                        </span>
                                    </td>
                                    <td className="px-6 py-4 text-xs text-[#64748B] dark:text-[#9BA7B4] text-left tabular-nums">{m.dateSubmitted}</td>
                                    <td className="px-6 py-4 text-left">
                                        <span className={`inline-flex items-center justify-center text-[10px] font-semibold px-2.5 py-1 rounded-full leading-none ${STATUS_STYLE[m.status]}`}>{m.status}</span>
                                    </td>
                                    <td className="px-6 py-4 table-col-center text-center">
                                        <ActionMenu
                                            ariaLabel={`${m.name} actions`}
                                            items={[
                                                { label: 'View', icon: ActionIcons.view, onClick: () => setViewingMentee(m) },
                                                { label: 'Schedule Interview', icon: ActionIcons.calendar, tone: 'positive', onClick: () => setInterviewMentee(m) },
                                            ]}
                                        />
                                    </td>
                                </tr>
                            ))}
                            {filtered.length === 0 && (
                                <tr><td colSpan={7} className="px-6 py-12 text-center text-sm text-[#64748B]">No potential mentees found</td></tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}

// ─── Mentors Tab ──────────────────────────────────────────────────────────────
function MentorsTab({ mentors }: { mentors: CoordMentor[] }) {
    const [search, setSearch] = useState('');
    const [filter, setFilter] = useState<'All' | 'Active' | 'Inactive'>('All');
    const [viewingMentor, setViewingMentor] = useState<CoordMentor | null>(null);
    const filtered = mentors.filter(m => {
        const ms = search.toLowerCase();
        return (filter === 'All' || m.status === filter) &&
            (m.name.toLowerCase().includes(ms) || m.group.toLowerCase().includes(ms) || m.barangay.toLowerCase().includes(ms) || m.workerId.toLowerCase().includes(ms));
    });
    return (
        <div>
            {viewingMentor && (
                <MentorProfileModal
                    mentor={{
                        id: viewingMentor.id,
                        workerId: viewingMentor.workerId,
                        workerIdCreatedAt: viewingMentor.workerIdCreatedAt,
                        initials: viewingMentor.initials,
                        name: viewingMentor.name,
                        avatar: viewingMentor.color,
                        group: viewingMentor.group,
                        barangay: viewingMentor.barangay,
                        phone: viewingMentor.phone,
                        email: viewingMentor.email,
                        activeMentees: viewingMentor.activeMentees,
                        attendance: 88,
                        completion: 80,
                        devotion: 76,
                        status: viewingMentor.status,
                    }}
                    onClose={() => setViewingMentor(null)}
                />
            )}
            <div className="mb-6">
                <h1 className="text-[1.75rem] font-extrabold tracking-[0.02em] uppercase text-gray-900 leading-tight">Mentors</h1>
                <p className="text-sm text-gray-400 mt-1">All mentors within the cluster.</p>
            </div>
            <div className="flex flex-wrap items-center gap-3 mb-6">
                <div className="relative w-full sm:w-64">
                    <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><circle cx="11" cy="11" r="8" /><path strokeLinecap="round" d="M21 21l-4.35-4.35" /></svg>
                    <input type="text" placeholder="Search mentors..." value={search} onChange={e => setSearch(e.target.value)}
                        className="pl-9 pr-3 py-2 text-xs border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#D97706] w-full bg-white" />
                </div>
                <CustomSelect
                    value={filter}
                    onChange={e => setFilter(e.target.value as any)}
                    className="text-xs font-semibold px-3 py-2 rounded-xl border border-gray-200 bg-white text-gray-700 focus:outline-none focus:ring-2 focus:ring-[#D97706] min-w-[130px]"
                >
                    <option value="All">All Statuses</option>
                    <option value="Active">Active</option>
                    <option value="Inactive">Inactive</option>
                </CustomSelect>
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                {filtered.map(m => {
                    const slotPct = Math.round((m.activeMentees / m.groupCapacity) * 100);
                    return (
                        <div key={m.id} className="bg-white rounded-2xl border border-gray-200 p-5 flex flex-col gap-4">
                            <div className="flex items-start gap-4">
                                <div className="w-12 h-12 rounded-full flex items-center justify-center text-white text-sm font-black shrink-0" style={{ background: m.color }}>{m.initials}</div>
                                <div className="flex-1 min-w-0">
                                    <div className="flex items-start justify-between gap-2">
                                        <div>
                                            <p className="font-bold text-gray-900 text-base leading-tight">{m.name}</p>
                                            <p className="text-xs text-gray-400 mt-0.5">{m.group} · {m.barangay}</p>
                                        </div>
                                        <div className="flex items-center gap-1.5 shrink-0">
                                            <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full shrink-0 ${m.status === 'Active' ? 'bg-[#16a34a] text-white' : 'bg-gray-400 text-white'}`}>{m.status}</span>
                                            <ActionMenu
                                                ariaLabel={`${m.name} actions`}
                                                items={[
                                                    { label: 'View Profile', icon: ActionIcons.view, onClick: () => setViewingMentor(m) },
                                                ]}
                                            />
                                        </div>
                                    </div>
                                    <p className="text-xs font-bold text-[#181F26] dark:text-[#E6EDF3] tabular-nums mt-1.5">{m.workerId}</p>
                                    <div className="flex flex-wrap gap-x-4 gap-y-1 mt-1.5 text-[11px] text-gray-500 min-w-0">
                                        <span className="whitespace-nowrap">📞 {m.phone}</span>
                                        <span className="break-all">✉ {m.email}</span>
                                    </div>
                                </div>
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                                {[
                                    { label: 'Active Mentees', value: m.activeMentees, color: '#D97706' },
                                    { label: 'Available Slots', value: m.availableSlots, color: m.availableSlots > 0 ? '#D97706' : '#e67700' },
                                    { label: 'Group Capacity', value: m.groupCapacity, color: '#1971c2' },
                                ].map(s => (
                                    <div key={s.label} className="rounded-xl px-2 py-2.5 sm:p-3 text-center border" style={{ background: 'var(--bg-subtle)', borderColor: 'var(--border)' }}>
                                        <p className="text-xl font-black leading-none mb-0.5" style={{ color: s.color }}>{s.value}</p>
                                        <p className="text-[0.75rem] text-gray-400 whitespace-nowrap">{s.label}</p>
                                    </div>
                                ))}
                            </div>
                            {/* Capacity bar */}
                            <div>
                                <div className="flex justify-between mb-1">
                                    <span className="text-[11px] text-gray-500">Group Capacity Used</span>
                                    <span className="text-[11px] font-semibold text-gray-700">{slotPct}%</span>
                                </div>
                                <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                                    <div className="h-full rounded-full transition-all" style={{ width: `${slotPct}%`, background: slotPct >= 100 ? '#e67700' : '#D97706' }} />
                                </div>
                            </div>
                            {/* Availability badge */}
                            <div className="flex items-center justify-between">
                                <span className="text-xs text-gray-500">Availability</span>
                                <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full ${m.availableSlots > 0 && m.status === 'Active' ? 'bg-[#16a34a] text-white' : 'bg-[#dc2626] text-white'}`}>
                                    {m.availableSlots > 0 && m.status === 'Active' ? `${m.availableSlots} slots available` : 'Not Available'}
                                </span>
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}

// ─── C2S Groups Tab ───────────────────────────────────────────────────────────
function GroupsTab({ groups }: { groups: CoordGroup[] }) {
    const [filter, setFilter] = useState<'All' | 'Community-based' | 'Church-based'>('All');
    const [statusFilter, setStatusFilter] = useState<'All' | 'Open' | 'Full' | 'Closed'>('All');
    const filtered = groups.filter(g => (filter === 'All' || g.type === filter) && (statusFilter === 'All' || g.status === statusFilter));
    return (
        <div>
            <div className="mb-6">
                <h1 className="text-[1.75rem] font-extrabold tracking-[0.02em] uppercase text-gray-900 leading-tight">C2S Groups</h1>
                <p className="text-sm text-gray-400 mt-1">All groups within the cluster.</p>
            </div>
            <div className="flex items-center gap-3 mb-5 flex-wrap">
                <CustomSelect
                    value={filter}
                    onChange={e => setFilter(e.target.value as any)}
                    className="text-xs font-semibold px-3 py-2 rounded-xl border border-gray-200 bg-white text-gray-700 focus:outline-none focus:ring-2 focus:ring-[#D97706] min-w-[150px]"
                >
                    <option value="All">All Types</option>
                    <option value="Community-based">Community-based</option>
                    <option value="Church-based">Church-based</option>
                </CustomSelect>
                <CustomSelect
                    value={statusFilter}
                    onChange={e => setStatusFilter(e.target.value as any)}
                    className="text-xs font-semibold px-3 py-2 rounded-xl border border-gray-200 bg-white text-gray-700 focus:outline-none focus:ring-2 focus:ring-[#D97706] min-w-[130px]"
                >
                    <option value="All">All Statuses</option>
                    <option value="Open">Open</option>
                    <option value="Full">Full</option>
                    <option value="Closed">Closed</option>
                </CustomSelect>
            </div>
            {/* Mobile cards */}
            <div className="sm:hidden bg-white rounded-2xl border border-gray-200 divide-y divide-gray-100">
                {filtered.map(g => {
                    const pct = Math.round((g.members / g.capacity) * 100);
                    return (
                        <div key={g.id} className="p-4 flex flex-col gap-2.5">
                            <div className="flex items-center justify-between gap-2">
                                <span className="font-semibold text-gray-900 text-sm leading-tight">{g.name}</span>
                                <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full shrink-0 ${g.type === 'Community-based' ? 'bg-[#D97706] text-white' : 'bg-[#1971c2] text-white'}`}>{g.type}</span>
                            </div>
                            <div className="flex items-center gap-2">
                                <div className="w-6 h-6 rounded-full flex items-center justify-center text-white text-[9px] font-black shrink-0" style={{ background: g.mentorColor }}>{g.mentorInitials}</div>
                                <span className="text-xs text-gray-600">{g.mentor}</span>
                            </div>
                            <p className="text-xs text-gray-500">{g.barangay}</p>
                            <div className="flex items-center gap-2">
                                <div className="flex-1 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                                    <div className="h-full rounded-full" style={{ width: `${pct}%`, background: pct >= 100 ? '#e67700' : '#D97706' }} />
                                </div>
                                <span className="text-xs text-gray-600">{g.members}/{g.capacity}</span>
                                <span className={`text-xs font-bold ${g.availableSlots > 0 ? 'text-[#D97706]' : 'text-[#e67700]'}`}>{g.availableSlots} open</span>
                            </div>
                            <div className="flex items-center justify-between gap-2">
                                <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full ${g.status === 'Open' ? 'bg-[#16a34a] text-white' : g.status === 'Full' ? 'bg-[#FEF3C7] text-[#B45309] border border-[#FDE68A]' : 'bg-gray-400 text-white'}`}>{g.status}</span>
                                <span className="text-xs text-gray-400">{g.schedule}</span>
                            </div>
                        </div>
                    );
                })}
            </div>
            {/* Desktop table */}
            <div className="hidden sm:block bg-white rounded-2xl border border-gray-200 overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full table-auto text-sm">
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
                                {['Group Name', 'Mentor', 'Barangay', 'Type', 'Members', 'Capacity', 'Available', 'Status', 'Schedule'].map(h => (
                                    <th key={h} className="px-6 py-4 text-left font-semibold">{h}</th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {filtered.map(g => {
                                const pct = Math.round((g.members / g.capacity) * 100);
                                return (
                                    <tr key={g.id} className="transition-colors">
                                        <td className="px-6 py-4 font-bold text-[#181F26] dark:text-[#E6EDF3] text-sm text-left">{g.name}</td>
                                        <td className="px-6 py-4 text-left">
                                            <div className="flex items-center justify-start gap-2">
                                                <div className="w-6 h-6 rounded-full flex items-center justify-center text-white text-[9px] font-black shrink-0" style={{ background: g.mentorColor }}>{g.mentorInitials}</div>
                                                <span className="text-xs font-semibold text-[#181F26] dark:text-[#E6EDF3]">{g.mentor}</span>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4 text-xs text-[#64748B] dark:text-[#9BA7B4] text-left">{g.barangay}</td>
                                        <td className="px-6 py-4 text-left">
                                            <span className={`inline-flex items-center justify-center text-[10px] font-semibold px-2.5 py-1 rounded-full leading-none ${g.type === 'Community-based' ? 'bg-[#D97706] text-white' : 'bg-[#1971c2] text-white'}`}>{g.type}</span>
                                        </td>
                                        <td className="px-6 py-4 text-left">
                                            <div className="flex items-center justify-start gap-2">
                                                <div className="w-16 h-1.5 bg-gray-100 rounded-full overflow-hidden shrink-0">
                                                    <div className="h-full rounded-full" style={{ width: `${pct}%`, background: pct >= 100 ? '#e67700' : '#D97706' }} />
                                                </div>
                                                <span className="text-xs font-semibold text-[#64748B] dark:text-[#9BA7B4] tabular-nums">{g.members}</span>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4 text-xs text-[#64748B] dark:text-[#9BA7B4] text-left tabular-nums">{g.capacity}</td>
                                        <td className="px-6 py-4 text-left tabular-nums">
                                            <span className={`text-xs font-bold ${g.availableSlots > 0 ? 'text-[#D97706]' : 'text-[#e67700]'}`}>{g.availableSlots}</span>
                                        </td>
                                        <td className="px-6 py-4 text-left">
                                            <span className={`inline-flex items-center justify-center text-[10px] font-bold px-2.5 py-1 rounded-full leading-none ${g.status === 'Open' ? 'bg-[#16a34a] text-white' : g.status === 'Full' ? 'bg-[#FEF3C7] text-[#B45309] border border-[#FDE68A]' : 'bg-gray-400 text-white'}`}>{g.status}</span>
                                        </td>
                                        <td className="px-6 py-4 text-xs text-[#64748B] dark:text-[#9BA7B4] text-left">{g.schedule}</td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}

// ─── Reports Tab (with embedded map) ─────────────────────────────────────────
function CoordReportsTab({ clusterName, groups, reportsContent }: {
    clusterName: string;
    groups: CoordGroup[];
    reportsContent?: ReactNode;
}) {
    const [mapFilter, setMapFilter] = useState<'All' | 'Open' | 'Full'>('All');
    const filteredGroups = groups.filter(g => g.type === 'Community-based' && (mapFilter === 'All' || g.status === mapFilter));
    const mapGroups = coordGroupsToMapGroups(filteredGroups);

    function handleExportCsv() {
        const slug = clusterName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
        exportToCsv(
            `${slug || 'coordinator'}-groups-report.csv`,
            ['Group Name', 'Barangay', 'Type', 'Members', 'Capacity', 'Available Slots', 'Mentor', 'Status', 'Schedule'],
            filteredGroups.map((g) => [g.name, g.barangay, g.type, g.members, g.capacity, g.availableSlots, g.mentor, g.status, g.schedule]),
        );
    }

    return (
        <div>
            <div className="flex flex-wrap items-start justify-between gap-3 mb-6">
                <div>
                    <h1 className="text-[1.75rem] font-extrabold tracking-[0.02em] uppercase text-gray-900 leading-tight">Reports</h1>
                    <p className="text-xs text-gray-400 mt-0.5">{clusterName}</p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                    <button
                        type="button"
                        onClick={handleExportCsv}
                        className="inline-flex items-center justify-center gap-1.5 h-[2.375rem] px-[1.125rem] py-2 text-[0.8125rem] font-semibold text-[#181F26] dark:text-[#E6EDF3] border border-[#E2E8E5] dark:border-[#2A323D] rounded-[0.625rem] bg-white dark:bg-[#1A2026] hover:bg-[#F8FAFC] dark:hover:bg-[#222933] leading-none transition-colors cursor-pointer"
                    >
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor"><path d="M19 9h-4V3H9v6H5l7 7 7-7zm-8 2V5h2v6h1.17L12 13.17 9.83 11H11zm-6 7h14v2H5z" /></svg>
                        Export CSV / Excel
                    </button>
                </div>
            </div>

            {/* Summary stat cards */}
            <div className="c2s-kpi-shell mb-6">
                <div className="c2s-kpi-grid">
                    {[
                        { value: COORD_POTENTIAL_MENTEES.length, label: 'Total Potential', sub: 'All statuses', icon: 'M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5c-1.66 0-3 1.34-3 3s1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5C6.34 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5z' },
                        { value: COORD_POTENTIAL_MENTEES.filter(m => m.status === 'New').length, label: 'New This Week', sub: 'Not yet processed', icon: 'M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z' },
                        { value: COORD_MENTORS.filter(m => m.status === 'Active').length, label: 'Active Mentors', sub: 'Available', icon: 'M12 1L3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-9-4z' },
                        { value: COORD_GROUPS.filter(g => g.status === 'Open').length, label: 'Open Groups', sub: 'Accepting now', icon: 'M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z' },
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

            {/* Charts (passed from dashboard/page.tsx) */}
            <div className="mb-10">{reportsContent}</div>

            {/* ── Interactive Map section ── */}
            <div className="mb-4">
                <h2 className="text-lg font-black text-gray-900">Interactive Map</h2>
                <p className="text-sm text-gray-400 mt-0.5">Community-based group distribution within the cluster — powered by OpenStreetMap.</p>
            </div>
            <div className="flex flex-wrap items-center gap-2 mb-4">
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
            <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden mb-4 map-container">
                <ClusterMapDynamic groups={mapGroups} accentColor="#047857" />
            </div>
            <div className="flex items-center flex-wrap gap-x-6 gap-y-2 mb-5">
                <div className="flex items-center gap-2">
                    <div className="w-4 h-4 rounded-full" style={{ background: '#047857' }} />
                    <span className="text-xs text-gray-600 font-medium">Community-based</span>
                </div>
                <p className="text-xs text-gray-400 sm:ml-auto hidden sm:block">Click a marker to see group details</p>
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {filteredGroups.map(g => (
                    <div key={g.id} className="bg-white rounded-2xl border border-gray-200 p-4 flex items-center gap-4">
                        <div className="w-10 h-10 rounded-full flex items-center justify-center text-white text-xs font-black shrink-0 shadow"
                            style={{ background: '#047857' }}>{g.members}</div>
                        <div className="flex-1 min-w-0">
                            <p className="font-bold text-gray-900 text-sm">{g.name}</p>
                            <p className="text-xs text-gray-400 mt-0.5">{g.barangay} · {g.mentor}</p>
                        </div>
                        <div className="text-right shrink-0 flex flex-col gap-1">
                            <span className="text-[10px] font-semibold px-2.5 py-1 rounded-full bg-[#E0F2FE] text-[#0369A1]">{g.type}</span>
                            <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full ${g.status === 'Open' ? 'bg-[#16a34a] text-white' : g.status === 'Full' ? 'bg-[#FEF3C7] text-[#B45309] border border-[#FDE68A]' : 'bg-gray-400 text-white'}`}>{g.status}</span>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}

// ─── Map Tab ──────────────────────────────────────────────────────────────────
import dynamic from 'next/dynamic';
import type { ClusterMapGroup } from '@/components/ClusterMap';

const ClusterMapDynamic = dynamic(() => import('@/components/ClusterMap'), { ssr: false });

function coordGroupsToMapGroups(groups: CoordGroup[]): ClusterMapGroup[] {
    // lat/lng approximate positions for each barangay group
    const coords: Record<string, { lat: number; lng: number }> = {
        'cg1': { lat: 14.3450, lng: 120.9280 },
        'cg2': { lat: 14.3380, lng: 120.9520 },
        'cg3': { lat: 14.3180, lng: 120.9400 },
        'cg4': { lat: 14.3320, lng: 120.9200 },
        'cg5': { lat: 14.3550, lng: 120.9350 },
        'cg6': { lat: 14.3480, lng: 120.9450 },
    };
    return groups.map(g => ({
        id: g.id, name: g.name, barangay: g.barangay,
        type: g.type, members: g.members, capacity: g.capacity,
        mentor: g.mentor, status: g.status,
        lat: coords[g.id]?.lat ?? 14.3294,
        lng: coords[g.id]?.lng ?? 120.9367,
    }));
}

function CoordMapTab({ groups }: { groups: CoordGroup[] }) {
    const [mapFilter, setMapFilter] = useState<'All' | 'Open' | 'Full'>('All');
    const filtered = groups.filter(g => g.type === 'Community-based' && (mapFilter === 'All' || g.status === mapFilter));
    const mapGroups = coordGroupsToMapGroups(filtered);

    return (
        <div>
            <div className="flex items-start justify-between mb-6">
                <div>
                    <h1 className="text-[1.75rem] font-extrabold tracking-[0.02em] uppercase text-gray-900 leading-tight">Interactive Map</h1>
                    <p className="text-sm text-gray-400 mt-1">Community-based group distribution within the cluster — powered by OpenStreetMap.</p>
                </div>
            </div>
            <div className="flex flex-wrap items-center gap-2 mb-5">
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

            {/* OSM Map */}
            <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden mb-6 map-container">
                <ClusterMapDynamic groups={mapGroups} accentColor="#047857" />
            </div>

            {/* Legend + group list */}
            <div className="flex items-center flex-wrap gap-x-6 gap-y-2 mb-5">
                <div className="flex items-center gap-2">
                    <div className="w-4 h-4 rounded-full" style={{ background: '#047857' }} />
                    <span className="text-xs text-gray-600 font-medium">Community-based</span>
                </div>
                <p className="text-xs text-gray-400 sm:ml-auto hidden sm:block">Click a marker to see group details</p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {filtered.map(g => (
                    <div key={g.id} className="bg-white rounded-2xl border border-gray-200 p-4 flex items-center gap-4">
                        <div className="w-10 h-10 rounded-full flex items-center justify-center text-white text-xs font-black shrink-0 shadow"
                            style={{ background: '#047857' }}>{g.members}</div>
                        <div className="flex-1 min-w-0">
                            <p className="font-bold text-gray-900 text-sm">{g.name}</p>
                            <p className="text-xs text-gray-400 mt-0.5">{g.barangay} · {g.mentor}</p>
                        </div>
                        <div className="text-right shrink-0 flex flex-col gap-1">
                            <span className="text-[10px] font-semibold px-2.5 py-1 rounded-full bg-[#E0F2FE] text-[#0369A1]">{g.type}</span>
                            <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full ${g.status === 'Open' ? 'bg-[#16a34a] text-white' : g.status === 'Full' ? 'bg-[#FEF3C7] text-[#B45309] border border-[#FDE68A]' : 'bg-gray-400 text-white'}`}>{g.status}</span>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}

// ─── Dashboard Notifications (shown at bottom of Dashboard tab) ──────────────
function CoordDashboardNotifications() {
    const [notifs, setNotifs] = useState(COORD_NOTIFICATIONS);
    const unread = notifs.filter(n => !n.read).length;
    const iconMap: Record<string, { bg: string; color: string; path: string }> = {
        new_mentee: { bg: '#FEF3C7', color: '#D97706', path: 'M15 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm-9-2V7H4v3H1v2h3v3h2v-3h3v-2H6zm9 4c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z' },
        accepted: { bg: '#dcfce7', color: '#166534', path: 'M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z' },
        reassign: { bg: '#fef9c3', color: '#92400e', path: 'M12 5V1L7 6l5 5V7c3.31 0 6 2.69 6 6s-2.69 6-6 6-6-2.69-6-6H4c0 4.42 3.58 8 8 8s8-3.58 8-8-3.58-8-8-8z' },
        capacity: { bg: '#fee2e2', color: '#dc2626', path: 'M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z' },
        interview: { bg: '#FEF3C7', color: '#D97706', path: 'M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2z' },
    };
    return (
        <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden" style={{ boxShadow: '0 1px 4px rgba(0,0,0,0.06)' }}>
            <div className="px-6 py-4 border-b border-gray-50 flex items-center justify-between">
                <div>
                    <h2 className="font-bold text-gray-900 text-base">Dashboard Notifications</h2>
                    <p className="text-xs text-gray-400 mt-0.5">{unread > 0 ? `${unread} unread` : 'All caught up'}</p>
                </div>
                {unread > 0 && (
                    <button onClick={() => setNotifs(prev => prev.map(n => ({ ...n, read: true })))}
                        className="text-xs font-semibold text-[#D97706] hover:underline">Mark all as read</button>
                )}
            </div>
            <div className="divide-y divide-gray-50">
                {notifs.map(n => {
                    const ic = iconMap[n.type] ?? iconMap.new_mentee;
                    return (
                        <div key={n.id} onClick={() => setNotifs(prev => prev.map(x => x.id === n.id ? { ...x, read: true } : x))}
                            className={`flex items-start gap-4 px-6 py-4 cursor-pointer transition-colors hover:bg-gray-50 ${!n.read ? 'bg-[#FEF3C7]' : ''}`}>
                            <div className="w-9 h-9 rounded-full flex items-center justify-center shrink-0" style={{ background: ic.bg }}>
                                <svg width="18" height="18" viewBox="0 0 24 24" fill={ic.color}><path d={ic.path} /></svg>
                            </div>
                            <div className="flex-1 min-w-0">
                                <p className={`text-sm leading-snug ${n.read ? 'text-gray-600' : 'text-gray-900 font-medium'}`}>{n.text}</p>
                                <p className="text-xs text-gray-400 mt-1">{n.time}</p>
                            </div>
                            {!n.read && <div className="w-2 h-2 rounded-full bg-[#D97706] shrink-0 mt-1.5" />}
                        </div>
                    );
                })}
            </div>
        </div>
    );
}

// ─── Notifications Tab ────────────────────────────────────────────────────────
function CoordNotifsTab() {
    const [notifs, setNotifs] = useState(COORD_NOTIFICATIONS);
    const unread = notifs.filter(n => !n.read).length;
    const iconMap: Record<string, { bg: string; color: string; path: string }> = {
        new_mentee: { bg: '#FEF3C7', color: '#D97706', path: 'M15 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm-9-2V7H4v3H1v2h3v3h2v-3h3v-2H6zm9 4c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z' },
        accepted: { bg: '#dcfce7', color: '#166534', path: 'M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z' },
        reassign: { bg: '#fef9c3', color: '#92400e', path: 'M12 5V1L7 6l5 5V7c3.31 0 6 2.69 6 6s-2.69 6-6 6-6-2.69-6-6H4c0 4.42 3.58 8 8 8s8-3.58 8-8-3.58-8-8-8z' },
        capacity: { bg: '#fee2e2', color: '#dc2626', path: 'M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z' },
        interview: { bg: '#FEF3C7', color: '#D97706', path: 'M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2z' },
    };
    return (
        <div>
            <div className="flex items-start justify-between mb-6">
                <div>
                    <h1 className="text-[1.75rem] font-extrabold tracking-[0.02em] uppercase text-gray-900 leading-tight">Notifications</h1>
                    <p className="text-sm text-gray-400 mt-1">{unread} unread</p>
                </div>
                {unread > 0 && (
                    <button onClick={() => setNotifs(prev => prev.map(n => ({ ...n, read: true })))} className="text-xs font-semibold text-[#D97706] hover:underline">Mark all as read</button>
                )}
            </div>
            <div className="flex flex-col gap-3">
                {notifs.map(n => {
                    const ic = iconMap[n.type] ?? iconMap.new_mentee;
                    return (
                        <div key={n.id} onClick={() => setNotifs(prev => prev.map(x => x.id === n.id ? { ...x, read: true } : x))}
                            className={`bg-white rounded-2xl border p-5 flex items-start gap-4 cursor-pointer transition-colors ${n.read ? 'border-gray-100' : 'border-[#D97706]/30 bg-[#FEF3C7]'}`}>
                            <div className="w-10 h-10 rounded-full flex items-center justify-center shrink-0" style={{ background: ic.bg }}>
                                <svg className="w-5 h-5" viewBox="0 0 24 24" fill={ic.color}><path d={ic.path} /></svg>
                            </div>
                            <div className="flex-1 min-w-0">
                                <p className={`text-sm leading-snug ${n.read ? 'text-gray-600' : 'text-gray-900 font-medium'}`}>{n.text}</p>
                                <p className="text-xs text-gray-400 mt-1">{n.time}</p>
                            </div>
                            {!n.read && <div className="w-2 h-2 rounded-full bg-[#D97706] shrink-0 mt-1.5" />}
                        </div>
                    );
                })}
            </div>
        </div>
    );
}

// ─── Hub Application type ─────────────────────────────────────────────────────
interface HubApplication {
    id: string;
    name: string;
    barangay: string;
    phone: string;
    schedule: string;
    family: number;
    potential: number;
    submitted: string;
    status: 'Pending' | 'Approved' | 'Rejected';
}

const HUB_STATUS_STYLE: Record<string, string> = {
    'Pending': 'bg-[#FEF3C7] text-[#B45309] border border-[#FDE68A]',
    'Approved': 'bg-[#16a34a] text-white',
    'Rejected': 'bg-[#dc2626] text-white',
};

// ─── Potential C2S Groups Tab ─────────────────────────────────────────────────
function PotentialC2SGroupsTab() {
    const [apps, setApps] = useState<HubApplication[]>([]);
    const [search, setSearch] = useState('');
    const [filter, setFilter] = useState<'All' | 'Pending' | 'Approved' | 'Rejected'>('All');
    const [viewing, setViewing] = useState<HubApplication | null>(null);
    const [confirm, setConfirm] = useState<{ id: string; name: string; action: 'Approved' | 'Rejected' } | null>(null);

    function load() {
        try {
            const stored = JSON.parse(localStorage.getItem(HUB_APPLICATIONS_KEY) ?? '[]') as HubApplication[];
            setApps(stored);
        } catch { setApps([]); }
    }

    useEffect(() => {
        load();
        const handler = () => load();
        window.addEventListener('storage', handler);
        return () => window.removeEventListener('storage', handler);
    }, []);

    function updateStatus(id: string, status: HubApplication['status']) {
        const updated = apps.map(a => a.id === id ? { ...a, status } : a);
        setApps(updated);
        localStorage.setItem(HUB_APPLICATIONS_KEY, JSON.stringify(updated));
        if (viewing?.id === id) setViewing(prev => prev ? { ...prev, status } : null);
        setConfirm(null);
    }

    function requestAction(app: HubApplication, action: 'Approved' | 'Rejected') {
        setViewing(null);
        setConfirm({ id: app.id, name: app.name, action });
    }

    const filtered = apps.filter(a => {
        const s = search.toLowerCase();
        return (filter === 'All' || a.status === filter) &&
            (a.name.toLowerCase().includes(s) || a.barangay.toLowerCase().includes(s));
    });

    return (
        <div>
            {/* ── Confirmation dialog ── */}
            <ConfirmModal
                open={Boolean(confirm)}
                variant={confirm?.action === 'Rejected' ? 'danger' : 'default'}
                icon={confirm?.action === 'Rejected' ? 'warning' : 'check'}
                title={confirm?.action === 'Approved' ? 'Approve Application?' : 'Reject Application?'}
                description={
                    confirm?.action === 'Approved' ? (
                        <>
                            Are you sure you want to approve the C2S home application of <strong className="font-semibold text-[#181F26] dark:text-[#E6EDF3]">{confirm?.name}</strong>?
                        </>
                    ) : (
                        <>
                            Are you sure you want to reject the C2S home application of <strong className="font-semibold text-[#181F26] dark:text-[#E6EDF3]">{confirm?.name}</strong>?
                        </>
                    )
                }
                cancelLabel="Cancel"
                confirmLabel={confirm?.action === 'Approved' ? 'Yes, Approve' : 'Yes, Reject'}
                onCancel={() => setConfirm(null)}
                onConfirm={() => {
                    if (!confirm) return;
                    updateStatus(confirm.id, confirm.action);
                }}
            />

            {/* Detail slide-over */}
            {viewing && (
                <>
                    <div className="fixed inset-0 z-[9999] bg-black/55 backdrop-blur-[2px]" onClick={() => setViewing(null)} />
                    <div className="fixed top-0 right-0 bottom-0 z-[10000] w-[420px] max-w-full bg-white dark:bg-[#1A2026] border-l border-[#E2E8E5] dark:border-[#2A323D] shadow-2xl flex flex-col overflow-hidden">
                        <SideDrawerHeader
                            title="C2S Home Applicants"
                            subtitle={`Submitted ${viewing.submitted}`}
                            onClose={() => setViewing(null)}
                        />
                        <div className="flex-1 overflow-y-auto px-6 py-5 flex flex-col gap-4">
                            {/* Name + status */}
                            <div className="flex items-center gap-3">
                                <div className="w-12 h-12 rounded-full bg-[rgba(2,132,199,0.12)] dark:bg-[rgba(56,189,248,0.18)] flex items-center justify-center text-[#0284C7] dark:text-[#38BDF8] font-black text-lg shrink-0">
                                    {viewing.name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase()}
                                </div>
                                <div>
                                    <div className="flex items-center gap-2">
                                        <p className="font-bold text-gray-900 text-base">{viewing.name}</p>
                                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${HUB_STATUS_STYLE[viewing.status]}`}>{viewing.status}</span>
                                    </div>
                                    <p className="text-xs text-gray-400 mt-0.5">{viewing.barangay} · {viewing.phone}</p>
                                </div>
                            </div>
                            {/* Details */}
                            <section className="rounded-xl border border-gray-100 overflow-hidden" style={{ background: 'var(--bg-subtle)' }}>
                                <p className="text-[9px] font-semibold text-gray-400 uppercase tracking-widest px-4 pt-3 pb-2">Application Details</p>
                                <div className="divide-y divide-gray-100">
                                    {[
                                        { label: 'Preferred Schedule', value: viewing.schedule },
                                        { label: 'Potential C2S Members', value: String(viewing.potential) },
                                        { label: 'Date Submitted', value: viewing.submitted },
                                    ].map(r => (
                                        <div key={r.label} className="flex items-center justify-between px-4 py-2.5">
                                            <span className="text-xs text-gray-500">{r.label}</span>
                                            <span className="text-xs font-medium text-gray-800">{r.value}</span>
                                        </div>
                                    ))}
                                </div>
                            </section>
                        </div>
                        {/* Footer actions */}
                        {viewing.status === 'Pending' && (
                            <div className="px-6 py-4 border-t border-[#E2E8E5] dark:border-[#2A323D] bg-[#F8FAFC] dark:bg-[#151A20] flex gap-3 shrink-0">
                                <button
                                    type="button"
                                    onClick={() => requestAction(viewing, 'Rejected')}
                                    className="flex-1 text-sm font-bold text-red-600 border border-red-200 dark:border-red-900/50 bg-white dark:bg-[#1F262E] hover:bg-red-50 dark:hover:bg-red-950/30 px-[1.375rem] py-[0.625rem] rounded-xl transition-colors cursor-pointer">
                                    Reject
                                </button>
                                <button
                                    type="button"
                                    onClick={() => requestAction(viewing, 'Approved')}
                                    className="flex-1 text-sm font-bold text-white px-[1.375rem] py-[0.625rem] rounded-xl bg-[#0284C7] hover:bg-[#0369A1] focus:outline-none focus:ring-4 focus:ring-[#0284C7]/25 transition-colors cursor-pointer">
                                    Approve
                                </button>
                            </div>
                        )}
                        {viewing.status !== 'Pending' && (
                            <div className="px-6 py-4 border-t border-[#E2E8E5] dark:border-[#2A323D] bg-[#F8FAFC] dark:bg-[#151A20] shrink-0">
                                <button
                                    type="button"
                                    onClick={() => updateStatus(viewing.id, 'Pending')}
                                    className="w-full text-sm font-semibold text-[#181F26] dark:text-[#E6EDF3] bg-white dark:bg-[#1F262E] border border-[#E2E8E5] dark:border-[#2A323D] py-2.5 rounded-xl hover:bg-slate-50 dark:hover:bg-[#27303A] transition-colors cursor-pointer">
                                    Reset to Pending
                                </button>
                            </div>
                        )}
                    </div>
                </>
            )}

            <div className="mb-6">
                <h1 className="text-[1.75rem] font-extrabold tracking-[0.02em] uppercase text-gray-900 leading-tight">Potential C2S Home</h1>
                <p className="text-sm text-gray-400 mt-1">Applications to host a Connect2Souls devotion hub.</p>
            </div>

            {/* Filters */}
            <div className="flex flex-wrap items-center gap-3 mb-5">
                <div className="relative w-full sm:w-64">
                    <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"><circle cx="11" cy="11" r="8" /><path strokeLinecap="round" d="M21 21l-4.35-4.35" /></svg>
                    <input type="text" placeholder="Search name or barangay..." value={search} onChange={e => setSearch(e.target.value)}
                        className="pl-9 pr-3 py-2 text-xs border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#D97706] w-full bg-white" />
                </div>
                <CustomSelect
                    value={filter}
                    onChange={e => setFilter(e.target.value as any)}
                    className="text-xs font-semibold px-3 py-2 rounded-xl border border-gray-200 bg-white text-gray-700 focus:outline-none focus:ring-2 focus:ring-[#D97706] min-w-[140px]"
                >
                    <option value="All">All Statuses</option>
                    <option value="Pending">Pending</option>
                    <option value="Approved">Approved</option>
                    <option value="Rejected">Rejected</option>
                </CustomSelect>
                <span className="text-xs text-gray-400 sm:ml-auto">{filtered.length} application{filtered.length !== 1 ? 's' : ''}</span>
            </div>

            {/* Table */}
            {filtered.length === 0 ? (
                <div className="bg-white rounded-2xl border border-gray-200 p-16 text-center">
                    <svg className="w-12 h-12 text-gray-200 mx-auto mb-3" viewBox="0 0 24 24" fill="currentColor"><path d="M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z" /></svg>
                    <p className="text-sm text-gray-400 font-medium">No applications yet</p>
                    <p className="text-xs text-gray-300 mt-1">C2S Home Applicants from C2S Finder will appear here.</p>
                </div>
            ) : (
                <>
                    {/* Mobile cards */}
                    <div className="sm:hidden bg-white rounded-2xl border border-gray-200 divide-y divide-gray-100">
                        {filtered.map(a => (
                            <div key={a.id} className="p-4 flex flex-col gap-2.5">
                                <div className="flex items-center gap-2.5">
                                    <div className="w-8 h-8 rounded-full bg-[#FEF3C7] flex items-center justify-center text-[#D97706] text-[10px] font-black shrink-0">
                                        {a.name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase()}
                                    </div>
                                    <div>
                                        <p className="font-semibold text-gray-900 text-sm">{a.name}</p>
                                        <p className="text-[11px] text-gray-400">{a.phone}</p>
                                    </div>
                                </div>
                                <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-gray-500">
                                    <span>{a.barangay}</span>
                                    <span>{a.schedule}</span>
                                    <span>Potential: {a.potential}</span>
                                </div>
                                <div className="flex items-center justify-between gap-2">
                                    <span className="text-[11px] text-gray-400">{a.submitted}</span>
                                    <div className="flex items-center gap-1.5 shrink-0">
                                        <span className={`text-[10px] font-semibold px-2.5 py-1 rounded-full ${HUB_STATUS_STYLE[a.status]}`}>{a.status}</span>
                                        <ActionMenu
                                            ariaLabel={`${a.name} actions`}
                                            items={[
                                                { label: 'View', icon: ActionIcons.view, onClick: () => setViewing(a) },
                                            ]}
                                        />
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                    {/* Desktop table */}
                    <div className="hidden sm:block bg-white rounded-2xl border border-gray-200 overflow-hidden">
                        <div className="overflow-x-auto">
                            <table className="w-full table-auto text-sm">
                                <colgroup>
                                    <col className="w-[25%]" />
                                    <col className="w-[14%]" />
                                    <col className="w-[14%]" />
                                    <col className="w-[9%]" />
                                    <col className="w-[14%]" />
                                    <col className="w-[17%]" />
                                    <col className="w-[7%]" />
                                </colgroup>
                                <thead>
                                    <tr className="table-header-row">
                                        {['Applicant', 'Barangay', 'Schedule', 'Potential', 'Date', 'Status', 'Actions'].map((h, idx, arr) => (
                                            <th key={h} className={`px-6 py-4 font-semibold ${idx === arr.length - 1 ? 'table-col-center text-center' : 'text-left'}`}>{h}</th>
                                        ))}
                                    </tr>
                                </thead>
                                <tbody>
                                    {filtered.map(a => (
                                        <tr key={a.id} className="transition-colors">
                                            <td className="px-6 py-4 text-left">
                                                <div className="flex items-center justify-start gap-2.5">
                                                    <div className="w-7 h-7 rounded-full bg-[#FEF3C7] flex items-center justify-center text-[#D97706] text-[10px] font-black shrink-0">
                                                        {a.name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase()}
                                                    </div>
                                                    <div className="text-left min-w-0">
                                                        <p className="font-bold text-[#181F26] dark:text-[#E6EDF3] text-xs">{a.name}</p>
                                                        <p className="text-[11px] text-[#64748B] dark:text-[#9BA7B4]">{a.phone}</p>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="px-6 py-4 text-xs font-semibold text-[#181F26] dark:text-[#E6EDF3] text-left">{a.barangay}</td>
                                            <td className="px-6 py-4 text-xs text-[#64748B] dark:text-[#9BA7B4] text-left">{a.schedule}</td>
                                            <td className="px-6 py-4 text-xs text-[#64748B] dark:text-[#9BA7B4] text-left tabular-nums">{a.potential}</td>
                                            <td className="px-6 py-4 text-xs text-[#64748B] dark:text-[#9BA7B4] text-left tabular-nums">{a.submitted}</td>
                                            <td className="px-6 py-4 text-left">
                                                <span className={`inline-flex items-center justify-center leading-none text-[10px] font-semibold px-2.5 py-1 rounded-full ${HUB_STATUS_STYLE[a.status]}`}>{a.status}</span>
                                            </td>
                                            <td className="px-6 py-4 table-col-center text-center">
                                                <ActionMenu
                                                    ariaLabel={`${a.name} actions`}
                                                    items={[
                                                        { label: 'View', icon: ActionIcons.view, onClick: () => setViewing(a) },
                                                    ]}
                                                />
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </>
            )}
        </div>
    );
}

// ─── Main Coordinator Dashboard ───────────────────────────────────────────────
export default function CoordinatorDashboard({
    onLogout,
    reportsContent,
    renderReportsContent,
}: {
    onLogout: () => void;
    reportsContent?: ReactNode;
    renderReportsContent?: (tab: CoordReportSection) => ReactNode;
}) {
    const { user } = useAuth();
    const [activeNav, setActiveNav] = useState('dashboard');
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
    const [settingsSection, setSettingsSection] = useState<MySettingsSection | null>(null);
    useScrollToTop(`${activeNav}:${settingsSection ?? ''}`);
    const clusterName = user?.cluster ?? 'Outreach Cluster 4';
    const [menteeStatuses, setMenteeStatuses] = useState<Record<string, CoordPotentialMentee['status']>>({});
    const [assignedMentors, setAssignedMentors] = useState<Record<string, string>>({});
    const [hubPendingCount, setHubPendingCount] = useState(0);

    useEffect(() => {
        function countPending() {
            try {
                const stored = JSON.parse(localStorage.getItem(HUB_APPLICATIONS_KEY) ?? '[]') as { status: string }[];
                setHubPendingCount(stored.filter(a => a.status === 'Pending').length);
            } catch { setHubPendingCount(0); }
        }
        countPending();
        window.addEventListener('storage', countPending);
        return () => window.removeEventListener('storage', countPending);
    }, []);

    function handleAssign(id: string, mentor: string) {
        setAssignedMentors(prev => ({ ...prev, [id]: mentor }));
        setMenteeStatuses(prev => ({ ...prev, [id]: 'Assigned to Mentor' }));
    }
    function handleStatusUpdate(id: string, status: CoordPotentialMentee['status']) {
        setMenteeStatuses(prev => ({ ...prev, [id]: status }));
    }

    const resolvedMentees = COORD_POTENTIAL_MENTEES.map(m => ({
        ...m,
        status: (menteeStatuses[m.id] ?? m.status) as CoordPotentialMentee['status'],
        assignedMentor: assignedMentors[m.id] ?? m.assignedMentor,
    }));

    // Dashboard stats
    const newCount = resolvedMentees.filter(m => m.status === 'New').length;
    const waitingCount = resolvedMentees.filter(m => m.status === 'Waiting for Assignment').length;
    const assignedToday = resolvedMentees.filter(m => m.status === 'Assigned to Mentor').length;
    const activeMentors = COORD_MENTORS.filter(m => m.status === 'Active').length;
    const openGroups = COORD_GROUPS.filter(g => g.status === 'Open').length;
    const communityCount = COORD_GROUPS.filter(g => g.type === 'Community-based').length;
    const churchCount = COORD_GROUPS.filter(g => g.type === 'Church-based').length;
    const unreadCount = COORD_NOTIFICATIONS.filter(n => !n.read).length;

    return (
        <div className="flex min-h-screen dashboard-shell" style={{ background: 'var(--bg-page)' }}>

            {/* Mobile overlay */}
            {sidebarOpen && (
                <div
                    className="fixed inset-0 z-40 bg-black/50 md:hidden"
                    onClick={() => setSidebarOpen(false)}
                />
            )}

            {/* ── Left Sidebar (full viewport height with brand header) ── */}
            <aside className={`sidebar-nav ${sidebarCollapsed ? 'w-72 md:w-[68px]' : 'w-72'} border-r flex flex-col pt-0 pb-4 fixed top-0 bottom-0 left-0 ${sidebarOpen ? 'z-50 translate-x-0' : 'z-40 -translate-x-full md:translate-x-0'} transition-all duration-200`}>
                <SidebarBrandHeader collapsed={sidebarCollapsed} />
                <div className={`flex items-center pt-4 mb-3 ${sidebarCollapsed ? 'justify-between px-5 md:justify-center md:px-0 md:mb-2' : 'justify-between px-4'}`}>
                    <p className={`text-[10px] font-bold text-gray-400 uppercase tracking-widest ${sidebarCollapsed ? 'md:hidden' : ''}`}>Menu</p>
                    <SidebarCollapseButton collapsed={sidebarCollapsed} onToggle={() => setSidebarCollapsed(c => !c)} />
                </div>
                <SidebarNavList
                    entries={[
                        { kind: 'item', item: COORD_NAV.find(n => n.key === 'dashboard')! },
                        {
                            kind: 'group',
                            group: {
                                id: 'people',
                                label: 'People',
                                icon: COORD_NAV.find(n => n.key === 'potential')!.icon,
                                items: [
                                    { ...COORD_NAV.find(n => n.key === 'potential')!, badge: newCount + waitingCount },
                                    COORD_NAV.find(n => n.key === 'mentors')!,
                                ],
                            },
                        },
                        {
                            kind: 'group',
                            group: {
                                id: 'groups',
                                label: 'Groups',
                                icon: COORD_NAV.find(n => n.key === 'groups')!.icon,
                                items: [
                                    COORD_NAV.find(n => n.key === 'groups')!,
                                    { ...COORD_NAV.find(n => n.key === 'potential_c2s')!, badge: hubPendingCount, badgeColor: '#334155' },
                                ],
                            },
                        },
                        {
                            kind: 'group',
                            group: {
                                id: 'reports',
                                label: 'Reports',
                                icon: COORD_NAV.find(n => n.key === 'reports')!.icon,
                                items: COORD_REPORT_NAV_ITEMS,
                            },
                        },
                        { kind: 'item', item: { ...COORD_NAV.find(n => n.key === 'notifs')!, badge: unreadCount } },
                    ] as SidebarNavEntry[]}
                    activeKey={!settingsSection ? activeNav : null}
                    collapsed={sidebarCollapsed}
                    onSelect={(key) => { setActiveNav(key); setSettingsSection(null); setSidebarOpen(false); }}
                />
                {/* Settings dropdown at bottom */}
                <SidebarSettingsDropdown
                    activeSection={settingsSection}
                    collapsed={sidebarCollapsed}
                    onExpandSidebar={() => setSidebarCollapsed(false)}
                    onSelect={(sec) => { setSettingsSection(sec); setSidebarOpen(false); }}
                />
            </aside>

            {/* ── Main ── */}
            <div className={`${sidebarCollapsed ? 'md:ml-[68px]' : 'md:ml-72'} flex-1 pb-16 min-w-0 transition-[margin] duration-200`}>

                <DashboardTopHeader
                    pageTitle={
                        settingsSection === 'profile'
                            ? 'My Profile'
                            : settingsSection
                            ? 'Settings'
                            : activeNav.startsWith('reports_')
                                ? (COORD_REPORT_NAV_ITEMS.find(r => r.key === activeNav)?.label ?? 'Reports')
                                : COORD_NAV.find(n => n.key === activeNav)?.label ?? 'Dashboard'
                    }
                    onOpenMenu={() => setSidebarOpen(true)}
                    onOpenProfile={() => { setSettingsSection('profile'); setSidebarOpen(false); }}
                    onLogout={onLogout}
                />

                <div className="pt-4 md:pt-5 px-4 sm:px-6">
                    {settingsSection ? (
                        <SettingsPageView section={settingsSection} />
                    ) : (
                        <>
                            {/* -- Dashboard -- */}
                            {activeNav === 'dashboard' && (
                                <div>
                                    <DashboardWelcomeBanner fallbackRole="c2s_coordinator" />
                                    <SharedDashboardTab data={CHURCH_WIDE_DATA} />
                                </div>
                            )}
                            {/* ── Potential Mentees Tab ── */}
                            {activeNav === 'potential' && (
                                <PotentialMenteesTab
                                    mentees={resolvedMentees}
                                    mentors={COORD_MENTORS}
                                    groups={COORD_GROUPS}
                                    statuses={menteeStatuses}
                                    onAssign={handleAssign}
                                    onStatusUpdate={handleStatusUpdate}
                                />
                            )}

                            {/* ── Potential C2S Groups Tab ── */}
                            {activeNav === 'potential_c2s' && <PotentialC2SGroupsTab />}

                            {/* ── Mentors Tab ── */}
                            {activeNav === 'mentors' && <MentorsTab mentors={COORD_MENTORS} />}

                            {/* ── Groups Tab ── */}
                            {activeNav === 'groups' && <GroupsTab groups={COORD_GROUPS} />}

                            {/* ── Reports Tab ── */}
                            {activeNav.startsWith('reports_') && (
                                <CoordReportsTab
                                    clusterName={clusterName}
                                    groups={COORD_GROUPS}
                                    reportsContent={
                                        renderReportsContent
                                            ? renderReportsContent(activeNav.replace('reports_', '') as CoordReportSection)
                                            : reportsContent
                                    }
                                />
                            )}

                            {/* ── Notifications Tab ── */}
                            {activeNav === 'notifs' && <CoordNotifsTab />}
                        </>
                    )}

                </div>{/* end inner pt-5 div */}
            </div>
        </div>
    );
}
