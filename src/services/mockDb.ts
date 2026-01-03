
import { User, PassApplication, BusPass, UserRole, STATIONS, PassType, PassDuration } from '../types';

const MOCK_USERS: User[] = [
  { id: 'u1', name: 'John Doe', email: 'john@example.com', role: 'user', profilePhotoUrl: 'https://picsum.photos/200' },
  { id: 'a1', name: 'Admin User', email: 'admin@transit.com', role: 'admin' },
  { id: 'c1', name: 'Conductor Mike', email: 'conductor@transit.com', role: 'conductor' },
];

class MockDatabase {
  private get<T>(key: string): T[] {
    const data = localStorage.getItem(key);
    return data ? JSON.parse(data) : [];
  }

  private set<T>(key: string, data: T[]) {
    localStorage.setItem(key, JSON.stringify(data));
  }

  // Helper to init default users if local storage is empty
  private initUsers() {
    const users = this.get<User>('users');
    if (users.length === 0) {
      this.set('users', MOCK_USERS);
    }
  }

  // Auth Simulation
  async login(email: string, role: UserRole): Promise<User> {
    this.initUsers();
    await new Promise(r => setTimeout(r, 800));
    
    const users = this.get<User>('users');
    let user = users.find(u => u.email === email && u.role === role);
    
    if (!user) {
        user = { 
            id: Math.random().toString(36).substr(2, 9), 
            name: email.split('@')[0], 
            email, 
            role,
            profilePhotoUrl: `https://ui-avatars.com/api/?name=${email.split('@')[0]}&background=random`
        };
        // Persist new user
        this.set('users', [...users, user]);
    }
    return user;
  }

  async updateUser(updatedUser: User): Promise<void> {
    await new Promise(r => setTimeout(r, 600));
    const users = this.get<User>('users');
    const index = users.findIndex(u => u.id === updatedUser.id);
    
    if (index !== -1) {
      users[index] = updatedUser;
      this.set('users', users);
    }
  }

  // --- FARE LOGIC ---
  
  // Simulating the Matrix from the PDF without hardcoding 2500 entries.
  // Logic: 10 base + 5 per 3 stations of distance roughly approximates the chart.
  getSingleTripFare(source: string, destination: string): number {
    if (source === destination) return 0;
    
    const idx1 = STATIONS.indexOf(source);
    const idx2 = STATIONS.indexOf(destination);
    
    if (idx1 === -1 || idx2 === -1) return 0;
    
    const distance = Math.abs(idx1 - idx2);
    
    // Approximate algorithm to match the chart provided
    // E.g. Nagole(0) to Uppal(1) = 10. Nagole(0) to L.B Nagar(~48) = 60.
    // Base 10. Max 60.
    let fare = 10 + Math.floor(distance * 1.5);
    if (fare > 60) fare = 60;
    
    // Round to nearest 5
    return Math.ceil(fare / 5) * 5; 
  }

  calculatePassAmount(source: string, destination: string, type: PassType, duration: PassDuration) {
    const singleFare = this.getSingleTripFare(source, destination);
    
    // 2 trips per day * duration
    const grossTotal = singleFare * 2 * duration;
    
    let discountPercent = 0;
    if (type === 'student') discountPercent = 0.20; // 20%
    if (type === 'employee') discountPercent = 0.10; // 10%
    if (type === 'general') discountPercent = 0.05; // 5%

    const discountAmount = Math.round(grossTotal * discountPercent);
    const totalAmount = grossTotal - discountAmount;

    return {
        singleFare,
        grossTotal,
        discountPercent,
        discountAmount,
        totalAmount
    };
  }

  // Applications
  async createApplication(app: Omit<PassApplication, 'id' | 'status' | 'paymentStatus' | 'createdAt' | 'singleTripFare' | 'totalAmount' | 'discountAmount'>): Promise<PassApplication> {
    await new Promise(r => setTimeout(r, 1000));
    const applications = this.get<PassApplication>('applications');
    
    // Calculate final financials on server side (simulated)
    const financials = this.calculatePassAmount(app.source, app.destination, app.type, app.duration);

    const newApp: PassApplication = {
      ...app,
      singleTripFare: financials.singleFare,
      totalAmount: financials.totalAmount,
      discountAmount: financials.discountAmount,
      id: Math.random().toString(36).substr(2, 9),
      status: 'pending',
      paymentStatus: 'pending',
      createdAt: new Date().toISOString(),
    };
    this.set('applications', [...applications, newApp]);
    return newApp;
  }

