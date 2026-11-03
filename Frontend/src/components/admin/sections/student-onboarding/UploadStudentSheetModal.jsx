import React, { useState, useRef } from "react";
import {
  X,
  Upload,
  Download,
  FileSpreadsheet,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Loader2,
  FileCheck,
} from "lucide-react";
import axios from "../../../../axiosConfig";

export default function UploadStudentSheetModal({
  isOpen,
  onClose,
  onImportComplete,
}) {
  const fileInputRef = useRef(null);
  const [selectedFile, setSelectedFile] = useState(null);
  const [validating, setValidating] = useState(false);
  const [validationResult, setValidationResult] = useState(null);
  const [activeTab, setActiveTab] = useState("valid"); // 'valid' | 'invalid'
  const [importing, setImporting] = useState(false);
  const [importSummary, setImportSummary] = useState(null);
  const [errorMsg, setErrorMsg] = useState("");

  if (!isOpen) return null;

  const handleDownloadTemplate = async () => {
    try {
      const response = await axios.get("/student-onboarding/template", {
        responseType: "blob",
      });
      const urlBlob = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement("a");
      link.href = urlBlob;
      link.setAttribute("download", "student_onboarding_sample_template.xlsx");
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(urlBlob);
    } catch (err) {
      alert("Failed to download sample template: " + (err.message || "Unknown error"));
    }
  };

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setSelectedFile(file);
    setValidationResult(null);
    setImportSummary(null);
    setErrorMsg("");
    setValidating(true);

    const formData = new FormData();
    formData.append("file", file);

    try {
      const res = await axios.post("/student-onboarding/validate-sheet", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      if (res.data?.success) {
        setValidationResult(res.data);
        setActiveTab(res.data.validCount > 0 ? "valid" : "invalid");
      }
    } catch (err) {
      const msg =
        err.response?.data?.message ||
        err.message ||
        "Failed to validate uploaded file";
      setErrorMsg(msg);
    } finally {
      setValidating(false);
    }
  };

  const handleBulkImport = async () => {
    if (!validationResult || !validationResult.validRecords?.length) return;

    setImporting(true);
    setErrorMsg("");

    try {
      const res = await axios.post("/student-onboarding/bulk-import", {
        students: validationResult.validRecords,
      });

      if (res.data?.success) {
        setImportSummary(res.data);
        if (onImportComplete) {
          onImportComplete(res.data);
        }
      }
    } catch (err) {
      const msg =
        err.response?.data?.message ||
        err.message ||
        "Failed to complete bulk import";
      setErrorMsg(msg);
    } finally {
      setImporting(false);
    }
  };

  const handleReset = () => {
    setSelectedFile(null);
    setValidationResult(null);
    setImportSummary(null);
    setErrorMsg("");
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="relative w-full max-w-3xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-5 sm:px-6 py-4 border-b border-slate-100 bg-gradient-to-r from-slate-50 to-indigo-50/30">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-xs">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Bulk Onboard Students
              </h3>
              <p className="text-xs text-slate-500 font-medium">
                Upload Excel (.xlsx, .xls) or CSV (.csv) sheet with student details
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition cursor-pointer"
            title="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-5 flex-1">
          {/* Download Sample Template Banner */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl bg-indigo-50/60 border border-indigo-100">
            <div>
              <h4 className="text-xs font-bold text-indigo-950 uppercase tracking-wide">
                Need the standard spreadsheet format?
              </h4>
              <p className="text-xs text-indigo-700 mt-0.5">
                Download the official sample template with headers: <strong>Student Name</strong>, <strong>Mobile Number</strong>, <strong>Email Address (Optional)</strong>, <strong>Admission Date</strong>.
              </p>
            </div>
            <button
              onClick={handleDownloadTemplate}
              type="button"
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-indigo-200 text-indigo-700 text-xs font-bold hover:bg-indigo-50 shadow-2xs transition shrink-0 cursor-pointer"
            >
              <Download className="w-4 h-4" />
              Download Sample Template
            </button>
          </div>

          {/* Upload Area */}
          {!importSummary && (
            <div>
              <input
                ref={fileInputRef}
                type="file"
                accept=".xlsx, .xls, .csv"
                onChange={handleFileChange}
                className="hidden"
                id="student-sheet-upload"
              />

              {!selectedFile ? (
                <label
                  htmlFor="student-sheet-upload"
                  className="flex flex-col items-center justify-center gap-3 p-8 border-2 border-dashed border-slate-300 hover:border-indigo-500 rounded-2xl bg-slate-50/50 hover:bg-indigo-50/20 transition cursor-pointer group"
                >
                  <div className="w-12 h-12 rounded-full bg-white shadow-sm border border-slate-200 flex items-center justify-center group-hover:scale-110 transition text-indigo-600">
                    <Upload className="w-6 h-6" />
                  </div>
                  <div className="text-center">
                    <p className="text-sm font-bold text-slate-800">
                      Click to upload student sheet or drag and drop
                    </p>
                    <p className="text-xs text-slate-500 mt-1">
                      Supports Excel (.xlsx, .xls) and CSV (.csv) up to 10MB
                    </p>
                  </div>
                </label>
              ) : (
                <div className="flex items-center justify-between p-3.5 rounded-xl border border-slate-200 bg-slate-50">
                  <div className="flex items-center gap-3">
                    <FileSpreadsheet className="w-6 h-6 text-indigo-600" />
                    <div>
                      <p className="text-xs font-bold text-slate-800">
                        {selectedFile.name}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {(selectedFile.size / 1024).toFixed(1)} KB
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={handleReset}
                    className="text-xs font-semibold text-rose-600 hover:text-rose-800 p-1.5 rounded-lg hover:bg-rose-50 transition cursor-pointer"
                  >
                    Change File
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Validating indicator */}
          {validating && (
            <div className="p-8 text-center bg-indigo-50/40 rounded-2xl border border-indigo-100 flex flex-col items-center justify-center gap-3">
              <Loader2 className="w-8 h-8 text-indigo-600 animate-spin" />
              <div>
                <p className="text-sm font-bold text-slate-800">
                  Validating Student Records...
                </p>
                <p className="text-xs text-slate-500 mt-0.5">
                  Checking phone formats, email validity, date formatting, and database duplicates.
                </p>
              </div>
            </div>
          )}

          {/* Error Message */}
          {errorMsg && (
            <div className="flex items-start gap-2.5 p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-rose-500" />
              <div className="flex-1 font-medium">{errorMsg}</div>
            </div>
          )}

          {/* Import Summary Success View */}
          {importSummary && (
            <div className="p-6 text-center bg-emerald-50/70 border border-emerald-200 rounded-2xl space-y-4">
              <div className="w-14 h-14 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <div>
                <h4 className="text-base font-bold text-emerald-950">
                  Import Process Completed
                </h4>
                <p className="text-xs text-emerald-800 mt-1">
                  Successfully imported{" "}
                  <strong>{importSummary.importedCount}</strong> student record(s) into the database.
                </p>
                {importSummary.skippedCount > 0 && (
                  <p className="text-xs text-amber-700 mt-1">
                    Skipped <strong>{importSummary.skippedCount}</strong> duplicate or invalid record(s).
                  </p>
                )}
              </div>

              <button
                onClick={onClose}
                className="px-5 py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-bold transition shadow-xs cursor-pointer"
              >
                Close & View Table
              </button>
            </div>
          )}

          {/* Validation Preview Tables */}
          {validationResult && !importSummary && (
            <div className="space-y-4">
              {/* Validation Summary Stat Cards */}
              <div className="grid grid-cols-3 gap-3">
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-center">
                  <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                    Total Rows
                  </span>
                  <p className="text-lg font-extrabold text-slate-800 mt-0.5">
                    {validationResult.totalRows}
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-center">
                  <span className="text-[11px] font-bold text-emerald-700 uppercase tracking-wider">
                    Valid Records
                  </span>
                  <p className="text-lg font-extrabold text-emerald-800 mt-0.5">
                    {validationResult.validCount}
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-center">
                  <span className="text-[11px] font-bold text-rose-700 uppercase tracking-wider">
                    Invalid Records
                  </span>
                  <p className="text-lg font-extrabold text-rose-800 mt-0.5">
                    {validationResult.invalidCount}
                  </p>
                </div>
              </div>

              {/* Tabs: Valid vs Invalid */}
              <div className="flex border-b border-slate-200 gap-4">
                <button
                  type="button"
                  onClick={() => setActiveTab("valid")}
                  className={`pb-2 text-xs font-bold transition border-b-2 cursor-pointer flex items-center gap-1.5 ${
                    activeTab === "valid"
                      ? "border-emerald-600 text-emerald-700"
                      : "border-transparent text-slate-500 hover:text-slate-800"
                  }`}
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Ready to Import ({validationResult.validCount})
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab("invalid")}
                  className={`pb-2 text-xs font-bold transition border-b-2 cursor-pointer flex items-center gap-1.5 ${
                    activeTab === "invalid"
                      ? "border-rose-600 text-rose-700"
                      : "border-transparent text-slate-500 hover:text-slate-800"
                  }`}
                >
                  <XCircle className="w-3.5 h-3.5" />
                  Invalid / Skipped ({validationResult.invalidCount})
                </button>
              </div>

              {/* Table: Valid Records */}
              {activeTab === "valid" && (
                <div>
                  {validationResult.validRecords.length === 0 ? (
                    <div className="p-6 text-center text-xs text-slate-400 bg-slate-50 rounded-xl border border-slate-200 italic">
                      No valid records found in the uploaded sheet.
                    </div>
                  ) : (
                    <div className="border border-slate-200 rounded-xl overflow-hidden max-h-60 overflow-y-auto">
                      <table className="w-full text-xs text-left">
                        <thead className="bg-slate-50 text-slate-500 uppercase text-[10px] font-semibold border-b border-slate-200 sticky top-0">
                          <tr>
                            <th className="px-3 py-2">Row</th>
                            <th className="px-3 py-2">Student Name</th>
                            <th className="px-3 py-2">Mobile Number</th>
                            <th className="px-3 py-2">Email Address</th>
                            <th className="px-3 py-2">Admission Date</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {validationResult.validRecords.map((r, i) => (
                            <tr key={i} className="hover:bg-slate-50/80">
                              <td className="px-3 py-2 font-mono text-slate-400">
                                #{r.rowNum}
                              </td>
                              <td className="px-3 py-2 font-semibold text-slate-800">
                                {r.student_name}
                              </td>
                              <td className="px-3 py-2 font-mono text-slate-600">
                                +91 {r.mobile_number}
                              </td>
                              <td className="px-3 py-2 text-slate-600">
                                {r.email || <span className="text-slate-400 italic">None</span>}
                              </td>
                              <td className="px-3 py-2 text-slate-600 font-mono">
                                {r.admission_date}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}

              {/* Table: Invalid Records with Error Reports */}
              {activeTab === "invalid" && (
                <div>
                  {validationResult.invalidRecords.length === 0 ? (
                    <div className="p-6 text-center text-xs text-emerald-700 bg-emerald-50 rounded-xl border border-emerald-200 font-semibold">
                      🎉 Excellent! All rows in this spreadsheet are valid.
                    </div>
                  ) : (
                    <div className="border border-rose-200 rounded-xl overflow-hidden max-h-60 overflow-y-auto">
                      <table className="w-full text-xs text-left">
                        <thead className="bg-rose-50 text-rose-700 uppercase text-[10px] font-semibold border-b border-rose-200 sticky top-0">
                          <tr>
                            <th className="px-3 py-2">Row</th>
                            <th className="px-3 py-2">Student Name</th>
                            <th className="px-3 py-2">Mobile</th>
                            <th className="px-3 py-2">Email</th>
                            <th className="px-3 py-2 text-rose-700">Failure Reason</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-rose-100">
                          {validationResult.invalidRecords.map((r, i) => (
                            <tr key={i} className="hover:bg-rose-50/50">
                              <td className="px-3 py-2 font-mono text-slate-400">
                                #{r.rowNum}
                              </td>
                              <td className="px-3 py-2 font-medium text-slate-700">
                                {r.student_name}
                              </td>
                              <td className="px-3 py-2 font-mono text-slate-600">
                                {r.mobile_number}
                              </td>
                              <td className="px-3 py-2 text-slate-600">
                                {r.email && r.email !== "N/A" ? (
                                  r.email
                                ) : (
                                  <span className="text-slate-400 italic">None</span>
                                )}
                              </td>
                              <td className="px-3 py-2 text-rose-700 font-medium">
                                {r.reason}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        {!importSummary && (
          <div className="flex items-center justify-between px-6 py-4 border-t border-slate-100 bg-slate-50">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-800 hover:bg-slate-200 rounded-xl transition cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={
                !validationResult ||
                validationResult.validCount === 0 ||
                importing ||
                validating
              }
              onClick={handleBulkImport}
              className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-md shadow-indigo-200 transition disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              {importing ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Importing ({validationResult?.validCount} records)...
                </>
              ) : (
                <>
                  <FileCheck className="w-4 h-4" />
                  Import {validationResult ? `${validationResult.validCount} Valid Records` : "Students"}
                </>
              )}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
