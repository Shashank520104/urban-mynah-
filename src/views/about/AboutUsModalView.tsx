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
      className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-xs flex items-start sm:items-center justify-center p-3 sm:p-6"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="About Us"
        className="relative w-full max-w-4xl max-h-[92vh] overflow-y-auto bg-[#FAF9F5] shadow-2xl rounded-xs my-auto animate-in fade-in duration-150"
        onClick={(e) => e.stopPropagation()}
      >

        <div className="sticky top-0 z-10 w-full bg-[#EFEFEF] py-3 px-4 sm:px-8 border-b border-[#E0E0E0] flex items-center justify-between text-xs font-semibold tracking-widest text-[#1C1C1A]">
          <span className="uppercase font-bold">ABOUT US</span>

          <div className="flex items-center gap-4 sm:gap-7">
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

        <div className="grid grid-cols-1 md:grid-cols-12 items-stretch">

          <div className="md:col-span-5 bg-[#F3F2EF] p-5 sm:p-6 flex items-center justify-center border-b md:border-b-0 md:border-r border-[#E8E4DA]">
            <img
              src="/assets/canva/founder_sriwani.jpg"
              alt="Sriwani Choudhary, Founder of Urban Mynah"
              className="w-full max-w-[280px] sm:max-w-[320px] md:max-w-full h-auto object-contain rounded-xs shadow-xs block"
            />
          </div>

          <div className="md:col-span-7 p-6 sm:p-8 md:p-10 flex flex-col justify-center bg-[#FAF9F5]">
            <div className="text-[10px] font-bold uppercase tracking-[0.22em] text-[#7A756B]">
              Meet The Founder
            </div>
            <h2 className="text-xl sm:text-2xl font-normal tracking-wide text-[#1C1C1A] mt-1.5">
              Sriwani Choudhary
            </h2>
            <div className="text-[11px] uppercase tracking-[0.14em] text-[#6B665D] mt-1">
              NIFT Graduate &middot; Urban Mynah Studio
            </div>

            <div className="w-12 h-px bg-[#D6D0C4] my-5" />

            <div className="font-serif italic text-[15px] sm:text-base text-[#2B2B28] leading-[1.75] space-y-4">
              <p>
                Hello, I&apos;m Sriwani Choudhary, founder of Urban Mynah. I&apos;m a NIFT graduate, and this homegrown business grew out of my childhood interests and my wish to build something of my own.
              </p>

              <p>
                Through Urban Mynah, I create handcrafted décor, including wall hangings, canvas paintings, and jewellery made from natural fibres.
              </p>

              <p>
                I hope each piece finds a home and brings a smile to the person who owns it. Thank you for being here and letting me share my work with you.
              </p>
            </div>
          </div>

        </div>

      </div>
    </div>
  );
};
