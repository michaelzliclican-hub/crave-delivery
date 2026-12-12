import { useState } from 'react';
import { X, Check } from 'lucide-react';
import type { MenuItem, SelectedAddon } from '../types';
import { formatPHP } from '../lib/api';

interface Props {
  item: MenuItem;
  onClose: () => void;
  onConfirm: (addons: SelectedAddon[], optionIds: string[], quantity: number) => void;
}

export function CustomizationModal({ item, onClose, onConfirm }: Props) {
  const [selectedByGroup, setSelectedByGroup] = useState<Record<string, string[]>>(() => {
    const init: Record<string, string[]> = {};
    for (const g of item.customizationGroups) {
      if (g.required && g.options.length > 0) {
        init[g.id] = [g.options[0].id];
      } else {
        init[g.id] = [];
      }
    }
    return init;
  });

  const [quantity, setQuantity] = useState(1);

  const toggleOption = (groupId: string, optionId: string, maxSelect: number) => {
    setSelectedByGroup((prev) => {
      const current = prev[groupId] || [];
      if (maxSelect === 1) {
        return { ...prev, [groupId]: [optionId] };
      }
      if (current.includes(optionId)) {
        return { ...prev, [groupId]: current.filter((id) => id !== optionId) };
      }
      if (current.length >= maxSelect) {
        return { ...prev, [groupId]: [...current.slice(1), optionId] };
      }
      return { ...prev, [groupId]: [...current, optionId] };
    });
  };

  const selectedAddons: SelectedAddon[] = [];
  const optionIds: string[] = [];

  for (const g of item.customizationGroups) {
    const picks = selectedByGroup[g.id] || [];
    for (const optId of picks) {
      const opt = g.options.find((o) => o.id === optId);
      if (opt) {
        selectedAddons.push({
          groupId: g.id,
          groupName: g.name,
          optionId: opt.id,
          optionName: opt.name,
          priceDelta: opt.priceDelta,
        });
        optionIds.push(`${g.id}:${opt.id}`);
      }
    }
  }

  const addonTotal = selectedAddons.reduce((s, a) => s + a.priceDelta, 0);
  const finalPrice = (item.price + addonTotal) * quantity;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-black/50 backdrop-blur-[2px]" onClick={onClose} />
      <div className="relative bg-white rounded-2xl max-w-lg w-full max-h-[88vh] flex flex-col shadow-2xl overflow-hidden z-10">
        {/* Header */}
        <div className="p-5 border-b border-gray-200 flex items-start justify-between gap-4">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-[#E23744]">
              Customize Dish
            </span>
            <h3 className="font-display font-bold text-xl text-[#1C1C1C] mt-0.5">{item.name}</h3>
            <p className="text-xs text-gray-500 mt-1">{item.description}</p>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg hover:bg-gray-100 text-gray-500 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Groups */}
        <div className="flex-1 overflow-y-auto p-5 space-y-6">
          {item.customizationGroups.map((group) => {
            const picks = selectedByGroup[group.id] || [];
            return (
              <div key={group.id}>
                <div className="flex items-center justify-between mb-2.5">
                  <h4 className="font-semibold text-sm text-[#1C1C1C]">{group.name}</h4>
                  <span
                    className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                      group.required
                        ? 'bg-red-50 text-[#E23744]'
                        : 'bg-gray-100 text-gray-600'
                    }`}
                  >
                    {group.required
                      ? 'Required'
                      : `Optional · up to ${group.maxSelect}`}
                  </span>
                </div>
                <div className="space-y-2">
                  {group.options.map((opt) => {
                    const checked = picks.includes(opt.id);
                    return (
                      <button
                        type="button"
                        key={opt.id}
                        onClick={() => toggleOption(group.id, opt.id, group.maxSelect)}
                        className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                          checked
                            ? 'border-[#E23744] bg-[#E23744]/5'
                            : 'border-gray-200 hover:border-gray-300'
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <span
                            className={`w-4 h-4 flex items-center justify-center border ${
                              group.maxSelect === 1 ? 'rounded-full' : 'rounded'
                            } ${
                              checked
                                ? 'bg-[#E23744] border-[#E23744] text-white'
                                : 'border-gray-300'
                            }`}
                          >
                            {checked && <Check className="w-3 h-3" />}
                          </span>
                          <span className="text-sm font-medium text-[#1C1C1C]">{opt.name}</span>
                        </div>
                        <span className="text-sm font-medium text-gray-600 tabular-nums">
                          {opt.priceDelta > 0 ? `+${formatPHP(opt.priceDelta)}` : 'Included'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-gray-200 bg-gray-50 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 bg-white border border-gray-200 rounded-xl px-2 py-1.5">
            <button
              type="button"
              onClick={() => setQuantity((q) => Math.max(1, q - 1))}
              className="w-7 h-7 rounded-lg hover:bg-gray-100 font-bold text-gray-700 cursor-pointer"
            >
              -
            </button>
            <span className="font-bold text-sm w-5 text-center tabular-nums">{quantity}</span>
            <button
              type="button"
              onClick={() => setQuantity((q) => q + 1)}
              className="w-7 h-7 rounded-lg hover:bg-gray-100 font-bold text-gray-700 cursor-pointer"
            >
              +
            </button>
          </div>

          <button
            type="button"
            onClick={() => onConfirm(selectedAddons, optionIds, quantity)}
            className="flex-1 py-3 px-4 rounded-xl bg-[#E23744] hover:bg-[#CB202D] text-white font-semibold text-sm transition-colors cursor-pointer tabular-nums"
          >
            Add to Cart · {formatPHP(finalPrice)}
          </button>
        </div>
      </div>
    </div>
  );
}
