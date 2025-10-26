import React, { useState } from 'react';
import type { IProject } from '../types';
import { useTasksByProject } from '../hooks/useTasksByProject';
import { useAI } from '../hooks/useAI';

interface ProjectDashboardProps {
  project: IProject;
  onBack: () => void;
}

const ProjectDashboard: React.FC<ProjectDashboardProps> = ({ project, onBack }) => {
  const { tasks, loading, error, createTask, moveTask } = useTasksByProject(project._id);
  const { loading: aiLoading, summarizeProjectTasks, answerTaskQuestion } = useAI();
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [draggedTaskId, setDraggedTaskId] = useState<string | null>(null);
  const [summary, setSummary] = useState<string | null>(null);
  const [showSummary, setShowSummary] = useState(false);
  const [question, setQuestion] = useState('');
  const [selectedTaskIdForQuestion, setSelectedTaskIdForQuestion] = useState<string | null>(null);
  const [answer, setAnswer] = useState<string | null>(null);

  const columns = [
    { id: 'todo', title: 'To Do' },
    { id: 'inProgress', title: 'In Progress' },
    { id: 'done', title: 'Done' }
  ];

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    try {
      await createTask({ 
        title, 
        description, 
        status: 'todo', 
        projectId: project._id 
      });
      setTitle('');
      setDescription('');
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

  if (loading) return <div className="text-center py-4">Loading tasks...</div>;
  if (error) return <div className="text-center py-4 text-red-500">Error: {error}</div>;

  return (
    <div className="bg-white rounded-xl shadow-lg p-6">
      <div className="flex justify-between items-center mb-6">
        <div>
          <button
            onClick={onBack}
            className="text-gray-600 hover:text-gray-800 mb-2 flex items-center"
          >
            ← Back to Organization
          </button>
          <h2 className="text-2xl font-bold text-gray-800">{project.name}</h2>
          <p className="text-gray-600">{project.description || 'No description'}</p>
        </div>
        <div className="flex space-x-2">
          <button
            onClick={handleSummarize}
            disabled={aiLoading}
            className="bg-purple-600 hover:bg-purple-700 disabled:bg-purple-400 text-white px-4 py-2 rounded-lg transition duration-200 shadow-md hover:shadow-lg"
          >
            {aiLoading ? 'Summarizing...' : 'Summarize Tasks'}
          </button>
          <button
            onClick={() => setShowCreateForm(!showCreateForm)}
            className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg transition duration-200 shadow-md hover:shadow-lg"
          >
            {showCreateForm ? 'Cancel' : 'Add Task'}
          </button>
        </div>
      </div>

      {showSummary && summary && (
        <div className="mb-6 p-4 bg-blue-100 rounded-lg border border-blue-300 shadow-md">
          <div className="flex justify-between items-start">
            <h3 className="text-lg font-semibold text-blue-800">Project Summary</h3>
            <button
              onClick={() => setShowSummary(false)}
              className="text-blue-600 hover:text-blue-800 font-bold text-xl"
            >
              ×
            </button>
          </div>
          <p className="mt-2 text-blue-700 bg-white p-3 rounded-md shadow-inner">{summary}</p>
        </div>
      )}

      {selectedTaskIdForQuestion && (
        <div className="mb-6 p-4 bg-green-100 rounded-lg border border-green-300 shadow-md">
          <h3 className="text-lg font-semibold text-green-800">
            Ask about: {tasks.find(t => t._id === selectedTaskIdForQuestion)?.title || 'Task'}
          </h3>
          <form onSubmit={handleSubmitQuestion} className="mt-2">
            <div className="flex">
              <input
                type="text"
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder="Ask a question about this task..."
                className="flex-grow px-4 py-2 border-2 border-green-300 rounded-l-lg focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-500 text-gray-800 bg-white shadow-inner"
                disabled={aiLoading}
              />
              <button
                type="submit"
                disabled={aiLoading || !question.trim()}
                className="bg-green-600 hover:bg-green-700 disabled:bg-green-400 text-white px-4 py-2 rounded-r-lg transition duration-200 font-medium shadow-md hover:shadow-lg"
              >
                {aiLoading ? 'Asking...' : 'Ask'}
              </button>
            </div>
          </form>
          {answer && (
            <div className="mt-3 p-3 bg-white rounded-md border border-green-200 shadow-inner">
              <p className="text-green-800">{answer}</p>
            </div>
          )}
        </div>
      )}

      {showCreateForm && (
        <form onSubmit={handleCreateTask} className="mb-6 p-4 bg-gray-50 rounded-lg border border-gray-200 shadow-md">
          <div className="mb-4">
            <label htmlFor="title" className="block text-sm font-medium text-gray-700 mb-1">
              Task Title *
            </label>
            <input
              type="text"
              id="title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-4 py-2 border-2 border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-gray-800 bg-white shadow-inner"
              required
            />
          </div>
          <div className="mb-4">
            <label htmlFor="description" className="block text-sm font-medium text-gray-700 mb-1">
              Description
            </label>
            <textarea
              id="description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-4 py-2 border-2 border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-gray-800 bg-white shadow-inner"
              rows={3}
            />
          </div>
          <button
            type="submit"
            className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg transition duration-200 font-medium shadow-md hover:shadow-lg"
          >
            Create Task
          </button>
        </form>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {columns.map(column => (
          <div
            key={column.id}
            className="bg-gray-100 rounded-lg p-4"
            onDragOver={handleDragOver}
            onDrop={(e) => handleDrop(e, column.id as 'todo' | 'inProgress' | 'done')}
          >
            <h3 className="font-semibold text-lg text-gray-800 mb-4">{column.title}</h3>
            <div className="space-y-3">
              {getTasksByStatus(column.id).map(task => (
                <div
                  key={task._id}
                  draggable
                  onDragStart={(e) => handleDragStart(e, task._id)}
                  className="bg-white rounded-lg shadow p-4 cursor-move hover:shadow-md transition duration-200"
                >
                  <h4 className="font-medium text-gray-800">{task.title}</h4>
                  <p className="text-gray-600 text-sm mt-2">{task.description}</p>
                  <div className="mt-3 flex justify-between items-center">
                    <div className="text-xs text-gray-500">
                      Created: {new Date(task.createdAt).toLocaleDateString()}
                    </div>
                    <button
                      onClick={() => handleAskQuestion(task._id)}
                      className="text-xs bg-green-100 hover:bg-green-200 text-green-800 px-2 py-1 rounded transition duration-200"
                    >
                      Ask AI
                    </button>
                  </div>
                </div>
              ))}
              
              {getTasksByStatus(column.id).length === 0 && (
                <div className="text-center py-8 text-gray-500">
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