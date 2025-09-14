import Project from "../models/Project.js";

export const getProjectById = async (req, res) => {
  const { id } = req.params;

  try {
    const project = await Project.findById(id);// if you have deployments collection

    if (!project) return res.status(404).json({ error: 'Project not found' });

    return res.json({
      project
    });
  } catch (error) {
    console.error('Fetch project error:', error);
    return res.status(500).json({ error: 'Server error' });
  }
};