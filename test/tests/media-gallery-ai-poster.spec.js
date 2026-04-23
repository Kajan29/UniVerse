const fs = require('fs');
const path = require('path');
const { test, expect } = require('@playwright/test');
const {
  API_BASE_URL,
  authHeaders,
  isApiReachable,
  loginAdmin,
  makeUniqueId,
  registerAndLoginStudent,
  safeDeleteUser,
} = require('./helpers/api-helpers');

const GALLERY_UPLOAD_IMAGE = path.resolve(__dirname, '../../frontend/public/images/gallery-1.jpg');
const GALLERY_UPDATE_IMAGE = path.resolve(__dirname, '../../frontend/public/images/gallery-2.jpg');

function buildPosterDesignPayload(overrides = {}) {
  const unique = makeUniqueId('pw-ai-poster');

  return {
    prompt: overrides.prompt || `Playwright AI poster ${unique}`,
    template: overrides.template || 'event-modern',
    style: overrides.style || 'Modern',
    design: {
      template: overrides.template || 'event-modern',
      style: overrides.style || 'Modern',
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
            content: overrides.title || `UniVerse Event ${unique}`,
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
            content: overrides.subtitle || 'Created by Playwright API Test',
            fontSize: 20,
            color: '#C5A880',
          },
        },
      ],
    },
  };
}

function buildHeroLayoutPayload(name) {
  return {
    name,
    layoutJson: JSON.stringify({
      version: 1,
      title: name,
      background: {
        imageUrl: '/images/hero-campus.jpg',
        overlay: 'linear-gradient(135deg, rgba(12,74,110,0.72), rgba(15,23,42,0.45))',
      },
      content: {
        eyebrow: 'Playwright Hero',
        headline: 'Hero image customization coverage',
        subheadline: 'This layout was created during automated API validation.',
        primaryCta: {
          label: 'Explore',
          href: '/media-club',
        },
      },
    }),
  };
}

function buildGalleryMultipart({ title, category = 'Media Club', tags, filePath = GALLERY_UPLOAD_IMAGE }) {
  return {
    title,
    category,
    tags: tags || 'playwright,media-dashboard',
    file: {
      name: path.basename(filePath),
      mimeType: 'image/jpeg',
      buffer: fs.readFileSync(filePath),
    },
  };
}

async function getMediaMembers(request, accessToken) {
  const response = await request.get(`${API_BASE_URL}/api/media/members`, {
    headers: authHeaders(accessToken),
  });
  expect(response.ok()).toBeTruthy();
  return response.json();
}

async function createAdminManagedMediaRequest(request, adminAccessToken, userId, requestedPosition = 'Member') {
  const response = await request.post(`${API_BASE_URL}/api/media/member-requests`, {
    headers: authHeaders(adminAccessToken),
    data: {
      userId,
      requestedPosition,
      reason: 'Added from Playwright media dashboard member management coverage.',
    },
  });
  expect(response.ok()).toBeTruthy();
  return response.json();
}

async function reviewMediaRequest(request, adminAccessToken, requestId, approve = true) {
  const response = await request.post(`${API_BASE_URL}/api/media/member-requests/${requestId}/review`, {
    headers: authHeaders(adminAccessToken),
    data: { approve },
  });
  expect(response.ok()).toBeTruthy();
  return response.json();
}

async function createApprovedMediaMember(request, adminAccessToken, prefix, options = {}) {
  const student = await registerAndLoginStudent(request, prefix, {
    firstName: options.firstName || 'Media',
    lastName: options.lastName || 'Member',
  });

  const requestItem = await createAdminManagedMediaRequest(
    request,
    adminAccessToken,
    student.userId,
    options.requestedPosition || 'Member'
  );

  await reviewMediaRequest(request, adminAccessToken, requestItem.id, true);

  const members = await getMediaMembers(request, adminAccessToken);
  const membership = members.find((item) => item.userId === student.userId);
  expect(membership).toBeTruthy();

  return { student, membership };
}

