'use client';

import { useEffect, useRef, useState } from 'react';
import Navbar from '@/components/Navbar';
import C2SGroupCard from '@/components/C2SGroupCard';
import C2SHubModal from '@/components/C2SHubModal';
import JoinGroupModal from '@/components/JoinGroupModal';
import { C2S_GROUPS, ALL_TAGS, type C2SGroup } from '@/lib/data';
import Image from 'next/image';
import Link from 'next/link';

const HERO_PHOTOS = [
    { src: '/c2s-gallery-1.jpg', alt: 'Two brothers discussing devotional material on a tablet', position: '50% 24%' },
    { src: '/c2s-gallery-2.jpg', alt: 'One-on-one Connect2Souls devotional mentorship', position: '50% 40%' },
    { src: '/c2s-gallery-3.jpg', alt: 'Women studying Scripture together at a C2S group table', position: '50% 20%' },
    { src: '/c2s-gallery-4.jpg', alt: 'Youth discipleship group sharing together', position: '50% 14%' },
    { src: '/c2s-gallery-5.jpg', alt: 'Mentors smiling with their C2S Devotional Manuals', position: '50% 22%' },
];

export default function C2SFinderPage() {
    const [search, setSearch] = useState('');
    const [activeTag, setActiveTag] = useState<string>('All');
    const [showAll, setShowAll] = useState(false);
    const [showHubModal, setShowHubModal] = useState(false);
    const [joiningGroup, setJoiningGroup] = useState<C2SGroup | null>(null);
    const [successMsg, setSuccessMsg] = useState<string | null>(null);
    const [slideIdx, setSlideIdx] = useState(0);
    const [carouselPaused, setCarouselPaused] = useState(false);
    const touchStartX = useRef<number | null>(null);

    const totalSlides = HERO_PHOTOS.length;

    function prevSlide() {
        setSlideIdx((i) => (i - 1 + totalSlides) % totalSlides);
    }

    function nextSlide() {
        setSlideIdx((i) => (i + 1) % totalSlides);
    }

    useEffect(() => {
        if (totalSlides <= 1 || carouselPaused) return;
        const timer = window.setInterval(() => {
            setSlideIdx((i) => (i + 1) % totalSlides);
        }, 4000);
        return () => window.clearInterval(timer);
    }, [totalSlides, carouselPaused]);

    const featuredGroups = C2S_GROUPS.filter((g) => g.isFeatured);

    const filteredGroups = C2S_GROUPS.filter((g) => {
        const matchesSearch =
            g.name.toLowerCase().includes(search.toLowerCase()) ||
            g.location.toLowerCase().includes(search.toLowerCase()) ||
            g.leader.toLowerCase().includes(search.toLowerCase());
        const matchesTag =
            activeTag === 'All' || g.tags.some((t) => t.label === activeTag);
        return matchesSearch && matchesTag;
    });

    return (
        <div className="force-light min-h-screen-dvh w-full min-w-0 overflow-x-clip bg-white flex flex-col">
            <Navbar />
            {showHubModal && <C2SHubModal onClose={() => setShowHubModal(false)} />}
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
            {successMsg && (
                <div className="fixed top-nav-fixed left-0 right-0 z-[9998] flex justify-center px-4 pt-3">
                    <div className="flex items-center gap-3 bg-[#f0fdf4] border border-[#86efac] text-[#15803d] rounded-xl px-5 py-3 shadow-md text-sm font-semibold max-w-lg w-full">
                        <svg className="w-5 h-5 shrink-0 text-[#22c55e]" viewBox="0 0 24 24" fill="currentColor">
                            <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/>
                        </svg>
                        Welcome! You&apos;ve signed up for <span className="font-black ml-1">{successMsg}</span>. We&apos;ll be in touch soon.
                    </div>
                </div>
            )}

            {/* ── Hero (Background Carousel scoped strictly to Hero section) ── */}
            <section
                className="pt-nav-fixed w-full relative overflow-hidden bg-[#181F26] focus:outline-none"
                onMouseEnter={() => setCarouselPaused(true)}
                onMouseLeave={() => setCarouselPaused(false)}
                onTouchStart={(e) => {
                    touchStartX.current = e.touches[0]?.clientX ?? null;
                }}
                onTouchEnd={(e) => {
                    if (touchStartX.current === null || totalSlides <= 1) return;
                    const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
                    const delta = endX - touchStartX.current;
                    if (delta > 40) prevSlide();
                    else if (delta < -40) nextSlide();
                    touchStartX.current = null;
                }}
                onKeyDown={(e) => {
                    if (e.key === 'ArrowLeft') prevSlide();
                    else if (e.key === 'ArrowRight') nextSlide();
                }}
                tabIndex={0}
                role="region"
                aria-roledescription="carousel"
                aria-label="Connect2Souls community gallery"
            >
                <div className="relative min-h-[440px] sm:min-h-[580px] lg:min-h-[660px] xl:min-h-[700px] w-full overflow-hidden flex items-center">
                    {/* Background Photo Track (scoped to Hero only, full original clarity) */}
                    <div
                        className="absolute -inset-[1px] flex transition-transform duration-700 ease-out"
                        style={{ transform: `translateX(-${slideIdx * 100}%)` }}
                    >
                        {HERO_PHOTOS.map((photo, idx) => (
                            <div key={`${photo.src}-${idx}`} className="relative h-full w-full shrink-0 overflow-hidden">
                                <Image
                                    src={photo.src}
                                    alt={photo.alt}
                                    fill
                                    unoptimized
                                    sizes="100vw"
                                    className="object-cover contrast-[1.04] saturate-[1.04]"
                                    style={{ objectPosition: photo.position }}
                                    priority={idx === 0}
                                />
                            </div>
                        ))}
                    </div>

                    {/* Balanced Full-Photo Dark Scrim (keeps subjects clear while holding centered text contrast) */}
                    <div
                        className="absolute inset-0 pointer-events-none"
                        style={{
                            background:
                                'radial-gradient(circle at 50% 45%, rgba(0, 0, 0, 0.52) 0%, rgba(0, 0, 0, 0.64) 100%), linear-gradient(180deg, rgba(0, 0, 0, 0.25) 0%, rgba(0, 0, 0, 0.15) 55%, rgba(0, 0, 0, 0.55) 100%)',
                        }}
                    />

                    {/* Left Arrow */}
                    <button
                        type="button"
                        onClick={prevSlide}
                        aria-label="Previous photo"
                        className="absolute left-2 sm:left-6 top-1/2 -translate-y-1/2 z-20 w-8 h-8 sm:w-11 sm:h-11 rounded-full bg-white/15 hover:bg-white/30 border border-white/30 text-white backdrop-blur-md shadow-lg inline-flex items-center justify-center transition-all cursor-pointer active:scale-95"
                    >
                        <svg className="w-4 h-4 sm:w-5 sm:h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                            <polyline points="15 18 9 12 15 6" />
                        </svg>
                    </button>

                    {/* Right Arrow */}
                    <button
                        type="button"
                        onClick={nextSlide}
                        aria-label="Next photo"
                        className="absolute right-2 sm:right-6 top-1/2 -translate-y-1/2 z-20 w-8 h-8 sm:w-11 sm:h-11 rounded-full bg-white/15 hover:bg-white/30 border border-white/30 text-white backdrop-blur-md shadow-lg inline-flex items-center justify-center transition-all cursor-pointer active:scale-95"
                    >
                        <svg className="w-4 h-4 sm:w-5 sm:h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                            <polyline points="9 18 15 12 9 6" />
                        </svg>
                    </button>

                    {/* Foreground Hero Content (Centered) */}
                    <div className="relative z-10 w-full max-w-7xl mx-auto px-12 sm:px-20 pt-6 pb-16 sm:pt-10 sm:pb-16 lg:pt-12 lg:pb-20">
                        <div className="max-w-3xl mx-auto text-center">
                            <div className="flex justify-center -mt-2 sm:-mt-3 mb-3 sm:mb-4">
                                <Image
                                    src="/c2s.png"
                                    alt="Connect2Souls logo"
                                    width={208}
                                    height={208}
                                    unoptimized
                                    className="w-36 h-36 sm:w-44 sm:h-44 lg:w-52 lg:h-52 object-contain drop-shadow-[0_4px_16px_rgba(0,0,0,0.45)]"
                                />
                            </div>
                            <h1 className="text-[clamp(1.5rem,6vw,2rem)] sm:text-[clamp(2rem,4.4vw,3.5rem)] font-extrabold uppercase tracking-[0.015em] leading-[1.08] sm:leading-[1.06] text-white mb-3.5 sm:mb-4">
                                Find a Christ-Centered Community Near You
                            </h1>

                            <p className="text-white/95 text-[13px] sm:text-base leading-relaxed mb-5 sm:mb-7 max-w-xl mx-auto">
                                Discover a Connect2Souls group near you in Dasmariñas City — built for
                                real friendships, growth in faith, and a place to belong.
                            </p>

                            <div className="flex flex-col sm:flex-row sm:flex-wrap justify-center gap-2.5 sm:gap-3">
                                <Link
                                    href="/group-finder"
                                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-[#0284C7] hover:bg-[#0369A1] text-white font-semibold px-5 sm:px-6 h-10 sm:h-11 rounded-full text-[13px] sm:text-sm transition-all shadow-lg"
                                >
                                    <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                        <circle cx="11" cy="11" r="8" />
                                        <path d="m21 21-4.3-4.3" />
                                    </svg>
                                    <span>Find a Group</span>
                                </Link>
                                <button
                                    type="button"
                                    onClick={() => setShowHubModal(true)}
                                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-white/15 hover:bg-white/25 border border-white/35 text-white backdrop-blur-md font-semibold px-5 sm:px-6 h-10 sm:h-11 rounded-full text-[13px] sm:text-sm transition-all cursor-pointer"
                                >
                                    <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                        <path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
                                        <polyline points="9 22 9 12 15 12 15 22" />
                                    </svg>
                                    <span>Bring C2S in My Home</span>
                                </button>
                            </div>
                        </div>
                    </div>

                    {/* Bottom Centered Slide Dots */}
                    {totalSlides > 1 && (
                        <div className="absolute bottom-4 sm:bottom-5 left-1/2 -translate-x-1/2 z-20 flex items-center gap-1.5 bg-black/30 backdrop-blur-sm px-3 py-1.5 rounded-full">
                            {HERO_PHOTOS.map((photo, idx) => (
                                <button
                                    key={`${photo.src}-dot-${idx}`}
                                    type="button"
                                    onClick={() => setSlideIdx(idx)}
                                    aria-label={`View photo ${idx + 1}`}
                                    aria-current={slideIdx === idx ? 'true' : undefined}
                                    className={`h-2 rounded-full transition-all cursor-pointer ${
                                        slideIdx === idx ? 'w-6 bg-white' : 'w-2 bg-white/45 hover:bg-white/75'
                                    }`}
                                />
                            ))}
                        </div>
                    )}
                </div>
            </section>

            {/* ── Featured Groups ────────────────────────────── */}
            <section className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 py-10 sm:py-12 lg:py-14">
                <div className="text-center mb-8 sm:mb-10">
                    <h2 className="text-3xl sm:text-5xl font-extrabold text-[#181F26] tracking-tight leading-tight">
                        C2S Groups
                    </h2>
                    <p className="text-[13px] sm:text-sm text-[#64748B] mt-2 max-w-xl mx-auto">
                        Explore some of our active discipleship groups in Dasmariñas City
                    </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
                    {featuredGroups.map((group) => (
                        <C2SGroupCard key={group.id} group={group} onJoin={(g) => setJoiningGroup(g)} />
                    ))}
                </div>

                <div className="mt-8 sm:mt-10 flex justify-center">
                    <Link
                        href="/group-finder"
                        className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-white hover:bg-[#F8FAFC] border border-[#E2E8E5] hover:border-[#0284C7]/40 text-[#181F26] font-semibold px-6 h-10 rounded-full text-xs transition-all"
                    >
                        <span>View all Groups</span>
                        <svg className="w-3.5 h-3.5 text-[#0284C7]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                            <path d="M5 12h14" />
                            <path d="m12 5 7 7-7 7" />
                        </svg>
                    </Link>
                </div>
            </section>

            {/* ── All Groups (shown after "Find a Group" / "View all") ── */}
            {showAll && (
                <section className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 pb-12">
                    <h2 className="text-xl font-extrabold text-[#181F26] mb-5">All C2S Groups</h2>

                    {/* Search */}
                    <div className="relative mb-4">
                        <svg
                            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#64748B] w-4 h-4"
                            fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24"
                        >
                            <circle cx="11" cy="11" r="8" />
                            <path strokeLinecap="round" d="M21 21l-4.35-4.35" />
                        </svg>
                        <input
                            type="text"
                            placeholder="Search by name, location, or leader..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            className="w-full pl-10 pr-4 h-10 border border-[#E2E8E5] rounded-full text-sm bg-white focus:outline-none focus:border-[#0284C7] focus:ring-2 focus:ring-[#0284C7]/20"
                        />
                    </div>

                    {/* Tag filters */}
                    <div className="flex flex-wrap gap-2 mb-7">
                        {(['All', ...ALL_TAGS]).map((tag) => (
                            <button
                                key={tag}
                                type="button"
                                onClick={() => setActiveTag(tag)}
                                className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                                    activeTag === tag
                                        ? 'bg-[#0284C7] text-white'
                                        : 'bg-white border border-[#E2E8E5] text-[#475569] hover:border-[#0284C7] hover:text-[#0369A1]'
                                }`}
                            >
                                {tag}
                            </button>
                        ))}
                    </div>

                    {filteredGroups.length > 0 ? (
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
                            {filteredGroups.map((group) => (
                                <C2SGroupCard key={group.id} group={group} onJoin={(g) => setJoiningGroup(g)} />
                            ))}
                        </div>
                    ) : (
                        <div className="text-center py-16 text-[#64748B]">
                            <p className="font-semibold text-sm text-[#181F26]">No groups found</p>
                            <p className="text-xs mt-1">Try a different search or filter.</p>
                        </div>
                    )}
                </section>
            )}

            {/* ── About Connect2Souls ────────────────────────── */}
            <section className="w-full bg-[#F8FAFC] border-y border-[#E2E8E5] py-10 sm:py-16">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 text-center">
                    <h2 className="text-3xl sm:text-5xl font-extrabold text-[#181F26] tracking-tight leading-tight mb-2">
                        About Connect2Souls
                    </h2>
                    <p className="text-[13px] sm:text-sm text-[#64748B] mb-8 sm:mb-12 max-w-xl mx-auto">
                        Your journey to meaningful discipleship and spiritual family starts here
                    </p>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-5 sm:gap-7 text-center">
                        {[
                            {
                                borderTop: 'border-t-[#0284C7] hover:border-[#0284C7]/40 hover:shadow-[0_20px_36px_-10px_rgba(2,132,199,0.16)]',
                                topGlow: 'radial-gradient(circle at 50% 0%, rgba(2, 132, 199, 0.08), transparent 65%)',
                                iconBg: 'bg-gradient-to-br from-[#0EA5E9] to-[#0284C7] text-white ring-[#E0F2FE] shadow-md shadow-[#0284C7]/25',
                                dividerBg: 'bg-[#0284C7]/25',
                                titleColor: 'group-hover:text-[#0369A1]',
                                title: 'Grow in Faith',
                                desc: 'Dive deeper into Scripture and strengthen your relationship with God through intentional Bible study and prayer.',
                                icon: (
                                    <svg className="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                        <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20" />
                                    </svg>
                                ),
                            },
                            {
                                borderTop: 'border-t-[#FACC15] hover:border-[#EAB308]/50 hover:shadow-[0_20px_36px_-10px_rgba(234,179,8,0.18)]',
                                topGlow: 'radial-gradient(circle at 50% 0%, rgba(250, 204, 21, 0.14), transparent 65%)',
                                iconBg: 'bg-gradient-to-br from-[#FDE047] to-[#EAB308] text-[#713F12] ring-[#FEF9C3] shadow-md shadow-[#EAB308]/25',
                                dividerBg: 'bg-[#EAB308]/35',
                                titleColor: 'group-hover:text-[#A16207]',
                                title: 'Build Meaningful Relationships',
                                desc: "Connect with like-minded believers who will walk alongside you, support you, and celebrate life's moments together.",
                                icon: (
                                    <svg className="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                        <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                                        <circle cx="9" cy="7" r="4" />
                                        <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
                                        <path d="M16 3.13a4 4 0 0 1 0 7.75" />
                                    </svg>
                                ),
                            },
                            {
                                borderTop: 'border-t-[#0284C7] hover:border-[#0284C7]/40 hover:shadow-[0_20px_36px_-10px_rgba(2,132,199,0.16)]',
                                topGlow: 'radial-gradient(circle at 50% 0%, rgba(2, 132, 199, 0.08), transparent 65%)',
                                iconBg: 'bg-gradient-to-br from-[#0EA5E9] to-[#0284C7] text-white ring-[#E0F2FE] shadow-md shadow-[#0284C7]/25',
                                dividerBg: 'bg-[#0284C7]/25',
                                titleColor: 'group-hover:text-[#0369A1]',
                                title: 'Become a Future Mentor',
                                desc: "As you grow, you'll have the opportunity to mentor others and multiply the impact of Christ's love in your community.",
                                icon: (
                                    <svg className="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                        <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                                    </svg>
                                ),
                            },
                        ].map((item) => (
                            <div
                                key={item.title}
                                className={`group relative overflow-hidden bg-white rounded-2xl border border-[#E2E8E5] border-t-[4px] ${item.borderTop} p-7 sm:p-8 flex flex-col items-center text-center gap-5 shadow-[0_4px_20px_-4px_rgba(15,23,42,0.06)] hover:-translate-y-1 transition-all duration-300`}
                                style={{ backgroundImage: item.topGlow }}
                            >
                                <div className={`w-14 h-14 rounded-2xl ring-4 ${item.iconBg} flex items-center justify-center transition-transform duration-300 group-hover:scale-105`}>
                                    {item.icon}
                                </div>
                                <div>
                                    <h3 className={`font-extrabold text-[#181F26] text-lg tracking-tight transition-colors ${item.titleColor}`}>
                                        {item.title}
                                    </h3>
                                    <div className={`w-10 h-0.5 rounded-full mx-auto my-2.5 ${item.dividerBg}`} aria-hidden="true" />
                                    <p className="text-[13px] sm:text-sm text-[#64748B] leading-relaxed max-w-[30ch] mx-auto">
                                        {item.desc}
                                    </p>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* ── Bottom CTA ─────────────────────────────────── */}
            <section className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 py-10 sm:py-16">
                <div
                    className="rounded-2xl sm:rounded-3xl border border-[#2A323D] px-5 py-8 sm:px-12 sm:py-14 text-center relative overflow-hidden"
                    style={{
                        background:
                            'radial-gradient(circle at 12% 20%, rgba(2, 132, 199, 0.35) 0%, transparent 48%), radial-gradient(circle at 88% 80%, rgba(217, 119, 6, 0.16) 0%, transparent 45%), #181F26',
                    }}
                >
                    <p className="text-xs font-bold text-[#38BDF8] uppercase tracking-[0.08em] mb-2">
                        Connect2Souls Portal
                    </p>
                    <h2 className="text-xl sm:text-3xl font-extrabold text-white tracking-tight">
                        Start your discipleship journey today.
                    </h2>
                    <p className="text-[13px] sm:text-sm text-[#9BA7B4] mt-2 sm:mt-2.5 mb-6 sm:mb-7 max-w-lg mx-auto leading-relaxed">
                        Sign in to your Connect2Souls account to track your group, devotionals, and community updates.
                    </p>
                    <div className="flex justify-center">
                        <Link
                            href="/login"
                            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-[#0284C7] hover:bg-[#0369A1] text-white font-semibold px-8 h-11 rounded-full text-sm transition-colors shadow-lg"
                        >
                            <span>Go to Login</span>
                            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                                <path d="M5 12h14" />
                                <path d="m12 5 7 7-7 7" />
                            </svg>
                        </Link>
                    </div>
                </div>
            </section>

            {/* Footer */}
            <footer className="mt-auto border-t border-[#E2E8E5] text-[#64748B] text-center py-6 px-4 text-xs">
                <p>© {new Date().getFullYear()} Church of God Dasmariñas. All rights reserved.</p>
            </footer>
        </div>
    );
}
