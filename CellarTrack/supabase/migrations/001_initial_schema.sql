-- ============================================================
-- CellarTrack Database Schema
-- ============================================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================================
-- TABLES
-- ============================================================

CREATE TABLE businesses (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE users (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('admin', 'staff')) DEFAULT 'staff',
  name TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL CHECK (status IN ('active', 'readonly', 'deleted')) DEFAULT 'active',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE locations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT
);

CREATE TABLE products (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('Wine', 'Liquor', 'Beer', 'Other')),
  category TEXT NOT NULL DEFAULT '',
  size TEXT NOT NULL DEFAULT '',
  cost_price NUMERIC(10,2) NOT NULL DEFAULT 0,
  sale_price NUMERIC(10,2) NOT NULL DEFAULT 0,
  distributor TEXT,
  vintage_year INTEGER
);

CREATE TABLE barcodes (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  barcode_value TEXT NOT NULL
);

-- Unique barcode per business (via product's business)
CREATE UNIQUE INDEX barcodes_unique_per_business
  ON barcodes (barcode_value, (SELECT business_id FROM products WHERE id = product_id));

-- Simpler approach: globally unique barcodes within a business
-- We'll enforce this in application logic + a trigger

CREATE TABLE stock (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  location_id UUID NOT NULL REFERENCES locations(id) ON DELETE CASCADE,
  quantity NUMERIC(10,2) NOT NULL DEFAULT 0 CHECK (quantity >= 0),
  UNIQUE(product_id, location_id)
);

CREATE TABLE movements (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  action_type TEXT NOT NULL CHECK (action_type IN ('check_in', 'check_out', 'transfer', 'bulk_update')),
  product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  from_location_id UUID REFERENCES locations(id),
  to_location_id UUID REFERENCES locations(id),
  quantity NUMERIC(10,2) NOT NULL,
  user_id UUID NOT NULL REFERENCES users(id),
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE inventory_sessions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('in_progress', 'completed')) DEFAULT 'in_progress',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  completed_at TIMESTAMPTZ
);

CREATE TABLE session_locations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  session_id UUID NOT NULL REFERENCES inventory_sessions(id) ON DELETE CASCADE,
  location_id UUID NOT NULL REFERENCES locations(id) ON DELETE CASCADE,
  status TEXT NOT NULL CHECK (status IN ('pending', 'complete')) DEFAULT 'pending',
  UNIQUE(session_id, location_id)
);

CREATE TABLE session_counts (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  session_id UUID NOT NULL REFERENCES inventory_sessions(id) ON DELETE CASCADE,
  location_id UUID NOT NULL REFERENCES locations(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  quantity NUMERIC(10,2) NOT NULL DEFAULT 0
);

CREATE TABLE subscriptions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  platform TEXT NOT NULL CHECK (platform IN ('apple', 'google')),
  product_id TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('active', 'lapsed', 'cancelled')) DEFAULT 'active',
  seat_count INTEGER NOT NULL DEFAULT 0,
  current_period_end TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE invitations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  business_id UUID NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  invited_by UUID NOT NULL REFERENCES users(id),
  accepted BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- INDEXES
-- ============================================================

CREATE INDEX idx_users_business ON users(business_id);
CREATE INDEX idx_products_business ON products(business_id);
CREATE INDEX idx_stock_product ON stock(product_id);
CREATE INDEX idx_stock_location ON stock(location_id);
CREATE INDEX idx_movements_business ON movements(business_id);
CREATE INDEX idx_movements_created ON movements(created_at DESC);
CREATE INDEX idx_barcodes_value ON barcodes(barcode_value);
CREATE INDEX idx_barcodes_product ON barcodes(product_id);
CREATE INDEX idx_sessions_business ON inventory_sessions(business_id);
CREATE INDEX idx_session_locations_session ON session_locations(session_id);
CREATE INDEX idx_session_counts_session ON session_counts(session_id);
CREATE INDEX idx_invitations_email ON invitations(email);

-- ============================================================
-- ROW LEVEL SECURITY
-- ============================================================

ALTER TABLE businesses ENABLE ROW LEVEL SECURITY;
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE locations ENABLE ROW LEVEL SECURITY;
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE barcodes ENABLE ROW LEVEL SECURITY;
ALTER TABLE stock ENABLE ROW LEVEL SECURITY;
ALTER TABLE movements ENABLE ROW LEVEL SECURITY;
ALTER TABLE inventory_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE session_locations ENABLE ROW LEVEL SECURITY;
ALTER TABLE session_counts ENABLE ROW LEVEL SECURITY;
ALTER TABLE subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE invitations ENABLE ROW LEVEL SECURITY;

