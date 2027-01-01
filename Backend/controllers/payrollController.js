import { supabase } from "../config/supabaseClient.js";
import {
  extractAdminProfileFields,
  isMissingEmployeeColumnError,
} from "../utils/adminProfileFields.js";

const formatPayrollMember = (pm) => {
  if (!pm) return null;
  const adminInfo = typeof pm.admin === "object" ? pm.admin : null;
  const allowances = pm.allowances || {};
  const deductions = pm.deductions || {};
  const details = allowances.details || pm.details || {};

  const baseSalary = Number(pm.base_salary || pm.baseSalary || pm.basic_salary || pm.basicSalary || 0);
  const empName = adminInfo?.name || pm.name || pm.admin_name || details.name || "N/A";
  const empEmail = adminInfo?.email || pm.email || pm.admin_email || details.email || "N/A";

  const houseRentAllowance = Number(allowances.houseRentAllowance || allowances.hra || 0);
  const specialAllowance = Number(allowances.specialAllowance || allowances.special || 0);
  const employerPF = Number(allowances.employerPF || 0);
  const employeePF = Number(deductions.employeePF || deductions.pf || 0);
  const professionalTax = Number(deductions.professionalTax || deductions.pt || 0);
  const incomeTax = Number(deductions.incomeTax || deductions.it || 0);
  const grossMonthlySalary = Number(
    allowances.grossMonthlySalary ?? baseSalary + houseRentAllowance + specialAllowance
  );
  const monthlyGrossCTC = Number(
    allowances.monthlyGrossCTC ?? grossMonthlySalary + employerPF
  );
  const annualCTC = Number(allowances.annualCTC ?? monthlyGrossCTC * 12);
  const netSalaryVal = Number(pm.net_salary || pm.netSalary || 0);
  const annualNetSalary = Number(allowances.annualNetSalary ?? netSalaryVal * 12);
  const pfMode = allowances.pfMode === "full_basic" ? "full_basic" : "cap";

  return {
    _id: pm.id,
    id: pm.id,
    adminId: adminInfo
      ? { _id: adminInfo.id, id: adminInfo.id, name: adminInfo.name, email: adminInfo.email }
      : { _id: pm.admin_id, id: pm.admin_id, name: empName, email: empEmail },
    name: empName,
    email: empEmail,
    baseSalary: baseSalary,
    basicSalary: baseSalary,
    employeeCode: pm.employee_code || details.employeeCode || pm.employeeCode || "",
    pan: pm.pan || details.pan || "",
    uan: pm.uan || details.uan || "",
    doj: pm.doj || details.doj || "",
    gender: pm.gender || details.gender || "Male",
    bank: pm.bank || details.bank || "",
    accountNumber: pm.account_number || details.accountNumber || pm.accountNumber || "",
    houseRentAllowance,
    specialAllowance,
    employerPF,
    grossMonthlySalary,
    monthlyGrossCTC,
    annualCTC,
    annualNetSalary,
    pfMode,
    employeePF,
    professionalTax,
    incomeTax,
    allowances: allowances,
    deductions: deductions,
    details: details,
    netSalary: netSalaryVal,
    payslips: pm.payslips || [],
    createdAt: pm.created_at,
    updatedAt: pm.updated_at,
  };
};

export const getAdminsNotInPayroll = async (req, res) => {
  try {
    let { data: allAdmins, error: adminErr } = await supabase
      .from("admins")
      .select("id, name, email, employee_id, doj, permissions");

    if (isMissingEmployeeColumnError(adminErr)) {
      const fallback = await supabase
        .from("admins")
        .select("id, name, email, permissions");
      allAdmins = fallback.data;
      adminErr = fallback.error;
    }

    if (adminErr) throw adminErr;

    const { data: payrollMembers } = await supabase.from("payroll_members").select("admin_id");

    const inPayrollSet = new Set((payrollMembers || []).map((pm) => pm.admin_id));
    const notInPayroll = (allAdmins || [])
      .filter((a) => !inPayrollSet.has(a.id))
      .map((a) => {
        const { employeeId, doj } = extractAdminProfileFields(a);
        return {
          _id: a.id,
          id: a.id,
          name: a.name,
          email: a.email,
          employeeId,
          doj,
        };
      });

    res.json(notInPayroll);
  } catch (error) {
    console.error("Error fetching admins not in payroll:", error);
    res.status(500).json({ message: "Server error" });
  }
};

