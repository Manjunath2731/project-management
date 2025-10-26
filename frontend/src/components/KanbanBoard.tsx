import React, { useState } from 'react';
import type { Project, Task } from '../services/api';
import { useTasks } from '../hooks/useTasks';
import { useAI } from '../hooks/useAI';
import { useAppSelector } from '../hooks/useAppSelector';
import { taskApi } from '../services/apiService';
import { useOrganizationMembers } from '../hooks/useOrganizationMembers';
import type { ITask as ExtendedTask } from '../types';

interface KanbanBoardProps {
  project: Project;
  userRole?: string;
  organizationId?: string;
}

// Extend the Task interface to include additional properties
interface TaskWithDetails extends Task {
  assignee?: string;
  priority?: 'low' | 'medium' | 'high';
  dueDate?: string;
}

const KanbanBoard: React.FC<KanbanBoardProps> = ({ project, userRole = 'member', organizationId }) => {
  const { user } = useAppSelector((state: any) => state.auth);
  const { tasks, loading, error, createTask, moveTask } = useTasks(project._id);
  const { members } = useOrganizationMembers(organizationId || '');
  const { loading: aiLoading, summarizeProjectTasks, answerTaskQuestion } = useAI();
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [assignee, setAssignee] = useState('');
  const [priority, setPriority] = useState<'low' | 'medium' | 'high'>('medium');
  const [dueDate, setDueDate] = useState('');
  const [draggedTask, setDraggedTask] = useState<TaskWithDetails | null>(null);
  const [summary, setSummary] = useState<string | null>(null);
  const [showSummary, setShowSummary] = useState(false);
  const [question, setQuestion] = useState('');
  const [selectedTaskForQuestion, setSelectedTaskForQuestion] = useState<TaskWithDetails | null>(null);
  const [answer, setAnswer] = useState<string | null>(null);
  // Add state for view mode
  const [viewMode, setViewMode] = useState<'board' | 'list' | 'table'>('board');

  // Check if user can assign tasks (system admin or project manager)
  const canAssignTasks = userRole === 'systemAdmin' || userRole === 'projectManager';

  // Check if user can move tasks (assigned member or those with assignment permissions)
  const canMoveTask = (task: TaskWithDetails) => {
    // System admins and project managers can always move tasks
    if (canAssignTasks) return true;
    
    // Assigned members can move their own tasks
    return task.assignee === user?._id;
  };

  const columns = [
    { id: 'todo', title: 'To Do', color: 'gray', count: tasks.filter(t => t.status === 'todo').length },
    { id: 'inProgress', title: 'In Progress', color: 'blue', count: tasks.filter(t => t.status === 'inProgress').length },
    { id: 'done', title: 'Done', color: 'green', count: tasks.filter(t => t.status === 'done').length }
  ];

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    try {
      await createTask({ 
        title, 
        description, 
        status: 'todo', 
        projectId: project._id,
        assignee: assignee || undefined,
        priority: priority,
        dueDate: dueDate || undefined
      });
      setTitle('');
      setDescription('');
      setAssignee('');
      setPriority('medium');
      setDueDate('');
      setShowCreateForm(false);
    } catch (err) {
      console.error('Failed to create task', err);
    }
  };

  const handleDragStart = (e: React.DragEvent, task: TaskWithDetails) => {
    // Only allow drag if user can move this task
    if (!canMoveTask(task)) {
      e.preventDefault();
      return;
    }
    
    setDraggedTask(task);
    e.dataTransfer.setData('text/plain', task._id);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = async (e: React.DragEvent, status: 'todo' | 'inProgress' | 'done') => {
    e.preventDefault();
    if (!draggedTask) return;

    // Check if user can move this task
    if (!canMoveTask(draggedTask)) {
      setDraggedTask(null);
      return;
    }

    try {
      await moveTask(draggedTask._id, status);
      setDraggedTask(null);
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

  const handleAskQuestion = async (task: TaskWithDetails) => {
    setSelectedTaskForQuestion(task);
    setQuestion('');
    setAnswer(null);
  };

  const handleSubmitQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTaskForQuestion || !question.trim()) return;

    try {
      const answerText = await answerTaskQuestion(selectedTaskForQuestion._id, question);
      setAnswer(answerText);
    } catch (err) {
      console.error('Failed to answer question', err);
    }
  };

  // Handle task assignment
  const handleAssignTask = async (taskId: string, assigneeId: string) => {
    if (!canAssignTasks) return;
    
    try {
      await taskApi.assignTask(taskId, assigneeId);
      // Refresh tasks
      window.location.reload();
    } catch (err) {
      console.error('Failed to assign task', err);
    }
  };

  // Get color classes for priority tags
  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high': return 'bg-red-100 text-red-700';
      case 'medium': return 'bg-yellow-100 text-yellow-700';
      case 'low': return 'bg-green-100 text-green-700';
      default: return 'bg-gray-100 text-gray-700';
    }
  };

  // Get color classes for status
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'todo': return 'bg-gray-100 text-gray-700';
      case 'inProgress': return 'bg-blue-100 text-blue-700';
      case 'done': return 'bg-green-100 text-green-700';
      default: return 'bg-gray-100 text-gray-700';
    }
  };

  // Format priority display text
  const formatPriority = (priority: 'low' | 'medium' | 'high' | undefined) => {
    if (!priority) return 'Medium';
    return priority.charAt(0).toUpperCase() + priority.slice(1);
  };

  // Get member name by ID
  const getMemberName = (userId: string) => {
    const member = members.find(m => m.user === userId);
    return member ? member.user : userId;
  };

  // Render board view
  const renderBoardView = () => (
    <div className="flex gap-4 overflow-x-auto pb-4">
      {columns.map(column => (
        <div
          key={column.id}
          onDragOver={handleDragOver}
          onDrop={(e) => handleDrop(e, column.id as 'todo' | 'inProgress' | 'done')}
          className="flex-shrink-0 w-80"
        >
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className={`w-2 h-2 rounded-full ${
                column.color === 'gray' ? 'bg-gray-500' : 
                column.color === 'blue' ? 'bg-blue-500' : 
                'bg-green-500'
              }`}></span>
              <h2 className="text-sm font-medium text-gray-700 dark:text-gray-300">{column.title}</h2>
              <span className="text-sm text-gray-500 dark:text-gray-400">{column.count}</span>
            </div>
          </div>
          
          <div className="bg-gray-50 dark:bg-gray-800 rounded-lg p-3 min-h-[500px]">
            {getTasksByStatus(column.id).map(task => (
              <div
                key={task._id}
                draggable={canMoveTask(task as TaskWithDetails)}
                onDragStart={(e) => handleDragStart(e, task as TaskWithDetails)}
                className={`bg-white dark:bg-gray-700 rounded-md p-3 mb-2 shadow-sm hover:shadow-md transition-all cursor-grab active:cursor-grabbing border border-gray-200 dark:border-gray-600 group ${
                  !canMoveTask(task as TaskWithDetails) ? 'opacity-75 cursor-not-allowed' : ''
                }`}
              >
                <div className="flex items-start gap-2 mb-2">
                  <svg className="w-4 h-4 text-gray-400 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                  <h3 className="text-sm text-gray-900 dark:text-white flex-1 leading-tight">{task.title}</h3>
                </div>
                
                <p className="text-xs text-gray-600 dark:text-gray-400 mb-2 ml-6 line-clamp-2">{task.description}</p>
                
                {(task as TaskWithDetails).assignee && (
                  <div className="flex items-center gap-1 mb-2 ml-6">
                    <div className="w-5 h-5 rounded-full bg-gray-300 dark:bg-gray-600 flex items-center justify-center text-xs font-medium text-gray-700 dark:text-gray-300">
                      {(task as TaskWithDetails).assignee?.charAt(0).toUpperCase()}
                    </div>
                    <span className="text-xs text-gray-600 dark:text-gray-400">
                      {(task as TaskWithDetails).assignee}
                    </span>
                  </div>
                )}
                
                <div className="flex flex-wrap gap-1 mb-2 ml-6">
                  <span className={`text-xs px-2 py-0.5 rounded ${getPriorityColor((task as TaskWithDetails).priority || 'medium')}`}>
                    {formatPriority((task as TaskWithDetails).priority)}
                  </span>
                  <span className={`text-xs px-2 py-0.5 rounded ${getStatusColor(task.status)}`}>
                    {task.status === 'todo' ? 'To Do' : task.status === 'inProgress' ? 'In Progress' : 'Done'}
                  </span>
                </div>
                
                {(task as TaskWithDetails).dueDate && (
                  <div className="text-xs text-gray-600 dark:text-gray-400 mb-1 ml-6">
                    Due: {new Date((task as TaskWithDetails).dueDate!).toLocaleDateString()}
                  </div>
                )}
                
                <div className="text-xs text-gray-500 dark:text-gray-400 ml-6">
                  Created: {new Date(task.createdAt).toLocaleDateString()}
                </div>
                
                <div className="flex items-center justify-between mt-3 ml-6">
                  <div className="flex gap-1">
                    <select
                      value={(task as TaskWithDetails).assignee || ''}
                      onChange={(e) => handleAssignTask(task._id, e.target.value)}
                      className="text-xs rounded border border-gray-300 dark:border-gray-600 focus:ring-1 focus:ring-indigo-500 bg-white dark:bg-gray-600 text-gray-800 dark:text-white"
                      disabled={!canAssignTasks}
                    >
                      <option value="">Assign</option>
                      {members.map((member) => (
                        <option key={member.user} value={member.user}>
                          {member.user}
                        </option>
                      ))}
                    </select>
                    <button
                      onClick={() => handleAskQuestion(task as TaskWithDetails)}
                      className="text-xs bg-green-100 dark:bg-green-900 hover:bg-green-200 dark:hover:bg-green-800 text-green-800 dark:text-green-200 px-2 py-1 rounded transition duration-200 flex items-center"
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3 mr-1" viewBox="0 0 20 20" fill="currentColor">
                        <path fillRule="evenodd" d="M18 10c0 3.866-3.582 7-8 7a8.841 8.841 0 01-4.083-.98L2 17l1.338-3.123C2.493 12.767 2 11.434 2 10c0-3.866 3.582-7 8-7s8 3.134 8 7zM7 9H5v2h2V9zm8 0h-2v2h2V9zM9 9h2v2H9V9z" clipRule="evenodd" />
                      </svg>
                      AI
                    </button>
                  </div>
                  <div className="flex items-center text-gray-500 dark:text-gray-400">
                    <svg className="w-3 h-3 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                    </svg>
                    <span className="text-xs">0</span>
                  </div>
                </div>
              </div>
            ))}
            
            <button 
              onClick={() => setShowCreateForm(true)}
              className="w-full text-left text-sm text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 py-2 px-3 rounded hover:bg-white dark:hover:bg-gray-700 flex items-center gap-2"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
              </svg>
              New page
            </button>
          </div>
        </div>
      ))}
    </div>
  );

  // Render list view
  const renderListView = () => (
    <div className="overflow-x-auto">
      <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
        <thead className="bg-gray-50 dark:bg-gray-800">
          <tr>
            <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Task</th>
            <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Description</th>
            <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Assignee</th>
            <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Priority</th>
            <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Status</th>
            <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Due Date</th>
          </tr>
        </thead>
        <tbody className="bg-white dark:bg-gray-900 divide-y divide-gray-200 dark:divide-gray-700">
          {tasks.map((task) => (
            <tr key={task._id} className="hover:bg-gray-50 dark:hover:bg-gray-800">
              <td className="px-6 py-4 whitespace-nowrap">
                <div className="text-sm font-medium text-gray-900 dark:text-white">{task.title}</div>
              </td>
              <td className="px-6 py-4">
                <div className="text-sm text-gray-500 dark:text-gray-400 line-clamp-2 max-w-xs">{task.description}</div>
              </td>
              <td className="px-6 py-4 whitespace-nowrap">
                <div className="flex items-center">
                  {(task as TaskWithDetails).assignee && (
                    <>
                      <div className="flex-shrink-0 h-8 w-8 rounded-full bg-gray-300 dark:bg-gray-600 flex items-center justify-center text-sm font-medium text-gray-700 dark:text-gray-300">
                        {(task as TaskWithDetails).assignee?.charAt(0).toUpperCase()}
                      </div>
                      <div className="ml-2 text-sm text-gray-900 dark:text-white">
                        {(task as TaskWithDetails).assignee}
                      </div>
                    </>
                  )}
                  {!task.assignee && (
                    <div className="text-sm text-gray-500 dark:text-gray-400">Unassigned</div>
                  )}
                </div>
              </td>
              <td className="px-6 py-4 whitespace-nowrap">
                <span className={`text-xs px-2 py-1 rounded ${getPriorityColor((task as TaskWithDetails).priority || 'medium')}`}>
                  {formatPriority((task as TaskWithDetails).priority)}
                </span>
              </td>
              <td className="px-6 py-4 whitespace-nowrap">
                <span className={`text-xs px-2 py-1 rounded ${getStatusColor(task.status)}`}>
                  {task.status === 'todo' ? 'To Do' : task.status === 'inProgress' ? 'In Progress' : 'Done'}
                </span>
              </td>
              <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                {(task as TaskWithDetails).dueDate 
                  ? new Date((task as TaskWithDetails).dueDate!).toLocaleDateString()
                  : 'No due date'}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );

  // Render table view (similar to list view but with more compact layout)
  const renderTableView = () => (
    <div className="overflow-x-auto">
      <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
        <thead className="bg-gray-50 dark:bg-gray-800">
          <tr>
            <th scope="col" className="px-4 py-2 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Task</th>
            <th scope="col" className="px-4 py-2 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Assignee</th>
            <th scope="col" className="px-4 py-2 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Priority</th>
            <th scope="col" className="px-4 py-2 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Status</th>
            <th scope="col" className="px-4 py-2 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Due</th>
          </tr>
        </thead>
        <tbody className="bg-white dark:bg-gray-900 divide-y divide-gray-200 dark:divide-gray-700">
          {tasks.map((task) => (
            <tr key={task._id} className="hover:bg-gray-50 dark:hover:bg-gray-800">
              <td className="px-4 py-2 whitespace-nowrap">
                <div className="text-sm font-medium text-gray-900 dark:text-white truncate max-w-xs">{task.title}</div>
                <div className="text-xs text-gray-500 dark:text-gray-400 truncate max-w-xs">{task.description}</div>
              </td>
              <td className="px-4 py-2 whitespace-nowrap">
                {(task as TaskWithDetails).assignee ? (
                  <div className="flex items-center">
                    <div className="flex-shrink-0 h-6 w-6 rounded-full bg-gray-300 dark:bg-gray-600 flex items-center justify-center text-xs font-medium text-gray-700 dark:text-gray-300">
                      {(task as TaskWithDetails).assignee?.charAt(0).toUpperCase()}
                    </div>
                    <div className="ml-1 text-xs text-gray-900 dark:text-white truncate max-w-[80px]">
                      {(task as TaskWithDetails).assignee}
                    </div>
                  </div>
                ) : (
                  <div className="text-xs text-gray-500 dark:text-gray-400">-</div>
                )}
              </td>
              <td className="px-4 py-2 whitespace-nowrap">
                <span className={`text-xs px-1.5 py-0.5 rounded ${getPriorityColor((task as TaskWithDetails).priority || 'medium')}`}>
                  {formatPriority((task as TaskWithDetails).priority)}
                </span>
              </td>
              <td className="px-4 py-2 whitespace-nowrap">
                <span className={`text-xs px-1.5 py-0.5 rounded ${getStatusColor(task.status)}`}>
                  {task.status === 'todo' ? 'To Do' : task.status === 'inProgress' ? 'In Progress' : 'Done'}
                </span>
              </td>
              <td className="px-4 py-2 whitespace-nowrap text-xs text-gray-500 dark:text-gray-400">
                {(task as TaskWithDetails).dueDate 
                  ? new Date((task as TaskWithDetails).dueDate!).toLocaleDateString()
                  : '-'}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );

  if (loading) return <div className="flex items-center justify-center h-screen"><div className="text-gray-600 dark:text-gray-400">Loading tasks...</div></div>;
  if (error) return <div className="flex items-center justify-center h-screen"><div className="text-red-500">Error: {error}</div></div>;

  return (
    <div className="min-h-screen bg-white dark:bg-gray-900">
      {/* Header */}
      <div className="border-b border-gray-200 dark:border-gray-700 px-6 py-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded bg-indigo-600 flex items-center justify-center">
              <span className="text-white font-bold text-sm">
                {project.name.charAt(0).toUpperCase()}
              </span>
            </div>
            <h1 className="text-lg font-semibold text-gray-900 dark:text-white">{project.name}</h1>
          </div>
          <div className="flex items-center gap-2">
            <button 
              onClick={handleSummarize}
              disabled={aiLoading}
              className="px-3 py-1.5 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 rounded flex items-center gap-1"
            >
              {aiLoading ? 'Summarizing...' : 'Stats'}
            </button>
            <button 
              onClick={() => setViewMode('board')}
              className={`px-3 py-1.5 text-sm rounded flex items-center gap-1 ${
                viewMode === 'board' 
                  ? 'bg-gray-200 dark:bg-gray-700 text-gray-900 dark:text-white' 
                  : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800'
              }`}
            >
              <span>Board view</span>
            </button>
            <button 
              onClick={() => setViewMode('list')}
              className={`px-3 py-1.5 text-sm rounded flex items-center gap-1 ${
                viewMode === 'list' 
                  ? 'bg-gray-200 dark:bg-gray-700 text-gray-900 dark:text-white' 
                  : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800'
              }`}
            >
              <span>List</span>
            </button>
            <button 
              onClick={() => setViewMode('table')}
              className={`px-3 py-1.5 text-sm rounded flex items-center gap-1 ${
                viewMode === 'table' 
                  ? 'bg-gray-200 dark:bg-gray-700 text-gray-900 dark:text-white' 
                  : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800'
              }`}
            >
              <span>Table</span>
            </button>
            <div className="border-l border-gray-300 dark:border-gray-600 h-6 mx-2"></div>
            <button 
              onClick={() => setShowCreateForm(!showCreateForm)}
              className="px-4 py-1.5 text-sm text-white bg-blue-600 hover:bg-blue-700 rounded flex items-center gap-1"
            >
              <span>New</span>
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
            </button>
          </div>
        </div>
      </div>

      {/* Board */}
      <div className="p-6">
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

        {selectedTaskForQuestion && (
          <div className="mb-6 p-5 bg-green-100 dark:bg-green-900 rounded-xl border border-green-300 dark:border-green-700 shadow-md transition-all duration-300">
            <h3 className="text-lg font-semibold text-green-800 dark:text-green-200 flex items-center">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M18 10c0 3.866-3.582 7-8 7a8.841 8.841 0 01-4.083-.98L2 17l1.338-3.123C2.493 12.767 2 11.434 2 10c0-3.866 3.582-7 8-7s8 3.134 8 7zM7 9H5v2h2V9zm8 0h-2v2h2V9zM9 9h2v2H9V9z" clipRule="evenodd" />
              </svg>
              Ask about: {selectedTaskForQuestion.title}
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
          <form onSubmit={handleCreateTask} className="mb-8 p-6 bg-gray-50 dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 shadow-lg transition-all duration-300">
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
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-gray-800 dark:text-white bg-white dark:bg-gray-700 shadow-inner transition-all duration-200"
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
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-gray-800 dark:text-white bg-white dark:bg-gray-700 shadow-inner transition-all duration-200"
                rows={3}
              />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
              <div>
                <label htmlFor="assignee" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Assignee
                </label>
                <select
                  id="assignee"
                  value={assignee}
                  onChange={(e) => setAssignee(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-gray-800 dark:text-white bg-white dark:bg-gray-700 shadow-inner transition-all duration-200"
                >
                  <option value="">Unassigned</option>
                  {members.map((member) => (
                    <option key={member.user} value={member.user}>
                      {member.user} ({member.role})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="priority" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Priority
                </label>
                <select
                  id="priority"
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as 'low' | 'medium' | 'high')}
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-gray-800 dark:text-white bg-white dark:bg-gray-700 shadow-inner transition-all duration-200"
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                </select>
              </div>
            </div>
            <div className="mb-4">
              <label htmlFor="dueDate" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Due Date
              </label>
              <input
                type="date"
                id="dueDate"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-gray-800 dark:text-white bg-white dark:bg-gray-700 shadow-inner transition-all duration-200"
              />
            </div>
            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowCreateForm(false)}
                className="px-4 py-2 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors duration-200"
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

        {/* Render the appropriate view based on viewMode */}
        {viewMode === 'board' && renderBoardView()}
        {viewMode === 'list' && renderListView()}
        {viewMode === 'table' && renderTableView()}
      </div>
    </div>
  );
};

export default KanbanBoard;