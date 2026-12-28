import { Request, Response } from 'express';
import { readStore, writeStore } from '../config/db.js';
import { BadgeType, CategoryType, Product } from '../models/productModel.js';

const VALID_CATEGORIES: CategoryType[] = [
  'WALL HANGING',
  'CANVAS PAINTING',
  'ACCESORIES',
  'BOOKMARKS',
  'MISCELLANEOUS',
];

export function getAllProducts(req: Request, res: Response): void {
  const store = readStore();
  const category = req.query.category as string | undefined;

  if (category && category !== 'ALL') {
    const filtered = store.products.filter((item) => item.category === category);
    res.json({ success: true, count: filtered.length, products: filtered });
    return;
  }

  res.json({
    success: true,
    count: store.products.length,
    products: store.products,
  });
}

export function getProductById(req: Request, res: Response): void {
  const store = readStore();
  const product = store.products.find((item) => item.id === req.params.id);

  if (!product) {
    res.status(404).json({ success: false, message: 'Product not found' });
    return;
  }

  res.json({ success: true, product });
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
    rating: 5.0,
    reviewsCount: 1,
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
