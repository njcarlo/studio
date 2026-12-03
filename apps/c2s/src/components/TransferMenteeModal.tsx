'use client';

import CustomSelect from '@/components/CustomSelect';
import ConfirmModal from '@/components/ConfirmModal';
import FormModalHeader from '@/components/FormModalHeader';
import { useState } from 'react';
import { DEPARTMENTS, MINISTRY_DEPARTMENTS } from '@/lib/admin-data';

interface Props {
    menteeName: string;
    menteeInitials: string;
    onClose: () => void;
    onConfirm: () => void;
}

const CLUSTERS    = ['Cluster 1','Cluster 2','Cluster 3','Cluster 4'];
const MENTORS     = ['Monique Balena','Elijah Bautista','Grace Santos','Rico Reyes','Ana Lim'];

// Current assignment (static)
const CURRENT = { dept: 'Discipleship', ministry: 'Young Adults', cluster: 'Cluster 1', mentor: 'Monique Balena' };

function Sel({ placeholder, options, value, onChange }: {
    placeholder: string; options: string[];
    value: string; onChange: (v: string) => void;
}) {
    return (
        <CustomSelect value={value} onChange={e => onChange(e.target.value)} className="w-full">
            <option value="" disabled>{placeholder}</option>
            {options.map(o => <option key={o}>{o}</option>)}
        </CustomSelect>
    );
}

