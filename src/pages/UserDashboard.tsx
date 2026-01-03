import React, { useEffect, useState } from 'react';
import { useAuth } from '../App';
import { db } from '../services/db'; // Updated import
import { BusPass, PassApplication } from '../types';
import { useNavigate } from 'react-router-dom';
import { QrCode, Clock, CreditCard, Download, Bus, XCircle, RefreshCcw, Loader2 } from 'lucide-react';

const UserDashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [passes, setPasses] = useState<BusPass[]>([]);
  const [applications, setApplications] = useState<PassApplication[]>([]);
  const [loading, setLoading] = useState(true);
  const [showQR, setShowQR] = useState<BusPass | null>(null);

  const fetchData = async () => {
    if (user) {
      setLoading(true);
      try {
        const userApps = await db.getApplications(user.id);
        const userPasses = await db.getPasses(user.id);
        setApplications(userApps); // Already sorted newest first from db
        setPasses(userPasses);
      } catch (e) {
        console.error("Failed to load dashboard data", e);
      } finally {
        setLoading(false);
      }
    }
  };

  useEffect(() => {
    fetchData();
  }, [user]);

  const handlePay = (app: PassApplication) => {
    navigate(`/payment/${app.id}`);
  };

  const handleDownloadPass = async (pass: BusPass) => {
    const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(pass.qrCodeData)}`;
    try {
      const response = await fetch(qrUrl);
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${pass.id}_Pass.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch (e) {
      window.open(qrUrl, '_blank');
    }
  };

  if (loading && !applications.length) return <div className="p-8 text-center flex justify-center"><Loader2 className="animate-spin mr-2" /> Loading dashboard...</div>;

  return (
    <div className="space-y-8">
      <div className="flex justify-end">
        <button onClick={fetchData} className="flex items-center text-sm text-indigo-600 hover:bg-indigo-50 px-3 py-2 rounded transition-colors">
          <RefreshCcw size={16} className={`mr-2 ${loading ? 'animate-spin' : ''}`} /> Refresh Data
        </button>
      </div>

      {/* Active Pass Section */}
      <section>
        <h2 className="text-xl font-bold text-slate-800 mb-4 flex items-center">
          <QrCode className="mr-2 text-indigo-600" /> My Active Pass
        </h2>

        {passes.filter(p => p.isActive).length === 0 ? (
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-8 text-center">
            <div className="mx-auto bg-slate-100 w-16 h-16 rounded-full flex items-center justify-center mb-4">
              <Bus className="text-slate-400 w-8 h-8" />
            </div>
            <h3 className="text-lg font-medium text-slate-800">No Active Pass Found</h3>
            <p className="text-slate-500 mb-6">Apply for a new pass to start travelling.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {passes.filter(p => p.isActive).map(pass => (
              <div key={pass.id} className="bg-gradient-to-br from-indigo-600 to-indigo-800 rounded-xl shadow-lg text-white overflow-hidden relative">
                <div className="p-6">
                  <div className="flex justify-between items-start mb-4">
                    <div>
                      <h3 className="text-xs uppercase tracking-wider text-indigo-200 font-semibold mb-1">Monthly Pass</h3>
                      <div className="flex items-center space-x-2 font-bold text-lg leading-tight">
                        <span>{pass.source}</span>
                        <span>→</span>
                        <span>{pass.destination}</span>
                      </div>
                    </div>
                    <img src={pass.photoUrl} alt="User" className="w-14 h-14 rounded-full border-2 border-white/30 object-cover bg-white" />
                  </div>

                  <div className="space-y-2 mb-6 text-indigo-100 text-sm">
                    <div className="flex justify-between">
                      <span>Holder</span>
                      <span className="font-semibold text-white capitalize">{pass.userName}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Type</span>
                      <span className="font-semibold text-white capitalize">{pass.passType}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Valid Till</span>
                      <span className="font-semibold text-white">{new Date(pass.validTill).toLocaleDateString()}</span>
                    </div>
                  </div>

                  <button
                    onClick={() => setShowQR(pass)}
                    className="w-full bg-white text-indigo-700 py-2 rounded-lg font-semibold hover:bg-indigo-50 transition-colors flex items-center justify-center"
                  >
                    <QrCode className="w-4 h-4 mr-2" />
                    Show QR Code
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Application History */}
      <section>
        <h2 className="text-xl font-bold text-slate-800 mb-4 flex items-center">
          <Clock className="mr-2 text-indigo-600" /> Application History
        </h2>

        <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                <tr>
                  <th className="p-4 font-semibold text-sm">App ID</th>
                  <th className="p-4 font-semibold text-sm">Route</th>
                  <th className="p-4 font-semibold text-sm">Duration</th>
                  <th className="p-4 font-semibold text-sm">Amount</th>
                  <th className="p-4 font-semibold text-sm">Status</th>
                  <th className="p-4 font-semibold text-sm">Payment</th>
                  <th className="p-4 font-semibold text-sm">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {applications.map(app => (
                  <tr key={app.id} className="hover:bg-slate-50 transition-colors">
                    <td className="p-4 text-xs font-mono text-slate-500">#{app.id.slice(0, 8)}</td>
                    <td className="p-4 text-sm text-slate-800">
                      <div className="flex flex-col">
                        <span className="font-medium">{app.source} → {app.destination}</span>
                        <span className="text-xs text-slate-500 capitalize">{app.type} Pass</span>
                      </div>
                    </td>
                    <td className="p-4 text-sm text-slate-600">{app.duration} Days</td>
                    <td className="p-4 text-sm font-bold text-slate-700">₹{app.totalAmount}</td>
                    <td className="p-4">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium capitalize
                        ${app.status === 'approved' ? 'bg-green-100 text-green-800' :
                          app.status === 'rejected' ? 'bg-red-100 text-red-800' :
                            'bg-yellow-100 text-yellow-800'}`}>
                        {app.status}
                      </span>
                    </td>
                    <td className="p-4">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium capitalize
                        ${app.paymentStatus === 'success' ? 'bg-green-100 text-green-800' :
                          app.paymentStatus === 'verification_pending' ? 'bg-blue-100 text-blue-800' :
                            app.paymentStatus === 'failed' ? 'bg-red-100 text-red-800' :
                              'bg-slate-100 text-slate-600'}`}>
                        {app.paymentStatus === 'verification_pending' ? 'Verifying' : app.paymentStatus}
                      </span>
                    </td>
                    <td className="p-4">
                      {app.status === 'approved' && (app.paymentStatus === 'pending') && (
                        <button onClick={() => handlePay(app)} className="flex items-center text-xs bg-indigo-600 text-white px-3 py-1.5 rounded hover:bg-indigo-700">
                          <CreditCard className="w-3 h-3 mr-1" /> Pay
                        </button>
                      )}
                      {app.paymentStatus === 'failed' && (
                        <button onClick={() => handlePay(app)} className="flex items-center text-xs bg-red-600 text-white px-3 py-1.5 rounded hover:bg-red-700">
                          <RefreshCcw className="w-3 h-3 mr-1" /> Retry
                        </button>
                      )}
                      {app.paymentStatus === 'verification_pending' && (
                        <span className="text-blue-500 text-xs flex items-center"><Loader2 className="w-3 h-3 mr-1 animate-spin" /> Processing</span>
                      )}
                      {app.status === 'rejected' && <span className="text-red-500 text-xs">{app.adminRemarks}</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* QR Modal */}
      {showQR && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl p-6 max-w-sm w-full text-center relative animate-in fade-in zoom-in duration-200">
            <button
              onClick={() => setShowQR(null)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600"
            >
              <XCircle size={24} />
            </button>
            <div className="mb-4">
              <h3 className="text-lg font-bold text-slate-800">{showQR.source} ↔ {showQR.destination}</h3>
              <p className="text-xs text-slate-500">Valid: {new Date(showQR.validFrom).toLocaleDateString()} - {new Date(showQR.validTill).toLocaleDateString()}</p>
            </div>

            <div className="bg-white p-4 border-2 border-dashed border-slate-200 rounded-xl inline-block mb-4">
              <img src={`https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(showQR.qrCodeData)}`} alt="QR Code" className="w-48 h-48" />
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs text-left bg-slate-50 p-3 rounded-lg mb-4">
              <div><span className="text-slate-400">Holder:</span> <br />{showQR.userName}</div>
              <div><span className="text-slate-400">Pass ID:</span> <br /><span className="font-mono">{showQR.id}</span></div>
            </div>

            <button
              onClick={() => handleDownloadPass(showQR)}
              className="w-full flex items-center justify-center bg-indigo-50 text-indigo-600 py-2 rounded-lg font-semibold hover:bg-indigo-100 transition-colors"
            >
              <Download className="w-4 h-4 mr-2" /> Download Pass
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default UserDashboard;