import React, { useState, useEffect, useMemo } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { publicApi } from '../../api/public';
import { formatCurrency } from '../../lib/utils';
import {
  ShoppingBag,
  Search,
  Sparkles,
  Phone,
  Instagram,
  Send,
  ShieldCheck,
  Truck,
  RotateCcw,
  CreditCard,
  ChevronRight,
  ChevronLeft,
  X,
  Check,
  Layers,
  ArrowRight,
  Copy,
  Tag,
  AlertCircle,
  ExternalLink,
  Trash2,
  Plus,
  Minus,
  ShoppingCart,
  Percent,
  CheckCircle2,
  Heart,
  Ruler,
  HelpCircle,
  Share2,
  Package,
  Clock,
  Eye,
  SlidersHorizontal,
  RefreshCw,
  MessageCircle,
  Flame,
  Star,
  Bot,
  Scale,
  Share,
} from 'lucide-react';

interface StoreProfile {
  id: string;
  name: string;
  slug: string;
  description: string;
  notice: string;
  phone: string;
  instagram: string;
  telegram: string;
  card_number: string;
  card_holder: string;
  shipping: {
    default_fee: number;
    free_shipping_threshold: number;
    delivery_time: string;
  };
  flash_sale?: {
    enabled: boolean;
    title: string;
    discount_percent: number;
    ends_in_hours: number;
    badge: string;
  };
  stories?: Array<{
    id: string;
    title: string;
    cover: string;
    slides: Array<{
      image: string;
      caption: string;
      customer?: string;
    }>;
  }>;
  reviews?: Array<{
    id: string;
    author: string;
    city: string;
    rating: number;
    comment: string;
    date: string;
    verified_purchase: boolean;
    product_name: string;
    likes: number;
  }>;
  social_proof?: {
    enabled: boolean;
    recent_purchases: Array<{
      customer: string;
      city: string;
      product: string;
      time_ago: string;
    }>;
  };
  ai_stylist?: {
    enabled: boolean;
    title: string;
  };
}

interface StoreProductVariant {
  id: string;
  color?: string;
  size?: string;
  sku_suffix?: string;
  price_override?: string;
  available_stock: number;
}

interface StoreProduct {
  id: string;
  sku: string;
  name: string;
  description?: string;
  price: string;
  discount_price?: string;
  brand?: string;
  material?: string;
  season?: string;
  images: string[];
  category?: { id: string; name: string };
  total_available_stock: number;
  variants: StoreProductVariant[];
}

export interface CartItem {
  variantId: string;
  productId: string;
  productName: string;
  sku?: string;
  image?: string;
  color?: string;
  size?: string;
  unitPrice: number;
  quantity: number;
  availableStock: number;
}

