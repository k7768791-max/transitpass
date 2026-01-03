import React, { useEffect, useState } from 'react';
import { db } from '../services/db'; // Updated import
import { BusPass, PassApplication } from '../types';
import { Search, Filter, Download, IndianRupee, Calendar, MapPin, Loader2 } from 'lucide-react';

interface HistoryItem extends BusPass {
  paymentStatus?: string;
  totalAmount?: number;
  transactionId?: string;
  applicationDate?: string;
}

const PastPasses = () => {
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    const loadHistory = async () => {
      try {
        const passes = await db.getPasses();
        const apps = await db.getApplications();

        // Join Pass data with Application data to get payment info
        const combinedData = passes.map(pass => {
          const app = apps.find(a => a.id === pass.applicationId);
          return {
            ...pass,
            paymentStatus: app?.paymentStatus,
            totalAmount: app?.totalAmount,
            transactionId: app?.transactionId,
            applicationDate: app?.createdAt
          };
        });

        // Sort by newest first
        setHistory(combinedData.reverse());
      } catch (err) {
        console.error("Failed to load history", err);
      } finally {
        setLoading(false);
      }
    };
    
    loadHistory();
  }, []);

  const filteredHistory = history.filter(item => 
    item.userName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    item.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
    item.transactionId?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (loading) return <div className="p-8 text-center flex justify-center text-slate-500"><Loader2 className="animate-spin mr-2"/> Loading history records...</div>;

  return (
    <div className="space-y-6">
      {/* Header Actions */}
      <div className="flex flex-col sm:flex-row justify-between items-center gap-4 bg-white p-4 rounded-xl shadow-sm border border-slate-200">
        <div className="relative w-full sm:w-96">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
          <input 
            type="text" 
            placeholder="Search by User, Pass ID, or Transaction ID..." 
            className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none text-sm"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <div className="flex gap-2">
            <button className="flex items-center space-x-2 px-4 py-2 bg-slate-100 text-slate-600 rounded-lg hover:bg-slate-200 transition-colors text-sm font-medium">
                <Filter size={16} />
                <span>Filter</span>
            </button>
            <button className="flex items-center space-x-2 px-4 py-2 bg-indigo-50 text-indigo-600 rounded-lg hover:bg-indigo-100 transition-colors text-sm font-medium">
                <Download size={16} />
                <span>Export CSV</span>
            </button>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
              <tr>
                <th className="p-4 text-xs font-bold uppercase tracking-wider">Pass Details</th>
                <th className="p-4 text-xs font-bold uppercase tracking-wider">Route & Validity</th>
                <th className="p-4 text-xs font-bold uppercase tracking-wider">Payment Info</th>
                <th className="p-4 text-xs font-bold uppercase tracking-wider">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredHistory.map(item => (
                <tr key={item.id} className="hover:bg-slate-50 transition-colors group">
                  <td className="p-4">
                    <div className="flex items-center space-x-3">
                      <div className="w-10 h-10 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-600 font-bold text-xs">
                        {item.passType.substring(0,2).toUpperCase()}
                      </div>
                      <div>
                        <p className="font-semibold text-slate-800 text-sm">{item.userName}</p>
                        <p className="text-xs text-slate-500 font-mono">{item.id}</p>
                      </div>
                    </div>
                  </td>
                  
                  <td className="p-4">
                    <div className="flex flex-col space-y-1">
                        <div className="flex items-center text-sm font-medium text-slate-700">
                            <MapPin size={14} className="mr-1 text-slate-400" />
                            {item.source} <span className="mx-1 text-slate-400">→</span> {item.destination}
                        </div>
                        <div className="flex items-center text-xs text-slate-500">
                            <Calendar size={12} className="mr-1" />
                            {new Date(item.validFrom).toLocaleDateString()} - {new Date(item.validTill).toLocaleDateString()}
                        </div>
                        <span className="text-xs bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded w-fit">
                            {item.duration} Days
                        </span>
                    </div>
                  </td>

                  <td className="p-4">
                    <div className="flex flex-col space-y-1">
                        <div className="flex items-center font-bold text-slate-800">
                            <IndianRupee size={14} className="mr-0.5" />
                            {item.totalAmount}
                        </div>
                        <div className="text-xs text-slate-500 font-mono flex items-center">
                            <span className="text-slate-400 mr-1">Txn:</span> 
                            {item.transactionId || 'N/A'}
                        </div>
                    </div>
                  </td>

                  <td className="p-4">
                    <div className="flex flex-col gap-2">
                        {item.isActive ? (
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800 w-fit">
                                Active
                            </span>
                        ) : (
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800 w-fit">
                                Expired
                            </span>
                        )}
                        <span className="text-[10px] text-slate-400 uppercase tracking-wide">
                            Paid via UPI
                        </span>
                    </div>
                  </td>
                </tr>
              ))}
              
              {filteredHistory.length === 0 && (
                <tr>
                    <td colSpan={4} className="p-8 text-center text-slate-400">
                        No pass history found matching your filters.
                    </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default PastPasses;