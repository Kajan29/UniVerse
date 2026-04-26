import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { supportTicketService } from '@/services/supportTicketService';
import { SupportTicket } from '@/types/supportTicket';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { formatSupportTicketDateTime } from '@/lib/supportTicketDates';
import {
  Ticket,
  Search,
  Filter,
  Clock,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  ExternalLink,
  MessageSquare,
  Calendar
} from 'lucide-react';

const statusConfig: Record<string, { label: string; color: string; icon: React.ReactNode }> = {
  open: {
    label: 'Open',
    color: 'bg-blue-100 text-blue-800 border-blue-200',
    icon: <HelpCircle className="h-4 w-4" />,
  },
  'in-progress': {
    label: 'In Progress',
    color: 'bg-yellow-100 text-yellow-800 border-yellow-200',
    icon: <Clock className="h-4 w-4" />,
  },
  resolved: {
    label: 'Resolved',
    color: 'bg-green-100 text-green-800 border-green-200',
    icon: <CheckCircle2 className="h-4 w-4" />,
  },
  closed: {
    label: 'Closed',
    color: 'bg-gray-100 text-gray-800 border-gray-200',
    icon: <CheckCircle2 className="h-4 w-4" />,
  },
};

const priorityConfig: Record<string, { label: string; color: string }> = {
  low: { label: 'Low', color: 'bg-gray-100 text-gray-600' },
  medium: { label: 'Medium', color: 'bg-blue-100 text-blue-600' },
  high: { label: 'High', color: 'bg-orange-100 text-orange-600' },
  urgent: { label: 'Urgent', color: 'bg-red-100 text-red-600' },
};

const categoryLabels: Record<string, string> = {
  'technical-support': 'Technical Support',
  'account-access': 'Account Access',
  'study-area': 'Study Area',
  'events': 'Events',
  'sports': 'Sports',
  'club-management': 'Club Management',
  'general-inquiry': 'General Inquiry',
};

