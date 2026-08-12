import React, { useState, useEffect } from 'react';
import axios from '../../../axiosConfig';
import AddMemberModal from './AddMemberModal';
import EditMemberModal from './EditMemberModal';
import { getCache, setCache } from "../../../utils/apiCache";
import { TableSkeleton } from "../layout/SkeletonLoader";
import RefreshingIndicator from "../layout/RefreshingIndicator";

const MembersTab = () => {
    const cacheKey = "payroll:members";
    const initialCache = getCache(cacheKey);
    const hasCache = !!initialCache;

    const [members, setMembers] = useState(() => initialCache || []);
    const [loading, setLoading] = useState(!hasCache);
    const [refreshing, setRefreshing] = useState(hasCache);
    const [isAddModalOpen, setIsAddModalOpen] = useState(false);
    const [isEditModalOpen, setIsEditModalOpen] = useState(false);
    const [editingMember, setEditingMember] = useState(null);

    const fetchMembers = async () => {
        const cached = getCache(cacheKey);
        if (!cached) setLoading(true);
        else setRefreshing(true);

        try {
            const res = await axios.get('/payroll/members');
            const dataList = res.data || [];
            setCache(cacheKey, dataList);
            setMembers(dataList);
        } catch (err) {
            console.error("Error fetching payroll members:", err);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    };

    useEffect(() => {
        fetchMembers();
    }, []);

    const handleMemberAdded = () => {
        fetchMembers();
    };

    const handleMemberUpdated = () => {
        fetchMembers();
    };

    const openEditModal = (member) => {
        setEditingMember(member);
        setIsEditModalOpen(true);
    };

    return (
        <div>
            <div className="flex justify-between items-center mb-4">
                <div className="flex items-center gap-3">
                    <h2 className="text-xl font-bold">Payroll Members</h2>
                    <RefreshingIndicator refreshing={refreshing} />
                </div>
                <button onClick={() => setIsAddModalOpen(true)} className="bg-blue-500 text-white px-4 py-2 rounded-lg">
                    Add Member
                </button>
            </div>

            <div className="bg-white shadow-md rounded-lg overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                        <tr>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Name</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Email</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Basic Salary</th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                        </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                        {loading && members.length === 0 ? (
                            <tr>
                                <td colSpan="4" className="p-6">
                                    <TableSkeleton columns={4} rows={5} showHeader={false} />
                                </td>
                            </tr>
                        ) : members.length > 0 ? (
                            members.map((member) => (
                                <tr key={member._id}>
                                    <td className="px-6 py-4 whitespace-nowrap">{member.name}</td>
                                    <td className="px-6 py-4 whitespace-nowrap">{member.adminId?.email}</td>
                                    <td className="px-6 py-4 whitespace-nowrap">{member.basicSalary}</td>
                                    <td className="px-6 py-4 whitespace-nowrap">
                                        <button onClick={() => openEditModal(member)} className="text-indigo-600 hover:text-indigo-900">Edit</button>
                                    </td>
                                </tr>
                            ))
                        ) : (
                            <tr>
                                <td colSpan="4" className="p-8 text-center text-slate-500">
                                    No payroll members found.
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>
            <AddMemberModal 
                isOpen={isAddModalOpen}
                onClose={() => setIsAddModalOpen(false)}
                onMemberAdded={handleMemberAdded}
            />
            {editingMember && (
                <EditMemberModal
                    isOpen={isEditModalOpen}
                    onClose={() => setIsEditModalOpen(false)}
                    onMemberUpdated={handleMemberUpdated}
                    member={editingMember}
                />
            )}
        </div>
    );
};

export default MembersTab;
