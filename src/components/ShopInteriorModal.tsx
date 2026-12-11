import React from 'react';
import { ShoppingBag, Star, Store, X } from 'lucide-react';
import { ShopDefinition } from '../data/gameData';

interface ShopInteriorModalProps {
  shop: ShopDefinition | null;
  score: number;
  onClose: () => void;
  onBuyItem: (shopId: string, itemId: string) => void;
}

export const ShopInteriorModal: React.FC<ShopInteriorModalProps> = ({
  shop,
  score,
  onClose,
  onBuyItem,
}) => {
  if (!shop) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75">
      <div className="w-full max-w-xl rounded-2xl bg-slate-900 border border-white/15 overflow-hidden shadow-2xl">
        {/* Shop Header Banner */}
        <div
          className="px-6 py-5 border-b border-white/15 flex items-center justify-between gap-4"
          style={{ background: `linear-gradient(135deg, ${shop.color}, #0f172a)` }}
        >
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-slate-950/70 border border-white/20 flex items-center justify-center text-white shrink-0">
              <Store className="w-6 h-6" />
            </div>
            <div>
              <div className="text-xs font-bold text-amber-200">{shop.activityAr}</div>
              <h2 className="font-display text-xl font-black text-white">{shop.nameAr}</h2>
              <p className="text-xs text-slate-200/90 mt-0.5">{shop.subtitleAr}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl bg-slate-950/70 hover:bg-slate-950 text-white cursor-pointer shrink-0"
            aria-label="خروج من المحل"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Balance Strip */}
        <div className="px-6 py-3 bg-slate-950/80 border-b border-white/10 flex items-center justify-between text-xs sm:text-sm">
          <span className="text-slate-300 font-bold">اختر ما تريد شراءه أو تشغيله داخل المحل:</span>
          <div className="flex items-center gap-1.5 text-amber-400 font-mono-num font-black">
            <Star className="w-4 h-4 fill-amber-400" />
            <span>رصيدك: {score} نقطة</span>
          </div>
        </div>

        {/* Purchasable Items & Activities */}
        <div className="p-5 space-y-3 max-h-[60vh] overflow-y-auto">
          {shop.items.map((item) => {
            const affordable = score >= item.price;
            return (
              <div
                key={item.id}
                className="flex items-center justify-between gap-4 p-3.5 rounded-xl bg-slate-950/80 border border-white/10 hover:border-amber-400/50 transition-colors"
              >
                <div className="text-right">
                  <div className="font-display font-bold text-white text-sm sm:text-base">
                    {item.nameAr}
                  </div>
                  <div className="text-xs text-slate-400 mt-0.5">{item.descAr}</div>
                </div>

                <button
                  type="button"
                  disabled={!affordable}
                  onClick={() => {
                    onBuyItem(shop.id, item.id);
                    onClose();
                  }}
                  className={`flex items-center gap-1.5 px-4 py-2 rounded-xl font-display font-bold text-xs sm:text-sm transition-colors whitespace-nowrap shrink-0 ${
                    affordable
                      ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 cursor-pointer'
                      : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                  }`}
                >
                  <ShoppingBag className="w-4 h-4" />
                  <span>{item.price === 0 ? 'مجاني' : `${item.price} نقطة`}</span>
                </button>
              </div>
            );
          })}
        </div>

        <div className="px-5 py-3 bg-slate-950/70 border-t border-white/10 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs cursor-pointer"
          >
            الخروج إلى الشارع
          </button>
        </div>
      </div>
    </div>
  );
};
