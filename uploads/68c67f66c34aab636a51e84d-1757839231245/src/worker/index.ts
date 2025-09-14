import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import { setCookie, getCookie } from "hono/cookie";
import {
  getOAuthRedirectUrl,
  exchangeCodeForSessionToken,
  authMiddleware,
  deleteSession,
  MOCHA_SESSION_TOKEN_COOKIE_NAME,
} from "@getmocha/users-service/backend";
import { CreateProjectSchema, GitHubRepoSchema, DeploymentRequestSchema } from "@/shared/types";

const app = new Hono<{ Bindings: Env }>();

// CORS middleware
app.use("*", async (c, next) => {
  await next();
  c.header("Access-Control-Allow-Origin", "*");
  c.header("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS");
  c.header("Access-Control-Allow-Headers", "Content-Type, Authorization");
});

// OAuth endpoints
app.get("/api/oauth/google/redirect_url", async (c) => {
  try {
    const redirectUrl = await getOAuthRedirectUrl("google", {
      apiUrl: c.env.MOCHA_USERS_SERVICE_API_URL,
      apiKey: c.env.MOCHA_USERS_SERVICE_API_KEY,
    });

    return c.json({ redirectUrl }, 200);
  } catch (error) {
    console.error("OAuth redirect URL error:", error);
    return c.json({ error: "Failed to get OAuth redirect URL" }, 500);
  }
});

app.post("/api/sessions", async (c) => {
  try {
    const body = await c.req.json();

    if (!body.code) {
      return c.json({ error: "No authorization code provided" }, 400);
    }

    const sessionToken = await exchangeCodeForSessionToken(body.code, {
      apiUrl: c.env.MOCHA_USERS_SERVICE_API_URL,
      apiKey: c.env.MOCHA_USERS_SERVICE_API_KEY,
    });

    setCookie(c, MOCHA_SESSION_TOKEN_COOKIE_NAME, sessionToken, {
      httpOnly: true,
      path: "/",
      sameSite: "none",
      secure: true,
      maxAge: 60 * 24 * 60 * 60, // 60 days
    });

    return c.json({ success: true }, 200);
  } catch (error) {
    console.error("Session exchange error:", error);
    return c.json({ error: "Failed to exchange code for session" }, 500);
  }
});

app.get("/api/users/me", authMiddleware, async (c) => {
  return c.json(c.get("user"));
});

app.get("/api/logout", async (c) => {
  try {
    const sessionToken = getCookie(c, MOCHA_SESSION_TOKEN_COOKIE_NAME);

    if (typeof sessionToken === "string") {
      await deleteSession(sessionToken, {
        apiUrl: c.env.MOCHA_USERS_SERVICE_API_URL,
        apiKey: c.env.MOCHA_USERS_SERVICE_API_KEY,
      });
    }

    setCookie(c, MOCHA_SESSION_TOKEN_COOKIE_NAME, "", {
      httpOnly: true,
      path: "/",
      sameSite: "none",
      secure: true,
      maxAge: 0,
    });

    return c.json({ success: true }, 200);
  } catch (error) {
    console.error("Logout error:", error);
    return c.json({ error: "Failed to logout" }, 500);
  }
});

// Projects API
app.get("/api/projects", authMiddleware, async (c) => {
  try {
    const user = c.get("user");
    if (!user) {
      return c.json({ error: "User not authenticated" }, 401);
    }
    const { results } = await c.env.DB.prepare(
      "SELECT * FROM projects WHERE user_id = ? ORDER BY created_at DESC"
    )
      .bind(user.id)
      .all();

    return c.json(results);
  } catch (error) {
    console.error("Get projects error:", error);
    return c.json({ error: "Failed to fetch projects" }, 500);
  }
});

app.post("/api/projects", authMiddleware, zValidator("json", CreateProjectSchema), async (c) => {
  try {
    const user = c.get("user");
    if (!user) {
      return c.json({ error: "User not authenticated" }, 401);
    }
    const { title, description } = c.req.valid("json");

    const result = await c.env.DB.prepare(
      "INSERT INTO projects (user_id, title, description) VALUES (?, ?, ?) RETURNING *"
    )
      .bind(user.id, title, description || null)
      .first();

    return c.json(result, 201);
  } catch (error) {
    console.error("Create project error:", error);
    return c.json({ error: "Failed to create project" }, 500);
  }
});

app.get("/api/projects/:id", authMiddleware, async (c) => {
  try {
    const user = c.get("user");
    if (!user) {
      return c.json({ error: "User not authenticated" }, 401);
    }
    const projectId = c.req.param("id");

    const project = await c.env.DB.prepare(
      "SELECT * FROM projects WHERE id = ? AND user_id = ?"
    )
      .bind(projectId, user.id)
      .first();

    if (!project) {
      return c.json({ error: "Project not found" }, 404);
    }

    const files = await c.env.DB.prepare(
      "SELECT * FROM project_files WHERE project_id = ? ORDER BY created_at ASC"
    )
      .bind(projectId)
      .all();

    const deployments = await c.env.DB.prepare(
      "SELECT * FROM deployments WHERE project_id = ? ORDER BY created_at DESC"
    )
      .bind(projectId)
      .all();

    return c.json({
      project,
      files: files.results,
      deployments: deployments.results,
    });
  } catch (error) {
    console.error("Get project error:", error);
    return c.json({ error: "Failed to fetch project" }, 500);
  }
});

