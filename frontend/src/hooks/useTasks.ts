import { useState, useEffect } from 'react';
import { taskApi } from '../services/apiService'; // Use apiService instead of api
import type { Task } from '../services/api';

export const useTasks = (projectId: string | null) => {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchTasks = async () => {
    if (!projectId) {
      setTasks([]);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      const data = await taskApi.getTasksByProject(projectId);
      setTasks(data);
      setError(null);
    } catch (err) {
      setError('Failed to fetch tasks');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const createTask = async (task: Omit<Task, '_id' | 'createdAt' | 'updatedAt'>) => {
    try {
      const newTask = await taskApi.createTask(task);
      // Refresh tasks from server to ensure consistency
      await fetchTasks();
      return newTask;
    } catch (err) {
      setError('Failed to create task');
      console.error(err);
      throw err;
    }
  };

  const updateTask = async (id: string, task: Partial<Omit<Task, '_id' | 'createdAt' | 'updatedAt'>>) => {
    try {
      const updatedTask = await taskApi.updateTask(id, task);
      setTasks(prev => prev.map(t => t._id === id ? updatedTask : t));
      return updatedTask;
    } catch (err) {
      setError('Failed to update task');
      console.error(err);
      throw err;
    }
  };

  const deleteTask = async (id: string) => {
    try {
      await taskApi.deleteTask(id);
      setTasks(prev => prev.filter(t => t._id !== id));
    } catch (err) {
      setError('Failed to delete task');
      console.error(err);
      throw err;
    }
  };

  const moveTask = async (id: string, status: string) => {
    try {
      const updatedTask = await taskApi.moveTask(id, status);
      setTasks(prev => prev.map(t => t._id === id ? updatedTask : t));
      return updatedTask;
    } catch (err) {
      setError('Failed to move task');
      console.error(err);
      throw err;
    }
  };

  const assignTask = async (id: string, assigneeId: string) => {
    try {
      const updatedTask = await taskApi.assignTask(id, assigneeId);
      setTasks(prev => prev.map(t => t._id === id ? updatedTask : t));
      return updatedTask;
    } catch (err) {
      setError('Failed to assign task');
      console.error(err);
      throw err;
    }
  };

  useEffect(() => {
    fetchTasks();
  }, [projectId]);

  return {
    tasks,
    loading,
    error,
    fetchTasks,
    createTask,
    updateTask,
    deleteTask,
    moveTask,
    assignTask // Add assignTask to the return object
  };
};