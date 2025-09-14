import Project from "../models/Project.js";


const getprojects =  async (req, res) => {
  try {
    const projects = await Project.find({ user: req.user._id }).sort({
      created_at: -1,
    });
    res.json(projects);
  } catch (error) {
    res.status(500).json({ error: "Failed to fetch projects" });
  }
}

export default getprojects;