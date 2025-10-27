import { GoogleGenerativeAI } from '@google/generative-ai';
import dotenv from 'dotenv';
// Removed direct Task import - AI service should receive task data as parameters
import User from '../models/User';

dotenv.config();

// Retry configuration
const MAX_RETRIES = 5;
const INITIAL_RETRY_DELAY = 2000; // 2 seconds

// Helper function to sleep
const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

// Helper function to retry API calls with exponential backoff
async function retryWithBackoff<T>(
  fn: () => Promise<T>,
  retries = MAX_RETRIES,
  delay = INITIAL_RETRY_DELAY
): Promise<T> {
  try {
    return await fn();
  } catch (error: any) {
    if (retries === 0) {
      throw error;
    }

    // Check if it's a retryable error (503, 429, network errors)
    const isRetryable =
      error.status === 503 ||
      error.status === 429 ||
      error.message?.includes('overloaded') ||
      error.message?.includes('quota') ||
      error.message?.includes('rate limit');

    if (!isRetryable) {
      throw error;
    }

    console.log(`Retrying API call in ${delay}ms... (${retries} retries left)`);
    await sleep(delay);
    return retryWithBackoff(fn, retries - 1, delay * 2);
  }
}

// Helper function to generate fallback summary
function generateFallbackSummary(tasks: any[]): string {
  if (tasks.length === 0) {
    return "No tasks found in this project.";
  }

  const statusCounts = tasks.reduce((acc: any, task) => {
    acc[task.status] = (acc[task.status] || 0) + 1;
    return acc;
  }, {});

  const statusSummary = Object.entries(statusCounts)
    .map(([status, count]) => `${count} ${status}`)
    .join(', ');

  return `This project has ${tasks.length} task(s): ${statusSummary}. AI-generated summary is temporarily unavailable.`;
}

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
    const modelPreference = user.apiModel || 'gemini-1.5-flash';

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

    try {
      // Generate summary using Gemini with retry logic
      const genAI = new GoogleGenerativeAI(apiKey);
      const model = genAI.getGenerativeModel({ model: modelPreference });

      const text = await retryWithBackoff(async () => {
        const result = await model.generateContent(prompt);
        const response = result.response;
        return response.text();
      });

      return text;
    } catch (aiError: any) {
      console.log('Primary model failed, trying fallback model...');
      // Try with a fallback model (gemini-1.5-flash is typically less loaded)
      try {
        const genAI = new GoogleGenerativeAI(apiKey);
        const fallbackModel = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });

        const text = await retryWithBackoff(async () => {
          const result = await fallbackModel.generateContent(prompt);
          const response = result.response;
          return response.text();
        }, 3, 1000); // Less retries for fallback

        return text;
      } catch (fallbackError) {
        // If both models fail, return fallback summary
        console.log('AI unavailable, using fallback summary');
        return generateFallbackSummary(tasks);
      }
    }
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
    const modelPreference = user.apiModel || 'gemini-1.5-flash';

    const prompt = `Task: ${task.title}
Description: ${task.description}
Status: ${task.status}

Question: ${question}

Please provide a helpful answer based on the task information:`;

    // Generate answer using Gemini with retry logic
    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({ model: modelPreference });

    const text = await retryWithBackoff(async () => {
      const result = await model.generateContent(prompt);
      const response = result.response;
      return response.text();
    });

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
    const modelPreference = user.apiModel || 'gemini-1.5-flash';

    // Generate answer using Gemini with retry logic
    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({ model: modelPreference });

    const text = await retryWithBackoff(async () => {
      const result = await model.generateContent(question);
      const response = result.response;
      return response.text();
    });

    return text;
  } catch (error) {
    console.error('Error answering question:', error);
    throw new Error('Failed to answer question');
  }
};