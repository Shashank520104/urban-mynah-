import fs from 'fs';
import path from 'path';
import bcrypt from 'bcryptjs';
import mongoose, { Model, Schema } from 'mongoose';
import { INITIAL_PRODUCTS, Product } from '../models/productModel.js';
import { Order } from '../models/orderModel.js';
import { CustomisationRequest } from '../models/customisationModel.js';
import { Subscriber } from '../models/newsletterModel.js';
import { User } from '../models/userModel.js';
import { UserSession } from '../models/sessionModel.js';
import { ProductReview } from '../models/reviewModel.js';

export interface StoreData {
  products: Product[];
  orders: Order[];
  customisations: CustomisationRequest[];
  subscribers: Subscriber[];
  users: User[];
  sessions: UserSession[];
  reviews: ProductReview[];
}

function getStoreFilePath(): string {
  if (process.env.STORE_FILE) {
    return path.resolve(process.env.STORE_FILE);
  }
  return path.join(path.resolve(process.cwd(), 'data'), 'store.json');
}

const genericSchema = new Schema(
  { id: { type: String, required: true, unique: true } },
  { strict: false, versionKey: false }
);

const sessionDocSchema = new Schema(
  { sessionId: { type: String, required: true, unique: true } },
  { strict: false, versionKey: false }
);

const ProductDoc: Model<Record<string, unknown>> =
  mongoose.models.Product || mongoose.model('Product', genericSchema);
const OrderDoc: Model<Record<string, unknown>> =
  mongoose.models.Order || mongoose.model('Order', genericSchema);
const CustomisationDoc: Model<Record<string, unknown>> =
  mongoose.models.Customisation || mongoose.model('Customisation', genericSchema);
const SubscriberDoc: Model<Record<string, unknown>> =
  mongoose.models.Subscriber || mongoose.model('Subscriber', genericSchema);
const UserDoc: Model<Record<string, unknown>> =
  mongoose.models.User || mongoose.model('User', genericSchema);
const ReviewDoc: Model<Record<string, unknown>> =
  mongoose.models.Review || mongoose.model('Review', genericSchema);
const SessionDoc: Model<Record<string, unknown>> =
  mongoose.models.Session || mongoose.model('Session', sessionDocSchema);

let memoryCache: StoreData | null = null;
let mongoEnabled = false;

function createDefaultAdmin(): User {
  const adminPassword = process.env.ADMIN_PASSWORD || 'Admin@123';
  return {
    id: 'usr-admin-1',
    name: 'Super Admin',
    email: 'admin@urbanmynah.com',
    password: bcrypt.hashSync(adminPassword, 10),
    role: 'ADMIN',
    createdAt: new Date().toISOString(),
  };
}

function getDefaultStoreData(): StoreData {
  return {
    products: INITIAL_PRODUCTS,
    orders: [],
    customisations: [],
    subscribers: [],
    users: [createDefaultAdmin()],
    sessions: [],
    reviews: [],
  };
}

function normalizeStore(parsed: Partial<StoreData>): StoreData {
  return {
    products: Array.isArray(parsed.products) ? parsed.products : INITIAL_PRODUCTS,
    orders: Array.isArray(parsed.orders) ? parsed.orders : [],
    customisations: Array.isArray(parsed.customisations)
      ? parsed.customisations
      : [],
    subscribers: Array.isArray(parsed.subscribers) ? parsed.subscribers : [],
    users:
      Array.isArray(parsed.users) && parsed.users.length > 0
        ? parsed.users
        : [createDefaultAdmin()],
    sessions: Array.isArray(parsed.sessions) ? parsed.sessions : [],
    reviews: Array.isArray(parsed.reviews) ? parsed.reviews : [],
  };
}

function ensureStoreFile(): void {
  const storeFile = getStoreFilePath();
  const dir = path.dirname(storeFile);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  if (!fs.existsSync(storeFile)) {
    fs.writeFileSync(
      storeFile,
      JSON.stringify(getDefaultStoreData(), null, 2),
      'utf-8'
    );
  }
}

