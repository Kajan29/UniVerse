import { useState } from 'react';
import type { TeamAnnouncement } from '../../../types/teamManagement';
import { teamManagementService } from '../../../services/teamManagementService';
import PanelCard from './ui/PanelCard';
import PrimaryButton from './ui/PrimaryButton';

interface Props {
  teamId: number;
  userId: number;
  announcements: TeamAnnouncement[];
  onPosted: () => void;
}

export default function Announcement({ teamId, userId, announcements, onPosted }: Props) {
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  return (
    <PanelCard title="Announcements" subtitle="Post updates for members and coach">
      <div className="flex flex-col sm:flex-row gap-2">
        <input
          className="flex-1 border rounded-lg px-3 py-2"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Write a team announcement"
        />
        <PrimaryButton
          onClick={async () => {
            if (!message.trim()) {
              setError('Announcement cannot be empty.');
              return;
            }
            setError('');
            try {
              await teamManagementService.createAnnouncement({ actorUserId: userId, teamId, message: message.trim() });
              setMessage('');
              onPosted();
            } catch (err: any) {
              setError(err?.response?.data?.message || 'Failed to post announcement.');
            }
          }}
        >
          Post
        </PrimaryButton>
      </div>
      {error && <p className="mt-2 text-sm text-rose-600">{error}</p>}

      <div className="mt-3 space-y-2">
        {announcements.map((a) => (
          <article key={a.id} className="border rounded-lg p-3">
            <p className="text-sm text-slate-800">{a.message}</p>
            <p className="text-xs text-slate-500 mt-1">{new Date(a.createdAt).toLocaleString()}</p>
          </article>
        ))}
      </div>
    </PanelCard>
  );
}
