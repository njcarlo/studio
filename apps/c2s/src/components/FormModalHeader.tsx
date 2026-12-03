'use client';

import type { ReactNode } from 'react';

interface FormModalHeaderProps {
    title: ReactNode;
    subtitle?: ReactNode;
    icon?: ReactNode;
    onClose?: () => void;
    closeDisabled?: boolean;
    closeAriaLabel?: string;
}

/**
 * Shared flush ocean-blue header band for C2S dashboard form modals.
 * Matches the Bring C2S in My Home header palette across light and dark modes.
 */
export default function FormModalHeader({
    title,
    subtitle,
    icon,
    onClose,
    closeDisabled = false,
    closeAriaLabel = 'Close',
}: FormModalHeaderProps) {
    return (
        <div className="w-full m-0 border-0 bg-gradient-to-r from-[#0284C7] via-[#0369A1] to-[#075985] px-5 sm:px-6 py-4 flex items-center justify-between gap-3 shrink-0">
            <div className="flex items-center gap-3.5 min-w-0">
                <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-white/15 border border-white/20 flex items-center justify-center shrink-0 text-white">
                    {icon ?? (
                        <svg className="w-4 h-4 sm:w-5 sm:h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                            <path d="M12 20h9" />
                            <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4Z" />
                        </svg>
                    )}
                </div>
                <div className="min-w-0">
                    <h2 className="text-base sm:text-lg font-extrabold text-white leading-tight">
                        {title}
                    </h2>
                    {subtitle && (
                        <p className="text-xs text-white/85 mt-0.5 leading-snug">
                            {subtitle}
                        </p>
                    )}
                </div>
            </div>
            {onClose && (
                <button
                    type="button"
                    onClick={onClose}
                    disabled={closeDisabled}
                    className="w-8 h-8 rounded-full p-0 bg-white/15 hover:bg-white/25 text-white/90 hover:text-white inline-flex items-center justify-center transition-colors cursor-pointer shrink-0 disabled:opacity-45 disabled:cursor-not-allowed"
                    aria-label={closeAriaLabel}
                >
                    <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M18 6 6 18" />
                        <path d="m6 6 12 12" />
                    </svg>
                </button>
            )}
        </div>
    );
}
