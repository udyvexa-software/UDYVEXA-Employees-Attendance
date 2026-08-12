import React, { useState, useEffect } from "react";
import axios from "../../../axiosConfig";
import { PayslipTemplate } from "./PayslipTemplate";
import { printComponent } from "../../../utils/print";

const NormalPayrollView = () => {
  const [payslips, setPayslips] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selectedPayslip, setSelectedPayslip] = useState(null);
  const [downloading, setDownloading] = useState(false);

  const fetchMyPayslips = async () => {
    setLoading(true);
    try {
      const res = await axios.get("/payroll/payslips/my");
      setPayslips(res.data);
    } catch (err) {
      console.error("Error fetching my payslips:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMyPayslips();
  }, []);

  useEffect(() => {
    if (!selectedPayslip) return;

    const timer = setTimeout(async () => {
      await downloadPayslipPdf(
        "payslip-pdf",
        `${selectedPayslip.employee.name}-${selectedPayslip.month}.pdf`,
      );

      setSelectedPayslip(null);
      setDownloading(false);
    }, 0);

    return () => clearTimeout(timer);
  }, [selectedPayslip]);

  const handleDownload = (payslip) => {
    const templateData = {
      company: { name: "AspireNext", address: "Hyderabad, India" },
      month: payslip.month,
      employee: {
        name: payslip.payrollMemberId?.adminId?.name,
        code: payslip.payrollMemberId?.employeeCode,
        pan: payslip.payrollMemberId?.pan,
        uan: payslip.payrollMemberId?.uan,
        doj: new Date(payslip.payrollMemberId?.doj).toLocaleDateString(),
        gender: payslip.payrollMemberId?.gender,
        bank: payslip.payrollMemberId?.bank,
        account: payslip.payrollMemberId?.accountNumber,
        totalDays: payslip.totalDays,
        payableDays: payslip.payableDays,
      },
      earnings: payslip.earnings,
      deductions: payslip.deductions,
      summary: {
        gross: payslip.summary.gross,
        deductions: payslip.summary.totalDeductions,
        net: payslip.summary.net,
      },
    };

    printComponent(<PayslipTemplate {...templateData} />);
  };

  return (
    <div>
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-xl font-bold">My Payslips</h2>
      </div>
      {loading ?
        <p>Loading payslips...</p>
      : <div className="bg-white shadow-md rounded-lg overflow-x-auto">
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
              {payslips.map((payslip) => (
                <tr key={payslip._id}>
                  <td className="px-6 py-4 whitespace-nowrap">
                    {payslip.payrollMemberId?.adminId?.name}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    {payslip.month}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    {payslip.summary.net}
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
              ))}
            </tbody>
          </table>
        </div>
      }

      {selectedPayslip && (
        <div style={{ position: "fixed", left: "-9999px", top: 0 }}>
          <PayslipTemplate {...selectedPayslip} />
        </div>
      )}
      {downloading && (
        <div className="fixed inset-0 z-[9999] bg-black/30 flex items-center justify-center">
          <div className="bg-white px-6 py-4 rounded-lg shadow-lg text-sm font-semibold">
            Generating payslip… Please wait
          </div>
        </div>
      )}
    </div>
  );
};

export default NormalPayrollView;
