import React, { useState, useEffect } from "react";
import axios from "../../../axiosConfig";
import GeneratePayslipModal from "./GeneratePayslipModal";
import { PayslipTemplate } from "./PayslipTemplate";
import { printComponent } from "../../../utils/print";
import { getCache, setCache, invalidateCache } from "../../../utils/apiCache";
import { TableSkeleton } from "../layout/SkeletonLoader";
import RefreshingIndicator from "../layout/RefreshingIndicator";

const formatDoj = (doj) => {
  if (!doj) return "—";
  const d = new Date(doj);
  return isNaN(d.getTime()) ? "—" : d.toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata" });
};

const PayslipsTab = () => {
  const cacheKey = "payroll:payslips";
  const initialCache = getCache(cacheKey);
  const hasCache = !!initialCache;

  const [payslips, setPayslips] = useState(() => initialCache || []);
  const [loading, setLoading] = useState(!hasCache);
  const [refreshing, setRefreshing] = useState(hasCache);
  const [error, setError] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);

  const fetchPayslips = async () => {
    const cached = getCache(cacheKey);
    if (!cached) setLoading(true);
    else setRefreshing(true);
    setError("");

    try {
      const res = await axios.get("/payroll/payslips");
      const dataList = Array.isArray(res.data) ? res.data : [];
      setCache(cacheKey, dataList);
      setPayslips(dataList);
    } catch (err) {
      console.error("Error fetching payslips:", err);
      setError(err.response?.data?.message || "Failed to load payslips.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchPayslips();
  }, []);

  const handlePayslipGenerated = () => {
    invalidateCache(cacheKey);
    fetchPayslips();
  };

  const handleDownload = (payslip) => {
    const templateData = {
      company: {
        name: "UDYVEXA",
        address2: "Hyderabad, India",
        address1: "HITECH CITY, Kondapur",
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
        <div className="flex items-center gap-3">
          <h2 className="text-xl font-bold">Generated Payslips</h2>
          <RefreshingIndicator refreshing={refreshing} />
        </div>
        <button
          onClick={() => setIsModalOpen(true)}
          className="bg-green-500 text-white px-4 py-2 rounded-lg"
        >
          Generate Payslip
        </button>
      </div>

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
            {loading && payslips.length === 0 ? (
              <tr>
                <td colSpan="4" className="p-6">
                  <TableSkeleton columns={4} rows={5} showHeader={false} />
                </td>
              </tr>
            ) : payslips.length > 0 ? (
              payslips.map((payslip) => (
                <tr key={payslip._id}>
                  <td className="px-6 py-4 whitespace-nowrap">
                    {payslip.payrollMemberId?.adminId?.name}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    {payslip.month}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    {payslip.summary?.net}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <button
                      onClick={() => handleDownload(payslip)}
                      className="text-blue-600 hover:text-blue-900"
                    >
                      Download
                    </button>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan="4" className="p-8 text-center text-slate-500">
                  No payslips found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <GeneratePayslipModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onPayslipGenerated={handlePayslipGenerated}
      />
      {error && (
        <div className="mt-4 p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm flex items-center justify-between">
          <span>{error}</span>
          <button
            type="button"
            onClick={fetchPayslips}
            className="text-xs font-semibold underline cursor-pointer"
          >
            Retry
          </button>
        </div>
      )}
    </div>
  );
};

export default PayslipsTab;
