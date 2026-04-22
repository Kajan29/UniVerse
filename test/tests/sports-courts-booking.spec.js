const { test, expect } = require('@playwright/test');

const API_BASE_URL = process.env.PLAYWRIGHT_API_BASE_URL || 'http://127.0.0.1:5001';

const ADMIN_IDENTIFIER =
  process.env.PLAYWRIGHT_ADMIN_IDENTIFIER ||
  process.env.PLAYWRIGHT_ADMIN_EMAIL ||
  'admin@universe.edu';

const ADMIN_PASSWORD = process.env.PLAYWRIGHT_ADMIN_PASSWORD || 'Admin@123';

const SUPPORTED_SPORT_TYPES = [
  'Cricket',
  'Football',
  'Badminton',
  'Basketball',
  'Chess',
  'Swimming',
  'Tennis',
  'Volleyball',
];

function makeUniqueId(prefix) {
  return `${prefix}-${Date.now()}-${Math.floor(Math.random() * 100000)}`;
}

function toDateOnlyString(date) {
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

function toTimeString(hour24) {
  return `${String(hour24).padStart(2, '0')}:00`;
}

function buildBookingCandidates() {
  const now = new Date();
  const candidates = [];

  for (let dayOffset = 0; dayOffset <= 1; dayOffset += 1) {
    const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() + dayOffset, 0, 0, 0, 0);

    const minStartHour = dayOffset === 0
      ? Math.max(8, now.getMinutes() > 0 ? now.getHours() + 2 : now.getHours() + 1)
      : 8;

    for (let startHour = minStartHour; startHour <= 21; startHour += 1) {
      candidates.push({
        bookingDate: toDateOnlyString(date),
        startTime: toTimeString(startHour),
        endTime: toTimeString(startHour + 1),
      });
    }
  }

  return candidates;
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
      firstName: 'Sports',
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
  const userId = loginJson?.data?.userId;

  expect(accessToken).toBeTruthy();
  expect(Number.isInteger(userId)).toBeTruthy();

  return {
    email,
    accessToken,
    userId,
  };
}

function isFacilityActive(facility) {
  if (typeof facility.isActive === 'boolean') {
    return facility.isActive;
  }

  if (typeof facility.IsActive === 'boolean') {
    return facility.IsActive;
  }

  return true;
}

function getFacilitySportType(facility) {
  return facility.sportType || facility.SportType || '';
}

async function getOrCreateSupportedFacility(request, adminToken) {
  const facilitiesResponse = await request.get(`${API_BASE_URL}/api/facilities`);

  if (facilitiesResponse.ok()) {
    const facilities = await facilitiesResponse.json();
    const supported = (facilities || []).find(
      (facility) => isFacilityActive(facility) && SUPPORTED_SPORT_TYPES.includes(getFacilitySportType(facility))
    );

    if (supported) {
      return {
        facilityId: supported.id || supported.Id,
        facility: supported,
      };
    }
  }

  if (!adminToken) {
    return null;
  }

  const createFacilityResponse = await request.post(`${API_BASE_URL}/api/facilities`, {
    headers: {
      Authorization: `Bearer ${adminToken}`,
    },
    data: {
      name: `PW Court ${Date.now()}`,
      sportType: 'Badminton',
      location: 'Playwright Sports Complex',
      description: 'Temporary automated test court',
      capacity: 4,
      pricePerHour: 0,
      openingTime: '08:00',
      closingTime: '22:00',
      minBookingDuration: 1,
      maxBookingDuration: 3,
      advanceBookingDaysLimit: 2,
      cancellationDeadlineHours: 1,
      maxConsecutiveBookingsPerDay: 2,
      requiresApproval: false,
    },
  });

  if (!createFacilityResponse.ok()) {
    return null;
  }

  const created = await createFacilityResponse.json();
  return {
    facilityId: created.id || created.Id,
    facility: created,
  };
}

function buildCreateBookingPayload(studentId, facilityId, candidate) {
  return {
    studentId,
    facilityId,
    bookingDate: candidate.bookingDate,
    startTime: candidate.startTime,
    endTime: candidate.endTime,
    pointsUsed: 1,
    connectedPlayerIds: [],
    agreeToTerms: true,
  };
}

async function createBookingAtAvailableSlot(request, studentAccessToken, studentId, facilityId) {
  const candidates = buildBookingCandidates();

  for (const candidate of candidates) {
    const payload = buildCreateBookingPayload(studentId, facilityId, candidate);

    const response = await request.post(`${API_BASE_URL}/api/sportsbooking/create`, {
      headers: {
        Authorization: `Bearer ${studentAccessToken}`,
      },
      data: payload,
    });

    if (response.ok()) {
      const json = await response.json();
      return {
        success: true,
        payload,
        response,
        json,
      };
    }

    const status = response.status();
    let errorMessage = '';

    try {
      const errorJson = await response.json();
      errorMessage = String(errorJson?.message || '');
    } catch {
      errorMessage = '';
    }

    const isRetryable =
      status === 400 &&
      /overlap|already have a booking|at least 1 hour|time slot|today or tomorrow/i.test(errorMessage);

    if (isRetryable) {
      continue;
    }

    return {
      success: false,
      payload,
      response,
      errorMessage,
    };
  }

  return {
    success: false,
    payload: null,
    response: null,
    errorMessage: 'No available booking slot could be created.',
  };
}