export const PublicStorePage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  // Filters State
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [sort, setSort] = useState<'newest' | 'price_asc' | 'price_desc' | 'discount_desc' | 'popular'>('newest');
  const [inStockOnly, setInStockOnly] = useState(false);
  const [hasDiscountOnly, setHasDiscountOnly] = useState(false);
  const [priceRange, setPriceRange] = useState<'all' | 'under500' | '500to1000' | 'above1000'>('all');
  const [isFilterDrawerOpen, setIsFilterDrawerOpen] = useState(false);

  // Wishlist State (saved in localStorage)
  const [wishlist, setWishlist] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('cf_store_wishlist');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [showWishlistOnly, setShowWishlistOnly] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem('cf_store_wishlist', JSON.stringify(wishlist));
    } catch (e) {
      console.error('Failed to save wishlist', e);
    }
  }, [wishlist]);

  const toggleWishlist = (productId: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setWishlist((prev) =>
      prev.includes(productId) ? prev.filter((id) => id !== productId) : [...prev, productId]
    );
  };

  // Shopping Cart & Drawer State
  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem('cf_store_cart');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [addedToast, setAddedToast] = useState(false);

  // Cart Coupon State
  const [cartCouponCode, setCartCouponCode] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<{
    code: string;
    discountType: string;
    discountValue: string;
    discountAmount: number;
    description: string;
  } | null>(null);
  const [couponError, setCouponError] = useState<string | null>(null);
  const [isValidatingCoupon, setIsValidatingCoupon] = useState(false);

  // Delivery Method for Checkout
  const [shippingMethod, setShippingMethod] = useState<'post' | 'tipax' | 'courier'>('post');

  // Sync cart to localStorage
  useEffect(() => {
    try {
      localStorage.setItem('cf_store_cart', JSON.stringify(cart));
    } catch (e) {
      console.error('Failed to save cart', e);
    }
  }, [cart]);

  // Selected Product Modal & Gallery
  const [selectedProduct, setSelectedProduct] = useState<StoreProduct | null>(null);
  const [activeImageIdx, setActiveImageIdx] = useState<number>(0);
  const [selectedColor, setSelectedColor] = useState<string>('');
  const [selectedVariant, setSelectedVariant] = useState<StoreProductVariant | null>(null);
  const [quantity, setQuantity] = useState<number>(1);
  const [copiedLink, setCopiedLink] = useState(false);
  const [isSizeGuideOpen, setIsSizeGuideOpen] = useState(false);

  // Order Tracking Modal State
  const [isTrackingOpen, setIsTrackingOpen] = useState(false);
  const [trackingQuery, setTrackingQuery] = useState('');
  const [trackingLoading, setTrackingLoading] = useState(false);
  const [trackingResult, setTrackingResult] = useState<any | null>(null);
  const [trackingError, setTrackingError] = useState<string | null>(null);
  const [copiedTrackingCode, setCopiedTrackingCode] = useState(false);

  // Fast Checkout Drawer
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [checkoutForm, setCheckoutForm] = useState({
    fullName: '',
    phone: '',
    city: 'تهران',
    address: '',
    postalCode: '',
    notes: '',
  });
  const [checkoutError, setCheckoutError] = useState<string | null>(null);

  // Flash Sale Ticking Countdown State
  const [flashTimeLeft, setFlashTimeLeft] = useState<{ hours: number; minutes: number; seconds: number }>({
    hours: 13,
    minutes: 42,
    seconds: 19,
  });

  useEffect(() => {
    const timer = setInterval(() => {
      setFlashTimeLeft((prev) => {
        if (prev.seconds > 0) return { ...prev, seconds: prev.seconds - 1 };
        if (prev.minutes > 0) return { ...prev, minutes: prev.minutes - 1, seconds: 59 };
        if (prev.hours > 0) return { ...prev, hours: prev.hours - 1, minutes: 59, seconds: 59 };
        return { hours: 23, minutes: 59, seconds: 59 };
      });
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Instagram Stories Player State
  const [activeStoryIdx, setActiveStoryIdx] = useState<number | null>(null);
  const [activeSlideIdx, setActiveSlideIdx] = useState<number>(0);

  // AI Fashion Stylist Widget State
  const [isAiStylistOpen, setIsAiStylistOpen] = useState(false);
  const [stylistHeight, setStylistHeight] = useState(175);
  const [stylistWeight, setStylistWeight] = useState(72);
  const [stylistFit, setStylistFit] = useState<'fit' | 'regular' | 'oversize'>('regular');
  const [aiRecommendation, setAiRecommendation] = useState<{
    size: string;
    description: string;
    outfitNotes: string;
  } | null>(null);

  // Live Social Proof Purchases Ticker
  const [socialProofIdx, setSocialProofIdx] = useState(0);
  const [showSocialProofToast, setShowSocialProofToast] = useState(true);

  // Review Submission Modal State
  const [isSubmitReviewOpen, setIsSubmitReviewOpen] = useState(false);
  const [reviewAuthor, setNewReviewAuthor] = useState('');
  const [reviewCity, setNewReviewCity] = useState('تهران');
  const [reviewRating, setNewReviewRating] = useState(5);
  const [reviewComment, setNewReviewComment] = useState('');
  const [reviewProduct, setNewReviewProduct] = useState('هودی کلاه‌دار پاییزه');
  const [reviewSuccessToast, setReviewSuccessToast] = useState(false);

  // Product Comparison State
  const [compareProductA, setCompareProductA] = useState<StoreProduct | null>(null);
  const [compareProductB, setCompareProductB] = useState<StoreProduct | null>(null);
  const [isCompareOpen, setIsCompareOpen] = useState(false);

  // Floating Support Hub State
  const [isSupportHubOpen, setIsSupportHubOpen] = useState(false);

  // 1. Fetch Store Profile
  const { data: store } = useQuery<StoreProfile>({
    queryKey: ['public-store-profile'],
    queryFn: async () => {
      const res = await publicApi.getStoreProfile();
      return res.data;
    },
  });

  // 2. Fetch Categories
  const { data: categories = [] } = useQuery({
    queryKey: ['public-store-categories'],
    queryFn: async () => {
      const res = await publicApi.getStoreCategories();
      return res.data;
    },
  });

  // Price bounds helper
  const { minPriceVal, maxPriceVal } = useMemo(() => {
    if (priceRange === 'under500') return { minPriceVal: undefined, maxPriceVal: 500000 };
    if (priceRange === '500to1000') return { minPriceVal: 500000, maxPriceVal: 1000000 };
    if (priceRange === 'above1000') return { minPriceVal: 1000000, maxPriceVal: undefined };
    return { minPriceVal: undefined, maxPriceVal: undefined };
  }, [priceRange]);

  // 3. Fetch Products with rich filters
  const { data: products = [], isLoading: isLoadingProducts } = useQuery<StoreProduct[]>({
    queryKey: [
      'public-store-products',
      {
        selectedCategory,
        search,
        sort,
        inStockOnly,
        hasDiscountOnly,
        minPriceVal,
        maxPriceVal,
      },
    ],
    queryFn: async () => {
      const res = await publicApi.getStoreProducts({
        category_id: selectedCategory !== 'all' ? selectedCategory : undefined,
        search: search || undefined,
        sort,
        in_stock_only: inStockOnly || undefined,
        has_discount: hasDiscountOnly || undefined,
        min_price: minPriceVal,
        max_price: maxPriceVal,
      });
      return res.data;
    },
  });

  // 4. Fetch Related Products when modal product is open
  const { data: relatedProducts = [] } = useQuery<StoreProduct[]>({
    queryKey: ['public-store-related', selectedProduct?.id],
    queryFn: async () => {
      if (!selectedProduct) return [];
      const res = await publicApi.getRelatedProducts(selectedProduct.id, 4);
      return res.data;
    },
    enabled: !!selectedProduct,
  });

  // 5. Fetch Store FAQs
  const { data: faqs = [] } = useQuery({
    queryKey: ['public-store-faqs'],
    queryFn: async () => {
      const res = await publicApi.getStoreFaqs();
      return res.data;
    },
  });

  // Filter products by wishlist if active
  const displayedProducts = useMemo(() => {
    if (showWishlistOnly) {
      return products.filter((p) => wishlist.includes(p.id));
    }
    return products;
  }, [products, showWishlistOnly, wishlist]);

  // Auto-open product modal if URL has ?product=ID
  useEffect(() => {
    const prodId = searchParams.get('product');
    if (prodId && products.length > 0) {
      const p = products.find((item) => item.id === prodId);
      if (p) {
        openProductModal(p);
      }
    }
  }, [searchParams, products]);

  const openProductModal = (product: StoreProduct) => {
    setSelectedProduct(product);
    setActiveImageIdx(0);
    setQuantity(1);

    // Pick first available color & variant
    if (product.variants && product.variants.length > 0) {
      const firstAvailable =
        product.variants.find((v) => v.available_stock > 0) || product.variants[0];
      setSelectedColor(firstAvailable.color || 'تک‌رنگ');
      setSelectedVariant(firstAvailable);
    } else {
      setSelectedColor('');
      setSelectedVariant(null);
    }
  };

  const handleColorSelect = (color: string) => {
    setSelectedColor(color);
    if (!selectedProduct) return;
    const matchingVariants = selectedProduct.variants.filter((v) => (v.color || 'تک‌رنگ') === color);
    const firstAvailable = matchingVariants.find((v) => v.available_stock > 0) || matchingVariants[0];
    setSelectedVariant(firstAvailable || null);
  };

  // Order Tracking Handler
  const handleTrackOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!trackingQuery.trim()) return;
    setTrackingLoading(true);
    setTrackingError(null);
    setTrackingResult(null);

    try {
      const res = await publicApi.trackOrder(trackingQuery.trim());
      setTrackingResult(res.data);
    } catch (err: any) {
      setTrackingError(
        err.response?.data?.detail || 'سفارشی با این مشخصات یافت نشد. شماره سفارش یا موبایل را بررسی کنید.'
      );
    } finally {
      setTrackingLoading(false);
    }
  };

  const copyTrackingNumber = (code: string) => {
    navigator.clipboard.writeText(code);
    setCopiedTrackingCode(true);
    setTimeout(() => setCopiedTrackingCode(false), 2000);
  };

  // Quick Order Mutation
  const orderMutation = useMutation({
    mutationFn: async () => {
      if (!selectedVariant) throw new Error('لطفاً تنوع مورد نظر را انتخاب نمایید.');
      setCheckoutError(null);

      const res = await publicApi.quickOrder({
        variant_id: selectedVariant.id,
        quantity,
        full_name: checkoutForm.fullName,
        phone: checkoutForm.phone,
        city: checkoutForm.city,
        address: checkoutForm.address,
        postal_code: checkoutForm.postalCode || undefined,
        notes: `${checkoutForm.notes || ''} [روش ارسال: ${
          shippingMethod === 'post' ? 'پست پیشتاز' : shippingMethod === 'tipax' ? 'تیپاکس' : 'پیک موتوری'
        }]`.trim(),
      });
      return res.data;
    },
    onSuccess: (data) => {
      navigate(`/pay/${data.order_id}`);
    },
    onError: (err: any) => {
      setCheckoutError(err.response?.data?.detail || 'خطا در ثبت سفارش. لطفاً اطلاعات را بررسی کنید.');
    },
  });

  // Cart Actions
  const addToCart = (product: StoreProduct, variant: StoreProductVariant, qty: number) => {
    const unitPrice = variant.price_override
      ? Number(variant.price_override)
      : product.discount_price
      ? Number(product.discount_price)
      : Number(product.price);

    setCart((prev) => {
      const existingIdx = prev.findIndex((item) => item.variantId === variant.id);
      if (existingIdx > -1) {
        const updated = [...prev];
        const newQty = Math.min(variant.available_stock, updated[existingIdx].quantity + qty);
        updated[existingIdx] = {
          ...updated[existingIdx],
          quantity: newQty,
        };
        return updated;
      } else {
        return [
          ...prev,
          {
            variantId: variant.id,
            productId: product.id,
            productName: product.name,
            sku: product.sku,
            image: product.images?.[0] || '',
            color: variant.color,
            size: variant.size,
            unitPrice,
            quantity: Math.min(variant.available_stock, qty),
            availableStock: variant.available_stock,
          },
        ];
      }
    });

    setAddedToast(true);
    setTimeout(() => setAddedToast(false), 2200);
  };

  const updateCartQuantity = (variantId: string, newQty: number) => {
    if (newQty <= 0) {
      removeFromCart(variantId);
      return;
    }
    setCart((prev) =>
      prev.map((item) =>
        item.variantId === variantId
          ? { ...item, quantity: Math.min(item.availableStock, newQty) }
          : item
      )
    );
  };

  const removeFromCart = (variantId: string) => {
    setCart((prev) => prev.filter((item) => item.variantId !== variantId));
  };

  const clearCart = () => {
    setCart([]);
    setAppliedCoupon(null);
    setCartCouponCode('');
  };

  // Cart Totals & Free Shipping Calculation
  const cartItemCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const cartSubtotal = cart.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
  const cartDiscountAmount = appliedCoupon?.discountAmount || 0;
  const cartFreeThreshold = store?.shipping?.free_shipping_threshold || 1000000;
  const cartDefaultShippingFee = store?.shipping?.default_fee || 45000;
  const isFreeShipping = cartSubtotal >= cartFreeThreshold;
  const cartShippingFee = isFreeShipping ? 0 : cartDefaultShippingFee;
  const cartGrandTotal = Math.max(0, cartSubtotal - cartDiscountAmount) + cartShippingFee;
  const amountToFreeShipping = Math.max(0, cartFreeThreshold - cartSubtotal);
  const freeShippingProgress = Math.min(100, Math.round((cartSubtotal / cartFreeThreshold) * 100));

  // Coupon validation
  const handleApplyCoupon = async () => {
    if (!cartCouponCode.trim()) return;
    setCouponError(null);
    setIsValidatingCoupon(true);

    try {
      const res = await publicApi.validateCoupon({
        code: cartCouponCode.trim(),
        subtotal: cartSubtotal,
      });
      const data = res.data;
      setAppliedCoupon({
        code: data.code,
        discountType: data.discount_type,
        discountValue: data.discount_value,
        discountAmount: Number(data.discount_amount),
        description: data.description,
      });
      setCouponError(null);
    } catch (err: any) {
      setAppliedCoupon(null);
      setCouponError(
        err.response?.data?.detail || 'کد تخفیف معتبر نیست یا شرایط استفاده از آن را ندارید.'
      );
    } finally {
      setIsValidatingCoupon(false);
    }
  };

  const removeCoupon = () => {
    setAppliedCoupon(null);
    setCartCouponCode('');
    setCouponError(null);
  };

  // Cart Checkout Mutation
  const cartCheckoutMutation = useMutation({
    mutationFn: async () => {
      if (cart.length === 0) throw new Error('سبد خرید شما خالی است.');
      setCheckoutError(null);

      const notesWithMethod = `${checkoutForm.notes || ''} [روش ارسال انتخابی: ${
        shippingMethod === 'post' ? 'پست پیشتاز' : shippingMethod === 'tipax' ? 'تیپاکس' : 'پیک موتوری'
      }]`.trim();

      const res = await publicApi.cartCheckout({
        items: cart.map((c) => ({ variant_id: c.variantId, quantity: c.quantity })),
        full_name: checkoutForm.fullName,
        phone: checkoutForm.phone,
        city: checkoutForm.city,
        address: checkoutForm.address,
        postal_code: checkoutForm.postalCode || undefined,
        notes: notesWithMethod || undefined,
        coupon_code: appliedCoupon?.code || undefined,
      });
      return res.data;
    },
    onSuccess: (data) => {
      clearCart();
      setIsCartOpen(false);
      navigate(`/pay/${data.order_id}`);
    },
    onError: (err: any) => {
      setCheckoutError(err.response?.data?.detail || 'خطا در ثبت سفارش. لطفاً اطلاعات را بررسی کنید.');
    },
  });

  // Modal Product Calculations
  const availableColors = selectedProduct
    ? Array.from(new Set(selectedProduct.variants.map((v) => v.color || 'تک‌رنگ')))
    : [];

  const sizesForColor = selectedProduct
    ? selectedProduct.variants.filter((v) => (v.color || 'تک‌رنگ') === selectedColor)
    : [];

  const currentPrice = selectedVariant?.price_override
    ? Number(selectedVariant.price_override)
    : selectedProduct?.discount_price
    ? Number(selectedProduct.discount_price)
    : Number(selectedProduct?.price || 0);

  const originalPrice = Number(selectedProduct?.price || 0);
  const hasDiscount = originalPrice > currentPrice;
  const discountPercent = hasDiscount
    ? Math.round(((originalPrice - currentPrice) / originalPrice) * 100)
    : 0;

  const subtotal = currentPrice * quantity;
  const freeThreshold = store?.shipping?.free_shipping_threshold || 1000000;
  const defaultShippingFee = store?.shipping?.default_fee || 45000;
  const shippingFee = subtotal >= freeThreshold ? 0 : defaultShippingFee;
  const grandTotal = subtotal + shippingFee;

  const copyProductLink = (prodId: string) => {
    const url = `${window.location.origin}/store?product=${prodId}`;
    navigator.clipboard.writeText(url);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2500);
  };

  const shareToTelegram = (p: StoreProduct) => {
    const url = `${window.location.origin}/store?product=${p.id}`;
    const text = `🔥 پیشنهاد ویژه: خرید آنلاین «${p.name}» با قیمت استثنایی در فروشگاه ${store?.name || ''}`;
    window.open(`https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(text)}`, '_blank');
  };

  const shareToWhatsapp = (p: StoreProduct) => {
    const url = `${window.location.origin}/store?product=${p.id}`;
    const text = `سلام! محصول «${p.name}» رو در این لینک ببین:\n${url}`;
    window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`, '_blank');
  };

  // Social Proof Auto-Rotation Effect
  const recentPurchases = store?.social_proof?.recent_purchases || [];
  useEffect(() => {
    if (!store?.social_proof?.enabled || recentPurchases.length === 0) return;
    const interval = setInterval(() => {
      setSocialProofIdx((prev) => (prev + 1) % recentPurchases.length);
      setShowSocialProofToast(true);
    }, 9000);
    return () => clearInterval(interval);
  }, [store?.social_proof?.enabled, recentPurchases.length]);

  // AI Stylist Size Calculator
  const handleCalculateAiStylist = (e: React.FormEvent) => {
    e.preventDefault();
    let calculatedSize = 'L';
    if (stylistHeight < 165 && stylistWeight < 60) calculatedSize = 'S';
    else if (stylistHeight < 172 && stylistWeight < 70) calculatedSize = 'M';
    else if (stylistHeight < 182 && stylistWeight < 82) calculatedSize = 'L';
    else if (stylistHeight < 190 && stylistWeight < 95) calculatedSize = 'XL';
    else calculatedSize = '2XL';

    if (stylistFit === 'oversize') {
      if (calculatedSize === 'M') calculatedSize = 'L';
      else if (calculatedSize === 'L') calculatedSize = 'XL';
      else if (calculatedSize === 'XL') calculatedSize = '2XL';
    }

    setAiRecommendation({
      size: calculatedSize,
      description: `با قد ${stylistHeight} سانتی‌متر و وزن ${stylistWeight} کیلوگرم و فرم تنخور ${
        stylistFit === 'oversize' ? 'اورسایز و آزاد' : stylistFit === 'fit' ? 'فیت اندامی' : 'استاندارد'
      }، سایز پیشنهادی دقیق شما «${calculatedSize}» است.`,
      outfitNotes: 'پیشنهاد ست: هودی یا دورس این کالکشن را با شلوار کارگو ۶ جیب و کتونی سفید ست کنید تا استایلی چشم‌نواز و ترند داشته باشید.',
    });
  };

  // Submit Review Mutation
  const reviewMutation = useMutation({
    mutationFn: async () => {
      const res = await publicApi.submitReview({
        author: reviewAuthor.trim(),
        city: reviewCity.trim(),
        rating: reviewRating,
        comment: reviewComment.trim(),
        product_name: reviewProduct.trim() || undefined,
        workspace_slug: store?.slug,
      });
      return res.data;
    },
    onSuccess: () => {
      setReviewSuccessToast(true);
      setIsSubmitReviewOpen(false);
      setNewReviewAuthor('');
      setNewReviewComment('');
      setTimeout(() => setReviewSuccessToast(false), 3500);
    },
  });

  // Story Navigation
  const activeStoriesList = store?.stories || [];
  const currentStory = activeStoryIdx !== null ? activeStoriesList[activeStoryIdx] : null;
  const currentSlides = currentStory?.slides || [];

  const nextStorySlide = () => {
    if (!currentStory) return;
    if (activeSlideIdx < currentSlides.length - 1) {
      setActiveSlideIdx((prev) => prev + 1);
    } else if (activeStoryIdx !== null && activeStoryIdx < activeStoriesList.length - 1) {
      setActiveStoryIdx((prev) => (prev !== null ? prev + 1 : null));
      setActiveSlideIdx(0);
    } else {
      setActiveStoryIdx(null);
    }
  };

  const prevStorySlide = () => {
    if (activeSlideIdx > 0) {
      setActiveSlideIdx((prev) => prev - 1);
    } else if (activeStoryIdx !== null && activeStoryIdx > 0) {
      setActiveStoryIdx((prev) => (prev !== null ? prev - 1 : null));
      const prevSlides = activeStoriesList[activeStoryIdx - 1]?.slides || [];
      setActiveSlideIdx(Math.max(0, prevSlides.length - 1));
    }
  };

  const handleStartCompare = (product: StoreProduct) => {
    setCompareProductA(product);
    const other = products.find((p) => p.id !== product.id) || null;
    setCompareProductB(other);
    setIsCompareOpen(true);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans pb-28" dir="rtl">
      {/* Top Free Shipping & Announcement Bar */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-slate-200 text-[11px] font-medium py-2 px-4 text-center border-b border-slate-800 flex flex-wrap items-center justify-center gap-3">
        <div className="flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5 text-amber-400 shrink-0" />
          <span>{store?.notice || 'ارسال سریع با پست پیشتاز به سراسر کشور • ضمانت تعویض ۴۸ ساعته'}</span>
        </div>
        <span className="hidden sm:inline text-slate-600">|</span>
        <div className="hidden sm:flex items-center gap-1 text-emerald-400 font-bold">
          <Truck className="w-3.5 h-3.5" />
          <span>ارسال رایگان برای سفارش‌های بالای ۱,۰۰۰,۰۰۰ تومان</span>
        </div>
      </div>

      {/* Main Store Header */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200 shadow-2xs">
        <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
          {/* Logo & Store Name */}
          <Link to="/store" className="flex items-center gap-2.5 group">
            <div className="w-9 h-9 rounded-2xl bg-gradient-to-tr from-indigo-600 via-indigo-700 to-indigo-900 flex items-center justify-center text-white shadow-md shadow-indigo-500/20 group-hover:scale-105 transition-transform">
              <ShoppingBag className="w-5 h-5" />
            </div>
            <div>
              <h1 className="font-extrabold text-sm sm:text-base text-slate-900 leading-tight">
                {store?.name || 'فروشگاه آنلاین'}
              </h1>
              <p className="text-[10px] text-slate-400 font-medium">ویترین رسمی محصولات و سفارش آنلاین</p>
            </div>
          </Link>

          {/* Action Header Buttons */}
          <div className="flex items-center gap-1.5 sm:gap-2">
            {/* Order Tracking Button */}
            <button
              onClick={() => setIsTrackingOpen(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-bold text-xs transition-colors border border-slate-200/60"
              title="پیگیری سفارشات پستی"
            >
              <Package className="w-3.5 h-3.5 text-indigo-600" />
              <span className="hidden sm:inline">پیگیری سفارش</span>
            </button>

            {/* Wishlist Button */}
            <button
              onClick={() => setShowWishlistOnly((prev) => !prev)}
              className={`relative flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-bold text-xs transition-colors border ${
                showWishlistOnly
                  ? 'bg-rose-50 text-rose-700 border-rose-200'
                  : 'bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-200/60'
              }`}
              title="لیست علاقه‌مندی‌ها"
            >
              <Heart
                className={`w-3.5 h-3.5 ${
                  showWishlistOnly ? 'text-rose-600 fill-rose-600' : 'text-slate-500'
                }`}
              />
              <span className="hidden md:inline">علاقه‌مندی‌ها</span>
              {wishlist.length > 0 && (
                <span className="min-w-4 h-4 px-1 rounded-full bg-rose-500 text-white text-[9px] font-black flex items-center justify-center">
                  {wishlist.length}
                </span>
              )}
            </button>

            {/* Instagram / Telegram Icons */}
            {store?.instagram && (
              <a
                href={`https://instagram.com/${store.instagram.replace('@', '')}`}
                target="_blank"
                rel="noreferrer"
                className="hidden lg:flex items-center gap-1.5 px-2.5 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold rounded-xl transition-colors border border-rose-100"
                title="صفحه اینستاگرام"
              >
                <Instagram className="w-3.5 h-3.5" />
                <span>اینستاگرام</span>
              </a>
            )}

            {store?.telegram && (
              <a
                href={`https://t.me/${store.telegram.replace('@', '')}`}
                target="_blank"
                rel="noreferrer"
                className="hidden lg:flex items-center gap-1.5 px-2.5 py-1.5 bg-sky-50 hover:bg-sky-100 text-sky-700 text-xs font-semibold rounded-xl transition-colors border border-sky-100"
                title="کانال تلگرام"
              >
                <Send className="w-3.5 h-3.5" />
                <span>کانال تلگرام</span>
              </a>
            )}

            {/* Shopping Cart Button */}
            <button
              onClick={() => setIsCartOpen(true)}
              className="relative flex items-center gap-2 px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold text-xs transition-all shadow-md shadow-indigo-600/20 active:scale-95"
            >
              <ShoppingCart className="w-4 h-4" />
              <span className="hidden sm:inline">سبد خرید</span>
              {cartItemCount > 0 && (
                <span className="min-w-5 h-5 px-1 rounded-full bg-amber-400 text-slate-950 text-[10px] font-black flex items-center justify-center animate-pulse">
                  {cartItemCount}
                </span>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Hero Banner */}
      <div className="bg-gradient-to-b from-indigo-950 via-slate-900 to-slate-900 text-white py-10 px-4 relative overflow-hidden">
        <div className="max-w-4xl mx-auto text-center space-y-3 relative z-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-white/10 rounded-full border border-white/10 text-xs text-indigo-200 backdrop-blur-sm">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            <span>ثبت سفارش مستقیم بدون واسطه • ارسال به سراسر کشور</span>
          </div>
          <h2 className="text-2xl sm:text-3xl lg:text-4xl font-black tracking-tight">
            جدیدترین کالکشن {store?.name || 'پوشاک و مد روز'}
          </h2>
          <p className="text-xs sm:text-sm text-slate-300 max-w-xl mx-auto font-light leading-relaxed">
            {store?.description ||
              'تنوع بی‌نظیر انواع هودی، دورس، تیشرت و شلوارهای ترند با بهترین کیفیت دوخت و متریال تضمینی'}
          </p>

          {/* Value Props Bar */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 max-w-3xl mx-auto pt-4 text-right">
            <div className="bg-white/5 border border-white/10 p-2.5 rounded-2xl flex items-center gap-2.5 backdrop-blur-xs">
              <Truck className="w-5 h-5 text-amber-300 shrink-0" />
              <div>
                <p className="text-[11px] font-bold text-white">پست پیشتاز سراسری</p>
                <p className="text-[9px] text-slate-400">۲ الی ۴ روز کاری</p>
              </div>
            </div>
            <div className="bg-white/5 border border-white/10 p-2.5 rounded-2xl flex items-center gap-2.5 backdrop-blur-xs">
              <RotateCcw className="w-5 h-5 text-indigo-300 shrink-0" />
              <div>
                <p className="text-[11px] font-bold text-white">ضمانت تعویض سایز</p>
                <p className="text-[9px] text-slate-400">۴۸ ساعت مهلت تست</p>
              </div>
            </div>
            <div className="bg-white/5 border border-white/10 p-2.5 rounded-2xl flex items-center gap-2.5 backdrop-blur-xs">
              <CreditCard className="w-5 h-5 text-emerald-300 shrink-0" />
              <div>
                <p className="text-[11px] font-bold text-white">پرداخت شتابی امن</p>
                <p className="text-[9px] text-slate-400">تأییدیه آنی هوش مصنوعی</p>
              </div>
            </div>
            <div className="bg-white/5 border border-white/10 p-2.5 rounded-2xl flex items-center gap-2.5 backdrop-blur-xs">
              <ShieldCheck className="w-5 h-5 text-sky-300 shrink-0" />
              <div>
                <p className="text-[11px] font-bold text-white">تضمین اصالت کالا</p>
                <p className="text-[9px] text-slate-400">بهترین متریال و دوخت</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Instagram Stories Carousel */}
      {store?.stories && store.stories.length > 0 && (
        <div className="max-w-6xl mx-auto px-4 mt-6">
          <div className="flex items-center gap-4 sm:gap-6 overflow-x-auto pb-2 no-scrollbar">
            {store.stories.map((story, idx) => (
              <button
                key={story.id}
                onClick={() => {
                  setActiveStoryIdx(idx);
                  setActiveSlideIdx(0);
                }}
                className="flex flex-col items-center gap-1.5 shrink-0 group focus:outline-none"
              >
                <div className="w-18 h-18 sm:w-20 sm:h-20 rounded-full p-[2.5px] bg-gradient-to-tr from-amber-500 via-rose-500 to-purple-600 shadow-md group-hover:scale-105 transition-transform duration-200">
                  <div className="w-full h-full rounded-full overflow-hidden border-2 border-white bg-slate-200">
                    <img
                      src={story.cover}
                      alt={story.title}
                      className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300"
                    />
                  </div>
                </div>
                <span className="text-[11px] font-bold text-slate-800 text-center max-w-[76px] truncate leading-tight">
                  {story.title}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Flash Sale Section with Live Countdown Timer */}
      {store?.flash_sale?.enabled !== false && (
        <div className="max-w-6xl mx-auto px-4 mt-4">
          <div className="bg-gradient-to-r from-rose-950 via-slate-900 to-indigo-950 rounded-3xl p-4 sm:p-5 text-white border border-rose-500/40 shadow-xl relative overflow-hidden flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-3 z-10 text-right">
              <div className="w-12 h-12 rounded-2xl bg-rose-600/30 border border-rose-500/50 flex items-center justify-center text-rose-400 shrink-0 shadow-inner">
                <Flame className="w-6 h-6 animate-bounce" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-rose-600 text-white">
                    {store?.flash_sale?.badge || 'حراج شگفت‌انگیز محدود'}
                  </span>
                  <span className="text-xs font-mono font-bold text-amber-300">
                    تا %{store?.flash_sale?.discount_percent || 35} تخفیف
                  </span>
                </div>
                <h3 className="font-black text-sm sm:text-base text-white mt-1">
                  {store?.flash_sale?.title || 'پیشنهاد شگفت‌انگیز ۲۴ ساعته امروز'}
                </h3>
                <p className="text-[11px] text-slate-300">
                  تعداد و مهلت خرید محدود است • ارسال رایگان برای خریدهای بالای ۱ میلیون تومان
                </p>
              </div>
            </div>

            {/* Countdown Flip Clock */}
            <div className="flex items-center gap-2 z-10 font-mono" dir="ltr">
              <div className="bg-white/10 backdrop-blur-md border border-white/20 px-3 py-2 rounded-2xl text-center min-w-14 shadow-sm">
                <span className="text-base sm:text-lg font-black text-white block">
                  {String(flashTimeLeft.hours).padStart(2, '0')}
                </span>
                <span className="text-[9px] text-slate-300 block font-sans">ساعت</span>
              </div>
              <span className="text-rose-400 font-bold text-lg animate-pulse">:</span>
              <div className="bg-white/10 backdrop-blur-md border border-white/20 px-3 py-2 rounded-2xl text-center min-w-14 shadow-sm">
                <span className="text-base sm:text-lg font-black text-white block">
                  {String(flashTimeLeft.minutes).padStart(2, '0')}
                </span>
                <span className="text-[9px] text-slate-300 block font-sans">دقیقه</span>
              </div>
              <span className="text-rose-400 font-bold text-lg animate-pulse">:</span>
              <div className="bg-white/10 backdrop-blur-md border border-white/20 px-3 py-2 rounded-2xl text-center min-w-14 shadow-sm">
                <span className="text-base sm:text-lg font-black text-amber-400 block">
                  {String(flashTimeLeft.seconds).padStart(2, '0')}
                </span>
                <span className="text-[9px] text-slate-300 block font-sans">ثانیه</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <main className="max-w-6xl mx-auto px-4 mt-6 space-y-6">
        {/* Search & Advanced Filters Bar */}
        <div className="bg-white p-4 rounded-3xl border border-slate-200 shadow-2xs space-y-3">
          <div className="flex flex-col md:flex-row items-center justify-between gap-3">
            {/* Search Bar */}
            <div className="relative w-full md:w-96">
              <Search className="w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="جستجوی نام کالا، برند، جنس پارچه یا کد SKU..."
                className="w-full pr-10 pl-4 py-2.5 text-xs bg-slate-50 border border-slate-200 rounded-2xl focus:bg-white focus:ring-2 focus:ring-indigo-500 focus:outline-none transition-all"
              />
              {search && (
                <button
                  onClick={() => setSearch('')}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Quick Filter Toggles & Sort */}
            <div className="flex flex-wrap items-center gap-2 w-full md:w-auto justify-end">
              {/* In-Stock Toggle */}
              <button
                onClick={() => setInStockOnly((prev) => !prev)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all flex items-center gap-1.5 border ${
                  inStockOnly
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-300 shadow-xs'
                    : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                }`}
              >
                <span className={`w-2 h-2 rounded-full ${inStockOnly ? 'bg-emerald-500' : 'bg-slate-300'}`} />
                <span>فقط کالاهای موجود</span>
              </button>

              {/* Discount Only Toggle */}
              <button
                onClick={() => setHasDiscountOnly((prev) => !prev)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all flex items-center gap-1.5 border ${
                  hasDiscountOnly
                    ? 'bg-rose-50 text-rose-700 border-rose-300 shadow-xs'
                    : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                }`}
              >
                <Percent className="w-3 h-3 text-rose-500" />
                <span>حراج و تخفیف‌دار</span>
              </button>

              {/* Sort Dropdown */}
              <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
                {[
                  { id: 'newest', label: 'جدیدترین' },
                  { id: 'popular', label: 'محبوب‌ترین' },
                  { id: 'price_asc', label: 'ارزان‌ترین' },
                  { id: 'price_desc', label: 'گران‌ترین' },
                  { id: 'discount_desc', label: 'بیشترین تخفیف' },
                ].map((s) => (
                  <button
                    key={s.id}
                    onClick={() => setSort(s.id as any)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all ${
                      sort === s.id
                        ? 'bg-white text-indigo-700 shadow-xs font-bold'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Price Range Filter Pills */}
          <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center gap-2 text-xs">
            <span className="text-slate-400 font-medium">محدوده قیمت:</span>
            {[
              { id: 'all', label: 'همه قیمت‌ها' },
              { id: 'under500', label: 'زیر ۵۰۰ هزار تومان' },
              { id: '500to1000', label: '۵۰۰ هزار تا ۱ میلیون تومان' },
              { id: 'above1000', label: 'بالای ۱ میلیون تومان' },
            ].map((pr) => (
              <button
                key={pr.id}
                onClick={() => setPriceRange(pr.id as any)}
                className={`px-3 py-1 rounded-xl transition-all ${
                  priceRange === pr.id
                    ? 'bg-indigo-600 text-white font-bold shadow-xs'
                    : 'bg-slate-50 text-slate-600 border border-slate-200 hover:bg-slate-100'
                }`}
              >
                {pr.label}
              </button>
            ))}
          </div>
        </div>

        {/* Categories Bar */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
          <button
            onClick={() => {
              setSelectedCategory('all');
              setShowWishlistOnly(false);
            }}
            className={`px-4 py-2 rounded-2xl text-xs font-semibold whitespace-nowrap transition-all flex items-center gap-1.5 ${
              selectedCategory === 'all' && !showWishlistOnly
                ? 'bg-indigo-600 text-white shadow-md shadow-indigo-500/20'
                : 'bg-white hover:bg-slate-100 text-slate-700 border border-slate-200'
            }`}
          >
            <span>همه محصولات</span>
            <span className="text-[10px] bg-white/20 px-1.5 py-0.5 rounded-full">
              {products.length}
            </span>
          </button>
          {categories.map((c: any) => (
            <button
              key={c.id}
              onClick={() => {
                setSelectedCategory(c.id);
                setShowWishlistOnly(false);
              }}
              className={`px-4 py-2 rounded-2xl text-xs font-semibold whitespace-nowrap transition-all flex items-center gap-1.5 ${
                selectedCategory === c.id && !showWishlistOnly
                  ? 'bg-indigo-600 text-white shadow-md shadow-indigo-500/20'
                  : 'bg-white hover:bg-slate-100 text-slate-700 border border-slate-200'
              }`}
            >
              <span>{c.name}</span>
              {c.product_count > 0 && (
                <span className="text-[10px] bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded-full">
                  {c.product_count}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* Wishlist Active Notification */}
        {showWishlistOnly && (
          <div className="p-3 bg-rose-50 border border-rose-200 rounded-2xl flex items-center justify-between text-xs text-rose-800">
            <div className="flex items-center gap-2">
              <Heart className="w-4 h-4 text-rose-600 fill-rose-600" />
              <span>
                در حال نمایش <b>{displayedProducts.length}</b> کالای ذخیره شده در لیست علاقه‌مندی‌ها
              </span>
            </div>
            <button
              onClick={() => setShowWishlistOnly(false)}
              className="text-xs font-bold text-rose-700 hover:underline"
            >
              نمایش همه کالاها
            </button>
          </div>
        )}

        {/* Products Grid */}
        {isLoadingProducts ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
              <div
                key={i}
                className="bg-white rounded-3xl p-3 border border-slate-200 animate-pulse space-y-3"
              >
                <div className="h-52 bg-slate-100 rounded-2xl" />
                <div className="h-4 bg-slate-100 rounded-md w-3/4" />
                <div className="h-4 bg-slate-100 rounded-md w-1/2" />
              </div>
            ))}
          </div>
        ) : displayedProducts.length === 0 ? (
          <div className="bg-white rounded-3xl p-12 text-center border border-slate-200 space-y-3">
            <ShoppingBag className="w-12 h-12 text-slate-300 mx-auto" />
            <h3 className="text-base font-bold text-slate-800">کالایی یافت نشد</h3>
            <p className="text-xs text-slate-400">
              با فیلترهای انتخابی یا عبارت جستجوی مورد نظر، محصولی موجود نیست.
            </p>
            <button
              onClick={() => {
                setSearch('');
                setSelectedCategory('all');
                setInStockOnly(false);
                setHasDiscountOnly(false);
                setPriceRange('all');
                setShowWishlistOnly(false);
              }}
              className="px-4 py-2 bg-indigo-50 text-indigo-700 font-bold rounded-xl text-xs hover:bg-indigo-100 transition-colors"
            >
              پاک کردن همه فیلترها
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            {displayedProducts.map((p) => {
              const isDiscounted =
                p.discount_price && Number(p.discount_price) < Number(p.price);
              const pDiscount = isDiscounted
                ? Math.round(
                    ((Number(p.price) - Number(p.discount_price)) / Number(p.price)) * 100
                  )
                : 0;
              const displayPrice = isDiscounted ? p.discount_price : p.price;
              const firstImage =
                p.images && p.images.length > 0
                  ? p.images[0]
                  : 'https://images.unsplash.com/photo-1521572267360-ee0c2909d518?w=800';
              const isOutOfStock = p.total_available_stock <= 0;
              const isLowStock = !isOutOfStock && p.total_available_stock <= 3;
              const isFav = wishlist.includes(p.id);

              return (
                <div
                  key={p.id}
                  onClick={() => openProductModal(p)}
                  className="group bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-2xs hover:shadow-xl hover:border-indigo-300 transition-all cursor-pointer flex flex-col justify-between"
                >
                  {/* Card Image Container */}
                  <div className="relative aspect-4/5 bg-slate-100 overflow-hidden">
                    <img
                      src={firstImage}
                      alt={p.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      loading="lazy"
                    />

                    {/* Discount Badge */}
                    {isDiscounted && (
                      <span className="absolute top-2.5 right-2.5 bg-rose-600 text-white text-[11px] font-black px-2 py-0.5 rounded-lg shadow-sm">
                        %{pDiscount}-
                      </span>
                    )}

                    {/* Wishlist Heart Button */}
                    <button
                      onClick={(e) => toggleWishlist(p.id, e)}
                      className={`absolute top-2.5 left-2.5 w-8 h-8 rounded-full flex items-center justify-center transition-all ${
                        isFav
                          ? 'bg-rose-500 text-white shadow-md'
                          : 'bg-white/80 backdrop-blur-xs text-slate-500 hover:text-rose-600 hover:bg-white'
                      }`}
                      title="افزودن به علاقه‌مندی‌ها"
                    >
                      <Heart className={`w-4 h-4 ${isFav ? 'fill-white' : ''}`} />
                    </button>

                    {/* Stock Status Badge */}
                    {isOutOfStock ? (
                      <span className="absolute bottom-2.5 right-2.5 bg-slate-900/80 backdrop-blur-xs text-white text-[10px] font-bold px-2 py-0.5 rounded-md">
                        ناموجود
                      </span>
                    ) : isLowStock ? (
                      <span className="absolute bottom-2.5 right-2.5 bg-amber-500 text-white text-[10px] font-bold px-2 py-0.5 rounded-md shadow-xs animate-pulse">
                        تنها {p.total_available_stock} عدد باقیست!
                      </span>
                    ) : null}

                    {/* Multi Image Indicator */}
                    {p.images && p.images.length > 1 && (
                      <span className="absolute bottom-2.5 left-2.5 bg-black/50 text-white text-[9px] px-1.5 py-0.5 rounded-md backdrop-blur-xs font-mono">
                        {p.images.length} عکس
                      </span>
                    )}
                  </div>

                  {/* Card Body */}
                  <div className="p-3.5 space-y-2 flex-1 flex flex-col justify-between">
                    <div>
                      {/* Category & Brand Tag */}
                      <div className="flex items-center gap-1.5 text-[10px] text-slate-400 font-medium">
                        <span>{p.category?.name || 'پوشاک'}</span>
                        {p.brand && (
                          <>
                            <span>•</span>
                            <span>{p.brand}</span>
                          </>
                        )}
                      </div>

                      {/* Product Name */}
                      <h3 className="font-bold text-xs sm:text-sm text-slate-800 line-clamp-2 mt-1 leading-snug group-hover:text-indigo-600 transition-colors">
                        {p.name}
                      </h3>
                    </div>

                    {/* Price and Action */}
                    <div className="pt-2 border-t border-slate-100 flex items-end justify-between">
                      <div>
                        {isDiscounted && (
                          <span className="line-through text-slate-400 text-[10px] block" dir="ltr">
                            {formatCurrency(p.price)}
                          </span>
                        )}
                        <span className="font-black text-slate-900 text-xs sm:text-sm">
                          {formatCurrency(displayPrice)}
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleStartCompare(p);
                          }}
                          className="bg-slate-100 hover:bg-slate-200 text-slate-600 p-2 rounded-xl transition-all"
                          title="مقایسه مشخصات با سایر محصولات"
                        >
                          <Scale className="w-4 h-4" />
                        </button>

                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            openProductModal(p);
                          }}
                          className="bg-indigo-50 group-hover:bg-indigo-600 text-indigo-700 group-hover:text-white p-2 rounded-xl transition-all"
                          title="مشاهده و انتخاب سایز"
                        >
                          <ShoppingBag className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* ======================================================== */}
        {/* Interactive AI Fashion Stylist & Size Advisor Widget */}
        {/* ======================================================== */}
        {store?.ai_stylist?.enabled !== false && (
          <section className="bg-gradient-to-r from-indigo-950 via-purple-950 to-slate-950 rounded-3xl p-6 sm:p-8 text-white border border-indigo-500/30 shadow-2xl relative overflow-hidden mt-10">
            <div className="max-w-3xl space-y-4 relative z-10 text-right">
              <div className="inline-flex items-center gap-2 px-3 py-1 bg-indigo-500/20 text-indigo-300 rounded-full border border-indigo-500/30 text-xs font-bold">
                <Sparkles className="w-4 h-4 text-amber-400" />
                <span>مشاور هوشمند انتخاب لباس و سایز</span>
              </div>
              <h3 className="text-xl sm:text-2xl font-black text-white">
                نمی‌دونی چه سایزی برداری یا چی با چی ست میشه؟
              </h3>
              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed font-light">
                قد و وزن خود را وارد کنید تا هوش مصنوعی فروشگاه سایز بدون خطا و ست لباس پیشنهادی شما را در چند ثانیه محاسبه نماید:
              </p>

              {/* Interactive Stylist Form */}
              <form onSubmit={handleCalculateAiStylist} className="bg-white/5 border border-white/10 p-4 sm:p-5 rounded-2xl backdrop-blur-md space-y-4 mt-4">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-300 mb-1">قد تقریبی (سانتی‌متر):</label>
                    <input
                      type="number"
                      min={140}
                      max={215}
                      value={stylistHeight}
                      onChange={(e) => setStylistHeight(Number(e.target.value) || 170)}
                      className="w-full px-3 py-2 bg-white/10 border border-white/20 rounded-xl text-xs font-bold text-white text-center font-mono focus:bg-white/20 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-300 mb-1">وزن تقریبی (کیلوگرم):</label>
                    <input
                      type="number"
                      min={40}
                      max={140}
                      value={stylistWeight}
                      onChange={(e) => setStylistWeight(Number(e.target.value) || 70)}
                      className="w-full px-3 py-2 bg-white/10 border border-white/20 rounded-xl text-xs font-bold text-white text-center font-mono focus:bg-white/20 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-300 mb-1">فرم تنخور دلخواه:</label>
                    <select
                      value={stylistFit}
                      onChange={(e) => setStylistFit(e.target.value as any)}
                      className="w-full px-3 py-2 bg-slate-900 border border-white/20 rounded-xl text-xs font-bold text-white focus:outline-none"
                    >
                      <option value="fit">فیت اندامی و چسبان</option>
                      <option value="regular">استاندارد معمولی</option>
                      <option value="oversize">اورسایز و لش آزاد</option>
                    </select>
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full py-2.5 bg-gradient-to-r from-amber-500 via-rose-500 to-indigo-600 hover:opacity-95 text-white rounded-xl text-xs font-extrabold shadow-lg shadow-indigo-500/25 flex items-center justify-center gap-2 transition-all"
                >
                  <Bot className="w-4 h-4" />
                  <span>محاسبه هوشمند سایز و پیشنهاد ست</span>
                </button>
              </form>

              {/* Recommendation Card */}
              {aiRecommendation && (
                <div className="p-4 bg-emerald-500/15 border border-emerald-500/40 rounded-2xl text-white space-y-2 animate-in fade-in slide-in-from-top-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-emerald-300 flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                      <span>نتیجه تحلیل هوش مصنوعی:</span>
                    </span>
                    <span className="text-sm font-black px-3 py-0.5 rounded-full bg-emerald-500 text-slate-950 font-mono">
                      سایز {aiRecommendation.size}
                    </span>
                  </div>
                  <p className="text-xs text-slate-200 leading-relaxed">{aiRecommendation.description}</p>
                  <p className="text-[11px] text-amber-300 font-semibold pt-1 border-t border-white/10">
                    💡 {aiRecommendation.outfitNotes}
                  </p>
                </div>
              )}
            </div>
          </section>
        )}

        {/* ======================================================== */}
        {/* Customer Reviews & 5-Star Testimonials Section */}
        {/* ======================================================== */}
        <section className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 space-y-6 mt-10">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
            <div>
              <div className="flex items-center gap-2">
                <Star className="w-5 h-5 text-amber-500 fill-amber-500" />
                <h3 className="font-extrabold text-slate-900 text-base sm:text-lg">
                  نظرات و تجربیات خریداران واقعی
                </h3>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                میانگین رضایت ۴.۹ از ۵ ستاره بر اساس بیش از ۱۲۰ سفارش تحویل شده
              </p>
            </div>

            <button
              onClick={() => setIsSubmitReviewOpen(true)}
              className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 shadow-sm transition-all"
            >
              <Plus className="w-4 h-4 text-amber-400" />
              <span>ثبت نظر و تجربه خرید</span>
            </button>
          </div>

          {/* Review Submitted Toast */}
          {reviewSuccessToast && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs font-bold text-emerald-800 flex items-center gap-2">
              <Check className="w-4 h-4 text-emerald-600" />
              <span>سپاس از ثبت نظر شما! دیدگاه ارزشمند شما با موفقیت ثبت شد.</span>
            </div>
          )}

          {/* Reviews Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {(store?.reviews || []).map((rev: any) => (
              <div
                key={rev.id}
                className="p-4 bg-slate-50 border border-slate-200/80 rounded-2xl space-y-2 text-right hover:border-indigo-300 transition-colors"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-xs text-slate-900">{rev.author}</span>
                    <span className="text-[10px] text-slate-400">({rev.city})</span>
                    {rev.verified_purchase && (
                      <span className="text-[9px] font-bold text-emerald-700 bg-emerald-100 px-1.5 py-0.2 rounded-md flex items-center gap-1">
                        <Check className="w-2.5 h-2.5" />
                        خریدار تایید شده
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-0.5 text-amber-500">
                    {Array.from({ length: rev.rating || 5 }).map((_, i) => (
                      <Star key={i} className="w-3.5 h-3.5 fill-amber-500" />
                    ))}
                  </div>
                </div>

                <p className="text-xs text-slate-600 leading-relaxed">{rev.comment}</p>

                <div className="flex items-center justify-between text-[10px] text-slate-400 pt-1 border-t border-slate-200/60">
                  <span>محصول: {rev.product_name}</span>
                  <span>{rev.date}</span>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Store Trust & FAQs Accordion Section */}
        <section className="bg-white rounded-3xl border border-slate-200 p-6 space-y-5 mt-12">
          <div className="flex items-center gap-2">
            <HelpCircle className="w-5 h-5 text-indigo-600" />
            <h3 className="font-extrabold text-slate-900 text-base">سوالات متداول خریداران</h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {faqs.map((faq: any) => (
              <div
                key={faq.id}
                className="p-4 rounded-2xl bg-slate-50 border border-slate-100 space-y-1.5 text-right"
              >
                <h4 className="font-bold text-xs sm:text-sm text-slate-800 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>{faq.question}</span>
                </h4>
                <p className="text-xs text-slate-500 leading-relaxed pr-6">{faq.answer}</p>
              </div>
            ))}
          </div>
        </section>
      </main>

      {/* ======================================================== */}
      {/* Product Details & Variant Selection Modal */}
      {/* ======================================================== */}
      {selectedProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/70 backdrop-blur-sm">
          <div
            className="bg-white rounded-3xl shadow-2xl max-w-2xl w-full max-h-[92vh] overflow-y-auto p-4 sm:p-6 text-right relative"
            dir="rtl"
          >
            {/* Close Button */}
            <button
              onClick={() => setSelectedProduct(null)}
              className="absolute top-4 left-4 p-1.5 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-full z-10 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Product Images Gallery */}
              <div className="space-y-3">
                <div className="aspect-4/5 rounded-2xl overflow-hidden bg-slate-100 border border-slate-200 relative group">
                  <img
                    src={
                      selectedProduct.images && selectedProduct.images.length > 0
                        ? selectedProduct.images[activeImageIdx] || selectedProduct.images[0]
                        : 'https://images.unsplash.com/photo-1521572267360-ee0c2909d518?w=800'
                    }
                    alt={selectedProduct.name}
                    className="w-full h-full object-cover"
                  />
                  {/* Heart button inside modal */}
                  <button
                    onClick={() => toggleWishlist(selectedProduct.id)}
                    className="absolute top-3 left-3 p-2 bg-white/90 backdrop-blur-xs rounded-full shadow-md text-slate-600 hover:text-rose-600"
                  >
                    <Heart
                      className={`w-4 h-4 ${
                        wishlist.includes(selectedProduct.id)
                          ? 'fill-rose-500 text-rose-500'
                          : ''
                      }`}
                    />
                  </button>
                </div>

                {/* Thumbnails */}
                {selectedProduct.images && selectedProduct.images.length > 1 && (
                  <div className="flex gap-2 overflow-x-auto pb-1">
                    {selectedProduct.images.map((img, idx) => (
                      <button
                        key={idx}
                        onClick={() => setActiveImageIdx(idx)}
                        className={`w-14 h-14 rounded-xl overflow-hidden border-2 shrink-0 transition-all ${
                          activeImageIdx === idx
                            ? 'border-indigo-600 scale-95 shadow-sm'
                            : 'border-slate-200 opacity-60 hover:opacity-100'
                        }`}
                      >
                        <img src={img} alt="thumb" className="w-full h-full object-cover" />
                      </button>
                    ))}
                  </div>
                )}

                {/* Share Link & Social Buttons */}
                <div className="space-y-1.5 pt-1">
                  <button
                    onClick={() => copyProductLink(selectedProduct.id)}
                    className="w-full flex items-center justify-center gap-1.5 py-2 px-3 bg-slate-50 hover:bg-slate-100 text-slate-600 text-xs font-semibold rounded-xl border border-slate-200 transition-colors"
                  >
                    {copiedLink ? (
                      <>
                        <Check className="w-4 h-4 text-emerald-600" />
                        <span className="text-emerald-700">لینک اختصاصی کالا کپی شد!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-4 h-4" />
                        <span>کپی لینک مستقیم کالا</span>
                      </>
                    )}
                  </button>

                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      onClick={() => shareToTelegram(selectedProduct)}
                      className="flex items-center justify-center gap-1.5 py-1.5 bg-sky-50 hover:bg-sky-100 text-sky-700 text-xs font-semibold rounded-xl border border-sky-100 transition-colors"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>اشتراک در تلگرام</span>
                    </button>
                    <button
                      onClick={() => shareToWhatsapp(selectedProduct)}
                      className="flex items-center justify-center gap-1.5 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-semibold rounded-xl border border-emerald-100 transition-colors"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      <span>اشتراک در واتساپ</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Product Info & Options */}
              <div className="space-y-4 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-xs text-indigo-600 font-bold">
                      <span>{selectedProduct.category?.name || 'کالکشن جدید'}</span>
                      {selectedProduct.brand && <span>• {selectedProduct.brand}</span>}
                    </div>

                    {/* Size Guide Trigger */}
                    <button
                      onClick={() => setIsSizeGuideOpen(true)}
                      className="text-xs text-slate-500 hover:text-indigo-600 font-semibold flex items-center gap-1"
                    >
                      <Ruler className="w-3.5 h-3.5" />
                      <span>راهنمای سایز</span>
                    </button>
                  </div>

                  <h2 className="text-lg sm:text-xl font-black text-slate-900 leading-snug mt-1">
                    {selectedProduct.name}
                  </h2>
                  <p className="text-[11px] text-slate-400 mt-0.5 font-mono" dir="ltr">
                    SKU: {selectedProduct.sku}
                  </p>

                  {/* Pricing Box */}
                  <div className="bg-slate-50 p-3.5 rounded-2xl border border-slate-200/80 my-3 flex items-center justify-between">
                    <div>
                      {hasDiscount && (
                        <div className="flex items-center gap-2">
                          <span className="line-through text-slate-400 text-xs">
                            {formatCurrency(originalPrice)}
                          </span>
                          <span className="bg-rose-100 text-rose-700 text-[10px] font-black px-1.5 py-0.2 rounded-md">
                            %{discountPercent}-
                          </span>
                        </div>
                      )}
                      <div className="text-xl font-black text-slate-900 mt-0.5">
                        {formatCurrency(currentPrice)}
                      </div>
                    </div>
                    {hasDiscount && (
                      <span className="text-[11px] text-emerald-700 font-semibold bg-emerald-50 px-2 py-1 rounded-lg">
                        {formatCurrency(originalPrice - currentPrice)} تخفیف
                      </span>
                    )}
                  </div>

                  {/* Colors Picker */}
                  {availableColors.length > 0 && (
                    <div className="space-y-1.5 my-3">
                      <span className="text-xs font-bold text-slate-700 block">
                        انتخاب رنگ: <span className="text-indigo-600">{selectedColor}</span>
                      </span>
                      <div className="flex flex-wrap gap-2">
                        {availableColors.map((clr) => (
                          <button
                            key={clr}
                            onClick={() => handleColorSelect(clr)}
                            className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all ${
                              selectedColor === clr
                                ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                                : 'bg-white hover:bg-slate-50 text-slate-700 border-slate-200'
                            }`}
                          >
                            {clr}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Size Picker */}
                  {sizesForColor.length > 0 && (
                    <div className="space-y-1.5 my-3">
                      <span className="text-xs font-bold text-slate-700 block">
                        انتخاب سایز:{' '}
                        <span className="text-indigo-600">{selectedVariant?.size || 'Free'}</span>
                      </span>
                      <div className="flex flex-wrap gap-2">
                        {sizesForColor.map((v) => {
                          const isSelected = selectedVariant?.id === v.id;
                          const isAvailable = v.available_stock > 0;

                          return (
                            <button
                              key={v.id}
                              disabled={!isAvailable}
                              onClick={() => setSelectedVariant(v)}
                              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold border transition-all flex items-center gap-1.5 ${
                                isSelected
                                  ? 'bg-slate-900 text-white border-slate-900 shadow-xs'
                                  : isAvailable
                                  ? 'bg-white hover:bg-slate-50 text-slate-700 border-slate-200'
                                  : 'bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed line-through'
                              }`}
                            >
                              <span>{v.size || 'Free'}</span>
                              {isAvailable ? (
                                <span
                                  className={`text-[10px] ${
                                    isSelected ? 'text-slate-300' : 'text-slate-400'
                                  }`}
                                >
                                  ({v.available_stock} عدد)
                                </span>
                              ) : (
                                <span className="text-[10px] text-rose-500">ناموجود</span>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Quantity */}
                  <div className="flex items-center gap-3 my-3">
                    <span className="text-xs font-bold text-slate-700">تعداد:</span>
                    <div className="flex items-center border border-slate-200 rounded-xl bg-slate-50 p-1">
                      <button
                        onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                        className="w-7 h-7 flex items-center justify-center bg-white rounded-lg text-slate-700 font-bold hover:bg-slate-100"
                      >
                        -
                      </button>
                      <span className="w-10 text-center font-bold text-xs">{quantity}</span>
                      <button
                        disabled={
                          selectedVariant ? quantity >= selectedVariant.available_stock : false
                        }
                        onClick={() => setQuantity((q) => q + 1)}
                        className="w-7 h-7 flex items-center justify-center bg-white rounded-lg text-slate-700 font-bold hover:bg-slate-100 disabled:opacity-40"
                      >
                        +
                      </button>
                    </div>
                    {selectedVariant && (
                      <span className="text-[11px] text-slate-500">
                        موجودی انبار: {selectedVariant.available_stock} عدد
                      </span>
                    )}
                  </div>

                  {/* Material & Season Specs */}
                  {(selectedProduct.material || selectedProduct.season) && (
                    <div className="text-[11px] text-slate-500 bg-slate-50 p-2.5 rounded-xl space-y-1">
                      {selectedProduct.material && <p>جنس: {selectedProduct.material}</p>}
                      {selectedProduct.season && <p>فصل: {selectedProduct.season}</p>}
                    </div>
                  )}

                  {/* Description */}
                  {selectedProduct.description && (
                    <div className="text-xs text-slate-600 leading-relaxed my-2">
                      <p>{selectedProduct.description}</p>
                    </div>
                  )}
                </div>

                {/* Buy & Add to Cart Buttons */}
                <div className="pt-4 border-t border-slate-100 space-y-2">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <button
                      disabled={!selectedVariant || selectedVariant.available_stock <= 0}
                      onClick={() => {
                        if (selectedProduct && selectedVariant) {
                          addToCart(selectedProduct, selectedVariant, quantity);
                        }
                      }}
                      className="w-full py-3 px-4 bg-slate-900 hover:bg-slate-800 text-white rounded-2xl font-bold text-xs shadow-md flex items-center justify-center gap-2 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <ShoppingCart className="w-4 h-4 text-indigo-400" />
                      <span>{addedToast ? 'به سبد افزوده شد ✓' : 'افزودن به سبد خرید'}</span>
                    </button>

                    <button
                      disabled={!selectedVariant || selectedVariant.available_stock <= 0}
                      onClick={() => setIsCheckoutOpen(true)}
                      className="w-full py-3 px-4 bg-gradient-to-r from-indigo-600 via-indigo-700 to-indigo-800 hover:from-indigo-700 hover:to-indigo-900 text-white rounded-2xl font-bold text-xs shadow-lg shadow-indigo-600/25 flex items-center justify-center gap-2 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <ShoppingBag className="w-4 h-4" />
                      <span>خرید سریع تکی</span>
                    </button>
                  </div>
                  <p className="text-[10px] text-slate-400 text-center">
                    پرداخت مستقیم به شماره کارت رسمی فروشگاه با تأییدیه خودکار هوش مصنوعی
                  </p>
                </div>
              </div>
            </div>

            {/* Related / Recommended Products */}
            {relatedProducts && relatedProducts.length > 0 && (
              <div className="mt-8 pt-6 border-t border-slate-100">
                <h4 className="font-extrabold text-sm text-slate-900 mb-3 flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-amber-500" />
                  <span>محصولات مشابه و پیشنهادی</span>
                </h4>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {relatedProducts.map((rel) => (
                    <div
                      key={rel.id}
                      onClick={() => openProductModal(rel)}
                      className="bg-slate-50 p-2 rounded-2xl border border-slate-200/80 hover:border-indigo-400 transition-all cursor-pointer group"
                    >
                      <div className="aspect-4/5 rounded-xl overflow-hidden bg-white mb-2">
                        <img
                          src={rel.images?.[0] || 'https://images.unsplash.com/photo-1521572267360-ee0c2909d518?w=800'}
                          alt={rel.name}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                        />
                      </div>
                      <p className="font-bold text-[11px] text-slate-800 truncate">{rel.name}</p>
                      <p className="text-[10px] font-extrabold text-indigo-700 mt-0.5">
                        {formatCurrency(rel.discount_price || rel.price)}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* Order Tracking Modal (پیگیری سریع سفارش پستی) */}
      {/* ======================================================== */}
      {isTrackingOpen && (
        <div className="fixed inset-0 z-60 flex items-center justify-center p-3 sm:p-4 bg-slate-950/80 backdrop-blur-sm">
          <div
            className="bg-white rounded-3xl shadow-2xl max-w-lg w-full max-h-[92vh] overflow-y-auto p-6 text-right relative"
            dir="rtl"
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <div className="p-2 bg-indigo-50 text-indigo-600 rounded-xl">
                  <Package className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-sm">پیگیری آنلاین مرسوله پستی</h3>
                  <p className="text-[11px] text-slate-400">
                    شماره سفارش (مانند CF-...) یا شماره موبایل خود را وارد کنید
                  </p>
                </div>
              </div>
              <button
                onClick={() => {
                  setIsTrackingOpen(false);
                  setTrackingResult(null);
                  setTrackingError(null);
                }}
                className="text-slate-400 hover:text-slate-600 p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Tracking Input Form */}
            <form onSubmit={handleTrackOrder} className="mt-4 flex gap-2">
              <input
                type="text"
                value={trackingQuery}
                onChange={(e) => setTrackingQuery(e.target.value)}
                placeholder="شماره سفارش (CF-...) یا شماره موبایل..."
                dir="ltr"
                className="flex-1 px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:ring-2 focus:ring-indigo-500 focus:outline-none text-left font-mono"
              />
              <button
                type="submit"
                disabled={trackingLoading || !trackingQuery.trim()}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white rounded-xl text-xs font-bold transition-all shadow-md"
              >
                {trackingLoading ? 'در حال استعلام...' : 'استعلام'}
              </button>
            </form>

            {/* Error Message */}
            {trackingError && (
              <div className="mt-4 p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{trackingError}</span>
              </div>
            )}

            {/* Tracking Results Card */}
            {trackingResult && (
              <div className="mt-5 space-y-4">
                {/* Status Header */}
                <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-2xl flex items-center justify-between">
                  <div>
                    <span className="text-[10px] text-slate-400 block font-mono" dir="ltr">
                      #{trackingResult.order_number}
                    </span>
                    <span className="text-xs font-extrabold text-slate-800">
                      گیرنده: {trackingResult.customer_name} ({trackingResult.city})
                    </span>
                  </div>
                  <span className="px-2.5 py-1 bg-indigo-100 text-indigo-800 text-[11px] font-bold rounded-lg">
                    {trackingResult.status_fa}
                  </span>
                </div>

                {/* Postal Tracking Box */}
                {trackingResult.tracking_code ? (
                  <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-2xl space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-emerald-800 flex items-center gap-1.5">
                        <Truck className="w-4 h-4 text-emerald-600" />
                        <span>کد رهگیری پیشتاز (۲۴ رقمی):</span>
                      </span>
                      <button
                        onClick={() => copyTrackingNumber(trackingResult.tracking_code)}
                        className="text-[11px] text-emerald-700 font-bold hover:underline flex items-center gap-1"
                      >
                        {copiedTrackingCode ? (
                          <>
                            <Check className="w-3.5 h-3.5" />
                            <span>کپی شد!</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            <span>کپی کد</span>
                          </>
                        )}
                      </button>
                    </div>
                    <div className="bg-white p-2 rounded-xl border border-emerald-200/80 font-mono text-center font-black text-emerald-900 text-sm tracking-wider" dir="ltr">
                      {trackingResult.tracking_code}
                    </div>
                    <a
                      href={trackingResult.carrier_url}
                      target="_blank"
                      rel="noreferrer"
                      className="w-full py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>رهگیری در سامانه رسمی شرکت پست ایران</span>
                    </a>
                  </div>
                ) : (
                  <div className="p-3 bg-amber-50 border border-amber-200 rounded-2xl text-xs text-amber-800 flex items-center gap-2">
                    <Clock className="w-4 h-4 text-amber-600 shrink-0" />
                    <span>
                      سفارش شما در حال بسته‌بندی در انبار است؛ پس از تحویل به پست، کد رهگیری در اینجا نمایش داده خواهد شد.
                    </span>
                  </div>
                )}

                {/* Timeline Stepper */}
                <div className="p-4 bg-slate-50 border border-slate-100 rounded-2xl space-y-3">
                  <h4 className="text-xs font-bold text-slate-800">مراحل ارسال سفارش:</h4>
                  <div className="space-y-2.5">
                    {trackingResult.timeline?.map((step: any) => (
                      <div key={step.step} className="flex items-center gap-3 text-xs">
                        <div
                          className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold shrink-0 ${
                            step.done
                              ? 'bg-emerald-600 text-white'
                              : 'bg-slate-200 text-slate-500'
                          }`}
                        >
                          {step.done ? '✓' : step.step}
                        </div>
                        <div className="flex-1 flex items-center justify-between">
                          <span
                            className={
                              step.done ? 'font-bold text-slate-800' : 'text-slate-400'
                            }
                          >
                            {step.title}
                          </span>
                          {step.date && (
                            <span className="text-[10px] text-slate-400 font-mono" dir="ltr">
                              {step.date}
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Direct Invoice Link */}
                <Link
                  to={trackingResult.pay_url}
                  className="w-full py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-colors"
                >
                  <Eye className="w-4 h-4" />
                  <span>مشاهده و چاپ فاکتور الکترونیک</span>
                </Link>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* Size Guide Modal (راهنمای انتخاب سایز) */}
      {/* ======================================================== */}
      {isSizeGuideOpen && (
        <div className="fixed inset-0 z-70 flex items-center justify-center p-3 sm:p-4 bg-slate-950/80 backdrop-blur-sm">
          <div
            className="bg-white rounded-3xl shadow-2xl max-w-md w-full p-6 text-right relative"
            dir="rtl"
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <div className="p-2 bg-indigo-50 text-indigo-600 rounded-xl">
                  <Ruler className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-sm">راهنمای انتخاب سایز استاندارد</h3>
                  <p className="text-[11px] text-slate-400">اندازه‌ها بر اساس سانتی‌متر (CM)</p>
                </div>
              </div>
              <button
                onClick={() => setIsSizeGuideOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="mt-4 overflow-hidden border border-slate-200 rounded-2xl">
              <table className="w-full text-xs text-center">
                <thead className="bg-slate-100 font-bold text-slate-700">
                  <tr>
                    <th className="py-2.5 px-3">سایز</th>
                    <th className="py-2.5 px-3">دور سینه</th>
                    <th className="py-2.5 px-3">قد لباس</th>
                    <th className="py-2.5 px-3">سرشانه</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-600 font-mono">
                  <tr>
                    <td className="py-2 font-bold font-sans text-slate-900">M (مدیوم)</td>
                    <td>۱۰۲</td>
                    <td>۷۰</td>
                    <td>۴۶</td>
                  </tr>
                  <tr>
                    <td className="py-2 font-bold font-sans text-slate-900">L (لارج)</td>
                    <td>۱۰۸</td>
                    <td>۷۳</td>
                    <td>۴۸</td>
                  </tr>
                  <tr>
                    <td className="py-2 font-bold font-sans text-slate-900">XL (ایکس لارج)</td>
                    <td>۱۱۴</td>
                    <td>۷۶</td>
                    <td>۵۰</td>
                  </tr>
                  <tr>
                    <td className="py-2 font-bold font-sans text-slate-900">2XL (دو ایکس)</td>
                    <td>۱۲۰</td>
                    <td>۷۹</td>
                    <td>۵۲</td>
                  </tr>
                  <tr>
                    <td className="py-2 font-bold font-sans text-indigo-700">اوورسایز (Free)</td>
                    <td>۱۱۸</td>
                    <td>۷۵</td>
                    <td>۵۱</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div className="mt-3 p-3 bg-amber-50 rounded-xl text-[11px] text-amber-800 space-y-1">
              <p className="font-bold">نکته اندازه‌گیری:</p>
              <p>یکی از تیشرت‌ها یا هودی‌های مناسب خود را روی سطحی صاف پهن کرده و با متر فاصله زیر دو بغل را اندازه بگیرید.</p>
            </div>

            <button
              onClick={() => setIsSizeGuideOpen(false)}
              className="w-full mt-4 py-2 bg-slate-900 text-white rounded-xl text-xs font-bold hover:bg-slate-800 transition-colors"
            >
              متوجه شدم
            </button>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* Fast Checkout Drawer / Modal (خرید تک‌مرحله‌ای سریع) */}
      {/* ======================================================== */}
      {isCheckoutOpen && selectedProduct && selectedVariant && (
        <div className="fixed inset-0 z-60 flex items-center justify-center p-3 sm:p-4 bg-slate-950/80 backdrop-blur-sm">
          <div
            className="bg-white rounded-3xl shadow-2xl max-w-lg w-full max-h-[92vh] overflow-y-auto p-6 text-right relative"
            dir="rtl"
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <div className="p-2 bg-emerald-50 text-emerald-600 rounded-xl">
                  <CreditCard className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-sm">ثبت سفارش سریع و صدور فاکتور پرداخت</h3>
                  <p className="text-[11px] text-slate-400">آدرس گیرنده را جهت ارسال پستی وارد فرمایید</p>
                </div>
              </div>
              <button
                onClick={() => setIsCheckoutOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {checkoutError && (
              <div className="mt-4 p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-xs flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{checkoutError}</span>
              </div>
            )}

            {/* Order Summary Pill */}
            <div className="mt-4 p-3 bg-slate-50 rounded-2xl border border-slate-100 flex items-center justify-between text-xs">
              <div className="flex items-center gap-2">
                <div className="w-10 h-10 rounded-lg overflow-hidden bg-white border border-slate-200">
                  <img
                    src={selectedProduct.images?.[0] || ''}
                    alt=""
                    className="w-full h-full object-cover"
                  />
                </div>
                <div>
                  <p className="font-bold text-slate-800">{selectedProduct.name}</p>
                  <p className="text-slate-400 text-[11px]">
                    رنگ: {selectedColor} | سایز: {selectedVariant.size} | تعداد: {quantity} عدد
                  </p>
                </div>
              </div>
              <span className="font-extrabold text-slate-900">{formatCurrency(subtotal)}</span>
            </div>

            {/* Shipping Info Form */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                orderMutation.mutate();
              }}
              className="space-y-3 mt-4"
            >
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    نام و نام خانوادگی گیرنده *
                  </label>
                  <input
                    type="text"
                    required
                    value={checkoutForm.fullName}
                    onChange={(e) =>
                      setCheckoutForm({ ...checkoutForm, fullName: e.target.value })
                    }
                    placeholder="مثال: سارا محمدی"
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    شماره موبایل *
                  </label>
                  <input
                    type="tel"
                    required
                    value={checkoutForm.phone}
                    onChange={(e) =>
                      setCheckoutForm({ ...checkoutForm, phone: e.target.value })
                    }
                    placeholder="09123456789"
                    dir="ltr"
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none text-left"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">شهر *</label>
                  <input
                    type="text"
                    required
                    value={checkoutForm.city}
                    onChange={(e) => setCheckoutForm({ ...checkoutForm, city: e.target.value })}
                    placeholder="مثال: تهران"
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">کد پستی ۱۰ رقمی</label>
                  <input
                    type="text"
                    value={checkoutForm.postalCode}
                    onChange={(e) =>
                      setCheckoutForm({ ...checkoutForm, postalCode: e.target.value })
                    }
                    placeholder="1234567890"
                    dir="ltr"
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none text-left"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  آدرس دقیق پستی *
                </label>
                <textarea
                  required
                  rows={2}
                  value={checkoutForm.address}
                  onChange={(e) => setCheckoutForm({ ...checkoutForm, address: e.target.value })}
                  placeholder="خیابان، کوچه، پلاک، واحد..."
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                />
              </div>

              {/* Shipping Method Selector */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">روش ارسال</label>
                <div className="grid grid-cols-3 gap-2 text-xs">
                  {[
                    { id: 'post', label: 'پست پیشتاز', desc: '۲-۴ روزه' },
                    { id: 'tipax', label: 'تیپاکس', desc: 'سریع درب منزل' },
                    { id: 'courier', label: 'پیک ویژه', desc: 'ویژه تهران' },
                  ].map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setShippingMethod(m.id as any)}
                      className={`p-2 rounded-xl border text-center transition-all ${
                        shippingMethod === m.id
                          ? 'border-indigo-600 bg-indigo-50 text-indigo-900 font-bold'
                          : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      <p className="font-bold text-[11px]">{m.label}</p>
                      <p className="text-[9px] text-slate-400">{m.desc}</p>
                    </button>
                  ))}
                </div>
              </div>

              {/* Price Calculation Breakout */}
              <div className="bg-slate-50 p-3 rounded-2xl border border-slate-200/80 space-y-1.5 text-xs">
                <div className="flex justify-between text-slate-600">
                  <span>مبلغ کالا:</span>
                  <span>{formatCurrency(subtotal)}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>هزینه بسته‌بندی و ارسال:</span>
                  {shippingFee === 0 ? (
                    <span className="text-emerald-600 font-bold">رایگان (طرح خرید ویژه)</span>
                  ) : (
                    <span>{formatCurrency(shippingFee)}</span>
                  )}
                </div>
                <div className="flex justify-between text-slate-900 font-extrabold pt-2 border-t border-slate-200 text-sm">
                  <span>مبلغ کل پرداختی:</span>
                  <span className="text-indigo-700">{formatCurrency(grandTotal)}</span>
                </div>
              </div>

              {/* Submit Button */}
              <div className="pt-2">
                <button
                  type="submit"
                  disabled={orderMutation.isPending}
                  className="w-full py-3 px-4 bg-emerald-600 hover:bg-emerald-700 text-white rounded-2xl font-bold text-xs shadow-lg shadow-emerald-600/25 flex items-center justify-center gap-2 transition-all disabled:opacity-50"
                >
                  <Check className="w-4 h-4" />
                  <span>
                    {orderMutation.isPending ? 'در حال صدور فاکتور...' : 'تأیید و دریافت فاکتور پرداخت آنلاین'}
                  </span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* Floating Cart Pill */}
      {/* ======================================================== */}
      {cartItemCount > 0 && !isCartOpen && (
        <button
          onClick={() => setIsCartOpen(true)}
          className="fixed bottom-6 left-6 z-50 flex items-center gap-3 px-4 py-3 bg-gradient-to-r from-indigo-600 to-indigo-800 text-white rounded-2xl shadow-xl shadow-indigo-600/35 hover:scale-105 active:scale-95 transition-all group border border-indigo-400/30"
        >
          <div className="relative">
            <ShoppingCart className="w-5 h-5 text-indigo-100" />
            <span className="absolute -top-2.5 -right-2.5 min-w-5 h-5 px-1 rounded-full bg-amber-400 text-slate-950 text-[10px] font-black flex items-center justify-center shadow-xs">
              {cartItemCount}
            </span>
          </div>
          <div className="text-right">
            <span className="text-[11px] block font-light text-indigo-100">مشاهده سبد خرید</span>
            <span className="text-xs font-bold">{formatCurrency(cartGrandTotal)}</span>
          </div>
        </button>
      )}

      {/* ======================================================== */}
      {/* Multi-Item Shopping Cart Drawer */}
      {/* ======================================================== */}
      {isCartOpen && (
        <div className="fixed inset-0 z-60 flex justify-end bg-slate-950/70 backdrop-blur-xs">
          <div
            className="bg-white w-full max-w-md h-full flex flex-col shadow-2xl overflow-hidden text-right"
            dir="rtl"
          >
            {/* Drawer Header */}
            <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/80">
              <div className="flex items-center gap-2">
                <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                  <ShoppingCart className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-extrabold text-slate-900 text-sm">
                    سبد خرید ({cartItemCount} قلم کالا)
                  </h3>
                  <p className="text-[11px] text-slate-400">بررسی اقلام و تکمیل سفارش</p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {cart.length > 0 && (
                  <button
                    onClick={clearCart}
                    className="text-[11px] text-slate-400 hover:text-rose-600 transition-colors px-2 py-1"
                  >
                    خالی کردن سبد
                  </button>
                )}
                <button
                  onClick={() => setIsCartOpen(false)}
                  className="w-8 h-8 rounded-lg bg-white border border-slate-200 text-slate-400 hover:text-slate-700 flex items-center justify-center"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Free Shipping Progress Bar */}
            {cart.length > 0 && (
              <div className="p-3 bg-indigo-50/70 border-b border-indigo-100 text-xs">
                {isFreeShipping ? (
                  <div className="flex items-center gap-2 text-emerald-700 font-bold">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>تبریک! سفارش شما شامل ارسال پستی کاملاً رایگان شد 🎉</span>
                  </div>
                ) : (
                  <div className="space-y-1.5">
                    <div className="flex justify-between text-indigo-950 font-medium text-[11px]">
                      <span>
                        تنها <b>{formatCurrency(amountToFreeShipping)}</b> دیگر تا ارسال رایگان!
                      </span>
                      <span className="font-mono">{freeShippingProgress}%</span>
                    </div>
                    <div className="w-full h-2 bg-indigo-200/60 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-indigo-500 to-emerald-500 rounded-full transition-all duration-300"
                        style={{ width: `${freeShippingProgress}%` }}
                      />
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Drawer Body */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {cart.length === 0 ? (
                <div className="py-16 text-center space-y-3">
                  <div className="w-16 h-16 rounded-full bg-slate-100 flex items-center justify-center mx-auto text-slate-400">
                    <ShoppingBag className="w-8 h-8" />
                  </div>
                  <h4 className="font-bold text-slate-700 text-sm">سبد خرید شما خالی است</h4>
                  <p className="text-xs text-slate-400 max-w-xs mx-auto">
                    می‌توانید از بخش فروشگاه محصولات مورد نظر خود را انتخاب کرده و به سبد خرید اضافه فرمایید.
                  </p>
                  <button
                    onClick={() => setIsCartOpen(false)}
                    className="mt-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-xl"
                  >
                    مشاهده محصولات فروشگاه
                  </button>
                </div>
              ) : (
                <>
                  {/* Items List */}
                  <div className="space-y-2.5">
                    {cart.map((item) => (
                      <div
                        key={item.variantId}
                        className="p-3 bg-slate-50 border border-slate-100 rounded-2xl flex items-center gap-3"
                      >
                        <div className="w-14 h-14 rounded-xl overflow-hidden bg-white border border-slate-200 shrink-0">
                          {item.image ? (
                            <img src={item.image} alt="" className="w-full h-full object-cover" />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-slate-300">
                              <ShoppingBag className="w-6 h-6" />
                            </div>
                          )}
                        </div>

                        <div className="flex-1 min-w-0">
                          <p className="font-bold text-xs text-slate-800 truncate">
                            {item.productName}
                          </p>
                          <div className="flex items-center gap-2 mt-0.5 text-[11px] text-slate-500">
                            {item.color && (
                              <span className="bg-white px-1.5 py-0.5 rounded border border-slate-200 text-slate-600">
                                {item.color}
                              </span>
                            )}
                            {item.size && (
                              <span className="bg-white px-1.5 py-0.5 rounded border border-slate-200 text-slate-600">
                                {item.size}
                              </span>
                            )}
                            <span className="font-semibold text-slate-700">
                              {formatCurrency(item.unitPrice)}
                            </span>
                          </div>

                          <div className="flex items-center justify-between mt-2">
                            {/* Quantity Stepper */}
                            <div className="flex items-center border border-slate-200 rounded-lg bg-white p-0.5">
                              <button
                                onClick={() => updateCartQuantity(item.variantId, item.quantity - 1)}
                                className="w-6 h-6 flex items-center justify-center text-slate-600 font-bold hover:bg-slate-100 rounded"
                              >
                                -
                              </button>
                              <span className="w-7 text-center font-bold text-xs">{item.quantity}</span>
                              <button
                                disabled={item.quantity >= item.availableStock}
                                onClick={() => updateCartQuantity(item.variantId, item.quantity + 1)}
                                className="w-6 h-6 flex items-center justify-center text-slate-600 font-bold hover:bg-slate-100 rounded disabled:opacity-40"
                              >
                                +
                              </button>
                            </div>

                            <div className="flex items-center gap-2">
                              <span className="font-extrabold text-xs text-indigo-700">
                                {formatCurrency(item.unitPrice * item.quantity)}
                              </span>
                              <button
                                onClick={() => removeFromCart(item.variantId)}
                                className="text-slate-400 hover:text-rose-500 p-1"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Coupon / Discount Code Box */}
                  <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-100 space-y-2">
                    <div className="flex items-center justify-between text-xs font-bold text-slate-800">
                      <div className="flex items-center gap-1.5">
                        <Tag className="w-4 h-4 text-indigo-600" />
                        <span>کد تخفیف فروشگاه</span>
                      </div>
                    </div>

                    {appliedCoupon ? (
                      <div className="p-2.5 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center justify-between text-xs">
                        <div className="flex items-center gap-2">
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                          <div>
                            <p className="font-extrabold text-emerald-800">{appliedCoupon.code}</p>
                            <p className="text-[11px] text-emerald-700">
                              {appliedCoupon.description} (-{formatCurrency(appliedCoupon.discountAmount)})
                            </p>
                          </div>
                        </div>
                        <button
                          onClick={removeCoupon}
                          className="text-slate-400 hover:text-rose-600 p-1"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    ) : (
                      <div className="space-y-1.5">
                        <div className="flex gap-2">
                          <input
                            type="text"
                            value={cartCouponCode}
                            onChange={(e) => setCartCouponCode(e.target.value.toUpperCase())}
                            placeholder="کد تخفیف خود را وارد کنید"
                            dir="ltr"
                            className="flex-1 px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none uppercase font-mono tracking-wider text-left"
                          />
                          <button
                            type="button"
                            disabled={!cartCouponCode.trim() || isValidatingCoupon}
                            onClick={handleApplyCoupon}
                            className="px-3.5 py-1.5 bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white rounded-xl text-xs font-semibold transition-colors"
                          >
                            {isValidatingCoupon ? 'بررسی...' : 'اعمال'}
                          </button>
                        </div>
                        {couponError && (
                          <p className="text-[11px] text-rose-600 flex items-center gap-1 font-medium">
                            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                            <span>{couponError}</span>
                          </p>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Customer Information for Cart Checkout */}
                  <div className="space-y-2.5 pt-2">
                    <p className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                      <Truck className="w-4 h-4 text-indigo-600" />
                      <span>مشخصات تحویل گیرنده پستی</span>
                    </p>

                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="text"
                        placeholder="نام و نام خانوادگی *"
                        value={checkoutForm.fullName}
                        onChange={(e) =>
                          setCheckoutForm({ ...checkoutForm, fullName: e.target.value })
                        }
                        className="px-3 py-2 text-xs border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                      />
                      <input
                        type="tel"
                        dir="ltr"
                        placeholder="شماره موبایل *"
                        value={checkoutForm.phone}
                        onChange={(e) =>
                          setCheckoutForm({ ...checkoutForm, phone: e.target.value })
                        }
                        className="px-3 py-2 text-xs border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none text-left"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="text"
                        placeholder="شهر *"
                        value={checkoutForm.city}
                        onChange={(e) =>
                          setCheckoutForm({ ...checkoutForm, city: e.target.value })
                        }
                        className="px-3 py-2 text-xs border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                      />
                      <input
                        type="text"
                        dir="ltr"
                        placeholder="کد پستی"
                        value={checkoutForm.postalCode}
                        onChange={(e) =>
                          setCheckoutForm({ ...checkoutForm, postalCode: e.target.value })
                        }
                        className="px-3 py-2 text-xs border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none text-left"
                      />
                    </div>

                    <textarea
                      rows={2}
                      placeholder="آدرس دقیق پستی (خیابان، کوچه، پلاک، واحد) *"
                      value={checkoutForm.address}
                      onChange={(e) =>
                        setCheckoutForm({ ...checkoutForm, address: e.target.value })
                      }
                      className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                    />

                    <input
                      type="text"
                      placeholder="توضیحات و یادداشت سفارش (اختیاری)"
                      value={checkoutForm.notes}
                      onChange={(e) =>
                        setCheckoutForm({ ...checkoutForm, notes: e.target.value })
                      }
                      className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                    />

                    {/* Shipping Method Selector inside Drawer */}
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        روش ارسال بسته:
                      </label>
                      <div className="grid grid-cols-3 gap-1.5 text-xs">
                        {[
                          { id: 'post', label: 'پست پیشتاز' },
                          { id: 'tipax', label: 'تیپاکس' },
                          { id: 'courier', label: 'پیک ویژه' },
                        ].map((m) => (
                          <button
                            key={m.id}
                            type="button"
                            onClick={() => setShippingMethod(m.id as any)}
                            className={`py-1.5 px-2 rounded-xl border text-center transition-all ${
                              shippingMethod === m.id
                                ? 'border-indigo-600 bg-indigo-50 text-indigo-900 font-bold'
                                : 'border-slate-200 bg-white text-slate-600'
                            }`}
                          >
                            <span className="text-[11px]">{m.label}</span>
                          </button>
                        ))}
                      </div>
                    </div>

                    {checkoutError && (
                      <div className="p-2.5 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-xs flex items-center gap-2">
                        <AlertCircle className="w-4 h-4 shrink-0" />
                        <span>{checkoutError}</span>
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>

            {/* Drawer Footer & Checkout Button */}
            {cart.length > 0 && (
              <div className="p-4 border-t border-slate-200 bg-slate-50 space-y-3">
                <div className="space-y-1.5 text-xs">
                  <div className="flex justify-between text-slate-600">
                    <span>جمع اقلام سبد:</span>
                    <span>{formatCurrency(cartSubtotal)}</span>
                  </div>

                  {cartDiscountAmount > 0 && (
                    <div className="flex justify-between text-emerald-600 font-bold">
                      <span>تخفیف ویژه کد:</span>
                      <span>-{formatCurrency(cartDiscountAmount)}</span>
                    </div>
                  )}

                  <div className="flex justify-between text-slate-600">
                    <span>هزینه ارسال بسته:</span>
                    {cartShippingFee === 0 ? (
                      <span className="text-emerald-600 font-bold">رایگان (طرح ویژه)</span>
                    ) : (
                      <span>{formatCurrency(cartShippingFee)}</span>
                    )}
                  </div>

                  <div className="flex justify-between text-slate-900 font-black text-sm pt-2 border-t border-slate-200">
                    <span>مبلغ قابل پرداخت:</span>
                    <span className="text-indigo-700">{formatCurrency(cartGrandTotal)}</span>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={
                    cartCheckoutMutation.isPending ||
                    !checkoutForm.fullName.trim() ||
                    !checkoutForm.phone.trim() ||
                    !checkoutForm.address.trim()
                  }
                  onClick={() => cartCheckoutMutation.mutate()}
                  className="w-full py-3.5 px-4 bg-gradient-to-r from-emerald-600 to-emerald-700 hover:from-emerald-700 hover:to-emerald-800 text-white rounded-2xl font-bold text-xs shadow-lg shadow-emerald-600/25 flex items-center justify-center gap-2 transition-all disabled:opacity-50"
                >
                  <Check className="w-4 h-4" />
                  <span>
                    {cartCheckoutMutation.isPending
                      ? 'در حال ثبت نهایی و صدور فاکتور...'
                      : `تکمیل خرید و دریافت فاکتور پرداخت (${formatCurrency(cartGrandTotal)})`}
                  </span>
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* Mobile-First App-Like Bottom Navigation Bar */}
      {/* ======================================================== */}
      <nav className="sm:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-lg border-t border-slate-200/90 px-3 py-2 flex items-center justify-around shadow-2xl">
        {/* Store Home */}
        <button
          onClick={() => {
            setSelectedCategory('all');
            setShowWishlistOnly(false);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          className={`flex flex-col items-center gap-0.5 text-[10px] font-bold ${
            selectedCategory === 'all' && !showWishlistOnly
              ? 'text-indigo-600'
              : 'text-slate-500'
          }`}
        >
          <ShoppingBag className="w-5 h-5" />
          <span>ویترین</span>
        </button>

        {/* Categories / Filter */}
        <button
          onClick={() => {
            const catElem = document.querySelector('.no-scrollbar');
            catElem?.scrollIntoView({ behavior: 'smooth' });
          }}
          className="flex flex-col items-center gap-0.5 text-[10px] font-bold text-slate-500"
        >
          <Layers className="w-5 h-5" />
          <span>دسته‌ها</span>
        </button>

        {/* Wishlist */}
        <button
          onClick={() => setShowWishlistOnly((prev) => !prev)}
          className={`flex flex-col items-center gap-0.5 text-[10px] font-bold relative ${
            showWishlistOnly ? 'text-rose-600' : 'text-slate-500'
          }`}
        >
          <Heart className={`w-5 h-5 ${showWishlistOnly ? 'fill-rose-600' : ''}`} />
          <span>علاقه‌مندی</span>
          {wishlist.length > 0 && (
            <span className="absolute -top-1 -right-1 min-w-4 h-4 px-1 rounded-full bg-rose-500 text-white text-[9px] font-black flex items-center justify-center">
              {wishlist.length}
            </span>
          )}
        </button>

        {/* Order Tracking */}
        <button
          onClick={() => setIsTrackingOpen(true)}
          className="flex flex-col items-center gap-0.5 text-[10px] font-bold text-slate-500"
        >
          <Package className="w-5 h-5 text-indigo-500" />
          <span>رهگیری پست</span>
        </button>

        {/* Cart */}
        <button
          onClick={() => setIsCartOpen(true)}
          className="flex flex-col items-center gap-0.5 text-[10px] font-bold text-slate-700 relative"
        >
          <div className="relative">
            <ShoppingCart className="w-5 h-5 text-indigo-600" />
            {cartItemCount > 0 && (
              <span className="absolute -top-1.5 -right-2 min-w-4 h-4 px-1 rounded-full bg-amber-400 text-slate-950 text-[9px] font-black flex items-center justify-center">
                {cartItemCount}
              </span>
            )}
          </div>
          <span>سبد خرید</span>
        </button>
      </nav>

      {/* ======================================================== */}
      {/* Live Social Proof Purchases Ticker */}
      {/* ======================================================== */}
      {showSocialProofToast && recentPurchases.length > 0 && (
        <div className="fixed bottom-20 sm:bottom-6 right-4 sm:right-6 z-40 bg-white/95 backdrop-blur-md border border-slate-200/90 rounded-2xl shadow-2xl p-3 max-w-xs flex items-center gap-3 animate-in fade-in slide-in-from-bottom-4">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold text-xs shrink-0 border border-emerald-200/60 shadow-xs">
            🛍️
          </div>
          <div className="min-w-0 flex-1 text-right">
            <div className="flex items-center justify-between">
              <span className="font-bold text-xs text-slate-900 truncate">
                {recentPurchases[socialProofIdx]?.customer}
              </span>
              <span className="text-[10px] text-slate-400">
                {recentPurchases[socialProofIdx]?.time_ago}
              </span>
            </div>
            <p className="text-[11px] text-slate-600 truncate mt-0.5">
              خرید «{recentPurchases[socialProofIdx]?.product}» از {recentPurchases[socialProofIdx]?.city}
            </p>
          </div>
          <button
            onClick={() => setShowSocialProofToast(false)}
            className="text-slate-400 hover:text-slate-600 p-0.5"
            title="بستن"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* ======================================================== */}
      {/* Floating VIP Customer Support Hub */}
      {/* ======================================================== */}
      <div className="fixed bottom-20 sm:bottom-6 left-4 sm:left-6 z-40">
        {isSupportHubOpen && (
          <div className="mb-2 bg-white rounded-3xl shadow-2xl border border-slate-200 p-3.5 w-64 space-y-2 text-right animate-in fade-in slide-in-from-bottom-3" dir="rtl">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <span className="text-xs font-black text-slate-900 flex items-center gap-1.5">
                <MessageCircle className="w-4 h-4 text-indigo-600" />
                <span>پشتیبانی سریع خریداران</span>
              </span>
              <button onClick={() => setIsSupportHubOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            {store?.telegram && (
              <a
                href={`https://t.me/${store.telegram.replace('@', '')}`}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-2 p-2 hover:bg-sky-50 text-slate-700 hover:text-sky-700 rounded-xl text-xs font-bold transition-colors"
              >
                <Send className="w-4 h-4 text-sky-500" />
                <span>پشتیبانی تلگرام (پاسخ سریع)</span>
              </a>
            )}

            {store?.instagram && (
              <a
                href={`https://instagram.com/${store.instagram.replace('@', '')}`}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-2 p-2 hover:bg-pink-50 text-slate-700 hover:text-pink-700 rounded-xl text-xs font-bold transition-colors"
              >
                <Instagram className="w-4 h-4 text-pink-500" />
                <span>دایرکت اینستاگرام</span>
              </a>
            )}

            <button
              onClick={() => {
                setIsSupportHubOpen(false);
                setIsTrackingOpen(true);
              }}
              className="w-full flex items-center gap-2 p-2 hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-bold transition-colors text-right"
            >
              <Package className="w-4 h-4 text-indigo-500" />
              <span>پیگیری وضعیت مرسوله پستی</span>
            </button>

            {store?.phone && (
              <a
                href={`tel:${store.phone}`}
                className="flex items-center gap-2 p-2 hover:bg-emerald-50 text-slate-700 hover:text-emerald-700 rounded-xl text-xs font-bold transition-colors"
              >
                <Phone className="w-4 h-4 text-emerald-500" />
                <span>تماس با فروشگاه ({store.phone})</span>
              </a>
            )}
          </div>
        )}

        <button
          onClick={() => setIsSupportHubOpen(!isSupportHubOpen)}
          className="w-12 h-12 rounded-full bg-gradient-to-tr from-indigo-600 to-indigo-800 hover:from-indigo-700 hover:to-indigo-900 text-white shadow-xl flex items-center justify-center transition-all hover:scale-105 active:scale-95"
          title="پشتیبانی مشتریان"
        >
          {isSupportHubOpen ? <X className="w-5 h-5" /> : <MessageCircle className="w-6 h-6" />}
        </button>
      </div>

      {/* ======================================================== */}
      {/* Full-Screen Instagram Story Player */}
      {/* ======================================================== */}
      {currentStory && (
        <div className="fixed inset-0 z-70 bg-black/95 backdrop-blur-md flex items-center justify-center p-0 sm:p-4">
          <div className="relative w-full max-w-md h-full sm:h-[85vh] bg-slate-900 sm:rounded-3xl overflow-hidden flex flex-col justify-between shadow-2xl">
            {/* Top Progress Bars */}
            <div className="absolute top-3 left-3 right-3 z-30 flex items-center gap-1.5">
              {currentSlides.map((_, sIdx) => (
                <div key={sIdx} className="flex-1 h-1 bg-white/30 rounded-full overflow-hidden">
                  <div
                    className={`h-full bg-white transition-all duration-300 ${
                      sIdx < activeSlideIdx ? 'w-full' : sIdx === activeSlideIdx ? 'w-full animate-pulse' : 'w-0'
                    }`}
                  />
                </div>
              ))}
            </div>

            {/* Top Bar with Story Title & Close Button */}
            <div className="absolute top-6 left-3 right-3 z-30 flex items-center justify-between text-white" dir="rtl">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-full overflow-hidden border border-white/50 bg-slate-800">
                  <img src={currentStory.cover} alt="" className="w-full h-full object-cover" />
                </div>
                <div>
                  <span className="font-bold text-xs block text-white">{currentStory.title}</span>
                  <span className="text-[10px] text-slate-300 block">
                    {currentSlides[activeSlideIdx]?.customer || store?.name}
                  </span>
                </div>
              </div>
              <button
                onClick={() => setActiveStoryIdx(null)}
                className="p-1.5 bg-black/40 hover:bg-black/60 rounded-full text-white backdrop-blur-xs transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Slide Image */}
            <div className="relative w-full h-full flex items-center justify-center bg-black">
              <img
                src={currentSlides[activeSlideIdx]?.image || currentStory.cover}
                alt=""
                className="w-full h-full object-cover select-none"
              />

              {/* Tap zones for left/right slide navigation */}
              <div
                onClick={nextStorySlide}
                className="absolute inset-y-0 left-0 w-1/2 cursor-pointer z-20"
                title="اسلاید بعدی"
              />
              <div
                onClick={prevStorySlide}
                className="absolute inset-y-0 right-0 w-1/2 cursor-pointer z-20"
                title="اسلاید قبلی"
              />
            </div>

            {/* Caption & Quick CTA Button */}
            <div className="absolute bottom-6 left-4 right-4 z-30 p-4 bg-gradient-to-t from-black/90 via-black/60 to-transparent rounded-2xl text-right space-y-2.5" dir="rtl">
              <p className="text-xs sm:text-sm text-white font-medium leading-relaxed drop-shadow-md">
                {currentSlides[activeSlideIdx]?.caption}
              </p>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    setActiveStoryIdx(null);
                    setIsCartOpen(true);
                  }}
                  className="flex-1 py-2 px-3 bg-white text-slate-950 rounded-xl font-black text-xs hover:bg-slate-100 transition-colors shadow-md flex items-center justify-center gap-1.5"
                >
                  <ShoppingBag className="w-4 h-4 text-indigo-600" />
                  <span>مشاهده و سفارش آنلاین</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* Customer Review Submission Modal */}
      {/* ======================================================== */}
      {isSubmitReviewOpen && (
        <div className="fixed inset-0 z-60 bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 text-right" dir="rtl">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
              <div className="flex items-center gap-2">
                <Star className="w-5 h-5 text-amber-500 fill-amber-500" />
                <h3 className="font-black text-slate-900 text-base">ثبت نظر و تجربه خرید شما</h3>
              </div>
              <button onClick={() => setIsSubmitReviewOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                reviewMutation.mutate();
              }}
              className="space-y-3.5 text-xs"
            >
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">نام شما *</label>
                  <input
                    type="text"
                    required
                    value={reviewAuthor}
                    onChange={(e) => setNewReviewAuthor(e.target.value)}
                    placeholder="مثال: مریم سعیدی"
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-900 focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">شهر سکونت *</label>
                  <input
                    type="text"
                    required
                    value={reviewCity}
                    onChange={(e) => setNewReviewCity(e.target.value)}
                    placeholder="مثال: اصفهان"
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">امتیاز کیفی شما به فروشگاه:</label>
                <div className="flex items-center gap-1.5">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setNewReviewRating(star)}
                      className="p-1 text-amber-500 transition-transform hover:scale-125"
                    >
                      <Star
                        className={`w-6 h-6 ${star <= reviewRating ? 'fill-amber-500 text-amber-500' : 'text-slate-300'}`}
                      />
                    </button>
                  ))}
                  <span className="mr-2 text-xs font-bold text-slate-600 font-mono">
                    ({reviewRating} از ۵ ستاره)
                  </span>
                </div>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">متن نظر و تجربه شما از کیفیت و ارسال *</label>
                <textarea
                  required
                  rows={3}
                  value={reviewComment}
                  onChange={(e) => setNewReviewComment(e.target.value)}
                  placeholder="کیفیت دوخت، جنس پارچه، سرعت ارسال پستی و برخورد پشتیبانی..."
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">نام محصول خریداری شده (اختیاری):</label>
                <input
                  type="text"
                  value={reviewProduct}
                  onChange={(e) => setNewReviewProduct(e.target.value)}
                  placeholder="مثال: هودی کلاه‌دار پاییزه"
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-800"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsSubmitReviewOpen(false)}
                  className="px-4 py-2 text-slate-500 hover:bg-slate-100 rounded-xl font-bold"
                >
                  انصراف
                </button>
                <button
                  type="submit"
                  disabled={reviewMutation.isPending || !reviewAuthor.trim() || !reviewComment.trim()}
                  className="px-5 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl font-bold shadow-md disabled:opacity-50"
                >
                  {reviewMutation.isPending ? 'در حال ثبت...' : 'ثبت و ارسال دیدگاه'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* Product Comparison Modal */}
      {/* ======================================================== */}
      {isCompareOpen && compareProductA && (
        <div className="fixed inset-0 z-60 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4">
          <div className="bg-white rounded-3xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-5 sm:p-6 text-right" dir="rtl">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
              <div className="flex items-center gap-2">
                <Scale className="w-5 h-5 text-indigo-600" />
                <h3 className="font-black text-slate-900 text-base">مقایسه تخصصی مشخصات محصولات</h3>
              </div>
              <button onClick={() => setIsCompareOpen(false)} className="text-slate-400 hover:text-slate-600 p-1">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-4">
              {/* Product A */}
              <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-3">
                <div className="aspect-4/5 rounded-xl overflow-hidden bg-white border border-slate-200">
                  <img
                    src={compareProductA.images?.[0] || 'https://images.unsplash.com/photo-1521572267360-ee0c2909d518?w=800'}
                    alt=""
                    className="w-full h-full object-cover"
                  />
                </div>
                <h4 className="font-bold text-xs sm:text-sm text-slate-900">{compareProductA.name}</h4>
                <div className="space-y-1.5 text-xs">
                  <div className="flex justify-between">
                    <span className="text-slate-400">قیمت:</span>
                    <span className="font-bold text-indigo-700">
                      {formatCurrency(compareProductA.discount_price || compareProductA.price)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">جنس:</span>
                    <span className="font-semibold text-slate-800">{compareProductA.material || 'نخ پنبه'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">فصل:</span>
                    <span className="font-semibold text-slate-800">{compareProductA.season || 'چهارفصل'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">موجودی:</span>
                    <span className="font-semibold text-emerald-600">{compareProductA.total_available_stock} عدد</span>
                  </div>
                </div>
                <button
                  onClick={() => {
                    setIsCompareOpen(false);
                    openProductModal(compareProductA);
                  }}
                  className="w-full py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition-colors"
                >
                  مشاهده و خرید
                </button>
              </div>

              {/* Product B */}
              {compareProductB ? (
                <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-3">
                  <div className="aspect-4/5 rounded-xl overflow-hidden bg-white border border-slate-200">
                    <img
                      src={compareProductB.images?.[0] || 'https://images.unsplash.com/photo-1521572267360-ee0c2909d518?w=800'}
                      alt=""
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <h4 className="font-bold text-xs sm:text-sm text-slate-900">{compareProductB.name}</h4>
                  <div className="space-y-1.5 text-xs">
                    <div className="flex justify-between">
                      <span className="text-slate-400">قیمت:</span>
                      <span className="font-bold text-indigo-700">
                        {formatCurrency(compareProductB.discount_price || compareProductB.price)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">جنس:</span>
                      <span className="font-semibold text-slate-800">{compareProductB.material || 'نخ پنبه'}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">فصل:</span>
                      <span className="font-semibold text-slate-800">{compareProductB.season || 'چهارفصل'}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">موجودی:</span>
                      <span className="font-semibold text-emerald-600">{compareProductB.total_available_stock} عدد</span>
                    </div>
                  </div>
                  <button
                    onClick={() => {
                      setIsCompareOpen(false);
                      openProductModal(compareProductB);
                    }}
                    className="w-full py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition-colors"
                  >
                    مشاهده و خرید
                  </button>
                </div>
              ) : (
                <div className="p-4 bg-slate-50 rounded-2xl border border-dashed border-slate-300 flex flex-col items-center justify-center text-center p-6 text-slate-400 text-xs">
                  کالای دومی برای مقایسه انتخاب نشده است.
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PublicStorePage;
