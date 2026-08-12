import React, { memo } from "react";
import { X, User, FileText, ShoppingBag, Plus, Trash2, Check } from "lucide-react";

const AddUserModal = memo(
  ({
    isModalOpen,
    closeModal,
    editingId,
    formData,
    setFormData,
    items = [],
    setItems,
    handleSave,
  }) => {
    if (!isModalOpen) return null;

    const updateForm = (name, value) =>
      setFormData((prev) => ({ ...prev, [name]: value }));

    const updateItem = (id, key, value) => {
      setItems((prev) =>
        prev.map((item) => (item.id === id ? { ...item, [key]: value } : item)),
      );
    };

    const addItem = () => {
      setItems((prev) => [
        ...prev,
        { id: Date.now(), description: "", qty: 1, rate: 0 },
      ]);
    };

    const removeItem = (id) =>
      setItems((prev) => prev.filter((i) => i.id !== id));

    const subtotal = items.reduce((sum, i) => sum + (Number(i.qty) || 0) * (Number(i.rate) || 0), 0);
    const total = subtotal - (Number(formData.discount) || 0);

    const formatDateForInput = (val) => {
      if (!val) return "";
      if (val instanceof Date) return val.toISOString().split("T")[0];
      if (typeof val === "string" && val.includes("T")) return val.split("T")[0];
      return val;
    };

    return (
      <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4 sm:p-6 overflow-y-auto">
        <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden border border-slate-200 animate-in fade-in zoom-in-95 duration-200 my-auto">
          {/* HEADER */}
          <div className="flex justify-between items-center px-6 py-4 border-b border-slate-200 bg-slate-50/50 shrink-0">
            <div>
              <h2 className="text-xl font-bold text-slate-800">
                {editingId ? "Edit Credit Note" : "Create Credit Note"}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Fill in the details below to generate a new credit note.
              </p>
            </div>
            <button
              type="button"
              onClick={closeModal}
              className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-full transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* BODY */}
          <div className="flex-1 overflow-y-auto p-6 space-y-6">
            {/* TOP SECTION: 2 COLUMNS */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* ADMISSION DETAILS */}
              <div className="bg-slate-50/70 p-5 rounded-xl border border-slate-200/80 space-y-4">
                <h3 className="text-xs font-semibold text-indigo-700 uppercase tracking-wider flex items-center gap-2 border-b border-slate-200/60 pb-2">
                  <User className="w-4 h-4 text-indigo-500" /> Admission Details
                </h3>
                <div className="space-y-3">
                  <div>
                    <label className="text-xs font-semibold text-slate-700 block mb-1">
                      Student Name
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Rahul Kumar"
                      value={formData.studentName || ""}
                      onChange={(e) => updateForm("studentName", e.target.value)}
                      className="w-full h-10 px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none transition-all placeholder:text-slate-400"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-700 block mb-1">
                      Admission ID
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. ADM-10245"
                      value={formData.admissionId || ""}
                      onChange={(e) => updateForm("admissionId", e.target.value)}
                      className="w-full h-10 px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none transition-all placeholder:text-slate-400"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-700 block mb-1">
                      Date of Admission
                    </label>
                    <input
                      type="date"
                      value={formatDateForInput(formData.date)}
                      onChange={(e) => updateForm("date", e.target.value)}
                      className="w-full h-10 px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none transition-all"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-700 block mb-1">
                      Program Name
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Full Stack Development"
                      value={formData.programName || ""}
                      onChange={(e) => updateForm("programName", e.target.value)}
                      className="w-full h-10 px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none transition-all placeholder:text-slate-400"
                    />
                  </div>
                </div>
              </div>

              {/* CREDIT NOTE DETAILS */}
              <div className="bg-slate-50/70 p-5 rounded-xl border border-slate-200/80 space-y-4">
                <h3 className="text-xs font-semibold text-purple-700 uppercase tracking-wider flex items-center gap-2 border-b border-slate-200/60 pb-2">
                  <FileText className="w-4 h-4 text-purple-500" /> Credit Note Details
                </h3>
                <div className="space-y-3">
                  <div>
                    <label className="text-xs font-semibold text-slate-700 block mb-1">
                      Credit Note Number
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. CN-2026-001"
                      value={formData.creditNoteNumber || ""}
                      onChange={(e) => updateForm("creditNoteNumber", e.target.value)}
                      className="w-full h-10 px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none transition-all placeholder:text-slate-400"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-700 block mb-1">
                      Credit Date
                    </label>
                    <input
                      type="date"
                      value={formatDateForInput(formData.creditDate)}
                      onChange={(e) => updateForm("creditDate", e.target.value)}
                      className="w-full h-10 px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none transition-all"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-700 block mb-1">
                      Bill To
                    </label>
                    <textarea
                      rows={2}
                      placeholder="Billing address or recipient info..."
                      value={formData.billTo || ""}
                      onChange={(e) => updateForm("billTo", e.target.value)}
                      className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none transition-all resize-none placeholder:text-slate-400"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-700 block mb-1">
                      Subject
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Fee Adjustment"
                      value={formData.subject || ""}
                      onChange={(e) => updateForm("subject", e.target.value)}
                      className="w-full h-10 px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none transition-all placeholder:text-slate-400"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* LINE ITEMS */}
            <div className="bg-slate-50/70 p-5 rounded-xl border border-slate-200/80 space-y-4">
              <div className="flex justify-between items-center border-b border-slate-200/60 pb-2">
                <h3 className="text-xs font-semibold text-slate-700 uppercase tracking-wider flex items-center gap-2">
                  <ShoppingBag className="w-4 h-4 text-slate-500" /> Line Items
                </h3>
                <button
                  type="button"
                  onClick={addItem}
                  className="px-3 py-1.5 bg-indigo-50 text-indigo-600 border border-indigo-200 rounded-lg text-xs font-semibold hover:bg-indigo-100 transition-colors flex items-center gap-1.5"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Item
                </button>
              </div>

              <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
                <table className="w-full text-sm text-left border-collapse">
                  <thead className="bg-slate-100/80 text-slate-600 text-xs uppercase font-semibold border-b border-slate-200">
                    <tr>
                      <th className="py-2.5 px-3">Description</th>
                      <th className="py-2.5 px-3 w-28 text-center">Qty</th>
                      <th className="py-2.5 px-3 w-36 text-right">Rate (₹)</th>
                      <th className="py-2.5 px-3 w-36 text-right">Amount (₹)</th>
                      <th className="py-2.5 px-3 w-16 text-center">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {items.map((item) => (
                      <tr key={item.id} className="hover:bg-slate-50/50">
                        <td className="p-2">
                          <input
                            type="text"
                            placeholder="Item Description"
                            value={item.description || ""}
                            onChange={(e) =>
                              updateItem(item.id, "description", e.target.value)
                            }
                            className="w-full h-9 px-2.5 text-sm border border-slate-300 rounded-md focus:ring-1 focus:ring-indigo-500 outline-none placeholder:text-slate-400"
                          />
                        </td>
                        <td className="p-2">
                          <input
                            type="number"
                            min={1}
                            value={item.qty}
                            onChange={(e) =>
                              updateItem(item.id, "qty", parseInt(e.target.value) || 1)
                            }
                            className="w-full h-9 px-2 text-sm text-center border border-slate-300 rounded-md focus:ring-1 focus:ring-indigo-500 outline-none"
                          />
                        </td>
                        <td className="p-2">
                          <input
                            type="number"
                            min={0}
                            value={item.rate}
                            onChange={(e) =>
                              updateItem(item.id, "rate", parseFloat(e.target.value) || 0)
                            }
                            className="w-full h-9 px-2.5 text-sm text-right border border-slate-300 rounded-md focus:ring-1 focus:ring-indigo-500 outline-none"
                          />
                        </td>
                        <td className="p-2 text-right font-medium text-slate-700">
                          ₹ {((Number(item.qty) || 0) * (Number(item.rate) || 0)).toLocaleString("en-IN")}
                        </td>
                        <td className="p-2 text-center">
                          <button
                            type="button"
                            onClick={() => removeItem(item.id)}
                            className="p-1.5 text-red-500 hover:bg-red-50 rounded-md transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* TOTALS SUMMARY */}
            <div className="flex justify-end">
              <div className="w-full sm:w-80 bg-slate-50/70 p-4 rounded-xl border border-slate-200/80 space-y-3">
                <div className="flex justify-between text-xs text-slate-600">
                  <span>Subtotal</span>
                  <span className="font-semibold text-slate-800">
                    ₹ {subtotal.toLocaleString("en-IN")}
                  </span>
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">
                    Discount (₹)
                  </label>
                  <input
                    type="number"
                    min={0}
                    placeholder="0"
                    value={formData.discount || 0}
                    onChange={(e) =>
                      updateForm("discount", parseFloat(e.target.value) || 0)
                    }
                    className="w-full h-9 px-2.5 text-sm text-right bg-white border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none"
                  />
                </div>
                <div className="pt-2 border-t border-slate-200 flex justify-between items-center text-sm font-bold text-slate-800">
                  <span>Total Amount</span>
                  <span className="text-base text-indigo-700">
                    ₹ {total.toLocaleString("en-IN")}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* FOOTER */}
          <div className="flex justify-end gap-3 px-6 py-4 border-t border-slate-200 bg-slate-50/50 shrink-0">
            <button
              type="button"
              onClick={closeModal}
              className="px-4 py-2 bg-white border border-slate-300 text-slate-700 rounded-lg text-sm font-semibold hover:bg-slate-50 transition-colors shadow-xs"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="px-5 py-2 bg-indigo-600 text-white rounded-lg text-sm font-semibold hover:bg-indigo-700 transition-colors shadow-sm flex items-center gap-1.5"
            >
              <Check className="w-4 h-4" /> Save Credit Note
            </button>
          </div>
        </div>
      </div>
    );
  },
);

export default AddUserModal;
