import React, { useState } from 'react';
import { Check, Heart, ShoppingBag } from 'lucide-react';
import { Product } from '../../models/productModel';
import { useShopController } from '../../controllers/useShopController';

interface ProductCardProps {
  product: Product;
}

export const ProductCardView: React.FC<ProductCardProps> = ({ product }) => {
  const { openProductDetail, toggleWishlist, isWishlisted, addToCart } =
    useShopController();
  const [justAdded, setJustAdded] = useState(false);
  const wishlisted = isWishlisted(product.id);

  return (
    <div
      onClick={() => openProductDetail(product)}
      className={`group flex flex-col bg-white border border-[#EAEAEA] rounded-xs overflow-hidden cursor-pointer shadow-xs hover:shadow-md transition-all duration-300 ${
        !product.inStock ? 'opacity-80' : ''
      }`}
    >
      <div className="relative w-full aspect-[4/5] bg-[#F5F3EE] overflow-hidden flex items-center justify-center p-2">
        {!product.inStock ? (
          <div className="absolute top-2.5 left-2.5 right-12 z-10 flex items-center">
            <span className="inline-flex items-center whitespace-nowrap leading-none bg-[#1C1C1A] text-white text-[10px] font-bold uppercase tracking-widest px-2.5 py-1.5 rounded-xs">
              Sold Out
            </span>
          </div>
        ) : (
          product.tag && (
            <div className="absolute top-2.5 left-2.5 right-12 z-10 flex items-center">
              <span className="inline-flex items-center whitespace-nowrap leading-none bg-white/95 backdrop-blur-xs text-[#1C1C1A] text-[10px] font-bold uppercase tracking-widest px-2.5 py-1.5 rounded-xs shadow-xs border border-[#EAEAEA]">
                {product.tag}
              </span>
            </div>
          )
        )}

        <button
          onClick={(e) => {
            e.stopPropagation();
            toggleWishlist(product.id);
          }}
          aria-label={wishlisted ? 'Remove from wishlist' : 'Save to wishlist'}
          className="absolute top-2.5 right-2.5 z-10 w-8 h-8 rounded-full bg-white/90 hover:bg-white flex items-center justify-center transition-all hover:scale-110 shadow-xs"
          title={wishlisted ? 'Remove from wishlist' : 'Save to wishlist'}
        >
          <Heart
            className={`w-4 h-4 transition-colors ${
              wishlisted ? 'fill-red-500 text-red-500' : 'text-black'
            }`}
          />
        </button>

        <img
          src={product.image}
          alt={product.name}
          className="w-full h-full object-contain object-center group-hover:scale-105 transition-transform duration-500 will-change-transform"
          loading="lazy"
          decoding="async"
        />
      </div>

      <div className="p-4 bg-[#FAF9F7] flex flex-col justify-between flex-1 border-t border-[#EAEAEA] space-y-3">
        <div>
          <div className="flex items-start justify-between gap-2 mb-1.5">
            <div>
              <h3 className="text-xs sm:text-sm font-bold tracking-widest text-[#111111] uppercase leading-snug">
                {product.name}
              </h3>
              <div className="flex items-center gap-1 text-[11px] text-[#555555] font-semibold mt-0.5">
                {product.reviewsCount > 0 ? (
                  <>
                    <span>★</span>
                    <span>
                      {product.rating} ({product.reviewsCount})
                    </span>
                  </>
                ) : (
                  <span className="text-[10px] uppercase tracking-wider text-gray-500">
                    Handcrafted Studio Piece
                  </span>
                )}
              </div>
            </div>

            <div className="text-sm sm:text-base font-bold text-[#111111] whitespace-nowrap">
              ₹ {product.price}
            </div>
          </div>

          <p className="text-[11px] sm:text-xs text-[#555555] leading-relaxed line-clamp-2">
            {product.description}
          </p>
        </div>

        <button
          type="button"
          disabled={!product.inStock}
          onClick={(e) => {
            e.stopPropagation();
            addToCart(product, 1);
            setJustAdded(true);
            setTimeout(() => setJustAdded(false), 1500);
          }}
          className={`w-full py-2 px-3 border text-[#1C1C1A] text-[10px] font-bold uppercase tracking-widest rounded-xs flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${
            justAdded
              ? 'bg-[#FDE7B8] border-black'
              : 'bg-white hover:bg-[#FDE7B8] border-[#DCDCDC] hover:border-black'
          }`}
        >
          {justAdded ? (
            <>
              <Check className="w-3.5 h-3.5" />
              <span>Added to Bag</span>
            </>
          ) : (
            <>
              <ShoppingBag className="w-3.5 h-3.5" />
              <span>{product.inStock ? 'Add to Bag' : 'Out of Stock'}</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
};