-- Helper function to get user's business_id
CREATE OR REPLACE FUNCTION get_user_business_id()
RETURNS UUID AS $$
  SELECT business_id FROM users WHERE id = auth.uid()
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- Helper function to get user's role
CREATE OR REPLACE FUNCTION get_user_role()
RETURNS TEXT AS $$
  SELECT role FROM users WHERE id = auth.uid()
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- Helper function to get user's status
CREATE OR REPLACE FUNCTION get_user_status()
RETURNS TEXT AS $$
  SELECT status FROM users WHERE id = auth.uid()
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- Helper: is user active (not readonly or deleted)?
CREATE OR REPLACE FUNCTION is_user_active()
RETURNS BOOLEAN AS $$
  SELECT EXISTS (
    SELECT 1 FROM users
    WHERE id = auth.uid()
    AND status = 'active'
  )
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- Helper: is user admin?
CREATE OR REPLACE FUNCTION is_user_admin()
RETURNS BOOLEAN AS $$
  SELECT EXISTS (
    SELECT 1 FROM users
    WHERE id = auth.uid()
    AND role = 'admin'
  )
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- BUSINESSES: users can see their own business
CREATE POLICY "Users can view own business"
  ON businesses FOR SELECT
  USING (id = get_user_business_id());

-- USERS: users can see colleagues in same business
CREATE POLICY "Users can view business colleagues"
  ON users FOR SELECT
  USING (business_id = get_user_business_id());

CREATE POLICY "Admins can insert users"
  ON users FOR INSERT
  WITH CHECK (business_id = get_user_business_id() AND is_user_admin());

CREATE POLICY "Admins can update users"
  ON users FOR UPDATE
  USING (business_id = get_user_business_id() AND is_user_admin());

CREATE POLICY "Admins can delete users"
  ON users FOR DELETE
  USING (business_id = get_user_business_id() AND is_user_admin());

-- LOCATIONS: same business can read; admins can write
CREATE POLICY "Users can view locations"
  ON locations FOR SELECT
  USING (business_id = get_user_business_id());

CREATE POLICY "Admins can manage locations"
  ON locations FOR ALL
  USING (business_id = get_user_business_id() AND is_user_admin());

-- PRODUCTS: same business can read; admins can write
CREATE POLICY "Users can view products"
  ON products FOR SELECT
  USING (business_id = get_user_business_id());

CREATE POLICY "Admins can manage products"
  ON products FOR ALL
  USING (business_id = get_user_business_id() AND is_user_admin());

-- BARCODES: same business can read via product; admins can write
CREATE POLICY "Users can view barcodes"
  ON barcodes FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM products
      WHERE products.id = barcodes.product_id
      AND products.business_id = get_user_business_id()
    )
  );

CREATE POLICY "Admins can manage barcodes"
  ON barcodes FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM products
      WHERE products.id = barcodes.product_id
      AND products.business_id = get_user_business_id()
    ) AND is_user_admin()
  );

-- STOCK: same business can read; active users can write
CREATE POLICY "Users can view stock"
  ON stock FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM products
      WHERE products.id = stock.product_id
      AND products.business_id = get_user_business_id()
    )
  );

CREATE POLICY "Active users can manage stock"
  ON stock FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM products
      WHERE products.id = stock.product_id
      AND products.business_id = get_user_business_id()
    ) AND is_user_active()
  );

-- MOVEMENTS: admins can read; active users can insert
CREATE POLICY "Admins can view movements"
  ON movements FOR SELECT
  USING (business_id = get_user_business_id() AND is_user_admin());

CREATE POLICY "Active users can create movements"
  ON movements FOR INSERT
  WITH CHECK (business_id = get_user_business_id() AND is_user_active());

-- INVENTORY SESSIONS: same business can read; active users can manage
CREATE POLICY "Users can view sessions"
  ON inventory_sessions FOR SELECT
  USING (business_id = get_user_business_id());

CREATE POLICY "Active users can manage sessions"
  ON inventory_sessions FOR ALL
  USING (business_id = get_user_business_id() AND is_user_active());

-- SESSION LOCATIONS: via session's business
CREATE POLICY "Users can view session locations"
  ON session_locations FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM inventory_sessions
      WHERE inventory_sessions.id = session_locations.session_id
      AND inventory_sessions.business_id = get_user_business_id()
    )
  );

CREATE POLICY "Active users can manage session locations"
  ON session_locations FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM inventory_sessions
      WHERE inventory_sessions.id = session_locations.session_id
      AND inventory_sessions.business_id = get_user_business_id()
    ) AND is_user_active()
  );

