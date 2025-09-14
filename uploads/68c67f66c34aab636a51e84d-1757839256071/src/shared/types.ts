import z from "zod";

// Project schemas
export const ProjectSchema = z.object({
  id: z.number(),
  user_id: z.string(),
  title: z.string(),
  description: z.string().nullable(),
  github_repo_url: z.string().nullable(),
  github_repo_name: z.string().nullable(),
  netlify_site_id: z.string().nullable(),
  netlify_site_url: z.string().nullable(),
  render_service_id: z.string().nullable(),
  render_service_url: z.string().nullable(),
  deployment_status: z.string(),
  has_frontend: z.boolean(),
  has_backend: z.boolean(),
  created_at: z.string(),
  updated_at: z.string(),
});

export const CreateProjectSchema = z.object({
  title: z.string().min(1, "Project title is required"),
  description: z.string().optional(),
});

export const ProjectFileSchema = z.object({
  id: z.number(),
  project_id: z.number(),
  file_name: z.string(),
  file_path: z.string(),
  file_type: z.string(),
  file_size: z.number().nullable(),
  is_frontend: z.boolean(),
  is_backend: z.boolean(),
  created_at: z.string(),
  updated_at: z.string(),
});

export const DeploymentSchema = z.object({
  id: z.number(),
  project_id: z.number(),
  deployment_type: z.string(),
  status: z.string(),
  deployment_url: z.string().nullable(),
  deployment_id: z.string().nullable(),
  error_message: z.string().nullable(),
  deployed_at: z.string().nullable(),
  created_at: z.string(),
  updated_at: z.string(),
});

// API request/response schemas
export const GitHubRepoSchema = z.object({
  projectId: z.number(),
  repoName: z.string(),
  description: z.string().optional(),
  isPrivate: z.boolean().default(false),
});

export const DeploymentRequestSchema = z.object({
  projectId: z.number(),
  deploymentType: z.enum(['frontend', 'backend']),
});

// Type exports
export type Project = z.infer<typeof ProjectSchema>;
export type CreateProject = z.infer<typeof CreateProjectSchema>;
export type ProjectFile = z.infer<typeof ProjectFileSchema>;
export type Deployment = z.infer<typeof DeploymentSchema>;
export type GitHubRepo = z.infer<typeof GitHubRepoSchema>;
export type DeploymentRequest = z.infer<typeof DeploymentRequestSchema>;
