import { supabase } from './supabaseConfig';
import { User, PassApplication, BusPass, UserRole, STATIONS, PassType, PassDuration } from '../types';

class DatabaseService {

  // --- AUTHENTICATION ---

  async signUp(email: string, password: string, name: string, role: UserRole): Promise<User> {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          name,
          role
        }
      }
    });

    if (error) throw error;
    if (!data.user) throw new Error('User creation failed');

    // Profile will be created automatically by the trigger
    // Fetch the created profile
    const profile = await this.getUserProfile(data.user.id);
    if (!profile) throw new Error('User profile not found');

    return profile;
  }

  async signIn(email: string, password: string): Promise<User> {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password
    });

    if (error) throw error;
    if (!data.user) throw new Error('Sign in failed');

    // Fetch User Profile
    const profile = await this.getUserProfile(data.user.id);
    if (!profile) throw new Error('User profile not found');

    return profile;
  }

  async googleSignIn(role: UserRole = 'user'): Promise<User> {
    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: window.location.origin,
        queryParams: {
          access_type: 'offline',
          prompt: 'consent'
        }
      }
    });

    if (error) throw error;

    // Note: OAuth redirects, so the profile handling happens after redirect
    // This method initiates the OAuth flow
    throw new Error('OAuth redirect initiated');
  }

  async logout(): Promise<void> {
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
  }

  async getUserProfile(uid: string): Promise<User | null> {
    const { data, error } = await supabase
      .from('users')
      .select('*')
      .eq('id', uid)
      .single();

    if (error) {
      if (error.code === 'PGRST116') return null;
      throw error;
    }

    return {
      id: data.id,
      name: data.name,
      email: data.email,
      role: data.role,
      phone: data.phone,
      profilePhotoUrl: data.profile_photo_url
    } as User;
  }

  async updateUser(updatedUser: User): Promise<void> {
    const { error } = await supabase
      .from('users')
      .update({
        name: updatedUser.name,
        email: updatedUser.email,
        role: updatedUser.role,
        phone: updatedUser.phone,
        profile_photo_url: updatedUser.profilePhotoUrl
      })
      .eq('id', updatedUser.id);

    if (error) throw error;
  }

  // --- STORAGE ---

  async uploadFile(file: File, path: string): Promise<string> {
    const { data, error } = await supabase.storage
      .from('user-photos') // or 'documents' based on file type
      .upload(path, file);

    if (error) throw error;

    const { data: urlData } = supabase.storage
      .from('user-photos')
      .getPublicUrl(data.path);

    return urlData.publicUrl;
  }

  // --- FARE LOGIC (Client-side helper) ---

  getSingleTripFare(source: string, destination: string): number {
    if (source === destination) return 0;
    const idx1 = STATIONS.indexOf(source);
    const idx2 = STATIONS.indexOf(destination);
    if (idx1 === -1 || idx2 === -1) return 0;
    const distance = Math.abs(idx1 - idx2);
    let fare = 10 + Math.floor(distance * 1.5);
    if (fare > 60) fare = 60;
    return Math.ceil(fare / 5) * 5;
  }

  calculatePassAmount(source: string, destination: string, type: PassType, duration: PassDuration) {
    const singleFare = this.getSingleTripFare(source, destination);
    const grossTotal = singleFare * 2 * duration;

    let discountPercent = 0;
    if (type === 'student') discountPercent = 0.20;
    if (type === 'employee') discountPercent = 0.10;
    if (type === 'general') discountPercent = 0.05;

    const discountAmount = Math.round(grossTotal * discountPercent);
    const totalAmount = grossTotal - discountAmount;

    return { singleFare, grossTotal, discountPercent, discountAmount, totalAmount };
  }

  // --- APPLICATIONS ---

  async createApplication(app: Omit<PassApplication, 'id' | 'status' | 'paymentStatus' | 'createdAt' | 'singleTripFare' | 'totalAmount' | 'discountAmount'>): Promise<PassApplication> {
    const financials = this.calculatePassAmount(app.source, app.destination, app.type, app.duration);

    const newAppData = {
      user_id: app.userId,
      user_name: app.userName,
      source: app.source,
      destination: app.destination,
      duration: app.duration,
      type: app.type,
      single_trip_fare: financials.singleFare,
      total_amount: financials.totalAmount,
      discount_amount: financials.discountAmount,
      photo_url: app.photoUrl,
      id_proof_url: app.idProofUrl,
      special_id_url: app.specialIdUrl,
      status: 'pending',
      payment_status: 'pending'
    };

    const { data, error } = await supabase
      .from('applications')
      .insert(newAppData)
      .select()
      .single();

    if (error) throw error;

    return {
      id: data.id,
      userId: data.user_id,
      userName: data.user_name,
      source: data.source,
      destination: data.destination,
      duration: data.duration,
      type: data.type,
      singleTripFare: data.single_trip_fare,
      totalAmount: data.total_amount,
      discountAmount: data.discount_amount,
      photoUrl: data.photo_url,
      idProofUrl: data.id_proof_url,
      specialIdUrl: data.special_id_url,
      status: data.status,
      paymentStatus: data.payment_status,
      adminRemarks: data.admin_remarks,
      createdAt: data.created_at,
      transactionId: data.transaction_id,
      payerMobile: data.payer_mobile
    } as PassApplication;
  }

  async getApplications(userId?: string): Promise<PassApplication[]> {
    let query = supabase.from('applications').select('*');

    if (userId) {
      query = query.eq('user_id', userId);
    }

    const { data, error } = await query.order('created_at', { ascending: false });

    if (error) throw error;

    return data.map(item => ({
      id: item.id,
      userId: item.user_id,
      userName: item.user_name,
      source: item.source,
      destination: item.destination,
      duration: item.duration,
      type: item.type,
      singleTripFare: item.single_trip_fare,
      totalAmount: item.total_amount,
      discountAmount: item.discount_amount,
      photoUrl: item.photo_url,
      idProofUrl: item.id_proof_url,
      specialIdUrl: item.special_id_url,
      status: item.status,
      paymentStatus: item.payment_status,
      adminRemarks: item.admin_remarks,
      createdAt: item.created_at,
      transactionId: item.transaction_id,
      payerMobile: item.payer_mobile
    })) as PassApplication[];
  }

  async getApplicationById(id: string): Promise<PassApplication | undefined> {
    const { data, error } = await supabase
      .from('applications')
      .select('*')
      .eq('id', id)
      .single();

    if (error) {
      if (error.code === 'PGRST116') return undefined;
      throw error;
    }

    return {
      id: data.id,
      userId: data.user_id,
      userName: data.user_name,
      source: data.source,
      destination: data.destination,
      duration: data.duration,
      type: data.type,
      singleTripFare: data.single_trip_fare,
      totalAmount: data.total_amount,
      discountAmount: data.discount_amount,
      photoUrl: data.photo_url,
      idProofUrl: data.id_proof_url,
      specialIdUrl: data.special_id_url,
      status: data.status,
      paymentStatus: data.payment_status,
      adminRemarks: data.admin_remarks,
      createdAt: data.created_at,
      transactionId: data.transaction_id,
      payerMobile: data.payer_mobile
    } as PassApplication;
  }

  async updateApplicationStatus(id: string, status: 'approved' | 'rejected', remarks?: string): Promise<void> {
    const { error } = await supabase
      .from('applications')
      .update({
        status,
        admin_remarks: remarks || ""
      })
      .eq('id', id);

    if (error) throw error;
  }

  async processPayment(appId: string, transactionId: string, mobile: string): Promise<void> {
    const { error } = await supabase
      .from('applications')
      .update({
        payment_status: 'verification_pending',
        transaction_id: transactionId,
        payer_mobile: mobile
      })
      .eq('id', appId);

    if (error) throw error;
  }

  async verifyPayment(appId: string): Promise<void> {
    // Get application data
    const app = await this.getApplicationById(appId);
    if (!app) throw new Error("Application not found");

    // Check for existing pass
    const { data: existingPasses, error: passError } = await supabase
      .from('passes')
      .select('id')
      .eq('application_id', appId);

    if (passError) throw passError;

    if (existingPasses && existingPasses.length > 0) {
      console.warn("Pass already exists");
      return;
    }

    // 1. Generate Pass First
    await this.generatePass(app);

    // 2. Update Application Status only if pass generation succeeded
    const { error: updateError } = await supabase
      .from('applications')
      .update({
        payment_status: 'success',
        status: 'approved'
      })
      .eq('id', appId);

    if (updateError) throw updateError;
  }

  async rejectPayment(appId: string): Promise<void> {
    const { error } = await supabase
      .from('applications')
      .update({ payment_status: 'failed' })
      .eq('id', appId);

    if (error) throw error;
  }

  private async generatePass(app: PassApplication): Promise<void> {
    const validFrom = new Date();
    const validTill = new Date();
    validTill.setDate(validTill.getDate() + app.duration);

    // Generate readable Pass ID
    const randomStr = Math.random().toString(36).substr(2, 6).toUpperCase();
    const passId = `PASS-${randomStr}`;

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

    const newPassData = {
      id: passId,
      application_id: app.id,
      user_id: app.userId,
      user_name: app.userName,
      source: app.source,
      destination: app.destination,
      duration: app.duration,
      pass_type: app.type,
      valid_from: validFrom.toISOString(),
      valid_till: validTill.toISOString(),
      qr_code_data: JSON.stringify(qrPayload),
      is_active: true,
      photo_url: app.photoUrl
    };

    const { error } = await supabase
      .from('passes')
      .insert(newPassData);

    if (error) throw error;
  }

  async getPasses(userId?: string): Promise<BusPass[]> {
    let query = supabase.from('passes').select('*');

    if (userId) {
      query = query.eq('user_id', userId);
    }

    const { data, error } = await query.order('created_at', { ascending: false });

    if (error) throw error;

    return data.map(item => ({
      id: item.id,
      applicationId: item.application_id,
      userId: item.user_id,
      userName: item.user_name,
      source: item.source,
      destination: item.destination,
      duration: item.duration,
      passType: item.pass_type,
      validFrom: item.valid_from,
      validTill: item.valid_till,
      qrCodeData: item.qr_code_data,
      isActive: item.is_active,
      photoUrl: item.photo_url,
      createdAt: item.created_at
    })) as BusPass[];
  }

  async validatePass(qrData: string): Promise<{ valid: boolean; message: string; pass?: BusPass }> {
    try {
      const parsed = JSON.parse(qrData);
      if (!parsed.passId) return { valid: false, message: 'Invalid QR Format' };

      const { data, error } = await supabase
        .from('passes')
        .select('*')
        .eq('id', parsed.passId)
        .single();

      if (error) {
        if (error.code === 'PGRST116') return { valid: false, message: 'Pass not found in system.' };
        throw error;
      }

      const pass = {
        id: data.id,
        applicationId: data.application_id,
        userId: data.user_id,
        userName: data.user_name,
        source: data.source,
        destination: data.destination,
        duration: data.duration,
        passType: data.pass_type,
        validFrom: data.valid_from,
        validTill: data.valid_till,
        qrCodeData: data.qr_code_data,
        isActive: data.is_active,
        photoUrl: data.photo_url,
        createdAt: data.created_at
      } as BusPass;

      const now = new Date();
      const validTill = new Date(pass.validTill);

      if (now > validTill) return { valid: false, message: 'Pass Expired', pass };
      if (!pass.isActive) return { valid: false, message: 'Pass Suspended', pass };

      return { valid: true, message: 'Valid Pass', pass };

    } catch (e) {
      return { valid: false, message: 'Invalid QR Data' };
    }
  }
}

export const db = new DatabaseService();