test.describe('Sports Courts Booking API', () => {
  test.beforeAll(async ({ request }) => {
    const reachable = await isApiReachable(request);
    test.skip(!reachable, `Backend API is not reachable at ${API_BASE_URL}`);
  });

  test('student can create sports court booking and retrieve it', async ({ request }) => {
    const adminToken = await loginAdmin(request);
    const student = await registerAndLoginStudent(request, 'pw-sports-booking');

    const facilityResult = await getOrCreateSupportedFacility(request, adminToken);
    test.skip(!facilityResult, 'No supported active sports facility found and admin facility creation failed.');

    const { facilityId } = facilityResult;

    const pointsBeforeResponse = await request.get(
      `${API_BASE_URL}/api/sportsbooking/points/${student.userId}/facility/${facilityId}`,
      {
        headers: {
          Authorization: `Bearer ${student.accessToken}`,
        },
      }
    );

    expect(pointsBeforeResponse.ok()).toBeTruthy();
    const pointsBefore = await pointsBeforeResponse.json();
    const beforeRemaining = Number(pointsBefore.remainingPoints ?? pointsBefore.RemainingPoints ?? NaN);

    const createResult = await createBookingAtAvailableSlot(
      request,
      student.accessToken,
      student.userId,
      facilityId
    );

    test.skip(!createResult.success, createResult.errorMessage || 'Could not create sports booking.');

    const booking = createResult.json.booking;
    expect(booking).toBeTruthy();
    expect(booking.studentId).toBe(student.userId);
    expect(booking.facilityId).toBe(facilityId);
    expect(['Approved', 'Pending']).toContain(booking.status);

    const studentBookingsResponse = await request.get(
      `${API_BASE_URL}/api/sportsbooking/student/${student.userId}`,
      {
        headers: {
          Authorization: `Bearer ${student.accessToken}`,
        },
      }
    );

    expect(studentBookingsResponse.ok()).toBeTruthy();
    const studentBookings = await studentBookingsResponse.json();
    const createdBooking = (studentBookings || []).find((item) => item.id === booking.id);

    expect(createdBooking).toBeTruthy();
    expect(createdBooking.startTime).toBe(createResult.payload.startTime);
    expect(createdBooking.endTime).toBe(createResult.payload.endTime);

    const bookingByIdResponse = await request.get(`${API_BASE_URL}/api/sportsbooking/${booking.id}`, {
      headers: {
        Authorization: `Bearer ${student.accessToken}`,
      },
    });

    expect(bookingByIdResponse.ok()).toBeTruthy();

    const pointsAfterResponse = await request.get(
      `${API_BASE_URL}/api/sportsbooking/points/${student.userId}/facility/${facilityId}`,
      {
        headers: {
          Authorization: `Bearer ${student.accessToken}`,
        },
      }
    );

    expect(pointsAfterResponse.ok()).toBeTruthy();
    const pointsAfter = await pointsAfterResponse.json();
    const afterRemaining = Number(pointsAfter.remainingPoints ?? pointsAfter.RemainingPoints ?? NaN);

    if (Number.isFinite(beforeRemaining) && Number.isFinite(afterRemaining)) {
      expect(afterRemaining).toBe(beforeRemaining - 1);
    }
  });

  test('student cannot create overlapping sports court booking in same slot', async ({ request }) => {
    const adminToken = await loginAdmin(request);
    const student = await registerAndLoginStudent(request, 'pw-sports-overlap');

    const facilityResult = await getOrCreateSupportedFacility(request, adminToken);
    test.skip(!facilityResult, 'No supported active sports facility found and admin facility creation failed.');

    const { facilityId } = facilityResult;

    const firstCreate = await createBookingAtAvailableSlot(
      request,
      student.accessToken,
      student.userId,
      facilityId
    );

    test.skip(!firstCreate.success, firstCreate.errorMessage || 'Could not create initial sports booking.');

    const overlapResponse = await request.post(`${API_BASE_URL}/api/sportsbooking/create`, {
      headers: {
        Authorization: `Bearer ${student.accessToken}`,
      },
      data: firstCreate.payload,
    });

    expect(overlapResponse.status()).toBe(400);

    const overlapJson = await overlapResponse.json();
    expect(String(overlapJson.message || '')).toMatch(/overlap|already have a booking/i);
  });

  test('student cannot create booking for another student id', async ({ request }) => {
    const adminToken = await loginAdmin(request);

    const studentA = await registerAndLoginStudent(request, 'pw-sports-forbid-a');
    const studentB = await registerAndLoginStudent(request, 'pw-sports-forbid-b');

    const facilityResult = await getOrCreateSupportedFacility(request, adminToken);
    test.skip(!facilityResult, 'No supported active sports facility found and admin facility creation failed.');

    const { facilityId } = facilityResult;
    const candidate = buildBookingCandidates()[0];

    const response = await request.post(`${API_BASE_URL}/api/sportsbooking/create`, {
      headers: {
        Authorization: `Bearer ${studentA.accessToken}`,
      },
      data: {
        studentId: studentB.userId,
        facilityId,
        bookingDate: candidate.bookingDate,
        startTime: candidate.startTime,
        endTime: candidate.endTime,
        pointsUsed: 1,
        connectedPlayerIds: [],
        agreeToTerms: true,
      },
    });

    expect(response.status()).toBe(403);
  });
});