export const addPayrollMember = async (req, res) => {
  try {
    const {
      adminId,
      baseSalary,
      basicSalary,
      allowances,
      deductions,
      netSalary,
      employeeCode,
      pan,
      uan,
      doj,
      gender,
      bank,
      accountNumber,
      houseRentAllowance,
      specialAllowance,
      employerPF,
      annualCTC,
      monthlyGrossCTC,
      grossMonthlySalary,
      annualNetSalary,
      pfMode,
      employeePF,
      professionalTax,
      incomeTax,
      name,
    } = req.body;

    const { data: existing } = await supabase
      .from("payroll_members")
      .select("id")
      .eq("admin_id", adminId)
      .maybeSingle();

    if (existing) {
      return res.status(409).json({ message: "This admin is already a payroll member." });
    }

    const salaryVal = Number(basicSalary ?? baseSalary ?? 0);
    const hraVal = Number(houseRentAllowance ?? allowances?.houseRentAllowance ?? 0);
    const specialVal = Number(specialAllowance ?? allowances?.specialAllowance ?? 0);
    const empPFVal = Number(employerPF ?? allowances?.employerPF ?? 0);
    const grossVal = Number(grossMonthlySalary ?? salaryVal + hraVal + specialVal);
    const monthlyCTCVal = Number(monthlyGrossCTC ?? grossVal + empPFVal);
    const annualCTCVal = Number(annualCTC ?? monthlyCTCVal * 12);
    const eePFVal = Number(employeePF ?? deductions?.employeePF ?? 0);
    const ptVal = Number(professionalTax ?? deductions?.professionalTax ?? 0);
    const itVal = Number(incomeTax ?? deductions?.incomeTax ?? 0);
    const computedNet = Number(
      netSalary !== undefined ? netSalary : Math.max(0, grossVal - (eePFVal + ptVal + itVal))
    );
    const annualNetVal = Number(annualNetSalary ?? computedNet * 12);
    const resolvedPfMode = pfMode === "full_basic" ? "full_basic" : "cap";

    const detailsObj = {
      employeeCode: employeeCode || "",
      pan: pan || "",
      uan: uan || "",
      doj: doj || "",
      gender: gender || "Male",
      bank: bank || "",
      accountNumber: accountNumber || "",
      name: name || "",
    };

    const mergedAllowances = {
      ...(typeof allowances === "object" ? allowances : {}),
      houseRentAllowance: hraVal,
      specialAllowance: specialVal,
      employerPF: empPFVal,
      grossMonthlySalary: grossVal,
      monthlyGrossCTC: monthlyCTCVal,
      annualCTC: annualCTCVal,
      annualNetSalary: annualNetVal,
      pfMode: resolvedPfMode,
      details: detailsObj,
    };

    const mergedDeductions = deductions || {
      employeePF: eePFVal,
      professionalTax: ptVal,
      incomeTax: itVal,
    };

    const { data: created, error } = await supabase
      .from("payroll_members")
      .insert([
        {
          admin_id: adminId,
          base_salary: salaryVal,
          allowances: mergedAllowances,
          deductions: mergedDeductions,
          net_salary: computedNet,
          payslips: [],
        },
      ])
      .select("*, admin:admins(id, name, email)")
      .single();

    if (error) throw error;
    res.status(201).json(formatPayrollMember(created));
  } catch (error) {
    console.error("Error adding payroll member:", error);
    res.status(500).json({ message: error.message || "Server error" });
  }
};

export const getPayrollMembers = async (req, res) => {
  try {
    const { data: members, error } = await supabase
      .from("payroll_members")
      .select("*, admin:admins(id, name, email)")
      .order("created_at", { ascending: false });

    if (error) throw error;

    // Admin lookup fallback for any records where admin relation is null
    const missingAdminIds = Array.from(
      new Set(
        (members || [])
          .filter((pm) => !pm.admin && pm.admin_id)
          .map((pm) => pm.admin_id)
      )
    );

    let adminMap = {};
    if (missingAdminIds.length > 0) {
      try {
        const { data: adminsData } = await supabase
          .from("admins")
          .select("id, name, email")
          .in("id", missingAdminIds);

        (adminsData || []).forEach((adm) => {
          adminMap[adm.id] = adm;
        });
      } catch (admErr) {
        console.error("Error fetching admin lookup for payroll members:", admErr);
      }
    }

    const formattedMembers = (members || []).map((pm) => {
      const copy = { ...pm };
      if (!copy.admin && adminMap[copy.admin_id]) {
        copy.admin = adminMap[copy.admin_id];
      }
      return formatPayrollMember(copy);
    });

    res.json(formattedMembers);
  } catch (error) {
    console.error("Error fetching payroll members:", error);
    res.status(500).json({ message: error.message || "Server error" });
  }
};

