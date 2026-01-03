import React, { useState, useEffect } from 'react';
import { useAuth } from '../App';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Bus, LayoutDashboard, FilePlus, LogOut, QrCode, Menu, X, History, User as UserIcon } from 'lucide-react';

export const Layout: React.FC<{ children: React.ReactNode; title: string }> = ({ children, title }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  
  // Sidebar state: default open on desktop
  const [isSidebarOpen, setIsSidebarOpen] = useState(window.innerWidth >= 768);

  // Handle window resize to auto-collapse on mobile
  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth < 768) setIsSidebarOpen(false);
      else setIsSidebarOpen(true);
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const isActive = (path: string) => location.pathname === path ? "bg-indigo-700 text-white" : "text-indigo-100 hover:bg-indigo-600";

  const NavItem = ({ to, icon: Icon, label }: { to: string; icon: any; label: string }) => (
    <Link 
      to={to} 
      className={`flex items-center ${isSidebarOpen ? 'px-4 space-x-3' : 'justify-center px-2'} py-3 rounded-lg transition-all duration-200 ${isActive(to)} group relative`}
      title={!isSidebarOpen ? label : ''}
    >
      <Icon size={20} className="flex-shrink-0" />
      {isSidebarOpen && <span className="whitespace-nowrap transition-opacity duration-200">{label}</span>}
      
      {/* Tooltip for collapsed mode */}
      {!isSidebarOpen && (
        <div className="absolute left-full ml-2 px-2 py-1 bg-slate-800 text-white text-xs rounded opacity-0 group-hover:opacity-100 pointer-events-none whitespace-nowrap z-50">
          {label}
        </div>
      )}
    </Link>
  );

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Mobile Overlay */}
      {isSidebarOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-20 md:hidden"
          onClick={() => setIsSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside 
        className={`fixed inset-y-0 left-0 z-30 bg-indigo-900 text-white transition-all duration-300 ease-in-out shadow-xl flex flex-col
          ${isSidebarOpen ? 'w-64 translate-x-0' : 'w-64 -translate-x-full md:translate-x-0 md:w-20'} 
        `}
      >
        {/* Sidebar Header */}
        <div className={`h-16 flex items-center px-4 border-b border-indigo-800 ${isSidebarOpen ? 'justify-between' : 'justify-center'}`}>
          <div className="flex items-center space-x-2 font-bold text-xl overflow-hidden">
            <Bus className="h-7 w-7 flex-shrink-0 text-indigo-400" />
            {isSidebarOpen && <span className="whitespace-nowrap">TransitPass</span>}
          </div>
          {/* Mobile Close Button */}
          <button onClick={() => setIsSidebarOpen(false)} className="md:hidden p-1 rounded hover:bg-indigo-800 text-indigo-200">
            <X size={20} />
          </button>
        </div>
          
        {/* Navigation */}
        <nav className="flex-1 p-4 space-y-2 overflow-y-auto overflow-x-hidden">
          {user?.role === 'user' && (
            <>
              <NavItem to="/user" icon={LayoutDashboard} label="Dashboard" />
              <NavItem to="/apply" icon={FilePlus} label="New Pass" />
            </>
          )}

          {user?.role === 'admin' && (
            <>
              <NavItem to="/admin" icon={LayoutDashboard} label="Dashboard" />
              <NavItem to="/admin/history" icon={History} label="Past Passes" />
            </>
          )}

          {user?.role === 'conductor' && (
            <NavItem to="/conductor" icon={QrCode} label="QR Scanner" />
          )}

          <div className="my-4 border-t border-indigo-800/50"></div>
          <NavItem to="/profile" icon={UserIcon} label="Profile" />
        </nav>

        {/* User Footer */}
        <div className="p-4 border-t border-indigo-800 bg-indigo-950/50">
          <div className={`flex items-center ${isSidebarOpen ? 'space-x-3' : 'justify-center'} mb-4`}>
            <img 
              src={user?.profilePhotoUrl || `https://ui-avatars.com/api/?name=${user?.name}&background=random`} 
              alt="Profile" 
              className="w-9 h-9 rounded-full border-2 border-indigo-500 bg-white object-cover"
            />
            {isSidebarOpen && (
              <div className="flex-1 min-w-0 overflow-hidden">
                <p className="text-sm font-medium truncate">{user?.name}</p>
                <p className="text-xs text-indigo-300 truncate capitalize">{user?.role}</p>
              </div>
            )}
          </div>
          <button 
            onClick={handleLogout}
            className={`flex items-center ${isSidebarOpen ? 'w-full px-4 space-x-3' : 'justify-center'} py-2 text-indigo-200 hover:text-white hover:bg-indigo-800 rounded-lg transition-colors`}
            title={!isSidebarOpen ? "Sign Out" : ""}
          >
            <LogOut size={18} />
            {isSidebarOpen && <span>Sign Out</span>}
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className={`flex-1 flex flex-col min-h-screen transition-all duration-300 ${isSidebarOpen ? 'md:ml-64' : 'md:ml-20'}`}>
        {/* Top Header */}
        <header className="bg-white shadow-sm h-16 flex items-center justify-between px-4 sticky top-0 z-10 border-b border-slate-200">
          <div className="flex items-center">
            <button 
              onClick={() => setIsSidebarOpen(!isSidebarOpen)}
              className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 mr-3 focus:outline-none transition-colors"
            >
              <Menu size={24} />
            </button>
            <h1 className="text-xl font-bold text-slate-800 truncate">{title}</h1>
          </div>
          
          <div className="hidden sm:flex items-center text-sm text-slate-500">
            <span className="bg-indigo-50 text-indigo-700 px-3 py-1 rounded-full text-xs font-semibold capitalize">
               {user?.role} Portal
            </span>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 p-4 md:p-8 overflow-auto">
          {children}
        </main>
      </div>
    </div>
  );
};