import React, { useState, useEffect } from "react";
import axios from "../../../axiosConfig";
import { PayslipTemplate } from "./PayslipTemplate";
import { printComponent } from "../../../utils/print";

const formatDoj = (doj) => {
  if (!doj) return "—";
  const d = new Date(doj);
  return isNaN(d.getTime()) ? "—" : d.toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata" });
};

const NormalPayrollView = () => {
  const [payslips, setPayslips] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const fetchMyPayslips = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await axios.get("/payroll/payslips/my");
      setPayslips(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      console.error("Error fetching my payslips:", err);
      setError(err.response?.data?.message || "Failed to load your payslips.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMyPayslips();
  }, []);

  const handleDownload = (payslip) => {
    const templateData = {
      company: {
        name: "UDYVEXA",
        address1: "HITECH CITY, Kondapur",
        address2: "Hyderabad, India",
      },
      month: payslip.month,
      employee: {
        name: payslip.payrollMemberId?.adminId?.name || payslip.payrollMemberId?.name || "Employee",
        code: payslip.payrollMemberId?.employeeCode,
        pan: payslip.payrollMemberId?.pan,
        uan: payslip.payrollMemberId?.uan,
        doj: formatDoj(payslip.payrollMemberId?.doj),
        gender: payslip.payrollMemberId?.gender,
        bank: payslip.payrollMemberId?.bank,
        account: payslip.payrollMemberId?.accountNumber,
        totalDays: payslip.totalDays,
        payableDays: payslip.payableDays,
      },
      earnings: payslip.earnings || [],
      deductions: payslip.deductions || [],
      summary: {
        gross: payslip.summary?.gross ?? 0,
        deductions: payslip.summary?.totalDeductions ?? 0,
        net: payslip.summary?.net ?? 0,
      },
    };

    printComponent(<PayslipTemplate {...templateData} />);
  };

  return (
    <div>
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-xl font-bold">My Payslips</h2>
      </div>
      {error && (
        <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm flex items-center justify-between">
          <span>{error}</span>
          <button
            type="button"
            onClick={fetchMyPayslips}
            className="text-xs font-semibold underline cursor-pointer"
          >
            Retry
          </button>
        </div>
      )}
      {loading ? (
        <p className="text-sm text-slate-500">Loading payslips...</p>
      ) : (
        <div className="bg-white shadow-md rounded-lg overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Name
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Month
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Net Salary
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {payslips.length > 0 ? (
                payslips.map((payslip, idx) => (
                  <tr key={payslip._id || payslip.id || idx}>
                    <td className="px-6 py-4 whitespace-nowrap">
                      {payslip.payrollMemberId?.adminId?.name || payslip.payrollMemberId?.name || "Employee"}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      {payslip.month}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      {payslip.summary?.net ?? 0}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => handleDownload(payslip)}
                        className="text-blue-600 hover:text-blue-900 cursor-pointer"
                      >
                        Download
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="4" className="px-6 py-8 text-center text-sm text-slate-500">
                    No payslips found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default NormalPayrollView;
