import React, { useState, useEffect, useMemo } from "react";
import axios from "../../../axiosConfig";
import { Download, Edit, Trash2 } from "lucide-react";
import AddUserModal from "../frp/AddUserModal";
import DeleteConfirmationModal from "../frp/DeleteConfirmationModal";
import { AdmissionTemplate } from "../frp/AdmissionTemplate";
import { CreditNoteTemplate } from "../frp/CreditNoteTemplate";
import { numberToWords } from "../../../utils/numberToWords";
import { printComponent } from "../../../utils/print";

import { getCache, setCache } from "../../../utils/apiCache";
import { TableSkeleton } from "../layout/SkeletonLoader";
import RefreshingIndicator from "../layout/RefreshingIndicator";

const FRPSection = () => {
  const cacheKey = "frp:all";
  const initialCache = getCache(cacheKey);
  const hasCache = !!initialCache;

  const [frpData, setFrpData] = useState(() => initialCache || []);
  const [loading, setLoading] = useState(!hasCache);
  const [refreshing, setRefreshing] = useState(hasCache);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [itemToDelete, setItemToDelete] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState({
    date: "",
    admissionId: "",
    studentName: "",
    programName: "",
    creditNoteNumber: "",
    creditDate: "",
    billTo: "",
    subject: "",
    discount: 0,
    paid: 0,
  });
  const [items, setItems] = useState([
    { id: Date.now(), description: "", qty: 1, rate: 0 },
  ]);

  useEffect(() => {
    fetchFRPData();
  }, []);

  const fetchFRPData = async () => {
    const cached = getCache(cacheKey);
    if (!cached) setLoading(true);
    else setRefreshing(true);

    try {
      const response = await axios.get("/frp");
      const dataList = response.data || [];
      setCache(cacheKey, dataList);
      setFrpData(dataList);
    } catch (error) {
      console.error("Error fetching FRP data:", error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const openModal = () => {
    setEditingId(null);
    setFormData({
      date: "",
      admissionId: "",
      studentName: "",
      programName: "",
      creditNoteNumber: "",
      creditDate: "",
      billTo: "",
      subject: "",
      discount: 0,
      paid: 0,
    });
    setItems([{ id: Date.now(), description: "", qty: 1, rate: 0 }]);
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
  };

  const openDeleteModal = (id) => {
    setItemToDelete(id);
    setIsDeleteModalOpen(true);
  };

  const closeDeleteModal = () => {
    setItemToDelete(null);
    setIsDeleteModalOpen(false);
  };

  const handleSave = async () => {
    const subTotal = items.reduce((acc, item) => acc + item.qty * item.rate, 0);
    const total = subTotal - formData.discount;
    const due = total - formData.paid;

    const finalData = {
      ...formData,
      items: items.map((item) => ({ ...item, amount: item.qty * item.rate })),
      totals: {
        subTotal,
        discount: formData.discount,
        total,
        paid: formData.paid,
        due,
      },
      totalInWords: numberToWords(total),
    };

    try {
      if (editingId) {
        await axios.put(`/frp/${editingId}`, finalData);
      } else {
        await axios.post("/frp", finalData);
      }
      closeModal();
      fetchFRPData();
    } catch (error) {
      console.error("Error saving FRP data:", error);
    }
  };

  const handleEdit = (itemOrId) => {
    const itemToEdit =
      typeof itemOrId === "object" && itemOrId !== null
        ? itemOrId
        : frpData.find((item) => item._id === itemOrId);

    if (itemToEdit) {
      setEditingId(itemToEdit._id);
      
      const safeDateFormat = (d) => {
        if (!d) return "";
        try {
          const dateObj = new Date(d);
          return isNaN(dateObj.getTime()) ? "" : dateObj.toISOString().split("T")[0];
        } catch (e) {
          return "";
        }
      };

      setFormData({
        date: safeDateFormat(itemToEdit.date),
        admissionId: itemToEdit.admissionId || "",
        studentName: itemToEdit.studentName || "",
        programName: itemToEdit.programName || "",
        creditNoteNumber: itemToEdit.creditNoteNumber || "",
        creditDate: safeDateFormat(itemToEdit.creditDate),
        billTo: itemToEdit.billTo || "",
        subject: itemToEdit.subject || "",
        discount: itemToEdit.totals?.discount || 0,
        paid: itemToEdit.totals?.paid || 0,
      });

      setItems(
        Array.isArray(itemToEdit.items) && itemToEdit.items.length > 0
          ? itemToEdit.items.map((i, idx) => ({
              ...i,
              id: i.id || Date.now() + idx,
            }))
          : [{ id: Date.now(), description: "", qty: 1, rate: 0 }]
      );
      setIsModalOpen(true);
    }
  };

  const handleDelete = async () => {
    if (itemToDelete) {
      try {
        await axios.delete(`/frp/${itemToDelete}`);
        fetchFRPData();
      } catch (error) {
        console.error("Error deleting FRP data:", error);
      } finally {
        closeDeleteModal();
      }
    }
  };

  const handleDownloadAdmission = (item) => {
    printComponent(<AdmissionTemplate {...item} />);
  };

  const handleDownloadCreditNote = (item) => {
    printComponent(<CreditNoteTemplate {...item} />);
  };

  const filteredData = useMemo(() => {
    return frpData.filter(
      (item) =>
        item.studentName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.admissionId.toLowerCase().includes(searchTerm.toLowerCase()),
    );
  }, [frpData, searchTerm]);

  return (
    <div>
      <div className="flex justify-between items-center mb-4">
        <h1 className="text-2xl font-bold">FRP Section</h1>
        <button
          onClick={openModal}
          className="bg-blue-500 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded"
        >
          Add User
        </button>
      </div>

      <div className="mb-4">
        <div className="flex items-center gap-3">
          <h2 className="text-xl font-bold">Financial Records</h2>
          <RefreshingIndicator refreshing={refreshing} />
        </div>
        <div className="flex gap-4">
          <input
            type="text"
            placeholder="Search..."
            className="border p-2 rounded-lg"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
          <button
            onClick={openModal}
            className="bg-blue-500 text-white px-4 py-2 rounded-lg"
          >
            Create New FRP
          </button>
        </div>
      </div>

      <div className="bg-white shadow-md rounded-lg overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Name
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Admission ID
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Date of Admission
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Invoice
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Admission
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {loading && filteredData.length === 0 ? (
              <tr>
                <td colSpan="6" className="p-6">
                  <TableSkeleton columns={6} rows={5} showHeader={false} />
                </td>
              </tr>
            ) : filteredData.length > 0 ? (
              filteredData.map((item) => (
                <tr key={item._id}>
                  <td className="px-6 py-4 whitespace-nowrap">
                    {item.studentName}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    {item.admissionId}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    {new Date(item.date).toLocaleDateString()}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <button
                      onClick={() => handleDownloadCreditNote(item)}
                      className="text-blue-500 hover:text-blue-700"
                    >
                      <Download size={20} />
                    </button>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <button
                      onClick={() => handleDownloadAdmission(item)}
                      className="text-green-500 hover:text-green-700"
                    >
                      <Download size={20} />
                    </button>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap flex gap-2">
                    <button
                      onClick={() => handleEdit(item)}
                      className="text-indigo-500 hover:text-indigo-700"
                    >
                      <Edit size={20} />
                    </button>
                    <button
                      onClick={() => openDeleteModal(item._id)}
                      className="text-red-500 hover:text-red-700"
                    >
                      <Trash2 size={20} />
                    </button>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan="6" className="p-8 text-center text-slate-500">
                  No records for this selection.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <AddUserModal
        isModalOpen={isModalOpen}
        closeModal={closeModal}
        editingId={editingId}
        formData={formData}
        setFormData={setFormData}
        items={items}
        setItems={setItems}
        handleSave={handleSave}
      />

      <DeleteConfirmationModal
        isOpen={isDeleteModalOpen}
        onClose={closeDeleteModal}
        onConfirm={handleDelete}
      />
    </div>
  );
};

export default FRPSection;
