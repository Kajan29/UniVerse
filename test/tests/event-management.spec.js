const { test, expect } = require('@playwright/test');
const {
  API_BASE_URL,
  authHeaders,
  buildFutureDate,
  isApiReachable,
  loginAdmin,
  makeUniqueId,
  registerAndLoginStudent,
  safeDeleteUser,
} = require('./helpers/api-helpers');

async function safeDeleteEvent(request, adminAccessToken, eventId) {
  if (!eventId) {
    return;
  }

  await request.delete(`${API_BASE_URL}/api/event-management/functions/${eventId}`, {
    headers: authHeaders(adminAccessToken),
  });
}

async function safeDeleteUsers(request, adminAccessToken, userIds) {
  for (const userId of userIds) {
    await safeDeleteUser(request, adminAccessToken, userId);
  }
}

function buildEventPayload(overrides = {}) {
  const eventDate = overrides.eventDate || buildFutureDate(10, 2);
  const endDate = overrides.endDate || new Date(eventDate.getTime() + 3 * 60 * 60 * 1000);
  const registrationDeadline =
    overrides.registrationDeadline || new Date(eventDate.getTime() - 2 * 24 * 60 * 60 * 1000);

  return {
    name: overrides.name || `PW Event ${makeUniqueId('function')}`,
    description: overrides.description || 'Playwright event management coverage.',
    eventDate: eventDate.toISOString(),
    endDate: endDate.toISOString(),
    venue: overrides.venue || 'Playwright Hall',
    category: overrides.category || 'Workshop',
    maxAttendees: overrides.maxAttendees ?? 50,
    registrationRequired: overrides.registrationRequired ?? true,
    registrationDeadline: registrationDeadline.toISOString(),
    isFeatured: overrides.isFeatured ?? false,
    isPublic: overrides.isPublic ?? true,
    activities: overrides.activities || [],
  };
}

async function createEventFunction(request, adminAccessToken, overrides = {}) {
  const response = await request.post(`${API_BASE_URL}/api/event-management/functions`, {
    headers: authHeaders(adminAccessToken),
    data: buildEventPayload(overrides),
  });

  expect(response.ok()).toBeTruthy();
  return response.json();
}

async function setEventHomePageVisibility(request, adminAccessToken, eventId, showOnHomePage = true) {
  const response = await request.patch(`${API_BASE_URL}/api/admin/events/${eventId}/homepage`, {
    headers: authHeaders(adminAccessToken),
    data: {
      showOnHomePage,
    },
  });

  expect(response.ok()).toBeTruthy();
}

async function createActivity(request, adminAccessToken, eventId, eventDate, overrides = {}) {
  const activityStart = overrides.startTime || new Date(eventDate.getTime() + 30 * 60 * 1000);
  const activityEnd = overrides.endTime || new Date(activityStart.getTime() + 60 * 60 * 1000);

  const response = await request.post(`${API_BASE_URL}/api/event-management/functions/${eventId}/activities`, {
    headers: authHeaders(adminAccessToken),
    data: {
      name: overrides.name || `Playwright Activity ${makeUniqueId('activity')}`,
      category: overrides.category || 'Session',
      description: overrides.description || 'Activity management coverage',
      startTime: activityStart.toISOString(),
      endTime: activityEnd.toISOString(),
      activityType: overrides.activityType || 'Group',
      maxParticipants: overrides.maxParticipants ?? 30,
    },
  });

  expect(response.ok()).toBeTruthy();
  return response.json();
}

async function createVolunteerOpportunity(request, adminAccessToken, activityId, overrides = {}) {
  const response = await request.post(
    `${API_BASE_URL}/api/event-management/activities/${activityId}/volunteer-opportunities`,
    {
      headers: authHeaders(adminAccessToken),
      data: {
        roleName: overrides.roleName || `Stage Helper ${makeUniqueId('volunteer')}`,
        notes: overrides.notes || 'Help coordinate attendees',
        neededCount: overrides.neededCount ?? 2,
      },
    }
  );

  expect(response.ok()).toBeTruthy();
  return response.json();
}

