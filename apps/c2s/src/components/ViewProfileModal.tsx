'use client';

import type { GroupMember } from '@/lib/data';
import SideDrawerHeader from '@/components/SideDrawerHeader';

interface Props {
    member: GroupMember;
    groupName: string;
    onClose: () => void;
    onBack: () => void;
}

const STATUS_STYLE: Record<string, string> = {
    'Active':         'bg-[#16a34a] text-white',
    'Pending Review': 'bg-[#FEF3C7] text-[#B45309] border border-[#FDE68A]',
    'Inactive':       'bg-gray-400 text-white',
};

const AVATAR_COLORS = ['#D97706', '#e91e8c', '#0284C7', '#e67700', '#D97706'];
function avatarColor(name: string) {
    let h = 0;
    for (let i = 0; i < name.length; i++) h = name.charCodeAt(i) + ((h << 5) - h);
    return AVATAR_COLORS[Math.abs(h) % AVATAR_COLORS.length];
}

export default function ViewProfileModal({ member, groupName, onClose }: Props) {
    return (
        <>
            {/* Backdrop */}
            <div className="fixed inset-0 z-[9999] bg-black/55 backdrop-blur-[2px]" onClick={onClose} />

            {/* Slide-in panel */}
            <div className="fixed top-0 right-0 bottom-0 z-[10000] w-[480px] max-w-full bg-white dark:bg-[#1A2026] border-l border-[#E2E8E5] dark:border-[#2A323D] shadow-2xl flex flex-col overflow-hidden">

                <SideDrawerHeader
                    leading={
                        <div className="w-10 h-10 rounded-full bg-white/16 border border-white/25 flex items-center justify-center text-white text-sm font-black">
                            {member.initials}
                        </div>
                    }
                    title={member.name}
                    badge={
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-white/18 text-white border border-white/20">
                            {groupName}
                        </span>
                    }
                    subtitle={
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full inline-block mt-0.5 ${STATUS_STYLE[member.status] ?? 'bg-white/20 text-white'}`}>
                            {member.status}
                        </span>
                    }
                    onClose={onClose}
                />

                {/* Scrollable body */}
                <div className="flex-1 overflow-y-auto px-6 pb-8 flex flex-col gap-4 mt-4">

                    {/* Personal Information */}
                    <section className="rounded-xl border border-gray-100 overflow-hidden" style={{ background: 'var(--bg-subtle)' }}>
                        <p className="text-[9px] font-bold text-gray-400 uppercase tracking-widest px-4 pt-3 pb-2">Personal Information</p>
                        <div className="divide-y divide-gray-100">
                            {[
                                { label: 'Email Address',            value: member.email },
                                { label: 'Phone Number',             value: member.phone },
                                { label: 'Birthday',                 value: member.birthday },
                                { label: 'Facebook Name',            value: member.facebook },
                                { label: 'First Time Attended Church', value: member.firstAttended },
                            ].map((row) => (
                                <div key={row.label} className="flex items-center justify-between px-4 py-2.5">
                                    <span className="text-xs text-gray-500">{row.label}</span>
                                    <span className="text-xs font-semibold text-gray-800">{row.value}</span>
                                </div>
                            ))}
                        </div>
                    </section>

                    {/* Devotional Timeline */}
                    <section className="rounded-xl border border-gray-100 px-4 py-3" style={{ background: 'var(--bg-subtle)' }}>
                        <p className="text-[9px] font-bold text-gray-400 uppercase tracking-widest mb-3">Devotional Timeline</p>

                        {/* Overall progress */}
                        <div className="flex items-center justify-between mb-1.5">
                            <span className="text-xs text-gray-500">Overall progress</span>
                            <span className="text-xs font-bold text-[#0284C7] dark:text-[#38BDF8]">{member.progress}%</span>
                        </div>
                        <div className="w-full h-2 bg-gray-200 dark:bg-[#2A323D] rounded-full overflow-hidden mb-3">
                            <div
                                className="h-full rounded-full bg-[#0284C7] dark:bg-[#38BDF8]"
                                style={{ width: `${member.progress}%` }}
                            />
                        </div>

                        {/* Current module */}
                        <p className="text-[10px] text-gray-400 mb-0.5">Current</p>
                        <p className="text-sm font-bold text-gray-800">{member.currentModule}</p>
                        <p className="text-xs text-gray-500 mt-0.5">{member.currentLesson}</p>
                    </section>

                    {/* Trainings Attended */}
                    <section className="rounded-xl border border-gray-100 overflow-hidden" style={{ background: 'var(--bg-subtle)' }}>
                        <p className="text-[9px] font-bold text-gray-400 uppercase tracking-widest px-4 pt-3 pb-2">Trainings Attended</p>
                        <div className="divide-y divide-gray-100">
                            {member.trainings.map((t) => (
                                <div key={t.label} className="flex items-center justify-between px-4 py-2.5">
                                    <span className="text-xs text-gray-700">{t.label}</span>
                                    <span className="text-xs text-gray-500">{t.year}</span>
                                </div>
                            ))}
                        </div>
                    </section>
                </div>
            </div>
        </>
    );
}