// File upload endpoint
app.post("/api/projects/:id/files", authMiddleware, async (c) => {
  try {
    const user = c.get("user");
    if (!user) {
      return c.json({ error: "User not authenticated" }, 401);
    }
    const projectId = c.req.param("id");

    // Verify project ownership
    const project = await c.env.DB.prepare(
      "SELECT * FROM projects WHERE id = ? AND user_id = ?"
    )
      .bind(projectId, user.id)
      .first();

    if (!project) {
      return c.json({ error: "Project not found" }, 404);
    }

    const formData = await c.req.formData();
    const files = formData.getAll("files") as File[];
    const fileType = formData.get("fileType") as string; // 'frontend' or 'backend'

    if (!files.length) {
      return c.json({ error: "No files uploaded" }, 400);
    }

    const uploadedFiles = [];

    for (const file of files) {
      if (file instanceof File) {
        // Store file metadata in database
        const fileRecord = await c.env.DB.prepare(`
          INSERT INTO project_files (
            project_id, file_name, file_path, file_type, file_size, 
            is_frontend, is_backend
          ) VALUES (?, ?, ?, ?, ?, ?, ?) RETURNING *
        `)
          .bind(
            projectId,
            file.name,
            `/${fileType}/${file.name}`,
            file.type || "application/octet-stream",
            file.size,
            fileType === "frontend" ? 1 : 0,
            fileType === "backend" ? 1 : 0
          )
          .first();

        uploadedFiles.push(fileRecord);
      }
    }

    // Update project flags
    const updateQuery = fileType === "frontend" 
      ? "UPDATE projects SET has_frontend = 1, updated_at = CURRENT_TIMESTAMP WHERE id = ?"
      : "UPDATE projects SET has_backend = 1, updated_at = CURRENT_TIMESTAMP WHERE id = ?";
    
    await c.env.DB.prepare(updateQuery).bind(projectId).run();

    return c.json({ files: uploadedFiles }, 201);
  } catch (error) {
    console.error("File upload error:", error);
    return c.json({ error: "Failed to upload files" }, 500);
  }
});

// GitHub repository creation (placeholder - needs GitHub API integration)
app.post("/api/github/create-repo", authMiddleware, zValidator("json", GitHubRepoSchema), async (c) => {
  try {
    const user = c.get("user");
    if (!user) {
      return c.json({ error: "User not authenticated" }, 401);
    }
    const { projectId, repoName } = c.req.valid("json");

    // Verify project ownership
    const project = await c.env.DB.prepare(
      "SELECT * FROM projects WHERE id = ? AND user_id = ?"
    )
      .bind(projectId, user.id)
      .first();

    if (!project) {
      return c.json({ error: "Project not found" }, 404);
    }

    // TODO: Implement GitHub API integration
    // For now, simulate success
    const repoUrl = `https://github.com/${user.email.split('@')[0]}/${repoName}`;
    
    await c.env.DB.prepare(
      "UPDATE projects SET github_repo_url = ?, github_repo_name = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?"
    )
      .bind(repoUrl, repoName, projectId)
      .run();

    return c.json({ repoUrl, repoName }, 201);
  } catch (error) {
    console.error("GitHub repo creation error:", error);
    return c.json({ error: "Failed to create GitHub repository" }, 500);
  }
});

// Deployment endpoints (placeholders)
app.post("/api/deploy", authMiddleware, zValidator("json", DeploymentRequestSchema), async (c) => {
  try {
    const user = c.get("user");
    if (!user) {
      return c.json({ error: "User not authenticated" }, 401);
    }
    const { projectId, deploymentType } = c.req.valid("json");

    // Verify project ownership
    const project = await c.env.DB.prepare(
      "SELECT * FROM projects WHERE id = ? AND user_id = ?"
    )
      .bind(projectId, user.id)
      .first();

    if (!project) {
      return c.json({ error: "Project not found" }, 404);
    }

    // Create deployment record
    const deployment = await c.env.DB.prepare(`
      INSERT INTO deployments (project_id, deployment_type, status) 
      VALUES (?, ?, 'pending') RETURNING *
    `)
      .bind(projectId, deploymentType)
      .first();

    // TODO: Implement actual deployment logic for Render/Netlify
    
    return c.json(deployment, 201);
  } catch (error) {
    console.error("Deployment error:", error);
    return c.json({ error: "Failed to start deployment" }, 500);
  }
});

export default app;
