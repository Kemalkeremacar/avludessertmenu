-- Run in Supabase SQL Editor if delete is blocked by RLS
CREATE POLICY "Allow admin delete menu_items"
  ON menu_items FOR DELETE TO authenticated
  USING (auth.email() = 'raffikokereci@polat.com');
