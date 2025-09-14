
CREATE TABLE projects (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  github_repo_url TEXT,
  github_repo_name TEXT,
  netlify_site_id TEXT,
  netlify_site_url TEXT,
  render_service_id TEXT,
  render_service_url TEXT,
  deployment_status TEXT DEFAULT 'pending',
  has_frontend BOOLEAN DEFAULT 0,
  has_backend BOOLEAN DEFAULT 0,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE project_files (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  project_id INTEGER NOT NULL,
  file_name TEXT NOT NULL,
  file_path TEXT NOT NULL,
  file_type TEXT NOT NULL,
  file_size INTEGER,
  is_frontend BOOLEAN DEFAULT 0,
  is_backend BOOLEAN DEFAULT 0,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE deployments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  project_id INTEGER NOT NULL,
  deployment_type TEXT NOT NULL,
  status TEXT DEFAULT 'pending',
  deployment_url TEXT,
  deployment_id TEXT,
  error_message TEXT,
  deployed_at DATETIME,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
