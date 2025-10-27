import { Request, Response } from 'express';
import { summarizeTasks, answerQuestion, answerPromot } from '../services/aiService';
import Project from '../models/Project';
import Organization from '../models/Organization';
import { TenantDatabaseManager } from '../services/tenantDatabaseManager';

// Summarize all tasks in a project
export const summarizeProjectTasks = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = (req as any).user.userId;
    const { projectId } = req.params;
    
    if (!projectId) {
      res.status(400).json({ message: 'Project ID is required' });
      return;
    }
    
    // We need to find which tenant this project belongs to
    // First, get all organizations the user belongs to
    const userOrganizations = await Organization.find({
      'members.user': userId
    }).populate('tenant');
    
    // Search in tenant databases for the project and its tasks
    for (const org of userOrganizations) {
      if (org.tenant) {
        try {
          const tenantModels = await TenantDatabaseManager.getTenantModels(org.tenant.toString());
          const tenantProject = await tenantModels.Project.findById(projectId);
          if (tenantProject) {
            // Check if user is member of this organization
            const organization = await Organization.findOne({
              _id: org._id,
              'members.user': userId
            });
            
            if (!organization) {
              continue; // User is not member of this organization
            }
            
            // Get tasks for this project from tenant database
            const tasks = await tenantModels.Task.find({ projectId }).sort({ createdAt: -1 });

            // Pass tasks data to the AI service (it now handles errors gracefully)
            const summary = await summarizeTasks(tasks, projectId, userId);
            res.status(200).json({ summary });
            return;
          }
        } catch (tenantError) {
          // Continue searching in other tenants
          continue;
        }
      }
    }
    
    res.status(404).json({ message: 'Project not found' });
    return;
  } catch (error) {
    res.status(500).json({ message: 'Error generating task summary', error });
  }
};

// Answer a question about a specific task
export const answerTaskQuestion = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = (req as any).user.userId;
    const { taskId } = req.params;
    const { question } = req.body;
    
    if (!taskId) {
      res.status(400).json({ message: 'Task ID is required' });
      return;
    }
    
    if (!question) {
      res.status(400).json({ message: 'Question is required' });
      return;
    }
    
    // We need to find which tenant this task belongs to
    // First, get all organizations the user belongs to
    const userOrganizations = await Organization.find({
      'members.user': userId
    }).populate('tenant');
    
    // Search in tenant databases for the task
    for (const org of userOrganizations) {
      if (org.tenant) {
        try {
          const tenantModels = await TenantDatabaseManager.getTenantModels(org.tenant.toString());
          const tenantTask = await tenantModels.Task.findById(taskId);
          if (tenantTask) {
            // Check if user is member of this organization
            const organization = await Organization.findOne({
              _id: org._id,
              'members.user': userId
            });
            
            if (!organization) {
              continue; // User is not member of this organization
            }
            
            // Pass task data to the AI service
            try {
              const answer = await answerQuestion(question, tenantTask, userId);
              res.status(200).json({ answer });
            } catch (aiError: any) {
              // If AI service fails, return a user-friendly message
              console.error('AI service error:', aiError);
              res.status(503).json({
                message: 'AI service is temporarily unavailable. Please try again in a few moments.',
                error: aiError.message
              });
            }
            return;
          }
        } catch (tenantError) {
          // Continue searching in other tenants
          continue;
        }
      }
    }
    
    res.status(404).json({ message: 'Task not found' });
    return;
  } catch (error) {
    res.status(500).json({ message: 'Error answering question', error });
  }
};

// Generate task description based on title using AI
export const generateTaskDescription = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = (req as any).user.userId;
    const { title } = req.body;
    
    if (!title) {
      res.status(400).json({ message: 'Task title is required' });
      return;
    }
    
    // Create a prompt for AI to generate description
    const generationPrompt = `Generate a detailed, professional description for a task titled: "${title}". 
    The description should be actionable, clear, and include key points about what needs to be done. 
    Keep it concise but informative (2-4 sentences). 
    Dont include ai generated text for example: Of course. Here are a few options, 
    from a general-purpose description to more specific ones, all tailored to be professional and actionable. and may more`;
    
    // Use the AI service to generate description
    try {
      const description = await answerPromot(generationPrompt, userId);
      res.status(200).json({ description });
    } catch (aiError: any) {
      // If AI service fails, return a user-friendly message
      console.error('AI service error:', aiError);
      res.status(503).json({
        message: 'AI service is temporarily unavailable. Please try again in a few moments.',
        error: aiError.message
      });
    }
    return;
  } catch (error) {
    res.status(500).json({ message: 'Error generating description', error });
  }
};