import { createClient } from '@supabase/supabase-js';
import type { Database } from '@/integrations/supabase/types';
export function publicClient() {
 const url=process.env['SUPABASE_URL'] || 'https://ziywrejzzjjimfiqbrzs.supabase.co';
 const key=process.env['SUPABASE_PUBLISHABLE_KEY'] || 'sb_publishable_hRgZIOghQbI85wavIlqBkg_6Q4XOmeL';
 return createClient<Database>(url,key,{auth:{persistSession:false,autoRefreshToken:false},global:{fetch:(input,init)=>{const headers=new Headers(init?.headers);if(headers.get('Authorization')===`Bearer ${key}`)headers.delete('Authorization');headers.set('apikey',key);return fetch(input,{...init,headers});}}});
}
