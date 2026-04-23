const { test, expect } = require('@playwright/test');
const {
  API_BASE_URL,
  authHeaders,
  isApiReachable,
  loginAdmin,
  registerAndLoginStudent,
} = require('./helpers/api-helpers');

function makeRoomPayload() {
  return {
    name: `PW Study Room ${Date.now()}`,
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

async function createStudyRoom(request, adminToken) {
  const response = await request.post(`${API_BASE_URL}/api/admin/study-rooms`, {
    headers: authHeaders(adminToken),
    data: makeRoomPayload(),
  });

  expect(response.ok()).toBeTruthy();
  return response.json();
}

async function deleteStudyRoom(request, adminToken, roomId) {
  if (!roomId) {
    return;
  }

  await request.delete(`${API_BASE_URL}/api/admin/study-rooms/${roomId}`, {
    headers: authHeaders(adminToken),
  });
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

async function createBooking(request, studentToken, roomId, chairId, slot) {
  const response = await request.post(`${API_BASE_URL}/api/study-area/bookings`, {
    headers: authHeaders(studentToken),
    data: {
      roomId,
      chairId,
      startTimeUtc: slot.startUtc,
      endTimeUtc: slot.endUtc,
    },
  });

  return response;
}

test.describe('Study Area Booking and Admin Management API', () => {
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

  test('admin can create a study room and it appears in the public room list', async ({ request }) => {
    let roomId = null;

    try {
      const createdRoom = await createStudyRoom(request, admin.accessToken);
      roomId = createdRoom.id;

      expect(roomId).toBeTruthy();

      const roomsResponse = await request.get(`${API_BASE_URL}/api/study-area/rooms`);
      expect(roomsResponse.ok()).toBeTruthy();

      const rooms = await roomsResponse.json();
      const foundRoom = rooms.find((room) => room.id === roomId);

      expect(foundRoom).toBeTruthy();
      expect(foundRoom.chairs.length).toBeGreaterThan(0);
    } finally {
      await deleteStudyRoom(request, admin.accessToken, roomId);
    }
  });

  test('student can create and cancel a study seat booking', async ({ request }) => {
    const student = await registerAndLoginStudent(request, 'pw-study-book', {
      firstName: 'Study',
      lastName: 'Booker',
    });

    let roomId = null;

    try {
      const room = await createStudyRoom(request, admin.accessToken);
      roomId = room.id;

      const slot = buildFutureSlotUtc(room, 60);
      test.skip(!slot, 'Could not build a valid future booking slot within the room availability window.');

      const availability = await getAvailabilityForSlot(request, room.id, slot);
      const availableChair = availability.chairs.find((chair) => chair.status === 'available');
      test.skip(!availableChair, 'No available chairs found for selected slot.');

      const createResponse = await createBooking(request, student.accessToken, room.id, availableChair.chairId, slot);
      expect(createResponse.ok()).toBeTruthy();

      const created = await createResponse.json();
      expect(created.id).toBeTruthy();
      expect(created.status).toBe('pending');

      const myBookingsResponse = await request.get(`${API_BASE_URL}/api/study-area/my-bookings`, {
        headers: authHeaders(student.accessToken),
      });

      expect(myBookingsResponse.ok()).toBeTruthy();
      const myBookings = await myBookingsResponse.json();
      const createdBooking = myBookings.find((item) => item.id === created.id);
      expect(createdBooking).toBeTruthy();

      const cancelResponse = await request.delete(`${API_BASE_URL}/api/study-area/bookings/${created.id}`, {
        headers: authHeaders(student.accessToken),
      });

      expect(cancelResponse.ok()).toBeTruthy();
      const cancelled = await cancelResponse.json();
      expect(cancelled.status).toBe('cancelled');
    } finally {
      await deleteStudyRoom(request, admin.accessToken, roomId);
    }
  });

  test('student cannot create overlapping study seat bookings in same slot', async ({ request }) => {
    const student = await registerAndLoginStudent(request, 'pw-study-overlap', {
      firstName: 'Overlap',
      lastName: 'Student',
    });

    let roomId = null;

    try {
      const room = await createStudyRoom(request, admin.accessToken);
      roomId = room.id;

      const slot = buildFutureSlotUtc(room, 60);
      test.skip(!slot, 'Could not build a valid future booking slot within the room availability window.');

      const availability = await getAvailabilityForSlot(request, room.id, slot);
      const availableChair = availability.chairs.find((chair) => chair.status === 'available');
      test.skip(!availableChair, 'No available chairs found for selected slot.');

      const firstCreateResponse = await createBooking(
        request,
        student.accessToken,
        room.id,
        availableChair.chairId,
        slot
      );

      expect(firstCreateResponse.ok()).toBeTruthy();
      const firstBooking = await firstCreateResponse.json();

      const secondCreateResponse = await createBooking(
        request,
        student.accessToken,
        room.id,
        availableChair.chairId,
        slot
      );

      expect(secondCreateResponse.status()).toBe(409);
      const secondError = await secondCreateResponse.json();
      expect(secondError.message).toContain('already');

      await request.delete(`${API_BASE_URL}/api/study-area/bookings/${firstBooking.id}`, {
        headers: authHeaders(student.accessToken),
      });
    } finally {
      await deleteStudyRoom(request, admin.accessToken, roomId);
    }
  });

  test('admin can confirm a pending booking and student sees confirmed status', async ({ request }) => {
    const student = await registerAndLoginStudent(request, 'pw-study-confirm', {
      firstName: 'Confirm',
      lastName: 'Student',
    });

    let roomId = null;

    try {
      const room = await createStudyRoom(request, admin.accessToken);
      roomId = room.id;

      const slot = buildFutureSlotUtc(room, 60);
      test.skip(!slot, 'Could not build a valid future booking slot within the room availability window.');

      const availability = await getAvailabilityForSlot(request, room.id, slot);
      const availableChair = availability.chairs.find((chair) => chair.status === 'available');
      test.skip(!availableChair, 'No available chairs found for selected slot.');

      const createResponse = await createBooking(request, student.accessToken, room.id, availableChair.chairId, slot);
      expect(createResponse.ok()).toBeTruthy();

      const created = await createResponse.json();

      const confirmResponse = await request.patch(
        `${API_BASE_URL}/api/admin/study-area-bookings/${created.id}/status`,
        {
          headers: authHeaders(admin.accessToken),
          data: {
            status: 'confirmed',
          },
        }
      );

      expect(confirmResponse.ok()).toBeTruthy();

      const myBookingsResponse = await request.get(`${API_BASE_URL}/api/study-area/my-bookings`, {
        headers: authHeaders(student.accessToken),
      });

      expect(myBookingsResponse.ok()).toBeTruthy();
      const myBookings = await myBookingsResponse.json();
      const confirmedBooking = myBookings.find((item) => item.id === created.id);

      expect(confirmedBooking).toBeTruthy();
      expect(confirmedBooking.status).toBe('confirmed');

      await request.delete(`${API_BASE_URL}/api/study-area/bookings/${created.id}`, {
        headers: authHeaders(student.accessToken),
      });
    } finally {
      await deleteStudyRoom(request, admin.accessToken, roomId);
    }
  });

  test('report endpoint blocks reports until a confirmed booking is active, and admin report screens load', async ({
    request,
  }) => {
    const booker = await registerAndLoginStudent(request, 'pw-study-reported', {
      firstName: 'Booked',
      lastName: 'Student',
    });
    const reporter = await registerAndLoginStudent(request, 'pw-study-reporter', {
      firstName: 'Reporter',
      lastName: 'Student',
    });

    let roomId = null;

    try {
      const room = await createStudyRoom(request, admin.accessToken);
      roomId = room.id;

      const slot = buildFutureSlotUtc(room, 60);
      test.skip(!slot, 'Could not build a valid future booking slot within the room availability window.');

      const availability = await getAvailabilityForSlot(request, room.id, slot);
      const availableChair = availability.chairs.find((chair) => chair.status === 'available');
      test.skip(!availableChair, 'No available chairs found for selected slot.');

      const createResponse = await createBooking(request, booker.accessToken, room.id, availableChair.chairId, slot);
      expect(createResponse.ok()).toBeTruthy();
      const created = await createResponse.json();

      const confirmResponse = await request.patch(
        `${API_BASE_URL}/api/admin/study-area-bookings/${created.id}/status`,
        {
          headers: authHeaders(admin.accessToken),
          data: {
            status: 'confirmed',
          },
        }
      );
      expect(confirmResponse.ok()).toBeTruthy();

      const reportResponse = await request.post(
        `${API_BASE_URL}/api/study-area/bookings/${created.id}/reports`,
        {
          headers: authHeaders(reporter.accessToken),
          data: {
            reason: 'user-not-present',
          },
        }
      );

      expect(reportResponse.status()).toBe(409);
      const reportError = await reportResponse.json();
      expect(String(reportError.message || '')).toMatch(/currently active/i);

      const summaryResponse = await request.get(`${API_BASE_URL}/api/admin/study-area-bookings/summary`, {
        headers: authHeaders(admin.accessToken),
      });
      expect(summaryResponse.ok()).toBeTruthy();

      const summary = await summaryResponse.json();
      expect(summary).toHaveProperty('totalBookings');
      expect(summary).toHaveProperty('pendingReportsCount');

      const reportsResponse = await request.get(`${API_BASE_URL}/api/admin/study-area-bookings/reports`, {
        headers: authHeaders(admin.accessToken),
      });
      expect(reportsResponse.ok()).toBeTruthy();

      const reports = await reportsResponse.json();
      expect(Array.isArray(reports)).toBeTruthy();

      await request.delete(`${API_BASE_URL}/api/study-area/bookings/${created.id}`, {
        headers: authHeaders(booker.accessToken),
      });
    } finally {
      await deleteStudyRoom(request, admin.accessToken, roomId);
    }
  });
});
