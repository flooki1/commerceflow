import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { productsApi } from '../../api/products';
import { couponsApi, CouponItem } from '../../api/coupons';
import { Product, Category, ProductVariant } from '../../types';
import { PageHeader } from '../../components/shared/PageHeader';
import { SearchInput } from '../../components/shared/SearchInput';
import { EmptyState } from '../../components/shared/EmptyState';
import { LoadingSkeleton } from '../../components/shared/LoadingSkeleton';
import { formatCurrency } from '../../lib/utils';
import {
  PackagePlus,
  Package,
  Layers,
  ChevronRight,
  ChevronLeft,
  X,
  Tag,
  Edit3,
  Trash2,
  ExternalLink,
  Image as ImageIcon,
  Plus,
  Percent,
  Check,
  Copy,
  FolderPlus,
  Sparkles,
  Eye,
  Sliders,
  AlertTriangle,
  Gift,
  Calendar,
  Store,
} from 'lucide-react';
import { Link } from 'react-router-dom';

export const ProductsPage: React.FC = () => {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [page, setPage] = useState(1);

  // Modals state
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [variantsProduct, setVariantsProduct] = useState<Product | null>(null);
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
  const [isCouponsModalOpen, setIsCouponsModalOpen] = useState(false);
  const [previewImage, setPreviewImage] = useState<string | null>(null);
  const [copiedStoreLink, setCopiedStoreLink] = useState(false);

  // Coupon Form state
  const [couponFormData, setCouponFormData] = useState({
    code: '',
    description: '',
    discount_type: 'percent' as 'percent' | 'fixed',
    discount_value: '',
    min_subtotal: '',
    max_discount: '',
    usage_limit: '',
  });
  const [couponFormError, setCouponFormError] = useState<string | null>(null);


  // New product form
  const [formData, setFormData] = useState({
    sku: '',
    name: '',
    description: '',
    category_id: '',
    brand: '',
    material: '',
    season: 'چهار فصل',
    price: '',
    discount_price: '',
    status: 'active',
    imageUrl: '',
    images: [] as string[],
    color: 'مشکی',
    size: 'L',
    initial_stock: 10,
  });
  const [createError, setCreateError] = useState<string | null>(null);

  // Edit product form
  const [editFormData, setEditFormData] = useState({
    name: '',
    description: '',
    category_id: '',
    brand: '',
    material: '',
    season: '',
    price: '',
    discount_price: '',
    status: 'active',
    imageUrl: '',
    images: [] as string[],
  });

  // Variant manager form
  const [newVariant, setNewVariant] = useState({
    color: '',
    size: '',
    sku_suffix: '',
    price_override: '',
    initial_stock: 5,
  });

  // Category manager form
  const [newCategoryName, setNewCategoryName] = useState('');
  const [newCategorySlug, setNewCategorySlug] = useState('');

  // 1. Fetch categories
  const { data: categories = [] } = useQuery<Category[]>({
    queryKey: ['categories'],
    queryFn: async () => {
      const res = await productsApi.getCategories();
      return res.data;
    },
  });

  // 2. Fetch products
  const { data, isLoading } = useQuery({
    queryKey: ['products', { page, search, selectedCategory, statusFilter }],
    queryFn: async () => {
      const res = await productsApi.list({
        page,
        size: 15,
        search: search || undefined,
        category_id: selectedCategory !== 'all' ? selectedCategory : undefined,
        status: statusFilter !== 'all' ? statusFilter : undefined,
      });
      return res.data;
    },
  });

  // 3. Fetch product variants for variant manager
  const { data: currentVariants = [], refetch: refetchVariants } = useQuery({
    queryKey: ['product-variants', variantsProduct?.id],
    queryFn: async () => {
      if (!variantsProduct) return [];
      const res = await productsApi.getVariants(variantsProduct.id);
      return res.data;
    },
    enabled: !!variantsProduct,
  });

  // Create product mutation
  const createMutation = useMutation({
    mutationFn: async () => {
      setCreateError(null);
      // 1. Create product
      const allImages = [...formData.images];
      if (formData.imageUrl.trim() && !allImages.includes(formData.imageUrl.trim())) {
        allImages.push(formData.imageUrl.trim());
      }

      const pRes = await productsApi.create({
        sku: formData.sku,
        name: formData.name,
        description: formData.description || undefined,
        category_id: formData.category_id || undefined,
        brand: formData.brand || undefined,
        material: formData.material || undefined,
        season: formData.season,
        price: Number(formData.price),
        discount_price: formData.discount_price ? Number(formData.discount_price) : undefined,
        status: formData.status,
        images: allImages,
      });
      const prodId = pRes.data.id;

      // 2. Add first variant
      await productsApi.addVariant(prodId, {
        color: formData.color,
        size: formData.size,
        initial_stock: Number(formData.initial_stock) || 0,
        low_stock_threshold: 3,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products'] });
      queryClient.invalidateQueries({ queryKey: ['categories'] });
      queryClient.invalidateQueries({ queryKey: ['inventory'] });
      setIsCreateOpen(false);
      setFormData({
        sku: '',
        name: '',
        description: '',
        category_id: '',
        brand: '',
        material: '',
        season: 'چهار فصل',
        price: '',
        discount_price: '',
        status: 'active',
        imageUrl: '',
        images: [],
        color: 'مشکی',
        size: 'L',
        initial_stock: 10,
      });
    },
    onError: (err: any) => {
      setCreateError(err.response?.data?.detail || 'خطا در ثبت محصول');
    },
  });

  // Update product mutation
  const updateMutation = useMutation({
    mutationFn: async () => {
      if (!editingProduct) return;
      const allImages = [...editFormData.images];
      if (editFormData.imageUrl.trim() && !allImages.includes(editFormData.imageUrl.trim())) {
        allImages.push(editFormData.imageUrl.trim());
      }

      await productsApi.update(editingProduct.id, {
        name: editFormData.name,
        description: editFormData.description || undefined,
        category_id: editFormData.category_id || undefined,
        brand: editFormData.brand || undefined,
        material: editFormData.material || undefined,
        season: editFormData.season || undefined,
        price: Number(editFormData.price),
        discount_price: editFormData.discount_price ? Number(editFormData.discount_price) : null,
        status: editFormData.status,
        images: allImages,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products'] });
      queryClient.invalidateQueries({ queryKey: ['categories'] });
      setEditingProduct(null);
    },
  });

  // Delete product mutation
  const deleteMutation = useMutation({
    mutationFn: async (productId: string) => {
      if (!confirm('آیا از حذف این کالا و تمامی تنوع‌ها و موجودی‌های مرتبط با آن مطمئن هستید؟')) {
        return;
      }
      await productsApi.delete(productId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products'] });
      queryClient.invalidateQueries({ queryKey: ['categories'] });
      queryClient.invalidateQueries({ queryKey: ['inventory'] });
    },
  });

  // Toggle status mutation
  const toggleStatusMutation = useMutation({
    mutationFn: async ({ id, newStatus }: { id: string; newStatus: string }) => {
      await productsApi.update(id, { status: newStatus });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products'] });
    },
  });

  // Add Variant mutation
  const addVariantMutation = useMutation({
    mutationFn: async () => {
      if (!variantsProduct) return;
      await productsApi.addVariant(variantsProduct.id, {
        color: newVariant.color || 'تک‌رنگ',
        size: newVariant.size || 'Free',
        sku_suffix: newVariant.sku_suffix || undefined,
        price_override: newVariant.price_override ? Number(newVariant.price_override) : undefined,
        initial_stock: Number(newVariant.initial_stock) || 0,
        low_stock_threshold: 3,
      });
    },
    onSuccess: () => {
      refetchVariants();
      queryClient.invalidateQueries({ queryKey: ['products'] });
      queryClient.invalidateQueries({ queryKey: ['inventory'] });
      setNewVariant({
        color: '',
        size: '',
        sku_suffix: '',
        price_override: '',
        initial_stock: 5,
      });
    },
  });

  // Delete Variant mutation
  const deleteVariantMutation = useMutation({
    mutationFn: async (variantId: string) => {
      if (!variantsProduct) return;
      if (!confirm('آیا از حذف این تنوع اطمینان دارید؟')) return;
      await productsApi.deleteVariant(variantsProduct.id, variantId);
    },
    onSuccess: () => {
      refetchVariants();
      queryClient.invalidateQueries({ queryKey: ['products'] });
      queryClient.invalidateQueries({ queryKey: ['inventory'] });
    },
  });

  // Create Category mutation
  const createCategoryMutation = useMutation({
    mutationFn: async () => {
      if (!newCategoryName.trim()) return;
      await productsApi.createCategory({
        name: newCategoryName.trim(),
        slug: newCategorySlug.trim() || undefined,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['categories'] });
      setNewCategoryName('');
      setNewCategorySlug('');
    },
  });

  // Delete Category mutation
  const deleteCategoryMutation = useMutation({
    mutationFn: async (catId: string) => {
      if (!confirm('آیا از حذف این دسته‌بندی اطمینان دارید؟')) return;
      await productsApi.deleteCategory(catId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['categories'] });
      queryClient.invalidateQueries({ queryKey: ['products'] });
    },
  });

  // Coupons Query
  const { data: coupons = [] } = useQuery<CouponItem[]>({
    queryKey: ['coupons'],
    queryFn: async () => {
      const res = await couponsApi.getCoupons();
      return res.data;
    },
  });

  // Create Coupon Mutation
  const createCouponMutation = useMutation({
    mutationFn: async () => {
      if (!couponFormData.code.trim()) throw new Error('لطفاً کد تخفیف را وارد کنید');
      if (!couponFormData.discount_value) throw new Error('لطفاً مقدار تخفیف را وارد کنید');

      await couponsApi.createCoupon({
        code: couponFormData.code.trim().toUpperCase(),
        description: couponFormData.description.trim() || undefined,
        discount_type: couponFormData.discount_type,
        discount_value: Number(couponFormData.discount_value),
        min_subtotal: couponFormData.min_subtotal ? Number(couponFormData.min_subtotal) : 0,
        max_discount: couponFormData.max_discount ? Number(couponFormData.max_discount) : undefined,
        usage_limit: couponFormData.usage_limit ? Number(couponFormData.usage_limit) : undefined,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['coupons'] });
      setCouponFormData({
        code: '',
        description: '',
        discount_type: 'percent',
        discount_value: '',
        min_subtotal: '',
        max_discount: '',
        usage_limit: '',
      });
      setCouponFormError(null);
    },
    onError: (err: any) => {
      setCouponFormError(err.response?.data?.detail || 'خطا در ثبت کد تخفیف');
    },
  });

  // Delete Coupon Mutation
  const deleteCouponMutation = useMutation({
    mutationFn: async (id: string) => {
      if (!confirm('آیا از حذف این کد تخفیف اطمینان دارید؟')) return;
      await couponsApi.deleteCoupon(id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['coupons'] });
    },
  });

  const products: Product[] = data?.items || [];
  const totalPages = data?.pages || 1;
  const totalCount = data?.total || 0;

  const copyPublicStoreLink = () => {
    const storeUrl = `${window.location.origin}/store`;
    navigator.clipboard.writeText(storeUrl);
    setCopiedStoreLink(true);
    setTimeout(() => setCopiedStoreLink(false), 2500);
  };

  const openEditModal = (p: Product) => {
    setEditingProduct(p);
    setEditFormData({
      name: p.name,
      description: p.description || '',
      category_id: p.category?.id || '',
      brand: p.brand || '',
      material: p.material || '',
      season: p.season || '',
      price: String(p.price),
      discount_price: p.discount_price ? String(p.discount_price) : '',
      status: p.status,
      imageUrl: '',
      images: p.images || [],
    });
  };

  return (
    <div className="space-y-6 pb-16" dir="rtl">
      {/* Header */}
      <PageHeader
        title="کاتالوگ و مدیریت محصولات"
        subtitle={`مجموعاً ${totalCount} مدل محصول در انبار و فروشگاه شما ثبت شده است`}
        action={
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              onClick={() => setIsCategoryModalOpen(true)}
              className="flex items-center gap-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold px-3.5 py-2.5 rounded-xl transition-all"
            >
              <FolderPlus className="w-4 h-4 text-slate-500" />
              <span>دسته‌بندی‌ها ({categories.length})</span>
            </button>

            <button
              onClick={() => setIsCouponsModalOpen(true)}
              className="flex items-center gap-1.5 bg-purple-50 hover:bg-purple-100 text-purple-700 text-xs font-semibold px-3.5 py-2.5 rounded-xl transition-all border border-purple-200"
            >
              <Tag className="w-4 h-4 text-purple-600" />
              <span>کدهای تخفیف ({coupons.length})</span>
            </button>

            <button
              onClick={copyPublicStoreLink}
              className="flex items-center gap-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-semibold px-3.5 py-2.5 rounded-xl transition-all border border-indigo-200"
              title="کپی لینک ویترین فروشگاه برای بیو اینستاگرام یا کانال تلگرام"
            >
              {copiedStoreLink ? (
                <>
                  <Check className="w-4 h-4 text-emerald-600" />
                  <span className="text-emerald-700">لینک کپی شد!</span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4" />
                  <span>کپی لینک ویترین</span>
                </>
              )}
            </button>

            <Link
              to="/store-settings"
              className="flex items-center gap-1.5 bg-gradient-to-r from-pink-600 to-indigo-600 hover:from-pink-700 hover:to-indigo-700 text-white text-xs font-bold px-3.5 py-2.5 rounded-xl transition-all shadow-md shadow-indigo-600/20"
              title="تنظیمات استوری‌ها، حراج شگفت‌انگیز و اعلان‌های زنده ویترین"
            >
              <Store className="w-4 h-4 text-amber-300" />
              <span>مدیریت ویترین و استوری‌ها</span>
            </Link>

            <Link
              to="/store"
              target="_blank"
              className="flex items-center gap-1.5 bg-slate-800 hover:bg-slate-900 text-white text-xs font-semibold px-3.5 py-2.5 rounded-xl transition-all shadow-sm"
            >
              <Eye className="w-4 h-4 text-amber-400" />
              <span>مشاهده ویترین آنلاین</span>
              <ExternalLink className="w-3.5 h-3.5 opacity-70" />
            </Link>

            <button
              onClick={() => setIsCreateOpen(true)}
              className="flex items-center gap-2 bg-gradient-to-r from-indigo-600 to-indigo-700 hover:from-indigo-700 hover:to-indigo-800 text-white text-xs font-semibold px-4 py-2.5 rounded-xl shadow-md transition-all"
            >
              <PackagePlus className="w-4 h-4" />
              <span>افزودن محصول جدید</span>
            </button>
          </div>
        }
      />

      {/* Filter and Categories Tabs */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm space-y-3">
        <div className="flex flex-col md:flex-row items-center justify-between gap-3">
          <SearchInput
            value={search}
            onChange={(val) => {
              setSearch(val);
              setPage(1);
            }}
            placeholder="جستجوی نام کالا، کد SKU، برند یا توضیحات..."
            className="w-full md:w-80"
          />

          <div className="flex items-center gap-2 w-full md:w-auto justify-end">
            <span className="text-xs text-slate-400 font-medium">وضعیت:</span>
            {['all', 'active', 'draft'].map((st) => (
              <button
                key={st}
                onClick={() => {
                  setStatusFilter(st);
                  setPage(1);
                }}
                className={`px-3 py-1.5 text-xs font-medium rounded-xl transition-all ${
                  statusFilter === st
                    ? 'bg-slate-900 text-white font-bold'
                    : 'bg-slate-100 hover:bg-slate-200 text-slate-600'
                }`}
              >
                {st === 'all' ? 'همه' : st === 'active' ? 'فعال' : 'پیش‌نویس'}
              </button>
            ))}

            <Link
              to="/inventory"
              className="text-xs font-semibold text-indigo-600 hover:underline flex items-center gap-1 mr-3 border-r pr-3 border-slate-200"
            >
              <Layers className="w-4 h-4" />
              <span>مدیریت موجودی انبار</span>
            </Link>
          </div>
        </div>

        {/* Categories Bar */}
        <div className="flex items-center gap-2 overflow-x-auto pt-2 border-t border-slate-100 no-scrollbar">
          <button
            onClick={() => {
              setSelectedCategory('all');
              setPage(1);
            }}
            className={`px-3 py-1 rounded-xl text-xs whitespace-nowrap transition-all ${
              selectedCategory === 'all'
                ? 'bg-indigo-600 text-white font-bold shadow-sm'
                : 'bg-slate-50 hover:bg-slate-100 text-slate-600 border border-slate-200'
            }`}
          >
            همه دسته‌بندی‌ها ({totalCount})
          </button>
          {categories.map((c) => (
            <button
              key={c.id}
              onClick={() => {
                setSelectedCategory(c.id);
                setPage(1);
              }}
              className={`px-3 py-1 rounded-xl text-xs whitespace-nowrap transition-all flex items-center gap-1.5 ${
                selectedCategory === c.id
                  ? 'bg-indigo-600 text-white font-bold shadow-sm'
                  : 'bg-slate-50 hover:bg-slate-100 text-slate-600 border border-slate-200'
              }`}
            >
              <span>{c.name}</span>
              {c.product_count !== undefined && (
                <span
                  className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                    selectedCategory === c.id
                      ? 'bg-white/20 text-white'
                      : 'bg-slate-200 text-slate-600'
                  }`}
                >
                  {c.product_count}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Products Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        {isLoading ? (
          <div className="p-6">
            <LoadingSkeleton rows={6} />
          </div>
        ) : products.length === 0 ? (
          <div className="p-12">
            <EmptyState
              title="محصولی یافت نشد"
              description="می‌توانید عبارت جستجو را تغییر دهید یا محصول جدیدی اضافه کنید."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold">
                  <th className="py-3 px-4">تصویر</th>
                  <th className="py-3 px-4">کد (SKU)</th>
                  <th className="py-3 px-4">نام کالا</th>
                  <th className="py-3 px-4">دسته‌بندی</th>
                  <th className="py-3 px-4">قیمت فروش</th>
                  <th className="py-3 px-4 text-center">تنوع‌ها (واریانت)</th>
                  <th className="py-3 px-4 text-center">کل موجودی</th>
                  <th className="py-3 px-4 text-center">وضعیت</th>
                  <th className="py-3 px-4 text-center">عملیات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {products.map((p) => {
                  const hasDiscount =
                    p.discount_price && Number(p.discount_price) < Number(p.price);
                  const discountPercent = hasDiscount
                    ? Math.round(
                        ((Number(p.price) - Number(p.discount_price)) / Number(p.price)) * 100
                      )
                    : 0;
                  const firstImg = p.images && p.images.length > 0 ? p.images[0] : null;

                  return (
                    <tr key={p.id} className="hover:bg-slate-50/70 transition-colors">
                      {/* Image Thumbnail */}
                      <td className="py-3 px-4">
                        {firstImg ? (
                          <div
                            onClick={() => setPreviewImage(firstImg)}
                            className="w-11 h-11 rounded-xl overflow-hidden border border-slate-200 cursor-pointer hover:opacity-80 transition-opacity bg-slate-100 shadow-2xs"
                          >
                            <img
                              src={firstImg}
                              alt={p.name}
                              className="w-full h-full object-cover"
                            />
                          </div>
                        ) : (
                          <div className="w-11 h-11 rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-400">
                            <ImageIcon className="w-5 h-5" />
                          </div>
                        )}
                      </td>

                      {/* SKU */}
                      <td className="py-3.5 px-4 font-bold text-slate-900" dir="ltr">
                        {p.sku}
                      </td>

                      {/* Name & Details */}
                      <td className="py-3.5 px-4">
                        <span className="font-bold text-slate-800 block text-xs">{p.name}</span>
                        <div className="flex items-center gap-2 mt-0.5 text-[11px] text-slate-400">
                          {p.brand && <span>برند: {p.brand}</span>}
                          {p.material && (
                            <>
                              <span>•</span>
                              <span>جنس: {p.material}</span>
                            </>
                          )}
                          {p.season && (
                            <>
                              <span>•</span>
                              <span>{p.season}</span>
                            </>
                          )}
                        </div>
                      </td>

                      {/* Category */}
                      <td className="py-3.5 px-4 text-slate-600 font-medium">
                        <span className="bg-slate-100 px-2 py-0.5 rounded-md text-[11px]">
                          {p.category?.name || 'عمومی'}
                        </span>
                      </td>

                      {/* Pricing */}
                      <td className="py-3.5 px-4">
                        {hasDiscount ? (
                          <div>
                            <div className="flex items-center gap-1.5">
                              <span className="font-extrabold text-rose-600 text-xs">
                                {formatCurrency(p.discount_price)}
                              </span>
                              <span className="bg-rose-100 text-rose-700 text-[10px] font-black px-1.5 py-0.5 rounded-md">
                                %{discountPercent}-
                              </span>
                            </div>
                            <span className="line-through text-slate-400 text-[11px] block mt-0.5">
                              {formatCurrency(p.price)}
                            </span>
                          </div>
                        ) : (
                          <span className="font-bold text-slate-900">
                            {formatCurrency(p.price)}
                          </span>
                        )}
                      </td>

                      {/* Variants */}
                      <td className="py-3.5 px-4 text-center">
                        <button
                          onClick={() => setVariantsProduct(p)}
                          className="bg-indigo-50 hover:bg-indigo-100 text-indigo-700 px-2.5 py-1 rounded-lg font-semibold transition-colors flex items-center gap-1 mx-auto"
                          title="مدیریت تنوع‌ها (رنگ و سایز)"
                        >
                          <Sliders className="w-3.5 h-3.5" />
                          <span>{p.variant_count || 1} تنوع</span>
                        </button>
                      </td>

                      {/* Stock */}
                      <td className="py-3.5 px-4 text-center">
                        <span
                          className={`font-bold px-2 py-0.5 rounded-lg ${
                            (p.total_stock ?? 0) <= 0
                              ? 'bg-rose-100 text-rose-800'
                              : (p.total_stock ?? 0) <= 5
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-emerald-50 text-emerald-700'
                          }`}
                        >
                          {p.total_stock ?? 0} عدد
                        </span>
                      </td>

                      {/* Status Toggle */}
                      <td className="py-3.5 px-4 text-center">
                        <button
                          onClick={() =>
                            toggleStatusMutation.mutate({
                              id: p.id,
                              newStatus: p.status === 'active' ? 'draft' : 'active',
                            })
                          }
                          className={`px-2.5 py-1 rounded-full font-medium text-[11px] transition-colors ${
                            p.status === 'active'
                              ? 'bg-emerald-100 hover:bg-emerald-200 text-emerald-800'
                              : 'bg-slate-100 hover:bg-slate-200 text-slate-600'
                          }`}
                          title="کلیک برای تغییر وضعیت"
                        >
                          {p.status === 'active' ? 'فعال در فروشگاه' : 'پیش‌نویس'}
                        </button>
                      </td>

                      {/* Actions */}
                      <td className="py-3.5 px-4 text-center">
                        <div className="flex items-center justify-center gap-1">
                          <button
                            onClick={() => openEditModal(p)}
                            className="p-1.5 text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
                            title="ویرایش مشخصات کالا"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => deleteMutation.mutate(p.id)}
                            className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                            title="حذف کالا"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="p-4 border-t border-slate-100 flex items-center justify-between">
            <span className="text-xs text-slate-500">
              صفحه {page} از {totalPages}
            </span>
            <div className="flex items-center gap-1">
              <button
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="p-1.5 border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-40"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
              <button
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="p-1.5 border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-40"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* ======================================================== */}
      {/* 1. Modal: Add Product */}
      {/* ======================================================== */}
      {isCreateOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-3xl shadow-2xl max-w-xl w-full p-6 text-right max-h-[90vh] overflow-y-auto" dir="rtl">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <div className="p-2 bg-indigo-50 text-indigo-600 rounded-xl">
                  <PackagePlus className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-sm">افزودن محصول جدید به کاتالوگ</h3>
                  <p className="text-[11px] text-slate-400">ثبت در سیستم، اختصاص دسته‌بندی و شارژ انبار اولیه</p>
                </div>
              </div>
              <button onClick={() => setIsCreateOpen(false)} className="text-slate-400 hover:text-slate-600 p-1">
                <X className="w-5 h-5" />
              </button>
            </div>

            {createError && (
              <div className="mt-4 p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-xs">
                {createError}
              </div>
            )}

            <form
              onSubmit={(e) => {
                e.preventDefault();
                createMutation.mutate();
              }}
              className="space-y-4 mt-4"
            >
              {/* Name & SKU */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">کد کالا (SKU) *</label>
                  <input
                    type="text"
                    required
                    value={formData.sku}
                    onChange={(e) => setFormData({ ...formData, sku: e.target.value })}
                    placeholder="مثال: HD-101"
                    dir="ltr"
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none text-left"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">نام محصول *</label>
                  <input
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="مثال: هودی اسپرت دورس سه نخ"
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                  />
                </div>
              </div>

              {/* Price & Discount */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">قیمت اصلی (تومان) *</label>
                  <input
                    type="number"
                    required
                    value={formData.price}
                    onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                    placeholder="580000"
                    dir="ltr"
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none text-left"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">قیمت تخفیف‌خورده (اختیاری)</label>
                  <input
                    type="number"
                    value={formData.discount_price}
                    onChange={(e) => setFormData({ ...formData, discount_price: e.target.value })}
                    placeholder="490000"
                    dir="ltr"
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none text-left"
                  />
                </div>
              </div>

              {/* Category & Brand */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">دسته‌بندی</label>
                  <select
                    value={formData.category_id}
                    onChange={(e) => setFormData({ ...formData, category_id: e.target.value })}
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none bg-white"
                  >
                    <option value="">انتخاب دسته‌بندی...</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">برند / تولیدکننده</label>
                  <input
                    type="text"
                    value={formData.brand}
                    onChange={(e) => setFormData({ ...formData, brand: e.target.value })}
                    placeholder="مثال: Zara / تولید اختصاصی"
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                  />
                </div>
              </div>

              {/* Material & Season */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">جنس پارچه / متریال</label>
                  <input
                    type="text"
                    value={formData.material}
                    onChange={(e) => setFormData({ ...formData, material: e.target.value })}
                    placeholder="مثال: ۱۰۰٪ پنبه دورس"
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">فصل</label>
                  <select
                    value={formData.season}
                    onChange={(e) => setFormData({ ...formData, season: e.target.value })}
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none bg-white"
                  >
                    <option value="چهار فصل">چهار فصل</option>
                    <option value="پاییز و زمستان">پاییز و زمستان</option>
                    <option value="بهار و تابستان">بهار و تابستان</option>
                  </select>
                </div>
              </div>

              {/* Image URL input */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">لینک تصویر محصول (URL)</label>
                <div className="flex gap-2">
                  <input
                    type="url"
                    value={formData.imageUrl}
                    onChange={(e) => setFormData({ ...formData, imageUrl: e.target.value })}
                    placeholder="https://images.unsplash.com/photo-..."
                    dir="ltr"
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none text-left"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (formData.imageUrl.trim()) {
                        setFormData({
                          ...formData,
                          images: [...formData.images, formData.imageUrl.trim()],
                          imageUrl: '',
                        });
                      }
                    }}
                    className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-xl"
                  >
                    افزودن
                  </button>
                </div>
                {/* Images Preview List */}
                {formData.images.length > 0 && (
                  <div className="flex flex-wrap gap-2 mt-2">
                    {formData.images.map((img, idx) => (
                      <div key={idx} className="relative group w-14 h-14 rounded-xl overflow-hidden border border-slate-200">
                        <img src={img} alt="img" className="w-full h-full object-cover" />
                        <button
                          type="button"
                          onClick={() =>
                            setFormData({
                              ...formData,
                              images: formData.images.filter((_, i) => i !== idx),
                            })
                          }
                          className="absolute inset-0 bg-rose-900/70 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Initial variant & inventory */}
              <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-200/80 space-y-3">
                <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                  <Sliders className="w-3.5 h-3.5 text-indigo-600" />
                  <span>تنوع اولیه و موجودی انبار</span>
                </span>
                <div className="grid grid-cols-3 gap-2.5">
                  <div>
                    <label className="block text-[11px] text-slate-500 mb-1">رنگ</label>
                    <input
                      type="text"
                      value={formData.color}
                      onChange={(e) => setFormData({ ...formData, color: e.target.value })}
                      className="w-full px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg focus:outline-none bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-500 mb-1">سایز</label>
                    <input
                      type="text"
                      value={formData.size}
                      onChange={(e) => setFormData({ ...formData, size: e.target.value })}
                      className="w-full px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg focus:outline-none bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-500 mb-1">موجودی انبار</label>
                    <input
                      type="number"
                      min={0}
                      value={formData.initial_stock}
                      onChange={(e) =>
                        setFormData({ ...formData, initial_stock: Number(e.target.value) })
                      }
                      className="w-full px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg focus:outline-none bg-white"
                    />
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsCreateOpen(false)}
                  className="px-4 py-2.5 text-xs text-slate-600 hover:bg-slate-100 rounded-xl transition-colors"
                >
                  انصراف
                </button>
                <button
                  type="submit"
                  disabled={createMutation.isPending}
                  className="px-5 py-2.5 text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl disabled:opacity-50 shadow-md transition-all"
                >
                  {createMutation.isPending ? 'در حال ثبت...' : 'ثبت محصول و راه‌اندازی'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* 2. Modal: Edit Product */}
      {/* ======================================================== */}
      {editingProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-3xl shadow-2xl max-w-xl w-full p-6 text-right max-h-[90vh] overflow-y-auto" dir="rtl">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <div className="p-2 bg-indigo-50 text-indigo-600 rounded-xl">
                  <Edit3 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-sm">ویرایش مشخصات کالا: {editingProduct.name}</h3>
                  <p className="text-[11px] text-slate-400">کد کالا: {editingProduct.sku}</p>
                </div>
              </div>
              <button onClick={() => setEditingProduct(null)} className="text-slate-400 hover:text-slate-600 p-1">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                updateMutation.mutate();
              }}
              className="space-y-4 mt-4"
            >
              {/* Name & Status */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">نام محصول *</label>
                  <input
                    type="text"
                    required
                    value={editFormData.name}
                    onChange={(e) => setEditFormData({ ...editFormData, name: e.target.value })}
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">وضعیت نمایش در فروشگاه</label>
                  <select
                    value={editFormData.status}
                    onChange={(e) => setEditFormData({ ...editFormData, status: e.target.value })}
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none bg-white"
                  >
                    <option value="active">فعال (قابل خرید)</option>
                    <option value="draft">پیش‌نویس (مخفی)</option>
                    <option value="archived">بایگانی شده</option>
                  </select>
                </div>
              </div>

              {/* Price & Discount */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">قیمت فروش (تومان) *</label>
                  <input
                    type="number"
                    required
                    value={editFormData.price}
                    onChange={(e) => setEditFormData({ ...editFormData, price: e.target.value })}
                    dir="ltr"
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none text-left"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">قیمت تخفیف ویژه (تومان)</label>
                  <input
                    type="number"
                    value={editFormData.discount_price}
                    onChange={(e) => setEditFormData({ ...editFormData, discount_price: e.target.value })}
                    dir="ltr"
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none text-left"
                  />
                </div>
              </div>

              {/* Category & Brand */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">دسته‌بندی</label>
                  <select
                    value={editFormData.category_id}
                    onChange={(e) => setEditFormData({ ...editFormData, category_id: e.target.value })}
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none bg-white"
                  >
                    <option value="">بدون دسته‌بندی</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">برند</label>
                  <input
                    type="text"
                    value={editFormData.brand}
                    onChange={(e) => setEditFormData({ ...editFormData, brand: e.target.value })}
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                  />
                </div>
              </div>

              {/* Description */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">توضیحات محصول و مشخصات فنی</label>
                <textarea
                  rows={3}
                  value={editFormData.description}
                  onChange={(e) => setEditFormData({ ...editFormData, description: e.target.value })}
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                  placeholder="توضیحات تکمیلی، راهنمای سایز و مشخصات پارچه..."
                />
              </div>

              {/* Images */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">گالری تصاویر محصول</label>
                <div className="flex gap-2">
                  <input
                    type="url"
                    value={editFormData.imageUrl}
                    onChange={(e) => setEditFormData({ ...editFormData, imageUrl: e.target.value })}
                    placeholder="آدرس اینترنتی تصویر جدید (URL)..."
                    dir="ltr"
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none text-left"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (editFormData.imageUrl.trim()) {
                        setEditFormData({
                          ...editFormData,
                          images: [...editFormData.images, editFormData.imageUrl.trim()],
                          imageUrl: '',
                        });
                      }
                    }}
                    className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-xl"
                  >
                    افزودن
                  </button>
                </div>
                {editFormData.images.length > 0 && (
                  <div className="flex flex-wrap gap-2 mt-2">
                    {editFormData.images.map((img, idx) => (
                      <div key={idx} className="relative group w-14 h-14 rounded-xl overflow-hidden border border-slate-200">
                        <img src={img} alt="img" className="w-full h-full object-cover" />
                        <button
                          type="button"
                          onClick={() =>
                            setEditFormData({
                              ...editFormData,
                              images: editFormData.images.filter((_, i) => i !== idx),
                            })
                          }
                          className="absolute inset-0 bg-rose-900/70 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setEditingProduct(null)}
                  className="px-4 py-2.5 text-xs text-slate-600 hover:bg-slate-100 rounded-xl"
                >
                  انصراف
                </button>
                <button
                  type="submit"
                  disabled={updateMutation.isPending}
                  className="px-5 py-2.5 text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl disabled:opacity-50 shadow-md transition-all"
                >
                  {updateMutation.isPending ? 'در حال ذخیره...' : 'ذخیره تغییرات'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* 3. Modal: Variants Manager */}
      {/* ======================================================== */}
      {variantsProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-3xl shadow-2xl max-w-xl w-full p-6 text-right max-h-[90vh] overflow-y-auto" dir="rtl">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <div className="p-2 bg-indigo-50 text-indigo-600 rounded-xl">
                  <Sliders className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-sm">
                    مدیریت تنوع‌ها (واریانت‌های) {variantsProduct.name}
                  </h3>
                  <p className="text-[11px] text-slate-400">تنظیم رنگ، سایز و موجودی دقیق برای این کالا</p>
                </div>
              </div>
              <button onClick={() => setVariantsProduct(null)} className="text-slate-400 hover:text-slate-600 p-1">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* List of existing variants */}
            <div className="mt-4 space-y-2">
              <span className="text-xs font-bold text-slate-700 block">تنوع‌های فعال کالا:</span>
              <div className="divide-y divide-slate-100 border border-slate-200 rounded-2xl overflow-hidden">
                {currentVariants.map((v: any) => (
                  <div key={v.id} className="p-3 bg-white flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-slate-800">{v.color || 'تک‌رنگ'}</span>
                      <span className="text-slate-400">•</span>
                      <span className="bg-slate-100 text-slate-700 px-2 py-0.5 rounded-md font-semibold">
                        سایز: {v.size || 'Free'}
                      </span>
                      {v.price_override && (
                        <span className="text-indigo-600 font-bold">
                          ({formatCurrency(v.price_override)})
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="bg-emerald-50 text-emerald-700 px-2.5 py-1 rounded-lg font-bold">
                        موجودی: {v.inventory?.available ?? 0} عدد
                      </span>
                      <button
                        onClick={() => deleteVariantMutation.mutate(v.id)}
                        className="text-slate-400 hover:text-rose-600 p-1"
                        title="حذف این واریانت"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Add new variant form */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                addVariantMutation.mutate();
              }}
              className="mt-5 p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-3"
            >
              <span className="text-xs font-bold text-slate-800 block">افزودن تنوع (رنگ/سایز) جدید:</span>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <div>
                  <label className="block text-[11px] text-slate-500 mb-1">رنگ</label>
                  <input
                    type="text"
                    required
                    value={newVariant.color}
                    onChange={(e) => setNewVariant({ ...newVariant, color: e.target.value })}
                    placeholder="مثال: سفید"
                    className="w-full px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg bg-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-500 mb-1">سایز</label>
                  <input
                    type="text"
                    required
                    value={newVariant.size}
                    onChange={(e) => setNewVariant({ ...newVariant, size: e.target.value })}
                    placeholder="مثال: XL"
                    className="w-full px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg bg-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-500 mb-1">موجودی انبار</label>
                  <input
                    type="number"
                    min={0}
                    required
                    value={newVariant.initial_stock}
                    onChange={(e) =>
                      setNewVariant({ ...newVariant, initial_stock: Number(e.target.value) })
                    }
                    className="w-full px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg bg-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-500 mb-1">قیمت خاص (تومان)</label>
                  <input
                    type="number"
                    value={newVariant.price_override}
                    onChange={(e) =>
                      setNewVariant({ ...newVariant, price_override: e.target.value })
                    }
                    placeholder="اختیاری"
                    className="w-full px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg bg-white"
                  />
                </div>
              </div>

              <div className="flex justify-end pt-2">
                <button
                  type="submit"
                  disabled={addVariantMutation.isPending}
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-semibold shadow-sm transition-all"
                >
                  {addVariantMutation.isPending ? 'در حال افزودن...' : 'افزودن این واریانت'}
                </button>
              </div>
            </form>

            <div className="flex justify-end pt-4 border-t border-slate-100 mt-4">
              <button
                type="button"
                onClick={() => setVariantsProduct(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl"
              >
                بستن
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* 4. Modal: Category Management */}
      {/* ======================================================== */}
      {isCategoryModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-3xl shadow-2xl max-w-md w-full p-6 text-right" dir="rtl">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <div className="p-2 bg-indigo-50 text-indigo-600 rounded-xl">
                  <FolderPlus className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-sm">مدیریت دسته‌بندی‌های فروشگاه</h3>
                  <p className="text-[11px] text-slate-400">سازماندهی کالاهای کاتالوگ و ویترین آنلاین</p>
                </div>
              </div>
              <button onClick={() => setIsCategoryModalOpen(false)} className="text-slate-400 hover:text-slate-600 p-1">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Existing categories list */}
            <div className="mt-4 space-y-2 max-h-60 overflow-y-auto">
              <span className="text-xs font-bold text-slate-700 block">دسته‌های موجود:</span>
              {categories.length === 0 ? (
                <p className="text-xs text-slate-400 py-3 text-center">هنوز دسته‌بندی‌ای ثبت نشده است.</p>
              ) : (
                <div className="space-y-1.5">
                  {categories.map((c) => (
                    <div
                      key={c.id}
                      className="flex items-center justify-between p-2.5 bg-slate-50 rounded-xl border border-slate-100 text-xs"
                    >
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-800">{c.name}</span>
                        <span className="text-[10px] bg-slate-200/80 text-slate-600 px-2 py-0.5 rounded-md" dir="ltr">
                          {c.slug}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] text-slate-500">
                          {c.product_count || 0} کالا
                        </span>
                        <button
                          onClick={() => deleteCategoryMutation.mutate(c.id)}
                          className="text-slate-400 hover:text-rose-600 p-1"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Add new category */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                createCategoryMutation.mutate();
              }}
              className="mt-4 pt-3 border-t border-slate-100 space-y-3"
            >
              <span className="text-xs font-bold text-slate-800 block">افزودن دسته جدید:</span>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] text-slate-500 mb-1">نام دسته *</label>
                  <input
                    type="text"
                    required
                    value={newCategoryName}
                    onChange={(e) => setNewCategoryName(e.target.value)}
                    placeholder="مثال: شلوار و لگ"
                    className="w-full px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-500 mb-1">شناسه انگلیسی (اختیاری)</label>
                  <input
                    type="text"
                    value={newCategorySlug}
                    onChange={(e) => setNewCategorySlug(e.target.value)}
                    placeholder="pants"
                    dir="ltr"
                    className="w-full px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg focus:outline-none text-left"
                  />
                </div>
              </div>
              <div className="flex justify-end pt-1">
                <button
                  type="submit"
                  disabled={createCategoryMutation.isPending}
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-semibold shadow-sm"
                >
                  {createCategoryMutation.isPending ? 'در حال ثبت...' : 'ثبت دسته‌بندی'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* Modal: Coupons & Discounts Management */}
      {/* ======================================================== */}
      {isCouponsModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm">
          <div className="bg-white rounded-3xl shadow-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto p-6 text-right" dir="rtl">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <div className="w-9 h-9 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
                  <Tag className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-extrabold text-slate-900 text-sm">
                    مدیریت کدهای تخفیف و پروموشن‌ها
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    کوپن‌های درصدی یا مبلغ ثابت با محدودیت سقف و حداقل مبلغ خرید برای مشتریان ویترین
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsCouponsModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {couponFormError && (
              <div className="mt-3 p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-xs flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{couponFormError}</span>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-4">
              {/* Form: Create Coupon */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  createCouponMutation.mutate();
                }}
                className="bg-slate-50 p-4 rounded-2xl border border-slate-100 space-y-3"
              >
                <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
                  <Plus className="w-4 h-4 text-purple-600" />
                  <span>تعریف کوپن تخفیف جدید</span>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    کد تخفیف (لاتین) *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="مثال: SPRING40 یا YALDA"
                    dir="ltr"
                    value={couponFormData.code}
                    onChange={(e) =>
                      setCouponFormData({ ...couponFormData, code: e.target.value.toUpperCase() })
                    }
                    className="w-full px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-purple-500 focus:outline-none uppercase font-mono tracking-wider text-left"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                      نوع تخفیف
                    </label>
                    <select
                      value={couponFormData.discount_type}
                      onChange={(e) =>
                        setCouponFormData({
                          ...couponFormData,
                          discount_type: e.target.value as any,
                        })
                      }
                      className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-purple-500 focus:outline-none"
                    >
                      <option value="percent">درصدی (٪)</option>
                      <option value="fixed">مبلغ ثابت (تومان)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                      {couponFormData.discount_type === 'percent'
                        ? 'درصد تخفیف (۱ تا ۱۰۰) *'
                        : 'مبلغ تخفیف (تومان) *'}
                    </label>
                    <input
                      type="number"
                      required
                      placeholder={couponFormData.discount_type === 'percent' ? '20' : '50000'}
                      value={couponFormData.discount_value}
                      onChange={(e) =>
                        setCouponFormData({ ...couponFormData, discount_value: e.target.value })
                      }
                      className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-purple-500 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                      حداقل مبلغ سفارش (تومان)
                    </label>
                    <input
                      type="number"
                      placeholder="0"
                      value={couponFormData.min_subtotal}
                      onChange={(e) =>
                        setCouponFormData({ ...couponFormData, min_subtotal: e.target.value })
                      }
                      className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-purple-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                      سقف تخفیف (برای درصدی)
                    </label>
                    <input
                      type="number"
                      placeholder="اختیاری (تومان)"
                      disabled={couponFormData.discount_type !== 'percent'}
                      value={couponFormData.max_discount}
                      onChange={(e) =>
                        setCouponFormData({ ...couponFormData, max_discount: e.target.value })
                      }
                      className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-purple-500 focus:outline-none disabled:opacity-50"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    تعداد دفعات مجاز استفاده (ظرفیت کوپن)
                  </label>
                  <input
                    type="number"
                    placeholder="مثال: 50 (خالی = بدون محدودیت)"
                    value={couponFormData.usage_limit}
                    onChange={(e) =>
                      setCouponFormData({ ...couponFormData, usage_limit: e.target.value })
                    }
                    className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-purple-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    توضیحات و عنوان نمایشی
                  </label>
                  <input
                    type="text"
                    placeholder="مثال: جشنواره عیدانه - تخفیف خرید اول"
                    value={couponFormData.description}
                    onChange={(e) =>
                      setCouponFormData({ ...couponFormData, description: e.target.value })
                    }
                    className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-purple-500 focus:outline-none"
                  />
                </div>

                <div className="pt-2">
                  <button
                    type="submit"
                    disabled={createCouponMutation.isPending}
                    className="w-full py-2.5 px-4 bg-purple-600 hover:bg-purple-700 text-white rounded-xl font-bold text-xs shadow-md shadow-purple-600/20 flex items-center justify-center gap-1.5 transition-all disabled:opacity-50"
                  >
                    <Plus className="w-4 h-4" />
                    <span>
                      {createCouponMutation.isPending ? 'در حال ایجاد...' : 'ایجاد و فعال‌سازی کد تخفیف'}
                    </span>
                  </button>
                </div>
              </form>

              {/* List: Existing Coupons */}
              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs font-bold text-slate-800">
                  <span>کدهای تخفیف تعریف شده ({coupons.length})</span>
                </div>

                {coupons.length === 0 ? (
                  <div className="py-12 text-center text-slate-400 border border-dashed border-slate-200 rounded-2xl bg-slate-50/50">
                    <Tag className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                    <p className="text-xs">هنوز هیچ کد تخفیفی ایجاد نکرده‌اید</p>
                  </div>
                ) : (
                  <div className="space-y-2 max-h-[460px] overflow-y-auto pr-0.5">
                    {coupons.map((c) => (
                      <div
                        key={c.id}
                        className="p-3 bg-white border border-slate-200 rounded-2xl shadow-2xs space-y-2 hover:border-purple-200 transition-colors"
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <span className="px-2.5 py-1 bg-purple-50 text-purple-700 font-mono font-extrabold text-xs rounded-lg border border-purple-200 tracking-wider">
                              {c.code}
                            </span>
                            <span className="text-[11px] font-bold text-slate-700">
                              {c.discount_type === 'percent'
                                ? `${c.discount_value}٪ تخفیف`
                                : `${formatCurrency(c.discount_value)} تخفیف`}
                            </span>
                          </div>

                          <button
                            onClick={() => deleteCouponMutation.mutate(c.id)}
                            className="text-slate-400 hover:text-rose-600 p-1"
                            title="حذف کد تخفیف"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>

                        {c.description && (
                          <p className="text-[11px] text-slate-500 font-medium">{c.description}</p>
                        )}

                        <div className="flex flex-wrap items-center gap-2 text-[10px] text-slate-500 pt-1 border-t border-slate-100">
                          {c.min_subtotal > 0 && (
                            <span className="bg-slate-50 px-2 py-0.5 rounded border border-slate-100">
                              حداقل خرید: {formatCurrency(c.min_subtotal)}
                            </span>
                          )}
                          {c.max_discount && (
                            <span className="bg-slate-50 px-2 py-0.5 rounded border border-slate-100">
                              سقف تخفیف: {formatCurrency(c.max_discount)}
                            </span>
                          )}
                          <span className="bg-slate-50 px-2 py-0.5 rounded border border-slate-100">
                            استفاده شده: {c.used_count}{' '}
                            {c.usage_limit ? `/ ${c.usage_limit}` : '(نامحدود)'}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}


      {/* ======================================================== */}
      {/* 5. Modal: Image High-Res Preview */}
      {/* ======================================================== */}
      {previewImage && (
        <div
          onClick={() => setPreviewImage(null)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm cursor-pointer"
        >
          <div className="relative max-w-2xl max-h-[85vh] bg-white rounded-2xl overflow-hidden p-2 shadow-2xl">
            <button
              onClick={() => setPreviewImage(null)}
              className="absolute top-4 right-4 bg-slate-900/70 hover:bg-slate-900 text-white p-1.5 rounded-full z-10"
            >
              <X className="w-5 h-5" />
            </button>
            <img src={previewImage} alt="preview" className="max-w-full max-h-[80vh] object-contain rounded-xl" />
          </div>
        </div>
      )}
    </div>
  );
};

export default ProductsPage;