async function registerForEvent(request, studentAccessToken, eventId, notes = 'Register me for this event.') {
  const response = await request.post(`${API_BASE_URL}/api/event-management/events/${eventId}/register`, {
    headers: authHeaders(studentAccessToken),
    data: { notes },
  });

  expect(response.ok()).toBeTruthy();
  return response.json();
}

async function reviewRegistration(request, adminAccessToken, registrationId, approve) {
  const response = await request.post(
    `${API_BASE_URL}/api/event-management/registrations/${registrationId}/review`,
    {
      headers: authHeaders(adminAccessToken),
      data: { approve },
    }
  );

  expect(response.ok()).toBeTruthy();
}

async function createSelfJoinRequest(request, accessToken, reason) {
  const response = await request.post(`${API_BASE_URL}/api/event-management/self-join-request`, {
    headers: authHeaders(accessToken),
    data: { reason },
  });

  expect(response.ok()).toBeTruthy();
  return response.json();
}

async function getMyJoinRequest(request, accessToken) {
  const response = await request.get(`${API_BASE_URL}/api/event-management/my-join-request`, {
    headers: authHeaders(accessToken),
  });

  expect(response.ok()).toBeTruthy();
  return response.json();
}

async function getPendingMemberRequests(request, adminAccessToken) {
  const response = await request.get(`${API_BASE_URL}/api/event-management/member-requests`, {
    headers: authHeaders(adminAccessToken),
  });

  expect(response.ok()).toBeTruthy();
  return response.json();
}

