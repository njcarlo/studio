'use client';

import type { ReactNode } from 'react';

export interface SideDrawerHeaderProps {
    title: ReactNode;
    subtitle?: ReactNode;
    leading?: ReactNode;
    badge?: ReactNode;
    onClose: () => void;
    closeAriaLabel?: string;
}

/**
 * Shared flush pine-teal gradient header for right-side slide-over drawers,
 * matching the modal header system across light and dark mode.
 */
export default function SideDrawerHeader({
    title,
    subtitle,
    leading,
    badge,
    onClose,
    closeAriaLabel = 'Close drawer',
}: SideDrawerHeaderProps) {
    return (
        <div className="relative overflow-hidden bg-gradient-to-r from-[#0284C7] via-[#0369A1] to-[#075985] px-6 py-5 text-white shrink-0">
            <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0"
                style={{
                    background:
                        'radial-gradient(circle at 85% 0%, rgba(255, 255, 255, 0.14) 0%, transparent 58%)',
                }}
            />
            <div className="relative flex items-start justify-between gap-3">
                <div className="flex items-center gap-3.5 min-w-0">
                    {leading && <div className="shrink-0">{leading}</div>}
                    <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                            <h2 className="text-lg font-bold text-white leading-snug tracking-tight truncate">
                                {title}
                            </h2>
                            {badge}
                        </div>
                        {subtitle && (
                            <div className="text-xs text-white/80 mt-0.5 leading-snug truncate">
                                {subtitle}
                            </div>
                        )}
                    </div>
                </div>
                <button
                    type="button"
                    aria-label={closeAriaLabel}
                    onClick={onClose}
                    className="w-8 h-8 rounded-full p-0 bg-white/14 hover:bg-white/24 border border-white/20 text-white flex items-center justify-center transition-colors shrink-0 cursor-pointer mt-0.5"
                >
                    <svg
                        width="16"
                        height="16"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                    >
                        <line x1="18" y1="6" x2="6" y2="18" />
                        <line x1="6" y1="6" x2="18" y2="18" />
                    </svg>
                </button>
            </div>
        </div>
    );
}
