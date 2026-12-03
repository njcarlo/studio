'use client';

import type { Mentee } from '@/lib/data';
import { WorkerSinceValue } from '@/components/WorkerIdentityBits';
import SideDrawerHeader from '@/components/SideDrawerHeader';

interface Props {
    mentee: Mentee & { workerId?: string; workerIdCreatedAt?: string; endorsedSince?: string };
    onClose: () => void;
}

const AVATAR_COLORS = ['#D97706','#e91e8c','#0284C7','#e67700','#D97706'];
function avatarColor(id: string) {
    let h = 0; for (let i = 0; i < id.length; i++) h = id.charCodeAt(i) + ((h << 5) - h);
    return AVATAR_COLORS[Math.abs(h) % AVATAR_COLORS.length];
}

export default function MenteeProfileModal({ mentee, onClose }: Props) {
    return (
        <>
            <div className="fixed inset-0 z-[9999] bg-black/55 backdrop-blur-[2px]" onClick={onClose} />
            <div className="fixed top-0 right-0 bottom-0 z-[10000] w-[480px] max-w-full bg-white dark:bg-[#1A2026] border-l border-[#E2E8E5] dark:border-[#2A323D] shadow-2xl flex flex-col overflow-hidden">

                <SideDrawerHeader
                    title="Mentee Profile"
                    subtitle={mentee.assignedGroup}
                    onClose={onClose}
                />

                {/* Scrollable body */}
                <div className="flex-1 overflow-y-auto px-6 pb-8 flex flex-col gap-4 mt-5">

                    {/* Identity */}
                    <div className="flex items-center gap-3 mb-1">
                        <div className="w-10 h-10 rounded-full flex items-center justify-center text-white text-sm font-semibold shrink-0"
                            style={{ background: avatarColor(mentee.id) }}>
                            {mentee.initials}
                        </div>
                        <div>
                            <p className="font-semibold text-gray-900 text-base">{mentee.name}</p>
                            <p className="text-xs text-gray-400">Connected from {mentee.connectedSince}</p>
                        </div>
                    </div>

                    {/* Personal Information */}
                    <section className="rounded-xl border border-gray-100 overflow-hidden" style={{ background: 'var(--bg-subtle)' }}>
                        <p className="text-[9px] font-semibold text-gray-400 uppercase tracking-widest px-4 pt-3 pb-2">Personal Information</p>
                        <div className="divide-y divide-gray-100">
                            {mentee.workerId && (
                                <div className="flex items-center justify-between gap-3 px-4 py-2.5">
                                    <span className="text-xs text-gray-500">Worker ID</span>
                                    <span className="text-xs font-bold text-[#181F26] dark:text-[#E6EDF3] tabular-nums">{mentee.workerId}</span>
                                </div>
                            )}
                            {mentee.workerIdCreatedAt && (
                                <div className="flex items-center justify-between gap-3 px-4 py-2.5">
                                    <span className="text-xs text-gray-500">Worker Since (ID Issued)</span>
                                    <WorkerSinceValue createdAt={mentee.workerIdCreatedAt} className="text-xs justify-end" />
                                </div>
                            )}
                            {[
                                { label: 'Email Address',              value: mentee.email },
                                { label: 'Phone Number',               value: mentee.phone },
                                { label: 'Age',                        value: String(mentee.age) },
                                { label: 'Birthday',                   value: mentee.birthday },
                                { label: 'Gender',                     value: mentee.gender },
                                { label: 'Facebook Link',              value: mentee.facebook },
                                { label: 'First Time Attended Church', value: mentee.firstAttended },
                            ].map((row) => (
                                <div key={row.label} className="flex items-center justify-between px-4 py-2.5">
                                    <span className="text-xs text-gray-500">{row.label}</span>
                                    <span className="text-xs font-medium text-gray-800">{row.value}</span>
                                </div>
                            ))}
                        </div>
                    </section>

                    {/* Devotional Timeline */}
                    <section className="rounded-xl border border-gray-100 px-4 py-3" style={{ background: 'var(--bg-subtle)' }}>
                        <p className="text-[9px] font-semibold text-gray-400 uppercase tracking-widest mb-3">Devotional Timeline</p>
                        <div className="flex items-center justify-between mb-1.5">
                            <span className="text-xs text-gray-500">Overall progress</span>
                            <span className="text-xs font-semibold text-[#0284C7] dark:text-[#38BDF8]">{mentee.progress}%</span>
                        </div>
                        <div className="w-full h-2 bg-gray-200 dark:bg-[#2A323D] rounded-full overflow-hidden mb-3">
                            <div className="h-full rounded-full bg-[#0284C7] dark:bg-[#38BDF8]" style={{ width: `${mentee.progress}%` }} />
                        </div>
                        <p className="text-[10px] text-gray-400 mb-0.5">Current</p>
                        <p className="text-sm font-semibold text-gray-800">{mentee.currentModule}</p>
                        <p className="text-xs text-gray-500 mt-0.5">{mentee.currentLesson}</p>
                    </section>

                    {/* Trainings Attended */}
                    <section className="rounded-xl border border-gray-100 overflow-hidden" style={{ background: 'var(--bg-subtle)' }}>
                        <p className="text-[9px] font-semibold text-gray-400 uppercase tracking-widest px-4 pt-3 pb-2">Trainings Attended</p>
                        <div className="divide-y divide-gray-100">
                            {mentee.trainings.map((t) => (
                                <div key={t.label} className="flex items-center justify-between px-4 py-2.5">
                                    <span className="text-xs text-gray-700">{t.label}</span>
                                    <span className="text-xs text-gray-500">{t.year}</span>
                                </div>
                            ))}
                        </div>
                    </section>

                    {/* Mentor Notes */}
                    <section className="rounded-xl border border-gray-100 px-4 py-3" style={{ background: 'var(--bg-subtle)' }}>
                        <p className="text-[9px] font-semibold text-gray-400 uppercase tracking-widest mb-2">Mentor Notes</p>
                        <p className="text-xs text-gray-700 leading-relaxed">{mentee.mentorNotes}</p>
                    </section>
                </div>
            </div>
        </>
    );
}