export default function TransferMenteeModal({ menteeName, menteeInitials, onClose, onConfirm }: Props) {
    const [step, setStep]     = useState<1 | 2>(1);
    const [dept, setDept]     = useState('');
    const [ministry, setMin]  = useState('');
    const [cluster, setClust] = useState('');
    const [mentor, setMentor] = useState('');

    // Ministries available for the selected department
    const availableMinistries = dept
        ? MINISTRY_DEPARTMENTS[dept as keyof typeof MINISTRY_DEPARTMENTS] ?? []
        : [];

    const canNext = dept !== '' && ministry !== '' && cluster !== '' && mentor !== '';

    if (step === 1) {
        return (
            <ConfirmModal
                open
                variant="default"
                icon="check"
                title="Transfer Mentee?"
                description={
                    <>
                        Transfer <strong className="font-semibold text-[#181F26] dark:text-[#E6EDF3]">{menteeName}</strong> to another ministry?
                        Their current mentoring record will be closed.
                    </>
                }
                cancelLabel="Cancel"
                confirmLabel="Next"
                onCancel={onClose}
                onConfirm={() => setStep(2)}
            />
        );
    }

    return (
        <>
            <div className="fixed inset-0 z-[9999] bg-black/55 backdrop-blur-[2px]" onClick={onClose} />
            <div className="fixed inset-0 z-[10000] flex items-center justify-center p-3 sm:p-4" onClick={onClose}>
                <div
                    className="rounded-2xl shadow-2xl w-full max-w-xl max-h-[90vh] flex flex-col overflow-hidden border-0"
                    style={{ backgroundColor: 'transparent', border: 'none' }}
                    onClick={e => e.stopPropagation()}
                >
                    {/* ── Step 2: Transfer Details ── */}
                    {step === 2 && (
                        <>
                            <FormModalHeader
                                title="Transfer Details"
                                subtitle="Select the new department, ministry, cluster, and assigned mentor for the mentee."
                                onClose={onClose}
                            />
                            <div className="overflow-y-auto flex-1 min-h-0 bg-white dark:bg-[#1A2026] p-5 sm:p-6 flex flex-col gap-5">

                            {/* Currently Assigned */}
                            <div className="border border-gray-200 rounded-xl px-5 py-4" style={{ background: 'var(--bg-subtle)' }}>
                                <p className="text-[9px] font-bold text-gray-400 uppercase tracking-widest mb-3">Currently Assigned</p>
                                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
                                    {[
                                        { label: 'Department', value: CURRENT.dept },
                                        { label: 'Ministry',   value: CURRENT.ministry },
                                        { label: 'Cluster',    value: CURRENT.cluster },
                                        { label: 'Mentor',     value: CURRENT.mentor },
                                    ].map(c => (
                                        <div key={c.label}>
                                            <p className="text-[9px] font-bold text-gray-400 uppercase tracking-widest mb-1">{c.label}</p>
                                            <p className="text-sm font-semibold text-gray-800">{c.value}</p>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            {/* New assignment selects */}
                            <div className="grid grid-cols-2 gap-4">
                                <div className="flex flex-col gap-1.5">
                                    <label className="text-xs font-semibold text-gray-700">New Department</label>
                                    <Sel placeholder="Select Department" options={[...DEPARTMENTS]} value={dept} onChange={v => { setDept(v); setMin(''); }} />
                                </div>
                                <div className="flex flex-col gap-1.5">
                                    <label className="text-xs font-semibold text-gray-700">New Ministry</label>
                                    <Sel placeholder={dept ? 'Select Ministry' : 'Select a dept first'} options={availableMinistries} value={ministry} onChange={setMin} />
                                </div>
                                <div className="flex flex-col gap-1.5">
                                    <label className="text-xs font-semibold text-gray-700">New Cluster</label>
                                    <Sel placeholder="Select Cluster" options={CLUSTERS} value={cluster} onChange={setClust} />
                                </div>
                                <div className="flex flex-col gap-1.5">
                                    <label className="text-xs font-semibold text-gray-700">New Mentor</label>
                                    <Sel placeholder="Select Mentor" options={MENTORS} value={mentor} onChange={setMentor} />
                                </div>
                            </div>

                            <hr className="border-gray-100" />

                            {/* Show confirmation summary if all selected */}
                            {canNext && (
                                <div className="border border-gray-200 rounded-xl px-5 py-4 flex flex-col gap-3" style={{ background: 'var(--bg-subtle)' }}>
                                    {/* Mentee row */}
                                    <div className="flex items-center gap-3 pb-3 border-b border-gray-100">
                                        <div className="w-9 h-9 rounded-full flex items-center justify-center text-white text-xs font-semibold shrink-0"
                                            style={{ background: '#D97706' }}>{menteeInitials}</div>
                                        <div>
                                            <p className="text-[9px] font-bold text-gray-400 uppercase tracking-widest">Current Mentee</p>
                                            <p className="text-sm font-semibold text-gray-900">{menteeName}</p>
                                        </div>
                                    </div>
                                    <div className="grid grid-cols-2 gap-3">
                                        {[
                                            { icon: '🏢', label: 'New Department', value: dept },
                                            { icon: '⛪', label: 'New Ministry',   value: ministry },
                                            { icon: '👥', label: 'New Cluster',    value: cluster },
                                            { icon: '👤', label: 'New Mentor',     value: mentor },
                                        ].map(r => (
                                            <div key={r.label} className="flex items-center gap-2.5">
                                                <span className="text-base">{r.icon}</span>
                                                <div>
                                                    <p className="text-[9px] font-bold text-gray-400 uppercase tracking-widest">{r.label}</p>
                                                    <p className="text-sm font-semibold text-gray-900">{r.value}</p>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* Warning */}
                            {canNext && (
                                <div className="flex items-start gap-2.5 bg-[#fffbeb] border border-[#fde68a] rounded-xl px-4 py-3">
                                    <svg className="w-4 h-4 text-[#d97706] shrink-0 mt-0.5" viewBox="0 0 24 24" fill="currentColor">
                                        <path d="M1 21h22L12 2 1 21zm12-3h-2v-2h2v2zm0-4h-2v-4h2v4z"/>
                                    </svg>
                                    <p className="text-xs text-[#92400e] leading-relaxed">
                                        Once submitted, <strong>{menteeName}</strong> will be reassigned to the selected ministry and mentor.
                                        The current mentoring relationship will be closed and archived in the mentee's history.
                                    </p>
                                </div>
                            )}

                            </div>
                            <div className="shrink-0 bg-white dark:bg-[#1A2026] border-t border-[#E2E8E5] dark:border-[#2A323D] px-5 sm:px-6 py-3.5 flex items-center justify-between">
                                <button type="button" onClick={() => setStep(1)}
                                    className="px-[1.375rem] py-[0.625rem] text-sm font-bold text-[#181F26] dark:text-[#E6EDF3] bg-white dark:bg-[#1A2026] border border-[#E2E8E5] dark:border-[#2A323D] rounded-xl hover:bg-gray-50 dark:hover:bg-[#222933] focus:outline-none focus:ring-4 focus:ring-[#0284C7]/25 transition-colors cursor-pointer">
                                    Back
                                </button>
                                <button
                                    type="button"
                                    onClick={() => { if (canNext) { onConfirm(); onClose(); } }}
                                    disabled={!canNext}
                                    className="px-[1.375rem] py-[0.625rem] text-sm font-bold text-white rounded-xl bg-[#0284C7] hover:bg-[#0369A1] focus:outline-none focus:ring-4 focus:ring-[#0284C7]/25 transition-all cursor-pointer disabled:bg-[#0284C7] disabled:opacity-45 disabled:cursor-not-allowed">
                                    {canNext ? 'Submit' : 'Next'}
                                </button>
                            </div>
                        </>
                    )}
                </div>
            </div>
        </>
    );
}
