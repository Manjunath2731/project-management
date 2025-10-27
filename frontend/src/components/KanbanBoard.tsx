import React, { useState, useEffect } from 'react';
import type { Project, Task } from '../services/api';
import { useTasks } from '../hooks/useTasks';
import { useAI } from '../hooks/useAI';
import { useAppSelector, useAppDispatch } from '../hooks/useAppSelector';
import { taskApi } from '../services/apiService';
import { useOrganizationMembers } from '../hooks/useOrganizationMembers';
import type { ITask as ExtendedTask } from '../types';
import KanbanBoardSectionManager from './KanbanBoardSectionManager';
import { kanbanBoardSectionApi } from '../services/kanbanBoardSectionService';
import { generateTaskDescription, clearGeneratedDescription } from '../store/taskSlice';
import TaskModal from './TaskModal';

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
  const dispatch = useAppDispatch();
  const { tasks, loading, error, createTask, moveTask, updateTask, deleteTask, fetchTasks } = useTasks(project._id);
  const { members } = useOrganizationMembers(organizationId || '');
  const { loading: aiLoading, summarizeProjectTasks, answerTaskQuestion } = useAI();
  const [showTaskModal, setShowTaskModal] = useState(false);
  const [selectedTask, setSelectedTask] = useState<TaskWithDetails | null>(null);
  const [draggedTask, setDraggedTask] = useState<TaskWithDetails | null>(null);
  const [summary, setSummary] = useState<string | null>(null);
  const [showSummary, setShowSummary] = useState(false);
  const [question, setQuestion] = useState('');
  const [selectedTaskForQuestion, setSelectedTaskForQuestion] = useState<TaskWithDetails | null>(null);
  const [answer, setAnswer] = useState<string | null>(null);
  // Add state for multi-select mode
  const [isSelectMode, setIsSelectMode] = useState(false);
  const [selectedTaskIds, setSelectedTaskIds] = useState<Set<string>>(new Set());
  // Add state for view mode
  const [viewMode, setViewMode] = useState<'board' | 'list' | 'table'>('board');
  // Add state for AI chat panel
  const [showAIChat, setShowAIChat] = useState(false);
  const [aiInput, setAiInput] = useState('');
  const [aiResponse, setAiResponse] = useState<string | null>(null);
  const [currentTask, setCurrentTask] = useState<TaskWithDetails | null>(null);
  const [sections, setSections] = useState<any[]>([]);
  const [sectionsLoading, setSectionsLoading] = useState(true);
  const [selectedSectionForNewTask, setSelectedSectionForNewTask] = useState<string>(''); // Track which section to create task in
  const [selectedSectionForStats, setSelectedSectionForStats] = useState<string | null>(null); // Track which section is selected for stats
  
  // Modal handlers
  const handleOpenTaskModal = (task?: TaskWithDetails, sectionId?: string) => {
    // Don't open modal if in select mode
    if (isSelectMode) return;
    
    if (task) {
      setSelectedTask(task);
    } else {
      setSelectedTask(null);
      setSelectedSectionForNewTask(sectionId || '');
    }
    setShowTaskModal(true);
  };

  const handleCloseTaskModal = () => {
    setShowTaskModal(false);
    setSelectedTask(null);
    setSelectedSectionForNewTask('');
  };

  const handleSaveTask = async (taskData: any) => {
    try {
      if (selectedTask) {
        // Update existing task
        await updateTask(selectedTask._id, taskData);
      } else {
        // Create new task
        await createTask({
          ...taskData,
          projectId: project._id
        });
      }
      handleCloseTaskModal();
    } catch (err) {
      console.error('Failed to save task', err);
      alert('Failed to save task. Please try again.');
    }
  };

  const handleDeleteTask = async (taskId: string) => {
    try {
      await deleteTask(taskId);
      handleCloseTaskModal();
    } catch (err) {
      console.error('Failed to delete task', err);
      alert('Failed to delete task. Please try again.');
    }
  };

  // Multi-select handlers
  const toggleSelectMode = () => {
    setIsSelectMode(!isSelectMode);
    if (isSelectMode) {
      // Clear selections when exiting select mode
      setSelectedTaskIds(new Set());
    }
  };

  const toggleTaskSelection = (taskId: string) => {
    const newSelected = new Set(selectedTaskIds);
    if (newSelected.has(taskId)) {
      newSelected.delete(taskId);
    } else {
      newSelected.add(taskId);
    }
    setSelectedTaskIds(newSelected);
  };

  const handleSummarizeSelected = async () => {
    if (selectedTaskIds.size === 0) {
      alert('Please select at least one task to summarize');
      return;
    }

    try {
      const selectedTasks = tasks.filter(task => selectedTaskIds.has(task._id));
      
      // Create a detailed task list for AI
      const taskList = selectedTasks.map((task: any) => {
        const assigneeName = task.assignee ? getMemberName(task.assignee) : 'Unassigned';
        const priority = task.priority || 'medium';
        return `  • **${task.title}**
    - Description: ${task.description || 'No description'}
    - Status: ${task.status}
    - Priority: ${priority.charAt(0).toUpperCase() + priority.slice(1)}
    - Assigned to: ${assigneeName}
    - Due Date: ${task.dueDate ? new Date(task.dueDate).toLocaleDateString() : 'Not set'}`;
      }).join('\n\n');

      const summaryPrompt = `**Selected Tasks Summary** (${selectedTasks.length} task${selectedTasks.length !== 1 ? 's' : ''})

${taskList}

---

Please provide:
1. Overall progress assessment
2. Key priorities and dependencies
3. Potential blockers or risks
4. Recommended next actions`;
      
      // Get AI summary
      const summaryText = await summarizeProjectTasks(project._id);
      
      setSummary(`${summaryPrompt}\n\n**AI Analysis:**\n${summaryText}`);
      setShowSummary(true);
      setAnswer(null);
      
      // Exit select mode after summarizing
      setIsSelectMode(false);
      setSelectedTaskIds(new Set());
    } catch (err) {
      console.error('Failed to summarize selected tasks', err);
      setSummary('Failed to generate summary. Please try again.');
      setShowSummary(true);
    }
  };

  // Refresh sections from database
  const refreshSections = async () => {
    if (organizationId) {
      try {
        setSectionsLoading(true);
        const fetchedSections = await kanbanBoardSectionApi.getKanbanBoardSections(organizationId);
        // Normalize sections: ensure each has both id and _id properties
        const normalizedSections = fetchedSections.map(section => ({
          ...section,
          id: section.title // Use section title as id for task status matching
        }));
        setSections(normalizedSections);
      } catch (sectionError: any) {
        console.error('Failed to fetch sections:', sectionError);
        // Fallback to default sections if fetch fails
        setSections([
          { _id: 'todo', id: 'To Do', title: 'To Do', color: 'gray', order: 0 },
          { _id: 'inProgress', id: 'In Progress', title: 'In Progress', color: 'blue', order: 1 },
          { _id: 'done', id: 'Done', title: 'Done', color: 'green', order: 2 }
        ]);
      } finally {
        setSectionsLoading(false);
      }
    }
  };

  const [showSectionManager, setShowSectionManager] = useState(false);

  console.log("userRole", userRole);

  // Check if user can assign tasks (system admin or project manager)
  const canAssignTasks = userRole === 'systemAdmin' || userRole === 'projectManager';

  // Fetch sections from database
  useEffect(() => {
    const fetchSections = async () => {
      if (organizationId) {
        try {
          setSectionsLoading(true);
          const fetchedSections = await kanbanBoardSectionApi.getKanbanBoardSections(organizationId);
          // Normalize sections: ensure each has both id and _id properties
          const normalizedSections = fetchedSections.map(section => ({
            ...section,
            id: section.title // Use section title as id for task status matching
          }));
          setSections(normalizedSections);
        } catch (sectionError: any) {
          console.error('Failed to fetch sections:', sectionError);
          // Fallback to default sections if fetch fails
          setSections([
            { _id: 'todo', id: 'To Do', title: 'To Do', color: 'gray', order: 0 },
            { _id: 'inProgress', id: 'In Progress', title: 'In Progress', color: 'blue', order: 1 },
            { _id: 'done', id: 'Done', title: 'Done', color: 'green', order: 2 }
          ]);
        } finally {
          setSectionsLoading(false);
        }
      }
    };

    fetchSections();
  }, [organizationId]);

  // Check if user can move tasks (assigned member or those with assignment permissions)
  const canMoveTask = (task: TaskWithDetails) => {
    // System admins and project managers can always move tasks
    if (canAssignTasks) return true;
    
    // Assigned members can move their own tasks
    return task.assignee === user?._id;
  };

  const columns = sectionsLoading
    ? [
      { id: 'todo', title: 'To Do', color: 'gray', count: 0 },
      { id: 'inProgress', title: 'In Progress', color: 'blue', count: 0 },
      { id: 'done', title: 'Done', color: 'green', count: 0 }
    ]
    : sections.map(section => ({
      id: section.id || section._id,
      title: section.title,
      color: section.color,
      count: tasks.filter(t => t.status === (section.id || section._id)).length
    }));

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

  const handleDrop = async (e: React.DragEvent, status: string) => {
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
      let summaryText;
      
      if (selectedSectionForStats) {
        // Get tasks from the selected section
        const sectionTasks = tasks.filter(task => task.status === selectedSectionForStats);
        
        const sectionName = sections.find(s => s.id === selectedSectionForStats)?.title || selectedSectionForStats;
        
        if (sectionTasks.length === 0) {
          summaryText = `**Section: ${sectionName}**\n\nNo tasks found in this section.`;
        } else {
          // Get the full project summary first
          const fullSummary = await summarizeProjectTasks(project._id);
          
          // Create a focused summary for the section
          const taskList = sectionTasks.map((task: any) => {
            const assigneeName = task.assignee ? getMemberName(task.assignee) : 'Unassigned';
            const priority = task.priority || 'medium';
            return `  • **${task.title}**\n    - ${task.description || 'No description'}\n    - Priority: ${priority.charAt(0).toUpperCase() + priority.slice(1)}\n    - Assigned to: ${assigneeName}`;
          }).join('\n\n');
          
          summaryText = `**Section: ${sectionName}** (${sectionTasks.length} task${sectionTasks.length !== 1 ? 's' : ''})

${taskList}

---

**Project Overview:**
${fullSummary}`;
        }
      } else {
        // Regular project-wide summary
        summaryText = await summarizeProjectTasks(project._id);
      }
      
      setSummary(summaryText);
      setShowSummary(true);
      setAnswer(null);
    } catch (err) {
      console.error('Failed to summarize tasks', err);
      setSummary('Failed to generate summary. Please try again.');
      setShowSummary(true);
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
      // Refresh the kanban board to show updated assignment
      await fetchTasks();
    } catch (err) {
      console.error('Failed to assign task', err);
      alert('Failed to assign task. Please try again.');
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

  // Get color classes for status (using section colors dynamically)
  const getStatusColor = (status: string) => {
    const section = sections.find(s => s.id === status || s.title === status);
    if (section) {
      switch (section.color) {
        case 'gray': return 'bg-gray-100 text-gray-700';
        case 'blue': return 'bg-blue-100 text-blue-700';
        case 'green': return 'bg-green-100 text-green-700';
        case 'yellow': return 'bg-yellow-100 text-yellow-700';
        case 'red': return 'bg-red-100 text-red-700';
        case 'purple': return 'bg-purple-100 text-purple-700';
        case 'indigo': return 'bg-indigo-100 text-indigo-700';
        case 'pink': return 'bg-pink-100 text-pink-700';
        default: return 'bg-gray-100 text-gray-700';
      }
    }
    // Fallback for legacy statuses
    switch (status) {
      case 'todo': return 'bg-gray-100 text-gray-700';
      case 'inProgress': return 'bg-blue-100 text-blue-700';
      case 'done': return 'bg-green-100 text-green-700';
      default: return 'bg-gray-100 text-gray-700';
    }
  };

  // Get color class for column indicator dot
  const getColumnColorClass = (color: string) => {
    switch (color) {
      case 'gray': return 'bg-gray-500';
      case 'blue': return 'bg-blue-500';
      case 'green': return 'bg-green-500';
      case 'yellow': return 'bg-yellow-500';
      case 'red': return 'bg-red-500';
      case 'purple': return 'bg-purple-500';
      case 'indigo': return 'bg-indigo-500';
      case 'pink': return 'bg-pink-500';
      default: return 'bg-gray-500';
    }
  };

  // Get background gradient and glow effect for sections using actual database color
  const getSectionBackgroundStyle = (color: string) => {
    // Use the actual color from database with gradient (no shadow)
    return {
      background: `linear-gradient(135deg, ${color}15 0%, ${color}25 100%)`
    };
  };

  // Get border color using database color
  const getSectionBorderStyle = (color: string) => {
    return {
      borderColor: `${color}60`
    };
  };

  // Get glow effect for selected sections
  const getSectionSelectedGlowStyle = (color: string) => {
    return {
      background: `linear-gradient(135deg, ${color}20 0%, ${color}35 100%)`
    };
  };

  // Get header background when selected
  const getHeaderSelectedStyle = (color: string) => {
    return {
      background: `linear-gradient(90deg, ${color}30 0%, ${color}40 100%)`,
      borderColor: color
    };
  };

  // Format priority display text
  const formatPriority = (priority: 'low' | 'medium' | 'high' | undefined) => {
    if (!priority) return 'Medium';
    return priority.charAt(0).toUpperCase() + priority.slice(1);
  };

  // Get member name by ID or populated user object
  const getMemberName = (userId: string) => {
    const member = members.find(m => {
      if (typeof m.user === 'string') {
        return m.user === userId;
      }
      return m.user._id === userId;
    });

    if (!member) return userId;

    // If user is populated, return the name
    if (typeof member.user === 'object' && member.user.name) {
      return member.user.name;
    }

    // Otherwise return the user ID
    return typeof member.user === 'string' ? member.user : member.user._id;
  };

  // Get member object by ID
  const getMemberById = (userId: string) => {
    const member = members.find(m => {
      if (typeof m.user === 'string') {
        return m.user === userId;
      }
      return m.user._id === userId;
    });
    return member;
  };

  // Get member picture URL
  const getMemberPicture = (userId: string) => {
    const member = getMemberById(userId);
    if (!member) return null;

    if (typeof member.user === 'object' && member.user.picture) {
      return member.user.picture;
    }
    return null;
  };

  // Get member initials for avatar
  const getMemberInitials = (userId: string) => {
    const memberName = getMemberName(userId);
    const nameParts = memberName.split(' ');
    if (nameParts.length >= 2) {
      return (nameParts[0].charAt(0) + nameParts[1].charAt(0)).toUpperCase();
    }
    return memberName.charAt(0).toUpperCase();
  };

  // Open AI chat panel for a specific task
  const openAIChat = (task: TaskWithDetails) => {
    setCurrentTask(task);
    setAiInput('');
    setAiResponse(null);
    setShowAIChat(true);
  };

  // Close AI chat panel
  const closeAIChat = () => {
    setShowAIChat(false);
    setCurrentTask(null);
    setAiInput('');
    setAiResponse(null);
  };

  // Submit AI question
  const submitAIQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentTask || !aiInput.trim()) return;

    try {
      const answerText = await answerTaskQuestion(currentTask._id, aiInput);
      setAiResponse(answerText);
    } catch (err) {
      console.error('Failed to answer question', err);
      setAiResponse('Sorry, I encountered an error while processing your request.');
    }
  };

  // Render board view
  const renderBoardView = () => (
    <div className="flex gap-4 overflow-x-auto pb-4">
      {columns.map(column => (
        <div
          key={column.id}
          onDragOver={handleDragOver}
          onDrop={(e) => handleDrop(e, column.id)}
          className={`flex-shrink-0 w-80 transition-all duration-300 ${
            selectedSectionForStats === column.id ? 'transform scale-105' : ''
          }`}
        >
          <div 
            onClick={() => {
              // Toggle section selection for stats
              if (selectedSectionForStats === column.id) {
                setSelectedSectionForStats(null); // Deselect if already selected
              } else {
                setSelectedSectionForStats(column.id); // Select this section
              }
            }}
            style={selectedSectionForStats === column.id ? getHeaderSelectedStyle(column.color) : {}}
            className={`mb-3 p-3 rounded-xl cursor-pointer transition-all duration-300 ${
              selectedSectionForStats === column.id
                ? 'scale-[1.02] ring-2 ring-offset-2'
                : 'hover:scale-[1.01]'
            }`}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span 
                  style={{ backgroundColor: column.color }}
                  className="w-3 h-3 rounded-full shadow-lg"
                ></span>
                <h2 
                  style={selectedSectionForStats === column.id ? { color: column.color } : {}}
                  className={`text-sm font-medium transition-all duration-300 ${
                    selectedSectionForStats === column.id
                      ? 'font-bold text-base'
                      : 'text-gray-700 dark:text-gray-300'
                  }`}
                >{column.title}</h2>
                <span 
                  style={selectedSectionForStats === column.id ? {
                    background: `${column.color}30`,
                    color: column.color
                  } : {}}
                  className={`text-sm font-medium px-2 py-0.5 rounded-full transition-all duration-300 ${
                    selectedSectionForStats === column.id
                      ? 'shadow-md'
                      : 'text-gray-500 dark:text-gray-400 bg-white dark:bg-gray-800'
                  }`}
                >{column.count}</span>
              </div>
              {selectedSectionForStats === column.id && (
                <div 
                  style={{ color: column.color }}
                  className="flex items-center gap-1 animate-pulse"
                >
                  <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                  </svg>
                  <span className="text-xs font-bold">Selected</span>
                </div>
              )}
            </div>
          </div>
          
          <div 
            style={selectedSectionForStats === column.id 
              ? getSectionSelectedGlowStyle(column.color) 
              : getSectionBackgroundStyle(column.color)
            }
            className={`rounded-xl p-3 min-h-[500px] transition-all duration-500 ${
              selectedSectionForStats === column.id ? 'scale-[1.01]' : ''
            }`}
          >
            {getTasksByStatus(column.id).map(task => {
              const isSelected = selectedTaskIds.has(task._id);
              return (
              <div
                key={task._id}
                draggable={!isSelectMode && canMoveTask(task as TaskWithDetails)}
                onDragStart={(e) => handleDragStart(e, task as TaskWithDetails)}
                onClick={() => {
                  if (isSelectMode) {
                    toggleTaskSelection(task._id);
                  } else {
                    handleOpenTaskModal(task as TaskWithDetails);
                  }
                }}
                className={`bg-white dark:bg-gray-700 rounded-md p-3 mb-2 hover:shadow-md transition-all cursor-pointer border-2 group ${
                  !canMoveTask(task as TaskWithDetails) && !isSelectMode ? 'opacity-75' : ''
                } ${
                  isSelected ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-900/20' : 'border-gray-200 dark:border-gray-600'
                }`}
              >
                {/* Checkbox for select mode */}
                {isSelectMode && (
                  <div className="flex items-center mb-2">
                    <div className={`w-5 h-5 rounded border-2 flex items-center justify-center transition-all ${
                      isSelected 
                        ? 'bg-indigo-600 border-indigo-600' 
                        : 'border-gray-300 dark:border-gray-500 bg-white dark:bg-gray-700'
                    }`}>
                      {isSelected && (
                        <svg className="w-3 h-3 text-white" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                        </svg>
                      )}
                    </div>
                    <span className="ml-2 text-xs font-medium text-gray-600 dark:text-gray-400">
                      {isSelected ? 'Selected' : 'Click to select'}
                    </span>
                  </div>
                )}
                
                <div className="flex items-start gap-2 mb-2">
                  <svg className="w-4 h-4 text-gray-400 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                  <h3 className="text-sm text-gray-900 dark:text-white flex-1 leading-tight">{task.title}</h3>
                </div>
                
                <p className="text-xs text-gray-600 dark:text-gray-400 mb-2 ml-6 line-clamp-2">{task.description}</p>
                
                {(task as TaskWithDetails).assignee && (
                  <div className="flex items-center gap-1 mb-2 ml-6">
                    {getMemberPicture((task as TaskWithDetails).assignee!) ? (
                      <img
                        src={getMemberPicture((task as TaskWithDetails).assignee!)!}
                        alt={getMemberName((task as TaskWithDetails).assignee!)}
                        className="w-5 h-5 rounded-full object-cover"
                      />
                    ) : (
                      <div className="w-5 h-5 rounded-full bg-gradient-to-br from-indigo-400 to-purple-500 flex items-center justify-center text-xs font-medium text-white">
                        {getMemberInitials((task as TaskWithDetails).assignee!)}
                      </div>
                    )}
                    <span className="text-xs text-gray-600 dark:text-gray-400">
                      {getMemberName((task as TaskWithDetails).assignee!)}
                    </span>
                  </div>
                )}
                
                <div className="flex flex-wrap gap-1 mb-2 ml-6">
                  <span className={`text-xs px-2 py-0.5 rounded ${getPriorityColor((task as TaskWithDetails).priority || 'medium')}`}>
                    {formatPriority((task as TaskWithDetails).priority)}
                  </span>
                  <span className={`text-xs px-2 py-0.5 rounded ${getStatusColor(task.status)}`}>
                    {task.status}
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
                      onChange={(e) => {
                        e.stopPropagation();
                        handleAssignTask(task._id, e.target.value);
                      }}
                      onClick={(e) => e.stopPropagation()}
                      className="text-xs rounded border border-gray-300 dark:border-gray-600 focus:ring-1 focus:ring-indigo-500 bg-white dark:bg-gray-600 text-gray-800 dark:text-white min-w-[100px]"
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
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        openAIChat(task as TaskWithDetails);
                      }}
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
            );
            })}
            
            {canAssignTasks && (
              <button
                onClick={() => handleOpenTaskModal(undefined, column.id)}
                className="w-full text-left text-sm text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 py-2 px-3 rounded hover:bg-white dark:hover:bg-gray-700 flex items-center gap-2"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                </svg>
                New page
              </button>
            )}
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
            <tr 
              key={task._id} 
              className="hover:bg-gray-50 dark:hover:bg-gray-800 cursor-pointer"
              onClick={() => handleOpenTaskModal(task as TaskWithDetails)}
            >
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
                      {getMemberPicture((task as TaskWithDetails).assignee!) ? (
                        <img
                          src={getMemberPicture((task as TaskWithDetails).assignee!)!}
                          alt={getMemberName((task as TaskWithDetails).assignee!)}
                          className="flex-shrink-0 h-8 w-8 rounded-full object-cover"
                        />
                      ) : (
                        <div className="flex-shrink-0 h-8 w-8 rounded-full bg-gradient-to-br from-indigo-400 to-purple-500 flex items-center justify-center text-sm font-medium text-white">
                          {getMemberInitials((task as TaskWithDetails).assignee!)}
                        </div>
                      )}
                      <div className="ml-2 text-sm text-gray-900 dark:text-white">
                        {getMemberName((task as TaskWithDetails).assignee!)}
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
                  {task.status}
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
            <tr 
              key={task._id} 
              className="hover:bg-gray-50 dark:hover:bg-gray-800 cursor-pointer"
              onClick={() => handleOpenTaskModal(task as TaskWithDetails)}
            >
              <td className="px-4 py-2 whitespace-nowrap">
                <div className="text-sm font-medium text-gray-900 dark:text-white truncate max-w-xs">{task.title}</div>
                <div className="text-xs text-gray-500 dark:text-gray-400 truncate max-w-xs">{task.description}</div>
              </td>
              <td className="px-4 py-2 whitespace-nowrap">
                {(task as TaskWithDetails).assignee ? (
                  <div className="flex items-center">
                    {getMemberPicture((task as TaskWithDetails).assignee!) ? (
                      <img
                        src={getMemberPicture((task as TaskWithDetails).assignee!)!}
                        alt={getMemberName((task as TaskWithDetails).assignee!)}
                        className="flex-shrink-0 h-6 w-6 rounded-full object-cover"
                      />
                    ) : (
                      <div className="flex-shrink-0 h-6 w-6 rounded-full bg-gradient-to-br from-indigo-400 to-purple-500 flex items-center justify-center text-xs font-medium text-white">
                        {getMemberInitials((task as TaskWithDetails).assignee!)}
                      </div>
                    )}
                    <div className="ml-1 text-xs text-gray-900 dark:text-white truncate max-w-[80px]">
                      {getMemberName((task as TaskWithDetails).assignee!)}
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
                  {task.status}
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
            {/* Select Mode Controls */}
            {isSelectMode && (
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-purple-100 dark:bg-purple-900/40 border border-purple-300 dark:border-purple-700">
                <svg className="w-4 h-4 text-purple-600 dark:text-purple-400" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M6 2a2 2 0 00-2 2v12a2 2 0 002 2h8a2 2 0 002-2V7.414A2 2 0 0015.414 6L12 2.586A2 2 0 0010.586 2H6zm5 6a1 1 0 10-2 0v2H7a1 1 0 100 2h2v2a1 1 0 102 0v-2h2a1 1 0 100-2h-2V8z" clipRule="evenodd" />
                </svg>
                <span className="text-sm font-medium text-purple-700 dark:text-purple-300">
                  {selectedTaskIds.size} task{selectedTaskIds.size !== 1 ? 's' : ''} selected
                </span>
              </div>
            )}
            
            {isSelectMode && selectedTaskIds.size > 0 && (
              <button
                onClick={handleSummarizeSelected}
                disabled={aiLoading}
                className="px-3 py-1.5 text-sm bg-purple-600 hover:bg-purple-700 text-white rounded flex items-center gap-1 shadow-md transition-all duration-200 disabled:opacity-50"
              >
                {aiLoading ? (
                  <>
                    <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    <span>Summarizing...</span>
                  </>
                ) : (
                  <>
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
                    </svg>
                    <span>Summarize Selected</span>
                  </>
                )}
              </button>
            )}
            
            <button
              onClick={toggleSelectMode}
              className={`px-3 py-1.5 text-sm rounded flex items-center gap-1 transition-all duration-200 ${
                isSelectMode
                  ? 'bg-purple-600 hover:bg-purple-700 text-white shadow-md'
                  : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 border border-gray-300 dark:border-gray-600'
              }`}
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01" />
              </svg>
              <span>{isSelectMode ? 'Exit Select Mode' : 'Select Tasks'}</span>
            </button>
            
            {selectedSectionForStats && (
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-indigo-100 dark:bg-indigo-900/40 border border-indigo-300 dark:border-indigo-700">
                <svg className="w-4 h-4 text-indigo-600 dark:text-indigo-400" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                </svg>
                <span className="text-sm font-medium text-indigo-700 dark:text-indigo-300">
                  {sections.find(s => s.id === selectedSectionForStats)?.title || 'Section Selected'}
                </span>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedSectionForStats(null);
                  }}
                  className="ml-1 text-indigo-600 dark:text-indigo-400 hover:text-indigo-800 dark:hover:text-indigo-200"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            )}
            <button 
              onClick={handleSummarize}
              disabled={aiLoading}
              className={`px-3 py-1.5 text-sm rounded flex items-center gap-1 transition-all duration-200 ${
                selectedSectionForStats
                  ? 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-md'
                  : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800'
              }`}
            >
              {aiLoading ? (
                <>
                  <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  <span>Summarizing...</span>
                </>
              ) : (
                <>
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                  </svg>
                  <span>{selectedSectionForStats ? 'Section Stats' : 'Stats'}</span>
                </>
              )}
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
            {/* <button 
              onClick={() => setShowCreateForm(!showCreateForm)}
              className="px-4 py-1.5 text-sm text-white bg-blue-600 hover:bg-blue-700 rounded flex items-center gap-1"
            >
              <span>New</span>
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
            </button> */}
            {canAssignTasks && (
              <button
                onClick={() => setShowSectionManager(true)}
                className="px-3 py-1.5 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 rounded flex items-center gap-1 transition-colors duration-200"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
                <span>Manage Sections</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Permission Info Banner - Only show for non-privileged users */}
      {!canAssignTasks && (
        <div className="border-b border-gray-200 dark:border-gray-700 px-6 py-2 bg-blue-50 dark:bg-blue-900/20">
          <div className="flex items-center gap-2 text-sm text-blue-700 dark:text-blue-300">
            <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
            </svg>
            <span>You have view-only access. Only System Admins and Project Managers can create and manage tasks.</span>
          </div>
        </div>
      )}

      {/* Board */}
      <div className="p-6 relative">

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

        {/* Render the appropriate view based on viewMode */}
        {viewMode === 'board' && renderBoardView()}
        {viewMode === 'list' && renderListView()}
        {viewMode === 'table' && renderTableView()}
      </div>
      
      {/* AI Chat Panel - slides in from right within content area */}
      {showAIChat && (
        <div className={`fixed top-[150px] bottom-0 right-0 z-40 w-96 transform transition-transform duration-300 ease-in-out ${
          showAIChat ? 'translate-x-0' : 'translate-x-full'
        }`}>
          <div className="relative h-full">
            <div className="h-full flex flex-col bg-white dark:bg-gray-800 shadow-xl border-l border-gray-200 dark:border-gray-700">
              {/* Header */}
              <div className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-gray-700">
                <h2 className="text-lg font-medium text-gray-900 dark:text-white">
                  AI Assistant
                </h2>
                <button
                  onClick={closeAIChat}
                  className="text-gray-400 hover:text-gray-500 dark:text-gray-300 dark:hover:text-gray-200"
                >
                  <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>

              {/* Task info */}
              {currentTask && (
                <div className="px-4 py-3 bg-gray-50 dark:bg-gray-700 border-b border-gray-200 dark:border-gray-600">
                  <p className="text-sm font-medium text-gray-900 dark:text-white">
                    Task: {currentTask.title}
                  </p>
                  {currentTask.description && (
                    <p className="text-xs text-gray-500 dark:text-gray-300 mt-1 line-clamp-2">
                      {currentTask.description}
                    </p>
                  )}
                </div>
              )}

              {/* Chat messages */}
              <div className="flex-1 overflow-y-auto p-4 bg-gray-50 dark:bg-gray-900">
                {aiResponse ? (
                  <div className="space-y-4">
                    {/* User message */}
                    <div className="flex justify-end">
                      <div className="bg-indigo-600 text-white rounded-2xl rounded-tr-sm px-4 py-3 max-w-[85%] shadow-md">
                        <p className="text-sm leading-relaxed break-words">{aiInput}</p>
                      </div>
                    </div>

                    {/* AI response */}
                    <div className="flex justify-start">
                      <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-2xl rounded-tl-sm px-4 py-3 max-w-[85%] shadow-md">
                        <div className="flex items-start gap-2 mb-2">
                          <div className="flex-shrink-0 w-6 h-6 rounded-full bg-gradient-to-br from-green-400 to-green-600 flex items-center justify-center">
                            <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                            </svg>
                          </div>
                          <span className="text-xs font-semibold text-gray-600 dark:text-gray-400">AI Assistant</span>
                        </div>
                        <div className="prose prose-sm dark:prose-invert max-w-none">
                          <p className="text-sm leading-relaxed text-gray-800 dark:text-gray-200 whitespace-pre-wrap break-words m-0">
                            {aiResponse}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="h-full flex items-center justify-center">
                    <div className="text-center px-4">
                      <div className="mx-auto flex items-center justify-center h-16 w-16 rounded-full bg-gradient-to-br from-green-400 to-green-600 shadow-lg">
                        <svg className="h-8 w-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
                        </svg>
                      </div>
                      <h3 className="mt-4 text-base font-semibold text-gray-900 dark:text-white">AI Assistant Ready</h3>
                      <p className="mt-2 text-sm text-gray-600 dark:text-gray-400 max-w-xs mx-auto">
                        Ask me anything about this task. I can help you understand, summarize, or plan your work.
                      </p>
                    </div>
                  </div>
                )}
              </div>

              {/* Input area */}
              <div className="border-t border-gray-200 dark:border-gray-700 p-4">
                <form onSubmit={submitAIQuestion} className="flex">
                  <input
                    type="text"
                    value={aiInput}
                    onChange={(e) => setAiInput(e.target.value)}
                    placeholder="Ask about this task..."
                    className="flex-1 px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-l-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-gray-800 dark:text-white bg-white dark:bg-gray-700"
                    disabled={aiLoading}
                  />
                  <button
                    type="submit"
                    disabled={aiLoading || !aiInput.trim()}
                    className="bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 text-white px-4 py-2 rounded-r-lg transition duration-200 font-medium"
                  >
                    {aiLoading ? (
                      <svg className="animate-spin h-5 w-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </svg>
                    ) : (
                      <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 5l7 7-7 7M5 5l7 7-7 7" />
                      </svg>
                    )}
                  </button>
                </form>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Summary AI Panel - slides in from right within content area */}
      {showSummary && summary && (
        <div className={`fixed top-[150px] bottom-0 right-0 z-40 w-[450px] transform transition-transform duration-300 ease-in-out ${
          showSummary ? 'translate-x-0' : 'translate-x-full'
        }`}>
          <div className="relative h-full">
            <div className="h-full flex flex-col bg-white dark:bg-gray-800 shadow-xl border-l border-gray-200 dark:border-gray-700">
              {/* Header */}
              <div className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-gray-700 bg-gradient-to-r from-blue-600 to-indigo-600">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center">
                    <svg className="h-5 w-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                    </svg>
                  </div>
                  <h2 className="text-lg font-semibold text-white">
                    Project Statistics & AI Summary
                  </h2>
                </div>
                <button
                  onClick={() => setShowSummary(false)}
                  className="text-white/80 hover:text-white transition-colors"
                >
                  <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>

              {/* Stats Cards */}
              <div className="p-4 bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-gray-900 dark:to-gray-800 border-b border-gray-200 dark:border-gray-700">
                <div className="grid grid-cols-3 gap-3">
                  <div className="bg-white dark:bg-gray-700 rounded-lg p-3 shadow-sm border border-gray-100 dark:border-gray-600">
                    <div className="flex items-center gap-2 mb-1">
                      <div className="w-2 h-2 rounded-full bg-gray-500"></div>
                      <p className="text-xs font-medium text-gray-600 dark:text-gray-400">To Do</p>
                    </div>
                    <p className="text-2xl font-bold text-gray-900 dark:text-white">
                      {tasks.filter(t => t.status === 'todo').length}
                    </p>
                  </div>
                  <div className="bg-white dark:bg-gray-700 rounded-lg p-3 shadow-sm border border-gray-100 dark:border-gray-600">
                    <div className="flex items-center gap-2 mb-1">
                      <div className="w-2 h-2 rounded-full bg-blue-500"></div>
                      <p className="text-xs font-medium text-gray-600 dark:text-gray-400">In Progress</p>
                    </div>
                    <p className="text-2xl font-bold text-blue-600 dark:text-blue-400">
                      {tasks.filter(t => t.status === 'inProgress').length}
                    </p>
                  </div>
                  <div className="bg-white dark:bg-gray-700 rounded-lg p-3 shadow-sm border border-gray-100 dark:border-gray-600">
                    <div className="flex items-center gap-2 mb-1">
                      <div className="w-2 h-2 rounded-full bg-green-500"></div>
                      <p className="text-xs font-medium text-gray-600 dark:text-gray-400">Done</p>
                    </div>
                    <p className="text-2xl font-bold text-green-600 dark:text-green-400">
                      {tasks.filter(t => t.status === 'done').length}
                    </p>
                  </div>
                </div>
                <div className="mt-3 bg-white dark:bg-gray-700 rounded-lg p-3 shadow-sm border border-gray-100 dark:border-gray-600">
                  <p className="text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">Total Tasks</p>
                  <p className="text-3xl font-bold text-indigo-600 dark:text-indigo-400">{tasks.length}</p>
                </div>
              </div>

              {/* AI Summary Content */}
              <div className="flex-1 overflow-y-auto p-4 bg-gray-50 dark:bg-gray-900">
                <div className="mb-3 flex items-center gap-2">
                  <div className="flex-shrink-0 w-7 h-7 rounded-full bg-gradient-to-br from-blue-400 to-indigo-600 flex items-center justify-center">
                    <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                    </svg>
                  </div>
                  <span className="text-sm font-semibold text-gray-700 dark:text-gray-300">AI Analysis</span>
                </div>
                <div className="bg-white dark:bg-gray-800 rounded-2xl p-5 shadow-md border border-gray-200 dark:border-gray-700">
                  <div className="prose prose-sm dark:prose-invert max-w-none">
                    <p className="text-sm leading-relaxed text-gray-800 dark:text-gray-200 whitespace-pre-wrap break-words m-0">
                      {summary}
                    </p>
                  </div>
                </div>
              </div>

              {/* Footer */}
              <div className="border-t border-gray-200 dark:border-gray-700 p-4 bg-white dark:bg-gray-800">
                <button
                  onClick={() => setShowSummary(false)}
                  className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white px-4 py-2.5 rounded-lg transition duration-200 font-medium shadow-md hover:shadow-lg"
                >
                  Close Summary
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Section Manager Modal */}
      {showSectionManager && (
        <div className="fixed inset-0 z-50 overflow-y-auto">
          <div className="flex items-center justify-center min-h-screen pt-4 px-4 pb-20 text-center sm:block sm:p-0">
            <div className="fixed inset-0 transition-opacity" aria-hidden="true">
              <div className="absolute inset-0 bg-opacity-50 dark:bg-opacity-70" onClick={() => setShowSectionManager(false)}></div>
            </div>
            <span className="hidden sm:inline-block sm:align-middle sm:h-screen" aria-hidden="true">&#8203;</span>
            <div className="inline-block align-bottom bg-white dark:bg-gray-800 rounded-2xl text-left overflow-hidden shadow-2xl transform transition-all sm:my-8 sm:align-middle sm:max-w-4xl sm:w-full border border-gray-200 dark:border-gray-700 backdrop-blur-sm">
              <div className="bg-gradient-to-r from-indigo-500 to-purple-600 px-6 py-4">
                <div className="flex justify-between items-center">
                  <h3 className="text-xl font-bold text-white flex items-center gap-2">
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                    </svg>
                    Manage Kanban Board Sections
                  </h3>
                  <button
                    onClick={() => setShowSectionManager(false)}
                    className="text-white hover:text-gray-200 transition-colors duration-200"
                  >
                    <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>
              </div>
              <div className="bg-white dark:bg-gray-800 px-6 py-6 max-h-[80vh] overflow-y-auto">
                <KanbanBoardSectionManager organizationId={organizationId || ''} onSectionsUpdate={setSections} />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Task Modal */}
      <TaskModal
        isOpen={showTaskModal}
        onClose={handleCloseTaskModal}
        onSave={handleSaveTask}
        onDelete={handleDeleteTask}
        task={selectedTask}
        sections={sections}
        members={members}
        userRole={userRole as string}
        selectedSection={selectedSectionForNewTask}
      />
    </div>
  );
};

export default KanbanBoard;