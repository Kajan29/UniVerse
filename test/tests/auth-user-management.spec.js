const { test, expect } = require('@playwright/test');

const API_BASE_URL = process.env.PLAYWRIGHT_API_BASE_URL || 'http://127.0.0.1:5001';

const ADMIN_IDENTIFIER =
  process.env.PLAYWRIGHT_ADMIN_IDENTIFIER ||
  process.env.PLAYWRIGHT_ADMIN_EMAIL ||
  'admin@universe.edu';

const ADMIN_PASSWORD = process.env.PLAYWRIGHT_ADMIN_PASSWORD || 'Admin@123';

function makeUniqueId(prefix) {
  const now = Date.now();
  const rand = Math.floor(Math.random() * 100000);
  return `${prefix}-${now}-${rand}`;
}

async function isApiReachable(request) {
  try {
    const response = await request.post(`${API_BASE_URL}/api/auth/get-captcha`);
    return response.ok();
  } catch {
    return false;
  }
}

test.describe('Auth API', () => {
  test.beforeAll(async ({ request }) => {
    const reachable = await isApiReachable(request);
    test.skip(!reachable, `Backend API is not reachable at ${API_BASE_URL}`);
  });

  test('registers a new user and logs in successfully', async ({ request }) => {
    const uniqueId = makeUniqueId('pw-reg');
    const email = `${uniqueId}@example.com`;
    const username = `${uniqueId}`;
    const password = 'Playwright@123';

    const registerResponse = await request.post(`${API_BASE_URL}/api/auth/register`, {
      data: {
        email,
        username,
        password,
        firstName: 'Playwright',
        lastName: 'Register',
        role: 'NormalStudent',
      },
    });

    expect(registerResponse.ok()).toBeTruthy();

    const registerJson = await registerResponse.json();
    expect(registerJson).toHaveProperty('message');
    expect(registerJson.data).toHaveProperty('accessToken');
    expect(registerJson.data.accessToken).toBeTruthy();
    expect(registerJson.data.email).toBe(email.toLowerCase());

    const loginResponse = await request.post(`${API_BASE_URL}/api/auth/login`, {
      data: {
        identifier: email,
        password,
        userType: 'User',
      },
    });

    expect(loginResponse.ok()).toBeTruthy();

    const loginJson = await loginResponse.json();
    expect(loginJson).toHaveProperty('message');
    expect(loginJson.data).toHaveProperty('accessToken');
    expect(loginJson.data.userType).toBe('User');
    expect(loginJson.data.email).toBe(email.toLowerCase());

    const setCookie = loginResponse.headers()['set-cookie'];
    expect(setCookie).toContain('refreshToken=');
  });

  test('rejects login with invalid credentials', async ({ request }) => {
    const response = await request.post(`${API_BASE_URL}/api/auth/login`, {
      data: {
        identifier: makeUniqueId('missing-user'),
        password: 'WrongPassword123',
        userType: 'User',
      },
    });

    expect(response.status()).toBe(401);

    const json = await response.json();
    expect(json).toHaveProperty('message');
  });
});

test.describe('Admin User Management API', () => {
  let adminAccessToken;

  test.beforeAll(async ({ request }) => {
    const reachable = await isApiReachable(request);
    test.skip(!reachable, `Backend API is not reachable at ${API_BASE_URL}`);

    const loginResponse = await request.post(`${API_BASE_URL}/api/auth/login`, {
      data: {
        identifier: ADMIN_IDENTIFIER,
        password: ADMIN_PASSWORD,
        userType: 'Admin',
      },
    });

    test.skip(
      !loginResponse.ok(),
      'Admin login failed. Set PLAYWRIGHT_ADMIN_IDENTIFIER/PLAYWRIGHT_ADMIN_EMAIL and PLAYWRIGHT_ADMIN_PASSWORD for this test.'
    );

    const loginJson = await loginResponse.json();
    adminAccessToken = loginJson?.data?.accessToken;

    test.skip(!adminAccessToken, 'Admin access token missing in login response.');
  });

  test('admin creates a user and can find it in user management list', async ({ request }) => {
    const uniqueId = makeUniqueId('pw-admin-user');
    const email = `${uniqueId}@example.com`;
    const username = `${uniqueId}`;

    const createResponse = await request.post(`${API_BASE_URL}/api/admin/users`, {
      headers: {
        Authorization: `Bearer ${adminAccessToken}`,
      },
      data: {
        email,
        username,
        firstName: 'Managed',
        lastName: 'User',
        role: 'NormalStudent',
        department: 'QA',
      },
    });

    expect(createResponse.ok()).toBeTruthy();

    const createdUser = await createResponse.json();
    expect(createdUser).toHaveProperty('id');
    expect(createdUser.email).toBe(email.toLowerCase());
    expect(createdUser.username).toBe(username);

    const usersResponse = await request.get(
      `${API_BASE_URL}/api/admin/users?search=${encodeURIComponent(email)}&page=1&pageSize=10`,
      {
        headers: {
          Authorization: `Bearer ${adminAccessToken}`,
        },
      }
    );

    expect(usersResponse.ok()).toBeTruthy();

    const usersJson = await usersResponse.json();
    expect(Array.isArray(usersJson.users)).toBeTruthy();

    const found = usersJson.users.find((u) => u.email === email.toLowerCase());
    expect(found).toBeTruthy();

    const deleteResponse = await request.delete(`${API_BASE_URL}/api/admin/users/${createdUser.id}`, {
      headers: {
        Authorization: `Bearer ${adminAccessToken}`,
      },
    });

    expect(deleteResponse.ok()).toBeTruthy();
  });
});
