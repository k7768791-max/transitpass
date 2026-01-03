import React, { useState, useEffect } from 'react';
import { useAuth } from '../App';
import { db } from '../services/db'; // Updated import
import { Camera, Save, User, Mail, Phone, Shield, Loader2 } from 'lucide-react';

const Profile = () => {
  const { user, updateUserProfile } = useAuth();
  
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
  });
  const [previewImage, setPreviewImage] = useState<string | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (user) {
      setFormData({
        name: user.name || '',
        phone: user.phone || '',
      });
      setPreviewImage(user.profilePhotoUrl || null);
    }
  }, [user]);

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setSelectedFile(file);
      // Local preview
      const reader = new FileReader();
      reader.onloadend = () => {
        setPreviewImage(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    
    setSaving(true);
    try {
      let profilePhotoUrl = user.profilePhotoUrl;

      // Upload new photo if selected
      if (selectedFile) {
        const timestamp = Date.now();
        profilePhotoUrl = await db.uploadFile(selectedFile, `users/${user.id}/profile_${timestamp}`);
      }

      await updateUserProfile({
        name: formData.name,
        phone: formData.phone,
        profilePhotoUrl
      });
      
      alert('Profile updated successfully!');
    } catch (error) {
      console.error(error);
      alert('Failed to update profile.');
    } finally {
      setSaving(false);
    }
  };

  if (!user) return <div className="p-8 text-center flex justify-center"><Loader2 className="animate-spin mr-2"/> Loading profile...</div>;

  return (
    <div className="max-w-3xl mx-auto">
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        
        {/* Header Background */}
        <div className="h-32 bg-gradient-to-r from-indigo-500 to-purple-600"></div>
        
        <div className="px-8 pb-8">
          {/* Profile Photo Upload */}
          <div className="relative -mt-16 mb-8 flex flex-col items-center sm:items-start">
            <div className="relative group">
              <img 
                src={previewImage || `https://ui-avatars.com/api/?name=${user.name}&background=random`} 
                alt="Profile" 
                className="w-32 h-32 rounded-full border-4 border-white shadow-lg object-cover bg-white"
              />
              <label className="absolute bottom-0 right-0 bg-white p-2 rounded-full shadow-md cursor-pointer hover:bg-slate-50 transition-colors text-indigo-600">
                <Camera size={20} />
                <input type="file" className="hidden" accept="image/*" onChange={handleImageChange} />
              </label>
            </div>
            <div className="mt-4 text-center sm:text-left">
              <h2 className="text-2xl font-bold text-slate-800">{user.name}</h2>
              <p className="text-slate-500 font-medium capitalize flex items-center justify-center sm:justify-start">
                <Shield size={14} className="mr-1" /> {user.role}
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-6">
            
            {/* Read Only Fields */}
            <div className="md:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-6 bg-slate-50 p-6 rounded-xl border border-slate-100">
               <div className="space-y-1">
                 <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">Email Address</label>
                 <div className="flex items-center text-slate-600 font-medium bg-white p-2 rounded border border-slate-200 cursor-not-allowed">
                    <Mail size={16} className="mr-2 text-slate-400" />
                    {user.email}
                 </div>
                 <p className="text-[10px] text-slate-400">Email cannot be changed.</p>
               </div>
               
               <div className="space-y-1">
                 <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">Role</label>
                 <div className="flex items-center text-slate-600 font-medium bg-white p-2 rounded border border-slate-200 cursor-not-allowed capitalize">
                    <Shield size={16} className="mr-2 text-slate-400" />
                    {user.role}
                 </div>
                 <p className="text-[10px] text-slate-400">Role is assigned by system admin.</p>
               </div>
            </div>

            {/* Editable Fields */}
            <div className="md:col-span-2 border-t border-slate-100 pt-6">
                <h3 className="text-lg font-semibold text-slate-800 mb-4">Personal Details</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-2">Full Name</label>
                        <div className="relative">
                            <User className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-5 h-5" />
                            <input 
                                type="text" 
                                value={formData.name}
                                onChange={(e) => setFormData({...formData, name: e.target.value})}
                                className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none"
                                placeholder="Enter your full name"
                            />
                        </div>
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-2">Phone Number</label>
                        <div className="relative">
                            <Phone className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-5 h-5" />
                            <input 
                                type="tel" 
                                value={formData.phone}
                                onChange={(e) => setFormData({...formData, phone: e.target.value})}
                                className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none"
                                placeholder="+91 9876543210"
                            />
                        </div>
                    </div>
                </div>
            </div>

            <div className="md:col-span-2 pt-4 flex justify-end">
                <button 
                    type="submit" 
                    disabled={saving}
                    className="flex items-center bg-indigo-600 text-white px-6 py-2.5 rounded-lg font-semibold hover:bg-indigo-700 transition-colors shadow-lg shadow-indigo-200"
                >
                    {saving ? <Loader2 className="w-5 h-5 mr-2 animate-spin" /> : <Save className="w-5 h-5 mr-2" />}
                    {saving ? 'Saving...' : 'Save Changes'}
                </button>
            </div>

          </form>
        </div>
      </div>
    </div>
  );
};

export default Profile;