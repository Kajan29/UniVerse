const { test, expect } = require('@playwright/test');
const {
  API_BASE_URL,
  addUserToClub,
  authHeaders,
  createAdminManagedUser,
  getUserMemberships,
  isApiReachable,
  loginAdmin,
  makeUniqueId,
  registerAndLoginStudent,
  removeMembership,
  safeDeleteUser,
} = require('./helpers/api-helpers');

test.describe('Authentication API', () => {
  test.describe.configure({ mode: 'default' });

  test.beforeAll(async ({ request }) => {
    const reachable = await isApiReachable(request);
    test.skip(!reachable, `Backend API is not reachable at ${API_BASE_URL}`);
  });

  test('registers a new user and logs in successfully', async ({ request }) => {
    const student = await registerAndLoginStudent(request, 'pw-auth-register', {
      firstName: 'Auth',
      lastName: 'Tester',
    });

    expect(student.accessToken).toBeTruthy();
    expect(student.email).toContain('@example.com');

    const loginResponse = await request.post(`${API_BASE_URL}/api/auth/login`, {
      data: {
        identifier: student.email,
        password: student.password,
        userType: 'User',
      },
    });

    expect(loginResponse.ok()).toBeTruthy();

    const loginJson = await loginResponse.json();
    expect(loginJson).toHaveProperty('message');
    expect(loginJson.data).toHaveProperty('accessToken');
    expect(loginJson.data.userType).toBe('User');
    expect(loginJson.data.email).toBe(student.email.toLowerCase());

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

  test('forgot-password flow rejects invalid OTP verification and invalid reset', async ({ request }) => {
    const student = await registerAndLoginStudent(request, 'pw-auth-forgot', {
      firstName: 'Forgot',
      lastName: 'Password',
    });

    const forgotResponse = await request.post(`${API_BASE_URL}/api/auth/forgot-password`, {
      data: {
        email: student.email,
      },
    });

    expect(forgotResponse.ok()).toBeTruthy();

    const verifyOtpResponse = await request.post(`${API_BASE_URL}/api/auth/verify-reset-otp`, {
      data: {
        email: student.email,
        otpCode: '000000',
      },
    });

    expect(verifyOtpResponse.status()).toBe(400);

    const resetResponse = await request.post(`${API_BASE_URL}/api/auth/reset-password`, {
      data: {
        email: student.email,
        otpCode: '000000',
        newPassword: 'NewPlaywright@123',
      },
    });

    expect(resetResponse.status()).toBe(400);

    const resetJson = await resetResponse.json();
    expect(resetJson).toHaveProperty('message');
  });
});

test.describe('Admin User and Club Management API', () => {
  test.describe.configure({ mode: 'default' });

  let admin;

  test.beforeAll(async ({ request }) => {
    const reachable = await isApiReachable(request);
    test.skip(!reachable, `Backend API is not reachable at ${API_BASE_URL}`);

    admin = await loginAdmin(request);
    test.skip(
      !admin?.accessToken,
      'Admin login failed. Set PLAYWRIGHT_ADMIN_IDENTIFIER/PLAYWRIGHT_ADMIN_EMAIL and PLAYWRIGHT_ADMIN_PASSWORD for this test.'
    );
  });

  test('admin creates a user, can find it in user management, and deletes it', async ({ request }) => {
    let createdUserId = null;

    try {
      const createdUser = await createAdminManagedUser(request, admin.accessToken, 'pw-admin-user');
      createdUserId = createdUser.id;

      expect(createdUser.id).toBeTruthy();
      expect(createdUser.email).toContain('@example.com');

      const usersResponse = await request.get(
        `${API_BASE_URL}/api/admin/users?search=${encodeURIComponent(createdUser.email)}&page=1&pageSize=10`,
        {
          headers: authHeaders(admin.accessToken),
        }
      );

      expect(usersResponse.ok()).toBeTruthy();

      const usersJson = await usersResponse.json();
      expect(Array.isArray(usersJson.users)).toBeTruthy();

      const found = usersJson.users.find((user) => user.email === createdUser.email);
      expect(found).toBeTruthy();
    } finally {
      await safeDeleteUser(request, admin.accessToken, createdUserId);
    }
  });

  test('admin can list clubs and manage a user club membership', async ({ request }) => {
    let createdUserId = null;
    let membershipId = null;

    try {
      const clubsResponse = await request.get(`${API_BASE_URL}/api/admin/clubs`, {
        headers: authHeaders(admin.accessToken),
      });
      expect(clubsResponse.ok()).toBeTruthy();

      const clubs = await clubsResponse.json();
      expect(Array.isArray(clubs)).toBeTruthy();
      expect(clubs.some((club) => club.clubType === 'MediaClub')).toBeTruthy();

      const clubSummaryResponse = await request.get(`${API_BASE_URL}/api/admin/clubs/summary`, {
        headers: authHeaders(admin.accessToken),
      });
      expect(clubSummaryResponse.ok()).toBeTruthy();

      const availablePositionsResponse = await request.get(
        `${API_BASE_URL}/api/admin/clubs/SportsClub/available-positions`,
        {
          headers: authHeaders(admin.accessToken),
        }
      );
      expect(availablePositionsResponse.ok()).toBeTruthy();

      const createdUser = await createAdminManagedUser(request, admin.accessToken, 'pw-club-member', {
        department: 'Club QA',
      });
      createdUserId = createdUser.id;

      const membership = await addUserToClub(request, admin.accessToken, createdUserId, 'SportsClub', 'Member');
      membershipId = membership.id;

      expect(membership.userId).toBe(createdUserId);
      expect(membership.clubType).toBe('SportsClub');
      expect(membership.position).toBe('Member');

      const membershipResponse = await getUserMemberships(request, admin.accessToken, createdUserId);
      expect(Array.isArray(membershipResponse.clubMemberships)).toBeTruthy();
      expect(membershipResponse.clubMemberships.some((item) => item.id === membershipId)).toBeTruthy();

      const removeResponse = await removeMembership(request, admin.accessToken, membershipId);
      expect(removeResponse.ok()).toBeTruthy();
      membershipId = null;
    } finally {
      if (membershipId) {
        await removeMembership(request, admin.accessToken, membershipId);
      }
      await safeDeleteUser(request, admin.accessToken, createdUserId);
    }
  });
});
