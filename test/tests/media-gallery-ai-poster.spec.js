const { test, expect } = require('@playwright/test');

const API_BASE_URL = process.env.PLAYWRIGHT_API_BASE_URL || 'http://127.0.0.1:5001';

const ADMIN_IDENTIFIER =
  process.env.PLAYWRIGHT_ADMIN_IDENTIFIER ||
  process.env.PLAYWRIGHT_ADMIN_EMAIL ||
  'admin@universe.edu';

const ADMIN_PASSWORD = process.env.PLAYWRIGHT_ADMIN_PASSWORD || 'Admin@123';

function makeUniqueId(prefix) {
  return `${prefix}-${Date.now()}-${Math.floor(Math.random() * 100000)}`;
}

async function isApiReachable(request) {
  try {
    const response = await request.post(`${API_BASE_URL}/api/auth/get-captcha`);
    return response.ok();
  } catch {
    return false;
  }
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
  return json?.data?.accessToken || null;
}

function buildPosterDesignPayload() {
  const unique = makeUniqueId('pw-ai-poster');

  return {
    prompt: `Playwright AI poster ${unique}`,
    template: 'event-modern',
    style: 'Modern',
    design: {
      template: 'event-modern',
      style: 'Modern',
      colors: ['#1A362D', '#C5A880', '#F5F0E6'],
      elements: [
        {
          id: `${unique}-title`,
          type: 'text',
          x: 10,
          y: 10,
          width: 80,
          height: 20,
          properties: {
            content: `UniVerse Event ${unique}`,
            fontSize: 42,
            color: '#1A362D',
          },
        },
        {
          id: `${unique}-subtitle`,
          type: 'text',
          x: 10,
          y: 35,
          width: 80,
          height: 12,
          properties: {
            content: 'Created by Playwright API Test',
            fontSize: 20,
            color: '#C5A880',
          },
        },
      ],
    },
  };
}

test.describe('Media Gallery and AI Poster API', () => {
  test.beforeAll(async ({ request }) => {
    const reachable = await isApiReachable(request);
    test.skip(!reachable, `Backend API is not reachable at ${API_BASE_URL}`);
  });

  test('admin can seed media gallery data and fetch gallery views', async ({ request }) => {
    const adminToken = await loginAdmin(request);
    test.skip(
      !adminToken,
      'Admin login failed. Set PLAYWRIGHT_ADMIN_IDENTIFIER/PLAYWRIGHT_ADMIN_EMAIL and PLAYWRIGHT_ADMIN_PASSWORD for this test.'
    );

    const seedResponse = await request.post(`${API_BASE_URL}/api/media/gallery/seed-sample-data`, {
      headers: {
        Authorization: `Bearer ${adminToken}`,
      },
    });

    expect(seedResponse.ok()).toBeTruthy();

    const publicGalleryResponse = await request.get(`${API_BASE_URL}/api/media/gallery`);
    expect(publicGalleryResponse.ok()).toBeTruthy();

    const publicGalleryJson = await publicGalleryResponse.json();
    const publicImages = publicGalleryJson?.data || [];
    expect(Array.isArray(publicImages)).toBeTruthy();

    const includeAllUnauthorizedResponse = await request.get(`${API_BASE_URL}/api/media/gallery?includeAll=true`);
    expect([401, 403]).toContain(includeAllUnauthorizedResponse.status());

    const includeAllAdminResponse = await request.get(`${API_BASE_URL}/api/media/gallery?includeAll=true`, {
      headers: {
        Authorization: `Bearer ${adminToken}`,
      },
    });

    expect(includeAllAdminResponse.ok()).toBeTruthy();

    const includeAllAdminJson = await includeAllAdminResponse.json();
    const allImages = includeAllAdminJson?.data || [];
    expect(Array.isArray(allImages)).toBeTruthy();

    const analyticsResponse = await request.get(`${API_BASE_URL}/api/media/gallery/analytics?period=month`, {
      headers: {
        Authorization: `Bearer ${adminToken}`,
      },
    });

    expect(analyticsResponse.ok()).toBeTruthy();

    const analyticsJson = await analyticsResponse.json();
    expect(analyticsJson?.data?.stats).toBeTruthy();
  });

  test('admin can create, publish, view history, and delete AI poster design', async ({ request }) => {
    const adminToken = await loginAdmin(request);
    test.skip(
      !adminToken,
      'Admin login failed. Set PLAYWRIGHT_ADMIN_IDENTIFIER/PLAYWRIGHT_ADMIN_EMAIL and PLAYWRIGHT_ADMIN_PASSWORD for this test.'
    );

    const savePayload = buildPosterDesignPayload();

    const saveResponse = await request.post(`${API_BASE_URL}/api/design/save`, {
      headers: {
        Authorization: `Bearer ${adminToken}`,
      },
      data: savePayload,
    });

    expect(saveResponse.ok()).toBeTruthy();

    const saveJson = await saveResponse.json();
    const designId = saveJson?.data?.id;
    expect(Number.isInteger(designId)).toBeTruthy();

    const getDesignResponse = await request.get(`${API_BASE_URL}/api/design/${designId}`, {
      headers: {
        Authorization: `Bearer ${adminToken}`,
      },
    });

    expect(getDesignResponse.ok()).toBeTruthy();

    const getDesignJson = await getDesignResponse.json();
    expect(getDesignJson?.data?.id).toBe(designId);
    expect(getDesignJson?.data?.prompt).toContain('Playwright AI poster');

    const historyResponse = await request.get(`${API_BASE_URL}/api/design/history`, {
      headers: {
        Authorization: `Bearer ${adminToken}`,
      },
    });

    expect(historyResponse.ok()).toBeTruthy();

    const historyJson = await historyResponse.json();
    const historyItems = historyJson?.data || [];
    expect(Array.isArray(historyItems)).toBeTruthy();
    expect(historyItems.some((item) => item.id === designId)).toBeTruthy();

    const publishResponse = await request.post(`${API_BASE_URL}/api/design/publish`, {
      headers: {
        Authorization: `Bearer ${adminToken}`,
      },
      data: {
        designId,
        slotIndex: 0,
        connectPage: '/media-club',
      },
    });

    expect(publishResponse.ok()).toBeTruthy();

    const featuredResponse = await request.get(`${API_BASE_URL}/api/public/featured-posters`);
    expect(featuredResponse.ok()).toBeTruthy();

    const featuredJson = await featuredResponse.json();
    const featuredItems = featuredJson?.data || [];
    expect(Array.isArray(featuredItems)).toBeTruthy();
    expect(featuredItems.some((item) => item.id === designId)).toBeTruthy();

    const unpublishResponse = await request.delete(`${API_BASE_URL}/api/design/unpublish/0`, {
      headers: {
        Authorization: `Bearer ${adminToken}`,
      },
    });

    expect(unpublishResponse.ok()).toBeTruthy();

    const deleteResponse = await request.delete(`${API_BASE_URL}/api/design/${designId}`, {
      headers: {
        Authorization: `Bearer ${adminToken}`,
      },
    });

    expect(deleteResponse.ok()).toBeTruthy();
  });
});
