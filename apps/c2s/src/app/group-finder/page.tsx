'use client';

import CustomSelect from '@/components/CustomSelect';
import { useState, useMemo } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import Navbar from '@/components/Navbar';
import JoinGroupModal from '@/components/JoinGroupModal';
import { C2S_GROUPS, AGE_GROUPS, MEETUP_DAYS, BARANGAYS, type C2SGroup } from '@/lib/data';

const GroupFinderMap = dynamic(() => import('@/components/GroupFinderMap'), { ssr: false });

/* ── Icons ── */
function SearchIcon() {
    return (
        <svg className="w-4 h-4 text-[#64748B]" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="11" cy="11" r="8" /><path strokeLinecap="round" d="M21 21l-4.35-4.35" />
        </svg>
    );
}
function LocationIcon() {
    return (
        <svg className="w-3.5 h-3.5 shrink-0 text-[#0284C7]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
            <circle cx="12" cy="10" r="3" />
        </svg>
    );
}
function CalendarIcon() {
    return (
        <svg className="w-3.5 h-3.5 shrink-0 text-[#0284C7]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
            <line x1="16" y1="2" x2="16" y2="6" />
            <line x1="8" y1="2" x2="8" y2="6" />
            <line x1="3" y1="10" x2="21" y2="10" />
        </svg>
    );
}
function PeopleIcon() {
    return (
        <svg className="w-3.5 h-3.5 shrink-0 text-[#64748B]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
            <circle cx="9" cy="7" r="4" />
            <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
            <path d="M16 3.13a4 4 0 0 1 0 7.75" />
        </svg>
    );
}

/* ── Select ── */
function Select({ label, allLabel, value, onChange, options, className = '' }: {
    label: string; allLabel?: string; value: string; onChange: (v: string) => void; options: string[]; className?: string;
}) {
    return (
        <div className={`flex flex-col gap-1.5 min-w-0 ${className}`}>
            <label className="text-[11px] text-[#475569] uppercase tracking-[0.06em] font-bold truncate">{label}</label>
            <CustomSelect
                value={value}
                onChange={(e) => onChange(e.target.value)}
                className="w-full h-10 bg-white border border-[#E2E8E5] rounded-xl text-xs sm:text-sm text-[#181F26]"
            >
                {options.map((o) => <option key={o} value={o}>{o === 'All' && allLabel ? allLabel : o}</option>)}
            </CustomSelect>
        </div>
    );
}

