import { createMiddleware } from '@tanstack/react-start';
import { setResponseHeader } from '@tanstack/react-start/server';
import { supabase } from '@/integrations/supabase/client';
export const attachDirectoryAuth = createMiddleware({type:'function'}).client(async ({next})=>{ const {data:{session}}=await supabase.auth.getSession(); return next({headers:session?{Authorization:`Bearer ${session.access_token}`}:{}}).server(async({next})=>{setResponseHeader("Cache-Control","private, no-store");return next();}); }).server(async({next})=>{setResponseHeader("Cache-Control","private, no-store");return next();});
