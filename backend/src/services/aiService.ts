import { GoogleGenerativeAI } from '@google/generative-ai';
import dotenv from 'dotenv';
// Removed direct Task import - AI service should receive task data as parameters
import User from '../models/User';

dotenv.config();

// Updated to accept task data directly instead of querying the database
export const summarizeTasks = async (tasks: any[], projectId: string, userId: string): Promise<string> => {
  try {
    // Get user to access their API key and model preference
    const user = await User.findById(userId);
    
    if (!user) {
      throw new Error('User not found');
    }
    
    // Use user's API key or fallback to environment variable
    const apiKey = user.apiKey || process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error('No API key available');
    }
    
    // Use user's model preference or fallback to default
    const modelPreference = user.apiModel || 'gemini-pro-latest';
    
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
    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({ model: modelPreference });
    const result = await model.generateContent(prompt);
    const response = await result.response;
    const text = response.text();
    
    return text;
  } catch (error) {
    console.error('Error generating task summary:', error);
    throw new Error('Failed to generate task summary');
  }
};

// Updated to accept task data directly instead of querying the database
export const answerQuestion = async (question: string, task: any, userId: string): Promise<string> => {
  try {
    // Get user to access their API key and model preference
    const user = await User.findById(userId);
    
    if (!user) {
      throw new Error('User not found');
    }
    
    // Use user's API key or fallback to environment variable
    const apiKey = user.apiKey || process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error('No API key available');
    }
    
    // Use user's model preference or fallback to default
    const modelPreference = user.apiModel || 'gemini-pro-latest';
    
    const prompt = `Task: ${task.title}
Description: ${task.description}
Status: ${task.status}

Question: ${question}

Please provide a helpful answer based on the task information:`;
    
    // Generate answer using Gemini
    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({ model: modelPreference });
    const result = await model.generateContent(prompt);
    const response = await result.response;
    const text = response.text();
    
    return text;
  } catch (error) {
    console.error('Error answering question:', error);
    throw new Error('Failed to answer question');
  }
};

export const answerPromot = async (question: string, userId: string): Promise<string> => {
  try {
    // Get user to access their API key and model preference
    const user = await User.findById(userId);
    
    if (!user) {
      throw new Error('User not found');
    }
    
    // Use user's API key or fallback to environment variable
    const apiKey = user.apiKey || process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error('No API key available');
    }
    
    // Use user's model preference or fallback to default
    const modelPreference = user.apiModel || 'gemini-pro-latest';
    
    // Generate answer using Gemini
    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({ model: modelPreference });
    const result = await model.generateContent(question);
    const response = await result.response;
    const text = response.text();
    
    return text;
  } catch (error) {
    console.error('Error answering question:', error);
    throw new Error('Failed to answer question');
  }
};