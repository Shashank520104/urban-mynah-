import React from 'react';
import { ShieldCheck, Sparkles, Truck } from 'lucide-react';
import { useShopController } from '../../controllers/useShopController';

export const HeroFeaturedView: React.FC = () => {
  const { allProducts, openProductDetail } = useShopController();

  const houseHanging = allProducts.find((p) => p.id === 'wh-1') || allProducts[0];
  const windowHanging = allProducts.find((p) => p.id === 'wh-2') || allProducts[1];

  return (
    <section className="w-full bg-[#FAF9F7] overflow-hidden border-b border-[#EBEBEB]">
      <div className="max-w-7xl mx-auto">
        <div className="px-4 sm:px-8 py-4 border-b border-[#EBEBEB] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 bg-white">
          <p className="text-xs sm:text-sm font-medium text-[#1C1C1A] tracking-wide">
            Handcrafted Dreamcatchers &amp; Mixed-Media Wall Art — Made to Order in India
          </p>
          {houseHanging && (
            <button
              type="button"
              onClick={() => openProductDetail(houseHanging)}
              className="self-start sm:self-auto px-4 py-1.5 bg-[#1C1C1A] hover:bg-black text-white text-[10px] font-bold uppercase tracking-widest rounded-xs"
            >
              Shop Collection
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 min-h-[400px] sm:min-h-[480px]">
          <div
            onClick={() => houseHanging && openProductDetail(houseHanging)}
            className="md:col-span-5 relative group cursor-pointer overflow-hidden border-b md:border-b-0 md:border-r border-[#EBEBEB] bg-[#2E362C]"
          >
            <img
              src="/assets/canva/hero_wall_hanging.jpg"
              alt="House Shaped Wall Hanging"
              className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-700"
            />
            <div className="absolute inset-0 bg-black/10 group-hover:bg-black/20 transition-colors" />
            {houseHanging && (
              <div className="absolute bottom-4 left-4 bg-white/95 backdrop-blur-xs px-3.5 py-1.5 rounded-xs text-[11px] font-semibold tracking-wider text-black">
                EXPLORE HOUSE HANGING • ₹{houseHanging.price}
              </div>
            )}
          </div>

          <div
            onClick={() => windowHanging && openProductDetail(windowHanging)}
            className="md:col-span-7 relative group cursor-pointer overflow-hidden bg-[#ECE4DB]"
          >
            <img
              src="/assets/canva/hero_window_hanging.jpg"
              alt="Window Framed Wall Hanging"
              className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-700"
            />
            <div className="absolute inset-0 bg-black/5 group-hover:bg-black/15 transition-colors" />
            {windowHanging && (
              <div className="absolute bottom-4 right-4 bg-[#FDE7B8] px-4 py-2 rounded-xs text-xs font-bold tracking-wider text-black shadow-sm">
                VIEW WINDOW HANGING • ₹{windowHanging.price}
              </div>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-[#E8E6E1] bg-[#FAF9F7] text-[11px] font-semibold tracking-wider uppercase text-[#1C1C1A]">
          <div className="py-3 px-4 flex items-center justify-center gap-2">
            <Sparkles className="w-3.5 h-3.5 text-[#1C1C1A]" />
            <span>100% Handcrafted in India</span>
          </div>
          <div className="py-3 px-4 flex items-center justify-center gap-2">
            <ShieldCheck className="w-3.5 h-3.5 text-[#1C1C1A]" />
            <span>Video Preview Before Dispatch</span>
          </div>
          <div className="py-3 px-4 flex items-center justify-center gap-2">
            <Truck className="w-3.5 h-3.5 text-[#1C1C1A]" />
            <span>Pan-India Insured Shipping</span>
          </div>
        </div>
      </div>
    </section>
  );
};
