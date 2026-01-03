import React, { useState, useEffect } from 'react';
import { useAuth } from '../App';
import { db } from '../services/db'; // Updated import
import { useNavigate } from 'react-router-dom';
import { Upload, ChevronRight, Calculator, Calendar, MapPin, BadgePercent } from 'lucide-react';
import { STATIONS, PassType, PassDuration } from '../types';

const ApplyPass = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  
  const [formData, setFormData] = useState({
    type: 'general' as PassType,
    duration: 30 as PassDuration,
    source: STATIONS[0],
    destination: STATIONS[1],
    photo: null as File | null,
    idProof: null as File | null,
    specialId: null as File | null // For Student/Employee ID
  });

  const [pricing, setPricing] = useState({
    singleFare: 0,
    grossTotal: 0,
    discountAmount: 0,
    totalAmount: 0,
    discountPercent: 0
  });

  const [loading, setLoading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState('');

  // Recalculate price whenever relevant fields change
  useEffect(() => {
    const calc = db.calculatePassAmount(
        formData.source,
        formData.destination,
        formData.type,
        formData.duration
    );
    setPricing(calc);
  }, [formData.source, formData.destination, formData.type, formData.duration]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>, field: 'photo' | 'idProof' | 'specialId') => {
    if (e.target.files && e.target.files[0]) {
      setFormData(prev => ({ ...prev, [field]: e.target.files![0] }));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    
    // Validate selections
    if (formData.source === formData.destination) {
        alert("Source and Destination cannot be the same.");
        return;
    }

    // Validate Files
    if (!formData.photo || !formData.idProof) {
        alert("Please upload Photo and Aadhar Card.");
        return;
    }
    if ((formData.type === 'student' || formData.type === 'employee') && !formData.specialId) {
        alert(`Please upload your ${formData.type} ID card.`);
        return;
    }

    setLoading(true);
    setUploadProgress('Uploading documents...');

    try {
        const timestamp = Date.now();
        const userId = user.id;

        // Parallel Uploads
        const photoTask = db.uploadFile(formData.photo, `documents/${userId}/photo_${timestamp}`);
        const idTask = db.uploadFile(formData.idProof, `documents/${userId}/idproof_${timestamp}`);
        const specialTask = formData.specialId ? db.uploadFile(formData.specialId, `documents/${userId}/specialid_${timestamp}`) : Promise.resolve(undefined);

        const [photoUrl, idProofUrl, specialIdUrl] = await Promise.all([photoTask, idTask, specialTask]);

        setUploadProgress('Creating application...');

        await db.createApplication({
            userId: user.id,
            userName: user.name,
            type: formData.type,
            source: formData.source,
            destination: formData.destination,
            duration: formData.duration,
            photoUrl,
            idProofUrl,
            specialIdUrl
        });

        alert("Application submitted successfully! Please wait for Admin approval.");
        navigate('/user');
    } catch (err: any) {
        console.error(err);
        alert("Failed to submit application: " + err.message);
    } finally {
        setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          
          {/* Left Column: Form */}
          <div className="md:col-span-2 bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
            <div className="p-6 border-b border-slate-100 bg-indigo-50">
                <h2 className="text-lg font-bold text-indigo-900">New Pass Application</h2>
                <p className="text-indigo-600 text-sm">Select your route and pass duration.</p>
            </div>
            
            <form onSubmit={handleSubmit} className="p-6 space-y-6">
            
            {/* Section 1: Route Selection */}
            <div className="space-y-4">
                <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider flex items-center">
                    <MapPin size={16} className="mr-2" /> Route Details
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                        <label className="block text-xs font-semibold text-slate-500 mb-1">Source Station</label>
                        <select 
                            value={formData.source}
                            onChange={(e) => setFormData({...formData, source: e.target.value})}
                            className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                        >
                            {STATIONS.map(s => <option key={s} value={s}>{s}</option>)}
                        </select>
                    </div>
                    <div>
                        <label className="block text-xs font-semibold text-slate-500 mb-1">Destination Station</label>
                        <select 
                            value={formData.destination}
                            onChange={(e) => setFormData({...formData, destination: e.target.value})}
                            className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                        >
                            {STATIONS.map(s => <option key={s} value={s}>{s}</option>)}
                        </select>
                    </div>
                </div>
            </div>

            <hr className="border-slate-100" />

            {/* Section 2: Pass Configuration */}
            <div className="space-y-4">
                <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider flex items-center">
                    <Calendar size={16} className="mr-2" /> Duration & Type
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                        <label className="block text-xs font-semibold text-slate-500 mb-1">Pass Duration</label>
                        <select 
                            value={formData.duration}
                            onChange={(e) => setFormData({...formData, duration: parseInt(e.target.value) as PassDuration})}
                            className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                        >
                            <option value={30}>30 Days (Monthly)</option>
                            <option value={60}>60 Days (Quarterly)</option>
                            <option value={90}>90 Days (Semester)</option>
                        </select>
                    </div>
                    <div>
                        <label className="block text-xs font-semibold text-slate-500 mb-1">Pass Type (Discount)</label>
                        <select 
                            value={formData.type}
                            onChange={(e) => setFormData({...formData, type: e.target.value as PassType})}
                            className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500 outline-none capitalize"
                        >
                            <option value="general">General (5% Off)</option>
                            <option value="employee">Employee (10% Off)</option>
                            <option value="student">Student (20% Off)</option>
                        </select>
                    </div>
                </div>
            </div>

            <hr className="border-slate-100" />

            {/* Section 3: Documents */}
            <div className="space-y-4">
                <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider flex items-center">
                    <Upload size={16} className="mr-2" /> Documents Required
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {/* Photo */}
                    <div className="border border-dashed border-slate-300 rounded-lg p-4 text-center hover:bg-slate-50 relative">
                        <input type="file" accept="image/*" onChange={(e) => handleFileChange(e, 'photo')} className="absolute inset-0 opacity-0 cursor-pointer" />
                        <span className="text-xs font-medium text-indigo-600 block mb-1">Passport Photo *</span>
                        <span className="text-xs text-slate-400">{formData.photo ? formData.photo.name : "Tap to Upload"}</span>
                    </div>

                    {/* ID Proof */}
                    <div className="border border-dashed border-slate-300 rounded-lg p-4 text-center hover:bg-slate-50 relative">
                        <input type="file" accept="image/*,.pdf" onChange={(e) => handleFileChange(e, 'idProof')} className="absolute inset-0 opacity-0 cursor-pointer" />
                        <span className="text-xs font-medium text-indigo-600 block mb-1">Aadhar Card *</span>
                        <span className="text-xs text-slate-400">{formData.idProof ? formData.idProof.name : "Tap to Upload"}</span>
                    </div>

                    {/* Conditional ID */}
                    {(formData.type === 'student' || formData.type === 'employee') && (
                        <div className="border border-dashed border-indigo-300 bg-indigo-50/50 rounded-lg p-4 text-center hover:bg-indigo-50 relative col-span-1 sm:col-span-2">
                            <input type="file" accept="image/*,.pdf" onChange={(e) => handleFileChange(e, 'specialId')} className="absolute inset-0 opacity-0 cursor-pointer" />
                            <span className="text-xs font-medium text-indigo-700 block mb-1 capitalize">{formData.type} ID Proof *</span>
                            <span className="text-xs text-indigo-400">{formData.specialId ? formData.specialId.name : `Upload valid ${formData.type} ID`}</span>
                        </div>
                    )}
                </div>
            </div>

            <button 
                type="submit" 
                disabled={loading}
                className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3 rounded-lg transition-colors flex items-center justify-center shadow-md mt-4"
            >
                {loading ? uploadProgress : 'Submit Application'}
                {!loading && <ChevronRight className="ml-2 w-5 h-5" />}
            </button>
            </form>
          </div>

          {/* Right Column: Price Calculator */}
          <div className="md:col-span-1">
             <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 sticky top-6">
                <h3 className="text-lg font-bold text-slate-800 mb-4 flex items-center">
                    <Calculator className="mr-2 text-indigo-600" /> Fare Summary
                </h3>
                
                <div className="space-y-3 text-sm">
                    <div className="flex justify-between text-slate-500">
                        <span>Single Trip ({formData.source} to {formData.destination})</span>
                        <span>₹{pricing.singleFare}</span>
                    </div>
                    <div className="flex justify-between text-slate-500">
                        <span>Trips (2/day × {formData.duration} days)</span>
                        <span>{2 * formData.duration}</span>
                    </div>
                    
                    <div className="border-t border-dashed border-slate-200 my-2"></div>
                    
                    <div className="flex justify-between font-medium text-slate-700">
                        <span>Gross Total</span>
                        <span>₹{pricing.grossTotal}</span>
                    </div>

                    <div className="flex justify-between text-green-600 font-medium items-center">
                        <span className="flex items-center"><BadgePercent size={14} className="mr-1" /> Discount ({formData.type})</span>
                        <span>- ₹{pricing.discountAmount}</span>
                    </div>
                    
                    <div className="border-t-2 border-slate-800 my-2"></div>

                    <div className="flex justify-between items-center">
                        <span className="text-base font-bold text-slate-800">Total Payable</span>
                        <span className="text-2xl font-bold text-indigo-700">₹{pricing.totalAmount}</span>
                    </div>
                </div>

                <div className="mt-6 bg-yellow-50 p-3 rounded-lg border border-yellow-200 text-xs text-yellow-800">
                    <p className="font-semibold mb-1">Note:</p>
                    <ul className="list-disc pl-4 space-y-1">
                        {formData.type === 'student' && <li>Student ID is mandatory for 20% discount.</li>}
                        {formData.type === 'employee' && <li>Employee ID is mandatory for 10% discount.</li>}
                        <li>Pass valid for {formData.duration} days from date of issue.</li>
                        <li>Unlimited travel between selected stations.</li>
                    </ul>
                </div>
             </div>
          </div>
      </div>
    </div>
  );
};

export default ApplyPass;