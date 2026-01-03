import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  const errorMessage = `
    ❌ Missing Supabase environment variables!
    
    Please create a .env file in your project root with:
    
    VITE_SUPABASE_URL=https://your-project.supabase.co
    VITE_SUPABASE_ANON_KEY=your-anon-key-here
    
    Get these values from: Supabase Dashboard → Settings → API
  `;
  console.error(errorMessage);
  throw new Error('Missing Supabase environment variables. Check console for details.');
}

// Validate URL format
if (!supabaseUrl.startsWith('https://') || !supabaseUrl.includes('.supabase.co')) {
  const errorMessage = `
    ❌ Invalid Supabase URL format!
    
    Your URL: ${supabaseUrl}
    
    Expected format: https://your-project-ref.supabase.co
    
    Please check your .env file and ensure the URL is correct.
    Get the correct URL from: Supabase Dashboard → Settings → API
  `;
  console.error(errorMessage);
  throw new Error('Invalid Supabase URL format. Check console for details.');
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

// Auth helper functions
export const auth = {
  getUser: () => supabase.auth.getUser(),
  signOut: () => supabase.auth.signOut(),
  onAuthStateChange: (callback: (event: string, session: any) => void) =>
    supabase.auth.onAuthStateChange(callback),
};

// Export supabase for direct access if needed
export default supabase;