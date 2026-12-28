import { Request, Response } from 'express';
import { readStore, writeStore } from '../config/db.js';
import { CustomisationRequest } from '../models/customisationModel.js';

export function getCustomisations(_req: Request, res: Response): void {
  const store = readStore();
  const list = [...store.customisations].reverse();
  res.json({
    success: true,
    count: list.length,
    customisations: list,
  });
}

export function updateCustomisationStatus(req: Request, res: Response): void {
  const id = String(req.params.id);
  const { status } = req.body as { status?: string };
  const valid = ['NEW', 'IN_PROGRESS', 'COMPLETED'];

  if (!status || !valid.includes(status)) {
    res.status(400).json({
      success: false,
      message: `Invalid status. Allowed: ${valid.join(', ')}`,
    });
    return;
  }

  const store = readStore();
  const item = store.customisations.find((c) => c.id === id);
  if (!item) {
    res.status(404).json({ success: false, message: 'Customisation request not found.' });
    return;
  }

  item.status = status as CustomisationRequest['status'];
  writeStore(store);

  res.status(200).json({
    success: true,
    message: `Status updated to ${status}.`,
    customisation: item,
  });
}

export function createCustomisation(req: Request, res: Response): void {
  const { productName, category, details, note } = req.body as {
    productName?: string;
    category?: string;
    details?: Record<string, string>;
    note?: string;
  };

  if (!productName || !category) {
    res.status(400).json({ success: false, message: 'Product name and category are required' });
    return;
  }

  const newRequest: CustomisationRequest = {
    id: `CUST-${Date.now()}`,
    productName,
    category,
    details: details || {},
    note: note || '',
    status: 'NEW',
    createdAt: new Date().toISOString()
  };

  const store = readStore();
  store.customisations.push(newRequest);
  writeStore(store);

  res.status(201).json({ success: true, customisation: newRequest });
}
