import React, { useState } from "react";
import { User, Edit3, Check, X } from "lucide-react";
import toast from "react-hot-toast";

interface editParticipant {
  id: string;
  name: string;
  company: string;
  cin: string;
  motif: string;
}

interface UpdateParticipantProps {
  participant: editParticipant;
  cancel: () => void;
  onSubmit: (data: editParticipant) => void;
}

const MotifOptions = [
  "Nouveau recrue",
  "recyclage",
  "Soutraitant",
  "anapec",
  "interimaire",
];

const UpdateParticipant: React.FC<UpdateParticipantProps> = ({
  participant,
  cancel,
  onSubmit,
}) => {
  const [formData, setFormData] = useState<editParticipant>({
    ...participant,
  });

  const [editingField, setEditingField] = useState<string | null>(null);
  const [tempValue, setTempValue] = useState<string>("");
  const [loading, setLoading] = useState(false);

  const handleEditClick = (field: string) => {
    setEditingField(field);
    setTempValue(formData[field as keyof editParticipant] as string);
  };

  const handleSaveClick = (field: string) => {
    setFormData({
      ...formData,
      [field]: tempValue,
    });
    setEditingField(null);
    setTempValue("");
  };

  const handleCancelClick = () => {
    setEditingField(null);
    setTempValue("");
  };

  const handleSubmit = async () => {
    setLoading(true);
    if (window && window.api) {
      const resp = await window.api.updateParticipant(formData);
      if (resp && resp.success) {
        toast.success("Participant updated successfully!");
        onSubmit(formData);
        cancel();
        setLoading(false);
        return;
      }
      toast.error(resp.message || "Failed to update participant. Please try again.");
      setLoading(false);
      cancel();
      return;
    }
    toast.error("Failed to update participant. Please try again.");
    setLoading(false);
    cancel();
  };

  const renderField = (
    field: string,
    label: string,
    value: string,
    type: "text" | "select" = "text",
    options?: string[]
  ) => {
    const isEditing = editingField === field;

    return (
      <div className="flex items-center space-x-2 p-2 bg-gray-50 rounded-md border">
        <div className="flex-1">
          <label className="block text-xs font-medium text-gray-700 mb-0.5">
            {label}
          </label>
          {isEditing ? (
            <div className="flex items-center space-x-1">
              {type === "select" ? (
                <select
                  value={tempValue}
                  onChange={(e) => setTempValue(e.target.value)}
                  className="flex-1 px-2 py-1 border border-orange-300 rounded focus:outline-none focus:ring-1 focus:ring-orange-500 text-xs"
                  autoFocus
                >
                  <option value="">Select {label.toLowerCase()}</option>
                  {options?.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  type={type}
                  value={tempValue}
                  onChange={(e) => setTempValue(e.target.value)}
                  className="flex-1 px-2 py-1 border border-orange-300 rounded focus:outline-none focus:ring-1 focus:ring-orange-500 text-xs"
                  placeholder={`Enter ${label.toLowerCase()}`}
                  autoFocus
                />
              )}
              <button
                onClick={() => handleSaveClick(field)}
                className="p-1 text-green-600 hover:bg-green-100 rounded transition-colors"
                title="Save"
              >
                <Check className="w-3 h-3" />
              </button>
              <button
                onClick={handleCancelClick}
                className="p-1 text-red-600 hover:bg-red-100 rounded transition-colors"
                title="Cancel"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          ) : (
            <div className="flex items-center justify-between">
              <span className="text-gray-900 font-medium text-sm">{value}</span>
              <button
                onClick={() => handleEditClick(field)}
                className="p-1 text-gray-500 hover:text-orange-600 hover:bg-orange-100 rounded transition-colors"
                title={`Edit ${label}`}
              >
                <Edit3 className="w-3 h-3" />
              </button>
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div
      className="fixed inset-0 flex items-center justify-center bg-black/50 backdrop-blur-sm z-50"
      onClick={() => cancel()}
    >
      <div
        className="w-full max-w-2xl mx-4 max-h-[90vh] overflow-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bg-white rounded-lg shadow-lg p-6 border-t-4 border-orange-500">
          <div>
            <h2 className="text-xl font-semibold text-gray-800 mb-4 flex items-center">
              <User className="w-5 h-5 mr-2 text-orange-500" />
              Update Participant Information
            </h2>

            <div className="space-y-2 grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* name */}
              {renderField("name", "participant nom", formData.name, "text")}

              {/* company */}
              {renderField("company", "entreprise", formData.company, "text")}
              {/* cin */}
              {renderField("cin", "CIN", formData.cin, "text")}
              {/* motif */}
              {renderField(
                "motif",
                "Motif",
                formData.motif,
                "select",
                MotifOptions
              )}
            </div>

            {/* Action Buttons */}
            <div className="mt-8 flex justify-end space-x-4">
              <button
                onClick={() => cancel()}
                className="px-6 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors font-medium"
              >
                Cancel
              </button>
              <button
                onClick={handleSubmit}
                className="px-6 py-2 bg-orange-500 text-white rounded-lg hover:bg-orange-600 transition-colors font-medium shadow-lg"
              >
                {loading ? "Updating..." : "Update User"}
                <svg
                  className="w-4 h-4 ml-2 inline"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M9 5l7 7-7 7"
                  />
                </svg>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default UpdateParticipant;
