import { Request, Response } from 'express';
import { summarizeTasks, answerQuestion } from '../services/aiService';

// Summarize all tasks in a project
export const summarizeProjectTasks = async (req: Request, res: Response): Promise<void> => {
  try {
    const { projectId } = req.params;
    
    if (!projectId) {
      res.status(400).json({ message: 'Project ID is required' });
      return;
    }
    
    const summary = await summarizeTasks(projectId);
    res.status(200).json({ summary });
  } catch (error) {
    res.status(500).json({ message: 'Error generating task summary', error });
  }
};

// Answer a question about a specific task
export const answerTaskQuestion = async (req: Request, res: Response): Promise<void> => {
  try {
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
    
    const answer = await answerQuestion(question, taskId);
    res.status(200).json({ answer });
  } catch (error) {
    res.status(500).json({ message: 'Error answering question', error });
  }
};