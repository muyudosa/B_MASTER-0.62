
import React from 'react';
import { FillingType, ServingPlate, Upgrades } from '../types';
import { ICONS, FILLING_DETAILS } from '../constants';

interface ControlPanelProps {
    servingPlate: ServingPlate;
    upgrades: Upgrades;
    onCleanAllMolds: () => void;
}

const ControlPanel: React.FC<ControlPanelProps> = ({ servingPlate, upgrades, onCleanAllMolds }) => {
    const BungeoppangIcon = ICONS.BUNGEOPPANG;

    return (
        <div className="bg-amber-100 rounded-xl p-1.5 sm:p-2 flex items-center justify-between gap-2 border border-amber-300 shadow-sm">
            {/* Serving Plate */}
            <div className="flex flex-col items-start gap-0.5 flex-1 min-w-0">
                <h3 className="text-xs sm:text-sm font-black text-amber-900">준비된 붕어빵</h3>
                <div className="bg-white/80 w-full rounded-lg px-2 py-1 min-h-[30px] flex flex-wrap items-center gap-x-2 gap-y-0.5 border border-amber-200">
                    {Object.values(FillingType).map((filling) => {
                        const fillingType = filling as FillingType;
                        const Icon = ICONS[fillingType];
                        const details = FILLING_DETAILS[fillingType];
                        if (servingPlate[fillingType] === 0) return null; // 0개는 표시하지 않음 (공간 절약)
                        return (
                             <div key={fillingType} className={`flex items-center gap-1.5 text-xs sm:text-sm font-black ${details.textColor}`}>
                                <div className="w-5 h-5 sm:w-6 sm:h-6 text-amber-700"><BungeoppangIcon crustLevel={upgrades.BUNGEOPPANG_CRUST} decorationLevel={upgrades.BUNGEOPPANG_DECORATION} /></div>
                                <div className="w-5 h-5 sm:w-6 sm:h-6"><Icon /></div>
                                <span className="tabular-nums">x{servingPlate[fillingType]}</span>
                            </div>
                        );
                    })}
                    {Object.values(servingPlate).every(v => v === 0) && (
                        <span className="text-stone-400 text-sm font-bold py-1">준비된 빵이 없습니다.</span>
                    )}
                </div>
            </div>
            <div className="shrink-0 flex justify-center">
                <button
                    onClick={onCleanAllMolds}
                    className="px-2 sm:px-3 min-h-[44px] bg-slate-700 text-white text-xs sm:text-sm font-black rounded-lg active:scale-95 transition-all border-b-2 border-slate-900"
                >
                    ✨ 전체 청소
                </button>
            </div>
        </div>
    );
};

export default React.memo(ControlPanel);
