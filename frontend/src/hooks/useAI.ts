import { useState } from 'react';
import { aiApi } from '../services/api';

export const useAI = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const summarizeProjectTasks = async (projectId: string) => {
    try {
      setLoading(true);
      setError(null);
      const summary = await aiApi.summarizeProjectTasks(projectId);
      return summary;
    } catch (err) {
      setError('Failed to summarize tasks');
      console.error(err);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const answerTaskQuestion = async (taskId: string, question: string) => {
    try {
      setLoading(true);
      setError(null);
      const answer = await aiApi.answerTaskQuestion(taskId, question);
      return answer;
    } catch (err) {
      setError('Failed to answer question');
      console.error(err);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  return {
    loading,
    error,
    summarizeProjectTasks,
    answerTaskQuestion
  };
};