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

async function createSupportTicket(request, student, overrides = {}) {
  const subject = overrides.subject || `PW Ticket ${makeUniqueId('support')}`;
  const response = await request.post(`${API_BASE_URL}/api/support-tickets`, {
    headers: overrides.accessToken ? authHeaders(overrides.accessToken) : undefined,
    data: {
      name: overrides.name || 'Ticket Student',
      email: overrides.email || student.email,
      phoneNumber: overrides.phoneNumber,
      subject,
      category: overrides.category || 'study-area',
      description:
        overrides.description ||
        'I cannot complete my study area booking and I need help checking whether my access is restricted.',
      source: overrides.source || 'playwright-test',
    },
  });

  expect(response.ok()).toBeTruthy();
  const ticket = await response.json();
  return { subject, ticket };
}

async function resolveSupportTicket(request, adminAccessToken, ticketId, overrides = {}) {
  const response = await request.patch(`${API_BASE_URL}/api/admin/support-tickets/${ticketId}`, {
    headers: authHeaders(adminAccessToken),
    data: {
      assignToMe: overrides.assignToMe ?? true,
      priority: overrides.priority,
      tagsCsv: overrides.tagsCsv,
      adminResponse:
        overrides.adminResponse ||
        'We checked your booking issue and applied the required admin review.',
      resolutionSummary:
        overrides.resolutionSummary ||
        'Booking workflow reviewed and the issue was resolved for testing.',
    },
  });

  expect(response.ok()).toBeTruthy();
  return response.json();
}

