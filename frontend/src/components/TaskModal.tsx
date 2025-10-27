import React, { useState, useEffect } from 'react';
import { useAppSelector, useAppDispatch } from '../hooks/useAppSelector';
import { generateTaskDescription } from '../store/taskSlice';
import type { IOrganizationMember, MemberRole } from '../types';

interface TaskModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (taskData: any) => void;
  onDelete?: (taskId: string) => void;
  task?: any; // Existing task for edit/view mode
  sections: any[];
  members: IOrganizationMember[];
  userRole: string;
  selectedSection?: string;
}

const TaskModal: React.FC<TaskModalProps> = ({
  isOpen,
  onClose,
  onSave,
  onDelete,
  task,
  sections,
  members,
  userRole,
  selectedSection
}) => {
  const dispatch = useAppDispatch();
  const { generatingDescription } = useAppSelector((state: any) => state.tasks);
  
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState('');
  const [assignee, setAssignee] = useState('');
  const [priority, setPriority] = useState<'low' | 'medium' | 'high'>('medium');
  const [dueDate, setDueDate] = useState('');

  const isEditMode = !!task;
  const canEdit = userRole === 'systemAdmin' || userRole === 'projectManager';

  useEffect(() => {
    if (task) {
      // Edit/View mode - populate with existing task data
      setTitle(task.title || '');
      setDescription(task.description || '');
      setStatus(task.status || '');
      setAssignee(task.assignee || '');
      setPriority(task.priority || 'medium');
      setDueDate(task.dueDate ? new Date(task.dueDate).toISOString().split('T')[0] : '');
    } else {
      // Create mode - use selected section or first section
      const defaultStatus = selectedSection || (sections.length > 0 ? (sections[0].id || sections[0]._id) : 'To Do');
      setTitle('');
      setDescription('');
      setStatus(defaultStatus);
      setAssignee('');
      setPriority('medium');
      setDueDate('');
    }
  }, [task, selectedSection, sections]);

  const handleGenerateDescription = async () => {
    if (!title.trim()) {
      alert('Please enter a task title first');
      return;
    }

    try {
      const result = await dispatch(generateTaskDescription({ title })).unwrap();
      setDescription(result);
    } catch (err) {
      console.error('Failed to generate description', err);
      alert('Failed to generate description. Please try again.');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    const taskData = {
      title,
      description,
      status,
      assignee: assignee || undefined,
      priority,
      dueDate: dueDate || undefined
    };

    onSave(taskData);
  };

  const handleDelete = () => {
    if (task && onDelete && window.confirm('Are you sure you want to delete this task?')) {
      onDelete(task._id);
    }
  };

  if (!isOpen) return null;

  const getSectionColor = () => {
    const section = sections.find(s => s.id === status || s.title === status);
    return section?.color || '#6366f1';
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      <div className="flex items-center justify-center min-h-screen pt-4 px-4 pb-20 text-center sm:block sm:p-0">
        {/* Background overlay with blur */}
        <div 
          className="fixed inset-0 bg-opacity-50 dark:bg-opacity-50 backdrop-blur-xs transition-all duration-300" 
          onClick={onClose}
        ></div>

        <span className="hidden sm:inline-block sm:align-middle sm:h-screen" aria-hidden="true">&#8203;</span>

        {/* Modal panel - clear and sharp */}
        <div className="inline-block align-bottom bg-white dark:bg-gray-800 rounded-2xl text-left overflow-hidden shadow-2xl transform transition-all sm:my-8 sm:align-middle sm:max-w-2xl sm:w-full border border-gray-200 dark:border-gray-700 relative z-10">
          {/* Header */}
          <div className="bg-gradient-to-r from-indigo-500 to-purple-600 px-6 py-4">
            <div className="flex items-center justify-between">
              <h3 className="text-xl font-bold text-white flex items-center gap-2">
                {isEditMode ? (
                  <>
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                    </svg>
                    {canEdit ? 'Edit Task' : 'View Task'}
                  </>
                ) : (
                  <>
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                    </svg>
                    Create New Task
                  </>
                )}
              </h3>
              <button
                onClick={onClose}
                className="text-white hover:text-gray-200 transition-colors duration-200"
              >
                <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
          </div>

          {/* Content */}
          <form onSubmit={handleSubmit} className="p-6 space-y-5">
            {/* Section Badge */}
            {status && (() => {
              const sectionColor = getSectionColor();
              return (
                <div 
                  style={{
                    background: `${sectionColor}20`,
                    borderColor: `${sectionColor}60`
                  }}
                  className="flex items-center gap-2 px-3 py-2 rounded-lg border shadow-sm w-fit"
                >
                  <span 
                    style={{ backgroundColor: sectionColor }}
                    className="w-2 h-2 rounded-full"
                  ></span>
                  <span 
                    style={{ color: sectionColor }}
                    className="text-sm font-medium"
                  >
                    {status}
                  </span>
                </div>
              );
            })()}

            {/* Title */}
            <div>
              <label htmlFor="modal-title" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Task Title *
              </label>
              <input
                type="text"
                id="modal-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                disabled={isEditMode && !canEdit}
                className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-gray-800 dark:text-white bg-white dark:bg-gray-700 disabled:bg-gray-100 dark:disabled:bg-gray-900 disabled:cursor-not-allowed transition-all duration-200"
                required
                placeholder="Enter task title..."
              />
            </div>

            {/* Description with AI Generate */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <label htmlFor="modal-description" className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                  Description
                </label>
                {(!isEditMode || canEdit) && (
                  <button
                    type="button"
                    onClick={handleGenerateDescription}
                    disabled={!title.trim() || generatingDescription}
                    className="flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-white bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 rounded-lg transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed shadow-md hover:shadow-lg transform hover:-translate-y-0.5 disabled:transform-none"
                  >
                    {generatingDescription ? (
                      <>
                        <svg className="animate-spin h-3 w-3" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                        </svg>
                        <span>Generating...</span>
                      </>
                    ) : (
                      <>
                        <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                        </svg>
                        <span>Generate with AI</span>
                      </>
                    )}
                  </button>
                )}
              </div>
              <textarea
                id="modal-description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                disabled={isEditMode && !canEdit}
                placeholder="Enter description or use AI to generate one based on the task title..."
                className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-gray-800 dark:text-white bg-white dark:bg-gray-700 disabled:bg-gray-100 dark:disabled:bg-gray-900 disabled:cursor-not-allowed transition-all duration-200"
                rows={4}
              />
            </div>

            {/* Status, Assignee, Priority Grid */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Status */}
              <div>
                <label htmlFor="modal-status" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Status
                </label>
                <select
                  id="modal-status"
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                  disabled={isEditMode && !canEdit}
                  className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-gray-800 dark:text-white bg-white dark:bg-gray-700 disabled:bg-gray-100 dark:disabled:bg-gray-900 disabled:cursor-not-allowed transition-all duration-200"
                >
                  {sections.map((section) => (
                    <option key={section.id || section._id} value={section.id || section._id}>
                      {section.title}
                    </option>
                  ))}
                </select>
              </div>

              {/* Assignee */}
              <div>
                <label htmlFor="modal-assignee" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Assignee
                </label>
                <select
                  id="modal-assignee"
                  value={assignee}
                  onChange={(e) => setAssignee(e.target.value)}
                  disabled={isEditMode && !canEdit}
                  className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-gray-800 dark:text-white bg-white dark:bg-gray-700 disabled:bg-gray-100 dark:disabled:bg-gray-900 disabled:cursor-not-allowed transition-all duration-200"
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
              </div>

              {/* Priority */}
              <div>
                <label htmlFor="modal-priority" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Priority
                </label>
                <select
                  id="modal-priority"
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as 'low' | 'medium' | 'high')}
                  disabled={isEditMode && !canEdit}
                  className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-gray-800 dark:text-white bg-white dark:bg-gray-700 disabled:bg-gray-100 dark:disabled:bg-gray-900 disabled:cursor-not-allowed transition-all duration-200"
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                </select>
              </div>
            </div>

            {/* Due Date */}
            <div>
              <label htmlFor="modal-dueDate" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Due Date
              </label>
              <input
                type="date"
                id="modal-dueDate"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                disabled={isEditMode && !canEdit}
                className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-gray-800 dark:text-white bg-white dark:bg-gray-700 disabled:bg-gray-100 dark:disabled:bg-gray-900 disabled:cursor-not-allowed transition-all duration-200"
              />
            </div>

            {/* Footer Actions */}
            <div className="flex items-center justify-between pt-4 border-t border-gray-200 dark:border-gray-700">
              <div>
                {isEditMode && canEdit && onDelete && (
                  <button
                    type="button"
                    onClick={handleDelete}
                    className="flex items-center gap-2 px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg transition-colors duration-200 font-medium shadow-md hover:shadow-lg"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                    </svg>
                    Delete
                  </button>
                )}
              </div>
              
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-5 py-2 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors duration-200 font-medium"
                >
                  {isEditMode && !canEdit ? 'Close' : 'Cancel'}
                </button>
                {(!isEditMode || canEdit) && (
                  <button
                    type="submit"
                    className="px-5 py-2 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white rounded-lg transition duration-200 font-medium shadow-md hover:shadow-lg transform hover:-translate-y-0.5"
                  >
                    {isEditMode ? 'Save Changes' : 'Create Task'}
                  </button>
                )}
              </div>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default TaskModal;
