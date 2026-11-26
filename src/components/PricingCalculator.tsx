import React, { useState, useEffect } from 'react';
import { PODCAST_PACKAGES, REELS_PACKAGES, COMPANY_INFO } from '../data/content';
import { Language, PricingPackage, PromotionItem, PackageCMSItem, ServiceCategory } from '../types';
import { Check, Star, Calculator, Image as ImageIcon, MessageCircle, Sparkles, Tag, RotateCcw, X } from 'lucide-react';
import { subscribePackagesCMS, subscribePromotions, isPromotionActive } from '../services/pricingCmsService';

interface PricingCalculatorProps {
  lang: Language;
  activeCategory: 'podcasts' | 'reels';
  onCategoryChange: (category: 'podcasts' | 'reels') => void;
  onOpenBooking: (pkgId: string, customAddons?: string[], calculatedTotal?: number) => void;
  onViewPoster: (type: 'podcasts' | 'reels') => void;
  claimedPromoId?: string | null;
  onClaimPromo?: (promoId: string | null) => void;
}

export const PricingCalculator: React.FC<PricingCalculatorProps> = ({
  lang,
  activeCategory,
  onCategoryChange,
  onOpenBooking,
  onViewPoster,
  claimedPromoId: controlledClaimedPromoId,
  onClaimPromo,
}) => {
  const isAr = lang === 'ar';

  // Calculator state — starts unselected so no fixed total appears until client selects a package
  const [selectedPackageId, setSelectedPackageId] = useState<string>('');
  const [extraGuests, setExtraGuests] = useState<number>(0);
  const [extraHours, setExtraHours] = useState<number>(0);
  const [includeOutdoorShoot, setIncludeOutdoorShoot] = useState<boolean>(false);
  const [requestCustomSet, setRequestCustomSet] = useState<boolean>(false);

  // Local fallback if parent does not control claimedPromoId
  const [localClaimedPromoId, setLocalClaimedPromoId] = useState<string | null>(null);
  const activeClaimedPromoId =
    controlledClaimedPromoId !== undefined ? controlledClaimedPromoId : localClaimedPromoId;

  const setClaimedPromo = (id: string | null) => {
    if (onClaimPromo) {
      onClaimPromo(id);
    } else {
      setLocalClaimedPromoId(id);
    }
  };

  // Dynamic pricing from CMS and active promotions
  const [cmsPackages, setCmsPackages] = useState<PackageCMSItem[]>([]);
  const [activePromos, setActivePromos] = useState<PromotionItem[]>([]);

  useEffect(() => {
    const unsubPkg = subscribePackagesCMS((packages) => {
      setCmsPackages(packages || []);
    });

    const unsubPromo = subscribePromotions((promos) => {
      const live = promos.filter(isPromotionActive);
      setActivePromos(live);
    });

    return () => {
      unsubPkg();
      unsubPromo();
    };
  }, []);

  // Only apply a promo if the client explicitly clicked/claimed it
  const claimedPromo = activePromos.find((p) => p.id === activeClaimedPromoId) || null;

  const getPromoForCategory = (category: ServiceCategory): PromotionItem | null => {
    if (!claimedPromo || claimedPromo.discountPercent <= 0) return null;
    if (!claimedPromo.applicableCategory || claimedPromo.applicableCategory === 'all') {
      return claimedPromo;
    }
    return claimedPromo.applicableCategory === category ? claimedPromo : null;
  };

  // Check if admin explicitly assigned a Best Offer (isPopular) in CMS for a category
  const hasCmsFeaturedForCategory = (category: ServiceCategory): boolean =>
    cmsPackages.some((c) => c.category === category && c.isPopular === true);

  // Merge base package with CMS overrides & ONLY client-claimed promo discount
  const enrichPackage = (basePkg: PricingPackage): PricingPackage => {
    const cmsMatch = cmsPackages.find((p) => p.id === basePkg.id);
    let price = cmsMatch ? cmsMatch.priceEGP : basePkg.price;
    let originalPrice: number | undefined = cmsMatch?.originalPriceEGP || basePkg.originalPrice;

    const appliedPromo = getPromoForCategory(basePkg.category);
    if (appliedPromo) {
      originalPrice = price;
      price = Math.round(price * (1 - appliedPromo.discountPercent / 100));
    }

    const catHasCmsFeatured = hasCmsFeaturedForCategory(basePkg.category);
    const isFeatured =
      typeof cmsMatch?.isPopular === 'boolean'
        ? cmsMatch.isPopular
        : catHasCmsFeatured
        ? false
        : !!basePkg.recommended;

    const resolvedName = cmsMatch ? (isAr ? cmsMatch.nameAr : cmsMatch.nameEn || cmsMatch.nameAr) : basePkg.name;
    const resolvedUnitAr = cmsMatch?.periodAr || basePkg.unitAr;
    const resolvedUnitEn = cmsMatch?.periodEn || cmsMatch?.periodAr || basePkg.unitEn;
    const resolvedDeliverablesAr = cmsMatch?.deliverablesAr || basePkg.deliverablesAr;
    const resolvedDeliverablesEn = cmsMatch?.deliverablesEn || cmsMatch?.deliverablesAr || basePkg.deliverablesEn;
    const resolvedFeaturesAr =
      cmsMatch?.featuresAr && cmsMatch.featuresAr.length > 0 ? cmsMatch.featuresAr : basePkg.featuresAr;
    const resolvedFeaturesEn =
      cmsMatch?.featuresEn && cmsMatch.featuresEn.length > 0
        ? cmsMatch.featuresEn
        : cmsMatch?.featuresAr && cmsMatch.featuresAr.length > 0
        ? cmsMatch.featuresAr
        : basePkg.featuresEn;

    return {
      ...basePkg,
      name: resolvedName,
      unitAr: resolvedUnitAr,
      unitEn: resolvedUnitEn,
      duration: (cmsMatch ? (isAr ? cmsMatch.periodAr : cmsMatch.periodEn) : null) || basePkg.duration,
      highlight: (cmsMatch ? (isAr ? cmsMatch.highlightAr : cmsMatch.highlightEn) : null) || basePkg.highlight,
      highlightAr: cmsMatch?.highlightAr || basePkg.highlightAr,
      highlightEn: cmsMatch?.highlightEn || cmsMatch?.highlightAr || basePkg.highlightEn,
      deliverables: resolvedDeliverablesAr,
      deliverablesAr: resolvedDeliverablesAr,
      deliverablesEn: resolvedDeliverablesEn,
      features: resolvedFeaturesAr,
      featuresAr: resolvedFeaturesAr,
      featuresEn: resolvedFeaturesEn,
      isPopular: isFeatured,
      recommended: isFeatured,
      price,
      originalPrice,
      activePromoDiscount: appliedPromo?.discountPercent,
      isCustomPrice: !!cmsMatch || !!appliedPromo,
    };
  };

  const isPkgActive = (pkg: PricingPackage): boolean => {
    const cms = cmsPackages.find((c) => c.id === pkg.id);
    return cms ? cms.isActive !== false : true;
  };

  // Convert any custom CMS packages into PricingPackage shape
  const customCmsPackages: PricingPackage[] = cmsPackages
    .filter(
      (c) =>
        c.isActive !== false &&
        !PODCAST_PACKAGES.some((p) => p.id === c.id) &&
        !REELS_PACKAGES.some((p) => p.id === c.id)
    )
    .map((c) =>
      enrichPackage({
        id: c.id,
        category: c.category,
        name: isAr ? c.nameAr : c.nameEn || c.nameAr,
        price: c.priceEGP,
        period: (isAr ? c.periodAr : c.periodEn) || 'جلسة استوديو',
        unitAr: c.periodAr || 'ج.م',
        unitEn: c.periodEn || c.periodAr || 'EGP',
        duration: (isAr ? c.periodAr : c.periodEn) || 'جلسة استوديو',
        originalPrice: c.originalPriceEGP,
        highlight: (isAr ? c.highlightAr : c.highlightEn) || undefined,
        highlightAr: c.highlightAr,
        highlightEn: c.highlightEn,
        deliverables: (isAr ? c.deliverablesAr : c.deliverablesEn) || '',
        deliverablesAr: c.deliverablesAr || '',
        deliverablesEn: c.deliverablesEn || c.deliverablesAr || '',
        features: c.featuresAr || [],
        featuresAr: c.featuresAr || [],
        featuresEn: c.featuresEn || c.featuresAr || [],
        isPopular: !!c.isPopular,
        recommended: !!c.isPopular,
      })
    );

  const baseList = activeCategory === 'podcasts' ? PODCAST_PACKAGES : REELS_PACKAGES;
  const currentPackages = [
    ...baseList.filter(isPkgActive).map(enrichPackage),
    ...customCmsPackages.filter((p) => p.category === activeCategory),
  ];

  const allPackages = [
    ...PODCAST_PACKAGES.filter(isPkgActive).map(enrichPackage),
    ...REELS_PACKAGES.filter(isPkgActive).map(enrichPackage),
    ...customCmsPackages,
  ];

  // No automatic fallback package — must stay null until client selects one
  const currentSelectedPkg = allPackages.find((p) => p.id === selectedPackageId) || null;
  const selectedPkgPromo = currentSelectedPkg ? getPromoForCategory(currentSelectedPkg.category) : null;

  // Calculate live total price only when a package is selected
  const addonsCost = currentSelectedPkg
    ? currentSelectedPkg.category === 'podcasts'
      ? extraGuests * 3500
      : (includeOutdoorShoot ? 4000 : 0) + extraHours * 1000
    : 0;

  const currentTotal = currentSelectedPkg ? currentSelectedPkg.price + addonsCost : null;

  const handleSelectPackageInCalculator = (pkgId: string) => {
    setSelectedPackageId(pkgId);
    // Reset category-incompatible addons cleanly
    const target = allPackages.find((p) => p.id === pkgId);
    if (target?.category === 'podcasts') {
      setExtraHours(0);
      setIncludeOutdoorShoot(false);
    } else if (target?.category === 'reels') {
      setExtraGuests(0);
    }
  };

  const handleResetCalculator = () => {
    setSelectedPackageId('');
    setExtraGuests(0);
    setExtraHours(0);
    setIncludeOutdoorShoot(false);
    setRequestCustomSet(false);
  };

  const generateWhatsAppUrl = (pkg: PricingPackage, isCustom = false) => {
    let text = '';
    const pkgPromo = getPromoForCategory(pkg.category);
    const promoCodeNotice = pkgPromo
      ? isAr
        ? ` (العرض المطبق: ${pkgPromo.titleAr} - خصم ${pkgPromo.discountPercent}%${pkgPromo.code ? ` | كود: ${pkgPromo.code}` : ''})`
        : ` (Offer Applied: ${pkgPromo.titleEn || pkgPromo.titleAr} - ${pkgPromo.discountPercent}% OFF${pkgPromo.code ? ` | Code: ${pkgPromo.code}` : ''})`
      : '';

    const totalVal = isCustom && currentTotal !== null ? currentTotal : pkg.price;

    if (isCustom) {
      text =
        isAr
          ? `مرحباً KIN Media Production، أود حجز الباقة التالية:\n- الباقة: ${pkg.name} (${pkg.category === 'podcasts' ? 'بودكاست ولقاءات' : 'ريلز شهرية'})\n` +
            (extraGuests > 0 ? `- ضيوف إضافيين: ${extraGuests} (+${extraGuests * 3500} ج)\n` : '') +
            (includeOutdoorShoot ? `- تصوير خارجي: نعم (+4000 ج)\n` : '') +
            (extraHours > 0 ? `- ساعات إضافية: ${extraHours} (+${extraHours * 1000} ج)\n` : '') +
            (requestCustomSet ? `- طلب ديكور مخصص أو خلفية AI: نعم\n` : '') +
            `- الإجمالي التقديري: ${totalVal.toLocaleString()} ج.م${promoCodeNotice}\nأرجو إفادتي بأقرب المواعيد المتاحة في استوديو الكوربة.`
          : `Hello KIN Media Production, I would like to book the following configuration:\n- Package: ${pkg.name} (${pkg.category})\n` +
            (extraGuests > 0 ? `- Extra Guests: ${extraGuests} (+${extraGuests * 3500} EGP)\n` : '') +
            (includeOutdoorShoot ? `- Outdoor Shoot: Yes (+4000 EGP)\n` : '') +
            (extraHours > 0 ? `- Extra Hours: ${extraHours} (+${extraHours * 1000} EGP)\n` : '') +
            (requestCustomSet ? `- Custom Set / AI Backdrop: Yes\n` : '') +
            `- Total Estimated: ${totalVal.toLocaleString()} EGP${promoCodeNotice}\nPlease let me know available recording slots in Korba studio.`;
    } else {
      text =
        isAr
          ? `مرحباً استوديو KIN، أود حجز باقة "${pkg.name}" (${pkg.category === 'podcasts' ? 'بودكاست ولقاءات' : 'ريلز شهرية'}) بسعر ${pkg.price.toLocaleString()} ج.م${promoCodeNotice}. أرجو تأكيد المواعيد المتاحة.`
          : `Hello KIN Studio, I want to book the "${pkg.name}" package (${pkg.category}) for ${pkg.price.toLocaleString()} EGP${promoCodeNotice}. Please confirm available slots.`;
    }
    return `https://wa.me/${COMPANY_INFO.whatsappNumbers[0]}?text=${encodeURIComponent(text)}`;
  };

  return (
    <section
      id="pricing"
      className="pt-12 pb-20 lg:pt-14 lg:pb-24 bg-white dark:bg-[#141211] border-b border-black/8 dark:border-white/10 scroll-mt-24 transition-colors duration-300"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
          <div className="max-w-3xl">
            <div className="flex flex-wrap items-center gap-2 mb-3">
              <span className="text-xs font-bold uppercase tracking-widest text-[#C82626]">
                {isAr ? 'الشفافية الكاملة' : 'Transparent Pricing'}
              </span>
              {claimedPromo && (
                <span className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/25 text-xs font-bold">
                  <Sparkles className="w-3 h-3" />
                  <span>
                    {isAr
                      ? `تم تفعيل عرض: ${claimedPromo.titleAr} (خصم ${claimedPromo.discountPercent}%)`
                      : `Offer Active: ${claimedPromo.titleEn || claimedPromo.titleAr} (${claimedPromo.discountPercent}% OFF)`}
                  </span>
                </span>
              )}
            </div>

            <h2 className="text-3xl sm:text-4xl font-extrabold text-[#141211] dark:text-white tracking-tight leading-tight text-balance">
              {isAr ? 'الباكدجات والأسعار الرسمية' : 'Official Studio Packages & Rates'}
            </h2>
            <p className="mt-3 text-sm sm:text-base text-[#141211]/70 dark:text-white/70 leading-relaxed">
              {isAr
                ? 'جميع الأسعار بالجنيه المصري وهي أسعار التصوير داخل استوديو KIN بالكوربة. اختر نوع الخدمة أو استخدم الحاسبة لتخصيص جلستك.'
                : 'All rates are in Egyptian Pounds (EGP) for in-studio production at KIN Studio in Korba. Choose a service or customize your session.'}
            </p>
          </div>

          {/* View Official Graphic Poster Button */}
          <button
            type="button"
            onClick={() => onViewPoster(activeCategory)}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-bold text-[#141211] dark:text-white bg-black/5 dark:bg-white/10 hover:bg-black/10 dark:hover:bg-white/15 rounded-lg border border-black/10 dark:border-white/20 transition-colors whitespace-nowrap shrink-0 self-start md:self-end cursor-pointer"
          >
            <ImageIcon className="w-4 h-4 text-[#C82626]" />
            <span>{isAr ? 'عرض البوستر الأصلي المعتمد' : 'View Official Price Poster'}</span>
          </button>
        </div>

        {/* Opt-in Promotional Offers Bar (Never auto-applied without user click) */}
        {activePromos.length > 0 && (
          <div className="mb-10 p-4 sm:p-5 rounded-2xl bg-[#FAFAFA] dark:bg-[#1C1A18] border border-[#C82626]/25 shadow-sm">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-2 text-xs sm:text-sm font-extrabold text-[#141211] dark:text-white">
                <Tag className="w-4 h-4 text-[#C82626]" />
                <span>
                  {isAr
                    ? 'عروض ترويجية متاحة — اضغط على العرض لتطبيق الخصم على الأسعار والحاسبة:'
                    : 'Available Promotions — Click an offer to apply its discount:'}
                </span>
              </div>
              {claimedPromo && (
                <button
                  type="button"
                  onClick={() => setClaimedPromo(null)}
                  className="inline-flex items-center gap-1 text-xs font-bold text-neutral-500 hover:text-[#C82626] self-start sm:self-auto cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>{isAr ? 'إلغاء العرض المطبق' : 'Clear Applied Offer'}</span>
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {activePromos.map((promo) => {
                const isApplied = activeClaimedPromoId === promo.id;
                const scopeLabel =
                  promo.applicableCategory === 'podcasts'
                    ? isAr ? 'باقات البودكاست' : 'Podcasts'
                    : promo.applicableCategory === 'reels'
                    ? isAr ? 'باقات الريلز' : 'Reels'
                    : isAr ? 'جميع الباقات' : 'All Packages';

                return (
                  <button
                    key={promo.id}
                    type="button"
                    onClick={() => setClaimedPromo(isApplied ? null : promo.id)}
                    className={`text-start p-3.5 rounded-xl border transition-all flex items-center justify-between gap-3 cursor-pointer ${
                      isApplied
                        ? 'bg-[#C82626] text-white border-[#C82626] shadow-md'
                        : 'bg-white dark:bg-[#141211] text-[#141211] dark:text-white border-black/10 dark:border-white/15 hover:border-[#C82626]'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-bold text-xs sm:text-sm truncate">
                          {isAr ? promo.titleAr : promo.titleEn || promo.titleAr}
                        </span>
                        <span
                          className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full ${
                            isApplied
                              ? 'bg-white text-[#C82626]'
                              : 'bg-[#C82626]/10 text-[#C82626]'
                          }`}
                        >
                          -{promo.discountPercent}%
                        </span>
                      </div>
                      <p
                        className={`text-[11px] mt-1 ${
                          isApplied ? 'text-white/85' : 'text-neutral-500 dark:text-neutral-400'
                        }`}
                      >
                        {scopeLabel}
                        {promo.code ? ` · ${promo.code}` : ''}
                      </p>
                    </div>

                    <span
                      className={`shrink-0 px-2.5 py-1 rounded-lg text-[11px] font-bold ${
                        isApplied
                          ? 'bg-black/25 text-white'
                          : 'bg-neutral-100 dark:bg-neutral-800 text-[#C82626]'
                      }`}
                    >
                      {isApplied
                        ? isAr ? '✓ مُفعّل' : '✓ Applied'
                        : isAr ? 'تطبيق' : 'Apply'}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Interactive Category Segmented Control */}
        <div className="flex items-center justify-center mb-10">
          <div className="inline-flex p-1.5 bg-[#FAFAFA] dark:bg-[#1C1A18] border border-black/10 dark:border-white/15 rounded-xl max-w-md w-full sm:w-auto shadow-inner">
            <button
              type="button"
              onClick={() => onCategoryChange('podcasts')}
              className={`flex-1 sm:flex-initial px-6 py-2.5 text-xs sm:text-sm font-bold rounded-lg transition-all duration-200 cursor-pointer ${
                activeCategory === 'podcasts'
                  ? 'bg-[#141211] dark:bg-[#C82626] text-white shadow'
                  : 'text-[#141211]/70 dark:text-white/70 hover:text-[#141211] dark:hover:text-white'
              }`}
            >
              {isAr ? 'بودكاست ولقاءات' : 'Podcasts & Interviews'}
            </button>
            <button
              type="button"
              onClick={() => onCategoryChange('reels')}
              className={`flex-1 sm:flex-initial px-6 py-2.5 text-xs sm:text-sm font-bold rounded-lg transition-all duration-200 cursor-pointer ${
                activeCategory === 'reels'
                  ? 'bg-[#141211] dark:bg-[#C82626] text-white shadow'
                  : 'text-[#141211]/70 dark:text-white/70 hover:text-[#141211] dark:hover:text-white'
              }`}
            >
              {isAr ? 'ريلز شهرية' : 'Monthly Reels'}
            </button>
          </div>
        </div>

        {/* Dynamic Category Tagline Banner */}
        <div className="text-center mb-10">
          <span className="text-xs font-mono uppercase tracking-widest text-[#C82626] font-semibold block mb-1">
            {activeCategory === 'podcasts' ? 'YOUR SHOW, ON SCREEN' : 'CONTENT THAT SPEAKS FOR YOUR BRAND'}
          </span>
          <p className="text-sm text-[#141211]/70 dark:text-white/70 max-w-xl mx-auto">
            {activeCategory === 'podcasts'
              ? isAr
                ? 'حلقات متصورة بأكتر من كاميرا في ستوديو KIN — الحلقة كاملة متمنتجة + كليبات قصيرة جاهزة للسوشيال.'
                : 'Multi-camera episodes recorded at KIN — the full episode edited, plus short clips ready for social.'
              : isAr
              ? 'شريك محتوى شهري لصناع المحتوى والبراندات الشخصية — تخطيط وتصوير ومونتاج في مكان واحد.'
              : 'A monthly content partner for creators and personal brands — planned, shot and edited in one place.'}
          </p>
        </div>

        {/* Pricing Cards Grid */}
        <div
          className={`grid grid-cols-1 gap-8 mb-16 ${
            activeCategory === 'podcasts' ? 'md:grid-cols-2 lg:grid-cols-4' : 'md:grid-cols-3'
          }`}
        >
          {currentPackages.map((pkg) => {
            const isRec = !!pkg.recommended;
            return (
              <div
                key={pkg.id}
                className={`relative rounded-2xl flex flex-col justify-between transition-all duration-200 ${
                  isRec
                    ? 'bg-[#141211] dark:bg-[#1E1B19] text-white shadow-xl lg:scale-[1.02] border-2 border-[#C82626] p-7'
                    : 'bg-[#FAFAFA] dark:bg-[#1C1A18] text-[#141211] dark:text-white border border-black/8 dark:border-white/10 hover:border-black/20 dark:hover:border-white/25 hover:shadow-md p-6'
                }`}
              >
                {/* Best Offer Tag */}
                {isRec && (
                  <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 bg-[#C82626] text-white text-[11px] font-extrabold uppercase tracking-wider px-3 py-1 rounded-full shadow flex items-center gap-1 whitespace-nowrap">
                    <Star className="w-3 h-3 fill-white" />
                    <span>{isAr ? 'أفضل عرض • الباقة المقترحة' : 'BEST OFFER'}</span>
                  </div>
                )}

                <div>
                  {/* Package Name & Unit */}
                  <div className="mb-6">
                    <h3
                      className={`text-xl font-black tracking-tight ${
                        isRec ? 'text-white' : 'text-[#141211] dark:text-white'
                      }`}
                    >
                      {pkg.name}
                    </h3>
                    <p
                      className={`text-xs mt-1 ${
                        isRec ? 'text-white/70' : 'text-[#141211]/60 dark:text-white/60'
                      }`}
                    >
                      {isAr ? pkg.deliverablesAr : pkg.deliverablesEn}
                    </p>
                  </div>

                  {/* Price Block */}
                  <div className="mb-6 pb-6 border-b border-black/8 dark:border-white/10">
                    {pkg.originalPrice && pkg.originalPrice > pkg.price && (
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-sm line-through text-neutral-400 font-mono">
                          {pkg.originalPrice.toLocaleString()} {isAr ? 'ج.م' : 'EGP'}
                        </span>
                        {pkg.activePromoDiscount && (
                          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-red-500 text-white">
                            -{pkg.activePromoDiscount}%
                          </span>
                        )}
                      </div>
                    )}

                    <div className="flex items-baseline gap-1.5">
                      <span
                        className={`text-3xl sm:text-4xl font-extrabold font-mono tabular-nums tracking-tight ${
                          isRec ? 'text-white' : 'text-[#141211] dark:text-white'
                        }`}
                      >
                        {pkg.price.toLocaleString()}
                      </span>
                      <span className="text-xs font-semibold text-[#C82626]">
                        {isAr ? 'ج.م' : 'EGP'}
                      </span>
                    </div>
                    <span
                      className={`text-xs font-medium block mt-1 ${
                        isRec ? 'text-white/60' : 'text-[#141211]/50 dark:text-white/50'
                      }`}
                    >
                      {isAr ? pkg.unitAr : pkg.unitEn}
                    </span>
                    <span
                      className={`text-[11px] inline-block mt-1 font-mono uppercase ${
                        isRec ? 'text-[#C82626]' : 'text-black/40 dark:text-white/40'
                      }`}
                    >
                      {isAr ? 'سعر التصوير بالاستوديو' : 'In-studio production rate'}
                    </span>
                  </div>

                  {/* Features List */}
                  <ul className="space-y-3 mb-8 text-xs sm:text-sm">
                    {(isAr ? pkg.featuresAr : pkg.featuresEn).map((feature, idx) => (
                      <li key={idx} className="flex items-start gap-2.5">
                        <Check className="w-4 h-4 shrink-0 mt-0.5 text-[#C82626]" />
                        <span className={isRec ? 'text-white/85' : 'text-[#141211]/80 dark:text-white/80'}>
                          {feature}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Card CTA Actions */}
                <div className="space-y-2 pt-4 border-t border-black/8 dark:border-white/10">
                  <a
                    href={generateWhatsAppUrl(pkg)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`w-full flex items-center justify-center gap-2 py-3 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                      isRec
                        ? 'bg-[#C82626] text-white hover:bg-[#a31d1d] shadow'
                        : 'bg-[#141211] dark:bg-white/10 text-white hover:bg-[#C82626] dark:hover:bg-[#C82626]'
                    }`}
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    <span>{isAr ? 'احجز عبر واتساب' : 'Book on WhatsApp'}</span>
                  </a>

                  <button
                    type="button"
                    onClick={() => {
                      handleSelectPackageInCalculator(pkg.id);
                      onOpenBooking(pkg.id, [], pkg.price);
                    }}
                    className={`w-full text-center py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                      isRec
                        ? 'text-white/70 hover:text-white'
                        : 'text-[#141211]/60 dark:text-white/60 hover:text-[#141211] dark:hover:text-white'
                    }`}
                  >
                    {isAr ? 'تخصيص في فورم الحجز' : 'Customize Booking'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Live Interactive Session Customizer Calculator */}
        <div className="bg-[#FAFAFA] dark:bg-[#1A1817] rounded-3xl border border-black/10 dark:border-white/15 p-5 sm:p-10 shadow-lg">
          <div className="max-w-4xl mx-auto">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#C82626]/10 text-[#C82626] flex items-center justify-center shrink-0">
                  <Calculator className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-xl sm:text-2xl font-black text-[#141211] dark:text-white tracking-tight">
                    {isAr ? 'حاسبة الجلسة المتخصصة' : 'Custom Session Calculator'}
                  </h3>
                  <p className="text-xs sm:text-sm text-[#141211]/60 dark:text-white/60">
                    {isAr
                      ? 'اختر الباقة وأي عرض ترويجي متاح أو إضافات لعرض السعر الإجمالي المباشر.'
                      : 'Select a package and any available offer or add-on to calculate your live quote.'}
                  </p>
                </div>
              </div>

              {(selectedPackageId || claimedPromo) && (
                <button
                  type="button"
                  onClick={handleResetCalculator}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-neutral-600 dark:text-neutral-300 bg-black/5 dark:bg-white/10 hover:bg-black/10 dark:hover:bg-white/15 transition-colors self-start sm:self-auto cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>{isAr ? 'إعادة ضبط' : 'Reset'}</span>
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              {/* Options Column */}
              <div className="lg:col-span-7 space-y-5">
                {/* Select Base Package (Defaults to empty) */}
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#141211]/70 dark:text-white/70 mb-2">
                    {isAr ? 'الباقة الأساسية:' : 'Base Package:'}
                  </label>
                  <select
                    value={selectedPackageId}
                    onChange={(e) => handleSelectPackageInCalculator(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl bg-white dark:bg-[#141211] border border-black/15 dark:border-white/20 text-[#141211] dark:text-white text-sm font-bold focus:outline-none focus:ring-2 focus:ring-[#C82626] cursor-pointer"
                  >
                    <option value="">
                      {isAr ? '-- اختر الباقة الأساسية أولاً --' : '-- Select a Base Package First --'}
                    </option>
                    {allPackages.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} (
                        {p.category === 'podcasts'
                          ? isAr ? 'بودكاست' : 'Podcast'
                          : isAr ? 'ريلز' : 'Reels'}
                        ) — {p.price.toLocaleString()} {isAr ? 'ج.م' : 'EGP'}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Promotional Offer Selector inside Calculator */}
                {activePromos.length > 0 && (
                  <div className="p-4 rounded-xl bg-white dark:bg-[#141211] border border-black/10 dark:border-white/10 space-y-2.5">
                    <label className="block text-xs font-bold text-[#141211] dark:text-white">
                      {isAr ? 'تطبيق عرض ترويجي على الحاسبة:' : 'Apply Promotional Offer:'}
                    </label>
                    <select
                      value={activeClaimedPromoId || ''}
                      onChange={(e) => setClaimedPromo(e.target.value || null)}
                      className="w-full px-3.5 py-2.5 rounded-lg bg-[#FAFAFA] dark:bg-[#1C1A18] border border-black/12 dark:border-white/15 text-[#141211] dark:text-white text-xs sm:text-sm font-semibold focus:outline-none focus:border-[#C82626] cursor-pointer"
                    >
                      <option value="">
                        {isAr ? '-- بدون عرض ترويجي (السعر العادي) --' : '-- No Promotional Offer --'}
                      </option>
                      {activePromos.map((promo) => (
                        <option key={promo.id} value={promo.id}>
                          {(isAr ? promo.titleAr : promo.titleEn || promo.titleAr)} (-{promo.discountPercent}%)
                          {promo.applicableCategory === 'podcasts'
                            ? isAr ? ' · للبودكاست' : ' · Podcasts'
                            : promo.applicableCategory === 'reels'
                            ? isAr ? ' · للريلز' : ' · Reels'
                            : isAr ? ' · كل الباقات' : ' · All'}
                        </option>
                      ))}
                    </select>
                    {currentSelectedPkg && claimedPromo && !selectedPkgPromo && (
                      <p className="text-[11px] text-amber-600 dark:text-amber-400 font-medium">
                        {isAr
                          ? 'ملاحظة: هذا العرض مخصص لقسم آخر ولا ينطبق على الباقة المختارة حالياً.'
                          : 'Note: This offer applies to another category and not the selected package.'}
                      </p>
                    )}
                  </div>
                )}

                {/* Add-ons only appear cleanly after a base package is chosen */}
                {!currentSelectedPkg ? (
                  <div className="p-4 rounded-xl bg-white/70 dark:bg-[#141211]/60 border border-dashed border-black/15 dark:border-white/15 text-xs text-[#141211]/65 dark:text-white/65">
                    {isAr
                      ? 'بعد اختيار الباقة الأساسية، ستظهر لك خيارات التخصيص (الضيوف الإضافيين، ساعات التصوير، أو التصوير الخارجي) وسيُحسب السعر تلقائياً.'
                      : 'Once you select a base package, add-on options for extra guests, shoot hours, or outdoor days will appear here.'}
                  </div>
                ) : (
                  <>
                    {/* Podcast Specific Options */}
                    {currentSelectedPkg.category === 'podcasts' && (
                      <div className="p-4 rounded-xl bg-white dark:bg-[#141211] border border-black/10 dark:border-white/10 space-y-3">
                        <div className="flex items-center justify-between text-xs sm:text-sm">
                          <span className="font-semibold text-[#141211] dark:text-white">
                            {isAr ? 'ضيوف إضافيين على الحلقة (+3,500 ج/ضيف)' : 'Extra Guests (+3,500 EGP/guest)'}
                          </span>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setExtraGuests((prev) => Math.max(0, prev - 1))}
                              className="w-7 h-7 rounded-lg bg-black/5 dark:bg-white/10 hover:bg-black/10 text-sm font-bold flex items-center justify-center cursor-pointer"
                            >
                              -
                            </button>
                            <span className="w-6 text-center font-bold font-mono">{extraGuests}</span>
                            <button
                              type="button"
                              onClick={() => setExtraGuests((prev) => prev + 1)}
                              className="w-7 h-7 rounded-lg bg-black/5 dark:bg-white/10 hover:bg-black/10 text-sm font-bold flex items-center justify-center cursor-pointer"
                            >
                              +
                            </button>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Reels Specific Options */}
                    {currentSelectedPkg.category === 'reels' && (
                      <div className="p-4 rounded-xl bg-white dark:bg-[#141211] border border-black/10 dark:border-white/10 space-y-4">
                        <div className="flex items-center justify-between text-xs sm:text-sm">
                          <span className="font-semibold text-[#141211] dark:text-white">
                            {isAr ? 'ساعات تصوير إضافية (+1,000 ج/ساعة)' : 'Extra Shoot Hours (+1,000 EGP/hr)'}
                          </span>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setExtraHours((prev) => Math.max(0, prev - 1))}
                              className="w-7 h-7 rounded-lg bg-black/5 dark:bg-white/10 hover:bg-black/10 text-sm font-bold flex items-center justify-center cursor-pointer"
                            >
                              -
                            </button>
                            <span className="w-6 text-center font-bold font-mono">{extraHours}</span>
                            <button
                              type="button"
                              onClick={() => setExtraHours((prev) => prev + 1)}
                              className="w-7 h-7 rounded-lg bg-black/5 dark:bg-white/10 hover:bg-black/10 text-sm font-bold flex items-center justify-center cursor-pointer"
                            >
                              +
                            </button>
                          </div>
                        </div>

                        <label className="flex items-center gap-3 cursor-pointer pt-2 border-t border-black/5 dark:border-white/5">
                          <input
                            type="checkbox"
                            checked={includeOutdoorShoot}
                            onChange={(e) => setIncludeOutdoorShoot(e.target.checked)}
                            className="w-4 h-4 accent-[#C82626] rounded cursor-pointer"
                          />
                          <span className="text-xs sm:text-sm text-[#141211] dark:text-white font-medium">
                            {isAr ? 'إضافة يوم تصوير خارجي Outdoor (+4,000 ج)' : 'Add Outdoor Shoot Day (+4,000 EGP)'}
                          </span>
                        </label>
                      </div>
                    )}

                    {/* Custom Decor / AI Backdrop Add-on */}
                    <label className="flex items-center gap-3 p-4 rounded-xl bg-white dark:bg-[#141211] border border-black/10 dark:border-white/10 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={requestCustomSet}
                        onChange={(e) => setRequestCustomSet(e.target.checked)}
                        className="w-4 h-4 accent-[#C82626] rounded cursor-pointer"
                      />
                      <div className="text-xs sm:text-sm">
                        <span className="font-semibold text-[#141211] dark:text-white block">
                          {isAr
                            ? 'طلب تصميم ديكور مخصص بالاستوديو أو خلفية AI خاصة'
                            : 'Custom Studio Set Design or Custom AI Virtual Backdrop'}
                        </span>
                        <span className="text-[11px] text-[#141211]/60 dark:text-white/60">
                          {isAr
                            ? 'يتم تحديد التكلفة مع مهندس الديكور حسب المطلوب'
                            : 'Cost quoted based on set specs and materials'}
                        </span>
                      </div>
                    </label>
                  </>
                )}
              </div>

              {/* Total Summary Card Column */}
              <div className="lg:col-span-5 bg-[#141211] dark:bg-black text-white p-6 sm:p-8 rounded-2xl border border-white/10 flex flex-col justify-between shadow-xl">
                {currentSelectedPkg && currentTotal !== null ? (
                  <>
                    <div>
                      <span className="text-xs font-mono uppercase tracking-widest text-[#C82626] font-bold block mb-1">
                        {isAr ? 'التكلفة الإجمالية التقديرية' : 'ESTIMATED TOTAL'}
                      </span>

                      {selectedPkgPromo && currentSelectedPkg.originalPrice && (
                        <div className="flex items-center gap-2 mt-2">
                          <span className="text-sm line-through text-white/45 font-mono">
                            {(currentSelectedPkg.originalPrice + addonsCost).toLocaleString()} {isAr ? 'ج.م' : 'EGP'}
                          </span>
                          <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-[#C82626] text-white">
                            {isAr
                              ? `خصم ${selectedPkgPromo.discountPercent}% مطبق`
                              : `${selectedPkgPromo.discountPercent}% OFF`}
                          </span>
                        </div>
                      )}

                      <div className="flex items-baseline gap-2 my-3">
                        <span className="text-4xl sm:text-5xl font-black font-mono tracking-tight text-white">
                          {currentTotal.toLocaleString()}
                        </span>
                        <span className="text-sm font-bold text-[#C82626]">{isAr ? 'ج.م' : 'EGP'}</span>
                      </div>

                      <div className="space-y-1 text-xs text-white/75 mb-5 border-t border-white/10 pt-3">
                        <div className="flex justify-between">
                          <span>{currentSelectedPkg.name}</span>
                          <span className="font-mono font-semibold">
                            {currentSelectedPkg.price.toLocaleString()} {isAr ? 'ج.م' : 'EGP'}
                          </span>
                        </div>
                        {addonsCost > 0 && (
                          <div className="flex justify-between text-white/65">
                            <span>{isAr ? 'الإضافات المختارة' : 'Selected Add-ons'}</span>
                            <span className="font-mono">
                              +{addonsCost.toLocaleString()} {isAr ? 'ج.م' : 'EGP'}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="space-y-3 pt-4 border-t border-white/10">
                      <a
                        href={generateWhatsAppUrl(currentSelectedPkg, true)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-full flex items-center justify-center gap-2 py-3.5 bg-[#C82626] hover:bg-[#a81e1e] text-white text-xs sm:text-sm font-bold rounded-xl shadow transition-all cursor-pointer"
                      >
                        <MessageCircle className="w-4 h-4" />
                        <span>
                          {isAr ? 'تأكيد الحجز المخصص عبر واتساب' : 'Confirm Custom Quote on WhatsApp'}
                        </span>
                      </a>

                      <button
                        type="button"
                        onClick={() => {
                          const addons: string[] = [];
                          if (extraGuests > 0) addons.push(`${extraGuests} ضيوف إضافيين`);
                          if (extraHours > 0) addons.push(`${extraHours} ساعات إضافية`);
                          if (includeOutdoorShoot) addons.push('تصوير خارجي');
                          if (requestCustomSet) addons.push('ديكور مخصص');
                          onOpenBooking(currentSelectedPkg.id, addons, currentTotal);
                        }}
                        className="w-full text-center py-2.5 text-xs font-bold text-white/80 hover:text-white bg-white/5 hover:bg-white/10 rounded-xl transition-colors cursor-pointer"
                      >
                        {isAr ? 'حجز التاريخ في الاستوديو' : 'Reserve Session Date Online'}
                      </button>
                    </div>
                  </>
                ) : (
                  <div className="py-4 space-y-4">
                    <span className="text-xs font-mono uppercase tracking-widest text-[#C82626] font-bold block">
                      {isAr ? 'حاسبة الجلسة المتخصصة' : 'LIVE QUOTE SUMMARY'}
                    </span>

                    <div className="p-5 rounded-xl bg-white/5 border border-dashed border-white/20 text-center space-y-2">
                      <p className="text-base sm:text-lg font-extrabold text-white">
                        {isAr ? 'لم يتم اختيار باقة بعد' : 'No Package Selected Yet'}
                      </p>
                      <p className="text-xs text-white/65 leading-relaxed">
                        {isAr
                          ? 'اختر الباقة الأساسية من القائمة لعرض السعر الإجمالي الجديد مع أي خصم أو إضافات.'
                          : 'Pick a base package on the left to calculate your live total with any selected offers or add-ons.'}
                      </p>
                    </div>

                    <button
                      type="button"
                      disabled
                      className="w-full py-3 rounded-xl bg-white/10 text-white/45 text-xs font-bold cursor-not-allowed"
                    >
                      {isAr ? 'اختر الباقة أولاً لحساب السعر' : 'Select a package first'}
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
