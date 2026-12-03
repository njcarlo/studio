'use client';

import CustomSelect from '@/components/CustomSelect';
import { useState } from 'react';

interface Props {
    onClose: () => void;
}

const BARANGAYS = [
    'Burol',
    'Burol I',
    'Burol II',
    'Burol III',
    'Datu Esmael',
    'Emmanuel Bergado I',
    'Emmanuel Bergado II',
    'Fatima I',
    'Fatima II',
    'Fatima III',
    'H-2',
    'Langkaan I',
    'Langkaan II',
    'Luzviminda I',
    'Luzviminda II',
    'Paliparan I',
    'Paliparan II',
    'Paliparan III',
    'Sabang',
    'Saint Peter I',
    'Saint Peter II',
    'Salawag',
    'Salitran I',
    'Salitran II',
    'Salitran III',
    'Salitran IV',
    'Sampaloc I',
    'Sampaloc II',
    'Sampaloc III',
    'Sampaloc IV',
    'Sampaloc V',
    'San Agustin I',
    'San Agustin II',
    'San Agustin III',
    'San Andres I',
    'San Andres II',
    'San Antonio De Padua I',
    'San Antonio De Padua II',
    'San Dionisio',
    'San Esteban',
    'San Francisco I',
    'San Francisco II',
    'San Isidro Labrador I',
    'San Isidro Labrador II',
    'San Jose',
    'San Juan',
    'San Lorenzo Ruiz I',
    'San Lorenzo Ruiz II',
    'San Luis I',
    'San Luis II',
    'San Manuel I',
    'San Manuel II',
    'San Mateo',
    'San Miguel I',
    'San Miguel II',
    'San Nicolas I',
    'San Nicolas II',
    'San Roque',
    'San Simon',
    'Santa Cristina I',
    'Santa Cristina II',
    'Santa Cruz I',
    'Santa Cruz II',
    'Santa Fe',
    'Santa Lucia',
    'Santa Maria',
    'Santo Cristo',
    'Santo Niño I',
    'Santo Niño II',
    'Victoria Reyes',
    'Zone I',
    'Zone I-B',
    'Zone II',
    'Zone III',
    'Zone IV',
];

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const TIMES = [
    '6:00 AM', '7:00 AM', '8:00 AM', '9:00 AM',
    '3:00 PM', '4:00 PM', '5:00 PM', '6:00 PM', '7:00 PM', '8:00 PM',
];

export const HUB_APPLICATIONS_KEY = 'c2s_hub_applications';