export default function ProfileTickets() {
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');

  const fetchTickets = async () => {
    try {
      setLoading(true);
      setError('');
      const data = await supportTicketService.getMyTickets();
      setTickets(data);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to load your tickets.';
      setError(message);
      setTickets([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void fetchTickets();
  }, []);

  const filteredTickets = tickets.filter((ticket) => {
    const matchesSearch =
      ticket.subject.toLowerCase().includes(searchTerm.toLowerCase()) ||
      ticket.ticketCode.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === 'all' || ticket.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const openTickets = tickets.filter((t) => t.status === 'open' || t.status === 'in-progress');
  const resolvedTickets = tickets.filter((t) => t.status === 'resolved' || t.status === 'closed');

  if (loading) {
    return (
      <div className="space-y-6 max-w-4xl">
        {/* Title + action button */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="space-y-1.5">
            <Skeleton className="h-8 w-52" />
            <Skeleton className="h-4 w-64" />
          </div>
          <Skeleton className="h-10 w-32 rounded-md" />
        </div>
        {/* 3 stat cards */}
        <div className="grid grid-cols-3 gap-4">
          {['blue', 'yellow', 'green'].map((c) => (
            <div key={c} className="rounded-xl border bg-card p-4 text-center space-y-2">
              <Skeleton className="h-8 w-10 mx-auto" />
              <Skeleton className="h-3 w-20 mx-auto" />
            </div>
          ))}
        </div>
        {/* Filter bar */}
        <div className="rounded-xl border bg-card p-4">
          <div className="flex flex-col sm:flex-row gap-4">
            <Skeleton className="flex-1 h-10 rounded-md" />
            <Skeleton className="w-full sm:w-48 h-10 rounded-md" />
          </div>
        </div>
        {/* Tickets list card */}
        <div className="rounded-xl border bg-card overflow-hidden">
          <div className="p-6 border-b space-y-1">
            <Skeleton className="h-5 w-28" />
            <Skeleton className="h-4 w-20" />
          </div>
          <div className="p-6 space-y-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="p-4 border rounded-lg space-y-3">
                <div className="flex items-center gap-2">
                  <Skeleton className="h-5 w-24 rounded-full" />
                  <Skeleton className="h-5 w-20 rounded-full" />
                  <Skeleton className="h-5 w-16 rounded-full" />
                </div>
                <Skeleton className="h-5 w-3/4" />
                <div className="flex gap-4">
                  <Skeleton className="h-4 w-32" />
                  <Skeleton className="h-4 w-24" />
                </div>
                <Skeleton className="h-4 w-full" />
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">My Support Tickets</h1>
          <p className="text-muted-foreground">
            Track active issues, review resolutions, and use reply tickets when an old case needs another round.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={() => void fetchTickets()} disabled={loading}>
            Retry Load
          </Button>
          <Button asChild>
            <Link to="/contact" className="gap-2">
              <Ticket className="h-4 w-4" />
              New Ticket
            </Link>
          </Button>
        </div>
      </div>

      {error && (
        <Card className="border-red-200 bg-red-50">
          <CardContent className="p-4 text-sm text-red-700">
            {error}
          </CardContent>
        </Card>
      )}

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4">
        <Card className="bg-blue-50 border-blue-200">
          <CardContent className="p-4 text-center">
            <p className="text-3xl font-bold text-blue-600">{tickets.length}</p>
            <p className="text-sm text-blue-600/80">Total Tickets</p>
          </CardContent>
        </Card>
        <Card className="bg-yellow-50 border-yellow-200">
          <CardContent className="p-4 text-center">
            <p className="text-3xl font-bold text-yellow-600">{openTickets.length}</p>
            <p className="text-sm text-yellow-600/80">Active</p>
          </CardContent>
        </Card>
        <Card className="bg-green-50 border-green-200">
          <CardContent className="p-4 text-center">
            <p className="text-3xl font-bold text-green-600">{resolvedTickets.length}</p>
            <p className="text-sm text-green-600/80">Resolved</p>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search by subject or ticket code..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-9"
              />
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-full sm:w-48">
                <Filter className="h-4 w-4 mr-2" />
                <SelectValue placeholder="Filter by status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                <SelectItem value="open">Open</SelectItem>
                <SelectItem value="in-progress">In Progress</SelectItem>
                <SelectItem value="resolved">Resolved</SelectItem>
                <SelectItem value="closed">Closed</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Tickets List */}
      <Card>
        <CardHeader>
          <CardTitle>Your Tickets</CardTitle>
          <CardDescription>
            {filteredTickets.length} ticket{filteredTickets.length !== 1 ? 's' : ''} found
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="mb-4 rounded-xl border border-primary/20 bg-primary/5 px-4 py-3 text-sm text-foreground">
            Each conversation now becomes its own ticket. If a resolved issue still is not fixed, open the old ticket from `My Tickets` and create a linked reply ticket instead of continuing the old thread.
          </div>
          {filteredTickets.length > 0 ? (
            <div className="space-y-4">
              {filteredTickets.map((ticket) => {
                const status = statusConfig[ticket.status] || statusConfig.open;
                const priority = priorityConfig[ticket.priority] || priorityConfig.medium;

                return (
                  <div
                    key={ticket.id}
                    className="p-4 border rounded-lg hover:bg-muted/50 transition-colors"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-start gap-4">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-2">
                          <Badge variant="outline" className="font-mono text-xs">
                            {ticket.ticketCode}
                          </Badge>
                          <Badge className={status.color}>
                            {status.icon}
                            <span className="ml-1">{status.label}</span>
                          </Badge>
                          <Badge className={priority.color}>{priority.label}</Badge>
                        </div>

                        <h3 className="font-semibold text-lg mb-1 truncate">
                          {ticket.subject}
                        </h3>

                        <div className="flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
                          <span className="flex items-center gap-1">
                            <Ticket className="h-4 w-4" />
                            {categoryLabels[ticket.category] || ticket.category}
                          </span>
                          <span className="flex items-center gap-1">
                            <Calendar className="h-4 w-4" />
                            Created {formatSupportTicketDateTime(ticket.createdAtUtc)}
                          </span>
                          <span className="flex items-center gap-1">
                            <Clock className="h-4 w-4" />
                            Updated {formatSupportTicketDateTime(ticket.updatedAtUtc)}
                          </span>
                        </div>

                        {ticket.description && (
                          <p className="mt-2 text-sm text-muted-foreground line-clamp-2">
                            {ticket.description}
                          </p>
                        )}

                        {ticket.parentTicket && (
                          <div className="mt-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
                            Reply ticket linked to {ticket.parentTicket.ticketCode}
                          </div>
                        )}

                        {ticket.adminResponse && (
                          <div className="mt-3 p-3 bg-green-50 border border-green-200 rounded-lg">
                            <div className="flex items-center gap-2 text-green-700 font-medium mb-1">
                              <MessageSquare className="h-4 w-4" />
                              Admin Response
                            </div>
                            <p className="text-sm text-green-800 line-clamp-2">
                              {ticket.adminResponse}
                            </p>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="text-center py-12 text-muted-foreground">
              <Ticket className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p className="font-medium">No tickets found</p>
              <p className="text-sm mt-1">
                {searchTerm || statusFilter !== 'all'
                  ? 'Try adjusting your filters'
                  : 'Create a new ticket to get help'}
              </p>
              {!searchTerm && statusFilter === 'all' && (
                <Button asChild className="mt-4">
                  <Link to="/contact">Create Your First Ticket</Link>
                </Button>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
