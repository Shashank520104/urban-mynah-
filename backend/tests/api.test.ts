import fs from 'fs';
import os from 'os';
import path from 'path';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import app from '../src/app.js';
import { initDatabase } from '../src/config/db.js';
import * as emailService from '../src/services/emailService.js';

const testStoreFile = path.join(
  os.tmpdir(),
  `urban-mynah-test-${Date.now()}.json`
);

describe('Urban Mynah Backend API', () => {
  let userToken = '';
  let adminToken = '';

  beforeAll(async () => {
    process.env.NODE_ENV = 'test';
    process.env.STORE_FILE = testStoreFile;
    await initDatabase();
  });

  afterAll(() => {
    if (fs.existsSync(testStoreFile)) {
      fs.unlinkSync(testStoreFile);
    }
  });

  it('returns health status and security headers', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
    expect(res.headers['x-content-type-options']).toBe('nosniff');
  });

  it('registers, logs in, fetches profile, and revokes session on logout', async () => {
    const reg = await request(app).post('/api/auth/register').send({
      name: 'Test Patron',
      email: 'patron@test.com',
      password: 'password123',
    });
    expect(reg.status).toBe(201);
    expect(reg.body.data.role).toBe('USER');

    const login = await request(app).post('/api/auth/login').send({
      email: 'patron@test.com',
      password: 'password123',
    });
    expect(login.status).toBe(200);
    expect(login.body.token).toBeTruthy();
    userToken = login.body.token;

    const me = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${userToken}`);
    expect(me.status).toBe(200);
    expect(me.body.data.email).toBe('patron@test.com');

    const out = await request(app)
      .post('/api/auth/logout')
      .set('Authorization', `Bearer ${userToken}`);
    expect(out.status).toBe(200);

    const meAfterLogout = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${userToken}`);
    expect(meAfterLogout.status).toBe(401);

    const relogin = await request(app).post('/api/auth/login').send({
      email: 'patron@test.com',
      password: 'password123',
    });
    userToken = relogin.body.token;
  });

  it('enforces server-side order pricing, rejects COD, and blocks duplicate UTRs', async () => {
    const codRes = await request(app).post('/api/orders').send({
      items: [{ productId: 'wh-1', name: 'House', price: 800, quantity: 1 }],
      paymentMethod: 'COD',
    });
    expect(codRes.status).toBe(400);

    const orderRes = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${userToken}`)
      .send({
        items: [{ productId: 'wh-1', name: 'Tampered', price: 1, quantity: 2 }],
        paymentMethod: 'UPI',
        utrNumber: '412345678901',
      });
    expect(orderRes.status).toBe(201);
    expect(orderRes.body.order.totalAmount).toBe(1600);
    expect(orderRes.body.order.paymentStatus).toBe('PENDING_VERIFICATION');

    const dupUtrRes = await request(app).post('/api/orders').send({
      items: [{ productId: 'wh-1', name: 'House', price: 800, quantity: 1 }],
      paymentMethod: 'UPI',
      utrNumber: '412345678901',
    });
    expect(dupUtrRes.status).toBe(409);
  });

  it('allows one review per user per product and calculates genuine ratings', async () => {
    const rev1 = await request(app)
      .post('/api/products/wh-1/reviews')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ rating: 5, comment: 'Lovely handcrafted piece!' });
    expect(rev1.status).toBe(201);
    expect(rev1.body.rating).toBe(5);
    expect(rev1.body.reviewsCount).toBe(1);

    const revDup = await request(app)
      .post('/api/products/wh-1/reviews')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ rating: 4, comment: 'Trying duplicate review' });
    expect(revDup.status).toBe(409);
  });

  it('protects customisations listing and prevents admin self-demotion', async () => {
    const unauth = await request(app).get('/api/customisations');
    expect(unauth.status).toBe(401);

    const adminLogin = await request(app).post('/api/auth/login').send({
      email: 'admin@urbanmynah.com',
      password: 'Admin@123',
    });
    expect(adminLogin.status).toBe(200);
    adminToken = adminLogin.body.token;
    const adminId = adminLogin.body.data.id;

    const selfDemote = await request(app)
      .patch(`/api/users/${adminId}/role`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ role: 'USER' });
    expect(selfDemote.status).toBe(400);
  });

  it('supports forgot-password OTP flow, revokes old sessions, and locks out brute-force OTPs', async () => {
    let capturedOtp = '';
    const spy = vi
      .spyOn(emailService, 'sendPasswordResetOtpEmail')
      .mockImplementation(async (_user, otp) => {
        capturedOtp = otp;
      });

    const forgotRes = await request(app).post('/api/auth/forgot-password').send({
      email: 'patron@test.com',
    });
    expect(forgotRes.status).toBe(200);
    expect(capturedOtp).toMatch(/^\d{6}$/);

    const badOtp = await request(app).post('/api/auth/reset-password').send({
      email: 'patron@test.com',
      otp: '000000',
      newPassword: 'newpassword123',
    });
    expect(badOtp.status).toBe(400);

    const resetRes = await request(app).post('/api/auth/reset-password').send({
      email: 'patron@test.com',
      otp: capturedOtp,
      newPassword: 'newpassword123',
    });
    expect(resetRes.status).toBe(200);

    const oldSessionCheck = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${userToken}`);
    expect(oldSessionCheck.status).toBe(401);

    const oldPassLogin = await request(app).post('/api/auth/login').send({
      email: 'patron@test.com',
      password: 'password123',
    });
    expect(oldPassLogin.status).toBe(401);

    const newPassLogin = await request(app).post('/api/auth/login').send({
      email: 'patron@test.com',
      password: 'newpassword123',
    });
    expect(newPassLogin.status).toBe(200);

    await request(app).post('/api/auth/forgot-password').send({
      email: 'patron@test.com',
    });
    for (let i = 0; i < 4; i++) {
      const attempt = await request(app).post('/api/auth/reset-password').send({
        email: 'patron@test.com',
        otp: '000001',
        newPassword: 'anotherpassword',
      });
      expect(attempt.status).toBe(400);
    }
    const fifthAttempt = await request(app).post('/api/auth/reset-password').send({
      email: 'patron@test.com',
      otp: '000001',
      newPassword: 'anotherpassword',
    });
    expect(fifthAttempt.status).toBe(400);
    expect(fifthAttempt.body.message).toMatch(/Too many invalid attempts/i);

    spy.mockRestore();
  });
});