  getApplications(userId?: string): PassApplication[] {
    const apps = this.get<PassApplication>('applications');
    if (userId) return apps.filter(a => a.userId === userId);
    return apps;
  }

  getApplicationById(id: string): PassApplication | undefined {
    const apps = this.get<PassApplication>('applications');
    return apps.find(a => a.id === id);
  }

  async updateApplicationStatus(id: string, status: 'approved' | 'rejected', remarks?: string): Promise<void> {
    await new Promise(r => setTimeout(r, 600));
    const apps = this.get<PassApplication>('applications');
    const index = apps.findIndex(a => a.id === id);
    if (index !== -1) {
      apps[index].status = status;
      if (remarks) apps[index].adminRemarks = remarks;
      this.set('applications', apps);
    }
  }

  async processPayment(appId: string, transactionId: string, mobile: string): Promise<void> {
    await new Promise(r => setTimeout(r, 1000));
    const apps = this.get<PassApplication>('applications');
    const appIndex = apps.findIndex(a => a.id === appId);
    
    if (appIndex !== -1) {
      apps[appIndex].paymentStatus = 'verification_pending';
      apps[appIndex].transactionId = transactionId;
      apps[appIndex].payerMobile = mobile;
      this.set('applications', apps);
    }
  }

  async verifyPayment(appId: string): Promise<void> {
    await new Promise(r => setTimeout(r, 800));
    const apps = this.get<PassApplication>('applications');
    const appIndex = apps.findIndex(a => a.id === appId);
    
    if (appIndex !== -1) {
      // Prevent duplicates
      const existingPasses = this.get<BusPass>('passes');
      if (existingPasses.some(p => p.applicationId === appId)) {
          console.warn("Pass already exists for this application");
          return;
      }

      apps[appIndex].paymentStatus = 'success';
      apps[appIndex].status = 'approved';
      this.set('applications', apps);
      
      this.generatePass(apps[appIndex]);
    }
  }

  async rejectPayment(appId: string): Promise<void> {
    await new Promise(r => setTimeout(r, 800));
    const apps = this.get<PassApplication>('applications');
    const appIndex = apps.findIndex(a => a.id === appId);
    
    if (appIndex !== -1) {
      apps[appIndex].paymentStatus = 'failed';
      this.set('applications', apps);
    }
  }

  private generatePass(app: PassApplication) {
    const passes = this.get<BusPass>('passes');

    const validFrom = new Date();
    const validTill = new Date();
    validTill.setDate(validTill.getDate() + app.duration); // Add 30, 60, or 90 days

    const passId = `PASS-${Math.random().toString(36).substr(2, 6).toUpperCase()}`;
    
    // QR Payload for Conductor
    const qrPayload = {
        passId: passId,
        uid: app.userId,
        name: app.userName,
        type: app.type,
        src: app.source,
        dest: app.destination,
        days: app.duration,
        validFrom: validFrom.toISOString().split('T')[0],
        validTill: validTill.toISOString().split('T')[0],
        status: 'ACTIVE'
    };

    const newPass: BusPass = {
      id: passId,
      applicationId: app.id,
      userId: app.userId,
      userName: app.userName,
      source: app.source,
      destination: app.destination,
      duration: app.duration,
      passType: app.type,
      validFrom: validFrom.toISOString(),
      validTill: validTill.toISOString(),
      qrCodeData: JSON.stringify(qrPayload),
      isActive: true,
      photoUrl: app.photoUrl
    };
    this.set('passes', [...passes, newPass]);
  }

  getPasses(userId?: string): BusPass[] {
    const passes = this.get<BusPass>('passes');
    if (userId) return passes.filter(p => p.userId === userId);
    return passes;
  }

  validatePass(qrData: string): { valid: boolean; message: string; pass?: BusPass } {
    try {
        const parsed = JSON.parse(qrData);
        const passes = this.get<BusPass>('passes');
        const pass = passes.find(p => p.id === parsed.passId);

        if (!pass) return { valid: false, message: 'Pass not found in system.' };
        
        const now = new Date();
        const validTill = new Date(pass.validTill);

        if (now > validTill) return { valid: false, message: 'Pass Expired', pass };
        if (!pass.isActive) return { valid: false, message: 'Pass Suspended', pass };

        return { valid: true, message: 'Valid Pass', pass };

    } catch (e) {
        return { valid: false, message: 'Invalid QR Format' };
    }
  }
}

export const db = new MockDatabase();
