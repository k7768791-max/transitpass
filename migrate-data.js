const { initializeApp } = require('firebase/app');
const { getAuth } = require('firebase/auth');
const { getFirestore, collection, getDocs } = require('firebase/firestore');
const { getStorage, ref, getDownloadURL, uploadBytes } = require('firebase/storage');
const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');
const path = require('path');

const firebaseConfig = {
  apiKey: "AIzaSyCZTe5I2RRgXSVzO0T9MScBwBS692PKD6c",
  authDomain: "bus-reservation-system-b698b.firebaseapp.com",
  projectId: "bus-reservation-system-b698b",
  storageBucket: "bus-reservation-system-b698b.firebasestorage.app",
  messagingSenderId: "69002690302",
  appId: "1:69002690302:web:880eb676e2ec3b510b6faf",
  measurementId: "G-FBKXFFLKT3"
};

// Initialize Firebase
const firebaseApp = initializeApp(firebaseConfig);
const firestore = getFirestore(firebaseApp);
const firebaseStorage = getStorage(firebaseApp);

// Initialize Supabase
const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('Missing Supabase environment variables');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function exportUsers() {
  console.log('Exporting users from Firebase...');
  const usersRef = collection(firestore, 'users');
  const snapshot = await getDocs(usersRef);

  const users = [];
  snapshot.forEach(doc => {
    users.push({
      id: doc.id,
      ...doc.data()
    });
  });

  console.log(`Found ${users.length} users`);
  return users;
}

async function exportApplications() {
  console.log('Exporting applications from Firebase...');
  const applicationsRef = collection(firestore, 'applications');
  const snapshot = await getDocs(applicationsRef);

  const applications = [];
  snapshot.forEach(doc => {
    applications.push({
      id: doc.id,
      ...doc.data()
    });
  });

  console.log(`Found ${applications.length} applications`);
  return applications;
}

async function exportPasses() {
  console.log('Exporting passes from Firebase...');
  const passesRef = collection(firestore, 'passes');
  const snapshot = await getDocs(passesRef);

  const passes = [];
  snapshot.forEach(doc => {
    passes.push({
      id: doc.id,
      ...doc.data()
    });
  });

  console.log(`Found ${passes.length} passes`);
  return passes;
}

async function transformUserData(user) {
  return {
    id: user.id,
    name: user.name || '',
    email: user.email || '',
    role: user.role || 'user',
    phone: user.phone || null,
    profile_photo_url: user.profilePhotoUrl || null
  };
}

async function transformApplicationData(app) {
  return {
    id: app.id,
    user_id: app.userId,
    user_name: app.userName,
    source: app.source,
    destination: app.destination,
    duration: app.duration,
    type: app.type,
    single_trip_fare: app.singleTripFare || 0,
    total_amount: app.totalAmount || 0,
    discount_amount: app.discountAmount || 0,
    photo_url: app.photoUrl || null,
    id_proof_url: app.idProofUrl || null,
    special_id_url: app.specialIdUrl || null,
    status: app.status || 'pending',
    payment_status: app.paymentStatus || 'pending',
    admin_remarks: app.adminRemarks || null,
    transaction_id: app.transactionId || null,
    payer_mobile: app.payerMobile || null
  };
}

async function transformPassData(pass) {
  return {
    id: pass.id,
    application_id: pass.applicationId,
    user_id: pass.userId,
    user_name: pass.userName,
    source: pass.source,
    destination: pass.destination,
    duration: pass.duration,
    pass_type: pass.passType,
    valid_from: pass.validFrom,
    valid_till: pass.validTill,
    qr_code_data: pass.qrCodeData,
    is_active: pass.isActive !== false,
    photo_url: pass.photoUrl || null
  };
}

