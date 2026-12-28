import { Request, Response } from 'express';
import { readStore, writeStore } from '../config/db.js';
import { AuthRequest } from '../middlewares/authMiddleware.js';
import { BadgeType, CategoryType, Product } from '../models/productModel.js';
import { ProductReview } from '../models/reviewModel.js';

const VALID_CATEGORIES: CategoryType[] = [
  'WALL HANGING',
  'CANVAS PAINTING',
  'ACCESORIES',
  'BOOKMARKS',
  'MISCELLANEOUS',
];

function computeProductStats(productId: string, reviews: ProductReview[]) {
  const matching = reviews.filter((r) => r.productId === productId);
  if (matching.length === 0) {
    return { rating: 0, reviewsCount: 0 };
  }
  const sum = matching.reduce((acc, r) => acc + r.rating, 0);
  const avg = Math.round((sum / matching.length) * 10) / 10;
  return { rating: avg, reviewsCount: matching.length };
}

function withGenuineRatings(
  products: Product[],
  reviews: ProductReview[]
): Product[] {
  return products.map((p) => {
    const stats = computeProductStats(p.id, reviews);
    return { ...p, rating: stats.rating, reviewsCount: stats.reviewsCount };
  });
}

export function getAllProducts(req: Request, res: Response): void {
  const store = readStore();
  const category = req.query.category as string | undefined;
  const enriched = withGenuineRatings(store.products, store.reviews);

  if (category && category !== 'ALL') {
    const filtered = enriched.filter((item) => item.category === category);
    res.json({ success: true, count: filtered.length, products: filtered });
    return;
  }

  res.json({
    success: true,
    count: enriched.length,
    products: enriched,
  });
}

export function getProductById(req: Request, res: Response): void {
  const store = readStore();
  const product = store.products.find((item) => item.id === req.params.id);

  if (!product) {
    res.status(404).json({ success: false, message: 'Product not found' });
    return;
  }

  const stats = computeProductStats(product.id, store.reviews);
  res.json({
    success: true,
    product: { ...product, rating: stats.rating, reviewsCount: stats.reviewsCount },
  });
}

export function getProductReviews(req: Request, res: Response): void {
  const productId = String(req.params.id);
  const store = readStore();
  const reviews = store.reviews
    .filter((r) => r.productId === productId)
    .reverse();

  res.status(200).json({
    success: true,
    count: reviews.length,
    reviews,
  });
}

export function addProductReview(req: AuthRequest, res: Response): void {
  if (!req.user) {
    res.status(401).json({ success: false, message: 'Please sign in to review.' });
    return;
  }

  const productId = String(req.params.id);
  const { rating, comment } = req.body as { rating?: number; comment?: string };

  const numericRating = Number(rating);
  if (
    Number.isNaN(numericRating) ||
    numericRating < 1 ||
    numericRating > 5
  ) {
    res.status(400).json({
      success: false,
      message: 'Rating must be between 1 and 5 stars.',
    });
    return;
  }

  const cleanComment = comment?.trim() || '';
  if (cleanComment.length < 3) {
    res.status(400).json({
      success: false,
      message: 'Please write a short review (at least 3 characters).',
    });
    return;
  }

  const store = readStore();
  const product = store.products.find((p) => p.id === productId);
  if (!product) {
    res.status(404).json({ success: false, message: 'Product not found.' });
    return;
  }

  const alreadyReviewed = store.reviews.some(
    (r) => r.productId === productId && r.userId === req.user?.id
  );
  if (alreadyReviewed) {
    res.status(409).json({
      success: false,
      message: 'You have already reviewed this product.',
    });
    return;
  }

  const user = store.users.find((u) => u.id === req.user?.id);
  const newReview: ProductReview = {
    id: `rev-${Date.now()}`,
    productId,
    userId: req.user.id,
    userName: user?.name || req.user.email.split('@')[0],
    rating: Math.round(numericRating),
    comment: cleanComment,
    createdAt: new Date().toISOString(),
  };

  store.reviews.push(newReview);
  writeStore(store);

  const stats = computeProductStats(productId, store.reviews);
  res.status(201).json({
    success: true,
    message: 'Review submitted!',
    review: newReview,
    rating: stats.rating,
    reviewsCount: stats.reviewsCount,
  });
}

