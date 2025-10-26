import React, { useState } from 'react';
import type { IProject, ITask } from '../types';
import { useTasksByProject } from '../hooks/useTasksByProject';
import { useAI } from '../hooks/useAI';
import { taskApi } from '../services/apiService';
import { useOrganizationMembers } from '../hooks/useOrganizationMembers';

interface ProjectDashboardProps {
  project: IProject;
  onBack: () => void;
  organizationId: string;
}

const ProjectDashboard: React.FC<ProjectDashboardProps> = ({ project, onBack, organizationId }) => {
  const { tasks, loading, error, createTask, moveTask } = useTasksByProject(project._id);
  const { members } = useOrganizationMembers(organizationId);
  const { loading: aiLoading, summarizeProjectTasks, answerTaskQuestion } = useAI();
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [assigneeId, setAssigneeId] = useState('');
  const [draggedTaskId, setDraggedTaskId] = useState<string | null>(null);
  const [summary, setSummary] = useState<string | null>(null);
  const [showSummary, setShowSummary] = useState(false);
  const [question, setQuestion] = useState('');
  const [selectedTaskIdForQuestion, setSelectedTaskIdForQuestion] = useState<string | null>(null);
  const [answer, setAnswer] = useState<string | null>(null);

  const columns = [
    { id: 'todo', title: 'To Do', color: 'bg-blue-500' },
    { id: 'inProgress', title: 'In Progress', color: 'bg-yellow-500' },
    { id: 'done', title: 'Done', color: 'bg-green-500' }
  ];

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    try {
      // Create task with assignee
      const taskData: any = { 
        title, 
        description, 
        status: 'todo', 
        projectId: project._id
      };
      
      if (assigneeId) {
        taskData.assigneeId = assigneeId;
      }
      
      await createTask(taskData);
      setTitle('');
      setDescription('');
      setAssigneeId('');
      setShowCreateForm(false);
    } catch (err) {
      console.error('Failed to create task', err);
    }
  };

  const handleDragStart = (e: React.DragEvent, taskId: string) => {
    setDraggedTaskId(taskId);
    e.dataTransfer.setData('text/plain', taskId);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = async (e: React.DragEvent, status: 'todo' | 'inProgress' | 'done') => {
    e.preventDefault();
    if (!draggedTaskId) return;

    try {
      await moveTask(draggedTaskId, status);
      setDraggedTaskId(null);
    } catch (err) {
      console.error('Failed to move task', err);
    }
  };

  const getTasksByStatus = (status: string) => {
    return tasks.filter(task => task.status === status);
  };

  const handleSummarize = async () => {
    try {
      const summaryText = await summarizeProjectTasks(project._id);
      setSummary(summaryText);
      setShowSummary(true);
      setAnswer(null);
    } catch (err) {
      console.error('Failed to summarize tasks', err);
    }
  };

  const handleAskQuestion = async (taskId: string) => {
    setSelectedTaskIdForQuestion(taskId);
    setQuestion('');
    setAnswer(null);
  };

  const handleSubmitQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTaskIdForQuestion || !question.trim()) return;

    try {
      const answerText = await answerTaskQuestion(selectedTaskIdForQuestion, question);
      setAnswer(answerText);
    } catch (err) {
      console.error('Failed to answer question', err);
    }
  };

  const handleAssignTask = async (taskId: string, assigneeId: string) => {
    try {
      await taskApi.assignTask(taskId, assigneeId);
      // Refresh tasks
      window.location.reload();
    } catch (err) {
      console.error('Failed to assign task', err);
    }
  };

  if (loading) return <div className="text-center py-4">Loading tasks...</div>;
  if (error) return <div className="text-center py-4 text-red-500">Error: {error}</div>;

  return (
    <div className="bg-white dark:bg-gray-800 rounded-xl shadow-lg p-6 transition-colors duration-300">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-4">
        <div>
          <button
            onClick={onBack}
            className="text-gray-600 dark:text-gray-300 hover:text-gray-800 dark:hover:text-gray-100 mb-2 flex items-center transition-colors duration-200"
          >
            ← Back to Organization
          </button>
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-lg bg-indigo-100 dark:bg-indigo-900 flex items-center justify-center">
              <span className="text-indigo-600 dark:text-indigo-400 font-bold text-xl">
                {project.name.charAt(0).toUpperCase()}
              </span>
            </div>
            <div>
              <h2 className="text-2xl font-bold text-gray-800 dark:text-white">{project.name}</h2>
              <p className="text-gray-600 dark:text-gray-400">{project.description || 'No description'}</p>
            </div>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={handleSummarize}
            disabled={aiLoading}
            className="bg-purple-600 hover:bg-purple-700 disabled:bg-purple-400 text-white px-4 py-2 rounded-lg transition duration-200 shadow-md hover:shadow-lg transform hover:-translate-y-0.5 flex items-center"
          >
            {aiLoading ? (
              <>
                <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                Summarizing...
              </>
            ) : 'Summarize Tasks'}
          </button>
          <button
            onClick={() => setShowCreateForm(!showCreateForm)}
            className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg transition duration-200 shadow-md hover:shadow-lg transform hover:-translate-y-0.5"
          >
            {showCreateForm ? 'Cancel' : 'Add Task'}
          </button>
        </div>
      </div>

      {showSummary && summary && (
        <div className="mb-6 p-5 bg-blue-100 dark:bg-blue-900 rounded-xl border border-blue-300 dark:border-blue-700 shadow-md transition-all duration-300">
          <div className="flex justify-between items-start">
            <h3 className="text-lg font-semibold text-blue-800 dark:text-blue-200 flex items-center">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
              </svg>
              Project Summary
            </h3>
            <button
              onClick={() => setShowSummary(false)}
              className="text-blue-600 dark:text-blue-300 hover:text-blue-800 dark:hover:text-blue-100 font-bold text-xl"
            >
              ×
            </button>
          </div>
          <div className="mt-3 p-4 bg-white dark:bg-gray-700 rounded-lg shadow-inner">
            <p className="text-blue-800 dark:text-blue-200">{summary}</p>
          </div>
        </div>
      )}

      {selectedTaskIdForQuestion && (
        <div className="mb-6 p-5 bg-green-100 dark:bg-green-900 rounded-xl border border-green-300 dark:border-green-700 shadow-md transition-all duration-300">
          <h3 className="text-lg font-semibold text-green-800 dark:text-green-200 flex items-center">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M18 10c0 3.866-3.582 7-8 7a8.841 8.841 0 01-4.083-.98L2 17l1.338-3.123C2.493 12.767 2 11.434 2 10c0-3.866 3.582-7 8-7s8 3.134 8 7zM7 9H5v2h2V9zm8 0h-2v2h2V9zM9 9h2v2H9V9z" clipRule="evenodd" />
            </svg>
            Ask about: {tasks.find(t => t._id === selectedTaskIdForQuestion)?.title || 'Task'}
          </h3>
          <form onSubmit={handleSubmitQuestion} className="mt-3">
            <div className="flex">
              <input
                type="text"
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder="Ask a question about this task..."
                className="flex-grow px-4 py-2 border border-green-300 dark:border-green-600 rounded-l-lg focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-500 text-gray-800 dark:text-white bg-white dark:bg-gray-700 shadow-inner"
                disabled={aiLoading}
              />
              <button
                type="submit"
                disabled={aiLoading || !question.trim()}
                className="bg-green-600 hover:bg-green-700 disabled:bg-green-400 text-white px-4 py-2 rounded-r-lg transition duration-200 font-medium shadow-md hover:shadow-lg flex items-center"
              >
                {aiLoading ? (
                  <>
                    <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Asking...
                  </>
                ) : 'Ask'}
              </button>
            </div>
          </form>
          {answer && (
            <div className="mt-4 p-4 bg-white dark:bg-gray-700 rounded-lg border border-green-200 dark:border-green-600 shadow-inner">
              <p className="text-green-800 dark:text-green-200">{answer}</p>
            </div>
          )}
        </div>
      )}

      {showCreateForm && (
        <form onSubmit={handleCreateTask} className="mb-8 p-6 bg-gray-50 dark:bg-gray-700 rounded-xl border border-gray-200 dark:border-gray-600 shadow-lg transition-all duration-300">
          <h3 className="text-xl font-bold text-gray-800 dark:text-white mb-4">Create New Task</h3>
          <div className="mb-4">
            <label htmlFor="title" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Task Title *
            </label>
            <input
              type="text"
              id="title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-gray-800 dark:text-white bg-white dark:bg-gray-600 shadow-inner transition-all duration-200"
              required
            />
          </div>
          <div className="mb-4">
            <label htmlFor="description" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Description
            </label>
            <textarea
              id="description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-gray-800 dark:text-white bg-white dark:bg-gray-600 shadow-inner transition-all duration-200"
              rows={3}
            />
          </div>
          <div className="mb-4">
            <label htmlFor="assignee" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Assign To
            </label>
            <select
              id="assignee"
              value={assigneeId}
              onChange={(e) => setAssigneeId(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-gray-800 dark:text-white bg-white dark:bg-gray-600 shadow-inner transition-all duration-200"
            >
              <option value="">Unassigned</option>
              {members.map((member) => (
                <option key={member.user} value={member.user}>
                  {member.user} ({member.role})
                </option>
              ))}
            </select>
          </div>
          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setShowCreateForm(false)}
              className="px-4 py-2 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-600 transition-colors duration-200"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg transition duration-200 font-medium shadow-md hover:shadow-lg transform hover:-translate-y-0.5"
            >
              Create Task
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {columns.map(column => (
          <div
            key={column.id}
            className="bg-gray-100 dark:bg-gray-700 rounded-xl p-4 transition-all duration-300"
            onDragOver={handleDragOver}
            onDrop={(e) => handleDrop(e, column.id as 'todo' | 'inProgress' | 'done')}
          >
            <div className="flex items-center mb-4">
              <div className={`w-3 h-3 ${column.color} rounded-full mr-2`}></div>
              <h3 className="font-semibold text-lg text-gray-800 dark:text-white">{column.title}</h3>
              <span className="ml-2 text-sm text-gray-500 dark:text-gray-400">
                ({getTasksByStatus(column.id).length})
              </span>
            </div>
            <div className="space-y-3 min-h-[100px]">
              {getTasksByStatus(column.id).map(task => (
                <div
                  key={task._id}
                  draggable
                  onDragStart={(e) => handleDragStart(e, task._id)}
                  className="bg-white dark:bg-gray-600 rounded-lg shadow p-4 cursor-move hover:shadow-md transition duration-200 border border-gray-200 dark:border-gray-500"
                >
                  <h4 className="font-medium text-gray-800 dark:text-white">{task.title}</h4>
                  <p className="text-gray-600 dark:text-gray-300 text-sm mt-2 line-clamp-2">{task.description}</p>
                  {task.assignee && (
                    <div className="mt-2 text-xs text-gray-500 dark:text-gray-400">
                      Assigned to: {task.assignee}
                    </div>
                  )}
                  <div className="mt-3 flex justify-between items-center">
                    <div className="text-xs text-gray-500 dark:text-gray-400">
                      Created: {new Date(task.createdAt).toLocaleDateString()}
                    </div>
                    <div className="flex gap-1">
                      <select
                        value={task.assignee || ''}
                        onChange={(e) => handleAssignTask(task._id, e.target.value)}
                        className="text-xs rounded border border-gray-300 dark:border-gray-600 focus:ring-1 focus:ring-indigo-500 bg-white dark:bg-gray-700 text-gray-800 dark:text-white"
                      >
                        <option value="">Assign</option>
                        {members.map((member) => (
                          <option key={member.user} value={member.user}>
                            {member.role}
                          </option>
                        ))}
                      </select>
                      <button
                        onClick={() => handleAskQuestion(task._id)}
                        className="text-xs bg-green-100 dark:bg-green-900 hover:bg-green-200 dark:hover:bg-green-800 text-green-800 dark:text-green-200 px-2 py-1 rounded transition duration-200 flex items-center"
                      >
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3 mr-1" viewBox="0 0 20 20" fill="currentColor">
                          <path fillRule="evenodd" d="M18 10c0 3.866-3.582 7-8 7a8.841 8.841 0 01-4.083-.98L2 17l1.338-3.123C2.493 12.767 2 11.434 2 10c0-3.866 3.582-7 8-7s8 3.134 8 7zM7 9H5v2h2V9zm8 0h-2v2h2V9zM9 9h2v2H9V9z" clipRule="evenodd" />
                        </svg>
                        AI
                      </button>
                    </div>
                  </div>
                </div>
              ))}
              
              {getTasksByStatus(column.id).length === 0 && (
                <div className="text-center py-8 text-gray-500 dark:text-gray-400 rounded-lg border-2 border-dashed border-gray-300 dark:border-gray-600">
                  <p>No tasks in this column</p>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default ProjectDashboard;