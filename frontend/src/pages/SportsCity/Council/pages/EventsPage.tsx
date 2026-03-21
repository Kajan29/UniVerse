import React, { useEffect, useState } from 'react';
import CouncilPageShell from '../CouncilPageShell';
import sportsCouncilService, { CouncilEventItem } from '../../../../services/sportsCouncilService';

const EventsPage: React.FC = () => {
  const [events, setEvents] = useState<CouncilEventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        setEvents(await sportsCouncilService.getEvents());
        setError(null);
      } catch (err: any) {
        setError(err?.response?.data?.message || 'Failed to load events.');
      } finally {
        setLoading(false);
      }
    };

    load();
  }, []);

  return (
    <CouncilPageShell
      title="Event Management"
      description="Create events, register participants, and schedule match operations from one event control page."
    >
      <section className="council-card">
        <h3>Sports Event Pipeline</h3>
        <p>Lifecycle from planning to participant registration and match scheduling.</p>
        {error && <div className="text-rose-700 font-semibold mt-3">{error}</div>}
        {loading ? (
          <div className="mt-3">Loading events...</div>
        ) : (
          <table className="council-table">
            <thead>
              <tr>
                <th>Event</th>
                <th>Date</th>
                <th>Location</th>
                <th>Participants</th>
              </tr>
            </thead>
            <tbody>
              {events.map((event) => (
                <tr key={event.id}>
                  <td>{event.name}</td>
                  <td>{new Date(event.date).toLocaleDateString()}</td>
                  <td>{event.location}</td>
                  <td>{event.participants}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </CouncilPageShell>
  );
};

export default EventsPage;
