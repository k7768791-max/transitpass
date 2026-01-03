import React, { useEffect, useState } from 'react';
import { db } from '../services/db'; // Updated import
import { PassApplication } from '../types';
import { Check, X, Eye, CheckCircle2, Users, FileText, CreditCard, Loader2 } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';

const AdminDashboard = () => {
    const [applications, setApplications] = useState<PassApplication[]>([]);
    const [loading, setLoading] = useState(true);
    const [processingId, setProcessingId] = useState<string | null>(null);
    const [stats, setStats] = useState({ pending: 0, approved: 0, rejected: 0, paymentPending: 0, total: 0, issued: 0 });

    const fetchData = async () => {
        try {
            const apps = await db.getApplications();
            setApplications(apps); // Already sorted newest first in db service

            const passes = await db.getPasses();

            setStats({
                pending: apps.filter(a => a.status === 'pending').length,
                approved: apps.filter(a => a.status === 'approved' && a.paymentStatus === 'success').length,
                rejected: apps.filter(a => a.status === 'rejected').length,
                paymentPending: apps.filter(a => a.paymentStatus === 'verification_pending').length,
                total: apps.length,
                issued: passes.length
            });
        } catch (error) {
            console.error("Error fetching admin data", error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, []);

    const handleAction = async (id: string, action: 'approved' | 'rejected') => {
        let remarks = "";
        if (action === 'rejected') {
            const reason = prompt("Enter reason for rejection:");
            if (reason === null) return;
            remarks = reason || "Documents unclear";
        }

        setProcessingId(id);
        await db.updateApplicationStatus(id, action, remarks);
        fetchData();
        setProcessingId(null);
    };

    const handlePaymentVerification = async (id: string, approved: boolean) => {
        if (processingId) return;
        setProcessingId(id);
        try {
            if (approved) await db.verifyPayment(id);
            else await db.rejectPayment(id);

            // Refresh data
            await fetchData();
        } catch (error: any) {
            console.error(error);
            alert("Operation failed: " + (error.message || "Unknown error"));
        } finally {
            setProcessingId(null);
        }
    };

    const pieData = [
        { name: 'Pending', value: stats.pending, color: '#f59e0b' },
        { name: 'Approved', value: stats.approved, color: '#10b981' },
        { name: 'Rejected', value: stats.rejected, color: '#ef4444' },
    ];

    const barData = [
        { name: 'General', applicants: applications.filter(a => a.type === 'general').length },
        { name: 'Student', applicants: applications.filter(a => a.type === 'student').length },
        { name: 'Employee', applicants: applications.filter(a => a.type === 'employee').length },
    ];

    if (loading) return <div className="p-8 text-center text-slate-500 flex justify-center"><Loader2 className="animate-spin mr-2" /> Loading Admin Dashboard...</div>;

    const pendingApps = applications.filter(a => a.status === 'pending');
    const paymentPendingApps = applications.filter(a => a.paymentStatus === 'verification_pending');
    const awaitingPaymentApps = applications.filter(a => a.status === 'approved' && a.paymentStatus === 'pending');

    return (
        <div className="space-y-8">

            {/* Summary Stats Cards */}
            <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 flex items-center justify-between">
                    <div><p className="text-sm font-medium text-slate-500">Total Applications</p><p className="text-2xl font-bold text-slate-800">{stats.total}</p></div>
                    <div className="p-3 bg-indigo-50 rounded-lg text-indigo-600"><FileText size={24} /></div>
                </div>
                <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 flex items-center justify-between">
                    <div><p className="text-sm font-medium text-slate-500">Pending Approval</p><p className="text-2xl font-bold text-orange-600">{stats.pending}</p></div>
                    <div className="p-3 bg-orange-50 rounded-lg text-orange-600"><Users size={24} /></div>
                </div>
                <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 flex items-center justify-between">
                    <div><p className="text-sm font-medium text-slate-500">Payment Check</p><p className="text-2xl font-bold text-blue-600">{stats.paymentPending}</p></div>
                    <div className="p-3 bg-blue-50 rounded-lg text-blue-600"><CreditCard size={24} /></div>
                </div>
                <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 flex items-center justify-between">
                    <div><p className="text-sm font-medium text-slate-500">Passes Issued</p><p className="text-2xl font-bold text-green-600">{stats.issued}</p></div>
                    <div className="p-3 bg-green-50 rounded-lg text-green-600"><CheckCircle2 size={24} /></div>
                </div>
            </section>

            {/* Charts Section */}
            <section className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
                    <h3 className="text-lg font-bold text-slate-800 mb-6">Application Status</h3>
                    <div className="h-64">
                        <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                                <Pie data={pieData} cx="50%" cy="50%" innerRadius={60} outerRadius={80} dataKey="value">
                                    {pieData.map((entry, index) => <Cell key={`cell-${index}`} fill={entry.color} />)}
                                </Pie>
                                <Tooltip />
                            </PieChart>
                        </ResponsiveContainer>
                    </div>
                    <div className="flex justify-center space-x-6 mt-4">
                        {pieData.map((entry, index) => (
                            <div key={index} className="flex items-center text-sm text-slate-600">
                                <div className="w-3 h-3 rounded-full mr-2" style={{ backgroundColor: entry.color }}></div>
                                {entry.name} ({entry.value})
                            </div>
                        ))}
                    </div>
                </div>

                <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
                    <h3 className="text-lg font-bold text-slate-800 mb-6">Pass Types</h3>
                    <div className="h-64">
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={barData}>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                                <XAxis dataKey="name" axisLine={false} tickLine={false} />
                                <YAxis axisLine={false} tickLine={false} />
                                <Tooltip cursor={{ fill: '#f1f5f9' }} />
                                <Bar dataKey="applicants" fill="#6366f1" radius={[4, 4, 0, 0]} />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </div>
            </section>

            {/* Payment Verifications */}
            <section className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                <div className="p-6 border-b border-slate-100 bg-blue-50 flex justify-between items-center">
                    <h3 className="text-lg font-bold text-blue-900">Payment Verifications</h3>
                    <span className="px-3 py-1 bg-blue-200 text-blue-800 rounded-full text-xs font-bold">{paymentPendingApps.length}</span>
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full text-left">
                        <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                            <tr>
                                <th className="p-4 text-sm font-semibold">Details</th>
                                <th className="p-4 text-sm font-semibold">Route</th>
                                <th className="p-4 text-sm font-semibold">Amount</th>
                                <th className="p-4 text-sm font-semibold">Txn ID / Mobile</th>
                                <th className="p-4 text-sm font-semibold">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {paymentPendingApps.map(app => (
                                <tr key={app.id} className="hover:bg-slate-50">
                                    <td className="p-4">
                                        <p className="font-medium text-slate-800">{app.userName}</p>
                                        <p className="text-xs text-slate-500">ID: {app.userId.slice(0, 6)}</p>
                                    </td>
                                    <td className="p-4 text-sm text-slate-600">
                                        <div>{app.source} → {app.destination}</div>
                                        <div className="text-xs text-slate-500 capitalize">{app.duration} Days</div>
                                    </td>
                                    <td className="p-4 font-bold text-slate-700">₹{app.totalAmount}</td>
                                    <td className="p-4 text-sm">
                                        <div className="font-mono text-blue-600">{app.transactionId}</div>
                                        <div className="text-slate-500 text-xs">{app.payerMobile}</div>
                                    </td>
                                    <td className="p-4">
                                        <div className="flex items-center space-x-2">
                                            <button onClick={() => handlePaymentVerification(app.id, true)} disabled={processingId === app.id} className="bg-green-600 text-white px-3 py-1.5 rounded-lg text-sm hover:bg-green-700 disabled:opacity-50">
                                                {processingId === app.id ? <Loader2 className="w-4 h-4 animate-spin" /> : "Approve"}
                                            </button>
                                            <button onClick={() => handlePaymentVerification(app.id, false)} disabled={processingId === app.id} className="bg-red-50 text-red-600 border border-red-200 px-3 py-1.5 rounded-lg text-sm hover:bg-red-100 disabled:opacity-50">
                                                Decline
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                            {paymentPendingApps.length === 0 && <tr><td colSpan={5} className="p-8 text-center text-slate-400">No pending payments.</td></tr>}
                        </tbody>
                    </table>
                </div>
            </section>

            {/* Awaiting Payment */}
            <section className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                <div className="p-6 border-b border-slate-100 bg-slate-50 flex justify-between items-center">
                    <h3 className="text-lg font-bold text-slate-800">Approved - Awaiting User Payment</h3>
                    <span className="px-3 py-1 bg-slate-200 text-slate-700 rounded-full text-xs font-bold">{awaitingPaymentApps.length}</span>
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full text-left">
                        <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                            <tr>
                                <th className="p-4 text-sm font-semibold">Applicant</th>
                                <th className="p-4 text-sm font-semibold">Route & Type</th>
                                <th className="p-4 text-sm font-semibold">Status</th>
                                <th className="p-4 text-sm font-semibold">Manual Action</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {awaitingPaymentApps.map(app => (
                                <tr key={app.id} className="hover:bg-slate-50">
                                    <td className="p-4">
                                        <p className="font-medium text-slate-800">{app.userName}</p>
                                        <p className="text-xs text-slate-500">ID: {app.userId.slice(0, 6)}</p>
                                    </td>
                                    <td className="p-4 text-sm text-slate-600">
                                        <div>{app.source} → {app.destination}</div>
                                        <div className="text-xs text-slate-500 capitalize">{app.duration} Days</div>
                                    </td>
                                    <td className="p-4">
                                        <span className="px-2 py-0.5 rounded text-xs bg-green-50 text-green-700 border border-green-100">User must pay ₹{app.totalAmount}</span>
                                    </td>
                                    <td className="p-4">
                                        <button onClick={() => handlePaymentVerification(app.id, true)} disabled={!!processingId} className="text-indigo-600 hover:text-indigo-800 text-xs font-bold underline">
                                            Mark as Paid & Issue Pass
                                        </button>
                                    </td>
                                </tr>
                            ))}
                            {awaitingPaymentApps.length === 0 && <tr><td colSpan={4} className="p-8 text-center text-slate-400">No applications awaiting payment.</td></tr>}
                        </tbody>
                    </table>
                </div>
            </section>

            {/* Pending Applications */}
            <section className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                <div className="p-6 border-b border-slate-100 bg-orange-50 flex justify-between items-center">
                    <h3 className="text-lg font-bold text-orange-900">New Applications (Document Review)</h3>
                    <span className="px-3 py-1 bg-orange-200 text-orange-800 rounded-full text-xs font-bold">{pendingApps.length}</span>
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full text-left">
                        <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                            <tr>
                                <th className="p-4 text-sm font-semibold">Applicant</th>
                                <th className="p-4 text-sm font-semibold">Route & Type</th>
                                <th className="p-4 text-sm font-semibold">Documents</th>
                                <th className="p-4 text-sm font-semibold">Payment Status</th>
                                <th className="p-4 text-sm font-semibold">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {pendingApps.map(app => (
                                <tr key={app.id} className="hover:bg-slate-50">
                                    <td className="p-4">
                                        <div className="flex items-center space-x-3">
                                            <img src={app.photoUrl} alt="User" className="w-10 h-10 rounded-full object-cover border border-slate-200" />
                                            <div>
                                                <p className="font-medium text-slate-800">{app.userName}</p>
                                                <p className="text-xs text-slate-500">{new Date(app.createdAt).toLocaleDateString()}</p>
                                            </div>
                                        </div>
                                    </td>
                                    <td className="p-4 text-sm">
                                        <div className="font-medium">{app.source} → {app.destination}</div>
                                        <div className="flex gap-2 mt-1">
                                            <span className="px-2 py-0.5 rounded text-xs bg-slate-100 text-slate-600 capitalize">{app.type}</span>
                                            <span className="px-2 py-0.5 rounded text-xs bg-slate-100 text-slate-600">{app.duration} Days</span>
                                        </div>
                                    </td>
                                    <td className="p-4">
                                        <div className="flex flex-col gap-1">
                                            <a href={app.idProofUrl} target="_blank" rel="noreferrer" className="text-indigo-600 hover:text-indigo-800 text-xs font-medium flex items-center">
                                                <Eye className="w-3 h-3 mr-1" /> Aadhar/ID
                                            </a>
                                            {app.specialIdUrl && (
                                                <a href={app.specialIdUrl} target="_blank" rel="noreferrer" className="text-blue-600 hover:text-blue-800 text-xs font-medium flex items-center">
                                                    <Eye className="w-3 h-3 mr-1" /> Special ID
                                                </a>
                                            )}
                                        </div>
                                    </td>
                                    <td className="p-4">
                                        {app.paymentStatus === 'verification_pending' ? (
                                            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-100 text-blue-700 border border-blue-200 animate-pulse uppercase">Payment Received</span>
                                        ) : (
                                            <span className="px-2 py-0.5 rounded text-[10px] bg-slate-100 text-slate-400 border border-slate-200 uppercase font-medium">No Payment Yet</span>
                                        )}
                                    </td>
                                    <td className="p-4">
                                        <div className="flex space-x-2">
                                            <button onClick={() => handleAction(app.id, 'approved')} disabled={!!processingId} className="p-2 bg-green-50 text-green-600 rounded-lg hover:bg-green-100 transition-colors disabled:opacity-50" title="Approve Documents">
                                                {processingId === app.id ? <Loader2 className="w-5 h-5 animate-spin" /> : <Check size={20} />}
                                            </button>
                                            <button onClick={() => handleAction(app.id, 'rejected')} disabled={!!processingId} className="p-2 bg-red-50 text-red-600 rounded-lg hover:bg-red-100 transition-colors disabled:opacity-50" title="Reject Documents">
                                                <X size={20} />
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                            {pendingApps.length === 0 && <tr><td colSpan={5} className="p-8 text-center text-slate-400">No pending applications.</td></tr>}
                        </tbody>
                    </table>
                </div>
            </section>
        </div>
    );
};

export default AdminDashboard;