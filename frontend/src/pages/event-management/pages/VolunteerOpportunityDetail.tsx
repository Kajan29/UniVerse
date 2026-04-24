import { useState } from "react";
import {
  Plus, X, Trash2, Edit2, CheckCircle2, AlertCircle,
  Shield, Award, Clock, Users, Loader2
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "../../../utils/cn";

interface Requirement {
  id?: number;
  requirementName: string;
  description: string;
  type: string;
  isOptional: boolean;
}

interface VolunteerOpportunityDetailProps {
  opportunity: {
    id: number;
    roleName: string;
    notes: string;
    neededCount: number;
    confirmedCount: number;
    purpose?: string;
    estimatedHours?: number;
    requirements?: Requirement[];
  };
  onUpdate: (data: any) => Promise<void>;
  onClose: () => void;
}

const requirementTypes = [
  { value: "Skill", label: "Skill Required", icon: Award },
  { value: "Certification", label: "Certification", icon: Shield },
  { value: "Age", label: "Age Requirement", icon: Users },
  { value: "Equipment", label: "Equipment/Tools", icon: AlertCircle },
  { value: "Experience", label: "Prior Experience", icon: Clock },
  { value: "Other", label: "Other", icon: AlertCircle },
];

export const VolunteerOpportunityDetail = ({
  opportunity,
  onUpdate,
  onClose,
}: VolunteerOpportunityDetailProps) => {
  const [purpose, setPurpose] = useState(opportunity.purpose || "");
  const [estimatedHours, setEstimatedHours] = useState(opportunity.estimatedHours?.toString() || "");
  const [requirements, setRequirements] = useState<Requirement[]>(opportunity.requirements || []);
  const [showAddRequirement, setShowAddRequirement] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [newRequirement, setNewRequirement] = useState<Requirement>({
    requirementName: "",
    description: "",
    type: "Skill",
    isOptional: false,
  });
  const [submitting, setSubmitting] = useState(false);

  const handleAddRequirement = () => {
    if (!newRequirement.requirementName.trim()) {
      alert("Requirement name is required");
      return;
    }

    if (editingId !== null) {
      setRequirements(requirements.map((r, i) =>
        i === editingId ? newRequirement : r
      ));
      setEditingId(null);
    } else {
      setRequirements([...requirements, { ...newRequirement, id: Date.now() }]);
    }

    setNewRequirement({
      requirementName: "",
      description: "",
      type: "Skill",
      isOptional: false,
    });
    setShowAddRequirement(false);
  };

  const handleEditRequirement = (index: number) => {
    setNewRequirement(requirements[index]);
    setEditingId(index);
    setShowAddRequirement(true);
  };

  const handleDeleteRequirement = (index: number) => {
    setRequirements(requirements.filter((_, i) => i !== index));
  };

  const handleSubmit = async () => {
    if (!purpose.trim()) {
      alert("Purpose is required");
      return;
    }

    setSubmitting(true);
    try {
      await onUpdate({
        purpose: purpose.trim(),
        estimatedHours: estimatedHours ? parseInt(estimatedHours) : null,
        requirements,
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h3 className="text-2xl font-bold text-gray-900">{opportunity.roleName}</h3>
          <p className="text-gray-600 mt-1">
            {opportunity.confirmedCount}/{opportunity.neededCount} volunteers confirmed
          </p>
        </div>
        <button
          onClick={onClose}
          className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
        >
          <X size={24} className="text-gray-600" />
        </button>
      </div>

      {/* Main Info */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Volunteer Role Details</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Notes */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Role Notes
            </label>
            <p className="text-gray-700 p-3 bg-gray-50 rounded-lg">{opportunity.notes}</p>
          </div>

          {/* Purpose */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Purpose of Role <span className="text-red-500">*</span>
            </label>
            <textarea
              value={purpose}
              onChange={(e) => setPurpose(e.target.value)}
              placeholder="Describe the purpose and responsibilities of this volunteer role..."
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-violet-500 focus:border-transparent resize-none"
              rows={4}
            />
          </div>

          {/* Estimated Hours */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Estimated Hours
            </label>
            <div className="flex items-center gap-2">
              <input
                type="number"
                min="0"
                value={estimatedHours}
                onChange={(e) => setEstimatedHours(e.target.value)}
                placeholder="e.g., 4"
                className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-violet-500 focus:border-transparent"
              />
              <span className="text-gray-600">hours</span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Requirements Section */}
      <Card>
        <CardHeader className="flex items-center justify-between flex-row">
          <CardTitle className="text-lg">Volunteer Requirements & Qualifications</CardTitle>
          <Button
            onClick={() => {
              setShowAddRequirement(true);
              setEditingId(null);
              setNewRequirement({
                requirementName: "",
                description: "",
                type: "Skill",
                isOptional: false,
              });
            }}
            size="sm"
            className="bg-violet-600 hover:bg-violet-700 text-white flex items-center gap-2"
          >
            <Plus size={16} />
            Add Requirement
          </Button>
        </CardHeader>
        <CardContent>
          {requirements.length === 0 ? (
            <div className="text-center py-8">
              <AlertCircle size={32} className="mx-auto text-gray-400 mb-2" />
              <p className="text-gray-600">No requirements added yet</p>
            </div>
          ) : (
            <div className="space-y-3">
              {requirements.map((req, index) => {
                const typeConfig = requirementTypes.find((t) => t.value === req.type);
                const TypeIcon = typeConfig?.icon || AlertCircle;

                return (
                  <div
                    key={req.id || index}
                    className="flex items-start gap-4 p-4 bg-gray-50 rounded-lg border border-gray-200 hover:bg-gray-100 transition-colors group"
                  >
                    <div className="flex-shrink-0 pt-1">
                      <TypeIcon size={20} className="text-violet-600" />
                    </div>
                    <div className="flex-1">
                      <h4 className="font-medium text-gray-900">{req.requirementName}</h4>
                      {req.description && (
                        <p className="text-sm text-gray-600 mt-1">{req.description}</p>
                      )}
                      <div className="flex items-center gap-2 mt-2">
                        <Badge className="bg-blue-100 text-blue-800 text-xs">
                          {typeConfig?.label || "Unknown"}
                        </Badge>
                        {req.isOptional && (
                          <Badge className="bg-gray-200 text-gray-700 text-xs">
                            Optional
                          </Badge>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button
                        onClick={() => handleEditRequirement(index)}
                        className="p-1.5 hover:bg-white rounded transition-colors"
                        title="Edit requirement"
                      >
                        <Edit2 size={16} className="text-blue-600" />
                      </button>
                      <button
                        onClick={() => handleDeleteRequirement(index)}
                        className="p-1.5 hover:bg-white rounded transition-colors"
                        title="Delete requirement"
                      >
                        <Trash2 size={16} className="text-red-600" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Add/Edit Requirement Form */}
          {showAddRequirement && (
            <div className="mt-4 p-4 border-2 border-violet-200 bg-violet-50 rounded-lg">
              <h4 className="font-medium text-gray-900 mb-4">
                {editingId !== null ? "Edit Requirement" : "Add New Requirement"}
              </h4>

              <div className="space-y-4">
                {/* Requirement Name */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Requirement Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={newRequirement.requirementName}
                    onChange={(e) =>
                      setNewRequirement({ ...newRequirement, requirementName: e.target.value })
                    }
                    placeholder="e.g., First Aid Certification"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-violet-500 focus:border-transparent text-sm"
                  />
                </div>

                {/* Type */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Requirement Type
                  </label>
                  <select
                    value={newRequirement.type}
                    onChange={(e) =>
                      setNewRequirement({ ...newRequirement, type: e.target.value })
                    }
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-violet-500 focus:border-transparent text-sm"
                  >
                    {requirementTypes.map((t) => (
                      <option key={t.value} value={t.value}>
                        {t.label}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Description */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Description
                  </label>
                  <textarea
                    value={newRequirement.description}
                    onChange={(e) =>
                      setNewRequirement({ ...newRequirement, description: e.target.value })
                    }
                    placeholder="Provide more details about this requirement..."
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-violet-500 focus:border-transparent text-sm resize-none"
                    rows={2}
                  />
                </div>

                {/* Is Optional */}
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={newRequirement.isOptional}
                    onChange={(e) =>
                      setNewRequirement({
                        ...newRequirement,
                        isOptional: e.target.checked,
                      })
                    }
                    className="w-4 h-4 rounded border-gray-300 text-violet-600 focus:ring-2 focus:ring-violet-500"
                  />
                  <span className="text-sm text-gray-700">Mark as optional</span>
                </label>

                {/* Actions */}
                <div className="flex gap-2 pt-2">
                  <Button
                    onClick={handleAddRequirement}
                    className="flex-1 bg-violet-600 hover:bg-violet-700 text-white flex items-center justify-center gap-2"
                  >
                    <CheckCircle2 size={16} />
                    {editingId !== null ? "Update Requirement" : "Add Requirement"}
                  </Button>
                  <Button
                    onClick={() => {
                      setShowAddRequirement(false);
                      setEditingId(null);
                    }}
                    variant="outline"
                    className="flex-1"
                  >
                    Cancel
                  </Button>
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Action Buttons */}
      <div className="flex gap-3">
        <Button
          onClick={handleSubmit}
          disabled={submitting}
          className="flex-1 bg-violet-600 hover:bg-violet-700 text-white flex items-center justify-center gap-2"
        >
          {submitting ? (
            <>
              <Loader2 size={16} className="animate-spin" />
              Saving...
            </>
          ) : (
            <>
              <CheckCircle2 size={16} />
              Save Changes
            </>
          )}
        </Button>
        <Button onClick={onClose} variant="outline" className="flex-1">
          Cancel
        </Button>
      </div>
    </div>
  );
};
