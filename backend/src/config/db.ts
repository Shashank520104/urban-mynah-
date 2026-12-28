import fs from 'fs';
import path from 'path';
import bcrypt from 'bcryptjs';
import { INITIAL_PRODUCTS, Product } from '../models/productModel.js';
import { Order } from '../models/orderModel.js';
import { CustomisationRequest } from '../models/customisationModel.js';
import { Subscriber } from '../models/newsletterModel.js';
import { User } from '../models/userModel.js';
import { UserSession } from '../models/sessionModel.js';

export interface StoreData {
  products: Product[];
  orders: Order[];
  customisations: CustomisationRequest[];
  subscribers: Subscriber[];
  users: User[];
  sessions: UserSession[];
}

const dataDir = path.resolve(process.cwd(), 'data');
const storeFile = path.join(dataDir, 'store.json');

function createDefaultAdmin(): User {
  return {
    id: 'usr-admin-1',
    name: 'Super Admin',
    email: 'admin@urbanmynah.com',
    password: bcrypt.hashSync('Admin@123', 10),
    role: 'ADMIN',
    createdAt: new Date().toISOString(),
  };
}

function ensureStoreFile(): void {
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }
  if (!fs.existsSync(storeFile)) {
    const initialData: StoreData = {
      products: INITIAL_PRODUCTS,
      orders: [],
      customisations: [],
      subscribers: [],
      users: [createDefaultAdmin()],
      sessions: [],
    };
    fs.writeFileSync(storeFile, JSON.stringify(initialData, null, 2), 'utf-8');
  }
}

export function readStore(): StoreData {
  ensureStoreFile();
  const raw = fs.readFileSync(storeFile, 'utf-8').replace(/^\uFEFF/, '');
  const parsed = JSON.parse(raw) as Partial<StoreData>;

  const store: StoreData = {
    products: Array.isArray(parsed.products) ? parsed.products : INITIAL_PRODUCTS,
    orders: Array.isArray(parsed.orders) ? parsed.orders : [],
    customisations: Array.isArray(parsed.customisations) ? parsed.customisations : [],
    subscribers: Array.isArray(parsed.subscribers) ? parsed.subscribers : [],
    users: Array.isArray(parsed.users) && parsed.users.length > 0
      ? parsed.users
      : [createDefaultAdmin()],
    sessions: Array.isArray(parsed.sessions) ? parsed.sessions : [],
  };

  return store;
}

export function writeStore(data: StoreData): void {
  ensureStoreFile();
  fs.writeFileSync(storeFile, JSON.stringify(data, null, 2), 'utf-8');
}