export default function C2SHubModal({ onClose }: Props) {
    const [agreed, setAgreed] = useState(false);
    const [submitted, setSubmitted] = useState(false);

    // form fields
    const [fullName, setFullName] = useState('');
    const [email, setEmail] = useState('');
    const [phone, setPhone] = useState('');
    const [barangay, setBarangay] = useState('');
    const [address, setAddress] = useState('');
    const [canHost, setCanHost] = useState('');
    const [potential, setPotential] = useState(0);
    const [day, setDay] = useState('');
    const [time, setTime] = useState('');

    function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        if (!agreed) return;

        const now = new Date();
        const submitted_date = now.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

        const newApp = {
            id: `hub_${Date.now()}`,
            name: fullName,
            barangay,
            phone,
            schedule: `${day} ${time}`,
            family: 0,
            potential,
            submitted: submitted_date,
            status: 'Pending' as const,
        };

        try {
            const existing = JSON.parse(localStorage.getItem(HUB_APPLICATIONS_KEY) ?? '[]');
            localStorage.setItem(HUB_APPLICATIONS_KEY, JSON.stringify([...existing, newApp]));
            window.dispatchEvent(new Event('storage'));
        } catch { /* ignore */ }

        setSubmitted(true);
    }

    return (
        <div
            className="force-light fixed inset-0 z-[9999] bg-black/55 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-4"
            style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0 }}
            onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
        >
            <div
                className="rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden relative border-0"
                style={{ backgroundColor: submitted ? '#FFFFFF' : 'transparent', border: 'none' }}
                onClick={(e) => e.stopPropagation()}
            >
                {submitted ? (
                    <div className="bg-white overflow-y-auto py-8 sm:py-10 px-5 sm:px-8 text-center max-w-lg mx-auto relative w-full">
                        <button
                            type="button"
                            onClick={onClose}
                            className="absolute top-4 right-4 w-8 h-8 rounded-full text-gray-400 hover:text-gray-700 hover:bg-gray-100 inline-flex items-center justify-center transition-colors cursor-pointer"
                            aria-label="Close"
                        >
                            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                <path d="M18 6 6 18" />
                                <path d="m6 6 12 12" />
                            </svg>
                        </button>
                        <h2 className="text-xl font-black text-gray-900 mb-6">Application Submitted!</h2>
                        <p className="text-sm text-gray-700 leading-relaxed mb-5 text-center">
                            Thank you for applying to bring Connect2Souls (C2S) in your home. We
                            are grateful for your willingness to open your home as a place where lives can
                            be transformed through discipleship, fellowship, and God&apos;s Word.
                            Your application has been successfully received and is currently under review.
                        </p>
                        <p className="text-sm text-gray-700 leading-relaxed mb-5 text-center">
                            Our ministry team will carefully evaluate your submission and will contact you
                            once the review process is complete. If additional information is needed, we
                            will reach out to you directly.
                        </p>
                        <p className="text-sm text-gray-700 leading-relaxed mb-8 text-center">
                            Thank you for partnering with us in expanding God&apos;s Kingdom. God bless you!
                        </p>
                        <div className="flex justify-center">
                            <button
                                onClick={onClose}
                                className="text-white font-bold px-16 py-3 rounded-xl text-sm transition-colors cursor-pointer"
                                style={{ background: '#D97706' }}
                            >
                                Back to Home
                            </button>
                        </div>
                    </div>
                ) : (
                    <>
                        {/* Flush Colored Header Band (no margin, no border) */}
                        <div className="w-full m-0 border-0 bg-gradient-to-r from-[#0284C7] via-[#0369A1] to-[#075985] px-5 sm:px-7 py-4 sm:py-5 flex items-center justify-between gap-3 shrink-0">
                            <div className="flex items-center gap-3.5 min-w-0">
                                <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-white/15 border border-white/20 flex items-center justify-center shrink-0">
                                    <svg className="w-5 h-5 text-white" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                                        <path d="M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z"/>
                                    </svg>
                                </div>
                                <div className="min-w-0">
                                    <h2 className="text-base sm:text-lg font-extrabold text-white leading-tight">
                                        Bring C2S in My Home
                                    </h2>
                                    <p className="text-xs text-white/85 mt-0.5 leading-snug">
                                        Open your home to host a Connect2Souls discipleship group.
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

                        {/* Pure White Form Body */}
                        <form id="c2s-hub-form" onSubmit={handleSubmit} className="overflow-y-auto flex-1 min-h-0 bg-white p-5 sm:p-7 text-left space-y-6">
                            {/* ── MEMBER INFORMATION ── */}
                            <div className="space-y-4">
                                <div className="flex items-center gap-2 pb-2 border-b border-[#E2E8E5]">
                                    <span className="w-1 h-4 rounded-full bg-[#0284C7]" aria-hidden="true" />
                                    <p className="text-xs font-bold text-[#0369A1] tracking-[0.06em] uppercase">
                                        Member Information
                                    </p>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div className="sm:col-span-2">
                                        <label className="block text-xs font-semibold text-[#181F26] mb-1.5">
                                            Full Name <span className="text-[#DC2626]">*</span>
                                        </label>
                                        <input
                                            required
                                            type="text"
                                            value={fullName}
                                            onChange={(e) => setFullName(e.target.value)}
                                            placeholder="e.g. Juan Dela Cruz"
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
                                </div>
                            </div>

                            {/* ── ADDRESS ── */}
                            <div className="space-y-4">
                                <div className="flex items-center gap-2 pb-2 border-b border-[#E2E8E5]">
                                    <span className="w-1 h-4 rounded-full bg-[#0284C7]" aria-hidden="true" />
                                    <p className="text-xs font-bold text-[#0369A1] tracking-[0.06em] uppercase">
                                        Address
                                    </p>
                                </div>

                                <div className="grid grid-cols-1 gap-4">
                                    <div>
                                        <label className="block text-xs font-semibold text-[#181F26] mb-1.5">
                                            Barangay <span className="text-[#DC2626]">*</span>
                                        </label>
                                        <CustomSelect
                                            required
                                            value={barangay}
                                            onChange={(e) => setBarangay(e.target.value)}
                                            className="w-full h-10 bg-white border border-[#E2E8E5] hover:border-[#CBD5E1] rounded-[0.625rem] px-3.5 text-sm text-[#181F26]"
                                        >
                                            <option value="" disabled hidden>Select barangay</option>
                                            {BARANGAYS.map((b) => (
                                                <option key={b} value={b}>{b}</option>
                                            ))}
                                        </CustomSelect>
                                    </div>
                                    <div>
                                        <label className="block text-xs font-semibold text-[#181F26] mb-1.5">
                                            Complete Home Address <span className="text-[#DC2626]">*</span>
                                        </label>
                                        <input
                                            required
                                            type="text"
                                            value={address}
                                            onChange={(e) => setAddress(e.target.value)}
                                            placeholder="House no, Street, Subdivision, Village"
                                            className="w-full h-10 bg-white border border-[#E2E8E5] hover:border-[#CBD5E1] rounded-[0.625rem] px-3.5 text-sm text-[#181F26] placeholder:text-gray-400 focus:outline-none focus:border-[#0284C7] focus:ring-2 focus:ring-[#0284C7]/20 transition-all"
                                        />
                                    </div>
                                </div>
                            </div>

                            {/* ── HOSTING INFORMATION ── */}
                            <div className="space-y-4">
                                <div className="flex items-center gap-2 pb-2 border-b border-[#E2E8E5]">
                                    <span className="w-1 h-4 rounded-full bg-[#0284C7]" aria-hidden="true" />
                                    <p className="text-xs font-bold text-[#0369A1] tracking-[0.06em] uppercase">
                                        Hosting Information
                                    </p>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-xs font-semibold text-[#181F26] mb-1.5">
                                            Can your house host a weekly C2S devotion? <span className="text-[#DC2626]">*</span>
                                        </label>
                                        <CustomSelect
                                            required
                                            value={canHost}
                                            onChange={(e) => setCanHost(e.target.value)}
                                            className="w-full h-10 bg-white border border-[#E2E8E5] hover:border-[#CBD5E1] rounded-[0.625rem] px-3.5 text-sm text-[#181F26]"
                                        >
                                            <option value="" disabled hidden>Select yes or no</option>
                                            <option value="yes">Yes</option>
                                            <option value="no">No</option>
                                        </CustomSelect>
                                    </div>
                                    <div>
                                        <label className="block text-xs font-semibold text-[#181F26] mb-1.5">
                                            Number of Potential C2S <span className="text-[#DC2626]">*</span>
                                        </label>
                                        <input
                                            required
                                            type="number"
                                            min={0}
                                            value={potential === 0 ? '' : potential}
                                            onChange={(e) => setPotential(Number(e.target.value))}
                                            placeholder="0"
                                            className="w-full h-10 bg-white border border-[#E2E8E5] hover:border-[#CBD5E1] rounded-[0.625rem] px-3.5 text-sm text-[#181F26] placeholder:text-gray-400 focus:outline-none focus:border-[#0284C7] focus:ring-2 focus:ring-[#0284C7]/20 transition-all"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-semibold text-[#181F26] mb-1.5">
                                            Preferred Meeting Day <span className="text-[#DC2626]">*</span>
                                        </label>
                                        <CustomSelect
                                            required
                                            value={day}
                                            onChange={(e) => setDay(e.target.value)}
                                            className="w-full h-10 bg-white border border-[#E2E8E5] hover:border-[#CBD5E1] rounded-[0.625rem] px-3.5 text-sm text-[#181F26]"
                                        >
                                            <option value="" disabled hidden>e.g. Monday, Tuesday</option>
                                            {DAYS.map((d) => (
                                                <option key={d} value={d}>{d}</option>
                                            ))}
                                        </CustomSelect>
                                    </div>
                                    <div>
                                        <label className="block text-xs font-semibold text-[#181F26] mb-1.5">
                                            Preferred Time <span className="text-[#DC2626]">*</span>
                                        </label>
                                        <CustomSelect
                                            required
                                            value={time}
                                            onChange={(e) => setTime(e.target.value)}
                                            className="w-full h-10 bg-white border border-[#E2E8E5] hover:border-[#CBD5E1] rounded-[0.625rem] px-3.5 text-sm text-[#181F26]"
                                        >
                                            <option value="" disabled hidden>Select time</option>
                                            {TIMES.map((t) => (
                                                <option key={t} value={t}>{t}</option>
                                            ))}
                                        </CustomSelect>
                                    </div>
                                    <div className="sm:col-span-2">
                                        <label className="block text-xs font-semibold text-[#181F26] mb-1.5">
                                            Additional note about your house
                                        </label>
                                        <input
                                            type="text"
                                            placeholder="Any parking details, landmarks, or notes (optional)"
                                            className="w-full h-10 bg-white border border-[#E2E8E5] hover:border-[#CBD5E1] rounded-[0.625rem] px-3.5 text-sm text-[#181F26] placeholder:text-gray-400 focus:outline-none focus:border-[#0284C7] focus:ring-2 focus:ring-[#0284C7]/20 transition-all"
                                        />
                                    </div>
                                </div>
                            </div>

                            {/* Privacy checkbox */}
                            <div className="flex items-start gap-3 bg-[#F8FAFC] p-4 rounded-xl border border-[#E2E8E5]">
                                <input
                                    id="privacy"
                                    type="checkbox"
                                    checked={agreed}
                                    onChange={(e) => setAgreed(e.target.checked)}
                                    className="mt-0.5 w-4 h-4 accent-[#0284C7] cursor-pointer shrink-0 rounded"
                                />
                                <label htmlFor="privacy" className="text-xs text-[#64748B] leading-relaxed cursor-pointer">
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
                                form="c2s-hub-form"
                                disabled={!agreed}
                                className="w-full sm:w-auto px-[1.375rem] py-[0.625rem] rounded-xl text-sm font-bold text-white bg-[#0284C7] hover:bg-[#0369A1] focus:outline-none focus:ring-4 focus:ring-[#0284C7]/25 transition-all shadow-sm cursor-pointer disabled:bg-[#0284C7] disabled:opacity-45 disabled:cursor-not-allowed"
                            >
                                Submit Application
                            </button>
                        </div>
                    </>
                )}
            </div>
        </div>
    );
}
