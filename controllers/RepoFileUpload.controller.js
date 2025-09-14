import { Octokit } from "octokit";

const createRepo = async (token, repoName) => {
  const octokit = new Octokit({ auth: token });

  const { data } = await octokit.request("POST /user/repos", {
    name: repoName,
    private: false, // or true if you want private repo
    auto_init: true,
  });

  return data;
};

const uploadFileToRepo = async (token, owner, repo, filePath, content, message) => {
  const octokit = new Octokit({ auth: token });

  const base64Content = Buffer.from(content).toString("base64");

  const { data } = await octokit.request(
    "PUT /repos/{owner}/{repo}/contents/{path}",
    {
      owner,
      repo,
      path: filePath, // e.g., "README.md" or "uploads/myfile.txt"
      message, // commit message
      content: base64Content,
    }
  );

  return data;
};
