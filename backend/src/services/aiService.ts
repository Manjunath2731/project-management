import { GoogleGenerativeAI } from '@google/generative-ai';
import dotenv from 'dotenv';
import Task from '../models/Task';

dotenv.config();

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || '');

export const summarizeTasks = async (projectId: string): Promise<string> => {
  try {
    // Get all tasks for the project
    const tasks = await Task.find({ projectId });
    
    if (tasks.length === 0) {
      return "No tasks found in this project.";
    }
    
    // Format tasks for the AI
    const taskSummaries = tasks.map(task => 
      `- ${task.title}: ${task.description} (Status: ${task.status})`
    ).join('\n');
    
    const prompt = `Please provide a concise summary of the following tasks in a project:

${taskSummaries}

Summary:`;
    
    // Generate summary using Gemini
    const model = genAI.getGenerativeModel({ model: "gemini-pro-latest" });
    const result = await model.generateContent(prompt);
    const response = await result.response;
    const text = response.text();
    
    return text;
  } catch (error) {
    console.error('Error generating task summary:', error);
    throw new Error('Failed to generate task summary');
  }
};

export const answerQuestion = async (question: string, taskId: string): Promise<string> => {
  try {
    // Get the specific task
    const task = await Task.findById(taskId);
    
    if (!task) {
      throw new Error('Task not found');
    }
    
    const prompt = `Task: ${task.title}
Description: ${task.description}
Status: ${task.status}

Question: ${question}

Please provide a helpful answer based on the task information:`;
    
    // Generate answer using Gemini
    const model = genAI.getGenerativeModel({ model: "gemini-pro-latest" });
    const result = await model.generateContent(prompt);
    const response = await result.response;
    const text = response.text();
    
    return text;
  } catch (error) {
    console.error('Error answering question:', error);
    throw new Error('Failed to answer question');
  }
};