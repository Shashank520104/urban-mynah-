import React, { useEffect, useState } from 'react';
import { X, ChevronLeft, ChevronRight, Heart, Search, ShoppingCart, User, MessageCircle } from 'lucide-react';
import { useShopController } from '../../controllers/useShopController';
import { useAuthController } from '../../controllers/useAuthController';
import {
  ProductReviewRecord,
  fetchProductReviewsApi,
  submitProductReviewApi,
} from '../../services/api';

export const ProductDetailModalView: React.FC = () => {
  const {
    selectedProduct,
    closeProductDetail,
    detailImageIndex,
    nextDetailImage,
    prevDetailImage,
    addToCart,
    toggleWishlist,
    isWishlisted,
    setIsSearchOpen,
    setIsCartOpen,
    setStartCheckoutNow,
    setIsProfileOpen,
    openCustomisation,
    cartItemCount,
    showToast,
    updateProductRating,
  } = useShopController();
  const { user, token } = useAuthController();

  const [showReviewsPanel, setShowReviewsPanel] = useState(false);
  const [reviews, setReviews] = useState<ProductReviewRecord[]>([]);
  const [reviewRating, setReviewRating] = useState<number>(5);
  const [reviewComment, setReviewComment] = useState('');
  const [isSubmittingReview, setIsSubmittingReview] = useState(false);

  useEffect(() => {
    if (!selectedProduct) return;
    setShowReviewsPanel(false);
    setReviewComment('');
    setReviewRating(5);
    fetchProductReviewsApi(selectedProduct.id).then(setReviews);
  }, [selectedProduct?.id]);

  if (!selectedProduct) return null;

  const wishlisted = isWishlisted(selectedProduct.id);
  const currentImage = selectedProduct.gallery[detailImageIndex] || selectedProduct.image;

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) {
      setIsProfileOpen(true);
      showToast('Please sign in to submit a review.');
      return;
    }
    setIsSubmittingReview(true);
    const res = await submitProductReviewApi(
      token,
      selectedProduct.id,
      reviewRating,
      reviewComment
    );
    setIsSubmittingReview(false);
    if (!res.success || !res.review) {
      showToast(res.message || 'Could not submit review.');
      return;
    }
    setReviews((prev) => [res.review!, ...prev]);
    if (res.rating !== undefined && res.reviewsCount !== undefined) {
      updateProductRating(selectedProduct.id, res.rating, res.reviewsCount);
    }
    setReviewComment('');
    showToast('Thank you for your review!');
  };

  const handleBuyNow = () => {
    addToCart(selectedProduct, 1);
    closeProductDetail();
    setStartCheckoutNow(true);
    setIsCartOpen(true);
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={selectedProduct.name}
        className="relative w-full max-w-5xl bg-white shadow-2xl rounded-xs overflow-hidden my-auto animate-in fade-in duration-150"
        onClick={(e) => e.stopPropagation()}
      >

        <div className="w-full bg-[#EFEFEF] py-3 px-4 sm:px-8 border-b border-[#E0E0E0] flex items-center justify-between text-xs font-semibold tracking-widest text-[#1C1C1A]">
          <span className="uppercase">{selectedProduct.category}</span>

          <div className="flex items-center gap-5 sm:gap-7">
            <button
              onClick={() => setIsSearchOpen(true)}
              className="flex items-center gap-1 hover:text-black"
            >
              <Search className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">SEARCH</span>
            </button>

            <button
              onClick={() => setIsCartOpen(true)}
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
              onClick={() => setIsProfileOpen(true)}
              className="flex items-center gap-1 hover:text-black"
            >
              <User className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">
                {user ? user.name.split(' ')[0] : 'PROFILE'}
              </span>
            </button>

            <button
              onClick={closeProductDetail}
              className="p-1 rounded-full hover:bg-gray-300 text-black transition-colors"
              title="Close modal"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 sm:gap-10 p-4 sm:p-8">

          <div className="md:col-span-6 flex flex-col items-center">
            <div className="relative w-full aspect-[4/5] bg-[#F9F9F9] rounded-xs overflow-hidden border border-[#E5E5E5] flex items-center justify-center">

              {selectedProduct.gallery.length > 1 && (
                <button
                  onClick={prevDetailImage}
                  className="absolute left-2 top-1/2 -translate-y-1/2 z-10 w-9 h-9 rounded-full bg-white/80 hover:bg-white text-black flex items-center justify-center shadow-md hover:scale-110 transition-all"
                  aria-label="Previous image"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
              )}

              <img
                src={currentImage}
                alt={selectedProduct.name}
                className="w-full h-full object-contain p-2 transition-all duration-300 will-change-transform"
                decoding="async"
              />

              {selectedProduct.gallery.length > 1 && (
                <button
                  onClick={nextDetailImage}
                  className="absolute right-2 top-1/2 -translate-y-1/2 z-10 w-9 h-9 rounded-full bg-white/80 hover:bg-white text-black flex items-center justify-center shadow-md hover:scale-110 transition-all"
                  aria-label="Next image"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              )}
            </div>

            {selectedProduct.gallery.length > 1 && (
              <div className="flex items-center gap-2 mt-3">
                {selectedProduct.gallery.map((_, idx) => (
                  <span
                    key={idx}
                    className={`w-2 h-2 rounded-full transition-all ${
                      idx === detailImageIndex ? 'bg-black w-4' : 'bg-gray-300'
                    }`}
                  />
                ))}
              </div>
            )}
          </div>

          <div className="md:col-span-6 flex flex-col justify-between space-y-6">

            <div className="space-y-4">

              <div className="bg-[#EBEBEB] p-4 sm:p-5 rounded-xs flex items-start justify-between gap-4">
                <div>
                  <h1 className="text-base sm:text-lg font-bold tracking-super text-[#111111] uppercase">
                    {selectedProduct.name}
                  </h1>
                  {selectedProduct.subtitle && (
                    <p className="text-xs text-[#555555] font-serif italic mt-1">
                      {selectedProduct.subtitle}
                    </p>
                  )}

                  <div className="mt-3">
                    <button
                      type="button"
                      onClick={() => setShowReviewsPanel(!showReviewsPanel)}
                      className="px-4 py-1 rounded-xs bg-[#FDE7B8] hover:bg-[#FCD79B] text-[11px] font-bold tracking-wider text-black transition-colors"
                    >
                      {selectedProduct.reviewsCount > 0
                        ? `Reviews ★ ${selectedProduct.rating} (${selectedProduct.reviewsCount})`
                        : 'Reviews (0)'}
                    </button>
                  </div>
                </div>

                <button
                  onClick={() => toggleWishlist(selectedProduct.id)}
                  className="p-1.5 rounded-full hover:bg-gray-200 text-black transition-colors"
                  aria-label={wishlisted ? 'Remove from wishlist' : 'Save to wishlist'}
                  title={wishlisted ? 'Remove from wishlist' : 'Save to wishlist'}
                >
                  <Heart className={`w-5 h-5 ${wishlisted ? 'fill-red-500 text-red-500' : 'text-black'}`} />
                </button>
              </div>

              <div className="text-xs font-bold tracking-widest text-[#222222] uppercase">
                DIMENSIONS - {selectedProduct.dimensions}
              </div>

              <div className="text-xs text-[#444444] leading-relaxed">
                <strong className="text-black uppercase tracking-wider">Materials — </strong>
                {selectedProduct.materials}
              </div>

              <div className="text-[11px] text-gray-500">
                Ships in 5–7 business days · Video preview shared on WhatsApp before dispatch
              </div>

              {showReviewsPanel && (
                <div className="p-3 bg-[#FAF9F7] border border-[#E5E5E5] rounded-xs space-y-3 text-xs">
                  <div className="font-bold uppercase tracking-wider text-[11px] text-black">
                    Customer Reviews ({reviews.length})
                  </div>

                  {reviews.length === 0 ? (
                    <p className="text-[11px] text-gray-500">
                      No reviews yet. Be the first to review this handcrafted piece!
                    </p>
                  ) : (
                    <div className="space-y-2 max-h-32 overflow-y-auto pr-1">
                      {reviews.map((rev) => (
                        <div
                          key={rev.id}
                          className="p-2 bg-white border border-[#EAEAEA] rounded-xs space-y-0.5"
                        >
                          <div className="flex items-center justify-between text-[11px]">
                            <span className="font-bold text-black">{rev.userName}</span>
                            <span className="font-bold text-amber-600">
                              {'★'.repeat(rev.rating)}
                            </span>
                          </div>
                          <p className="text-[11px] text-gray-600">{rev.comment}</p>
                        </div>
                      ))}
                    </div>
                  )}

                  {user ? (
                    <form onSubmit={handleSubmitReview} className="space-y-2 pt-2 border-t border-[#E5E5E5]">
                      <div className="flex items-center gap-1">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-gray-600 mr-1">
                          Your Rating:
                        </span>
                        {[1, 2, 3, 4, 5].map((star) => (
                          <button
                            key={star}
                            type="button"
                            onClick={() => setReviewRating(star)}
                            className={`text-sm ${
                              star <= reviewRating ? 'text-amber-500' : 'text-gray-300'
                            }`}
                          >
                            ★
                          </button>
                        ))}
                      </div>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          required
                          minLength={3}
                          value={reviewComment}
                          onChange={(e) => setReviewComment(e.target.value)}
                          placeholder="Share your experience..."
                          className="flex-1 px-2.5 py-1.5 text-xs bg-white border border-[#DCDCDC] rounded-xs focus:outline-none focus:border-black"
                        />
                        <button
                          type="submit"
                          disabled={isSubmittingReview}
                          className="px-3 py-1.5 bg-[#1C1C1A] hover:bg-black text-white text-[10px] font-bold uppercase tracking-wider rounded-xs disabled:opacity-50"
                        >
                          {isSubmittingReview ? 'Saving...' : 'Post'}
                        </button>
                      </div>
                    </form>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setIsProfileOpen(true)}
                      className="text-[11px] font-bold uppercase tracking-wider text-black underline"
                    >
                      Sign in to write a review
                    </button>
                  )}
                </div>
              )}

              <div className="pt-2 text-2xl sm:text-3xl font-serif font-bold text-[#111111]">
                ₹ {selectedProduct.price}
              </div>

            </div>

            <div className="space-y-3 pt-4 border-t border-[#EEEEEE]">
              <div className="grid grid-cols-2 gap-3">
                <button
                  onClick={() => addToCart(selectedProduct, 1)}
                  className="py-3 px-4 rounded-xs bg-[#E3E3E3] hover:bg-[#D5D5D5] text-black text-xs font-bold tracking-super uppercase transition-colors"
                >
                  ADD TO CART
                </button>

                <button
                  onClick={handleBuyNow}
                  className="py-3 px-4 rounded-xs bg-[#FDE7B8] hover:bg-[#FCD79B] text-black text-xs font-bold tracking-super uppercase transition-colors shadow-2xs"
                >
                  BUY NOW
                </button>
              </div>

              <button
                onClick={() => openCustomisation(selectedProduct)}
                className="w-full py-3 px-4 rounded-xs bg-[#FDE7B8] hover:bg-[#FCD79B] text-black text-xs font-bold tracking-super uppercase transition-colors shadow-2xs"
              >
                CUSTOMISATION
              </button>
            </div>

          </div>

        </div>

      </div>
    </div>
  );
};
