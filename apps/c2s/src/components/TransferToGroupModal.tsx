'use client';

import CustomSelect from '@/components/CustomSelect';
import ConfirmModal from '@/components/ConfirmModal';
import FormModalHeader from '@/components/FormModalHeader';
import { useState } from 'react';
import { C2S_GROUPS } from '@/lib/data';

interface Props {
    menteeName: string;
    menteeGender: string;
    onClose: () => void;
    onConfirm: () => void;
}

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

export default function TransferToGroupModal({ menteeName, menteeGender, onClose, onConfirm }: Props) {
    const [step, setStep]         = useState<1 | 2>(1);
    const [selectedGroup, setSelectedGroup] = useState('');

    const groupNames = C2S_GROUPS.map(g => g.name);
    const pronoun    = menteeGender === 'Male' ? 'He' : 'She';

    if (step === 1) {
        return (
            <ConfirmModal
                open
                variant="default"
                icon="check"
                title="Transfer to a Group?"
                description={
                    <>
                        Add <strong className="font-semibold text-[#181F26] dark:text-[#E6EDF3]">{menteeName}</strong> to an existing group?{' '}
                        {pronoun} will be added to the group and mentoring will continue under the group mentor.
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

                    {/* ── Step 2: Select Group ── */}
                    {step === 2 && (
                        <>
                            <FormModalHeader
                                title="Select Group"
                                subtitle="Choose the group where the mentee will be added."
                                onClose={onClose}
                            />
                            <div className="overflow-y-auto flex-1 min-h-0 bg-white dark:bg-[#1A2026] p-5 sm:p-6 flex flex-col gap-5">
                                <Sel placeholder="Select Group" options={groupNames} value={selectedGroup} onChange={setSelectedGroup} />
                            </div>
                            <div className="shrink-0 bg-white dark:bg-[#1A2026] border-t border-[#E2E8E5] dark:border-[#2A323D] px-5 sm:px-6 py-3.5 flex items-center justify-between">
                                <button type="button" onClick={() => setStep(1)}
                                    className="px-[1.375rem] py-[0.625rem] text-sm font-bold text-[#181F26] dark:text-[#E6EDF3] bg-white dark:bg-[#1A2026] border border-[#E2E8E5] dark:border-[#2A323D] rounded-xl hover:bg-gray-50 dark:hover:bg-[#222933] focus:outline-none focus:ring-4 focus:ring-[#0284C7]/25 transition-colors cursor-pointer">
                                    Cancel
                                </button>
                                <button
                                    type="button"
                                    onClick={() => { if (selectedGroup) { onConfirm(); onClose(); } }}
                                    disabled={!selectedGroup}
                                    className="px-[1.375rem] py-[0.625rem] text-sm font-bold text-white rounded-xl bg-[#0284C7] hover:bg-[#0369A1] focus:outline-none focus:ring-4 focus:ring-[#0284C7]/25 transition-all cursor-pointer disabled:bg-[#0284C7] disabled:opacity-45 disabled:cursor-not-allowed">
                                    Add
                                </button>
                            </div>
                        </>
                    )}
                </div>
            </div>
        </>
    );
}
