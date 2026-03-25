import { useState } from 'react';
import PanelCard from './ui/PanelCard';
import PrimaryButton from './ui/PrimaryButton';
import { useAuth } from '../../../context/AuthContext';
import { teamManagementService } from '../../../services/teamManagementService';

export default function ProfileManager() {
  const { user, updateUser } = useAuth();
  const [name, setName] = useState(`${user?.firstName || ''} ${user?.lastName || ''}`.trim());
  const [phone, setPhone] = useState(user?.phoneNumber || '');
  const [feedback, setFeedback] = useState('');

  if (!user?.id) return null;

  return (
    <PanelCard title="Manage Profile" subtitle="Captain can update name and phone">
      <div className="grid md:grid-cols-2 gap-3">
        <div>
          <label className="text-sm text-slate-600">Name</label>
          <input className="w-full mt-1 border rounded-lg px-3 py-2" value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        <div>
          <label className="text-sm text-slate-600">Phone</label>
          <input className="w-full mt-1 border rounded-lg px-3 py-2" value={phone} onChange={(e) => setPhone(e.target.value)} />
        </div>
      </div>
      <div className="mt-3 flex justify-end">
        <PrimaryButton
          onClick={async () => {
            try {
              await teamManagementService.updateProfile({ userId: user.id, actorUserId: user.id, name, phone });
              const [firstName, ...rest] = name.trim().split(' ');
              updateUser({ ...user, firstName: firstName || user.firstName, lastName: rest.join(' ') || user.lastName, phoneNumber: phone });
              setFeedback('Profile updated successfully.');
            } catch (err: any) {
              setFeedback(err?.response?.data?.message || 'Failed to update profile.');
            }
          }}
        >
          Save Profile
        </PrimaryButton>
      </div>
      {feedback && <p className="mt-2 text-sm text-slate-700">{feedback}</p>}
    </PanelCard>
  );
}