/* ── Group Card ── */
function GroupCard({ group, selected, onSelect, onJoin }: {
    group: C2SGroup; selected: boolean;
    onSelect: () => void; onJoin: (g: C2SGroup) => void;
}) {
    return (
        <div
            onClick={onSelect}
            className={`group bg-white rounded-2xl border border-t-[3px] p-5 flex flex-col gap-3 cursor-pointer transition-all duration-200 ${
                selected
                    ? 'border-[#0284C7] border-t-[#0284C7] ring-2 ring-[#0284C7]/20 shadow-[0_14px_28px_-8px_rgba(2,132,199,0.22)] -translate-y-0.5'
                    : 'border-[#E2E8E5] border-t-[#0284C7] shadow-[0_2px_10px_rgba(15,23,42,0.03)] hover:shadow-[0_14px_30px_-8px_rgba(15,23,42,0.10)] hover:-translate-y-0.5'
            }`}
        >
            <div className="flex items-start justify-between gap-2.5">
                <div className="flex flex-wrap items-center gap-1.5 min-w-0 flex-1">
                    {group.tags.map((t) => (
                        <span key={t.label} className={`inline-flex items-center text-[11px] font-semibold px-2.5 py-0.5 rounded-full whitespace-nowrap ${t.color}`}>
                            {t.label}
                        </span>
                    ))}
                </div>
                <span
                    className={`inline-flex items-center gap-1 text-[10px] font-bold px-2.5 py-0.5 rounded-full border shrink-0 whitespace-nowrap ${
                        group.status === 'Open'
                            ? 'bg-[#ECFDF5] text-[#15803D] border-[#BBF7D0]'
                            : 'bg-[#F8FAFC] border-[#E2E8E5] text-[#64748B]'
                    }`}
                >
                    {group.status === 'Open' && <span className="w-1.5 h-1.5 rounded-full bg-[#16A34A]" aria-hidden="true" />}
                    {group.status}
                </span>
            </div>

            <div>
                <h3 className={`font-extrabold text-base leading-snug tracking-tight transition-colors ${selected ? 'text-[#0369A1]' : 'text-[#181F26] group-hover:text-[#0369A1]'}`}>
                    {group.name}
                </h3>
                <p className="text-xs text-[#64748B] leading-relaxed line-clamp-2 mt-1">{group.description}</p>
            </div>

            {/* Metadata Inset Box */}
            <div className="rounded-xl bg-[#F8FAFC] border border-[#E2E8E5]/80 px-3 py-2 space-y-1.5">
                <div className="flex items-center gap-2 text-xs font-medium text-[#475569]">
                    <LocationIcon />
                    <span className="truncate">{group.location}</span>
                </div>
                <div className="flex items-center gap-2 text-xs font-medium text-[#475569]">
                    <CalendarIcon />
                    <span className="truncate">{group.schedule}</span>
                </div>
            </div>

            <div className="flex items-center justify-between gap-2 pt-1 mt-auto flex-wrap">
                <button
                    type="button"
                    onClick={(e) => { e.stopPropagation(); onJoin(group); }}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-white bg-[#0284C7] hover:bg-[#0369A1] px-4 py-2 rounded-full transition-colors shadow-xs cursor-pointer shrink-0"
                >
                    <span>Join C2S Group</span>
                    <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M5 12h14" />
                        <path d="m12 5 7 7-7 7" />
                    </svg>
                </button>
                <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#64748B] bg-[#F8FAFC] border border-[#E2E8E5] px-2.5 py-1 rounded-full shrink-0">
                    <PeopleIcon />
                    {group.ageRange}
                </span>
            </div>
        </div>
    );
}

/* ── Main Page ── */
export default function GroupFinderPage() {
    const [search, setSearch] = useState('');
    const [ageGroup, setAgeGroup] = useState('All');
    const [meetupDay, setMeetupDay] = useState('All');
    const [barangay, setBarangay] = useState('All');
    const [selectedId, setSelectedId] = useState<string | null>(null);
    const [joiningGroup, setJoiningGroup] = useState<C2SGroup | null>(null);
    const [successMsg, setSuccessMsg] = useState<string | null>(null);
    const [showMobileMap, setShowMobileMap] = useState(false);

    const filtered = useMemo(() => C2S_GROUPS.filter((g) => {
        const q = search.toLowerCase();
        const matchSearch = !search ||
            g.name.toLowerCase().includes(q) ||
            g.barangay.toLowerCase().includes(q) ||
            g.location.toLowerCase().includes(q);
        const matchAge = ageGroup === 'All' || g.ageGroup === ageGroup;
        const matchDay = meetupDay === 'All' || g.meetupDay === meetupDay;
        const matchBrgy = barangay === 'All' || g.barangay === barangay;
        return matchSearch && matchAge && matchDay && matchBrgy;
    }), [search, ageGroup, meetupDay, barangay]);

    const hasActiveFilters = Boolean(search || ageGroup !== 'All' || meetupDay !== 'All' || barangay !== 'All');
    const clearFilters = () => {
        setSearch('');
        setAgeGroup('All');
        setMeetupDay('All');
        setBarangay('All');
    };

    return (
        /* full-screen split layout on desktop; natural page scroll on mobile/tablet */
        <div className="force-light flex flex-col bg-[#F8FAFC] min-h-screen-dvh w-full min-w-0 overflow-x-clip lg:h-screen-dvh lg:overflow-hidden">
            <Navbar />

            {/* Join modal */}
            {joiningGroup && (
                <JoinGroupModal
                    group={joiningGroup}
                    onClose={() => setJoiningGroup(null)}
                    onSuccess={(name) => {
                        setSuccessMsg(name);
                        setTimeout(() => setSuccessMsg(null), 5000);
                    }}
                />
            )}

            {/* Success banner */}
            {successMsg && (
                <div className="fixed top-nav-fixed left-0 right-0 z-[9998] flex justify-center px-4 pt-3">
                    <div className="flex items-center gap-3 bg-[#f0fdf4] border border-[#86efac] text-[#15803d] rounded-xl px-5 py-3 shadow-md text-sm font-semibold max-w-lg w-full">
                        <svg className="w-5 h-5 shrink-0 text-[#22c55e]" viewBox="0 0 24 24" fill="currentColor">
                            <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z" />
                        </svg>
                        Welcome! You&apos;ve signed up for <span className="font-black ml-1">{successMsg}</span>. We&apos;ll be in touch soon.
                    </div>
                </div>
            )}

            {/* ── Mobile Map Overlay ── */}
            {showMobileMap && (
                <div className="force-light fixed inset-0 z-[9999] bg-white flex flex-col lg:hidden h-screen-dvh">
                    {/* Map header */}
                    <div
                        className="bg-white px-4 pb-3 border-b border-[#E2E8E5] flex items-center justify-between gap-2 shrink-0"
                        style={{ paddingTop: 'max(0.75rem, env(safe-area-inset-top))' }}
                    >
                        <div className="min-w-0">
                            <p className="font-extrabold text-[#181F26] text-sm truncate">Dasmariñas City</p>
                            <p className="text-xs text-[#64748B]">{filtered.length} C2S groups nearby</p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                            <span className="inline-flex items-center gap-1.5 text-xs text-[#0369A1] bg-[#E0F2FE] px-2.5 py-1 rounded-full font-semibold">
                                <span className="w-2 h-2 rounded-full bg-[#0284C7] inline-block" />
                                Live Map
                            </span>
                            <button
                                type="button"
                                onClick={() => setShowMobileMap(false)}
                                className="flex items-center gap-1.5 bg-[#F1F5F9] hover:bg-[#E2E8F0] text-[#181F26] font-semibold text-xs px-3 py-1.5 rounded-full transition-colors cursor-pointer"
                            >
                                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                                </svg>
                                Close Map
                            </button>
                        </div>
                    </div>

                    {/* Map fills screen */}
                    <div className="flex-1 overflow-hidden">
                        <GroupFinderMap
                            groups={filtered}
                            selectedId={selectedId}
                            onSelect={(id) => setSelectedId(id === selectedId ? null : id)}
                        />
                    </div>

                    {/* Legend */}
                    <div className="bg-white px-4 py-2.5 border-t border-[#E2E8E5] flex items-center gap-6 text-xs text-[#64748B] shrink-0">
                        <span className="flex items-center gap-1.5">
                            <span className="w-3 h-3 rounded-full inline-block" style={{ background: '#047857' }} />
                            Available
                        </span>
                        <span className="flex items-center gap-1.5">
                            <span className="w-3 h-3 rounded-full inline-block" style={{ background: '#0b9b8a' }} />
                            Selected
                        </span>
                    </div>
                </div>
            )}

            {/* Content area below navbar */}
            <div className="flex flex-col flex-1 lg:overflow-hidden pt-nav-fixed">

                {/* ── Calm Ocean-Slate Dark Header Banner (No Background Image) ── */}
                <div
                    className="relative overflow-hidden border-b border-[#1E293B] px-4 py-9 sm:px-6 sm:py-11 lg:px-8 lg:py-12 shrink-0"
                    style={{
                        background:
                            'radial-gradient(circle at 12% 25%, rgba(2, 132, 199, 0.28) 0%, transparent 50%), linear-gradient(110deg, #0F172A 0%, #162438 55%, #0C4A6E 100%)',
                    }}
                >
                    <div className="max-w-3xl mx-auto text-center flex flex-col items-center">
                        <h1 className="text-[clamp(2.25rem,5.2vw,3.5rem)] font-extrabold uppercase tracking-[0.02em] text-white leading-tight">
                            Group Finder
                        </h1>
                        <p className="text-xs sm:text-sm text-white/85 leading-relaxed max-w-2xl mx-auto mt-2.5 sm:mt-3">
                            Discover a Connect2Souls group near you in Dasmariñas City — built for real friendships, growth in faith, and a place to belong.
                        </p>

                        <div className="mt-5 sm:mt-6 flex justify-center">
                            <Link
                                href="/c2s-finder"
                                className="inline-flex items-center justify-center gap-2 bg-white/15 hover:bg-white/25 border border-white/35 text-white backdrop-blur-md font-semibold px-5 h-10 rounded-full text-xs sm:text-sm transition-all"
                            >
                                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                    <path d="M19 12H5" />
                                    <path d="m12 19-7-7 7-7" />
                                </svg>
                                <span>Join a C2S</span>
                            </Link>
                        </div>
                    </div>
                </div>

                {/* ── Body: left + right panels ── */}
                <div className="flex flex-1 flex-col lg:flex-row lg:overflow-hidden">

                    {/* Left panel */}
                    <div className="w-full lg:w-[55%] flex flex-col lg:overflow-hidden lg:border-r border-[#E2E8E5]">

                        {/* Search + filters */}
                        <div className="bg-white px-4 py-4 sm:px-6 sm:py-5 border-b border-[#E2E8E5] shrink-0">
                            <div className="relative mb-4">
                                <div className="absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"><SearchIcon /></div>
                                <input
                                    type="text"
                                    placeholder="Search C2S Group, Barangay, or Subdivision"
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                    className="w-full pl-10 pr-9 h-10 sm:h-11 border border-[#E2E8E5] hover:border-[#CBD5E1] rounded-full text-xs sm:text-sm text-[#181F26] placeholder:text-gray-400 focus:outline-none focus:border-[#0284C7] focus:ring-2 focus:ring-[#0284C7]/20 bg-white transition-all"
                                />
                                {search && (
                                    <button
                                        type="button"
                                        onClick={() => setSearch('')}
                                        aria-label="Clear search"
                                        className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 rounded-full text-gray-400 hover:text-gray-600 hover:bg-gray-100 inline-flex items-center justify-center cursor-pointer"
                                    >
                                        <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                                            <path d="M18 6 6 18" />
                                            <path d="m6 6 12 12" />
                                        </svg>
                                    </button>
                                )}
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-3">
                                <Select label="Age Group" allLabel="All Age Groups" value={ageGroup} onChange={setAgeGroup} options={AGE_GROUPS} />
                                <Select label="Meetup Day" allLabel="All Meetup Days" value={meetupDay} onChange={setMeetupDay} options={MEETUP_DAYS} />
                                <Select
                                    label="Barangay / Subdivision"
                                    allLabel="All Barangays"
                                    value={barangay}
                                    onChange={setBarangay}
                                    options={['All', ...BARANGAYS]}
                                />
                            </div>
                        </div>

                        {/* Cards */}
                        <div className="lg:flex-1 lg:overflow-y-auto px-4 pt-4 pb-10 sm:px-6 sm:py-5 content-start">
                            {/* Hint row */}
                            <div className="flex items-center justify-between gap-2 mb-4">
                                <div className="flex items-center gap-2 min-w-0">
                                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#181F26] bg-white border border-[#E2E8E5] px-3 py-1 rounded-full">
                                        {filtered.length} groups found
                                    </span>
                                    {hasActiveFilters && (
                                        <button
                                            type="button"
                                            onClick={clearFilters}
                                            className="text-xs font-semibold text-[#0284C7] hover:text-[#0369A1] hover:underline shrink-0 cursor-pointer"
                                        >
                                            Reset
                                        </button>
                                    )}
                                </div>
                                {/* Desktop hint / Mobile View Map button */}
                                <span className="hidden lg:block text-xs text-[#64748B] shrink-0">Tap a card to see it on the map</span>
                                <button
                                    type="button"
                                    onClick={() => setShowMobileMap(true)}
                                    className="lg:hidden inline-flex items-center gap-1.5 bg-[#0284C7] hover:bg-[#0369A1] focus:outline-none focus:ring-4 focus:ring-[#0284C7]/25 text-white font-semibold text-xs px-4 h-9 rounded-full transition-colors shadow-sm shrink-0 cursor-pointer"
                                >
                                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" />
                                    </svg>
                                    <span>View Map</span>
                                </button>
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">
                                {filtered.length > 0
                                    ? filtered.map((g) => (
                                        <GroupCard
                                            key={g.id} group={g}
                                            selected={selectedId === g.id}
                                            onSelect={() => setSelectedId(g.id === selectedId ? null : g.id)}
                                            onJoin={(g) => setJoiningGroup(g)}
                                        />
                                    ))
                                    : (
                                        <div className="col-span-1 sm:col-span-2 bg-white rounded-2xl border border-[#E2E8E5] text-center py-12 sm:py-16 px-4 text-[#64748B]">
                                            <p className="text-sm font-bold text-[#181F26]">No groups found</p>
                                            <p className="text-xs mt-1">Try adjusting your search or filter selections.</p>
                                        </div>
                                    )
                                }
                            </div>
                        </div>
                    </div>

                    {/* Right panel — Map (desktop only) */}
                    <div className="hidden lg:flex lg:w-[45%] flex-col overflow-hidden bg-[#F8FAFC]">
                        {/* Map header */}
                        <div className="bg-white px-5 py-3.5 border-b border-[#E2E8E5] flex items-center justify-between shrink-0">
                            <div>
                                <p className="font-extrabold text-[#181F26] text-sm">Dasmariñas City</p>
                                <p className="text-xs text-[#64748B]">{filtered.length} C2S groups nearby</p>
                            </div>
                            <span className="inline-flex items-center gap-1.5 text-xs text-[#0369A1] bg-[#E0F2FE] px-3 py-1 rounded-full font-semibold">
                                <span className="w-2 h-2 rounded-full bg-[#0284C7] inline-block" />
                                Live Map
                            </span>
                        </div>

                        {/* Map fills remaining height */}
                        <div className="flex-1 overflow-hidden p-3">
                            <div className="w-full h-full rounded-2xl overflow-hidden border border-[#E2E8E5] shadow-xs">
                                <GroupFinderMap
                                    groups={filtered}
                                    selectedId={selectedId}
                                    onSelect={(id) => setSelectedId(id === selectedId ? null : id)}
                                />
                            </div>
                        </div>

                        {/* Legend */}
                        <div className="bg-white px-5 py-2.5 border-t border-[#E2E8E5] flex items-center gap-6 text-xs text-[#64748B] shrink-0">
                            <span className="flex items-center gap-1.5">
                                <span className="w-3 h-3 rounded-full inline-block" style={{ background: '#047857' }} />
                                Available
                            </span>
                            <span className="flex items-center gap-1.5">
                                <span className="w-3 h-3 rounded-full inline-block" style={{ background: '#0b9b8a' }} />
                                Selected
                            </span>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
