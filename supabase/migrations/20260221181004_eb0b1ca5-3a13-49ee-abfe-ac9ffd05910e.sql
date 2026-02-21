
CREATE TABLE public.contact_submissions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  first_name TEXT NOT NULL,
  last_name TEXT,
  email TEXT NOT NULL,
  phone TEXT,
  subject TEXT,
  message TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.contact_submissions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "public_insert_contact_submissions"
ON public.contact_submissions
FOR INSERT
WITH CHECK (true);

CREATE POLICY "admin_all_contact_submissions"
ON public.contact_submissions
FOR ALL
USING (true)
WITH CHECK (true);