-- SESSION COUNTS: via session's business
CREATE POLICY "Users can view session counts"
  ON session_counts FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM inventory_sessions
      WHERE inventory_sessions.id = session_counts.session_id
      AND inventory_sessions.business_id = get_user_business_id()
    )
  );

CREATE POLICY "Active users can manage session counts"
  ON session_counts FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM inventory_sessions
      WHERE inventory_sessions.id = session_counts.session_id
      AND inventory_sessions.business_id = get_user_business_id()
    ) AND is_user_active()
  );

-- SUBSCRIPTIONS: admins only
CREATE POLICY "Admins can view subscriptions"
  ON subscriptions FOR SELECT
  USING (business_id = get_user_business_id() AND is_user_admin());

CREATE POLICY "Admins can manage subscriptions"
  ON subscriptions FOR ALL
  USING (business_id = get_user_business_id() AND is_user_admin());

-- INVITATIONS
CREATE POLICY "Users can view invitations for own business"
  ON invitations FOR SELECT
  USING (business_id = get_user_business_id());

CREATE POLICY "Admins can manage invitations"
  ON invitations FOR ALL
  USING (business_id = get_user_business_id() AND is_user_admin());

-- Allow new users to read invitations by email (for signup flow)
CREATE POLICY "Invited users can view their invitations"
  ON invitations FOR SELECT
  USING (email = auth.email());

-- ============================================================
-- FUNCTIONS
-- ============================================================

-- Function for new user signup (creates business + admin user)
CREATE OR REPLACE FUNCTION handle_new_signup(
  p_business_name TEXT,
  p_user_name TEXT
)
RETURNS JSON AS $$
DECLARE
  v_business_id UUID;
  v_user_id UUID := auth.uid();
  v_email TEXT := auth.email();
BEGIN
  -- Create business
  INSERT INTO businesses (name)
  VALUES (p_business_name)
  RETURNING id INTO v_business_id;

  -- Create admin user
  INSERT INTO users (id, business_id, email, role, name, status)
  VALUES (v_user_id, v_business_id, v_email, 'admin', p_user_name, 'active');

  RETURN json_build_object('business_id', v_business_id, 'user_id', v_user_id);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function for accepting an invitation
CREATE OR REPLACE FUNCTION handle_accept_invitation(
  p_invitation_id UUID,
  p_user_name TEXT
)
RETURNS JSON AS $$
DECLARE
  v_invitation RECORD;
  v_user_id UUID := auth.uid();
  v_email TEXT := auth.email();
BEGIN
  -- Get invitation
  SELECT * INTO v_invitation FROM invitations
  WHERE id = p_invitation_id AND email = v_email AND accepted = FALSE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Invalid or already accepted invitation';
  END IF;

  -- Create staff user
  INSERT INTO users (id, business_id, email, role, name, status)
  VALUES (v_user_id, v_invitation.business_id, v_email, 'staff', p_user_name, 'active');

  -- Mark invitation accepted
  UPDATE invitations SET accepted = TRUE WHERE id = p_invitation_id;

  RETURN json_build_object('business_id', v_invitation.business_id, 'user_id', v_user_id);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function for bulk updating cellar from inventory session
CREATE OR REPLACE FUNCTION update_cellar_from_session(p_session_id UUID)
RETURNS VOID AS $$
DECLARE
  v_business_id UUID;
  v_count RECORD;
BEGIN
  -- Verify session is completed and belongs to user's business
  SELECT business_id INTO v_business_id
  FROM inventory_sessions
  WHERE id = p_session_id
    AND status = 'completed'
    AND business_id = get_user_business_id();

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Session not found or not completed';
  END IF;

  -- Must be admin
  IF NOT is_user_admin() THEN
    RAISE EXCEPTION 'Only admins can update cellar';
  END IF;

  -- For each count in the session, upsert stock
  FOR v_count IN
    SELECT product_id, location_id, SUM(quantity) as total_qty
    FROM session_counts
    WHERE session_id = p_session_id
    GROUP BY product_id, location_id
  LOOP
    INSERT INTO stock (product_id, location_id, quantity)
    VALUES (v_count.product_id, v_count.location_id, v_count.total_qty)
    ON CONFLICT (product_id, location_id)
    DO UPDATE SET quantity = v_count.total_qty;

    -- Log movement
    INSERT INTO movements (business_id, action_type, product_id, to_location_id, quantity, user_id, notes)
    VALUES (
      v_business_id, 'bulk_update', v_count.product_id, v_count.location_id,
      v_count.total_qty, auth.uid(),
      'Updated from inventory session: ' || p_session_id
    );
  END LOOP;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