test.describe('Event Dashboard and Event Management API', () => {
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

  test('admin can create event, approve registration, and mark attendance from event management views', async ({
    request,
  }) => {
    const student = await registerAndLoginStudent(request, 'pw-event-student', {
      firstName: 'Event',
      lastName: 'Participant',
    });

    let eventId = null;

    try {
      const dashboardResponse = await request.get(`${API_BASE_URL}/api/event-management/dashboard`, {
        headers: authHeaders(admin.accessToken),
      });
      expect(dashboardResponse.ok()).toBeTruthy();

      const dashboard = await dashboardResponse.json();
      expect(dashboard).toHaveProperty('totalFunctions');
      expect(dashboard).toHaveProperty('pendingMemberRequests');

      const createdEvent = await createEventFunction(request, admin.accessToken, {
        description: 'Playwright event creation and registration approval coverage.',
      });
      eventId = createdEvent.id;
      expect(eventId).toBeTruthy();

      await setEventHomePageVisibility(request, admin.accessToken, eventId, true);

      const publicEventsResponse = await request.get(`${API_BASE_URL}/api/event-management/public/events`);
      expect(publicEventsResponse.ok()).toBeTruthy();
      const publicEvents = await publicEventsResponse.json();
      expect(publicEvents.some((item) => item.id === eventId)).toBeTruthy();

      const homePageResponse = await request.get(`${API_BASE_URL}/api/event-management/public/homepage`);
      expect(homePageResponse.ok()).toBeTruthy();
      const homePageEvents = await homePageResponse.json();
      expect(homePageEvents.some((item) => item.id === eventId)).toBeTruthy();

      const registration = await registerForEvent(request, student.accessToken, eventId, 'Register me for review.');
      expect(registration.status).toBe('Pending');

      const pendingRegistrationsResponse = await request.get(`${API_BASE_URL}/api/event-management/registration-requests`, {
        headers: authHeaders(admin.accessToken),
      });
      expect(pendingRegistrationsResponse.ok()).toBeTruthy();

      const pendingRegistrations = await pendingRegistrationsResponse.json();
      const pendingRegistration = pendingRegistrations.find(
        (item) => item.registrationId === registration.registrationId
      );
      expect(pendingRegistration).toBeTruthy();
      expect(pendingRegistration.userId).toBe(student.userId);

      await reviewRegistration(request, admin.accessToken, registration.registrationId, true);

      const registrationStatusResponse = await request.get(
        `${API_BASE_URL}/api/event-management/events/${eventId}/registration-status`,
        {
          headers: authHeaders(student.accessToken),
        }
      );
      expect(registrationStatusResponse.ok()).toBeTruthy();

      const registrationStatus = await registrationStatusResponse.json();
      expect(registrationStatus.isRegistered).toBeTruthy();
      expect(registrationStatus.status).toBe('Registered');

      const eventRegistrationsResponse = await request.get(
        `${API_BASE_URL}/api/event-management/functions/${eventId}/registrations`,
        {
          headers: authHeaders(admin.accessToken),
        }
      );
      expect(eventRegistrationsResponse.ok()).toBeTruthy();

      const eventRegistrations = await eventRegistrationsResponse.json();
      const approvedRegistration = eventRegistrations.find((item) => item.id === registration.registrationId);
      expect(approvedRegistration).toBeTruthy();
      expect(approvedRegistration.status).toBe('Registered');

      const attendanceResponse = await request.post(
        `${API_BASE_URL}/api/event-management/registrations/${registration.registrationId}/attendance`,
        {
          headers: authHeaders(admin.accessToken),
          data: {
            registrationId: registration.registrationId,
            attended: true,
          },
        }
      );
      expect(attendanceResponse.ok()).toBeTruthy();

      const registrationsAfterAttendanceResponse = await request.get(
        `${API_BASE_URL}/api/event-management/functions/${eventId}/registrations`,
        {
          headers: authHeaders(admin.accessToken),
        }
      );
      expect(registrationsAfterAttendanceResponse.ok()).toBeTruthy();

      const registrationsAfterAttendance = await registrationsAfterAttendanceResponse.json();
      const attendedRegistration = registrationsAfterAttendance.find(
        (item) => item.id === registration.registrationId
      );
      expect(attendedRegistration).toBeTruthy();
      expect(attendedRegistration.status).toBe('Attended');
      expect(attendedRegistration.attendedAt).toBeTruthy();
    } finally {
      await safeDeleteEvent(request, admin.accessToken, eventId);
      await safeDeleteUser(request, admin.accessToken, student.userId);
    }
  });

  test('event registration requests can be rejected, resubmitted, and cancelled by the student', async ({
    request,
  }) => {
    const student = await registerAndLoginStudent(request, 'pw-event-reject', {
      firstName: 'Event',
      lastName: 'Rejecter',
    });

    let eventId = null;

    try {
      const createdEvent = await createEventFunction(request, admin.accessToken, {
        maxAttendees: 10,
        description: 'Playwright registration rejection and retry coverage.',
      });
      eventId = createdEvent.id;

      const firstRegistration = await registerForEvent(
        request,
        student.accessToken,
        eventId,
        'Initial request that should be rejected.'
      );
      expect(firstRegistration.status).toBe('Pending');

      await reviewRegistration(request, admin.accessToken, firstRegistration.registrationId, false);

      const rejectedStatusResponse = await request.get(
        `${API_BASE_URL}/api/event-management/events/${eventId}/registration-status`,
        {
          headers: authHeaders(student.accessToken),
        }
      );
      expect(rejectedStatusResponse.ok()).toBeTruthy();

      const rejectedStatus = await rejectedStatusResponse.json();
      expect(rejectedStatus.isRegistered).toBeFalsy();
      expect(rejectedStatus.hasPendingRequest).toBeFalsy();
      expect(rejectedStatus.status).toBe('Rejected');

      const secondRegistration = await registerForEvent(
        request,
        student.accessToken,
        eventId,
        'Retrying after rejection.'
      );
      expect(secondRegistration.registrationId).toBe(firstRegistration.registrationId);
      expect(secondRegistration.status).toBe('Pending');

      const cancelResponse = await request.delete(
        `${API_BASE_URL}/api/event-management/events/${eventId}/register`,
        {
          headers: authHeaders(student.accessToken),
        }
      );
      expect(cancelResponse.ok()).toBeTruthy();

      const cancelledStatusResponse = await request.get(
        `${API_BASE_URL}/api/event-management/events/${eventId}/registration-status`,
        {
          headers: authHeaders(student.accessToken),
        }
      );
      expect(cancelledStatusResponse.ok()).toBeTruthy();

      const cancelledStatus = await cancelledStatusResponse.json();
      expect(cancelledStatus.isRegistered).toBeFalsy();
      expect(cancelledStatus.hasPendingRequest).toBeFalsy();
      expect(cancelledStatus.status).toBe('Cancelled');
    } finally {
      await safeDeleteEvent(request, admin.accessToken, eventId);
      await safeDeleteUser(request, admin.accessToken, student.userId);
    }
  });

  test('activities support create, update, join, participant listing, duplicate guard, leave, and delete', async ({
    request,
  }) => {
    const student = await registerAndLoginStudent(request, 'pw-event-activity', {
      firstName: 'Activity',
      lastName: 'Participant',
    });

    let eventId = null;

    try {
      const createdEvent = await createEventFunction(request, admin.accessToken, {
        description: 'Playwright activity management coverage.',
      });
      eventId = createdEvent.id;

      const eventDate = new Date(createdEvent.eventDate);
      const activity = await createActivity(request, admin.accessToken, eventId, eventDate, {
        name: 'Playwright Session',
        category: 'Session',
        maxParticipants: 1,
      });
      expect(activity.id).toBeTruthy();
      expect(activity.name).toBe('Playwright Session');

      const activitiesResponse = await request.get(
        `${API_BASE_URL}/api/event-management/functions/${eventId}/activities`,
        {
          headers: authHeaders(admin.accessToken),
        }
      );
      expect(activitiesResponse.ok()).toBeTruthy();

      const activities = await activitiesResponse.json();
      expect(activities.some((item) => item.id === activity.id)).toBeTruthy();

      const updateActivityResponse = await request.put(
        `${API_BASE_URL}/api/event-management/activities/${activity.id}`,
        {
          headers: authHeaders(admin.accessToken),
          data: {
            name: 'Playwright Session Updated',
            description: 'Updated event activity coverage',
            status: 'Open',
            maxParticipants: 2,
          },
        }
      );
      expect(updateActivityResponse.ok()).toBeTruthy();

      const updatedActivity = await updateActivityResponse.json();
      expect(updatedActivity.name).toBe('Playwright Session Updated');
      expect(updatedActivity.status).toBe('Open');
      expect(updatedActivity.maxParticipants).toBe(2);

      const joinActivityResponse = await request.post(
        `${API_BASE_URL}/api/event-management/activities/${activity.id}/join`,
        {
          headers: authHeaders(student.accessToken),
          data: {
            notes: 'Joining the activity from Playwright.',
          },
        }
      );
      expect(joinActivityResponse.ok()).toBeTruthy();

      const joinedParticipant = await joinActivityResponse.json();
      expect(joinedParticipant.userId).toBe(student.userId);
      expect(joinedParticipant.status).toBe('Joined');

      const duplicateJoinResponse = await request.post(
        `${API_BASE_URL}/api/event-management/activities/${activity.id}/join`,
        {
          headers: authHeaders(student.accessToken),
          data: {
            notes: 'Trying to join twice.',
          },
        }
      );
      expect(duplicateJoinResponse.status()).toBe(400);

      const participantsResponse = await request.get(
        `${API_BASE_URL}/api/event-management/activities/${activity.id}/participants`,
        {
          headers: authHeaders(admin.accessToken),
        }
      );
      expect(participantsResponse.ok()).toBeTruthy();

      const participants = await participantsResponse.json();
      expect(participants.some((item) => item.userId === student.userId)).toBeTruthy();

      const participationStatusResponse = await request.get(
        `${API_BASE_URL}/api/event-management/activities/${activity.id}/participation-status`,
        {
          headers: authHeaders(student.accessToken),
        }
      );
      expect(participationStatusResponse.ok()).toBeTruthy();

      const participationStatus = await participationStatusResponse.json();
      expect(participationStatus.isParticipant).toBeTruthy();

      const leaveActivityResponse = await request.delete(
        `${API_BASE_URL}/api/event-management/activities/${activity.id}/leave`,
        {
          headers: authHeaders(student.accessToken),
        }
      );
      expect(leaveActivityResponse.ok()).toBeTruthy();

      const leftParticipationStatusResponse = await request.get(
        `${API_BASE_URL}/api/event-management/activities/${activity.id}/participation-status`,
        {
          headers: authHeaders(student.accessToken),
        }
      );
      expect(leftParticipationStatusResponse.ok()).toBeTruthy();

      const leftParticipationStatus = await leftParticipationStatusResponse.json();
      expect(leftParticipationStatus.isParticipant).toBeFalsy();

      const deleteActivityResponse = await request.delete(
        `${API_BASE_URL}/api/event-management/activities/${activity.id}`,
        {
          headers: authHeaders(admin.accessToken),
        }
      );
      expect(deleteActivityResponse.ok()).toBeTruthy();

      const missingActivityResponse = await request.get(
        `${API_BASE_URL}/api/event-management/activities/${activity.id}`,
        {
          headers: authHeaders(admin.accessToken),
        }
      );
      expect(missingActivityResponse.status()).toBe(404);
    } finally {
      await safeDeleteEvent(request, admin.accessToken, eventId);
      await safeDeleteUser(request, admin.accessToken, student.userId);
    }
  });

  test('volunteer requests support apply, duplicate guard, rejection, reapply, approval, and role closure', async ({
    request,
  }) => {
    const volunteerA = await registerAndLoginStudent(request, 'pw-event-volunteer-a', {
      firstName: 'Volunteer',
      lastName: 'Alpha',
    });
    const volunteerB = await registerAndLoginStudent(request, 'pw-event-volunteer-b', {
      firstName: 'Volunteer',
      lastName: 'Beta',
    });

    let eventId = null;

    try {
      const createdEvent = await createEventFunction(request, admin.accessToken, {
        description: 'Playwright volunteer request coverage.',
      });
      eventId = createdEvent.id;

      const eventDate = new Date(createdEvent.eventDate);
      const activity = await createActivity(request, admin.accessToken, eventId, eventDate, {
        name: 'Volunteer Activity',
        category: 'Coordination',
      });

      const volunteerOpportunity = await createVolunteerOpportunity(
        request,
        admin.accessToken,
        activity.id,
        {
          roleName: 'Stage Helper',
          neededCount: 1,
        }
      );
      expect(volunteerOpportunity.id).toBeTruthy();

      const duplicateOpportunityResponse = await request.post(
        `${API_BASE_URL}/api/event-management/activities/${activity.id}/volunteer-opportunities`,
        {
          headers: authHeaders(admin.accessToken),
          data: {
            roleName: 'Stage Helper',
            notes: 'Duplicate volunteer role should fail.',
            neededCount: 1,
          },
        }
      );
      expect(duplicateOpportunityResponse.status()).toBe(400);

      const publicVolunteersResponse = await request.get(
        `${API_BASE_URL}/api/event-management/public/events/${eventId}/volunteer-opportunities`
      );
      expect(publicVolunteersResponse.ok()).toBeTruthy();

      const publicVolunteerItems = await publicVolunteersResponse.json();
      expect(publicVolunteerItems.some((item) => item.id === volunteerOpportunity.id)).toBeTruthy();

      const applyVolunteerResponse = await request.post(
        `${API_BASE_URL}/api/event-management/volunteer-opportunities/${volunteerOpportunity.id}/apply`,
        {
          headers: authHeaders(volunteerA.accessToken),
          data: {
            notes: 'Happy to volunteer for the first time.',
          },
        }
      );
      expect(applyVolunteerResponse.ok()).toBeTruthy();

      const duplicateApplyResponse = await request.post(
        `${API_BASE_URL}/api/event-management/volunteer-opportunities/${volunteerOpportunity.id}/apply`,
        {
          headers: authHeaders(volunteerA.accessToken),
          data: {
            notes: 'Trying to create a duplicate volunteer request.',
          },
        }
      );
      expect(duplicateApplyResponse.status()).toBe(400);

      const volunteerListResponse = await request.get(`${API_BASE_URL}/api/event-management/volunteers`, {
        headers: authHeaders(admin.accessToken),
      });
      expect(volunteerListResponse.ok()).toBeTruthy();

      const volunteerItems = await volunteerListResponse.json();
      const volunteerItem = volunteerItems.find((item) => item.id === volunteerOpportunity.id);
      expect(volunteerItem).toBeTruthy();
      expect(Array.isArray(volunteerItem.applications)).toBeTruthy();

      const firstApplication = volunteerItem.applications.find((item) => item.userId === volunteerA.userId);
      expect(firstApplication).toBeTruthy();
      expect(firstApplication.status).toBe('Pending');

      const rejectVolunteerResponse = await request.post(
        `${API_BASE_URL}/api/event-management/volunteer-applications/${firstApplication.id}/review`,
        {
          headers: authHeaders(admin.accessToken),
          data: {
            approve: false,
          },
        }
      );
      expect(rejectVolunteerResponse.ok()).toBeTruthy();

      const reapplyVolunteerResponse = await request.post(
        `${API_BASE_URL}/api/event-management/volunteer-opportunities/${volunteerOpportunity.id}/apply`,
        {
          headers: authHeaders(volunteerA.accessToken),
          data: {
            notes: 'Retrying after rejection.',
          },
        }
      );
      expect(reapplyVolunteerResponse.ok()).toBeTruthy();

      const secondApplyResponse = await request.post(
        `${API_BASE_URL}/api/event-management/volunteer-opportunities/${volunteerOpportunity.id}/apply`,
        {
          headers: authHeaders(volunteerB.accessToken),
          data: {
            notes: 'Backup volunteer application.',
          },
        }
      );
      expect(secondApplyResponse.ok()).toBeTruthy();

      const volunteerListAfterReapplyResponse = await request.get(
        `${API_BASE_URL}/api/event-management/volunteers`,
        {
          headers: authHeaders(admin.accessToken),
        }
      );
      expect(volunteerListAfterReapplyResponse.ok()).toBeTruthy();

      const volunteerItemsAfterReapply = await volunteerListAfterReapplyResponse.json();
      const volunteerItemAfterReapply = volunteerItemsAfterReapply.find(
        (item) => item.id === volunteerOpportunity.id
      );
      expect(volunteerItemAfterReapply).toBeTruthy();

      const approvedCandidate = volunteerItemAfterReapply.applications.find(
        (item) => item.userId === volunteerA.userId
      );
      const pendingBackup = volunteerItemAfterReapply.applications.find(
        (item) => item.userId === volunteerB.userId
      );
      expect(approvedCandidate).toBeTruthy();
      expect(pendingBackup).toBeTruthy();

      const approveVolunteerResponse = await request.post(
        `${API_BASE_URL}/api/event-management/volunteer-applications/${approvedCandidate.id}/review`,
        {
          headers: authHeaders(admin.accessToken),
          data: {
            approve: true,
          },
        }
      );
      expect(approveVolunteerResponse.ok()).toBeTruthy();

      const overCapacityApproveResponse = await request.post(
        `${API_BASE_URL}/api/event-management/volunteer-applications/${pendingBackup.id}/review`,
        {
          headers: authHeaders(admin.accessToken),
          data: {
            approve: true,
          },
        }
      );
      expect(overCapacityApproveResponse.status()).toBe(400);

      const publicVolunteersAfterApprovalResponse = await request.get(
        `${API_BASE_URL}/api/event-management/public/events/${eventId}/volunteer-opportunities`
      );
      expect(publicVolunteersAfterApprovalResponse.ok()).toBeTruthy();

      const publicVolunteersAfterApproval = await publicVolunteersAfterApprovalResponse.json();
      expect(publicVolunteersAfterApproval.some((item) => item.id === volunteerOpportunity.id)).toBeFalsy();

      const closedVolunteerApplyResponse = await request.post(
        `${API_BASE_URL}/api/event-management/volunteer-opportunities/${volunteerOpportunity.id}/apply`,
        {
          headers: authHeaders(volunteerB.accessToken),
          data: {
            notes: 'Attempting to apply after the role closed.',
          },
        }
      );
      expect(closedVolunteerApplyResponse.status()).toBe(400);
    } finally {
      await safeDeleteEvent(request, admin.accessToken, eventId);
      await safeDeleteUsers(request, admin.accessToken, [volunteerA.userId, volunteerB.userId]);
    }
  });

  test('admin can search users, create dashboard member requests, approve them, and manage member records', async ({
    request,
  }) => {
    const candidate = await registerAndLoginStudent(request, 'pw-event-member-dashboard', {
      firstName: 'Dashboard',
      lastName: 'Candidate',
    });

    try {
      const searchResponse = await request.get(
        `${API_BASE_URL}/api/event-management/users/search?q=${encodeURIComponent(candidate.email)}`,
        {
          headers: authHeaders(admin.accessToken),
        }
      );
      expect(searchResponse.ok()).toBeTruthy();

      const searchResults = await searchResponse.json();
      const searchedUser = searchResults.find((item) => item.userId === candidate.userId);
      expect(searchedUser).toBeTruthy();
      expect(searchedUser.alreadyMember).toBeFalsy();
      expect(searchedUser.hasPendingRequest).toBeFalsy();

      const createMemberRequestResponse = await request.post(
        `${API_BASE_URL}/api/event-management/member-requests`,
        {
          headers: authHeaders(admin.accessToken),
          data: {
            userId: candidate.userId,
            requestedPosition: 'Member',
            reason: 'Adding a dashboard candidate through admin member request tools.',
          },
        }
      );
      expect(createMemberRequestResponse.ok()).toBeTruthy();

      const createdMemberRequest = await createMemberRequestResponse.json();
      expect(createdMemberRequest.userId).toBe(candidate.userId);
      expect(createdMemberRequest.status).toBe('Pending');

      const pendingMemberRequests = await getPendingMemberRequests(request, admin.accessToken);
      const requestItem = pendingMemberRequests.find((item) => item.id === createdMemberRequest.id);
      expect(requestItem).toBeTruthy();

      const reviewRequestResponse = await request.post(
        `${API_BASE_URL}/api/event-management/member-requests/${requestItem.id}/review`,
        {
          headers: authHeaders(admin.accessToken),
          data: {
            approve: true,
          },
        }
      );
      expect(reviewRequestResponse.ok()).toBeTruthy();

      const memberSummaryResponse = await request.get(`${API_BASE_URL}/api/event-management/members/summary`, {
        headers: authHeaders(admin.accessToken),
      });
      expect(memberSummaryResponse.ok()).toBeTruthy();

      const memberSummary = await memberSummaryResponse.json();
      expect(memberSummary).toHaveProperty('totalMembers');
      expect(memberSummary).toHaveProperty('pendingRequests');

      const membersResponse = await request.get(`${API_BASE_URL}/api/event-management/members`, {
        headers: authHeaders(admin.accessToken),
      });
      expect(membersResponse.ok()).toBeTruthy();

      const members = await membersResponse.json();
      const approvedMember = members.find((item) => item.userId === candidate.userId);
      expect(approvedMember).toBeTruthy();
      expect(approvedMember.position).toBe('Member');

      const nextPosition = memberSummary.treasurerAvailable ? 'Treasurer' : 'Member';
      const updatePositionResponse = await request.put(
        `${API_BASE_URL}/api/event-management/members/${approvedMember.membershipId}/position`,
        {
          headers: authHeaders(admin.accessToken),
          data: {
            position: nextPosition,
          },
        }
      );
      expect(updatePositionResponse.ok()).toBeTruthy();

      const updatePositionJson = await updatePositionResponse.json();
      expect(updatePositionJson.membership.position).toBe(nextPosition);

      const removeMemberResponse = await request.delete(
        `${API_BASE_URL}/api/event-management/members/${approvedMember.membershipId}`,
        {
          headers: authHeaders(admin.accessToken),
        }
      );
      expect(removeMemberResponse.ok()).toBeTruthy();

      const membersAfterRemovalResponse = await request.get(`${API_BASE_URL}/api/event-management/members`, {
        headers: authHeaders(admin.accessToken),
      });
      expect(membersAfterRemovalResponse.ok()).toBeTruthy();

      const membersAfterRemoval = await membersAfterRemovalResponse.json();
      expect(membersAfterRemoval.some((item) => item.userId === candidate.userId)).toBeFalsy();
    } finally {
      await safeDeleteUser(request, admin.accessToken, candidate.userId);
    }
  });

  test('student self-join requests can be rejected and approved with status reflected to the user', async ({
    request,
  }) => {
    const rejectedStudent = await registerAndLoginStudent(request, 'pw-event-self-reject', {
      firstName: 'Event',
      lastName: 'RejectMember',
    });
    const approvedStudent = await registerAndLoginStudent(request, 'pw-event-self-approve', {
      firstName: 'Event',
      lastName: 'ApproveMember',
    });

    try {
      const rejectedJoinRequest = await createSelfJoinRequest(
        request,
        rejectedStudent.accessToken,
        'I want to help manage university events but expect rejection first.'
      );
      expect(rejectedJoinRequest.status).toBe('Pending');

      const duplicateSelfJoinResponse = await request.post(`${API_BASE_URL}/api/event-management/self-join-request`, {
        headers: authHeaders(rejectedStudent.accessToken),
        data: {
          reason: 'Submitting a duplicate request should fail.',
        },
      });
      expect(duplicateSelfJoinResponse.status()).toBe(400);

      const memberRequestsBeforeReview = await getPendingMemberRequests(request, admin.accessToken);
      const rejectedRequestItem = memberRequestsBeforeReview.find((item) => item.userId === rejectedStudent.userId);
      expect(rejectedRequestItem).toBeTruthy();

      const rejectResponse = await request.post(
        `${API_BASE_URL}/api/event-management/member-requests/${rejectedRequestItem.id}/review`,
        {
          headers: authHeaders(admin.accessToken),
          data: {
            approve: false,
          },
        }
      );
      expect(rejectResponse.ok()).toBeTruthy();

      const rejectedStatus = await getMyJoinRequest(request, rejectedStudent.accessToken);
      expect(rejectedStatus.hasPendingRequest).toBeFalsy();
      expect(rejectedStatus.isAlreadyMember).toBeFalsy();
      expect(rejectedStatus.requestStatus).toBe('Rejected');

      const approvedJoinRequest = await createSelfJoinRequest(
        request,
        approvedStudent.accessToken,
        'I would like to be approved for the event management club.'
      );
      expect(approvedJoinRequest.status).toBe('Pending');

      const memberRequestsAfterReject = await getPendingMemberRequests(request, admin.accessToken);
      const approvedRequestItem = memberRequestsAfterReject.find((item) => item.userId === approvedStudent.userId);
      expect(approvedRequestItem).toBeTruthy();

      const approveResponse = await request.post(
        `${API_BASE_URL}/api/event-management/member-requests/${approvedRequestItem.id}/review`,
        {
          headers: authHeaders(admin.accessToken),
          data: {
            approve: true,
          },
        }
      );
      expect(approveResponse.ok()).toBeTruthy();

      const approvedStatus = await getMyJoinRequest(request, approvedStudent.accessToken);
      expect(approvedStatus.hasPendingRequest).toBeFalsy();
      expect(approvedStatus.isAlreadyMember).toBeTruthy();
      expect(approvedStatus.requestStatus).toBe('Approved');

      const membersResponse = await request.get(`${API_BASE_URL}/api/event-management/members`, {
        headers: authHeaders(admin.accessToken),
      });
      expect(membersResponse.ok()).toBeTruthy();

      const members = await membersResponse.json();
      expect(members.some((item) => item.userId === approvedStudent.userId)).toBeTruthy();
    } finally {
      await safeDeleteUsers(request, admin.accessToken, [rejectedStudent.userId, approvedStudent.userId]);
    }
  });
});
