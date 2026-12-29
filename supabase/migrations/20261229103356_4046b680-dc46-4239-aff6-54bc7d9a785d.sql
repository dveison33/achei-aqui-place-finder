GRANT SELECT ON public.pagamentos TO authenticated;
CREATE POLICY admin_ver_pagamentos ON public.pagamentos FOR SELECT TO authenticated USING (achei_private.has_role((SELECT auth.uid()), 'admin'));