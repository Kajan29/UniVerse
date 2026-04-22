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

async function registerAndLoginStudent(request, prefix) {
  const unique = makeUniqueId(prefix);
  const email = `${unique}@example.com`;
  const username = unique;
  const password = 'Playwright@123';

  const registerResponse = await request.post(`${API_BASE_URL}/api/auth/register`, {
    data: {
      email,
      username,
      password,
      firstName: 'Study',
      lastName: 'Tester',
      role: 'NormalStudent',
    },
  });

  expect(registerResponse.ok()).toBeTruthy();

  const loginResponse = await request.post(`${API_BASE_URL}/api/auth/login`, {
    data: {
      identifier: email,
      password,
      userType: 'User',
    },
  });

  expect(loginResponse.ok()).toBeTruthy();

  const loginJson = await loginResponse.json();
  const accessToken = loginJson?.data?.accessToken;

  expect(accessToken).toBeTruthy();

  return {
    email,
    username,
    password,
    accessToken,
  };
}

function normalizeRoomWindow(room) {
  const from = Number.isFinite(room?.availableFromMinutes) ? room.availableFromMinutes : 540;
  const to = Number.isFinite(room?.availableToMinutes) ? room.availableToMinutes : 1020;

  const safeFrom = Math.max(0, Math.min(1439, Math.floor(from)));
  const safeTo = Math.max(1, Math.min(1440, Math.floor(to)));

  if (safeTo <= safeFrom) {
    return { from: 540, to: 1020 };
  }

  return { from: safeFrom, to: safeTo };
}

function buildFutureSlotUtc(room, durationMinutes = 60) {
  const { from, to } = normalizeRoomWindow(room);
  if (to - from < durationMinutes) {
    return null;
  }

  const now = new Date();

  for (let dayOffset = 0; dayOffset <= 6; dayOffset += 1) {
    const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() + dayOffset, 0, 0, 0, 0);

    const nowMinutes = now.getHours() * 60 + now.getMinutes();
    const earliestMinutes = dayOffset === 0 ? nowMinutes + 20 : from;
    const candidateStartMinutes = Math.max(from, earliestMinutes);
    const roundedStartMinutes = Math.ceil(candidateStartMinutes / 15) * 15;

    if (roundedStartMinutes + durationMinutes > to) {
      continue;
    }

    const startLocal = new Date(
      day.getFullYear(),
      day.getMonth(),
      day.getDate(),
      Math.floor(roundedStartMinutes / 60),
      roundedStartMinutes % 60,
      0,
      0
    );

    const endLocal = new Date(startLocal.getTime() + durationMinutes * 60 * 1000);

    if (startLocal.getTime() > Date.now()) {
      return {
        startUtc: startLocal.toISOString(),
        endUtc: endLocal.toISOString(),
      };
    }
  }

  return null;
}

async function getOrCreateStudyRoom(request, adminToken) {
  const roomsResponse = await request.get(`${API_BASE_URL}/api/study-area/rooms`);
  if (!roomsResponse.ok()) {
    return { room: null, createdRoomId: null };
  }

  const rooms = await roomsResponse.json();
  const existingRoom = (rooms || []).find((room) => Array.isArray(room.chairs) && room.chairs.length > 0);

  if (existingRoom) {
    return { room: existingRoom, createdRoomId: null };
  }

  if (!adminToken) {
    return { room: null, createdRoomId: null };
  }

  const roomName = `PW Study Room ${Date.now()}`;
  const createRoomResponse = await request.post(`${API_BASE_URL}/api/admin/study-rooms`, {
    headers: {
      Authorization: `Bearer ${adminToken}`,
    },
    data: {
      name: roomName,
      width: 900,
      height: 650,
      shape: 'rectangle',
      color: '#f3f4f6',
      entranceSide: 'bottom',
      availableFromMinutes: 420,
      availableToMinutes: 1380,
      furniture: [
        {
          id: `pw-table-${Date.now()}`,
          type: 'one-side-2chair',
          length: 90,
          width: 60,
          x: 120,
          y: 120,
          rotation: 0,
          tableNumber: 1,
          hasPlug: true,
          label: 'Table 1',
        },
      ],
    },
  });

  if (!createRoomResponse.ok()) {
    return { room: null, createdRoomId: null };
  }

  const createdRoom = await createRoomResponse.json();

  const roomsAfterCreateResponse = await request.get(`${API_BASE_URL}/api/study-area/rooms`);
  if (!roomsAfterCreateResponse.ok()) {
    return { room: null, createdRoomId: createdRoom.id };
  }

  const roomsAfterCreate = await roomsAfterCreateResponse.json();
  const mappedRoom = (roomsAfterCreate || []).find((room) => room.id === createdRoom.id) || null;

  return {
    room: mappedRoom,
    createdRoomId: createdRoom.id || null,
  };
}

