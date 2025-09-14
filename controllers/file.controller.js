import fs from "fs";
import path from "path";
import unzipper from "unzipper";
import { Octokit } from "octokit";
import Project from "../models/Project.js";
import User from "../models/User.js";

// helper: recursively upload all files in a directory
const uploadDirToRepo = async (octokit, owner, repo, dirPath, basePath = "") => {
  const entries = fs.readdirSync(dirPath, { withFileTypes: true });

  for (const entry of entries) {
    const fullPath = path.join(dirPath, entry.name);
    const repoPath = path.posix.join(basePath, entry.name);

    if (entry.isDirectory()) {
      await uploadDirToRepo(octokit, owner, repo, fullPath, repoPath);
    } else {
      const content = fs.readFileSync(fullPath);
      await octokit.request("PUT /repos/{owner}/{repo}/contents/{path}", {
        owner,
        repo,
        path: repoPath,
        message: `Add ${repoPath}`,
        content: Buffer.from(content).toString("base64"),
      });
    }
  }
};

export const uploadZipAndPush = async (req, res) => {
    console.log("file route hit...");
  try {
    const { projectId } = req.params;
    const { fileType } = req.body;

    if (!["frontend", "backend"].includes(fileType)) {
      return res.status(400).json({ error: "Invalid fileType. Must be frontend or backend." });
    }

    const project = await Project.findById(projectId).populate("user");
    if (!project) return res.status(404).json({ error: "Project not found" });
    if(fileType=="frontend"){
         project.has_frontend = true;
    }
    else{
        project.has_backend = true;

    }

    // Save the updated project
    await project.save();



    // user’s GitHub OAuth token
    
    const user = await User.findById(req.user._id);
    const githubToken = user.accessToken;

    console.log("gittoken: ",githubToken);
    console.log("user: ",user);
    

    if (!githubToken) return res.status(400).json({ error: "GitHub token not found" });

    const octokit = new Octokit({ auth: githubToken });

    // uploaded zip file
    console.log("file zip: ", req.file);
    
    const zipFile = req.file;
    if (!zipFile) return res.status(400).json({ error: "No file uploaded" });
    
    const extractPath = path.join("uploads", `${projectId}-${Date.now()}`);
    
    // unzip
    await fs.createReadStream(zipFile.path).pipe(unzipper.Extract({ path: extractPath })).promise();
    
    // upload extracted files into repo under frontend/ or backend/
    // const repoUrl = project.github_repo_url;
    const repoUrl = fileType === "frontend"
        ? project.github_repo_url.frontend
        : project.github_repo_url.backend;

    if (!repoUrl) {
    return res.status(400).json({ error: `No GitHub repo URL set for ${fileType}` });
    }
    const [owner, repo] = repoUrl.replace("https://github.com/", "").split("/");
    
    const targetPath = fileType === "frontend" ? "frontend" : "backend";
    await uploadDirToRepo(octokit, owner, repo, extractPath, targetPath);
    
    console.log("targetpath : ", targetPath);
    // cleanup
    fs.rmSync(zipFile.path, { force: true });
    fs.rmSync(extractPath, { recursive: true, force: true });

    res.json({ message: `${fileType} files uploaded and pushed to GitHub repo successfully` });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to upload and push files" });
  }
};
