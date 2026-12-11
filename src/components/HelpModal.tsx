import React from 'react';
import { X } from 'lucide-react';

interface HelpModalProps {
  open: boolean;
  onClose: () => void;
}

export const HelpModal: React.FC<HelpModalProps> = ({ open, onClose }) => {
  if (!open) return null;

  const controls = [
    ['W / A / S / D', 'المشي أو الطيران أو قيادة السيارة في المسارات'],
    ['سحب الماوس أو سحب الشاشة', 'توجيه الكاميرا والتصويب الذكي (Lock-On)'],
    ['Space مرتين أو V', 'التبديل بين الطيران العالي والمشي'],
    ['Space / C أثناء الطيران', 'الصعود للأعلى / الهبوط للأسفل'],
    ['كليك يسار أو J', 'إطلاق السلاح المختار (صواريخ موجّهة / برق / تجميد / جاذبية)'],
    ['كليك يمين أو B أو Q', 'رمي قنبلة نحو الهدف (نارية / EMP / عنقودية / ثقب أسود / عملاقة)'],
    ['كليك يسار / Space في السيارة', 'وظيفة السيارة (مدفع مياه المطافي / علاج إسعاف / قبض شرطة / بوق)'],
    ['G / H في السيارة', 'تشغيل أو إيقاف السارينة / بوق وهورن المطافي'],
    ['T / F', 'إطلاق ديناصور أو حيوان 3D / تفعيل القوة الخارقة'],
    ['E', 'ركوب أو النزول من أي سيارة، أو دخول المحل للشراء'],
    ['Shift', 'السرعة القصوى والتوربو'],
    ['على التابلت', 'استخدم الدواسات يميناً + عصا التوجيه يساراً + سحب الإصبع بالمنتصف للكاميرا'],
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80">
      <div className="w-full max-w-xl max-h-[88vh] overflow-y-auto custom-scroll rounded-2xl bg-slate-900 border border-white/15 p-6 shadow-2xl">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-display text-xl font-black text-white">دليل التحكم في المدينة HD</h2>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
            aria-label="إغلاق"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="divide-y divide-white/10">
          {controls.map(([key, desc]) => (
            <div key={key} className="flex items-center justify-between gap-4 py-2 text-xs sm:text-sm">
              <span className="text-slate-300">{desc}</span>
              <span className="font-mono-num text-[11px] font-bold text-amber-300 bg-slate-950 px-2.5 py-1 rounded-lg border border-white/10 whitespace-nowrap shrink-0">
                {key}
              </span>
            </div>
          ))}
        </div>

        <button
          type="button"
          onClick={onClose}
          className="mt-5 w-full py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-display font-bold text-sm cursor-pointer"
        >
          فهمت — العودة للعب
        </button>
      </div>
    </div>
  );
};
