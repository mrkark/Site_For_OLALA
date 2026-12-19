export interface Category {
  id: number;
  slug: string;
  name: string;
  sortOrder: number;
}

export interface ProductImage {
  id: number;
  filePath: string;
  altText: string;
  sortOrder: number;
  isPrimary: boolean;
}

export interface Product {
  id: number;
  categoryId: number;
  categorySlug: string | null;
  categoryName: string | null;
  title: string;
  slug: string;
  description: string;
  ingredients: string;
  price: number;
  leadDays: number;
  isActive: boolean;
  sortOrder: number;
  images: ProductImage[];
  mediaMode: 'static' | 'slider';
}

export interface CustomOrderDraft {
  productKind: 'zephyr' | 'gingerbread' | 'combo';
  sizeOption?: string;
  flavorProfile?: string;
  colorPalette?: string;
  gingerbreadText?: string;
  occasion?: string;
  budgetRange?: string;
  wishes?: string;
  referenceFile?: File | null;
  referencePreviewUrl?: string | null;
}

export interface CartItem {
  product: Product;
  quantity: number;
}

export interface OrderRecord {
  id: number;
  orderNumber: string;
  accessToken?: string;
  orderType: 'ready' | 'custom' | 'mixed';
  status: 'new' | 'confirmed' | 'in_work' | 'ready' | 'completed' | 'cancelled';
  estimatedPrice: number | null;
  desiredDate: string;
  meetingNote: string;
  createdAt: string;
  updatedAt?: string | null;
  customer: {
    fullName: string;
    phone: string;
    telegramUsername: string;
  };
  items: Array<{
    productId: number;
    title: string;
    quantity: number;
    unitPrice: number;
  }>;
  customSpec: {
    productKind: 'zephyr' | 'gingerbread' | 'combo';
    sizeOption?: string | null;
    flavorProfile?: string | null;
    colorPalette?: string | null;
    gingerbreadText?: string | null;
    occasion?: string | null;
    budgetRange?: string | null;
    referenceImagePath?: string | null;
    wishes?: string | null;
  } | null;
}
