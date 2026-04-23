const { expect } = require('@playwright/test');

const API_BASE_URL = process.env.PLAYWRIGHT_API_BASE_URL || 'http://127.0.0.1:5001';

const ADMIN_IDENTIFIER =
  process.env.PLAYWRIGHT_ADMIN_IDENTIFIER ||
  process.env.PLAYWRIGHT_ADMIN_EMAIL ||
  'admin@universe.edu';

const ADMIN_PASSWORD = process.env.PLAYWRIGHT_ADMIN_PASSWORD || 'Admin@123';

function makeUniqueId(prefix) {
  return `${prefix}-${Date.now()}-${Math.floor(Math.random() * 100000)}`;
}

function makeDigits(length = 10) {
  let value = '';
  while (value.length < length) {
    value += String(Math.floor(Math.random() * 10));
  }
  return value.slice(0, length);
}

function authHeaders(accessToken) {
  return {
    Authorization: `Bearer ${accessToken}`,
  };
}

async function isApiReachable(request) {
  const maxAttempts = 10;
  const retryDelayMs = 1000;

  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      const response = await request.post(`${API_BASE_URL}/api/auth/get-captcha`);
      if (response.ok()) {
        return true;
      }
    } catch {
      // Ignore transient startup failures and retry for a short window.
    }

    if (attempt < maxAttempts) {
      await new Promise((resolve) => setTimeout(resolve, retryDelayMs));
    }
  }

  return false;
}

async function loginAdmin(request) {
  const response = await request.post(`${API_BASE_URL}/api/auth/login`, {
    data: {
      identifier: ADMIN_IDENTIFIER,
      password: ADMIN_PASSWORD,
      userType: 'Admin',
    },
  });

  if (!response.ok()) {
    return null;
  }

  const json = await response.json();
  const data = json?.data || {};

  return {
    accessToken: data.accessToken || null,
    userId: data.userId || data.id || null,
    email: data.email || null,
    raw: json,
  };
}

async function registerUser(request, user) {
  const response = await request.post(`${API_BASE_URL}/api/auth/register`, {
    data: {
      email: user.email,
      username: user.username,
      password: user.password,
      firstName: user.firstName,
      lastName: user.lastName,
      role: user.role || 'NormalStudent',
      department: user.department,
      phoneNumber: user.phoneNumber,
    },
  });

  expect(response.ok()).toBeTruthy();
  return response.json();
}

async function loginUser(request, { identifier, password, userType = 'User' }) {
  const response = await request.post(`${API_BASE_URL}/api/auth/login`, {
    data: {
      identifier,
      password,
      userType,
    },
  });

  expect(response.ok()).toBeTruthy();
  const json = await response.json();
  const data = json?.data || {};

  return {
    accessToken: data.accessToken || null,
    userId: data.userId || data.id || null,
    email: data.email || null,
    userType: data.userType || userType,
    raw: json,
    response,
  };
}

async function registerAndLoginStudent(request, prefix, overrides = {}) {
  const unique = makeUniqueId(prefix);
  const email = overrides.email || `${unique}@example.com`;
  const username = overrides.username || unique;
  const password = overrides.password || 'Playwright@123';

  await registerUser(request, {
    email,
    username,
    password,
    firstName: overrides.firstName || 'Playwright',
    lastName: overrides.lastName || 'Student',
    role: overrides.role || 'NormalStudent',
    department: overrides.department,
    phoneNumber: overrides.phoneNumber,
  });

  const login = await loginUser(request, {
    identifier: email,
    password,
    userType: 'User',
  });

  expect(login.accessToken).toBeTruthy();
  expect(Number.isInteger(login.userId)).toBeTruthy();

  return {
    email,
    username,
    password,
    accessToken: login.accessToken,
    userId: login.userId,
    login,
  };
}

async function createAdminManagedUser(request, adminAccessToken, prefix, overrides = {}) {
  const unique = makeUniqueId(prefix);
  const email = overrides.email || `${unique}@example.com`;
  const username = overrides.username || unique;

  const response = await request.post(`${API_BASE_URL}/api/admin/users`, {
    headers: authHeaders(adminAccessToken),
    data: {
      email,
      username,
      firstName: overrides.firstName || 'Managed',
      lastName: overrides.lastName || 'User',
      role: overrides.role || 'NormalStudent',
      department: overrides.department || 'QA',
      phoneNumber: overrides.phoneNumber,
      password: overrides.password,
    },
  });

  expect(response.ok()).toBeTruthy();
  return response.json();
}

async function addUserToClub(request, adminAccessToken, userId, clubType, position) {
  const response = await request.post(`${API_BASE_URL}/api/admin/users/${userId}/memberships`, {
    headers: authHeaders(adminAccessToken),
    data: {
      clubType,
      position,
    },
  });

  expect(response.ok()).toBeTruthy();
  const json = await response.json();
  return json.membership || json;
}

async function getUserMemberships(request, adminAccessToken, userId) {
  const response = await request.get(`${API_BASE_URL}/api/admin/users/${userId}/memberships`, {
    headers: authHeaders(adminAccessToken),
  });

  expect(response.ok()).toBeTruthy();
  return response.json();
}

async function removeMembership(request, adminAccessToken, membershipId) {
  const response = await request.delete(`${API_BASE_URL}/api/admin/memberships/${membershipId}`, {
    headers: authHeaders(adminAccessToken),
  });

  return response;
}

async function safeDeleteUser(request, adminAccessToken, userId) {
  if (!userId) {
    return;
  }

  await request.delete(`${API_BASE_URL}/api/admin/users/${userId}`, {
    headers: authHeaders(adminAccessToken),
  });
}

function buildFutureDate(daysFromNow = 7, extraHours = 0) {
  const date = new Date(Date.now() + daysFromNow * 24 * 60 * 60 * 1000);
  date.setUTCMinutes(0, 0, 0);
  date.setUTCHours(9 + extraHours);
  return date;
}

module.exports = {
  ADMIN_IDENTIFIER,
  ADMIN_PASSWORD,
  API_BASE_URL,
  addUserToClub,
  authHeaders,
  buildFutureDate,
  createAdminManagedUser,
  getUserMemberships,
  isApiReachable,
  loginAdmin,
  loginUser,
  makeDigits,
  makeUniqueId,
  registerAndLoginStudent,
  registerUser,
  removeMembership,
  safeDeleteUser,
};