async function migrateFile(fileUrl, bucketName) {
  try {
    // Download file from Firebase Storage
    const response = await fetch(fileUrl);
    const buffer = await response.arrayBuffer();

    // Upload to Supabase Storage
    const fileName = path.basename(new URL(fileUrl).pathname);
    const { data, error } = await supabase.storage
      .from(bucketName)
      .upload(fileName, buffer, {
        contentType: response.headers.get('content-type') || 'application/octet-stream'
      });

    if (error) {
      console.error(`Error uploading ${fileName}:`, error);
      return null;
    }

    // Get public URL
    const { data: urlData } = supabase.storage
      .from(bucketName)
      .getPublicUrl(data.path);

    return urlData.publicUrl;
  } catch (error) {
    console.error('Error migrating file:', error);
    return null;
  }
}

async function importUsers(users) {
  console.log('Importing users to Supabase...');

  for (const user of users) {
    try {
      const transformedUser = await transformUserData(user);

      // Migrate profile photo if exists
      if (user.profilePhotoUrl && user.profilePhotoUrl.includes('firebasestorage')) {
        const newUrl = await migrateFile(user.profilePhotoUrl, 'user-photos');
        if (newUrl) {
          transformedUser.profile_photo_url = newUrl;
        }
      }

      const { error } = await supabase
        .from('users')
        .upsert(transformedUser);

      if (error) {
        console.error(`Error importing user ${user.id}:`, error);
      } else {
        console.log(`Imported user: ${user.email}`);
      }
    } catch (error) {
      console.error(`Error processing user ${user.id}:`, error);
    }
  }
}

async function importApplications(applications) {
  console.log('Importing applications to Supabase...');

  for (const app of applications) {
    try {
      const transformedApp = await transformApplicationData(app);

      // Migrate files if they exist
      if (app.photoUrl && app.photoUrl.includes('firebasestorage')) {
        const newUrl = await migrateFile(app.photoUrl, 'user-photos');
        if (newUrl) {
          transformedApp.photo_url = newUrl;
        }
      }

      if (app.idProofUrl && app.idProofUrl.includes('firebasestorage')) {
        const newUrl = await migrateFile(app.idProofUrl, 'documents');
        if (newUrl) {
          transformedApp.id_proof_url = newUrl;
        }
      }

      if (app.specialIdUrl && app.specialIdUrl.includes('firebasestorage')) {
        const newUrl = await migrateFile(app.specialIdUrl, 'documents');
        if (newUrl) {
          transformedApp.special_id_url = newUrl;
        }
      }

      const { error } = await supabase
        .from('applications')
        .upsert(transformedApp);

      if (error) {
        console.error(`Error importing application ${app.id}:`, error);
      } else {
        console.log(`Imported application: ${app.id}`);
      }
    } catch (error) {
      console.error(`Error processing application ${app.id}:`, error);
    }
  }
}

async function importPasses(passes) {
  console.log('Importing passes to Supabase...');

  for (const pass of passes) {
    try {
      const transformedPass = await transformPassData(pass);

      // Migrate photo if exists
      if (pass.photoUrl && pass.photoUrl.includes('firebasestorage')) {
        const newUrl = await migrateFile(pass.photoUrl, 'user-photos');
        if (newUrl) {
          transformedPass.photo_url = newUrl;
        }
      }

      const { error } = await supabase
        .from('passes')
        .upsert(transformedPass);

      if (error) {
        console.error(`Error importing pass ${pass.id}:`, error);
      } else {
        console.log(`Imported pass: ${pass.id}`);
      }
    } catch (error) {
      console.error(`Error processing pass ${pass.id}:`, error);
    }
  }
}

async function main() {
  try {
    console.log('Starting data migration from Firebase to Supabase...\n');

    // Export data from Firebase
    const users = await exportUsers();
    const applications = await exportApplications();
    const passes = await exportPasses();

    console.log('\n--- Starting Import ---\n');

    // Import data to Supabase
    await importUsers(users);
    await importApplications(applications);
    await importPasses(passes);

    console.log('\n✅ Data migration completed successfully!');

  } catch (error) {
    console.error('❌ Migration failed:', error);
    process.exit(1);
  }
}

// Run migration
main();