async function syncCollection<T extends Record<string, unknown>>(
  model: Model<Record<string, unknown>>,
  items: T[],
  keyField: string
): Promise<void> {
  const keys = items.map((item) => item[keyField]);
  await model.deleteMany({ [keyField]: { $nin: keys } });
  if (items.length === 0) return;

  await model.bulkWrite(
    items.map((item) => ({
      updateOne: {
        filter: { [keyField]: item[keyField] },
        update: { $set: item },
        upsert: true,
      },
    }))
  );
}

async function syncAllToMongo(data: StoreData): Promise<void> {
  await Promise.all([
    syncCollection(ProductDoc, data.products as unknown as Record<string, unknown>[], 'id'),
    syncCollection(OrderDoc, data.orders as unknown as Record<string, unknown>[], 'id'),
    syncCollection(CustomisationDoc, data.customisations as unknown as Record<string, unknown>[], 'id'),
    syncCollection(SubscriberDoc, data.subscribers as unknown as Record<string, unknown>[], 'id'),
    syncCollection(UserDoc, data.users as unknown as Record<string, unknown>[], 'id'),
    syncCollection(ReviewDoc, data.reviews as unknown as Record<string, unknown>[], 'id'),
    syncCollection(SessionDoc, data.sessions as unknown as Record<string, unknown>[], 'sessionId'),
  ]);
}

export async function initDatabase(): Promise<void> {
  const mongoUri = process.env.MONGO_URI?.trim();
  if (!mongoUri) {
    ensureStoreFile();
    console.log('Storage mode: local JSON (store.json)');
    return;
  }

  await mongoose.connect(mongoUri, {
    maxPoolSize: 10,
    serverSelectionTimeoutMS: 5000,
  });
  mongoEnabled = true;

  const [products, orders, customisations, subscribers, users, reviews, sessions] =
    await Promise.all([
      ProductDoc.find({}, { _id: 0 }).lean(),
      OrderDoc.find({}, { _id: 0 }).lean(),
      CustomisationDoc.find({}, { _id: 0 }).lean(),
      SubscriberDoc.find({}, { _id: 0 }).lean(),
      UserDoc.find({}, { _id: 0 }).lean(),
      ReviewDoc.find({}, { _id: 0 }).lean(),
      SessionDoc.find({}, { _id: 0 }).lean(),
    ]);

  const hasExistingData = products.length > 0 || users.length > 0;
  if (hasExistingData) {
    memoryCache = normalizeStore({
      products: products as unknown as Product[],
      orders: orders as unknown as Order[],
      customisations: customisations as unknown as CustomisationRequest[],
      subscribers: subscribers as unknown as Subscriber[],
      users: users as unknown as User[],
      reviews: reviews as unknown as ProductReview[],
      sessions: sessions as unknown as UserSession[],
    });
  } else {
    memoryCache = getDefaultStoreData();
    await syncAllToMongo(memoryCache);
  }

  console.log('Storage mode: MongoDB Atlas connected (separate collections)');
}

export function readStore(): StoreData {
  if (mongoEnabled && memoryCache) {
    return JSON.parse(JSON.stringify(memoryCache)) as StoreData;
  }

  ensureStoreFile();
  const raw = fs.readFileSync(getStoreFilePath(), 'utf-8').replace(/^\uFEFF/, '');
  const parsed = JSON.parse(raw) as Partial<StoreData>;
  return normalizeStore(parsed);
}

export function writeStore(data: StoreData): void {
  if (mongoEnabled) {
    memoryCache = JSON.parse(JSON.stringify(data)) as StoreData;
    void syncAllToMongo(memoryCache).catch((err) => {
      console.error('Failed to sync store to MongoDB:', err);
    });
    return;
  }

  ensureStoreFile();
  fs.writeFileSync(getStoreFilePath(), JSON.stringify(data, null, 2), 'utf-8');
}
