import type { C2SGroup } from '@/lib/data';

interface Props {
    group: C2SGroup;
    onJoin?: (group: C2SGroup) => void;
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

export default function C2SGroupCard({ group, onJoin }: Props) {
    return (
        <div className="group bg-white rounded-2xl border border-[#E2E8E5] border-t-[3px] border-t-[#0284C7] p-5 sm:p-6 flex flex-col gap-3.5 shadow-[0_2px_10px_rgba(15,23,42,0.03)] hover:shadow-[0_14px_30px_-8px_rgba(15,23,42,0.10)] hover:-translate-y-0.5 transition-all duration-200">
            {/* Tags row */}
            <div className="flex flex-wrap gap-1.5">
                {group.tags.map((t) => (
                    <span key={t.label} className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full ${t.color}`}>
                        {t.label}
                    </span>
                ))}
            </div>

            {/* Name */}
            <h3 className="font-extrabold text-[#181F26] text-lg leading-snug tracking-tight group-hover:text-[#0369A1] transition-colors">
                {group.name}
            </h3>

            {/* Metadata Inset Box */}
            <div className="rounded-xl bg-[#F8FAFC] border border-[#E2E8E5]/80 px-3.5 py-2.5 space-y-1.5">
                <div className="flex items-center gap-2 text-xs font-medium text-[#475569]">
                    <LocationIcon />
                    <span className="truncate">{group.location}</span>
                </div>
                <div className="flex items-center gap-2 text-xs font-medium text-[#475569]">
                    <CalendarIcon />
                    <span className="truncate">{group.schedule}</span>
                </div>
            </div>

            {/* Footer: CTA + age range */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1.5 mt-auto">
                <button
                    type="button"
                    onClick={() => onJoin?.(group)}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-white bg-[#0284C7] hover:bg-[#0369A1] px-4 py-2 rounded-full transition-colors shadow-xs cursor-pointer shrink-0"
                >
                    <span>Join C2S Group</span>
                    <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M5 12h14" />
                        <path d="m12 5 7 7-7 7" />
                    </svg>
                </button>
                <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#64748B] bg-[#F8FAFC] border border-[#E2E8E5] px-2.5 py-1 rounded-full">
                    <PeopleIcon />
                    {group.ageRange}
                </span>
            </div>
        </div>
    );
}
