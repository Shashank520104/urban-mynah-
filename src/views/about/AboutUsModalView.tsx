import React from 'react';
import { X, Search, ShoppingCart, User } from 'lucide-react';
import { useShopController } from '../../controllers/useShopController';

export const AboutUsModalView: React.FC = () => {
  const {
    isAboutOpen,
    setIsAboutOpen,
    setIsSearchOpen,
    setIsCartOpen,
    setIsProfileOpen,
    cartItemCount
  } = useShopController();

  if (!isAboutOpen) return null;

  return (
    <div
      onClick={() => setIsAboutOpen(false)}
      className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="About Us"
        className="relative w-full max-w-4xl bg-white shadow-2xl rounded-xs overflow-hidden my-auto animate-in fade-in duration-150"
        onClick={(e) => e.stopPropagation()}
      >

        <div className="w-full bg-[#EFEFEF] py-3 px-4 sm:px-8 border-b border-[#E0E0E0] flex items-center justify-between text-xs font-semibold tracking-widest text-[#1C1C1A]">
          <span className="uppercase font-bold">ABOUT US</span>

          <div className="flex items-center gap-5 sm:gap-7">
            <button
              onClick={() => {
                setIsAboutOpen(false);
                setIsSearchOpen(true);
              }}
              className="flex items-center gap-1 hover:text-black"
            >
              <Search className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">SEARCH</span>
            </button>

            <button
              onClick={() => {
                setIsAboutOpen(false);
                setIsCartOpen(true);
              }}
              className="flex items-center gap-1 hover:text-black relative"
            >
              <ShoppingCart className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">CART</span>
              {cartItemCount > 0 && (
                <span className="bg-[#1C1C1A] text-white text-[10px] w-4 h-4 rounded-full flex items-center justify-center font-bold">
                  {cartItemCount}
                </span>
              )}
            </button>

            <button
              onClick={() => {
                setIsAboutOpen(false);
                setIsProfileOpen(true);
              }}
              className="flex items-center gap-1 hover:text-black"
            >
              <User className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">PROFILE</span>
            </button>

            <button
              onClick={() => setIsAboutOpen(false)}
              className="p-1 rounded-full hover:bg-gray-300 text-black transition-colors"
              title="Close About Us"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="p-6 sm:p-12 bg-[#F9F9F9] flex flex-col items-center justify-center min-h-[480px]">

          <div className="relative max-w-xl w-full bg-[#FAF9F5] p-6 sm:p-10 rounded-xs shadow-md border border-[#E8E4DA] relative overflow-hidden">

            <div className="absolute left-0 top-0 bottom-0 w-3 bg-gradient-to-r from-gray-200 to-transparent" />

            <div className="font-serif italic text-sm sm:text-base text-[#2B2B28] leading-relaxed space-y-4">
              <p>
                Hello, I&apos;m Sriwani Choudhary, founder of Urban Mynah. I&apos;m a NIFT graduate, and this homegrown business grew out of my childhood interests and my wish to build something of my own.
              </p>

              <p>
                Through Urban Mynah, I create handcrafted décor, including wall hangings, canvas paintings, and jewellery made from natural fibres.
              </p>

              <p>
                I hope each piece finds a home and brings a smile to the person who owns it. Thank you for being here and letting me share my work with you.
              </p>

              <div className="pt-4 text-right font-semibold text-black tracking-wide">
                — Sriwani Choudhary
              </div>
            </div>

          </div>

        </div>

      </div>
    </div>
  );
};
