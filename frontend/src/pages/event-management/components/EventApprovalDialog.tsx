import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { EventReviewPayload } from "@/types/eventManagement";

interface EventApprovalDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  targetLabel: string;
  approve: boolean;
  submitting?: boolean;
  onSubmit: (payload: EventReviewPayload) => Promise<void>;
}

const createInitialForm = () => ({
  reviewMessage: "",
  meetingTime: "",
  meetingLocation: "",
  meetingNotes: "",
  arrivalInstructions: "",
});

export default function EventApprovalDialog({
  open,
  onOpenChange,
  targetLabel,
  approve,
  submitting = false,
  onSubmit,
}: EventApprovalDialogProps) {
  const [form, setForm] = useState(createInitialForm);

  useEffect(() => {
    if (open) {
      setForm(createInitialForm());
    }
  }, [open, approve, targetLabel]);

  const handleSubmit = async () => {
    await onSubmit({
      approve,
      reviewMessage: form.reviewMessage.trim() || undefined,
      meetingTime: approve && form.meetingTime ? new Date(form.meetingTime).toISOString() : undefined,
      meetingLocation: approve ? form.meetingLocation.trim() || undefined : undefined,
      meetingNotes: approve ? form.meetingNotes.trim() || undefined : undefined,
      arrivalInstructions: approve ? form.arrivalInstructions.trim() || undefined : undefined,
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>{approve ? "Approve Request" : "Reject Request"}</DialogTitle>
          <DialogDescription>
            {approve
              ? `Send a clear approval update for ${targetLabel}. Meeting details are optional but recommended.`
              : `Send a rejection update for ${targetLabel}. Add a short reason so the student knows what happened.`}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="rounded-lg border bg-muted/40 p-3 text-sm text-muted-foreground">
            Target: <span className="font-medium text-foreground">{targetLabel}</span>
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-foreground">
              {approve ? "Message to Student" : "Reason / Message"}
            </label>
            <Textarea
              rows={3}
              value={form.reviewMessage}
              onChange={(e) => setForm((prev) => ({ ...prev, reviewMessage: e.target.value }))}
              placeholder={
                approve
                  ? "Approved. Please be ready for the event briefing..."
                  : "Your request was not approved this time because..."
              }
            />
          </div>

          {approve && (
            <>
              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <label className="mb-2 block text-sm font-medium text-foreground">Meeting Time</label>
                  <Input
                    type="datetime-local"
                    value={form.meetingTime}
                    onChange={(e) => setForm((prev) => ({ ...prev, meetingTime: e.target.value }))}
                  />
                </div>
                <div>
                  <label className="mb-2 block text-sm font-medium text-foreground">Meeting Location</label>
                  <Input
                    value={form.meetingLocation}
                    onChange={(e) => setForm((prev) => ({ ...prev, meetingLocation: e.target.value }))}
                    placeholder="Main Hall Entrance"
                  />
                </div>
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-foreground">Meeting Notes</label>
                <Textarea
                  rows={3}
                  value={form.meetingNotes}
                  onChange={(e) => setForm((prev) => ({ ...prev, meetingNotes: e.target.value }))}
                  placeholder="What the student should bring, who they will meet, or what this briefing covers."
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-foreground">Arrival Instructions</label>
                <Textarea
                  rows={2}
                  value={form.arrivalInstructions}
                  onChange={(e) => setForm((prev) => ({ ...prev, arrivalInstructions: e.target.value }))}
                  placeholder="Arrive 15 minutes early, wear your ID, report to the registration desk, etc."
                />
              </div>
            </>
          )}

          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => onOpenChange(false)} disabled={submitting}>
              Cancel
            </Button>
            <Button
              onClick={handleSubmit}
              disabled={submitting}
              className={approve ? "bg-green-600 hover:bg-green-700 text-white" : "bg-red-600 hover:bg-red-700 text-white"}
            >
              {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              {approve ? "Approve and Send" : "Reject and Send"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