export const updatePayrollMember = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      baseSalary,
      basicSalary,
      allowances,
      deductions,
      netSalary,
      payslips,
      employeeCode,
      pan,
      uan,
      doj,
      gender,
      bank,
      accountNumber,
      houseRentAllowance,
      specialAllowance,
      employerPF,
      annualCTC,
      monthlyGrossCTC,
      grossMonthlySalary,
      annualNetSalary,
      pfMode,
      employeePF,
      professionalTax,
      incomeTax,
    } = req.body;

    const salaryVal = Number(basicSalary ?? baseSalary ?? 0);

    const { data: existingMember } = await supabase
      .from("payroll_members")
      .select("allowances, deductions")
      .eq("id", id)
      .maybeSingle();

    const prevAllowances = existingMember?.allowances || {};
    const prevDeductions = existingMember?.deductions || {};
    const hraVal = Number(houseRentAllowance ?? allowances?.houseRentAllowance ?? prevAllowances.houseRentAllowance ?? 0);
    const specialVal = Number(specialAllowance ?? allowances?.specialAllowance ?? prevAllowances.specialAllowance ?? 0);
    const empPFVal = Number(employerPF ?? allowances?.employerPF ?? prevAllowances.employerPF ?? 0);
    const grossVal = Number(grossMonthlySalary ?? salaryVal + hraVal + specialVal);
    const monthlyCTCVal = Number(monthlyGrossCTC ?? grossVal + empPFVal);
    const annualCTCVal = Number(annualCTC ?? monthlyCTCVal * 12);
    const eePFVal = Number(employeePF ?? deductions?.employeePF ?? prevDeductions.employeePF ?? 0);
    const ptVal = Number(professionalTax ?? deductions?.professionalTax ?? prevDeductions.professionalTax ?? 0);
    const itVal = Number(incomeTax ?? deductions?.incomeTax ?? prevDeductions.incomeTax ?? 0);
    const computedNet = Number(
      netSalary !== undefined ? netSalary : Math.max(0, grossVal - (eePFVal + ptVal + itVal))
    );
    const annualNetVal = Number(annualNetSalary ?? computedNet * 12);
    const resolvedPfMode =
      pfMode !== undefined
        ? pfMode === "full_basic"
          ? "full_basic"
          : "cap"
        : prevAllowances.pfMode === "full_basic"
          ? "full_basic"
          : "cap";

    const detailsObj = {
      employeeCode: employeeCode || "",
      pan: pan || "",
      uan: uan || "",
      doj: doj || "",
      gender: gender || "Male",
      bank: bank || "",
      accountNumber: accountNumber || "",
      name: prevAllowances.details?.name || "",
    };

    const mergedAllowances = {
      ...prevAllowances,
      ...(typeof allowances === "object" ? allowances : {}),
      houseRentAllowance: hraVal,
      specialAllowance: specialVal,
      employerPF: empPFVal,
      grossMonthlySalary: grossVal,
      monthlyGrossCTC: monthlyCTCVal,
      annualCTC: annualCTCVal,
      annualNetSalary: annualNetVal,
      pfMode: resolvedPfMode,
      details: detailsObj,
    };

    const mergedDeductions = deductions || {
      employeePF: eePFVal,
      professionalTax: ptVal,
      incomeTax: itVal,
    };

    const updatePayload = {
      base_salary: salaryVal,
      allowances: mergedAllowances,
      deductions: mergedDeductions,
      net_salary: computedNet,
      updated_at: new Date().toISOString(),
    };

    if (payslips !== undefined) updatePayload.payslips = payslips;

    const { data: updated, error } = await supabase
      .from("payroll_members")
      .update(updatePayload)
      .eq("id", id)
      .select("*, admin:admins(id, name, email)")
      .single();

    if (error || !updated) {
      return res.status(404).json({ message: "Payroll member not found." });
    }
    res.json(formatPayrollMember(updated));
  } catch (error) {
    console.error("Error updating payroll member:", error);
    res.status(500).json({ message: "Server error" });
  }
};

export const deletePayrollMember = async (req, res) => {
  try {
    const { id } = req.params;

    const { data: existing, error: findErr } = await supabase
      .from("payroll_members")
      .select("id")
      .eq("id", id)
      .single();

    if (findErr || !existing) {
      return res.status(404).json({ message: "Payroll member not found." });
    }

    const { error: deleteErr } = await supabase
      .from("payroll_members")
      .delete()
      .eq("id", id);

    if (deleteErr) throw deleteErr;

    res.json({ message: "Payroll member deleted successfully." });
  } catch (error) {
    console.error("Error deleting payroll member:", error);
    res.status(500).json({ message: "Failed to delete payroll member." });
  }
};