export function createProduct(req: Request, res: Response): void {
  const { name, price, description, category, image, tag, dimensions, materials } =
    req.body as {
      name?: string;
      price?: number;
      description?: string;
      category?: CategoryType;
      image?: string;
      tag?: BadgeType;
      dimensions?: string;
      materials?: string;
    };

  if (!name || price === undefined || !description || !category) {
    res.status(400).json({
      success: false,
      message: 'Name, price, description, and category are required.',
    });
    return;
  }

  const numericPrice = Number(price);
  if (Number.isNaN(numericPrice) || numericPrice <= 0) {
    res.status(400).json({
      success: false,
      message: 'Price must be a valid positive number.',
    });
    return;
  }

  if (!VALID_CATEGORIES.includes(category)) {
    res.status(400).json({
      success: false,
      message: `Invalid category. Allowed: ${VALID_CATEGORIES.join(', ')}`,
    });
    return;
  }

  const imageUrl =
    image && image.trim()
      ? image.trim()
      : '/assets/products/house_dreamcatcher_studio.jpg';

  const newProduct: Product = {
    id: `prod-${Date.now()}`,
    name: name.trim(),
    price: numericPrice,
    rating: 0,
    reviewsCount: 0,
    tag: tag === undefined ? 'Latest release' : tag,
    category,
    description: description.trim(),
    image: imageUrl,
    gallery: [imageUrl],
    dimensions: dimensions?.trim() || 'Standard Handcrafted Size',
    materials: materials?.trim() || 'Artisan Handcrafted Materials',
    inStock: true,
  };

  const store = readStore();
  store.products.unshift(newProduct);
  writeStore(store);

  res.status(201).json({
    success: true,
    message: 'Product published to website successfully.',
    data: newProduct,
  });
}

export function updateProduct(req: Request, res: Response): void {
  const id = String(req.params.id);
  const { name, price, description, category, tag, inStock } = req.body as {
    name?: string;
    price?: number;
    description?: string;
    category?: CategoryType;
    tag?: BadgeType;
    inStock?: boolean;
  };

  const store = readStore();
  const product = store.products.find((p) => p.id === id);
  if (!product) {
    res.status(404).json({ success: false, message: 'Product not found.' });
    return;
  }

  if (name !== undefined) product.name = String(name).trim();
  if (description !== undefined) product.description = String(description).trim();
  if (inStock !== undefined) product.inStock = Boolean(inStock);
  if (tag !== undefined) product.tag = tag;

  if (price !== undefined) {
    const numericPrice = Number(price);
    if (Number.isNaN(numericPrice) || numericPrice <= 0) {
      res.status(400).json({
        success: false,
        message: 'Price must be a valid positive number.',
      });
      return;
    }
    product.price = numericPrice;
  }

  if (category !== undefined) {
    if (!VALID_CATEGORIES.includes(category)) {
      res.status(400).json({
        success: false,
        message: `Invalid category. Allowed: ${VALID_CATEGORIES.join(', ')}`,
      });
      return;
    }
    product.category = category;
  }

  writeStore(store);

  res.status(200).json({
    success: true,
    message: 'Product updated successfully.',
    data: product,
  });
}

export function deleteProduct(req: Request, res: Response): void {
  const id = String(req.params.id);
  const store = readStore();
  const exists = store.products.some((p) => p.id === id);

  if (!exists) {
    res.status(404).json({ success: false, message: 'Product not found.' });
    return;
  }

  store.products = store.products.filter((p) => p.id !== id);
  writeStore(store);

  res.status(200).json({
    success: true,
    message: 'Product deleted from website.',
  });
}
