'use client';

import CustomSelect from '@/components/CustomSelect';
import ModernDatePicker, { formatIsoDate, parseIsoDate } from '@/components/ModernDatePicker';
import { useState } from 'react';
import type { C2SGroup, PotentialMentee } from '@/lib/data';

const STORAGE_KEY = 'c2s_potential_mentees';

interface Props {
    group: C2SGroup;
    onClose: () => void;
    onSuccess: (groupName: string) => void;
}

const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];
const currentYear = new Date().getFullYear();
const YEARS = Array.from({ length: 30 }, (_, i) => String(currentYear - i));

const DEFAULT_TRAININGS = [
    { label: 'CLDP 1', year: '—' }, { label: 'CLDP 2', year: '—' },
    { label: 'CLDP 3', year: '—' }, { label: 'LIFE Movers', year: '—' },
    { label: 'LIFE Ambassadors', year: '—' }, { label: 'LAMP', year: '—' },
    { label: 'LW3H', year: '—' }, { label: 'C2S 101', year: '—' },
    { label: 'ASP', year: '—' }, { label: 'KnOT', year: '—' },
];

export default function JoinGroupModal({ group, onClose, onSuccess }: Props) {
    const [agreed, setAgreed] = useState(false);
    const [firstName, setFirstName] = useState('');
    const [lastName, setLastName] = useState('');
    const [email, setEmail] = useState('');
    const [phone, setPhone] = useState('');
    const [birthday, setBirthday] = useState('');
    const [gender, setGender] = useState('');
    const [facebook, setFacebook] = useState('');
    const [attendedMonth, setAttendedMonth] = useState('');
    const [attendedYear, setAttendedYear] = useState('');
    const [notes, setNotes] = useState('');

    function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        if (!agreed) return;

        const fullName = `${firstName.trim()} ${lastName.trim()}`;
        const initials = `${firstName.trim()[0] ?? ''}${lastName.trim()[0] ?? ''}`.toUpperCase();

        // Calculate age and formatted display without UTC timezone drift
        let age = 0;
        let birthdayDisplay = '';
        const parsedBirth = birthday ? parseIsoDate(birthday) : null;
        if (parsedBirth) {
            const today = new Date();
            age = today.getFullYear() - parsedBirth.year;
            const m = (today.getMonth() + 1) - parsedBirth.month;
            if (m < 0 || (m === 0 && today.getDate() < parsedBirth.day)) age--;
            if (age < 0) age = 0;
            birthdayDisplay = `${String(parsedBirth.month).padStart(2, '0')}/${String(parsedBirth.day).padStart(2, '0')}/${parsedBirth.year}`;
        }

        const firstAttended = attendedMonth && attendedYear
            ? `${attendedMonth} ${attendedYear}`
            : '—';

        const newMentee: PotentialMentee = {
            id: `pm_${Date.now()}`,
            initials,
            name: fullName,
            age,
            gender,
            phone,
            source: 'From C2S Group Finder',
            sourceColor: 'bg-[#E0F2FE] text-[#0369A1]',
            requestedGroup: group.name,
            notes: notes.trim() || 'No notes provided.',
            status: 'Pending',
            email,
            birthday: birthdayDisplay,
            facebook: facebook.trim() || '—',
            firstAttended,
            progress: 0,
            currentModule: 'Module 1 — Foundations',
            currentLesson: 'Lesson 1: Who Am I in Christ',
            trainings: DEFAULT_TRAININGS,
        };

        // Persist to localStorage
        try {
            const existing: PotentialMentee[] = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]');
            existing.push(newMentee);
            localStorage.setItem(STORAGE_KEY, JSON.stringify(existing));
        } catch {
            // localStorage unavailable — silently continue
        }

        onClose();
        onSuccess(group.name);
    }

    return (
        <div
            className="force-light fixed inset-0 z-[9999] bg-black/55 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-4"
            style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0 }}
            onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
        >
            <div
                className="rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden relative border-0"
                style={{ backgroundColor: 'transparent', border: 'none' }}
                onClick={(e) => e.stopPropagation()}
            >
                {/* Flush Colored Header Band (no margin, no border) */}
                <div className="w-full m-0 border-0 bg-gradient-to-r from-[#0284C7] via-[#0369A1] to-[#075985] px-5 sm:px-7 py-4 sm:py-5 flex items-center justify-between gap-3 shrink-0">
                    <div className="flex items-center gap-3.5 min-w-0">
                        <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-white/15 border border-white/20 flex items-center justify-center shrink-0">
                            <svg className="w-5 h-5 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                                <circle cx="9" cy="7" r="4" />
                                <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
                                <path d="M16 3.13a4 4 0 0 1 0 7.75" />
                            </svg>
                        </div>
                        <div className="min-w-0">
                            <h2 className="text-base sm:text-lg font-extrabold text-white leading-tight">Sign Up</h2>
                            <p className="text-xs text-white/90 mt-0.5 leading-snug">
                                You&apos;re signing up for{' '}
                                <span className="font-semibold text-[#FEF08A]">{group.name}</span>
                                {' '}in {group.location}.
                            </p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 text-white/90 hover:text-white inline-flex items-center justify-center transition-colors cursor-pointer shrink-0"
                        aria-label="Close"
                    >
                        <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                            <path d="M18 6 6 18" />
                            <path d="m6 6 12 12" />
                        </svg>
                    </button>
                </div>

                {/* Pure White Scrollable Form Body */}
                <form id="join-group-form" onSubmit={handleSubmit} className="overflow-y-auto flex-1 min-h-0 bg-white p-5 sm:p-7 text-left space-y-6">
                    {/* ── PERSONAL INFORMATION ── */}
                    <div className="space-y-4">
                        <div className="flex items-center gap-2 pb-2 border-b border-[#E2E8E5]">
                            <span className="w-1 h-4 rounded-full bg-[#0284C7]" aria-hidden="true" />
                            <p className="text-xs font-bold text-[#0369A1] tracking-[0.06em] uppercase">
                                Personal Information
                            </p>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div>
                                <label className="block text-xs font-semibold text-[#181F26] mb-1.5">
                                    First Name <span className="text-[#DC2626]">*</span>
                                </label>
                                <input
                                    required
                                    type="text"
                                    value={firstName}
                                    onChange={(e) => setFirstName(e.target.value)}
                                    placeholder="e.g. Juan"
                                    className="w-full h-10 bg-white border border-[#E2E8E5] hover:border-[#CBD5E1] rounded-[0.625rem] px-3.5 text-sm text-[#181F26] placeholder:text-gray-400 focus:outline-none focus:border-[#0284C7] focus:ring-2 focus:ring-[#0284C7]/20 transition-all"
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-semibold text-[#181F26] mb-1.5">
                                    Last Name <span className="text-[#DC2626]">*</span>
                                </label>
                                <input
                                    required
                                    type="text"
                                    value={lastName}
                                    onChange={(e) => setLastName(e.target.value)}
                                    placeholder="e.g. Dela Cruz"
                                    className="w-full h-10 bg-white border border-[#E2E8E5] hover:border-[#CBD5E1] rounded-[0.625rem] px-3.5 text-sm text-[#181F26] placeholder:text-gray-400 focus:outline-none focus:border-[#0284C7] focus:ring-2 focus:ring-[#0284C7]/20 transition-all"
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-semibold text-[#181F26] mb-1.5">
                                    Email Address <span className="text-[#DC2626]">*</span>
                                </label>
                                <input
                                    required
                                    type="email"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    placeholder="juan@example.com"
                                    className="w-full h-10 bg-white border border-[#E2E8E5] hover:border-[#CBD5E1] rounded-[0.625rem] px-3.5 text-sm text-[#181F26] placeholder:text-gray-400 focus:outline-none focus:border-[#0284C7] focus:ring-2 focus:ring-[#0284C7]/20 transition-all"
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-semibold text-[#181F26] mb-1.5">
                                    Phone Number <span className="text-[#DC2626]">*</span>
                                </label>
                                <input
                                    required
                                    type="tel"
                                    value={phone}
                                    onChange={(e) => setPhone(e.target.value)}
                                    placeholder="+63 9XX XXX XXXX"
                                    className="w-full h-10 bg-white border border-[#E2E8E5] hover:border-[#CBD5E1] rounded-[0.625rem] px-3.5 text-sm text-[#181F26] placeholder:text-gray-400 focus:outline-none focus:border-[#0284C7] focus:ring-2 focus:ring-[#0284C7]/20 transition-all"
                                />
                            </div>
                            <div>
                                <label htmlFor="join-group-birthday" className="block text-xs font-semibold text-[#181F26] mb-1.5">
                                    Birthday <span className="text-[#DC2626]">*</span>
                                </label>
                                <ModernDatePicker
                                    id="join-group-birthday"
                                    name="birthday"
                                    value={birthday}
                                    onChange={setBirthday}
                                    placeholder="Select birthday"
                                    max={formatIsoDate({
                                        year: new Date().getFullYear(),
                                        month: new Date().getMonth() + 1,
                                        day: new Date().getDate(),
                                    })}
                                    required
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-semibold text-[#181F26] mb-1.5">
                                    Gender <span className="text-[#DC2626]">*</span>
                                </label>
                                <CustomSelect
                                    required
                                    value={gender}
                                    onChange={(e) => setGender(e.target.value)}
                                    className="w-full h-10 bg-white border border-[#E2E8E5] hover:border-[#CBD5E1] rounded-[0.625rem] px-3.5 text-sm text-[#181F26]"
                                >
                                    <option value="" disabled>Select</option>
                                    <option>Male</option>
                                    <option>Female</option>
                                    <option>Prefer not to say</option>
                                </CustomSelect>
                            </div>
                        </div>
                    </div>

                    {/* ── ADDITIONAL DETAILS ── */}
                    <div className="space-y-4">
                        <div className="flex items-center gap-2 pb-2 border-b border-[#E2E8E5]">
                            <span className="w-1 h-4 rounded-full bg-[#0284C7]" aria-hidden="true" />
                            <p className="text-xs font-bold text-[#0369A1] tracking-[0.06em] uppercase">
                                Connect &amp; Background
                            </p>
                        </div>

                        <div className="space-y-4">
                            <div>
                                <label className="block text-xs font-semibold text-[#181F26] mb-1.5">Facebook Link</label>
                                <input
                                    type="text"
                                    placeholder="Facebook profile URL"
                                    value={facebook}
                                    onChange={(e) => setFacebook(e.target.value)}
                                    className="w-full h-10 bg-white border border-[#E2E8E5] hover:border-[#CBD5E1] rounded-[0.625rem] px-3.5 text-sm text-[#181F26] placeholder:text-gray-400 focus:outline-none focus:border-[#0284C7] focus:ring-2 focus:ring-[#0284C7]/20 transition-all"
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-[#181F26] mb-1.5">
                                    First Time Attended Church Of God (Month &amp; Year)
                                </label>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <CustomSelect
                                        value={attendedMonth}
                                        onChange={(e) => setAttendedMonth(e.target.value)}
                                        className="w-full h-10 bg-white border border-[#E2E8E5] hover:border-[#CBD5E1] rounded-[0.625rem] px-3.5 text-sm text-[#181F26]"
                                    >
                                        <option value="">Select Month</option>
                                        {MONTHS.map((m) => <option key={m}>{m}</option>)}
                                    </CustomSelect>
                                    <CustomSelect
                                        value={attendedYear}
                                        onChange={(e) => setAttendedYear(e.target.value)}
                                        className="w-full h-10 bg-white border border-[#E2E8E5] hover:border-[#CBD5E1] rounded-[0.625rem] px-3.5 text-sm text-[#181F26]"
                                    >
                                        <option value="">Select Year</option>
                                        {YEARS.map((y) => <option key={y}>{y}</option>)}
                                    </CustomSelect>
                                </div>
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-[#181F26] mb-1.5">Notes / Questions</label>
                                <textarea
                                    rows={3}
                                    value={notes}
                                    onChange={(e) => setNotes(e.target.value)}
                                    placeholder="Any questions, prayer requests, or notes (optional)"
                                    className="w-full bg-white border border-[#E2E8E5] hover:border-[#CBD5E1] rounded-[0.625rem] px-3.5 py-2.5 text-sm text-[#181F26] placeholder:text-gray-400 focus:outline-none focus:border-[#0284C7] focus:ring-2 focus:ring-[#0284C7]/20 resize-none transition-all"
                                />
                            </div>
                        </div>
                    </div>

                    {/* Privacy checkbox */}
                    <div className="flex items-start gap-3 bg-[#F8FAFC] p-4 rounded-xl border border-[#E2E8E5]">
                        <input
                            id="join-privacy"
                            type="checkbox"
                            checked={agreed}
                            onChange={(e) => setAgreed(e.target.checked)}
                            className="mt-0.5 w-4 h-4 accent-[#0284C7] cursor-pointer shrink-0 rounded"
                        />
                        <label htmlFor="join-privacy" className="text-xs text-[#64748B] leading-relaxed cursor-pointer">
                            I agree to the{' '}
                            <span className="text-[#0369A1] font-semibold underline cursor-pointer">Data privacy Policy</span>
                            {' '}of Church of God Dasmariñas.
                        </label>
                    </div>
                </form>

                {/* Fixed Footer Bar */}
                <div className="shrink-0 bg-white border-t border-[#E2E8E5] px-5 sm:px-7 py-3.5 sm:py-4 flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5 sm:gap-3">
                    <button
                        type="button"
                        onClick={onClose}
                        className="w-full sm:w-auto px-[1.375rem] py-[0.625rem] rounded-xl border border-[#E2E8E5] bg-white text-sm font-bold text-[#181F26] hover:bg-gray-50 focus:outline-none focus:ring-4 focus:ring-[#0284C7]/25 transition-colors cursor-pointer"
                    >
                        Cancel
                    </button>
                    <button
                        type="submit"
                        form="join-group-form"
                        disabled={!agreed}
                        className="w-full sm:w-auto px-[1.375rem] py-[0.625rem] rounded-xl text-sm font-bold text-white bg-[#0284C7] hover:bg-[#0369A1] focus:outline-none focus:ring-4 focus:ring-[#0284C7]/25 transition-all shadow-sm cursor-pointer disabled:bg-[#0284C7] disabled:opacity-45 disabled:cursor-not-allowed"
                    >
                        Sign Up
                    </button>
                </div>
            </div>
        </div>
    );
}
