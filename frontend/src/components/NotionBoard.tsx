import React, { useState, useEffect } from 'react';
import type { IProject, ITask } from '../types';
import { useTasksByProject } from '../hooks/useTasksByProject';
import { taskApi } from '../services/apiService';
import { useOrganizationMembers } from '../hooks/useOrganizationMembers';
import { useAppSelector } from '../hooks/useAppSelector';

interface NotionBoardProps {
  project: IProject;
  onBack: () => void;
  organizationId: string;
  userRole?: string;
}

type ViewMode = 'board' | 'table';
type SortField = 'title' | 'priority' | 'dueDate' | 'createdAt' | 'assignee';
type SortOrder = 'asc' | 'desc';

interface TaskFilter {
  priority?: 'low' | 'medium' | 'high';
  assignee?: string;
  status?: 'todo' | 'inProgress' | 'done';
}

interface BoardColumn {
  id: string;
  title: string;
  color: string;
  icon: string;
}

const NotionBoard: React.FC<NotionBoardProps> = ({ project, onBack, organizationId, userRole = 'member' }) => {
  const { user } = useAppSelector((state: any) => state.auth);
  const { tasks, loading, error, createTask, moveTask } = useTasksByProject(project._id);
  const { members } = useOrganizationMembers(organizationId);

  // View state
  const [viewMode, setViewMode] = useState<ViewMode>('board');
  const [selectedTask, setSelectedTask] = useState<ITask | null>(null);
  const [showTaskModal, setShowTaskModal] = useState(false);

  // Board customization state
  const [columns, setColumns] = useState<BoardColumn[]>([
    { id: 'todo', title: '', color: '#6B7280', icon: '○' },
    { id: 'inProgress', title: '', color: '#3B82F6', icon: '◐' },
    { id: 'done', title: '', color: '#10B981', icon: '●' }
  ]);
  const [showBoardSettings, setShowBoardSettings] = useState(false);

  // Editing state
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const [editingField, setEditingField] = useState<string | null>(null);
  const [editValue, setEditValue] = useState<string>('');

  // Quick add state
  const [quickAddColumn, setQuickAddColumn] = useState<string | null>(null);
  const [quickAddTitle, setQuickAddTitle] = useState('');

  // Sorting and filtering
  const [sortField, setSortField] = useState<SortField>('createdAt');
  const [sortOrder, setSortOrder] = useState<SortOrder>('desc');
  const [filters, setFilters] = useState<TaskFilter>({});
  const [showFilters, setShowFilters] = useState(false);

  // Drag and drop
  const [draggedTaskId, setDraggedTaskId] = useState<string | null>(null);

  const priorityColors = {
    low: 'bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300 border border-gray-300 dark:border-gray-600',
    medium: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200 border border-yellow-300 dark:border-yellow-700',
    high: 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200 border border-red-300 dark:border-red-700'
  };

  // Check if user can assign tasks (system admin or project manager)
  const canAssignTasks = userRole === 'systemAdmin' || userRole === 'projectManager';

  // Check if user can move tasks (assigned member or those with assignment permissions)
  const canMoveTask = (task: ITask) => {
    // System admins and project managers can always move tasks
    if (canAssignTasks) return true;
    
    // Assigned members can move their own tasks
    return task.assignee === user?._id;
  };

  // Handle task assignment (currently not actively used, but available for future features)
  void (async (taskId: string, assigneeId: string) => {
    if (!canAssignTasks) return;
    
    try {
      await taskApi.assignTask(taskId, assigneeId);
      // Refresh tasks
      window.location.reload();
    } catch (err) {
      console.error('Failed to assign task', err);
    }
  });

  // Load saved board configuration
  useEffect(() => {
    const savedConfig = localStorage.getItem(`board-config-${project._id}`);
    if (savedConfig) {
      try {
        const config = JSON.parse(savedConfig);
        if (config.columns) {
          setColumns(config.columns);
        }
      } catch (e) {
        console.error('Failed to load board config', e);
      }
    }
  }, [project._id]);

  // Save board configuration
  const saveBoardConfig = (newColumns: BoardColumn[]) => {
    setColumns(newColumns);
    localStorage.setItem(`board-config-${project._id}`, JSON.stringify({ columns: newColumns }));
  };

  // Filter and sort tasks
  const getFilteredTasks = () => {
    let filtered = [...tasks];

    if (filters.priority) {
      filtered = filtered.filter(t => t.priority === filters.priority);
    }
    if (filters.assignee) {
      filtered = filtered.filter(t => t.assignee === filters.assignee);
    }
    if (filters.status) {
      filtered = filtered.filter(t => t.status === filters.status);
    }

    return filtered;
  };

  const getSortedTasks = (taskList: ITask[]) => {
    return [...taskList].sort((a, b) => {
      let aVal: any = a[sortField];
      let bVal: any = b[sortField];

      if (sortField === 'priority') {
        const priorityOrder = { low: 0, medium: 1, high: 2 };
        aVal = priorityOrder[a.priority];
        bVal = priorityOrder[b.priority];
      }

      if (aVal < bVal) return sortOrder === 'asc' ? -1 : 1;
      if (aVal > bVal) return sortOrder === 'asc' ? 1 : -1;
      return 0;
    });
  };

  const getTasksByStatus = (status: string) => {
    const filtered = getFilteredTasks();
    const byStatus = filtered.filter(task => task.status === status);
    return getSortedTasks(byStatus);
  };

  // Quick add task
  const handleQuickAdd = async (status: 'todo' | 'inProgress' | 'done') => {
    if (!quickAddTitle.trim()) return;

    try {
      await createTask({
        title: quickAddTitle,
        description: '',
        status,
        projectId: project._id
        // Note: Priority is not supported in createTask, it defaults to 'medium'
      });
      setQuickAddTitle('');
      setQuickAddColumn(null);
    } catch (err) {
      console.error('Failed to create task', err);
    }
  };

  // Inline editing
  const startEdit = (taskId: string, field: string, currentValue: string) => {
    setEditingTaskId(taskId);
    setEditingField(field);
    setEditValue(currentValue);
  };

  const saveEdit = async (task: ITask) => {
    if (!editingField) return;

    try {
      await taskApi.updateTask(task._id, { [editingField]: editValue });
      setEditingTaskId(null);
      setEditingField(null);
      window.location.reload();
    } catch (err) {
      console.error('Failed to update task', err);
    }
  };

  const cancelEdit = () => {
    setEditingTaskId(null);
    setEditingField(null);
    setEditValue('');
  };

  // Task property updates
  const updateTaskProperty = async (taskId: string, field: string, value: any) => {
    try {
      await taskApi.updateTask(taskId, { [field]: value });
      window.location.reload();
    } catch (err) {
      console.error('Failed to update task', err);
    }
  };

  // Drag and drop handlers
  const handleDragStart = (e: React.DragEvent, task: ITask) => {
    // Only allow drag if user can move this task
    if (!canMoveTask(task)) {
      e.preventDefault();
      return;
    }
    
    setDraggedTaskId(task._id);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  };

  const handleDrop = async (e: React.DragEvent, status: 'todo' | 'inProgress' | 'done') => {
    e.preventDefault();
    if (!draggedTaskId) return;

    // Find the dragged task
    const task = tasks.find(t => t._id === draggedTaskId);
    if (!task) return;

    // Check if user can move this task
    if (!canMoveTask(task)) {
      setDraggedTaskId(null);
      return;
    }

    try {
      await moveTask(draggedTaskId, status);
      setDraggedTaskId(null);
    } catch (err) {
      console.error('Failed to move task', err);
    }
  };

  const handleDragEnd = () => {
    setDraggedTaskId(null);
  };

  // Open task detail modal
  const openTaskModal = (task: ITask) => {
    setSelectedTask(task);
    setShowTaskModal(true);
  };

  const closeTaskModal = () => {
    setSelectedTask(null);
    setShowTaskModal(false);
  };

  if (loading) return <div className="flex items-center justify-center h-screen"><div className="text-gray-600 dark:text-gray-400">Loading tasks...</div></div>;
  if (error) return <div className="flex items-center justify-center h-screen"><div className="text-red-500">Error: {error}</div></div>;

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      {/* Header */}
      <div className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700">
        <div className="px-6 py-4">
          <button
            onClick={onBack}
            className="text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100 mb-3 flex items-center text-sm"
          >
            <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
            Back to Organization
          </button>

          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-indigo-600 flex items-center justify-center">
                <span className="text-white font-bold text-lg">
                  {project.name.charAt(0).toUpperCase()}
                </span>
              </div>
              <div>
                <h1 className="text-2xl font-bold text-gray-900 dark:text-white">{project.name}</h1>
                <p className="text-sm text-gray-600 dark:text-gray-400">{project.description || 'No description'}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Toolbar */}
        <div className="px-6 py-3 flex items-center justify-between border-t border-gray-200 dark:border-gray-700">
          <div className="flex items-center gap-2">
            {/* View mode toggle */}
            <div className="flex bg-gray-100 dark:bg-gray-700 rounded-md p-0.5">
              <button
                onClick={() => setViewMode('board')}
                className={`px-3 py-1.5 text-sm rounded transition-all ${
                  viewMode === 'board'
                    ? 'bg-white dark:bg-gray-600 text-gray-900 dark:text-white shadow-sm font-medium'
                    : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
                }`}
              >
                Board
              </button>
              <button
                onClick={() => setViewMode('table')}
                className={`px-3 py-1.5 text-sm rounded transition-all ${
                  viewMode === 'table'
                    ? 'bg-white dark:bg-gray-600 text-gray-900 dark:text-white shadow-sm font-medium'
                    : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
                }`}
              >
                Table
              </button>
            </div>

            {/* Filter button */}
            <button
              onClick={() => setShowFilters(!showFilters)}
              className={`px-3 py-1.5 text-sm rounded-md transition-all ${
                showFilters || Object.keys(filters).length > 0
                  ? 'bg-indigo-100 dark:bg-indigo-900 text-indigo-700 dark:text-indigo-300'
                  : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
              }`}
            >
              <span className="flex items-center gap-1">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" />
                </svg>
                Filter {Object.keys(filters).length > 0 && `(${Object.keys(filters).length})`}
              </span>
            </button>

            {/* Sort dropdown */}
            <select
              value={`${sortField}-${sortOrder}`}
              onChange={(e) => {
                const [field, order] = e.target.value.split('-');
                setSortField(field as SortField);
                setSortOrder(order as SortOrder);
              }}
              className="px-3 py-1.5 text-sm rounded-md bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 border-0 hover:bg-gray-200 dark:hover:bg-gray-600"
            >
              <option value="createdAt-desc">Newest first</option>
              <option value="createdAt-asc">Oldest first</option>
              <option value="title-asc">Title A-Z</option>
              <option value="title-desc">Title Z-A</option>
              <option value="priority-desc">High priority first</option>
              <option value="priority-asc">Low priority first</option>
              <option value="dueDate-asc">Due date (earliest)</option>
              <option value="dueDate-desc">Due date (latest)</option>
            </select>

            {/* Board settings */}
            <button
              onClick={() => setShowBoardSettings(true)}
              className="px-3 py-1.5 text-sm rounded-md bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
            </button>
          </div>

          <div className="text-sm text-gray-600 dark:text-gray-400">
            {tasks.length} task{tasks.length !== 1 ? 's' : ''}
          </div>
        </div>

        {/* Filters panel */}
        {showFilters && (
          <div className="px-6 py-4 bg-gray-50 dark:bg-gray-750 border-t border-gray-200 dark:border-gray-700">
            <div className="flex gap-3 items-center">
              <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Filters:</span>

              <select
                value={filters.priority || ''}
                onChange={(e) => setFilters({ ...filters, priority: e.target.value as any || undefined })}
                className="px-3 py-2 text-sm rounded-md bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-300 border border-gray-300 dark:border-gray-600"
              >
                <option value="">All priorities</option>
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>

              <select
                value={filters.assignee || ''}
                onChange={(e) => setFilters({ ...filters, assignee: e.target.value || undefined })}
                className="px-3 py-2 text-sm rounded-md bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-300 border border-gray-300 dark:border-gray-600"
              >
                <option value="">All assignees</option>
                {members.map((member) => {
                  const userId = typeof member.user === 'string' ? member.user : member.user._id;
                  const userName = typeof member.user === 'string' ? member.user : member.user.name;
                  return (
                    <option key={userId} value={userId}>
                      {userName}
                    </option>
                  );
                })}
              </select>

              <select
                value={filters.status || ''}
                onChange={(e) => setFilters({ ...filters, status: e.target.value as any || undefined })}
                className="px-3 py-2 text-sm rounded-md bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-300 border border-gray-300 dark:border-gray-600"
              >
                <option value="">All statuses</option>
                <option value="todo">To Do</option>
                <option value="inProgress">In Progress</option>
                <option value="done">Done</option>
              </select>

              {Object.keys(filters).length > 0 && (
                <button
                  onClick={() => setFilters({})}
                  className="px-3 py-2 text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-md"
                >
                  Clear all
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Board View */}
      {viewMode === 'board' && (
        <div className="px-6 py-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {columns.map(column => {
              const columnTasks = getTasksByStatus(column.id);
              return (
                <div
                  key={column.id}
                  className="flex flex-col h-full"
                >
                  {/* Column header */}
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <span
                        className="text-2xl"
                        style={{ color: column.color }}
                      >
                        {column.icon}
                      </span>
                      <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                        {column.title || column.id}
                      </span>
                      <span className="text-sm text-gray-500 dark:text-gray-400">
                        {columnTasks.length}
                      </span>
                    </div>
                  </div>

                  {/* Tasks container */}
                  <div
                    onDragOver={handleDragOver}
                    onDrop={(e) => handleDrop(e, column.id as 'todo' | 'inProgress' | 'done')}
                    className="flex-1 space-y-2 min-h-[500px]"
                  >
                    {columnTasks.map((task) => (
                      <div
                        key={task._id}
                        draggable={canMoveTask(task)}
                        onDragStart={(e) => handleDragStart(e, task)}
                        onDragEnd={handleDragEnd}
                        onClick={() => openTaskModal(task)}
                        className={`bg-white dark:bg-gray-800 rounded-lg p-3 cursor-pointer hover:shadow-md transition-all border border-gray-200 dark:border-gray-700 ${
                          draggedTaskId === task._id ? 'opacity-50' : ''
                        } ${!canMoveTask(task) ? 'cursor-not-allowed opacity-75' : ''}`}
                      >
                        {/* Title */}
                        <div className="font-medium text-gray-900 dark:text-white text-sm mb-2">
                          {task.title}
                        </div>

                        {/* Properties */}
                        <div className="flex flex-wrap gap-1.5">
                          {/* Priority */}
                          <span className={`text-xs px-2 py-0.5 rounded ${priorityColors[task.priority]}`}>
                            {task.priority.charAt(0).toUpperCase() + task.priority.slice(1)}
                          </span>

                          {/* Assignee */}
                          {task.assignee && (
                            <span className="text-xs px-2 py-0.5 rounded bg-indigo-100 dark:bg-indigo-900 text-indigo-700 dark:text-indigo-300 border border-indigo-300 dark:border-indigo-700">
                              {task.assignee}
                            </span>
                          )}

                          {/* Due date */}
                          {task.dueDate && (
                            <span className="text-xs px-2 py-0.5 rounded bg-orange-100 dark:bg-orange-900 text-orange-700 dark:text-orange-300 border border-orange-300 dark:border-orange-700">
                              {new Date(task.dueDate).toLocaleDateString()}
                            </span>
                          )}
                        </div>
                      </div>
                    ))}

                    {/* Quick add */}
                    {quickAddColumn === column.id ? (
                      <div className="bg-white dark:bg-gray-800 rounded-lg p-3 border-2 border-indigo-500">
                        <input
                          type="text"
                          value={quickAddTitle}
                          onChange={(e) => setQuickAddTitle(e.target.value)}
                          onBlur={() => {
                            if (!quickAddTitle.trim()) {
                              setQuickAddColumn(null);
                            }
                          }}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              handleQuickAdd(column.id as 'todo' | 'inProgress' | 'done');
                            }
                            if (e.key === 'Escape') {
                              setQuickAddColumn(null);
                              setQuickAddTitle('');
                            }
                          }}
                          placeholder="Task title..."
                          autoFocus
                          className="w-full text-sm border-0 focus:outline-none bg-transparent text-gray-900 dark:text-white placeholder-gray-400"
                        />
                      </div>
                    ) : (
                      <button
                        onClick={() => setQuickAddColumn(column.id)}
                        className="w-full py-2 text-sm text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-colors flex items-center justify-center gap-1"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                        </svg>
                        New
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Table View */}
      {viewMode === 'table' && (
        <div className="px-6 py-6">
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 dark:bg-gray-750 border-b border-gray-200 dark:border-gray-700">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                      Task
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                      Status
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                      Priority
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                      Assignee
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                      Due Date
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                      Created
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                  {getSortedTasks(getFilteredTasks()).map((task) => (
                    <tr
                      key={task._id}
                      onClick={() => openTaskModal(task)}
                      className="hover:bg-gray-50 dark:hover:bg-gray-750 cursor-pointer transition-colors"
                    >
                      <td className="px-6 py-4">
                        <div className="text-sm font-medium text-gray-900 dark:text-white">{task.title}</div>
                        {task.description && (
                          <div className="text-sm text-gray-500 dark:text-gray-400 truncate max-w-md">
                            {task.description}
                          </div>
                        )}
                      </td>
                      <td className="px-6 py-4">
                        <select
                          value={task.status}
                          onChange={(e) => {
                            e.stopPropagation();
                            updateTaskProperty(task._id, 'status', e.target.value);
                          }}
                          onClick={(e) => e.stopPropagation()}
                          className="text-xs px-2 py-1 rounded bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 border-0"
                        >
                          <option value="todo">To Do</option>
                          <option value="inProgress">In Progress</option>
                          <option value="done">Done</option>
                        </select>
                      </td>
                      <td className="px-6 py-4">
                        <select
                          value={task.priority}
                          onChange={(e) => {
                            e.stopPropagation();
                            updateTaskProperty(task._id, 'priority', e.target.value);
                          }}
                          onClick={(e) => e.stopPropagation()}
                          className={`text-xs px-2 py-1 rounded border-0 ${priorityColors[task.priority]}`}
                        >
                          <option value="low">Low</option>
                          <option value="medium">Medium</option>
                          <option value="high">High</option>
                        </select>
                      </td>
                      <td className="px-6 py-4">
                        <select
                          value={task.assignee || ''}
                          onChange={(e) => {
                            e.stopPropagation();
                            if (canAssignTasks) {
                              updateTaskProperty(task._id, 'assignee', e.target.value || null);
                            }
                          }}
                          onClick={(e) => e.stopPropagation()}
                          className="text-xs px-2 py-1 rounded bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-300 border border-gray-300 dark:border-gray-600"
                          disabled={!canAssignTasks}
                        >
                          <option value="">Unassigned</option>
                          {members.map((member) => {
                            const userId = typeof member.user === 'string' ? member.user : member.user._id;
                            const userName = typeof member.user === 'string' ? member.user : member.user.name;
                            return (
                              <option key={userId} value={userId}>
                                {userName}
                              </option>
                            );
                          })}
                        </select>
                      </td>
                      <td className="px-6 py-4">
                        <input
                          type="date"
                          value={task.dueDate ? new Date(task.dueDate).toISOString().split('T')[0] : ''}
                          onChange={(e) => {
                            e.stopPropagation();
                            updateTaskProperty(task._id, 'dueDate', e.target.value || null);
                          }}
                          onClick={(e) => e.stopPropagation()}
                          className="text-xs px-2 py-1 rounded bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-300 border border-gray-300 dark:border-gray-600"
                        />
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-500 dark:text-gray-400">
                        {new Date(task.createdAt).toLocaleDateString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Board Settings Modal */}
      {showBoardSettings && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-2xl max-w-2xl w-full">
            <div className="flex justify-between items-center p-6 border-b border-gray-200 dark:border-gray-700">
              <h2 className="text-xl font-bold text-gray-900 dark:text-white">Board Settings</h2>
              <button
                onClick={() => setShowBoardSettings(false)}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <div className="p-6 space-y-4">
              <p className="text-sm text-gray-600 dark:text-gray-400">Customize your board columns</p>

              {columns.map((column, index) => (
                <div key={column.id} className="flex items-center gap-3 p-3 bg-gray-50 dark:bg-gray-750 rounded-lg">
                  <input
                    type="text"
                    value={column.icon}
                    onChange={(e) => {
                      const newColumns = [...columns];
                      newColumns[index].icon = e.target.value;
                      setColumns(newColumns);
                    }}
                    className="w-12 px-2 py-1 text-center bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded"
                    placeholder="○"
                  />
                  <input
                    type="text"
                    value={column.title}
                    onChange={(e) => {
                      const newColumns = [...columns];
                      newColumns[index].title = e.target.value;
                      setColumns(newColumns);
                    }}
                    className="flex-1 px-3 py-2 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded text-gray-900 dark:text-white"
                    placeholder={`${column.id} name`}
                  />
                  <input
                    type="color"
                    value={column.color}
                    onChange={(e) => {
                      const newColumns = [...columns];
                      newColumns[index].color = e.target.value;
                      setColumns(newColumns);
                    }}
                    className="w-12 h-10 rounded cursor-pointer"
                  />
                </div>
              ))}

              <div className="flex justify-end gap-3 pt-4">
                <button
                  onClick={() => setShowBoardSettings(false)}
                  className="px-4 py-2 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  onClick={() => {
                    saveBoardConfig(columns);
                    setShowBoardSettings(false);
                  }}
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg"
                >
                  Save Changes
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Task Detail Modal */}
      {showTaskModal && selectedTask && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto">
            {/* Modal header */}
            <div className="flex justify-between items-start p-6 border-b border-gray-200 dark:border-gray-700">
              <div className="flex-1">
                {editingTaskId === selectedTask._id && editingField === 'title' ? (
                  <input
                    type="text"
                    value={editValue}
                    onChange={(e) => setEditValue(e.target.value)}
                    onBlur={() => saveEdit(selectedTask)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') saveEdit(selectedTask);
                      if (e.key === 'Escape') cancelEdit();
                    }}
                    autoFocus
                    className="text-2xl font-bold w-full px-2 py-1 border border-indigo-500 rounded focus:outline-none bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                  />
                ) : (
                  <h2
                    onClick={() => startEdit(selectedTask._id, 'title', selectedTask.title)}
                    className="text-2xl font-bold text-gray-900 dark:text-white hover:bg-gray-100 dark:hover:bg-gray-700 rounded px-2 py-1 -mx-2 -my-1 cursor-text"
                  >
                    {selectedTask.title}
                  </h2>
                )}
              </div>
              <button
                onClick={closeTaskModal}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 ml-4"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {/* Modal content */}
            <div className="p-6 space-y-6">
              {/* Properties grid */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Status
                  </label>
                  <select
                    value={selectedTask.status}
                    onChange={(e) => updateTaskProperty(selectedTask._id, 'status', e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 border-0"
                  >
                    <option value="todo">To Do</option>
                    <option value="inProgress">In Progress</option>
                    <option value="done">Done</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Priority
                  </label>
                  <select
                    value={selectedTask.priority}
                    onChange={(e) => updateTaskProperty(selectedTask._id, 'priority', e.target.value)}
                    className={`w-full px-3 py-2 rounded-lg border-0 ${priorityColors[selectedTask.priority]}`}
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Assignee
                  </label>
                  <select
                    value={selectedTask.assignee || ''}
                    onChange={(e) => {
                      if (canAssignTasks) {
                        updateTaskProperty(selectedTask._id, 'assignee', e.target.value || null);
                      }
                    }}
                    className="w-full px-3 py-2 rounded-lg bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 border-0"
                    disabled={!canAssignTasks}
                  >
                    <option value="">Unassigned</option>
                    {members.map((member) => {
                      const userId = typeof member.user === 'string' ? member.user : member.user._id;
                      const userName = typeof member.user === 'string' ? member.user : member.user.name;
                      return (
                        <option key={userId} value={userId}>
                          {userName}
                        </option>
                      );
                    })}
                  </select>
                  {!canAssignTasks && (
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                      Only system admins and project managers can assign tasks
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Due Date
                  </label>
                  <input
                    type="date"
                    value={selectedTask.dueDate ? new Date(selectedTask.dueDate).toISOString().split('T')[0] : ''}
                    onChange={(e) => updateTaskProperty(selectedTask._id, 'dueDate', e.target.value || null)}
                    className="w-full px-3 py-2 rounded-lg bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 border-0"
                  />
                </div>
              </div>

              {/* Description */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Description
                </label>
                {editingTaskId === selectedTask._id && editingField === 'description' ? (
                  <textarea
                    value={editValue}
                    onChange={(e) => setEditValue(e.target.value)}
                    onBlur={() => saveEdit(selectedTask)}
                    onKeyDown={(e) => {
                      if (e.key === 'Escape') cancelEdit();
                    }}
                    autoFocus
                    rows={6}
                    className="w-full px-3 py-2 border border-indigo-500 rounded-lg focus:outline-none bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                  />
                ) : (
                  <div
                    onClick={() => startEdit(selectedTask._id, 'description', selectedTask.description || '')}
                    className="min-h-[120px] px-3 py-2 bg-gray-50 dark:bg-gray-750 rounded-lg text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 cursor-text"
                  >
                    {selectedTask.description || 'Click to add description...'}
                  </div>
                )}
              </div>

              {/* Metadata */}
              <div className="flex gap-4 text-sm text-gray-500 dark:text-gray-400 pt-4 border-t border-gray-200 dark:border-gray-700">
                <div>
                  Created: {new Date(selectedTask.createdAt).toLocaleString()}
                </div>
                <div>
                  Updated: {new Date(selectedTask.updatedAt).toLocaleString()}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default NotionBoard;