async function getAvailabilityForSlot(request, roomId, slot) {
  const response = await request.get(`${API_BASE_URL}/api/study-area/rooms/${roomId}/availability`, {
    params: {
      slotStartUtc: slot.startUtc,
      slotEndUtc: slot.endUtc,
    },
  });

  expect(response.ok()).toBeTruthy();
  const json = await response.json();
  expect(Array.isArray(json.chairs)).toBeTruthy();
  return json;
}

test.describe('Study Area Booking Flow', () => {
  test.beforeAll(async ({ request }) => {
    const reachable = await isApiReachable(request);
    test.skip(!reachable, `Backend API is not reachable at ${API_BASE_URL}`);
  });

  test('student can create and cancel a study seat booking', async ({ request }) => {
    const adminToken = await loginAdmin(request);
    const student = await registerAndLoginStudent(request, 'pw-study-book');

    const { room, createdRoomId } = await getOrCreateStudyRoom(request, adminToken);
    test.skip(!room, 'No active study room with chairs available, and could not create one via admin API.');

    const slot = buildFutureSlotUtc(room, 60);
    test.skip(!slot, 'Could not build a valid future booking slot within the room availability window.');

    const availability = await getAvailabilityForSlot(request, room.id, slot);
    const availableChair = availability.chairs.find((chair) => chair.status === 'available');
    test.skip(!availableChair, 'No available chairs found for selected slot.');

    const createResponse = await request.post(`${API_BASE_URL}/api/study-area/bookings`, {
      headers: {
        Authorization: `Bearer ${student.accessToken}`,
      },
      data: {
        roomId: room.id,
        chairId: availableChair.chairId,
        startTimeUtc: slot.startUtc,
        endTimeUtc: slot.endUtc,
      },
    });

    expect(createResponse.ok()).toBeTruthy();
    const created = await createResponse.json();

    expect(created.id).toBeTruthy();
    expect(created.roomId).toBe(room.id);
    expect(created.chairId).toBe(availableChair.chairId);
    expect(created.status).toBe('pending');

    const myBookingsResponse = await request.get(`${API_BASE_URL}/api/study-area/my-bookings`, {
      headers: {
        Authorization: `Bearer ${student.accessToken}`,
      },
    });

    expect(myBookingsResponse.ok()).toBeTruthy();
    const myBookings = await myBookingsResponse.json();
    const createdBooking = myBookings.find((item) => item.id === created.id);

    expect(createdBooking).toBeTruthy();
    expect(createdBooking.status).toBe('pending');

    const cancelResponse = await request.delete(`${API_BASE_URL}/api/study-area/bookings/${created.id}`, {
      headers: {
        Authorization: `Bearer ${student.accessToken}`,
      },
    });

    expect(cancelResponse.ok()).toBeTruthy();
    const cancelled = await cancelResponse.json();
    expect(cancelled.status).toBe('cancelled');

    if (createdRoomId && adminToken) {
      await request.delete(`${API_BASE_URL}/api/admin/study-rooms/${createdRoomId}`, {
        headers: {
          Authorization: `Bearer ${adminToken}`,
        },
      });
    }
  });

  test('student cannot create overlapping study seat bookings in same slot', async ({ request }) => {
    const adminToken = await loginAdmin(request);
    const student = await registerAndLoginStudent(request, 'pw-study-overlap');

    const { room, createdRoomId } = await getOrCreateStudyRoom(request, adminToken);
    test.skip(!room, 'No active study room with chairs available, and could not create one via admin API.');

    const slot = buildFutureSlotUtc(room, 60);
    test.skip(!slot, 'Could not build a valid future booking slot within the room availability window.');

    const availability = await getAvailabilityForSlot(request, room.id, slot);
    const availableChair = availability.chairs.find((chair) => chair.status === 'available');
    test.skip(!availableChair, 'No available chairs found for selected slot.');

    const firstCreateResponse = await request.post(`${API_BASE_URL}/api/study-area/bookings`, {
      headers: {
        Authorization: `Bearer ${student.accessToken}`,
      },
      data: {
        roomId: room.id,
        chairId: availableChair.chairId,
        startTimeUtc: slot.startUtc,
        endTimeUtc: slot.endUtc,
      },
    });

    expect(firstCreateResponse.ok()).toBeTruthy();
    const firstBooking = await firstCreateResponse.json();

    const secondCreateResponse = await request.post(`${API_BASE_URL}/api/study-area/bookings`, {
      headers: {
        Authorization: `Bearer ${student.accessToken}`,
      },
      data: {
        roomId: room.id,
        chairId: availableChair.chairId,
        startTimeUtc: slot.startUtc,
        endTimeUtc: slot.endUtc,
      },
    });

    expect(secondCreateResponse.status()).toBe(409);
    const secondError = await secondCreateResponse.json();
    expect(secondError.message).toContain('already');

    await request.delete(`${API_BASE_URL}/api/study-area/bookings/${firstBooking.id}`, {
      headers: {
        Authorization: `Bearer ${student.accessToken}`,
      },
    });

    if (createdRoomId && adminToken) {
      await request.delete(`${API_BASE_URL}/api/admin/study-rooms/${createdRoomId}`, {
        headers: {
          Authorization: `Bearer ${adminToken}`,
        },
      });
    }
  });

  test('admin can confirm a pending booking and student sees confirmed status', async ({ request }) => {
    const adminToken = await loginAdmin(request);
    test.skip(
      !adminToken,
      'Admin login failed. Set PLAYWRIGHT_ADMIN_IDENTIFIER/PLAYWRIGHT_ADMIN_EMAIL and PLAYWRIGHT_ADMIN_PASSWORD for this test.'
    );

    const student = await registerAndLoginStudent(request, 'pw-study-admin-confirm');
    const { room, createdRoomId } = await getOrCreateStudyRoom(request, adminToken);
    test.skip(!room, 'No active study room with chairs available and admin room creation failed.');

    const slot = buildFutureSlotUtc(room, 60);
    test.skip(!slot, 'Could not build a valid future booking slot within the room availability window.');

    const availability = await getAvailabilityForSlot(request, room.id, slot);
    const availableChair = availability.chairs.find((chair) => chair.status === 'available');
    test.skip(!availableChair, 'No available chairs found for selected slot.');

    const createResponse = await request.post(`${API_BASE_URL}/api/study-area/bookings`, {
      headers: {
        Authorization: `Bearer ${student.accessToken}`,
      },
      data: {
        roomId: room.id,
        chairId: availableChair.chairId,
        startTimeUtc: slot.startUtc,
        endTimeUtc: slot.endUtc,
      },
    });

    expect(createResponse.ok()).toBeTruthy();
    const created = await createResponse.json();
    expect(created.status).toBe('pending');

    const confirmResponse = await request.patch(
      `${API_BASE_URL}/api/admin/study-area-bookings/${created.id}/status`,
      {
        headers: {
          Authorization: `Bearer ${adminToken}`,
        },
        data: {
          status: 'confirmed',
        },
      }
    );

    expect(confirmResponse.ok()).toBeTruthy();
    const confirmed = await confirmResponse.json();
    expect(confirmed.status).toBe('confirmed');

    const myBookingsResponse = await request.get(`${API_BASE_URL}/api/study-area/my-bookings`, {
      headers: {
        Authorization: `Bearer ${student.accessToken}`,
      },
    });

    expect(myBookingsResponse.ok()).toBeTruthy();
    const myBookings = await myBookingsResponse.json();
    const confirmedBooking = myBookings.find((item) => item.id === created.id);

    expect(confirmedBooking).toBeTruthy();
    expect(confirmedBooking.status).toBe('confirmed');

    const cancelResponse = await request.delete(`${API_BASE_URL}/api/study-area/bookings/${created.id}`, {
      headers: {
        Authorization: `Bearer ${student.accessToken}`,
      },
    });

    expect(cancelResponse.ok()).toBeTruthy();

    if (createdRoomId) {
      await request.delete(`${API_BASE_URL}/api/admin/study-rooms/${createdRoomId}`, {
        headers: {
          Authorization: `Bearer ${adminToken}`,
        },
      });
    }
  });
});
