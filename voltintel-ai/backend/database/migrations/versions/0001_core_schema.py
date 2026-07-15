"""core local PostgreSQL schema

Revision ID: 0001_core_schema
Revises:
Create Date: 2026-07-16
"""

from __future__ import annotations

from alembic import op

revision = "0001_core_schema"
down_revision = None
branch_labels = None
depends_on = None


TABLES_SQL = """
CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text UNIQUE NOT NULL,
  description text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz
);
CREATE TABLE IF NOT EXISTS permissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  resource text NOT NULL,
  action text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz,
  UNIQUE(resource, action)
);
CREATE TABLE IF NOT EXISTS role_permissions (
  role_id uuid REFERENCES roles(id) ON DELETE RESTRICT,
  permission_id uuid REFERENCES permissions(id) ON DELETE RESTRICT,
  PRIMARY KEY(role_id, permission_id)
);
CREATE TABLE IF NOT EXISTS users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text UNIQUE NOT NULL,
  hashed_password text NOT NULL,
  full_name text NOT NULL,
  role_id uuid REFERENCES roles(id) ON DELETE RESTRICT,
  is_active boolean NOT NULL DEFAULT true,
  last_login_at timestamptz,
  mfa_enabled boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz,
  created_by uuid,
  updated_by uuid
);
CREATE TABLE IF NOT EXISTS audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES users(id) ON DELETE RESTRICT,
  action text NOT NULL,
  resource_type text NOT NULL,
  resource_id text,
  ip_address text,
  metadata jsonb NOT NULL DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS fleets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  region text NOT NULL,
  operator_type text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz,
  created_by uuid,
  updated_by uuid
);
CREATE TABLE IF NOT EXISTS vehicle_models (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  manufacturer text NOT NULL,
  model_name text NOT NULL,
  vehicle_class text NOT NULL,
  battery_capacity_kwh numeric NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz,
  created_by uuid,
  updated_by uuid
);
CREATE TABLE IF NOT EXISTS vehicles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  fleet_id uuid REFERENCES fleets(id) ON DELETE RESTRICT,
  vehicle_model_id uuid REFERENCES vehicle_models(id) ON DELETE RESTRICT,
  vin text UNIQUE NOT NULL,
  status text NOT NULL,
  commissioned_at timestamptz,
  current_driver_id uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz,
  created_by uuid,
  updated_by uuid
);
CREATE TABLE IF NOT EXISTS digital_twins (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  vehicle_id uuid UNIQUE REFERENCES vehicles(id) ON DELETE RESTRICT,
  current_state jsonb NOT NULL DEFAULT '{}',
  predicted_state jsonb NOT NULL DEFAULT '{}',
  risk_score numeric NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz,
  created_by uuid,
  updated_by uuid
);
CREATE TABLE IF NOT EXISTS digital_twin_snapshots (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  digital_twin_id uuid REFERENCES digital_twins(id) ON DELETE RESTRICT,
  captured_at timestamptz NOT NULL,
  state jsonb NOT NULL
);

CREATE TABLE IF NOT EXISTS battery_packs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  vehicle_id uuid UNIQUE REFERENCES vehicles(id) ON DELETE RESTRICT,
  chemistry text NOT NULL,
  capacity_kwh numeric NOT NULL,
  manufactured_at date,
  install_date date,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz,
  created_by uuid,
  updated_by uuid
);
CREATE TABLE IF NOT EXISTS battery_health_snapshots (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  battery_pack_id uuid REFERENCES battery_packs(id) ON DELETE RESTRICT,
  recorded_at timestamptz NOT NULL,
  soc numeric NOT NULL,
  soh numeric NOT NULL,
  temperature_c numeric NOT NULL,
  degradation_rate numeric NOT NULL
);

CREATE TABLE IF NOT EXISTS suppliers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  country text NOT NULL,
  lead_time_days integer NOT NULL,
  quality_score numeric NOT NULL,
  esg_score numeric NOT NULL,
  financial_health_score numeric NOT NULL,
  political_risk_score numeric NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz,
  created_by uuid,
  updated_by uuid
);
CREATE TABLE IF NOT EXISTS maintenance_jobs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  vehicle_id uuid REFERENCES vehicles(id) ON DELETE RESTRICT,
  technician_id uuid,
  job_type text NOT NULL,
  status text NOT NULL,
  predicted_by_ai boolean NOT NULL DEFAULT false,
  scheduled_at timestamptz,
  completed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz,
  created_by uuid,
  updated_by uuid
);
CREATE TABLE IF NOT EXISTS ai_recommendations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  agent_name text NOT NULL,
  subject_type text NOT NULL,
  subject_id text NOT NULL,
  recommendation text NOT NULL,
  reasoning text NOT NULL,
  confidence numeric NOT NULL,
  business_impact jsonb NOT NULL DEFAULT '{}',
  financial_impact jsonb NOT NULL DEFAULT '{}',
  carbon_impact jsonb NOT NULL DEFAULT '{}',
  risk jsonb NOT NULL DEFAULT '{}',
  alternatives jsonb NOT NULL DEFAULT '[]',
  status text NOT NULL DEFAULT 'open',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz
);
CREATE TABLE IF NOT EXISTS simulation_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_type text NOT NULL,
  payload jsonb NOT NULL DEFAULT '{}',
  occurred_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS alerts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  severity text NOT NULL,
  source_module text NOT NULL,
  subject_type text,
  subject_id text,
  message text NOT NULL,
  is_read boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz
);

CREATE INDEX IF NOT EXISTS ix_digital_twin_snapshots_twin_time ON digital_twin_snapshots(digital_twin_id, captured_at DESC);
CREATE INDEX IF NOT EXISTS ix_battery_health_pack_time ON battery_health_snapshots(battery_pack_id, recorded_at DESC);
CREATE INDEX IF NOT EXISTS ix_simulation_events_type_time ON simulation_events(event_type, occurred_at DESC);
CREATE INDEX IF NOT EXISTS ix_ai_recommendations_status_created ON ai_recommendations(status, created_at DESC);
CREATE INDEX IF NOT EXISTS ix_alerts_severity_created ON alerts(severity, created_at DESC);
"""


def upgrade() -> None:
    op.execute(TABLES_SQL)


def downgrade() -> None:
    for table in [
        "alerts",
        "simulation_events",
        "ai_recommendations",
        "maintenance_jobs",
        "suppliers",
        "battery_health_snapshots",
        "battery_packs",
        "digital_twin_snapshots",
        "digital_twins",
        "vehicles",
        "vehicle_models",
        "fleets",
        "audit_logs",
        "users",
        "role_permissions",
        "permissions",
        "roles",
    ]:
        op.execute(f"DROP TABLE IF EXISTS {table} CASCADE")