export const createPayslip = async (req, res) => {
  try {
    const { payrollMemberId, ...payslipData } = req.body || {};
    if (!payrollMemberId) {
      return res.status(400).json({ message: "payrollMemberId is required" });
    }
    if (!payslipData.month || !/^\d{4}-\d{2}$/.test(String(payslipData.month))) {
      return res.status(400).json({ message: "Valid month (YYYY-MM) is required" });
    }

    const { data: member } = await supabase
      .from("payroll_members")
      .select("*")
      .eq("id", payrollMemberId)
      .single();

    if (!member) {
      return res.status(404).json({ message: "Payroll member not found" });
    }

    const payslips = Array.isArray(member.payslips) ? [...member.payslips] : [];
    const newPayslip = {
      _id: Math.random().toString(36).slice(2, 11),
      ...payslipData,
      isAssigned: false,
      assignedAt: null,
      revokedAt: null,
      assignedCount: 0,
      createdAt: new Date().toISOString(),
    };
    payslips.push(newPayslip);

    const { error } = await supabase
      .from("payroll_members")
      .update({ payslips, updated_at: new Date().toISOString() })
      .eq("id", payrollMemberId);

    if (error) throw error;
    res.status(201).json(newPayslip);
  } catch (error) {
    console.error("Error creating payslip:", error);
    res.status(500).json({ message: "Server error" });
  }
};

export const getPayslips = async (req, res) => {
  try {
    const { data: members, error } = await supabase
      .from("payroll_members")
      .select("*, admin:admins(id, name, email)");

    if (error) throw error;

    const missingAdminIds = Array.from(
      new Set(
        (members || [])
          .filter((pm) => !pm.admin && pm.admin_id)
          .map((pm) => pm.admin_id)
      )
    );

    let adminMap = {};
    if (missingAdminIds.length > 0) {
      const { data: adminsData } = await supabase
        .from("admins")
        .select("id, name, email")
        .in("id", missingAdminIds);
      (adminsData || []).forEach((adm) => {
        adminMap[adm.id] = adm;
      });
    }

    const payslips = [];
    (members || []).forEach((m) => {
      const copy = !m.admin && adminMap[m.admin_id] ? { ...m, admin: adminMap[m.admin_id] } : m;
      const ps = Array.isArray(copy.payslips) ? copy.payslips : [];
      const formattedMember = formatPayrollMember(copy);
      ps.forEach((p) => {
        payslips.push({
          ...p,
          payrollMemberId: formattedMember,
        });
      });
    });

    payslips.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));

    res.json(payslips);
  } catch (error) {
    console.error("Error fetching payslips:", error);
    res.status(500).json({ message: "Server error" });
  }
};

export const updatePayslipPermission = async (req, res) => {
  try {
    const { memberId, payslipId } = req.params;
    const { isAssigned } = req.body || {};

    if (typeof isAssigned !== "boolean") {
      return res.status(400).json({ message: "isAssigned boolean is required." });
    }

    const { data: member, error: fetchError } = await supabase
      .from("payroll_members")
      .select("id, payslips")
      .eq("id", memberId)
      .maybeSingle();

    if (fetchError) throw fetchError;
    if (!member) {
      return res.status(404).json({ message: "Payroll member not found." });
    }

    const existingPayslips = Array.isArray(member.payslips) ? member.payslips : [];
    let updatedPayslip = null;

    const updatedPayslips = existingPayslips.map((p) => {
      if (String(p._id || p.id) !== String(payslipId)) return p;
      const now = new Date().toISOString();
      const prevCount = Number(p.assignedCount) || 0;
      updatedPayslip = {
        ...p,
        isAssigned,
        assignedAt: isAssigned ? now : p.assignedAt || null,
        revokedAt: isAssigned ? null : now,
        assignedCount: isAssigned ? prevCount + 1 : prevCount,
      };
      return updatedPayslip;
    });

    if (!updatedPayslip) {
      return res.status(404).json({ message: "Payslip not found." });
    }

    const { error: updateError } = await supabase
      .from("payroll_members")
      .update({
        payslips: updatedPayslips,
        updated_at: new Date().toISOString(),
      })
      .eq("id", memberId);

    if (updateError) throw updateError;

    res.json(updatedPayslip);
  } catch (error) {
    console.error("Error updating payslip permission:", error);
    res.status(500).json({ message: "Server error" });
  }
};

export const getMyPayslips = async (req, res) => {
  try {
    const adminId = req.admin?.id || req.admin?._id;

    const { data: member } = await supabase
      .from("payroll_members")
      .select("*, admin:admins(id, name, email)")
      .eq("admin_id", adminId)
      .maybeSingle();

    if (!member) {
      return res.json([]);
    }

    const formattedMember = formatPayrollMember(member);
    const payslips = (Array.isArray(member.payslips) ? member.payslips : [])
      .filter((p) => p.isAssigned === true)
      .map((p) => ({
        ...p,
        payrollMemberId: formattedMember,
      }))
      .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));

    res.json(payslips);
  } catch (error) {
    console.error("Error fetching my payslips:", error);
    res.status(500).json({ message: "Server error" });
  }
};
