import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { Download, Smartphone, Monitor, Share, PlusSquare, X, CheckCircle2, ExternalLink, WifiOff } from 'lucide-react';
import { Language } from '../types';
import { usePWAInstall, useOnlineStatus } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  lang: Language;
  variant?: 'header' | 'hero' | 'footer';
  className?: string;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  lang,
  variant = 'header',
  className = '',
}) => {
  const isAr = lang === 'ar';
  const { isInstallable, isInstalled, isIOS, isAndroid, isInIframe, install } = usePWAInstall();
  const [showGuideModal, setShowGuideModal] = useState(false);
  const [justInstalled, setJustInstalled] = useState(false);

  if (isInstalled || justInstalled) {
    return null;
  }

  const handleQuickInstall = async () => {
    if (isInstallable) {
      const outcome = await install();
      if (outcome === 'accepted') {
        setJustInstalled(true);
        return;
      }
      if (outcome === 'dismissed') {
        return;
      }
    }
    setShowGuideModal(true);
  };

  const buttonLabel = isAr ? 'تحميل التطبيق' : 'Install App';

  const buttonStyles =
    variant === 'hero'
      ? 'inline-flex items-center justify-center gap-2 px-5 py-3.5 text-sm font-bold text-[#141211] dark:text-white bg-white dark:bg-[#1C1A18] border border-black/12 dark:border-white/15 hover:border-[#C82626] dark:hover:border-[#C82626] hover:text-[#C82626] transition-all rounded-xl shadow-2xs cursor-pointer whitespace-nowrap'
      : variant === 'footer'
      ? 'inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-bold text-white bg-[#C82626] hover:bg-[#a51e1e] rounded-lg transition-colors shadow-sm cursor-pointer whitespace-nowrap'
      : 'inline-flex items-center justify-center gap-1.5 h-9 px-2.5 sm:px-3 text-xs font-bold rounded-lg bg-[#141211] dark:bg-white text-white dark:text-[#141211] hover:bg-[#C82626] dark:hover:bg-[#C82626] dark:hover:text-white transition-all shadow-sm whitespace-nowrap shrink-0 cursor-pointer';

  const currentUrl = typeof window !== 'undefined' ? window.location.href : '/';

  return (
    <>
      <button
        type="button"
        onClick={handleQuickInstall}
        className={`${buttonStyles} ${className}`}
        title={
          isAr
            ? 'تحميل وتثبيت تطبيق استوديو KIN على الكمبيوتر أو الموبايل (أندرويد / آيفون)'
            : 'Quick install KIN Studio app on PC, Android, or iPhone'
        }
      >
        <Download className="w-3.5 h-3.5 shrink-0" />
        <span className={variant === 'header' ? 'hidden md:inline' : ''}>{buttonLabel}</span>
        {variant === 'header' && (
          <span className="md:hidden text-[11px]">{isAr ? 'تثبيت' : 'App'}</span>
        )}
      </button>

      {showGuideModal &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-fade-in"
            onClick={() => setShowGuideModal(false)}
          >
            <div
              className="relative w-full max-w-md bg-white dark:bg-[#1C1A18] text-[#141211] dark:text-white rounded-3xl border border-black/10 dark:border-white/15 shadow-2xl p-6 space-y-5"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between pb-3 border-b border-black/10 dark:border-white/10">
                <div className="flex items-center gap-2.5">
                  <img
                    src="/pwa-192x192.png"
                    alt="KIN Studio"
                    className="w-9 h-9 rounded-xl shadow-sm"
                  />
                  <div>
                    <h3 className="text-base font-extrabold font-brand">
                      {isAr ? 'تثبيت تطبيق استوديو KIN' : 'Install KIN Studio App'}
                    </h3>
                    <p className="text-[11px] text-neutral-500">
                      {isAr ? 'يعمل كتطبيق مستقل على جهازك' : 'Standalone app for fast access'}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowGuideModal(false)}
                  aria-label={isAr ? 'إغلاق' : 'Close'}
                  className="p-1.5 rounded-full text-neutral-400 hover:text-neutral-900 dark:hover:text-white hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {isInIframe && (
                <div className="p-3.5 rounded-2xl bg-[#C82626]/10 border border-[#C82626]/25 space-y-2.5">
                  <p className="text-xs font-bold text-[#C82626]">
                    {isAr
                      ? 'الموقع مفتوح حالياً داخل نافذة معاينة — للتثبيت بضغطة واحدة افتحه في المتصفح مباشرة:'
                      : 'Open in your main browser tab for direct 1-click install:'}
                  </p>
                  <a
                    href={currentUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-[#C82626] hover:bg-[#a51e1e] text-white text-xs font-bold shadow transition-colors"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>{isAr ? 'فتح الصفحة للتثبيت الفوري ↗' : 'Open for Direct Install ↗'}</span>
                  </a>
                </div>
              )}

              {isIOS ? (
                <div className="space-y-3 text-xs leading-relaxed">
                  <div className="flex items-start gap-3 p-3 rounded-xl bg-neutral-50 dark:bg-neutral-900 border border-black/8 dark:border-white/10">
                    <Share className="w-5 h-5 text-[#C82626] shrink-0 mt-0.5" />
                    <div>
                      <p className="font-bold">{isAr ? '1. اضغط على زر المشاركة (Share)' : '1. Tap Share in Safari'}</p>
                      <p className="text-neutral-500 mt-0.5">
                        {isAr
                          ? 'الأيقونة المربعة بسهم لأعلى في شريط متصفح Safari.'
                          : 'The square icon with an upward arrow in Safari toolbar.'}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3 p-3 rounded-xl bg-neutral-50 dark:bg-neutral-900 border border-black/8 dark:border-white/10">
                    <PlusSquare className="w-5 h-5 text-[#C82626] shrink-0 mt-0.5" />
                    <div>
                      <p className="font-bold">
                        {isAr ? '2. اختر "إضافة إلى الشاشة الرئيسية"' : '2. Tap "Add to Home Screen"'}
                      </p>
                      <p className="text-neutral-500 mt-0.5">
                        {isAr
                          ? 'سيتم تثبيت تطبيق KIN Studio فوراً على الآيفون أو الآيباد.'
                          : 'KIN Studio will appear right on your iPhone home screen.'}
                      </p>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="space-y-3 text-xs leading-relaxed">
                  <div className="flex items-start gap-3 p-3 rounded-xl bg-neutral-50 dark:bg-neutral-900 border border-black/8 dark:border-white/10">
                    {isAndroid ? (
                      <Smartphone className="w-5 h-5 text-[#C82626] shrink-0 mt-0.5" />
                    ) : (
                      <Monitor className="w-5 h-5 text-[#C82626] shrink-0 mt-0.5" />
                    )}
                    <div>
                      <p className="font-bold">
                        {isAndroid
                          ? isAr
                            ? 'تثبيت فوري على أندرويد (Chrome):'
                            : 'Install on Android (Chrome):'
                          : isAr
                          ? 'تثبيت سريع على الكمبيوتر (Chrome / Edge):'
                          : 'Install on Desktop (Chrome / Edge):'}
                      </p>
                      <p className="text-neutral-500 mt-1">
                        {isAndroid
                          ? isAr
                            ? 'اضغط على أيقونة القائمة (⋮) بالأعلى ثم اختر "تثبيت التطبيق" أو "Install app".'
                            : 'Tap the browser menu (⋮) and select "Install app".'
                          : isAr
                          ? 'اضغط على أيقونة التثبيت (⊕) في شريط العنوان أعلى المتصفح لإضافة KIN Studio كتطبيق سطح مكتب.'
                          : 'Click the install icon (⊕) in the address bar to install KIN Studio on your desktop.'}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold px-1">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>
                      {isAr
                        ? 'يدعم التثبيت على Windows و Mac و Android و iPhone.'
                        : 'Supports Windows, Mac, Android & iPhone.'}
                    </span>
                  </div>
                </div>
              )}

              <button
                type="button"
                onClick={() => setShowGuideModal(false)}
                className="w-full py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700 text-xs font-bold cursor-pointer transition-colors"
              >
                {isAr ? 'تم / إغلاق' : 'Close'}
              </button>
            </div>
          </div>,
          document.body
        )}
    </>
  );
};

export const OfflineIndicator: React.FC<{ lang?: Language }> = ({ lang = 'ar' }) => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div className="fixed bottom-4 start-4 z-50 flex items-center gap-2 rounded-xl bg-amber-600 px-3.5 py-2 text-xs font-bold text-white shadow-lg print:hidden">
      <WifiOff className="w-3.5 h-3.5 shrink-0" />
      <span>
        {lang === 'ar'
          ? 'وضع عدم الاتصال — يتم عرض البيانات المحفوظة'
          : 'Offline Mode — Cached data is being used'}
      </span>
    </div>
  );
};
