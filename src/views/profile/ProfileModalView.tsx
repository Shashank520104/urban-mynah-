import React, { useEffect, useRef, useState } from 'react';
import {
  X,
  Heart,
  Phone,
  Mail,
  User,
  Shield,
  LogOut,
  Users,
  Lock,
  ShoppingBag,
  PlusCircle,
  Trash2,
  Package,
  Pencil,
  ClipboardList,
  Upload,
  Sparkles,
} from 'lucide-react';
import { useShopController } from '../../controllers/useShopController';
import { useAuthController } from '../../controllers/useAuthController';
import { Role } from '../../models/authModel';
import {
  BadgeType,
  CATEGORIES,
  CategoryType,
  formatCategoryLabel,
} from '../../models/productModel';
import { uploadProductImageApi } from '../../models/productApiModel';
import {
  CustomisationRecord,
  OrderRecord,
  OrderStatus,
  fetchAllOrdersApi,
  fetchCustomisationsApi,
  fetchMyOrdersApi,
  forgotPasswordApi,
  resetPasswordApi,
  updateCustomisationStatusApi,
  updateOrderStatusApi,
  verifyOrderPaymentApi,
} from '../../services/api';

export const ProfileModalView: React.FC = () => {
  const {
    isProfileOpen,
    setIsProfileOpen,
    setIsCartOpen,
    cartItemCount,
    wishlist,
    allProducts,
    openProductDetail,
    toggleWishlist,
    publishNewProduct,
    editCatalogProduct,
    removeCatalogProduct,
  } = useShopController();

  const {
    user,
    token,
    isLoading,
    authError,
    authSuccess,
    usersList,
    rbacStatus,
    clearMessages,
    login,
    register,
    logout,
    checkManagerDashboard,
    loadAllUsers,
    changeRole,
  } = useAuthController();

  const [authTab, setAuthTab] = useState<'login' | 'register' | 'forgot'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [resetStep, setResetStep] = useState<1 | 2>(1);
  const [resetOtp, setResetOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [resetBusy, setResetBusy] = useState(false);
  const [resetFeedback, setResetFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const [adminTab, setAdminTab] = useState<'users' | 'products' | 'orders' | 'customisations'>('products');
  const [myOrders, setMyOrders] = useState<OrderRecord[]>([]);
  const [allOrders, setAllOrders] = useState<OrderRecord[]>([]);
  const [customisations, setCustomisations] = useState<CustomisationRecord[]>([]);
  const ordersSectionRef = useRef<HTMLDivElement | null>(null);
  const [prodName, setProdName] = useState('');
  const [prodPrice, setProdPrice] = useState('');
  const [prodCategory, setProdCategory] = useState<CategoryType>('WALL HANGING');
  const [prodDesc, setProdDesc] = useState('');
  const [prodImage, setProdImage] = useState('');
  const [prodTag, setProdTag] = useState<string>('Latest release');
  const [prodMsg, setProdMsg] = useState<string | null>(null);
  const [editingProdId, setEditingProdId] = useState<string | null>(null);
  const [isUploadingImg, setIsUploadingImg] = useState(false);

  useEffect(() => {
    if (!isProfileOpen || !user || !token) return;

    if (user.role === 'ADMIN') {
      loadAllUsers();
      fetchAllOrdersApi(token).then(setAllOrders);
      fetchCustomisationsApi(token).then(setCustomisations);
    } else if (user.role === 'MANAGER') {
      fetchAllOrdersApi(token).then(setAllOrders);
      fetchCustomisationsApi(token).then(setCustomisations);
    } else {
      fetchMyOrdersApi(token).then(setMyOrders);
    }
  }, [isProfileOpen, user?.role, token]);

  if (!isProfileOpen) return null;

  const wishlistedProducts = allProducts.filter((p) => wishlist.includes(p.id));

  const getInitials = (fullName: string) => {
    const parts = fullName.trim().split(/\s+/);
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    }
    return fullName.slice(0, 2).toUpperCase();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (authTab === 'login') {
      const ok = await login(email, password);
      if (ok) {
        setPassword('');
      }
    } else {
      const ok = await register(name, email, password);
      if (ok) {
        setAuthTab('login');
        setPassword('');
      }
    }
  };

  const handlePublishProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setProdMsg(null);

    const payload = {
      name: prodName,
      price: Number(prodPrice),
      category: prodCategory,
      description: prodDesc,
      image: prodImage,
      tag: prodTag === 'NONE' ? null : (prodTag as BadgeType),
    };

    const result = editingProdId
      ? await editCatalogProduct(token, editingProdId, payload)
      : await publishNewProduct(token, payload);

    if (result.success) {
      setProdMsg(
        result.message ||
          (editingProdId ? 'Product updated!' : 'Product published!')
      );
      setEditingProdId(null);
      setProdName('');
      setProdPrice('');
      setProdDesc('');
      setProdImage('');
    } else {
      setProdMsg(result.message || 'Action failed.');
    }
  };

  const startEditProduct = (p: (typeof allProducts)[number]) => {
    setEditingProdId(p.id);
    setProdName(p.name);
    setProdPrice(String(p.price));
    setProdCategory(p.category);
    setProdDesc(p.description);
    setProdImage(p.image);
    setProdTag(p.tag || 'NONE');
    setProdMsg(null);
  };

  const cancelEditProduct = () => {
    setEditingProdId(null);
    setProdName('');
    setProdPrice('');
    setProdDesc('');
    setProdImage('');
    setProdTag('Latest release');
  };

  const handleImageFileChange = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file || !token) return;
    setIsUploadingImg(true);
    setProdMsg(null);
    try {
      const res = await uploadProductImageApi(token, file);
      if (res.success && res.url) {
        setProdImage(res.url);
        setProdMsg('Photo uploaded! Ready to publish.');
      } else {
        setProdMsg(res.message || 'Image upload failed.');
      }
    } catch {
      setProdMsg('Could not upload image.');
    } finally {
      setIsUploadingImg(false);
    }
  };

  const handleDeleteProduct = async (productId: string) => {
    if (!token) return;
    setProdMsg(null);
    const result = await removeCatalogProduct(token, productId);
    if (result.success) {
      setProdMsg(result.message || 'Product deleted.');
    } else {
      setProdMsg(result.message || 'Could not delete product.');
    }
  };

  const handleOrderStatusChange = async (
    orderId: string,
    newStatus: OrderStatus
  ) => {
    if (!token) return;
    const res = await updateOrderStatusApi(token, orderId, newStatus);
    if (res.success && res.order) {
      setAllOrders((prev) =>
        prev.map((o) => (o.id === orderId ? res.order! : o))
      );
    }
  };

  const handleVerifyOrderPayment = async (orderId: string) => {
    if (!token) return;
    const res = await verifyOrderPaymentApi(token, orderId);
    if (res.success && res.order) {
      setAllOrders((prev) =>
        prev.map((o) => (o.id === orderId ? res.order! : o))
      );
    }
  };

  const handleCustomisationStatusChange = async (
    id: string,
    status: 'NEW' | 'IN_PROGRESS' | 'COMPLETED'
  ) => {
    if (!token) return;
    const res = await updateCustomisationStatusApi(token, id, status);
    if (res.success && res.customisation) {
      setCustomisations((prev) =>
        prev.map((c) => (c.id === id ? res.customisation! : c))
      );
    }
  };

  const formatCustomKey = (key: string): string => {
    const map: Record<string, string> = {
      preferredSize: 'Size',
      stoneChoice: 'Crystal',
      favoriteCharacter: 'Character',
      aestheticStyle: 'Style',
      packSize: 'Pack',
      sideBangles: 'Side Bangles',
      colour: 'Colour',
      coverage: 'Coverage',
    };
    return map[key] || key;
  };

  return (
    <div
      onClick={() => setIsProfileOpen(false)}
      className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="My Account"
        className="w-full max-w-xl bg-white shadow-2xl rounded-xs overflow-hidden animate-in fade-in duration-150 max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >

        <div className="p-4 sm:p-5 border-b border-[#E0E0E0] bg-[#EFEFEF] flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            <User className="w-4 h-4 text-black" />
            <span className="text-xs font-bold tracking-super text-black uppercase">
              MY ACCOUNT
            </span>
          </div>
          <button
            onClick={() => setIsProfileOpen(false)}
            aria-label="Close Profile Modal"
            className="p-1 rounded-full hover:bg-gray-300 text-black transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 sm:p-6 space-y-6 overflow-y-auto">

          {!user ? (
            <div className="p-4 bg-[#F9F9F9] border border-[#E5E5E5] rounded-xs space-y-4">
              <div className="flex gap-4 border-b border-[#E5E5E5] pb-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setAuthTab('login');
                    setResetFeedback(null);
                    clearMessages();
                  }}
                  className={`text-xs font-bold uppercase tracking-widest pb-1 border-b-2 transition-colors ${
                    authTab === 'login'
                      ? 'border-black text-black'
                      : 'border-transparent text-gray-400 hover:text-black'
                  }`}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAuthTab('register');
                    setResetFeedback(null);
                    clearMessages();
                  }}
                  className={`text-xs font-bold uppercase tracking-widest pb-1 border-b-2 transition-colors ${
                    authTab === 'register'
                      ? 'border-black text-black'
                      : 'border-transparent text-gray-400 hover:text-black'
                  }`}
                >
                  Create Account
                </button>
              </div>

              {authError && (
                <div className="p-2.5 bg-red-50 border border-red-200 text-red-700 text-[11px] rounded-xs">
                  {authError}
                </div>
              )}

              {authSuccess && (
                <div className="p-2.5 bg-green-50 border border-green-200 text-green-700 text-[11px] rounded-xs">
                  {authSuccess}
                </div>
              )}

              {resetFeedback && (
                <div
                  className={`p-2.5 border text-[11px] rounded-xs ${
                    resetFeedback.type === 'success'
                      ? 'bg-green-50 border-green-200 text-green-700'
                      : 'bg-red-50 border-red-200 text-red-700'
                  }`}
                >
                  {resetFeedback.text}
                </div>
              )}

              {authTab === 'forgot' ? (
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    setResetFeedback(null);
                    setResetBusy(true);
                    if (resetStep === 1) {
                      const res = await forgotPasswordApi(email);
                      setResetBusy(false);
                      if (res.success) {
                        setResetFeedback({ type: 'success', text: res.message });
                        setResetStep(2);
                      } else {
                        setResetFeedback({ type: 'error', text: res.message });
                      }
                    } else {
                      const res = await resetPasswordApi(email, resetOtp, newPassword);
                      setResetBusy(false);
                      if (res.success) {
                        setResetFeedback({ type: 'success', text: res.message });
                        setResetOtp('');
                        setNewPassword('');
                        setPassword('');
                        setResetStep(1);
                        setAuthTab('login');
                      } else {
                        setResetFeedback({ type: 'error', text: res.message });
                      }
                    }
                  }}
                  className="space-y-3"
                >
                  <div className="text-xs font-bold uppercase tracking-widest text-black">
                    Reset Your Password
                  </div>
                  <p className="text-[11px] text-gray-600 leading-relaxed">
                    {resetStep === 1
                      ? 'Enter your registered email address and we will send a 6-digit verification code to your inbox.'
                      : 'Enter the 6-digit code sent to your email along with your new password.'}
                  </p>

                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-widest text-gray-600 mb-1">
                      Email Address
                    </label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="w-full px-3 py-2 text-xs bg-white border border-[#DCDCDC] rounded-xs focus:outline-none focus:border-black"
                    />
                  </div>

                  {resetStep === 2 && (
                    <>
                      <div>
                        <label className="block text-[10px] font-bold uppercase tracking-widest text-gray-600 mb-1">
                          6-Digit Verification Code
                        </label>
                        <input
                          type="text"
                          required
                          minLength={6}
                          maxLength={6}
                          value={resetOtp}
                          onChange={(e) => setResetOtp(e.target.value)}
                          placeholder="123456"
                          className="w-full px-3 py-2 text-xs bg-white border border-[#DCDCDC] rounded-xs focus:outline-none focus:border-black tracking-widest"
                        />
                      </div>

                      <div>
                        <label className="block text-[10px] font-bold uppercase tracking-widest text-gray-600 mb-1">
                          New Password
                        </label>
                        <input
                          type="password"
                          required
                          minLength={6}
                          value={newPassword}
                          onChange={(e) => setNewPassword(e.target.value)}
                          placeholder="Minimum 6 characters"
                          className="w-full px-3 py-2 text-xs bg-white border border-[#DCDCDC] rounded-xs focus:outline-none focus:border-black"
                        />
                      </div>
                    </>
                  )}

                  <button
                    type="submit"
                    disabled={resetBusy}
                    className="w-full py-2.5 bg-[#1C1C1A] hover:bg-black text-white text-xs font-bold uppercase tracking-widest rounded-xs disabled:opacity-50 flex items-center justify-center gap-2"
                  >
                    <Lock className="w-3.5 h-3.5" />
                    <span>
                      {resetBusy
                        ? 'Please wait...'
                        : resetStep === 1
                        ? 'Send Reset Code'
                        : 'Update Password'}
                    </span>
                  </button>

                  <div className="flex items-center justify-between pt-1 text-[11px]">
                    <button
                      type="button"
                      onClick={() => {
                        setAuthTab('login');
                        setResetStep(1);
                        setResetFeedback(null);
                      }}
                      className="text-gray-600 hover:text-black underline"
                    >
                      Back to Sign In
                    </button>
                    {resetStep === 2 && (
                      <button
                        type="button"
                        onClick={() => {
                          setResetStep(1);
                          setResetFeedback(null);
                        }}
                        className="text-gray-600 hover:text-black underline"
                      >
                        Resend Code
                      </button>
                    )}
                  </div>
                </form>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-3">
                  {authTab === 'register' && (
                    <div>
                      <label className="block text-[10px] font-bold uppercase tracking-widest text-gray-600 mb-1">
                        Full Name
                      </label>
                      <input
                        type="text"
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Rohan Sharma"
                        className="w-full px-3 py-2 text-xs bg-white border border-[#DCDCDC] rounded-xs focus:outline-none focus:border-black"
                      />
                    </div>
                  )}

                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-widest text-gray-600 mb-1">
                      Email Address
                    </label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="w-full px-3 py-2 text-xs bg-white border border-[#DCDCDC] rounded-xs focus:outline-none focus:border-black"
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="block text-[10px] font-bold uppercase tracking-widest text-gray-600">
                        Password
                      </label>
                      {authTab === 'login' && (
                        <button
                          type="button"
                          onClick={() => {
                            clearMessages();
                            setResetFeedback(null);
                            setResetStep(1);
                            setAuthTab('forgot');
                          }}
                          className="text-[11px] text-gray-600 hover:text-black underline"
                        >
                          Forgot Password?
                        </button>
                      )}
                    </div>
                    <input
                      type="password"
                      required
                      minLength={6}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Minimum 6 characters"
                      className="w-full px-3 py-2 text-xs bg-white border border-[#DCDCDC] rounded-xs focus:outline-none focus:border-black"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={isLoading}
                    className="w-full py-2.5 bg-[#1C1C1A] hover:bg-black text-white text-xs font-bold uppercase tracking-widest rounded-xs disabled:opacity-50 flex items-center justify-center gap-2"
                  >
                    <Lock className="w-3.5 h-3.5" />
                    <span>
                      {isLoading
                        ? 'Please wait...'
                        : authTab === 'login'
                        ? 'Sign In'
                        : 'Create Account'}
                    </span>
                  </button>
                </form>
              )}
            </div>
          ) : (
            <div className="space-y-4">

              <div className="p-4 bg-[#F9F9F9] border border-[#E5E5E5] rounded-xs flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-12 h-12 rounded-full bg-[#FDE7B8] text-black font-bold flex items-center justify-center text-base shrink-0">
                    {getInitials(user.name)}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-black truncate">
                        {user.name}
                      </h4>
                      {user.role !== 'USER' && (
                        <span className="text-[10px] font-bold uppercase tracking-wider bg-[#FDE7B8] text-[#1C1C1A] px-2 py-0.5 rounded-full">
                          {user.role}
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-gray-500 truncate">
                      {user.email}
                    </p>
                  </div>
                </div>

                <button
                  onClick={logout}
                  className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-gray-600 hover:text-red-600 px-2.5 py-1.5 border border-[#DCDCDC] rounded-xs bg-white"
                  title="Sign Out"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Sign Out</span>
                </button>
              </div>

              {user.role === 'USER' && (
                <div className="space-y-3">
                  <div className="p-4 bg-[#FAF9F7] border border-[#E8E8E8] rounded-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <h4 className="text-xs font-bold uppercase tracking-wider text-black">
                        Your Studio Bag & Orders
                      </h4>
                      <p className="text-[11px] text-gray-500">
                        {cartItemCount > 0
                          ? `You have ${cartItemCount} item(s) ready in your bag.`
                          : 'Browse handcrafted pieces and add items to your bag.'}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setIsProfileOpen(false);
                          setIsCartOpen(true);
                        }}
                        className="px-3 py-1.5 bg-[#1C1C1A] hover:bg-black text-white text-[10px] font-bold uppercase tracking-wider rounded-xs flex items-center gap-1.5"
                      >
                        <ShoppingBag className="w-3.5 h-3.5" />
                        <span>Go to Bag / Cart</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          ordersSectionRef.current?.scrollIntoView({
                            behavior: 'smooth',
                            block: 'nearest',
                          });
                        }}
                        className="px-3 py-1.5 bg-white hover:bg-[#FDE7B8] border border-[#DCDCDC] hover:border-black text-[#1C1C1A] text-[10px] font-bold uppercase tracking-wider rounded-xs flex items-center gap-1.5 transition-colors"
                      >
                        <ClipboardList className="w-3.5 h-3.5" />
                        <span>Go to Orders</span>
                      </button>
                    </div>
                  </div>

                  <div
                    ref={ordersSectionRef}
                    className="p-4 bg-[#FAF9F7] border border-[#E8E8E8] rounded-xs space-y-2.5"
                  >
                    <h4 className="text-xs font-bold uppercase tracking-widest text-black flex items-center gap-1.5">
                      <ClipboardList className="w-4 h-4 text-[#1C1C1A]" />
                      <span>My Orders ({myOrders.length})</span>
                    </h4>

                    {myOrders.length === 0 ? (
                      <p className="text-[11px] text-gray-400 uppercase tracking-wider text-center py-2">
                        No orders placed yet.
                      </p>
                    ) : (
                      <div className="space-y-2 max-h-44 overflow-y-auto pr-1">
                        {myOrders.map((ord) => (
                          <div
                            key={ord.id}
                            className="p-2.5 bg-white border border-[#E5E5E5] rounded-xs space-y-1 text-xs"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-mono font-bold text-black text-[11px]">
                                {ord.id}
                              </span>
                              <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-[#FDE7B8] text-[#1C1C1A]">
                                {ord.orderStatus}
                              </span>
                            </div>
                            <div className="text-[10px] text-gray-500">
                              {ord.items.map((i) => `${i.name} ×${i.quantity}`).join(', ')}
                            </div>
                            <div className="flex items-center justify-between text-[11px] font-bold text-black pt-1">
                              <span>₹ {ord.totalAmount}</span>
                              <span className="text-[10px] font-normal text-gray-500">
                                {ord.paymentMethod} · {ord.paymentStatus}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {(user.role === 'ADMIN' || user.role === 'MANAGER') && (
                <div className="p-4 bg-[#FAF9F7] border border-[#E8E8E8] rounded-xs space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-bold uppercase tracking-widest text-black flex items-center gap-1.5">
                      <Shield className="w-4 h-4 text-[#1C1C1A]" />
                      <span>
                        {user.role === 'ADMIN'
                          ? 'Admin Management Console'
                          : 'Manager Console'}
                      </span>
                    </h4>

                    <div className="flex gap-2">
                      {user.role === 'MANAGER' && (
                        <button
                          type="button"
                          onClick={checkManagerDashboard}
                          className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider bg-white border border-[#DCDCDC] hover:border-black rounded-xs"
                        >
                          Studio Reports
                        </button>
                      )}
                      {user.role === 'ADMIN' && (
                        <button
                          type="button"
                          onClick={loadAllUsers}
                          className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider bg-[#FDE7B8] hover:bg-[#FCD79B] text-[#1C1C1A] rounded-xs flex items-center gap-1"
                        >
                          <Users className="w-3 h-3" />
                          <span>Refresh Users</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {rbacStatus && (
                    <div className="p-2.5 bg-white border border-[#E0E0E0] rounded-xs text-[11px] font-mono text-[#1C1C1A]">
                      {rbacStatus}
                    </div>
                  )}

                  {user.role === 'MANAGER' && (
                    <div className="space-y-2 pt-2 border-t border-[#E5E5E5]">
                      <p className="text-[10px] font-bold uppercase tracking-widest text-gray-500">
                        Customer Orders ({allOrders.length})
                      </p>
                      <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                        {allOrders.map((ord) => (
                          <div
                            key={ord.id}
                            className="p-2 bg-white border border-[#E5E5E5] rounded-xs flex items-center justify-between gap-2 text-xs"
                          >
                            <div className="min-w-0">
                              <span className="font-mono font-bold text-black block truncate text-[11px]">
                                {ord.id} · ₹ {ord.totalAmount}
                              </span>
                              <span className="text-[10px] text-gray-500 block truncate">
                                {ord.customerDetails?.name || 'Guest'}
                              </span>
                            </div>
                            <select
                              value={ord.orderStatus}
                              onChange={(e) =>
                                handleOrderStatusChange(
                                  ord.id,
                                  e.target.value as OrderStatus
                                )
                              }
                              className="text-[10px] font-bold uppercase tracking-wider px-2 py-1 border border-[#DCDCDC] rounded-xs bg-[#FAF9F7] focus:outline-none focus:border-black"
                            >
                              <option value="PENDING">PENDING</option>
                              <option value="CONFIRMED">CONFIRMED</option>
                              <option value="SHIPPED">SHIPPED</option>
                              <option value="DELIVERED">DELIVERED</option>
                            </select>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {user.role === 'ADMIN' && (
                    <div className="space-y-3 pt-2 border-t border-[#E5E5E5]">

                      <div className="flex gap-3 border-b border-[#E5E5E5] pb-2">
                        <button
                          type="button"
                          onClick={() => setAdminTab('products')}
                          className={`text-[11px] font-bold uppercase tracking-widest flex items-center gap-1 pb-1 border-b-2 ${
                            adminTab === 'products'
                              ? 'border-black text-black'
                              : 'border-transparent text-gray-400 hover:text-black'
                          }`}
                        >
                          <Package className="w-3.5 h-3.5" />
                          <span>Products ({allProducts.length})</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setAdminTab('orders')}
                          className={`text-[11px] font-bold uppercase tracking-widest flex items-center gap-1 pb-1 border-b-2 ${
                            adminTab === 'orders'
                              ? 'border-black text-black'
                              : 'border-transparent text-gray-400 hover:text-black'
                          }`}
                        >
                          <ClipboardList className="w-3.5 h-3.5" />
                          <span>Orders ({allOrders.length})</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setAdminTab('customisations')}
                          className={`text-[11px] font-bold uppercase tracking-widest flex items-center gap-1 pb-1 border-b-2 ${
                            adminTab === 'customisations'
                              ? 'border-black text-black'
                              : 'border-transparent text-gray-400 hover:text-black'
                          }`}
                        >
                          <Sparkles className="w-3.5 h-3.5" />
                          <span>Custom ({customisations.length})</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setAdminTab('users')}
                          className={`text-[11px] font-bold uppercase tracking-widest flex items-center gap-1 pb-1 border-b-2 ${
                            adminTab === 'users'
                              ? 'border-black text-black'
                              : 'border-transparent text-gray-400 hover:text-black'
                          }`}
                        >
                          <Users className="w-3.5 h-3.5" />
                          <span>Users ({usersList.length})</span>
                        </button>
                      </div>

                      {adminTab === 'products' && (
                        <div className="space-y-3">
                          <form
                            onSubmit={handlePublishProduct}
                            className="p-3 bg-white border border-[#E5E5E5] rounded-xs space-y-2.5"
                          >
                            <div className="flex items-center justify-between">
                              <p className="text-[10px] font-bold uppercase tracking-widest text-black flex items-center gap-1">
                                <PlusCircle className="w-3.5 h-3.5" />
                                <span>
                                  {editingProdId
                                    ? 'Edit Published Product'
                                    : 'Publish New Product'}
                                </span>
                              </p>
                              {editingProdId && (
                                <button
                                  type="button"
                                  onClick={cancelEditProduct}
                                  className="text-[10px] font-bold uppercase text-gray-500 hover:text-black underline"
                                >
                                  Cancel Edit
                                </button>
                              )}
                            </div>

                            {prodMsg && (
                              <div className="p-2 bg-[#FAF8F5] border border-[#FDE7B8] text-[11px] text-[#1C1C1A] rounded-xs">
                                {prodMsg}
                              </div>
                            )}

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                              <input
                                type="text"
                                required
                                value={prodName}
                                onChange={(e) => setProdName(e.target.value)}
                                placeholder="Product Name"
                                className="px-2.5 py-1.5 text-xs bg-[#FAF9F7] border border-[#DCDCDC] rounded-xs focus:outline-none focus:border-black"
                              />
                              <input
                                type="number"
                                required
                                min={1}
                                value={prodPrice}
                                onChange={(e) => setProdPrice(e.target.value)}
                                placeholder="Price (₹)"
                                className="px-2.5 py-1.5 text-xs bg-[#FAF9F7] border border-[#DCDCDC] rounded-xs focus:outline-none focus:border-black"
                              />
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                              <select
                                value={prodCategory}
                                onChange={(e) =>
                                  setProdCategory(e.target.value as CategoryType)
                                }
                                className="px-2.5 py-1.5 text-xs bg-[#FAF9F7] border border-[#DCDCDC] rounded-xs focus:outline-none focus:border-black"
                              >
                                {CATEGORIES.map((cat) => (
                                  <option key={cat} value={cat}>
                                    {formatCategoryLabel(cat)}
                                  </option>
                                ))}
                              </select>
                              <select
                                value={prodTag}
                                onChange={(e) => setProdTag(e.target.value)}
                                className="px-2.5 py-1.5 text-xs bg-[#FAF9F7] border border-[#DCDCDC] rounded-xs focus:outline-none focus:border-black"
                              >
                                <option value="Latest release">Latest release</option>
                                <option value="Bestseller">Bestseller</option>
                                <option value="Most liked">Most liked</option>
                                <option value="NONE">No Tag</option>
                              </select>
                            </div>

                            <div className="flex items-center gap-2">
                              <input
                                type="text"
                                value={prodImage}
                                onChange={(e) => setProdImage(e.target.value)}
                                placeholder="Image URL or upload photo ->"
                                className="flex-1 px-2.5 py-1.5 text-xs bg-[#FAF9F7] border border-[#DCDCDC] rounded-xs focus:outline-none focus:border-black"
                              />
                              <label className="px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-wider bg-[#FDE7B8] hover:bg-[#FCD79B] text-[#1C1C1A] rounded-xs cursor-pointer flex items-center gap-1 shrink-0">
                                <Upload className="w-3 h-3" />
                                <span>
                                  {isUploadingImg ? 'Uploading...' : 'Upload'}
                                </span>
                                <input
                                  type="file"
                                  accept="image/*"
                                  onChange={handleImageFileChange}
                                  className="hidden"
                                />
                              </label>
                            </div>

                            <textarea
                              required
                              rows={2}
                              value={prodDesc}
                              onChange={(e) => setProdDesc(e.target.value)}
                              placeholder="Product description..."
                              className="w-full px-2.5 py-1.5 text-xs bg-[#FAF9F7] border border-[#DCDCDC] rounded-xs focus:outline-none focus:border-black"
                            />

                            <button
                              type="submit"
                              className="w-full py-2 bg-[#1C1C1A] hover:bg-black text-white text-[11px] font-bold uppercase tracking-widest rounded-xs"
                            >
                              {editingProdId
                                ? 'Save Product Changes'
                                : 'Publish to Website'}
                            </button>
                          </form>

                          <div className="space-y-1.5 max-h-44 overflow-y-auto pr-1">
                            {allProducts.map((p) => (
                              <div
                                key={p.id}
                                className="p-2 bg-white border border-[#E5E5E5] rounded-xs flex items-center justify-between gap-2 text-xs"
                              >
                                <div className="flex items-center gap-2 min-w-0">
                                  <img
                                    src={p.image}
                                    alt={p.name}
                                    className="w-8 h-8 object-cover rounded-xs shrink-0"
                                  />
                                  <div className="min-w-0">
                                    <span className="font-bold text-black block truncate text-[11px]">
                                      {p.name}
                                    </span>
                                    <span className="text-[10px] text-gray-500 block truncate">
                                      ₹ {p.price} · {formatCategoryLabel(p.category)}
                                    </span>
                                  </div>
                                </div>
                                <div className="flex items-center gap-1.5 shrink-0">
                                  <button
                                    type="button"
                                    onClick={() => startEditProduct(p)}
                                    className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-black hover:bg-gray-100 border border-[#DCDCDC] rounded-xs flex items-center gap-1"
                                    title="Edit product"
                                  >
                                    <Pencil className="w-3 h-3" />
                                    <span>Edit</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteProduct(p.id)}
                                    className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-red-600 hover:bg-red-50 border border-red-200 rounded-xs flex items-center gap-1"
                                    title="Delete product"
                                  >
                                    <Trash2 className="w-3 h-3" />
                                    <span>Delete</span>
                                  </button>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {adminTab === 'orders' && (
                        <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                          {allOrders.length === 0 ? (
                            <p className="text-[11px] text-gray-400 uppercase tracking-wider text-center py-3">
                              No customer orders yet.
                            </p>
                          ) : (
                            allOrders.map((ord) => (
                              <div
                                key={ord.id}
                                className="p-2.5 bg-white border border-[#E5E5E5] rounded-xs space-y-1.5 text-xs"
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <span className="font-mono font-bold text-black text-[11px]">
                                    {ord.id}
                                  </span>
                                  <select
                                    value={ord.orderStatus}
                                    onChange={(e) =>
                                      handleOrderStatusChange(
                                        ord.id,
                                        e.target.value as OrderStatus
                                      )
                                    }
                                    className="text-[10px] font-bold uppercase tracking-wider px-2 py-1 border border-[#DCDCDC] rounded-xs bg-[#FAF9F7] focus:outline-none focus:border-black"
                                  >
                                    <option value="PENDING">PENDING</option>
                                    <option value="CONFIRMED">CONFIRMED</option>
                                    <option value="SHIPPED">SHIPPED</option>
                                    <option value="DELIVERED">DELIVERED</option>
                                  </select>
                                </div>
                                {ord.customerDetails && (
                                  <div className="text-[10px] text-gray-600">
                                    {ord.customerDetails.name} ·{' '}
                                    {ord.customerDetails.phone} ·{' '}
                                    {ord.customerDetails.address},{' '}
                                    {ord.customerDetails.city} -{' '}
                                    {ord.customerDetails.pincode}
                                  </div>
                                )}
                                <div className="text-[10px] text-gray-500">
                                  {ord.items
                                    .map((i) => `${i.name} ×${i.quantity}`)
                                    .join(', ')}
                                </div>
                                <div className="flex items-center justify-between text-[11px] font-bold text-black">
                                  <span>₹ {ord.totalAmount}</span>
                                  <span className="text-[10px] font-normal text-gray-500">
                                    {ord.paymentMethod} · {ord.paymentStatus}
                                    {ord.utrNumber ? ` · UTR: ${ord.utrNumber}` : ''}
                                  </span>
                                </div>
                                {ord.paymentStatus !== 'PAID' && (
                                  <button
                                    type="button"
                                    onClick={() => handleVerifyOrderPayment(ord.id)}
                                    className="w-full mt-1 py-1 text-[10px] font-bold uppercase tracking-wider bg-[#FDE7B8] hover:bg-[#FCD79B] text-black rounded-xs"
                                  >
                                    Verify Payment & Mark Paid
                                  </button>
                                )}
                              </div>
                            ))
                          )}
                        </div>
                      )}

                      {adminTab === 'customisations' && (
                        <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                          {customisations.length === 0 ? (
                            <p className="text-[11px] text-gray-400 uppercase tracking-wider text-center py-3">
                              No customisation requests yet.
                            </p>
                          ) : (
                            customisations.map((c) => (
                              <div
                                key={c.id}
                                className="p-2.5 bg-white border border-[#E5E5E5] rounded-xs space-y-1 text-xs"
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <div className="min-w-0">
                                    <span className="font-bold text-black text-[11px] uppercase block truncate">
                                      {c.productName}
                                    </span>
                                    <span className="text-[10px] text-gray-400">
                                      {formatCategoryLabel(c.category)} ·{' '}
                                      {new Date(c.createdAt).toLocaleDateString('en-IN', {
                                        day: '2-digit',
                                        month: 'short',
                                      })}
                                    </span>
                                  </div>
                                  <select
                                    value={c.status}
                                    onChange={(e) =>
                                      handleCustomisationStatusChange(
                                        c.id,
                                        e.target.value as 'NEW' | 'IN_PROGRESS' | 'COMPLETED'
                                      )
                                    }
                                    className="text-[10px] font-bold uppercase tracking-wider px-2 py-1 border border-[#DCDCDC] rounded-xs bg-[#FAF9F7] focus:outline-none focus:border-black shrink-0"
                                  >
                                    <option value="NEW">NEW</option>
                                    <option value="IN_PROGRESS">IN_PROGRESS</option>
                                    <option value="COMPLETED">COMPLETED</option>
                                  </select>
                                </div>
                                {Object.keys(c.details || {}).length > 0 && (
                                  <div className="text-[10px] text-gray-600">
                                    {Object.entries(c.details)
                                      .map(([k, v]) => `${formatCustomKey(k)}: ${v}`)
                                      .join(' · ')}
                                  </div>
                                )}
                                {c.note && (
                                  <p className="text-[10px] text-gray-500 italic">
                                    "{c.note}"
                                  </p>
                                )}
                              </div>
                            ))
                          )}
                        </div>
                      )}

                      {adminTab === 'users' && usersList.length > 0 && (
                        <div className="space-y-1.5 max-h-44 overflow-y-auto pr-1">
                          {usersList.map((u) => (
                            <div
                              key={u.id}
                              className="p-2 bg-white border border-[#E5E5E5] rounded-xs flex items-center justify-between gap-2 text-xs"
                            >
                              <div className="min-w-0">
                                <span className="font-bold text-black block truncate text-[11px]">
                                  {u.name}
                                </span>
                                <span className="text-[10px] text-gray-500 block truncate">
                                  {u.email}
                                </span>
                              </div>
                              <select
                                value={u.role}
                                onChange={(e) =>
                                  changeRole(u.id, e.target.value as Role)
                                }
                                className="text-[10px] font-bold uppercase tracking-wider px-2 py-1 border border-[#DCDCDC] rounded-xs bg-[#FAF9F7] focus:outline-none focus:border-black"
                              >
                                <option value="USER">USER</option>
                                <option value="MANAGER">MANAGER</option>
                                <option value="ADMIN">ADMIN</option>
                              </select>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-widest text-black flex items-center gap-1.5">
              <Heart className="w-4 h-4 text-red-500 fill-red-500" />
              <span>Saved Pieces ({wishlistedProducts.length})</span>
            </h4>

            {wishlistedProducts.length === 0 ? (
              <div className="p-4 bg-[#FAF9F7] rounded-xs text-center text-xs text-gray-400 uppercase tracking-wider">
                No pieces saved to your wishlist yet.
              </div>
            ) : (
              <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                {wishlistedProducts.map((p) => (
                  <div
                    key={p.id}
                    className="p-2.5 bg-[#FAF9F7] border border-[#E8E8E8] rounded-xs flex items-center justify-between gap-3 hover:border-black transition-colors"
                  >
                    <div
                      onClick={() => {
                        setIsProfileOpen(false);
                        openProductDetail(p);
                      }}
                      className="flex items-center gap-2.5 cursor-pointer flex-1 min-w-0"
                    >
                      <img
                        src={p.image}
                        alt={p.name}
                        className="w-10 h-10 object-cover rounded-xs"
                      />
                      <div className="truncate">
                        <span className="text-xs font-bold text-black uppercase block truncate">
                          {p.name}
                        </span>
                        <span className="text-[11px] text-gray-600">
                          ₹ {p.price}
                        </span>
                      </div>
                    </div>

                    <button
                      onClick={() => toggleWishlist(p.id)}
                      className="text-xs text-red-500 hover:underline p-1"
                      title="Remove from wishlist"
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="p-4 bg-[#FAF8F5] border border-[#FDE7B8] rounded-xs space-y-2 text-xs">
            <h5 className="font-bold text-black uppercase tracking-wider">
              Need Assistance with an Order?
            </h5>
            <p className="text-[11px] text-gray-600">
              Artisan Sriwani Choudhary is available for personal consultations,
              custom sizing, and order tracking.
            </p>
            <div className="pt-2 flex flex-wrap gap-4 text-[11px] font-bold text-[#1C1C1A]">
              <a
                href="https://wa.me/917019061213"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1.5 hover:underline text-[#128C7E]"
              >
                <Phone className="w-3.5 h-3.5" />
                <span>+91 70190 61213</span>
              </a>
              <a
                href="mailto:urbanmynah1805@gmail.com"
                className="flex items-center gap-1.5 hover:underline"
              >
                <Mail className="w-3.5 h-3.5" />
                <span>urbanmynah1805@gmail.com</span>
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
