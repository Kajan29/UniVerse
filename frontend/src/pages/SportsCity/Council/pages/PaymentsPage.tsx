import React, { useEffect, useMemo, useState } from 'react';
import CouncilPageShell from '../CouncilPageShell';
import sportsCouncilService, { CouncilBookingItem, DashboardSummary } from '../../../../services/sportsCouncilService';

const PaymentsPage: React.FC = () => {
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [bookings, setBookings] = useState<CouncilBookingItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        const [summaryResponse, bookingRows] = await Promise.all([
          sportsCouncilService.getDashboardSummary(),
          sportsCouncilService.getBookings(),
        ]);

        setSummary(summaryResponse);
        setBookings(bookingRows);
        setError(null);
      } catch (err: any) {
        setError(err?.response?.data?.message || 'Failed to load payment data.');
      } finally {
        setLoading(false);
      }
    };

    load();
  }, []);

  const paymentRows = useMemo(() => {
    return bookings.slice(0, 20).map((booking) => ({
      id: booking.id,
      member: booking.requester,
      description: `${booking.venue} - ${booking.description || 'Facility booking'}`,
      amount: booking.amount,
      status: booking.status === 'Approved' || booking.status === 'Confirmed' ? 'Paid' : 'Pending',
    }));
  }, [bookings]);

  return (
    <CouncilPageShell
      title="Payment and Fees"
      description="Track sports facility booking fees and real payment status generated from booking records."
    >
      <section className="council-card">
        <h3>Booking Fee Tracker</h3>
        <p>Monitor paid and pending fee records for facility usage.</p>
        {summary && (
          <div className="mt-3 mb-3 text-sm font-semibold text-slate-700">
            Total collected revenue: RM {summary.totalRevenue.toFixed(2)}
          </div>
        )}
        {error && <div className="text-rose-700 font-semibold mt-3">{error}</div>}
        {loading ? (
          <div className="mt-3">Loading payment records...</div>
        ) : (
          <table className="council-table">
            <thead>
              <tr>
                <th>Member / Team</th>
                <th>Description</th>
                <th>Amount</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {paymentRows.map((payment) => (
                <tr key={payment.id}>
                  <td>{payment.member}</td>
                  <td>{payment.description}</td>
                  <td>RM {payment.amount.toFixed(2)}</td>
                  <td>
                    <span className={payment.status === 'Paid' ? 'council-badge council-badge-done' : 'council-badge council-badge-pending'}>
                      {payment.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </CouncilPageShell>
  );
};

export default PaymentsPage;