test.describe('Support Ticket and Ticket Management API', () => {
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

  test('student can create a support ticket and admin can resolve it through ticket management', async ({
    request,
  }) => {
    const student = await registerAndLoginStudent(request, 'pw-ticket-student', {
      firstName: 'Ticket',
      lastName: 'Student',
    });

    try {
      const faqResponse = await request.post(`${API_BASE_URL}/api/support-tickets/faq-suggestions`, {
        data: {
          text: 'My study area booking is failing and I need help quickly.',
          category: 'study-area',
        },
      });
      expect(faqResponse.ok()).toBeTruthy();

      const faqItems = await faqResponse.json();
      expect(Array.isArray(faqItems)).toBeTruthy();
      expect(faqItems.length).toBeGreaterThan(0);

      const { subject, ticket: createdTicket } = await createSupportTicket(request, student);
      expect(createdTicket.id).toBeTruthy();
      expect(createdTicket.ticketCode).toBeTruthy();
      expect(createdTicket.status).toBe('open');

      const myTicketsResponse = await request.get(`${API_BASE_URL}/api/support-tickets/my`, {
        headers: authHeaders(student.accessToken),
      });
      expect(myTicketsResponse.ok()).toBeTruthy();

      const myTickets = await myTicketsResponse.json();
      expect(myTickets.some((item) => item.id === createdTicket.id)).toBeTruthy();

      const summaryResponse = await request.get(`${API_BASE_URL}/api/admin/support-tickets/summary`, {
        headers: authHeaders(admin.accessToken),
      });
      expect(summaryResponse.ok()).toBeTruthy();

      const summary = await summaryResponse.json();
      expect(summary).toHaveProperty('totalTickets');
      expect(summary).toHaveProperty('pendingTickets');

      const analyticsResponse = await request.get(`${API_BASE_URL}/api/admin/support-tickets/analytics`, {
        headers: authHeaders(admin.accessToken),
      });
      expect(analyticsResponse.ok()).toBeTruthy();

      const analytics = await analyticsResponse.json();
      expect(analytics).toHaveProperty('pendingNow');
      expect(Array.isArray(analytics.commonIssueTypes)).toBeTruthy();

      const adminListResponse = await request.get(
        `${API_BASE_URL}/api/admin/support-tickets?search=${encodeURIComponent(subject)}`,
        {
          headers: authHeaders(admin.accessToken),
        }
      );
      expect(adminListResponse.ok()).toBeTruthy();

      const adminTickets = await adminListResponse.json();
      const managedTicket = adminTickets.find((item) => item.id === createdTicket.id);
      expect(managedTicket).toBeTruthy();

      const updatedTicket = await resolveSupportTicket(request, admin.accessToken, createdTicket.id);
      expect(updatedTicket.status).toBe('resolved');
      expect(updatedTicket.assignedAdminId).toBeTruthy();

      const acknowledgeResponse = await request.post(
        `${API_BASE_URL}/api/support-tickets/${createdTicket.id}/acknowledge-resolution`,
        {
          headers: authHeaders(student.accessToken),
        }
      );
      expect(acknowledgeResponse.ok()).toBeTruthy();

      const closedTicket = await acknowledgeResponse.json();
      expect(closedTicket.status).toBe('closed');
    } finally {
      await safeDeleteUser(request, admin.accessToken, student.userId);
    }
  });

  test('student can inspect active ticket messages and admin can open/filter the ticket', async ({
    request,
  }) => {
    const student = await registerAndLoginStudent(request, 'pw-ticket-active', {
      firstName: 'Active',
      lastName: 'Ticket',
    });

    try {
      const { subject, ticket: createdTicket } = await createSupportTicket(request, student, {
        category: 'payment-issue',
        description:
          'My payment reference is pending and the booking was not confirmed after the transaction completed.',
      });

      const myMessagesResponse = await request.get(
        `${API_BASE_URL}/api/support-tickets/${createdTicket.id}/messages`,
        {
          headers: authHeaders(student.accessToken),
        }
      );
      expect(myMessagesResponse.ok()).toBeTruthy();

      const myMessages = await myMessagesResponse.json();
      expect(Array.isArray(myMessages)).toBeTruthy();
      expect(myMessages.length).toBeGreaterThan(0);
      expect(myMessages[0].senderType).toBe('student');
      expect(myMessages[0].message).toContain('payment reference');

      const disabledChatResponse = await request.post(
        `${API_BASE_URL}/api/support-tickets/${createdTicket.id}/messages`,
        {
          headers: authHeaders(student.accessToken),
          data: {
            message: 'Can someone respond to this payment issue?',
          },
        }
      );
      expect(disabledChatResponse.status()).toBe(400);

      const disabledChatBody = await disabledChatResponse.json();
      expect(disabledChatBody.message).toContain('Ticket chat is disabled');

      const openResponse = await request.post(
        `${API_BASE_URL}/api/admin/support-tickets/${createdTicket.id}/open`,
        {
          headers: authHeaders(admin.accessToken),
        }
      );
      expect(openResponse.ok()).toBeTruthy();

      const openedTicket = await openResponse.json();
      expect(openedTicket.status).toBe('in-progress');
      expect(openedTicket.assignedAdminId).toBeTruthy();

      const filteredListResponse = await request.get(
        `${API_BASE_URL}/api/admin/support-tickets?status=in-progress&category=payment-issue&search=${encodeURIComponent(subject)}`,
        {
          headers: authHeaders(admin.accessToken),
        }
      );
      expect(filteredListResponse.ok()).toBeTruthy();

      const filteredTickets = await filteredListResponse.json();
      const filteredTicket = filteredTickets.find((item) => item.id === createdTicket.id);
      expect(filteredTicket).toBeTruthy();
      expect(filteredTicket.status).toBe('in-progress');
      expect(filteredTicket.category).toBe('payment-issue');
    } finally {
      await safeDeleteUser(request, admin.accessToken, student.userId);
    }
  });

  test('resolved tickets require a linked follow-up ticket instead of continuing the old conversation', async ({
    request,
  }) => {
    const student = await registerAndLoginStudent(request, 'pw-ticket-follow-up', {
      firstName: 'Follow',
      lastName: 'Up',
    });

    try {
      const { ticket: createdTicket } = await createSupportTicket(request, student, {
        category: 'event-management',
        description:
          'My event registration still shows pending even though I already received the approval email yesterday.',
      });

      const resolvedTicket = await resolveSupportTicket(request, admin.accessToken, createdTicket.id, {
        adminResponse: 'We rechecked your registration workflow and updated the event attendance record.',
        resolutionSummary: 'Registration approval was synchronized for the event record.',
        tagsCsv: 'events,registration,approved',
      });
      expect(resolvedTicket.status).toBe('resolved');
      expect(resolvedTicket.resolutionSummary).toContain('synchronized');

      const resolvedMessagesResponse = await request.get(
        `${API_BASE_URL}/api/support-tickets/${createdTicket.id}/messages`,
        {
          headers: authHeaders(student.accessToken),
        }
      );
      expect(resolvedMessagesResponse.status()).toBe(400);

      const resolvedMessagesBody = await resolvedMessagesResponse.json();
      expect(resolvedMessagesBody.message).toContain('linked follow-up ticket');

      const completedChatResponse = await request.post(
        `${API_BASE_URL}/api/support-tickets/${createdTicket.id}/messages`,
        {
          headers: authHeaders(student.accessToken),
          data: {
            message: 'The issue is still not fixed after the resolution.',
          },
        }
      );
      expect(completedChatResponse.status()).toBe(400);

      const completedChatBody = await completedChatResponse.json();
      expect(completedChatBody.message).toContain('Reply With New Ticket');

      const followUpResponse = await request.post(
        `${API_BASE_URL}/api/support-tickets/${createdTicket.id}/follow-up`,
        {
          headers: authHeaders(student.accessToken),
          data: {
            reason: 'The registration still does not appear on my dashboard, so I need another review.',
          },
        }
      );
      expect(followUpResponse.ok()).toBeTruthy();

      const followUpTicket = await followUpResponse.json();
      expect(followUpTicket.id).toBeTruthy();
      expect(followUpTicket.parentTicketId).toBe(createdTicket.id);
      expect(followUpTicket.parentTicket).toBeTruthy();
      expect(followUpTicket.parentTicket.id).toBe(createdTicket.id);
      expect(followUpTicket.subject).toContain('Follow-up:');
      expect(followUpTicket.followUpReason).toContain('dashboard');
      expect(followUpTicket.status).toBe('open');

      const adminParentResponse = await request.get(
        `${API_BASE_URL}/api/admin/support-tickets/${createdTicket.id}`,
        {
          headers: authHeaders(admin.accessToken),
        }
      );
      expect(adminParentResponse.ok()).toBeTruthy();

      const parentTicket = await adminParentResponse.json();
      expect(parentTicket.status).toBe('closed');
      expect(parentTicket.followUpCount).toBeGreaterThan(0);
      expect(
        parentTicket.messages.some((message) => message.message.includes(followUpTicket.ticketCode))
      ).toBeTruthy();

      const myTicketsResponse = await request.get(`${API_BASE_URL}/api/support-tickets/my`, {
        headers: authHeaders(student.accessToken),
      });
      expect(myTicketsResponse.ok()).toBeTruthy();

      const myTickets = await myTicketsResponse.json();
      const listedFollowUp = myTickets.find((item) => item.id === followUpTicket.id);
      expect(listedFollowUp).toBeTruthy();
      expect(listedFollowUp.parentTicket.id).toBe(createdTicket.id);
    } finally {
      await safeDeleteUser(request, admin.accessToken, student.userId);
    }
  });

  test('student cannot acknowledge resolution before the ticket is actually resolved', async ({ request }) => {
    const student = await registerAndLoginStudent(request, 'pw-ticket-ack', {
      firstName: 'Acknowledge',
      lastName: 'Guard',
    });

    try {
      const { ticket: createdTicket } = await createSupportTicket(request, student, {
        category: 'technical-issue',
        description:
          'The dashboard keeps failing with an unexpected error and I want to confirm this cannot be closed yet.',
      });

      const acknowledgeResponse = await request.post(
        `${API_BASE_URL}/api/support-tickets/${createdTicket.id}/acknowledge-resolution`,
        {
          headers: authHeaders(student.accessToken),
        }
      );
      expect(acknowledgeResponse.status()).toBe(400);

      const body = await acknowledgeResponse.json();
      expect(body.message).toContain('Only resolved tickets can be closed');
    } finally {
      await safeDeleteUser(request, admin.accessToken, student.userId);
    }
  });
});
