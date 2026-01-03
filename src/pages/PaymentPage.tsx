import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { db } from '../services/db'; // Updated import
import { PassApplication } from '../types';
import { QrCode, ArrowLeft, CheckCircle2, IndianRupee, Smartphone, Receipt, Loader2 } from 'lucide-react';

const PaymentPage = () => {
  const { appId } = useParams<{ appId: string }>();
  const navigate = useNavigate();
  const [app, setApp] = useState<PassApplication | undefined>(undefined);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  
  const [transactionId, setTransactionId] = useState('');
  const [mobile, setMobile] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const fetchApp = async () => {
      if (appId) {
        try {
            const foundApp = await db.getApplicationById(appId);
            setApp(foundApp);
        } catch (e) {
            console.error(e);
        } finally {
            setLoading(false);
        }
      }
    };
    fetchApp();
  }, [appId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!appId || !transactionId || !mobile) return;
    
    setSubmitting(true);
    await db.processPayment(appId, transactionId, mobile);
    setSubmitting(false);
    
    alert("Payment details submitted successfully! Waiting for admin approval.");
    navigate('/user');
  };

  if (loading) return <div className="p-8 text-center flex justify-center"><Loader2 className="animate-spin mr-2"/> Loading payment details...</div>;
  if (!app) return <div className="p-8 text-center text-red-500">Application not found</div>;

  return (
    <div className="max-w-xl mx-auto py-8">
      <button onClick={() => navigate('/user')} className="flex items-center text-slate-500 hover:text-slate-800 mb-6 transition-colors">
        <ArrowLeft className="w-4 h-4 mr-2" /> Back to Dashboard
      </button>

      <div className="bg-white rounded-2xl shadow-lg border border-slate-200 overflow-hidden">
        <div className="bg-indigo-600 p-6 text-center text-white">
          <p className="opacity-80 uppercase tracking-wide text-xs font-semibold mb-2">Total Amount to Pay</p>
          <div className="text-4xl font-bold flex items-center justify-center">
             <IndianRupee className="w-8 h-8 mr-1" /> {app.totalAmount}
          </div>
          <p className="mt-2 text-sm text-indigo-100">
            {app.source} <span className="mx-1">→</span> {app.destination}
          </p>
          <p className="text-xs text-indigo-200 mt-1 uppercase tracking-wide">{app.duration} Days Pass ({app.type})</p>
        </div>

        <div className="p-8">
          {!showForm ? (
            <div className="flex flex-col items-center animate-in fade-in slide-in-from-bottom-4 duration-500">
               <div className="bg-white p-4 rounded-xl border-2 border-dashed border-indigo-200 shadow-inner mb-6">
                  <img src={`https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=upi://pay?pa=buspass@upi&pn=TransitPro&am=${app.totalAmount}&tn=PassPayment-${app.id}`} alt="Payment QR" className="w-48 h-48 opacity-90" />
               </div>
               
               <h3 className="text-lg font-bold text-slate-800 mb-2">Scan & Pay</h3>
               <p className="text-slate-500 text-center text-sm mb-8 px-8">Scan QR using GPay/PhonePe/Paytm.</p>

               <button onClick={() => setShowForm(true)} className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3.5 rounded-xl transition-all shadow-lg shadow-indigo-200 flex items-center justify-center">
                 <CheckCircle2 className="w-5 h-5 mr-2" /> I have made the payment
               </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-6 animate-in fade-in slide-in-from-right-8 duration-300">
               <div className="text-center mb-6">
                 <h3 className="text-lg font-bold text-slate-800">Verify Transaction</h3>
                 <p className="text-sm text-slate-500">Enter payment details below.</p>
               </div>

               <div>
                 <label className="block text-sm font-medium text-slate-700 mb-2 flex items-center"><Receipt className="w-4 h-4 mr-2 text-slate-400" /> Transaction ID / UTR</label>
                 <input type="text" required value={transactionId} onChange={(e) => setTransactionId(e.target.value)} className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none" placeholder="e.g. 123456789012" />
               </div>

               <div>
                 <label className="block text-sm font-medium text-slate-700 mb-2 flex items-center"><Smartphone className="w-4 h-4 mr-2 text-slate-400" /> Mobile Number</label>
                 <input type="tel" required value={mobile} onChange={(e) => setMobile(e.target.value)} className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none" placeholder="e.g. 9876543210" />
               </div>

               <button type="submit" disabled={submitting} className="w-full bg-green-600 hover:bg-green-700 text-white font-bold py-3.5 rounded-xl transition-all shadow-lg shadow-green-200 flex items-center justify-center">
                 {submitting ? <Loader2 className="animate-spin mr-2" /> : 'Submit Verification Request'}
               </button>
               
               <button type="button" onClick={() => setShowForm(false)} className="w-full text-slate-500 py-2 text-sm hover:text-slate-700 transition-colors">Go back</button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

export default PaymentPage;