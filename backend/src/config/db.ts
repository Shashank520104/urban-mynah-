import fs from 'fs';
import path from 'path';
import bcrypt from 'bcryptjs';
import mongoose, { Schema } from 'mongoose';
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

const dataDir = path.resolve(process.cwd(), 'data');
const storeFile = path.join(dataDir, 'store.json');

const storeStateSchema = new Schema({
  key: { type: String, required: true, unique: true },
  data: { type: Schema.Types.Mixed, required: true },
});

const StoreStateModel =
  mongoose.models.StoreState || mongoose.model('StoreState', storeStateSchema);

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
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }
  if (!fs.existsSync(storeFile)) {
    fs.writeFileSync(
      storeFile,
      JSON.stringify(getDefaultStoreData(), null, 2),
      'utf-8'
    );
  }
}

export async function initDatabase(): Promise<void> {
  const mongoUri = process.env.MONGO_URI?.trim();
  if (!mongoUri) {
    ensureStoreFile();
    console.log('Storage mode: local JSON (store.json)');
    return;
  }

  await mongoose.connect(mongoUri);
  mongoEnabled = true;

  const existing = await StoreStateModel.findOne({ key: 'main' });
  if (existing && existing.data) {
    memoryCache = normalizeStore(existing.data as Partial<StoreData>);
  } else {
    memoryCache = getDefaultStoreData();
    await StoreStateModel.create({ key: 'main', data: memoryCache });
  }

  console.log('Storage mode: MongoDB Atlas connected');
}

export function readStore(): StoreData {
  if (mongoEnabled && memoryCache) {
    return JSON.parse(JSON.stringify(memoryCache)) as StoreData;
  }

  ensureStoreFile();
  const raw = fs.readFileSync(storeFile, 'utf-8').replace(/^\uFEFF/, '');
  const parsed = JSON.parse(raw) as Partial<StoreData>;
  return normalizeStore(parsed);
}

export function writeStore(data: StoreData): void {
  if (mongoEnabled) {
    memoryCache = JSON.parse(JSON.stringify(data)) as StoreData;
    void StoreStateModel.findOneAndUpdate(
      { key: 'main' },
      { key: 'main', data: memoryCache },
      { upsert: true }
    ).catch((err) => {
      console.error('Failed to sync store to MongoDB:', err);
    });
    return;
  }

  ensureStoreFile();
  fs.writeFileSync(storeFile, JSON.stringify(data, null, 2), 'utf-8');
}
