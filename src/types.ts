export type UserRole = 'user' | 'admin' | 'conductor';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  phone?: string;
  profilePhotoUrl?: string;
}

export interface Route {
  id: string;
  name: string;
  source: string;
  destination: string;
  farePrice: number;
}

export const STATIONS = [
  "Nagole", "Uppal", "Stadium", "NGRI", "Habsiguda", "Tarnaka", "Mettuguda", 
  "Sec-East", "Parade Ground", "Paradise", "Rasoolpura", "Prakash Nagar", 
  "Begumpet", "Ameerpet", "Madhura Nagar", "Yusufguda", "Jubilee Road No. 5", 
  "JCP", "Pedamma temple", "Madhapur", "Durgama cheruvu", "Hitec City", 
  "Raidurg", "Miyapur", "JNTU College", "KPHB Colony", "Kukatpally", 
  "Balanagar", "Moosapat", "Bharat Nagar", "Erragadda", "ESI Hospital", 
  "S.R. Nagar", "Punjagutta", "Irrum Manzil", "Khairatabad", "Lakdi-Ka-Pul", 
  "Assembly", "Nampally", "Gandhi Bhavan", "OMC", "MG Bus Station", 
  "Malakpet", "New Market", "Musarambagh", "Dilsukhnagar", "Chaitanyapuri", 
  "Victoria Memorial", "L.B Nagar"
];

export type ApplicationStatus = 'pending' | 'approved' | 'rejected';
export type PaymentStatus = 'pending' | 'verification_pending' | 'success' | 'failed';
export type PassType = 'student' | 'employee' | 'general';
export type PassDuration = 30 | 60 | 90;

export interface PassApplication {
  id: string;
  userId: string;
  userName: string;
  
  // New Fields for Point-to-Point
  source: string;
  destination: string;
  duration: PassDuration;
  type: PassType;
  
  // Financials
  singleTripFare: number;
  totalAmount: number; // Final amount after discount
  discountAmount: number;
  
  // Docs
  photoUrl: string;
  idProofUrl: string; // Aadhar
  specialIdUrl?: string; // College or Employee ID
  
  status: ApplicationStatus;
  paymentStatus: PaymentStatus;
  adminRemarks?: string;
  createdAt: string;
  transactionId?: string;
  payerMobile?: string;
}

export interface BusPass {
  id: string;
  applicationId: string;
  userId: string;
  userName: string;
  
  source: string;
  destination: string;
  duration: number;
  passType: PassType;
  
  validFrom: string;
  validTill: string;
  qrCodeData: string;
  isActive: boolean;
  photoUrl: string;
}

export interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
}