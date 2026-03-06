export interface Player {
  id: number;
  fullName: string;
  role: string;
  teamId: number;
  points: number;
  isApproved: boolean;
  approvedAt?: string;
}

export interface Team {
  id: number;
  name: string;
  sportId: number;
  isApproved: boolean;
  approvedAt?: string;
  totalPoints: number;
  players: Player[];
}
