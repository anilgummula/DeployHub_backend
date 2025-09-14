import Project from "../models/Project.js";
import { Octokit } from "octokit";
import User from "../models/User.js";

const createProject = async (req, res) => {
  try {
    const { title, description } = req.body;

    // GitHub token from authenticated user (you should store it when OAuth login happens)
    const user = await User.findById(req.user._id);
    const githubToken = user.accessToken;
    // const githubToken = req.user.githubToken;
    if (!githubToken) {
      return res.status(400).json({ error: "GitHub token not available. Please login with GitHub." });
    }

    const octokit = new Octokit({ auth: githubToken });

    // get the GitHub username of the logged-in user
    const { data: userData } = await octokit.request("GET /user");

    // repo names
    const frontendRepoName = `${title}_frontend`;
    const backendRepoName = `${title}_backend`;

    // create frontend repo
    const frontendRepo = await octokit.request("POST /user/repos", {
      name: frontendRepoName,
      private: false,
      auto_init: true,
    });

    // create backend repo
    const backendRepo = await octokit.request("POST /user/repos", {
      name: backendRepoName,
      private: false,
      auto_init: true,
    });

    // create project document
    const project = new Project({
      user: req.user._id, // assuming authMiddleware sets req.user
      title,
      description,
    //   has_frontend: true,
    //   has_backend: true,
      github_repo_url: {
        frontend: frontendRepo.data.html_url,
        backend: backendRepo.data.html_url,
      },
      deployment_status: "pending",
    });

    await project.save();

    res.status(201).json(project);
  } catch (error) {
    console.error(error);
    res.status(400).json({ error: error.message });
  }
};

export default createProject;