async function uploadGalleryImage(request, accessToken, { title, category = 'Media Club', tags, filePath } = {}) {
  const response = await request.post(`${API_BASE_URL}/api/media/gallery`, {
    headers: authHeaders(accessToken),
    multipart: buildGalleryMultipart({
      title: title || `PW Gallery ${makeUniqueId('upload')}`,
      category,
      tags,
      filePath,
    }),
  });

  expect(response.ok()).toBeTruthy();
  return response.json();
}

async function savePosterDesign(request, accessToken, overrides = {}) {
  const response = await request.post(`${API_BASE_URL}/api/design/save`, {
    headers: authHeaders(accessToken),
    data: buildPosterDesignPayload(overrides),
  });

  expect(response.ok()).toBeTruthy();
  const json = await response.json();
  expect(Number.isInteger(json?.data?.id)).toBeTruthy();
  return json.data.id;
}

test.describe('Media Club, Hero Layout, and AI Poster API', () => {
  let admin;

  test.describe.configure({ mode: 'serial' });

  test.beforeAll(async ({ request }) => {
    const reachable = await isApiReachable(request);
    test.skip(!reachable, `Backend API is not reachable at ${API_BASE_URL}`);

    admin = await loginAdmin(request);
    test.skip(
      !admin?.accessToken,
      'Admin login failed. Set PLAYWRIGHT_ADMIN_IDENTIFIER/PLAYWRIGHT_ADMIN_EMAIL and PLAYWRIGHT_ADMIN_PASSWORD for this test.'
    );
  });

  test('student can request to join media club and admin can approve it', async ({ request }) => {
    let studentUserId = null;

    try {
      const student = await registerAndLoginStudent(request, 'pw-media-request', {
        firstName: 'Media',
        lastName: 'Requester',
      });
      studentUserId = student.userId;

      const initialStatusResponse = await request.get(`${API_BASE_URL}/api/media/membership-status`, {
        headers: authHeaders(student.accessToken),
      });
      expect(initialStatusResponse.ok()).toBeTruthy();

      const initialStatus = await initialStatusResponse.json();
      expect(initialStatus.isMember).toBeFalsy();
      expect(initialStatus.hasPendingRequest).toBeFalsy();

      const joinRequestResponse = await request.post(`${API_BASE_URL}/api/media/join-request`, {
        headers: authHeaders(student.accessToken),
        data: {
          reason: 'I would like to help with poster creation and gallery reviews.',
        },
      });
      expect(joinRequestResponse.ok()).toBeTruthy();

      const pendingStatusResponse = await request.get(`${API_BASE_URL}/api/media/membership-status`, {
        headers: authHeaders(student.accessToken),
      });
      expect(pendingStatusResponse.ok()).toBeTruthy();

      const pendingStatus = await pendingStatusResponse.json();
      expect(pendingStatus.isMember).toBeFalsy();
      expect(pendingStatus.hasPendingRequest).toBeTruthy();

      const requestsResponse = await request.get(`${API_BASE_URL}/api/media/member-requests`, {
        headers: authHeaders(admin.accessToken),
      });
      expect(requestsResponse.ok()).toBeTruthy();

      const requests = await requestsResponse.json();
      const requestItem = requests.find((item) => item.userId === student.userId);
      expect(requestItem).toBeTruthy();

      const reviewResponse = await request.post(
        `${API_BASE_URL}/api/media/member-requests/${requestItem.id}/review`,
        {
          headers: authHeaders(admin.accessToken),
          data: {
            approve: true,
          },
        }
      );
      expect(reviewResponse.ok()).toBeTruthy();

      const summaryResponse = await request.get(`${API_BASE_URL}/api/media/members/summary`, {
        headers: authHeaders(admin.accessToken),
      });
      expect(summaryResponse.ok()).toBeTruthy();

      const finalStatusResponse = await request.get(`${API_BASE_URL}/api/media/membership-status`, {
        headers: authHeaders(student.accessToken),
      });
      expect(finalStatusResponse.ok()).toBeTruthy();

      const finalStatus = await finalStatusResponse.json();
      expect(finalStatus.isMember).toBeTruthy();
      expect(finalStatus.hasPendingRequest).toBeFalsy();
    } finally {
      await safeDeleteUser(request, admin.accessToken, studentUserId);
    }
  });

  test('admin can seed media gallery data and fetch gallery management views', async ({ request }) => {
    const seedResponse = await request.post(`${API_BASE_URL}/api/media/gallery/seed-sample-data`, {
      headers: authHeaders(admin.accessToken),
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
      headers: authHeaders(admin.accessToken),
    });
    expect(includeAllAdminResponse.ok()).toBeTruthy();

    const includeAllAdminJson = await includeAllAdminResponse.json();
    expect(Array.isArray(includeAllAdminJson?.data || [])).toBeTruthy();

    const analyticsResponse = await request.get(`${API_BASE_URL}/api/media/gallery/analytics?period=month`, {
      headers: authHeaders(admin.accessToken),
    });
    expect(analyticsResponse.ok()).toBeTruthy();

    const analyticsJson = await analyticsResponse.json();
    expect(analyticsJson?.data?.stats).toBeTruthy();
  });

  test('admin can create, duplicate, publish, unpublish, and delete hero layouts', async ({ request }) => {
    let primaryLayoutId = null;
    let duplicateLayoutId = null;

    try {
      const createResponse = await request.post(`${API_BASE_URL}/api/hero-layouts`, {
        headers: authHeaders(admin.accessToken),
        data: buildHeroLayoutPayload(`PW Hero ${makeUniqueId('layout')}`),
      });
      expect(createResponse.status()).toBe(201);

      const createdLayout = await createResponse.json();
      primaryLayoutId = createdLayout.id;
      expect(primaryLayoutId).toBeTruthy();

      const getLayoutResponse = await request.get(`${API_BASE_URL}/api/hero-layouts/${primaryLayoutId}`, {
        headers: authHeaders(admin.accessToken),
      });
      expect(getLayoutResponse.ok()).toBeTruthy();

      const duplicateResponse = await request.post(
        `${API_BASE_URL}/api/hero-layouts/${primaryLayoutId}/duplicate`,
        {
          headers: authHeaders(admin.accessToken),
          data: {
            name: `Copy ${makeUniqueId('hero-copy')}`,
          },
        }
      );
      expect(duplicateResponse.status()).toBe(201);

      const duplicateLayout = await duplicateResponse.json();
      duplicateLayoutId = duplicateLayout.id;
      expect(duplicateLayoutId).toBeTruthy();

      const publishResponse = await request.post(`${API_BASE_URL}/api/hero-layouts/${primaryLayoutId}/publish`, {
        headers: authHeaders(admin.accessToken),
      });
      expect(publishResponse.ok()).toBeTruthy();

      const activeResponse = await request.get(`${API_BASE_URL}/api/hero-layouts/active`);
      expect(activeResponse.ok()).toBeTruthy();

      const activeLayout = await activeResponse.json();
      expect(activeLayout.id).toBe(primaryLayoutId);

      const unpublishResponse = await request.post(`${API_BASE_URL}/api/hero-layouts/${primaryLayoutId}/unpublish`, {
        headers: authHeaders(admin.accessToken),
      });
      expect(unpublishResponse.ok()).toBeTruthy();

      const listResponse = await request.get(`${API_BASE_URL}/api/hero-layouts?page=1&pageSize=10`, {
        headers: authHeaders(admin.accessToken),
      });
      expect(listResponse.ok()).toBeTruthy();

      const listJson = await listResponse.json();
      expect(Array.isArray(listJson.layouts)).toBeTruthy();
      expect(listJson.layouts.some((item) => item.id === primaryLayoutId)).toBeTruthy();
    } finally {
      if (duplicateLayoutId) {
        await request.delete(`${API_BASE_URL}/api/hero-layouts/${duplicateLayoutId}`, {
          headers: authHeaders(admin.accessToken),
        });
      }

      if (primaryLayoutId) {
        await request.delete(`${API_BASE_URL}/api/hero-layouts/${primaryLayoutId}`, {
          headers: authHeaders(admin.accessToken),
        });
      }
    }
  });

  test('admin can create, publish, view history, and delete AI poster designs', async ({ request }) => {
    const savePayload = buildPosterDesignPayload();

    const saveResponse = await request.post(`${API_BASE_URL}/api/design/save`, {
      headers: authHeaders(admin.accessToken),
      data: savePayload,
    });
    expect(saveResponse.ok()).toBeTruthy();

    const saveJson = await saveResponse.json();
    const designId = saveJson?.data?.id;
    expect(Number.isInteger(designId)).toBeTruthy();

    const getDesignResponse = await request.get(`${API_BASE_URL}/api/design/${designId}`, {
      headers: authHeaders(admin.accessToken),
    });
    expect(getDesignResponse.ok()).toBeTruthy();

    const historyResponse = await request.get(`${API_BASE_URL}/api/design/history`, {
      headers: authHeaders(admin.accessToken),
    });
    expect(historyResponse.ok()).toBeTruthy();

    const historyJson = await historyResponse.json();
    const historyItems = historyJson?.data || [];
    expect(Array.isArray(historyItems)).toBeTruthy();
    expect(historyItems.some((item) => item.id === designId)).toBeTruthy();

    const publishResponse = await request.post(`${API_BASE_URL}/api/design/publish`, {
      headers: authHeaders(admin.accessToken),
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
      headers: authHeaders(admin.accessToken),
    });
    expect(unpublishResponse.ok()).toBeTruthy();

    const deleteResponse = await request.delete(`${API_BASE_URL}/api/design/${designId}`, {
      headers: authHeaders(admin.accessToken),
    });
    expect(deleteResponse.ok()).toBeTruthy();
  });

  test('admin can search users and onboard a media member through dashboard request management', async ({
    request,
  }) => {
    let studentUserId = null;

    try {
      const student = await registerAndLoginStudent(request, 'pw-media-admin-onboard', {
        firstName: 'Dashboard',
        lastName: 'Candidate',
      });
      studentUserId = student.userId;

      const searchResponse = await request.get(
        `${API_BASE_URL}/api/media/users/search?q=${encodeURIComponent(student.email)}`,
        {
          headers: authHeaders(admin.accessToken),
        }
      );
      expect(searchResponse.ok()).toBeTruthy();

      const searchResults = await searchResponse.json();
      const candidate = searchResults.find((item) => item.userId === student.userId);
      expect(candidate).toBeTruthy();
      expect(candidate.alreadyMember).toBeFalsy();
      expect(candidate.hasPendingRequest).toBeFalsy();

      const requestItem = await createAdminManagedMediaRequest(request, admin.accessToken, student.userId, 'Member');
      expect(requestItem.userId).toBe(student.userId);
      expect(requestItem.status).toBe('Pending');

      const pendingRequestsResponse = await request.get(`${API_BASE_URL}/api/media/member-requests`, {
        headers: authHeaders(admin.accessToken),
      });
      expect(pendingRequestsResponse.ok()).toBeTruthy();

      const pendingRequests = await pendingRequestsResponse.json();
      expect(pendingRequests.some((item) => item.id === requestItem.id)).toBeTruthy();

      await reviewMediaRequest(request, admin.accessToken, requestItem.id, true);

      const members = await getMediaMembers(request, admin.accessToken);
      const onboardedMember = members.find((item) => item.userId === student.userId);
      expect(onboardedMember).toBeTruthy();
      expect(onboardedMember.position).toBe('Member');

      const membershipStatusResponse = await request.get(`${API_BASE_URL}/api/media/membership-status`, {
        headers: authHeaders(student.accessToken),
      });
      expect(membershipStatusResponse.ok()).toBeTruthy();

      const membershipStatus = await membershipStatusResponse.json();
      expect(membershipStatus.isMember).toBeTruthy();
      expect(membershipStatus.hasPendingRequest).toBeFalsy();
    } finally {
      await safeDeleteUser(request, admin.accessToken, studentUserId);
    }
  });

  test('approved media members can access member directory and dashboard search tools', async ({ request }) => {
    let memberUserId = null;
    let candidateUserId = null;

    try {
      const { student: member } = await createApprovedMediaMember(
        request,
        admin.accessToken,
        'pw-media-member-dashboard',
        {
          firstName: 'Member',
          lastName: 'Viewer',
        }
      );
      memberUserId = member.userId;

      const candidate = await registerAndLoginStudent(request, 'pw-media-member-candidate', {
        firstName: 'Search',
        lastName: 'Target',
      });
      candidateUserId = candidate.userId;

      const membersResponse = await request.get(`${API_BASE_URL}/api/media/members`, {
        headers: authHeaders(member.accessToken),
      });
      expect(membersResponse.ok()).toBeTruthy();

      const members = await membersResponse.json();
      expect(members.some((item) => item.userId === member.userId)).toBeTruthy();

      const searchResponse = await request.get(
        `${API_BASE_URL}/api/media/users/search?q=${encodeURIComponent(candidate.email)}`,
        {
          headers: authHeaders(member.accessToken),
        }
      );
      expect(searchResponse.ok()).toBeTruthy();

      const searchResults = await searchResponse.json();
      const searchedUser = searchResults.find((item) => item.userId === candidate.userId);
      expect(searchedUser).toBeTruthy();
      expect(searchedUser.alreadyMember).toBeFalsy();
      expect(searchedUser.hasPendingRequest).toBeFalsy();
    } finally {
      await safeDeleteUser(request, admin.accessToken, memberUserId);
      await safeDeleteUser(request, admin.accessToken, candidateUserId);
    }
  });

  test('admin can update a media member position from the dashboard', async ({ request }) => {
    let memberUserId = null;

    try {
      const { student, membership } = await createApprovedMediaMember(
        request,
        admin.accessToken,
        'pw-media-position',
        {
          firstName: 'Position',
          lastName: 'Owner',
          requestedPosition: 'Treasurer',
        }
      );
      memberUserId = student.userId;

      expect(membership.position).toBe('Treasurer');

      const updateResponse = await request.put(
        `${API_BASE_URL}/api/media/members/${membership.membershipId}/position`,
        {
          headers: authHeaders(admin.accessToken),
          data: {
            position: 'Member',
          },
        }
      );
      expect(updateResponse.ok()).toBeTruthy();

      const updateJson = await updateResponse.json();
      expect(updateJson.membership.position).toBe('Member');
      expect(updateJson.membership.positionDisplayName).toBe('Member');

      const members = await getMediaMembers(request, admin.accessToken);
      const updatedMember = members.find((item) => item.userId === student.userId);
      expect(updatedMember).toBeTruthy();
      expect(updatedMember.position).toBe('Member');
    } finally {
      await safeDeleteUser(request, admin.accessToken, memberUserId);
    }
  });

  test('admin can remove a media member and the student loses dashboard membership access', async ({ request }) => {
    let memberUserId = null;

    try {
      const { student, membership } = await createApprovedMediaMember(
        request,
        admin.accessToken,
        'pw-media-remove',
        {
          firstName: 'Remove',
          lastName: 'Member',
        }
      );
      memberUserId = student.userId;

      const removeResponse = await request.delete(
        `${API_BASE_URL}/api/media/members/${membership.membershipId}`,
        {
          headers: authHeaders(admin.accessToken),
        }
      );
      expect(removeResponse.ok()).toBeTruthy();

      const removeJson = await removeResponse.json();
      expect(removeJson.message).toContain('Successfully removed');

      const membershipStatusResponse = await request.get(`${API_BASE_URL}/api/media/membership-status`, {
        headers: authHeaders(student.accessToken),
      });
      expect(membershipStatusResponse.ok()).toBeTruthy();

      const membershipStatus = await membershipStatusResponse.json();
      expect(membershipStatus.isMember).toBeFalsy();
      expect(membershipStatus.hasPendingRequest).toBeFalsy();

      const memberDirectoryResponse = await request.get(`${API_BASE_URL}/api/media/members`, {
        headers: authHeaders(student.accessToken),
      });
      expect(memberDirectoryResponse.status()).toBe(403);
    } finally {
      await safeDeleteUser(request, admin.accessToken, memberUserId);
    }
  });

  test('approved media members can upload dashboard media and view pending submissions', async ({ request }) => {
    let memberUserId = null;
    let uploadedImageId = null;

    try {
      const { student } = await createApprovedMediaMember(
        request,
        admin.accessToken,
        'pw-media-upload',
        {
          firstName: 'Upload',
          lastName: 'Member',
        }
      );
      memberUserId = student.userId;

      const uploadTitle = `PW Media Upload ${makeUniqueId('gallery')}`;
      const uploadJson = await uploadGalleryImage(request, student.accessToken, {
        title: uploadTitle,
        category: 'Media Club',
        tags: 'playwright,submission,pending',
      });

      expect(uploadJson.message).toContain('submitted for review');
      expect(uploadJson.data.title).toBe(uploadTitle);
      expect(uploadJson.data.isApproved).toBeFalsy();
      uploadedImageId = uploadJson.data.id;

      const mySubmissionsResponse = await request.get(`${API_BASE_URL}/api/media/gallery/my-submissions`, {
        headers: authHeaders(student.accessToken),
      });
      expect(mySubmissionsResponse.ok()).toBeTruthy();

      const mySubmissionsJson = await mySubmissionsResponse.json();
      const mySubmissions = mySubmissionsJson?.data || [];
      const submission = mySubmissions.find((item) => item.id === uploadedImageId);
      expect(submission).toBeTruthy();
      expect(submission.isApproved).toBeFalsy();
      expect(submission.title).toBe(uploadTitle);
    } finally {
      if (uploadedImageId) {
        await request.delete(`${API_BASE_URL}/api/media/gallery/${uploadedImageId}`, {
          headers: authHeaders(admin.accessToken),
        });
      }

      await safeDeleteUser(request, admin.accessToken, memberUserId);
    }
  });

  test('admin can approve a media submission and it becomes visible in the public gallery', async ({
    request,
  }) => {
    let memberUserId = null;
    let uploadedImageId = null;

    try {
      const { student } = await createApprovedMediaMember(
        request,
        admin.accessToken,
        'pw-media-approve',
        {
          firstName: 'Approve',
          lastName: 'Uploader',
        }
      );
      memberUserId = student.userId;

      const uploadTitle = `PW Approve Upload ${makeUniqueId('gallery')}`;
      const uploadJson = await uploadGalleryImage(request, student.accessToken, {
        title: uploadTitle,
        category: 'Academic',
        tags: 'playwright,approval,public',
      });
      uploadedImageId = uploadJson.data.id;

      const reviewListResponse = await request.get(
        `${API_BASE_URL}/api/media/gallery?includeAll=true&search=${encodeURIComponent(uploadTitle)}`,
        {
          headers: authHeaders(admin.accessToken),
        }
      );
      expect(reviewListResponse.ok()).toBeTruthy();

      const reviewListJson = await reviewListResponse.json();
      const pendingImage = (reviewListJson?.data || []).find((item) => item.id === uploadedImageId);
      expect(pendingImage).toBeTruthy();
      expect(pendingImage.isApproved).toBeFalsy();

      const approvalResponse = await request.patch(
        `${API_BASE_URL}/api/media/gallery/${uploadedImageId}/approval`,
        {
          headers: authHeaders(admin.accessToken),
          data: {
            isApproved: true,
          },
        }
      );
      expect(approvalResponse.ok()).toBeTruthy();

      const approvalJson = await approvalResponse.json();
      expect(approvalJson.data.isApproved).toBeTruthy();

      const publicGalleryResponse = await request.get(
        `${API_BASE_URL}/api/media/gallery?search=${encodeURIComponent(uploadTitle)}`
      );
      expect(publicGalleryResponse.ok()).toBeTruthy();

      const publicGalleryJson = await publicGalleryResponse.json();
      const publicImage = (publicGalleryJson?.data || []).find((item) => item.id === uploadedImageId);
      expect(publicImage).toBeTruthy();
      expect(publicImage.isApproved).toBeTruthy();
      expect(publicImage.title).toBe(uploadTitle);
    } finally {
      if (uploadedImageId) {
        await request.delete(`${API_BASE_URL}/api/media/gallery/${uploadedImageId}`, {
          headers: authHeaders(admin.accessToken),
        });
      }

      await safeDeleteUser(request, admin.accessToken, memberUserId);
    }
  });

  test('admin can update and delete media gallery items from dashboard management views', async ({ request }) => {
    let memberUserId = null;
    let uploadedImageId = null;

    try {
      const { student } = await createApprovedMediaMember(
        request,
        admin.accessToken,
        'pw-media-manage',
        {
          firstName: 'Manage',
          lastName: 'Uploader',
        }
      );
      memberUserId = student.userId;

      const originalTitle = `PW Manage Upload ${makeUniqueId('gallery')}`;
      const uploadJson = await uploadGalleryImage(request, student.accessToken, {
        title: originalTitle,
        category: 'General',
        tags: 'playwright,manage,original',
      });
      uploadedImageId = uploadJson.data.id;

      const updatedTitle = `PW Updated Media ${makeUniqueId('gallery')}`;
      const updateResponse = await request.put(`${API_BASE_URL}/api/media/gallery/${uploadedImageId}`, {
        headers: authHeaders(admin.accessToken),
        multipart: buildGalleryMultipart({
          title: updatedTitle,
          category: 'Academic',
          tags: 'playwright,manage,updated',
          filePath: GALLERY_UPDATE_IMAGE,
        }),
      });
      expect(updateResponse.ok()).toBeTruthy();

      const updateJson = await updateResponse.json();
      expect(updateJson.data.title).toBe(updatedTitle);
      expect(updateJson.data.category).toBe('Academic');
      expect(updateJson.data.tags).toContain('updated');

      const filteredAdminGalleryResponse = await request.get(
        `${API_BASE_URL}/api/media/gallery?includeAll=true&category=Academic&search=${encodeURIComponent(updatedTitle)}`,
        {
          headers: authHeaders(admin.accessToken),
        }
      );
      expect(filteredAdminGalleryResponse.ok()).toBeTruthy();

      const filteredAdminGalleryJson = await filteredAdminGalleryResponse.json();
      const managedImage = (filteredAdminGalleryJson?.data || []).find((item) => item.id === uploadedImageId);
      expect(managedImage).toBeTruthy();
      expect(managedImage.category).toBe('Academic');

      const deleteResponse = await request.delete(`${API_BASE_URL}/api/media/gallery/${uploadedImageId}`, {
        headers: authHeaders(admin.accessToken),
      });
      expect(deleteResponse.ok()).toBeTruthy();
      uploadedImageId = null;

      const afterDeleteResponse = await request.get(
        `${API_BASE_URL}/api/media/gallery?includeAll=true&search=${encodeURIComponent(updatedTitle)}`,
        {
          headers: authHeaders(admin.accessToken),
        }
      );
      expect(afterDeleteResponse.ok()).toBeTruthy();

      const afterDeleteJson = await afterDeleteResponse.json();
      expect((afterDeleteJson?.data || []).some((item) => item.id === managedImage.id)).toBeFalsy();
    } finally {
      if (uploadedImageId) {
        await request.delete(`${API_BASE_URL}/api/media/gallery/${uploadedImageId}`, {
          headers: authHeaders(admin.accessToken),
        });
      }

      await safeDeleteUser(request, admin.accessToken, memberUserId);
    }
  });

  test('admin can configure poster publish settings and manage featured poster cards across slots', async ({
    request,
  }) => {
    let designAId = null;
    let designBId = null;
    let originalSettings = null;

    try {
      const settingsResponse = await request.get(`${API_BASE_URL}/api/public/publish-settings`);
      expect(settingsResponse.ok()).toBeTruthy();

      const settingsJson = await settingsResponse.json();
      originalSettings = settingsJson?.data || {
        animation: 'scroll',
        speed: 5,
        slotCount: 3,
      };

      const updatedSettings = {
        animation: 'fade',
        speed: 7,
        slotCount: 2,
      };

      const saveSettingsResponse = await request.post(`${API_BASE_URL}/api/design/publish-settings`, {
        headers: authHeaders(admin.accessToken),
        data: updatedSettings,
      });
      expect(saveSettingsResponse.ok()).toBeTruthy();

      const publicSettingsResponse = await request.get(`${API_BASE_URL}/api/public/publish-settings`);
      expect(publicSettingsResponse.ok()).toBeTruthy();

      const publicSettingsJson = await publicSettingsResponse.json();
      expect(publicSettingsJson.data.animation).toBe('fade');
      expect(publicSettingsJson.data.speed).toBe(7);
      expect(publicSettingsJson.data.slotCount).toBe(2);

      designAId = await savePosterDesign(request, admin.accessToken, {
        prompt: `PW Poster A ${makeUniqueId('poster')}`,
        title: `Poster A ${makeUniqueId('poster-title')}`,
      });
      designBId = await savePosterDesign(request, admin.accessToken, {
        prompt: `PW Poster B ${makeUniqueId('poster')}`,
        title: `Poster B ${makeUniqueId('poster-title')}`,
      });

      const publishFirstResponse = await request.post(`${API_BASE_URL}/api/design/publish`, {
        headers: authHeaders(admin.accessToken),
        data: {
          designId: designAId,
          slotIndex: 0,
          connectPage: '/media-club',
        },
      });
      expect(publishFirstResponse.ok()).toBeTruthy();

      const publishSecondResponse = await request.post(`${API_BASE_URL}/api/design/publish`, {
        headers: authHeaders(admin.accessToken),
        data: {
          designId: designBId,
          slotIndex: 1,
          connectPage: '/media-gallery',
        },
      });
      expect(publishSecondResponse.ok()).toBeTruthy();

      const featuredResponse = await request.get(`${API_BASE_URL}/api/public/featured-posters`);
      expect(featuredResponse.ok()).toBeTruthy();

      const featuredJson = await featuredResponse.json();
      const featuredItems = featuredJson?.data || [];
      const firstPoster = featuredItems.find((item) => item.id === designAId);
      const secondPoster = featuredItems.find((item) => item.id === designBId);
      expect(firstPoster?.slotIndex).toBe(0);
      expect(secondPoster?.slotIndex).toBe(1);

      const republishResponse = await request.post(`${API_BASE_URL}/api/design/publish`, {
        headers: authHeaders(admin.accessToken),
        data: {
          designId: designAId,
          slotIndex: 1,
          connectPage: '/media-dashboard',
        },
      });
      expect(republishResponse.ok()).toBeTruthy();

      const featuredAfterSwapResponse = await request.get(`${API_BASE_URL}/api/public/featured-posters`);
      expect(featuredAfterSwapResponse.ok()).toBeTruthy();

      const featuredAfterSwapJson = await featuredAfterSwapResponse.json();
      const featuredAfterSwap = featuredAfterSwapJson?.data || [];
      const movedPoster = featuredAfterSwap.find((item) => item.id === designAId);
      const replacedPoster = featuredAfterSwap.find((item) => item.id === designBId);

      expect(movedPoster).toBeTruthy();
      expect(movedPoster.slotIndex).toBe(1);
      expect(movedPoster.connectPage).toBe('/media-dashboard');
      expect(replacedPoster).toBeFalsy();
    } finally {
      await request.delete(`${API_BASE_URL}/api/design/unpublish/0`, {
        headers: authHeaders(admin.accessToken),
      });
      await request.delete(`${API_BASE_URL}/api/design/unpublish/1`, {
        headers: authHeaders(admin.accessToken),
      });

      if (designAId) {
        await request.delete(`${API_BASE_URL}/api/design/${designAId}`, {
          headers: authHeaders(admin.accessToken),
        });
      }

      if (designBId) {
        await request.delete(`${API_BASE_URL}/api/design/${designBId}`, {
          headers: authHeaders(admin.accessToken),
        });
      }

      if (originalSettings) {
        await request.post(`${API_BASE_URL}/api/design/publish-settings`, {
          headers: authHeaders(admin.accessToken),
          data: originalSettings,
        });
      }
    }
  });
});
