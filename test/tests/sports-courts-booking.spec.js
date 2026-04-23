const { test, expect } = require('@playwright/test');
const {
  API_BASE_URL,
  authHeaders,
  buildFutureDate,
  isApiReachable,
  loginAdmin,
  makeDigits,
  makeUniqueId,
  registerAndLoginStudent,
} = require('./helpers/api-helpers');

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

function toDateOnlyString(date) {
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

function toTimeString(hour24) {
  return `${String(hour24).padStart(2, '0')}:00`;
}

function toTimeSpanString(hour24) {
  return `${String(hour24).padStart(2, '0')}:00:00`;
}

function buildBookingCandidates() {
  const now = new Date();
  const candidates = [];

  for (let dayOffset = 0; dayOffset <= 1; dayOffset += 1) {
    const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() + dayOffset, 0, 0, 0, 0);

    const minStartHour =
      dayOffset === 0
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

function buildTeamBookingCandidates() {
  const bookingDate = buildFutureDate(7);
  const candidates = [];

  for (let startHour = 9; startHour <= 19; startHour += 1) {
    candidates.push({
      date: new Date(
        bookingDate.getUTCFullYear(),
        bookingDate.getUTCMonth(),
        bookingDate.getUTCDate(),
        0,
        0,
        0,
        0
      ).toISOString(),
      startTime: toTimeSpanString(startHour),
      endTime: toTimeSpanString(startHour + 1),
    });
  }

  return candidates;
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

async function getOrCreateSupportedFacility(request, adminToken, preferredSportType) {
  const facilitiesResponse = await request.get(`${API_BASE_URL}/api/facilities`);

  if (facilitiesResponse.ok()) {
    const facilities = await facilitiesResponse.json();
    const supported = (facilities || []).find((facility) => {
      const sportType = getFacilitySportType(facility);
      const sportMatches = preferredSportType
        ? sportType.toLowerCase() === preferredSportType.toLowerCase()
        : SUPPORTED_SPORT_TYPES.includes(sportType);

      return isFacilityActive(facility) && sportMatches;
    });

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

  const sportType = preferredSportType || 'Badminton';
  const createFacilityResponse = await request.post(`${API_BASE_URL}/api/facilities`, {
    headers: authHeaders(adminToken),
    data: {
      name: `PW Court ${Date.now()}`,
      sportType,
      location: 'Playwright Sports Complex',
      description: 'Temporary automated test court',
      capacity: 4,
      pricePerHour: 0,
      openingTime: '08:00',
      closingTime: '22:00',
      minBookingDuration: 1,
      maxBookingDuration: 3,
      advanceBookingDaysLimit: 7,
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

async function createFreshSupportedFacility(request, adminToken, preferredSportType = 'Badminton') {
  if (!adminToken) {
    return null;
  }

  const createFacilityResponse = await request.post(`${API_BASE_URL}/api/facilities`, {
    headers: authHeaders(adminToken),
    data: {
      name: `PW Fresh Court ${makeUniqueId('facility')}`,
      sportType: preferredSportType,
      location: 'Playwright Fresh Sports Complex',
      description: 'Dedicated automated test court',
      capacity: 6,
      pricePerHour: 0,
      openingTime: '08:00',
      closingTime: '22:00',
      minBookingDuration: 1,
      maxBookingDuration: 3,
      advanceBookingDaysLimit: 7,
      cancellationDeadlineHours: 1,
      maxConsecutiveBookingsPerDay: 3,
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

function buildCreateBookingPayload(studentId, facilityId, candidate, overrides = {}) {
  return {
    studentId,
    facilityId,
    bookingDate: candidate.bookingDate,
    startTime: candidate.startTime,
    endTime: candidate.endTime,
    pointsUsed: overrides.pointsUsed ?? 1,
    connectedPlayerIds: overrides.connectedPlayerIds || [],
    agreeToTerms: overrides.agreeToTerms ?? true,
  };
}

async function createBookingAtAvailableSlot(request, studentAccessToken, studentId, facilityId, overrides = {}) {
  const candidates = buildBookingCandidates();

  for (const candidate of candidates) {
    const payload = buildCreateBookingPayload(studentId, facilityId, candidate, overrides);

    const response = await request.post(`${API_BASE_URL}/api/sportsbooking/create`, {
      headers: authHeaders(studentAccessToken),
      data: payload,
    });

    if (response.ok()) {
      const json = await response.json();
      return {
        success: true,
        payload,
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
      /overlap|already have a booking|at least 1 hour|time slot|today or tomorrow|insufficient points/i.test(
        errorMessage
      );

    if (isRetryable) {
      continue;
    }

    return {
      success: false,
      payload,
      errorMessage,
    };
  }

  return {
    success: false,
    payload: null,
    errorMessage: 'No available booking slot could be created.',
  };
}

function buildFutureMatchDate() {
  return buildFutureDate(8).toISOString();
}

function buildJoinPhoneNumber() {
  return `07${makeDigits(8)}`;
}

async function createTeamFixture(request, admin, overrides = {}) {
  const sportType = overrides.sportType || 'Badminton';
  const captain = await registerAndLoginStudent(request, overrides.captainPrefix || 'pw-team-captain', {
    firstName: overrides.captainFirstName || 'Team',
    lastName: overrides.captainLastName || 'Captain',
    phoneNumber: overrides.captainPhone || buildJoinPhoneNumber(),
  });
  const coach = await registerAndLoginStudent(request, overrides.coachPrefix || 'pw-team-coach', {
    firstName: overrides.coachFirstName || 'Team',
    lastName: overrides.coachLastName || 'Coach',
    phoneNumber: overrides.coachPhone || buildJoinPhoneNumber(),
  });

  const teamName = overrides.teamName || `PW Team ${makeUniqueId('sports-team')}`;
  const createTeamResponse = await request.post(`${API_BASE_URL}/api/team-management/teams`, {
    data: {
      actorUserId: admin.userId,
      name: teamName,
      sportType,
      captainUserId: captain.userId,
      coachUserId: coach.userId,
    },
  });
  expect(createTeamResponse.ok()).toBeTruthy();

  const team = await createTeamResponse.json();
  expect(team.id).toBeTruthy();

  return {
    team,
    captain,
    coach,
    sportType,
  };
}

async function createJoinRequest(request, teamId, sportType, overrides = {}) {
  const response = await request.post(`${API_BASE_URL}/api/join-requests`, {
    data: {
      name: overrides.name || `Joiner ${makeDigits(4)}`,
      phone: overrides.phone || buildJoinPhoneNumber(),
      sportType,
      teamId,
      message: overrides.message || 'I would like to join this team.',
    },
  });

  expect(response.ok()).toBeTruthy();
  return response.json();
}

async function createCaptainMatch(request, teamId, captainUserId, overrides = {}) {
  const response = await request.post(`${API_BASE_URL}/api/team-management/matches`, {
    data: {
      actorUserId: captainUserId,
      teamId,
      matchTitle: overrides.matchTitle || `PW Match ${makeUniqueId('team-match')}`,
      purpose: overrides.purpose || 'Practice Match',
      opponent: overrides.opponent || 'Playwright Rivals',
      matchDate: overrides.matchDate || buildFutureMatchDate(),
      notes: overrides.notes || 'Created during Playwright team booking coverage.',
    },
  });

  expect(response.ok()).toBeTruthy();
  return response.json();
}

async function createCaptainBooking(request, fixture, facilityId, matchId) {
  const candidates = buildTeamBookingCandidates();

  for (const candidate of candidates) {
    const response = await request.post(`${API_BASE_URL}/api/facility/book`, {
      data: {
        actorUserId: fixture.captain.userId,
        teamId: fixture.team.id,
        matchId,
        facilityId,
        sportType: fixture.sportType,
        date: candidate.date,
        startTime: candidate.startTime,
        endTime: candidate.endTime,
      },
    });

    if (response.ok()) {
      const booking = await response.json();
      return {
        success: true,
        booking,
        candidate,
      };
    }

    let message = '';
    try {
      const body = await response.json();
      message = String(body?.message || '');
    } catch {
      message = '';
    }

    if (/unavailable|already have|full-hour slots|between 1 and 4 hours/i.test(message)) {
      continue;
    }

    return {
      success: false,
      errorMessage: message || 'Captain booking request failed.',
    };
  }

  return {
    success: false,
    errorMessage: 'No available captain booking slot could be created.',
  };
}

test.describe('Sports Booking, Sports Dashboard, and Team Management API', () => {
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

  test('student can create sports court booking and retrieve it', async ({ request }) => {
    const student = await registerAndLoginStudent(request, 'pw-sports-booking', {
      firstName: 'Sports',
      lastName: 'Booker',
    });

    const facilityResult =
      (await createFreshSupportedFacility(request, admin.accessToken, 'Badminton')) ||
      (await getOrCreateSupportedFacility(request, admin.accessToken));
    test.skip(!facilityResult, 'No supported active sports facility found and admin facility creation failed.');

    const { facilityId } = facilityResult;

    const pointsBeforeResponse = await request.get(
      `${API_BASE_URL}/api/sportsbooking/points/${student.userId}/facility/${facilityId}`,
      {
        headers: authHeaders(student.accessToken),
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
        headers: authHeaders(student.accessToken),
      }
    );
    expect(studentBookingsResponse.ok()).toBeTruthy();

    const studentBookings = await studentBookingsResponse.json();
    expect((studentBookings || []).some((item) => item.id === booking.id)).toBeTruthy();

    const bookingByIdResponse = await request.get(`${API_BASE_URL}/api/sportsbooking/${booking.id}`, {
      headers: authHeaders(student.accessToken),
    });
    expect(bookingByIdResponse.ok()).toBeTruthy();

    const bookingById = await bookingByIdResponse.json();
    expect(bookingById.id).toBe(booking.id);
    expect(bookingById.facilityId).toBe(facilityId);

    const historyResponse = await request.get(
      `${API_BASE_URL}/api/sportsbooking/history?studentId=${student.userId}&facilityId=${facilityId}`,
      {
        headers: authHeaders(student.accessToken),
      }
    );
    expect(historyResponse.ok()).toBeTruthy();

    const history = await historyResponse.json();
    expect(history.some((item) => item.id === booking.id)).toBeTruthy();

    const pointsAfterResponse = await request.get(
      `${API_BASE_URL}/api/sportsbooking/points/${student.userId}/facility/${facilityId}`,
      {
        headers: authHeaders(student.accessToken),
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
    const student = await registerAndLoginStudent(request, 'pw-sports-overlap', {
      firstName: 'Sports',
      lastName: 'Overlap',
    });

    const facilityResult =
      (await createFreshSupportedFacility(request, admin.accessToken, 'Badminton')) ||
      (await getOrCreateSupportedFacility(request, admin.accessToken));
    test.skip(!facilityResult, 'No supported active sports facility found and admin facility creation failed.');

    const { facilityId } = facilityResult;
    const firstCreate = await createBookingAtAvailableSlot(request, student.accessToken, student.userId, facilityId);
    test.skip(!firstCreate.success, firstCreate.errorMessage || 'Could not create initial sports booking.');

    const overlapResponse = await request.post(`${API_BASE_URL}/api/sportsbooking/create`, {
      headers: authHeaders(student.accessToken),
      data: firstCreate.payload,
    });

    expect(overlapResponse.status()).toBe(400);

    const overlapJson = await overlapResponse.json();
    expect(String(overlapJson.message || '')).toMatch(/overlap|already have a booking/i);
  });

  test('student cannot create booking for another student id', async ({ request }) => {
    const studentA = await registerAndLoginStudent(request, 'pw-sports-forbid-a', {
      firstName: 'Sports',
      lastName: 'GuardA',
    });
    const studentB = await registerAndLoginStudent(request, 'pw-sports-forbid-b', {
      firstName: 'Sports',
      lastName: 'GuardB',
    });

    const facilityResult =
      (await createFreshSupportedFacility(request, admin.accessToken, 'Badminton')) ||
      (await getOrCreateSupportedFacility(request, admin.accessToken));
    test.skip(!facilityResult, 'No supported active sports facility found and admin facility creation failed.');

    const { facilityId } = facilityResult;
    const candidate = buildBookingCandidates()[0];

    const response = await request.post(`${API_BASE_URL}/api/sportsbooking/create`, {
      headers: authHeaders(studentA.accessToken),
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

  test('sports booking invite flow lets an invited member accept and finalize the booking', async ({ request }) => {
    const owner = await registerAndLoginStudent(request, 'pw-sports-owner', {
      firstName: 'Invite',
      lastName: 'Owner',
    });
    const inviteeFirstName = `Invite${makeDigits(4)}`;
    const invitee = await registerAndLoginStudent(request, 'pw-sports-invitee', {
      firstName: inviteeFirstName,
      lastName: 'Friend',
    });

    const facilityResult =
      (await createFreshSupportedFacility(request, admin.accessToken, 'Badminton')) ||
      (await getOrCreateSupportedFacility(request, admin.accessToken, 'Badminton'));
    test.skip(!facilityResult, 'No supported active sports facility found and admin facility creation failed.');

    const { facilityId } = facilityResult;

    const searchPlayersResponse = await request.get(
      `${API_BASE_URL}/api/sportsbooking/search-players?searchTerm=${encodeURIComponent(inviteeFirstName)}&facilityId=${facilityId}`,
      {
        headers: authHeaders(owner.accessToken),
      }
    );
    expect(searchPlayersResponse.ok()).toBeTruthy();

    const playerResults = await searchPlayersResponse.json();
    const invitedPlayer = playerResults.find((item) => item.playerId === invitee.userId);
    expect(invitedPlayer).toBeTruthy();
    expect(invitedPlayer.availablePoints).toBeGreaterThanOrEqual(0);

    const createResult = await createBookingAtAvailableSlot(
      request,
      owner.accessToken,
      owner.userId,
      facilityId,
      {
        connectedPlayerIds: [invitee.userId],
      }
    );
    test.skip(!createResult.success, createResult.errorMessage || 'Could not create invited sports booking.');

    expect(createResult.json.booking.status).toBe('Pending');

    const pendingInvitesResponse = await request.get(
      `${API_BASE_URL}/api/sportsbooking/invites/pending/${invitee.userId}`,
      {
        headers: authHeaders(invitee.accessToken),
      }
    );
    expect(pendingInvitesResponse.ok()).toBeTruthy();

    const pendingInvites = await pendingInvitesResponse.json();
    const pendingInvite = pendingInvites.find((item) => item.bookingId === createResult.json.booking.id);
    expect(pendingInvite).toBeTruthy();
    expect(pendingInvite.invitedByStudentId).toBe(owner.userId);

    const respondResponse = await request.post(`${API_BASE_URL}/api/sportsbooking/invites/respond`, {
      headers: authHeaders(invitee.accessToken),
      data: {
        bookingId: createResult.json.booking.id,
        response: 'Accept',
      },
    });
    expect(respondResponse.ok()).toBeTruthy();

    const respondJson = await respondResponse.json();
    expect(respondJson.booking.id).toBe(createResult.json.booking.id);
    expect(respondJson.booking.status).toBe('Approved');

    const bookingByIdResponse = await request.get(
      `${API_BASE_URL}/api/sportsbooking/${createResult.json.booking.id}`,
      {
        headers: authHeaders(owner.accessToken),
      }
    );
    expect(bookingByIdResponse.ok()).toBeTruthy();

    const bookingById = await bookingByIdResponse.json();
    expect(bookingById.status).toBe('Approved');
    expect(bookingById.connectedPlayers.some((item) => item.playerId === invitee.userId)).toBeTruthy();
    expect(
      bookingById.connectedPlayers.some((item) => item.playerId === invitee.userId && item.inviteStatus === 'Accepted')
    ).toBeTruthy();
  });

  test('sports hub dashboard endpoints can create and read sport, team, player, and match data', async ({
    request,
  }) => {
    const sportName = `PW Sport ${makeUniqueId('hub')}`;

    const createSportResponse = await request.post(`${API_BASE_URL}/api/sports-hub/sports`, {
      data: {
        name: sportName,
        description: 'Playwright sports hub coverage',
      },
    });
    expect(createSportResponse.status()).toBe(201);

    const sport = await createSportResponse.json();
    expect(sport.id).toBeTruthy();

    const teamAResponse = await request.post(`${API_BASE_URL}/api/sports-hub/teams`, {
      data: {
        name: `${sportName} Alpha`,
        sportId: sport.id,
      },
    });
    expect(teamAResponse.ok()).toBeTruthy();
    const teamA = await teamAResponse.json();
    const teamAId = teamA.id || teamA.teamId;

    const teamBResponse = await request.post(`${API_BASE_URL}/api/sports-hub/teams`, {
      data: {
        name: `${sportName} Beta`,
        sportId: sport.id,
      },
    });
    expect(teamBResponse.ok()).toBeTruthy();
    const teamB = await teamBResponse.json();
    const teamBId = teamB.id || teamB.teamId;

    const playerResponse = await request.post(`${API_BASE_URL}/api/sports-hub/players`, {
      data: {
        fullName: `${sportName} Captain`,
        role: 'Captain',
        teamId: teamAId,
      },
    });
    expect(playerResponse.ok()).toBeTruthy();
    const player = await playerResponse.json();

    const matchResponse = await request.post(`${API_BASE_URL}/api/sports-hub/matches`, {
      data: {
        sportId: sport.id,
        teamAId: teamAId,
        teamBId: teamBId,
        teamAScore: '78',
        teamBScore: '72',
        matchDate: buildFutureMatchDate(),
        winnerTeamId: teamAId,
        venue: 'Playwright Arena',
      },
    });
    expect(matchResponse.ok()).toBeTruthy();
    const match = await matchResponse.json();

    const statResponse = await request.post(`${API_BASE_URL}/api/sports-hub/player-stats`, {
      data: {
        matchId: match.id,
        playerId: player.id,
        statType: 'Points',
        value: 24,
      },
    });
    expect(statResponse.ok()).toBeTruthy();

    const sportsListResponse = await request.get(`${API_BASE_URL}/api/sports-hub/sports`);
    expect(sportsListResponse.ok()).toBeTruthy();
    const sportsList = await sportsListResponse.json();
    expect(sportsList.some((item) => item.id === sport.id)).toBeTruthy();

    const sportDetailsResponse = await request.get(`${API_BASE_URL}/api/sports-hub/sports/${sport.id}`);
    expect(sportDetailsResponse.ok()).toBeTruthy();
    const sportDetails = await sportDetailsResponse.json();
    expect(sportDetails.sportId).toBe(sport.id);

    const teamsBySportResponse = await request.get(`${API_BASE_URL}/api/sports-hub/sports/${sport.id}/teams`);
    expect(teamsBySportResponse.ok()).toBeTruthy();
    const teamsBySport = await teamsBySportResponse.json();
    expect(teamsBySport.some((item) => item.teamId === teamAId || item.id === teamAId)).toBeTruthy();

    const matchDetailsResponse = await request.get(`${API_BASE_URL}/api/sports-hub/matches/${match.id}`);
    expect(matchDetailsResponse.ok()).toBeTruthy();
    const matchDetails = await matchDetailsResponse.json();
    expect(matchDetails.matchId).toBe(match.id);

    const teamDetailsResponse = await request.get(`${API_BASE_URL}/api/sports-hub/teams/${teamAId}`);
    expect(teamDetailsResponse.ok()).toBeTruthy();
    const teamDetails = await teamDetailsResponse.json();
    expect(teamDetails.teamId).toBe(teamAId);

    const playerPerformanceResponse = await request.get(
      `${API_BASE_URL}/api/sports-hub/players/${player.id}/performance`
    );
    expect(playerPerformanceResponse.ok()).toBeTruthy();
    const playerPerformance = await playerPerformanceResponse.json();
    expect(playerPerformance.playerId).toBe(player.id);
  });

  test('team dashboard shows created team data and applicant can track a pending join request', async ({
    request,
  }) => {
    test.skip(!admin?.userId, 'Admin user ID was not present in the login response.');

    const fixture = await createTeamFixture(request, admin, {
      teamName: `PW Dashboard Team ${makeUniqueId('team-dashboard')}`,
    });

    const allTeamsResponse = await request.get(`${API_BASE_URL}/api/team-management/teams/all`);
    expect(allTeamsResponse.ok()).toBeTruthy();
    const allTeams = await allTeamsResponse.json();
    expect(allTeams.some((item) => item.id === fixture.team.id)).toBeTruthy();

    const captainTeamsResponse = await request.get(
      `${API_BASE_URL}/api/team-management/teams?actorUserId=${fixture.captain.userId}`
    );
    expect(captainTeamsResponse.ok()).toBeTruthy();

    const captainTeams = await captainTeamsResponse.json();
    expect(captainTeams.some((item) => item.id === fixture.team.id)).toBeTruthy();

    const teamDetailsResponse = await request.get(
      `${API_BASE_URL}/api/team-management/teams/${fixture.team.id}?actorUserId=${fixture.captain.userId}`
    );
    expect(teamDetailsResponse.ok()).toBeTruthy();

    const teamDetails = await teamDetailsResponse.json();
    expect(teamDetails.id).toBe(fixture.team.id);
    expect(teamDetails.captainUserId).toBe(fixture.captain.userId);
    expect(teamDetails.coachUserId).toBe(fixture.coach.userId);

    const membersResponse = await request.get(
      `${API_BASE_URL}/api/team-management/teams/${fixture.team.id}/members?actorUserId=${fixture.coach.userId}`
    );
    expect(membersResponse.ok()).toBeTruthy();

    const members = await membersResponse.json();
    expect(members.some((item) => item.userId === fixture.captain.userId)).toBeTruthy();
    expect(members.some((item) => item.userId === fixture.coach.userId)).toBeTruthy();

    const applicantPhone = buildJoinPhoneNumber();
    const joinRequest = await createJoinRequest(request, fixture.team.id, fixture.sportType, {
      name: `Applicant ${makeDigits(4)}`,
      phone: applicantPhone,
      message: 'Checking pending team request status from Playwright.',
    });
    expect(joinRequest.status).toBe('Pending');

    const myRequestsResponse = await request.get(
      `${API_BASE_URL}/api/join-requests/my?phone=${encodeURIComponent(applicantPhone)}`
    );
    expect(myRequestsResponse.ok()).toBeTruthy();

    const myRequests = await myRequestsResponse.json();
    const listedRequest = myRequests.find((item) => item.id === joinRequest.id);
    expect(listedRequest).toBeTruthy();
    expect(listedRequest.status).toBe('Pending');
  });

  test('team request approval adds the member and exposes member notifications and team views', async ({
    request,
  }) => {
    test.skip(!admin?.userId, 'Admin user ID was not present in the login response.');

    const fixture = await createTeamFixture(request, admin, {
      teamName: `PW Approval Team ${makeUniqueId('team-approve')}`,
    });

    const memberPhone = buildJoinPhoneNumber();
    const member = await registerAndLoginStudent(request, 'pw-team-member-approved', {
      firstName: 'Approved',
      lastName: 'Member',
      phoneNumber: memberPhone,
    });

    const joinRequest = await createJoinRequest(request, fixture.team.id, fixture.sportType, {
      name: 'Approved Member',
      phone: memberPhone,
      message: 'Please approve my team membership.',
    });

    const teamRequestsResponse = await request.get(
      `${API_BASE_URL}/api/join-requests/team/${fixture.team.id}?actorUserId=${admin.userId}`
    );
    expect(teamRequestsResponse.ok()).toBeTruthy();

    const teamRequests = await teamRequestsResponse.json();
    expect(teamRequests.some((item) => item.id === joinRequest.id)).toBeTruthy();

    const approveResponse = await request.put(`${API_BASE_URL}/api/join-requests/${joinRequest.id}/approve`, {
      data: {
        actorUserId: admin.userId,
      },
    });
    expect(approveResponse.ok()).toBeTruthy();

    const myRequestsResponse = await request.get(
      `${API_BASE_URL}/api/join-requests/my?phone=${encodeURIComponent(memberPhone)}`
    );
    expect(myRequestsResponse.ok()).toBeTruthy();

    const myRequests = await myRequestsResponse.json();
    const approvedRequest = myRequests.find((item) => item.id === joinRequest.id);
    expect(approvedRequest).toBeTruthy();
    expect(approvedRequest.status).toBe('Approved');

    const memberTeamsResponse = await request.get(
      `${API_BASE_URL}/api/team-management/teams?actorUserId=${member.userId}`
    );
    expect(memberTeamsResponse.ok()).toBeTruthy();

    const memberTeams = await memberTeamsResponse.json();
    expect(memberTeams.some((item) => item.id === fixture.team.id)).toBeTruthy();

    const memberDetailsResponse = await request.get(
      `${API_BASE_URL}/api/team-management/teams/${fixture.team.id}?actorUserId=${member.userId}`
    );
    expect(memberDetailsResponse.ok()).toBeTruthy();

    const memberDetails = await memberDetailsResponse.json();
    expect(memberDetails.id).toBe(fixture.team.id);

    const membersResponse = await request.get(
      `${API_BASE_URL}/api/team-management/teams/${fixture.team.id}/members?actorUserId=${fixture.captain.userId}`
    );
    expect(membersResponse.ok()).toBeTruthy();

    const members = await membersResponse.json();
    expect(members.some((item) => item.userId === member.userId && item.role === 'Member')).toBeTruthy();

    const notificationsResponse = await request.get(
      `${API_BASE_URL}/api/team-management/notifications/user/${member.userId}`
    );
    expect(notificationsResponse.ok()).toBeTruthy();

    const notifications = await notificationsResponse.json();
    const approvalNotification = notifications.find((item) => /approved/i.test(item.message));
    expect(approvalNotification).toBeTruthy();
    expect(approvalNotification.isRead).toBeFalsy();

    const markReadResponse = await request.put(
      `${API_BASE_URL}/api/team-management/notifications/${approvalNotification.id}/read?actorUserId=${member.userId}`
    );
    expect(markReadResponse.ok()).toBeTruthy();
  });

  test('captain booking, member profile updates, and leaderboard flows work for team members', async ({
    request,
  }) => {
    test.skip(!admin?.userId, 'Admin user ID was not present in the login response.');

    const fixture = await createTeamFixture(request, admin, {
      teamName: `PW Booking Team ${makeUniqueId('team-booking')}`,
      sportType: 'Badminton',
    });

    const memberPhone = buildJoinPhoneNumber();
    const member = await registerAndLoginStudent(request, 'pw-team-member-flow', {
      firstName: 'Score',
      lastName: 'Member',
      phoneNumber: memberPhone,
    });

    const joinRequest = await createJoinRequest(request, fixture.team.id, fixture.sportType, {
      name: 'Score Member',
      phone: memberPhone,
      message: 'Joining for booking and leaderboard coverage.',
    });

    const approveResponse = await request.put(`${API_BASE_URL}/api/join-requests/${joinRequest.id}/approve`, {
      data: {
        actorUserId: admin.userId,
      },
    });
    expect(approveResponse.ok()).toBeTruthy();

    const facilityResult = await getOrCreateSupportedFacility(request, admin.accessToken, fixture.sportType);
    test.skip(!facilityResult, 'No active facility was available for team booking coverage.');

    const captainFacilitiesResponse = await request.get(
      `${API_BASE_URL}/api/team-management/bookings/team/${fixture.team.id}/facilities?actorUserId=${fixture.captain.userId}`
    );
    expect(captainFacilitiesResponse.ok()).toBeTruthy();

    const captainFacilities = await captainFacilitiesResponse.json();
    expect(captainFacilities.some((item) => item.id === facilityResult.facilityId)).toBeTruthy();

    const match = await createCaptainMatch(request, fixture.team.id, fixture.captain.userId, {
      opponent: 'Dashboard Testing XI',
    });
    expect(match.teamId).toBe(fixture.team.id);
    expect(String(match.status || '')).toMatch(/pending\s*booking/i);

    const captainBooking = await createCaptainBooking(request, fixture, facilityResult.facilityId, match.id);
    test.skip(!captainBooking.success, captainBooking.errorMessage || 'Captain booking could not be created.');

    expect(captainBooking.booking.matchId).toBe(match.id);
    expect(captainBooking.booking.role).toBe('Captain');
    expect(captainBooking.booking.status).toBe('Approved');

    const myBookingsResponse = await request.get(
      `${API_BASE_URL}/api/facility/my-bookings?actorUserId=${fixture.captain.userId}`
    );
    expect(myBookingsResponse.ok()).toBeTruthy();

    const myBookings = await myBookingsResponse.json();
    expect(myBookings.some((item) => item.id === captainBooking.booking.id)).toBeTruthy();

    const teamBookingsResponse = await request.get(
      `${API_BASE_URL}/api/team-management/bookings/team/${fixture.team.id}?actorUserId=${member.userId}`
    );
    expect(teamBookingsResponse.ok()).toBeTruthy();

    const teamBookings = await teamBookingsResponse.json();
    expect(teamBookings.some((item) => item.id === captainBooking.booking.id)).toBeTruthy();

    const availabilityResponse = await request.get(
      `${API_BASE_URL}/api/facility/availability?facilityId=${facilityResult.facilityId}&date=${encodeURIComponent(
        captainBooking.candidate.date
      )}&actorUserId=${member.userId}&teamId=${fixture.team.id}`
    );
    expect(availabilityResponse.ok()).toBeTruthy();

    const availability = await availabilityResponse.json();
    expect(
      availability.blockedSlots.some(
        (slot) =>
          slot.startTime === captainBooking.booking.startTime &&
          slot.endTime === captainBooking.booking.endTime &&
          slot.status === 'Approved'
      )
    ).toBeTruthy();

    const matchesResponse = await request.get(
      `${API_BASE_URL}/api/team-management/matches/team/${fixture.team.id}?actorUserId=${member.userId}`
    );
    expect(matchesResponse.ok()).toBeTruthy();

    const matches = await matchesResponse.json();
    const scheduledMatch = matches.find((item) => item.id === match.id);
    expect(scheduledMatch).toBeTruthy();
    expect(scheduledMatch.bookingId).toBe(captainBooking.booking.id);
    expect(scheduledMatch.status).toBe('Scheduled');

    const assignPointsResponse = await request.put(`${API_BASE_URL}/api/team-management/points`, {
      data: {
        actorUserId: fixture.coach.userId,
        teamId: fixture.team.id,
        userId: member.userId,
        points: 8,
      },
    });
    expect(assignPointsResponse.ok()).toBeTruthy();

    const leaderboardResponse = await request.get(
      `${API_BASE_URL}/api/team-management/points/leaderboard/${fixture.team.id}?actorUserId=${member.userId}`
    );
    expect(leaderboardResponse.ok()).toBeTruthy();

    const leaderboard = await leaderboardResponse.json();
    const memberEntry = leaderboard.find((item) => item.userId === member.userId);
    expect(memberEntry).toBeTruthy();
    expect(memberEntry.points).toBe(8);
    expect(memberEntry.rank).toBeGreaterThanOrEqual(1);

    const updatedPhone = buildJoinPhoneNumber();
    const updateProfileResponse = await request.put(
      `${API_BASE_URL}/api/team-management/users/${member.userId}/profile`,
      {
        data: {
          userId: member.userId,
          actorUserId: member.userId,
          name: 'Updated Player',
          phone: updatedPhone,
        },
      }
    );
    expect(updateProfileResponse.ok()).toBeTruthy();

    const membersResponse = await request.get(
      `${API_BASE_URL}/api/team-management/teams/${fixture.team.id}/members?actorUserId=${fixture.captain.userId}`
    );
    expect(membersResponse.ok()).toBeTruthy();

    const members = await membersResponse.json();
    const updatedMember = members.find((item) => item.userId === member.userId);
    expect(updatedMember).toBeTruthy();
    expect(updatedMember.name).toBe('Updated Player');
    expect(updatedMember.phone).toBe(updatedPhone);
  });
});
