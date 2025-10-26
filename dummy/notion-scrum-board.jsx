import React, { useState } from 'react';
import { Plus, MoreHorizontal, MessageSquare, ChevronDown } from 'lucide-react';

const NotionScrumBoard = () => {
  const [tasks, setTasks] = useState({
    'edge-case-in-progress': [
      {
        id: 1,
        title: 'Notifications Disappearing on Page Change',
        assignees: [
          { name: 'Aneesh M Bhat', initial: 'A' },
          { name: 'Nishanth A Shetty', initial: 'N' }
        ],
        status: 'Josh Final Review',
        tags: ['Dev Updated', 'Bug Fix', 'Text Only'],
        date: 'July 18, 2025',
        comments: 27,
        category: { name: 'Edge Case - In Progress', color: 'purple' }
      },
      {
        id: 2,
        title: 'Double text sent - not followup',
        assignees: [],
        status: '',
        tags: [],
        date: 'October 2, 2025',
        comments: 0,
        category: { name: 'Edge Case - In Progress', color: 'purple' }
      }
    ],
    'old-edge-cases': [
      {
        id: 3,
        title: 'Incorrect Automation Triggered Context / Examples',
        assignees: [
          { name: 'Morgan Kennedy', initial: 'M' },
          { name: 'Joshua Boyd', initial: 'J' },
          { name: 'Aneesh M Bhat', initial: 'A' }
        ],
        status: 'Josh Reviewed Today',
        tags: ['No Dev Update', 'Bug Fix', 'Text Only'],
        date: 'August 6, 2025',
        subDate: 'August 11, 2025',
        comments: 3,
        category: { name: 'Old Edge Cases', color: 'purple' }
      },
      {
        id: 4,
        title: 'Cancelled Bulk SMS Campaign Error',
        assignees: [
          { name: 'Morgan Kennedy', initial: 'M' },
          { name: 'Joshua Boyd', initial: 'J' },
          { name: 'Aneesh M Bhat', initial: 'A' }
        ],
        status: 'Josh Reviewed Today',
        tags: [],
        date: '',
        comments: 0,
        category: { name: 'Old Edge Cases', color: 'purple' }
      }
    ],
    'low-priority-feature': [
      {
        id: 5,
        title: 'Optimizations to Speed',
        assignees: [
          { name: 'Aneesh M Bhat', initial: 'A' }
        ],
        status: 'Josh Needs to Review',
        tags: ['No Dev Update', 'Text Only'],
        date: 'August 19, 2025',
        comments: 6,
        priority: { name: 'Low Priority - Feature', color: 'yellow' }
      },
      {
        id: 6,
        title: 'Facebook business_management permission',
        assignees: [
          { name: 'Aneesh M Bhat', initial: 'A' }
        ],
        status: 'Josh Reviewed Today',
        tags: ['No Dev Update', 'Bug Fix'],
        date: 'July 18, 2025',
        comments: 16,
        priority: { name: 'Low Priority - Feature', color: 'yellow' }
      }
    ],
    'low-priority-bug': [
      {
        id: 7,
        title: 'Missed Call Message Not Sending | Wutang Auto',
        assignees: [
          { name: 'Morgan Kennedy', initial: 'M' },
          { name: 'Joshua Boyd', initial: 'J' },
          { name: 'Aneesh M Bhat', initial: 'A' }
        ],
        status: 'Josh Needs to Review',
        tags: ['Bug Fix'],
        date: 'October 21, 2025',
        comments: 1,
        priority: { name: 'Low Priority - BUG', color: 'yellow' }
      },
      {
        id: 8,
        title: 'User Reassignment issue for admins in /users',
        assignees: [],
        status: 'Josh Needs to Review',
        tags: ['No Dev Update', 'Bug Fix'],
        date: 'October 15, 2025',
        comments: 1,
        priority: { name: 'Low Priority - BUG', color: 'yellow' }
      }
    ],
    'high-priority': [
      {
        id: 9,
        title: 'Implement altern Call / SMS Provi (TextGrid)',
        assignees: [
          { name: 'A Abin', initial: 'A' }
        ],
        status: 'Josh Reviewed Today',
        tags: ['No Dev Update', 'Improvement', 'Text Only'],
        version: 'v3.4.0',
        comments: 29,
        priority: { name: 'High Priority - Feature', color: 'red' }
      },
      {
        id: 10,
        title: 'Snapshots',
        assignees: [
          { name: 'Wes Bookland', initial: 'W' },
          { name: 'K Kiran Kumar V', initial: 'K' }
        ],
        status: 'Josh Reviewed Today',
        tags: ['No Dev Update', 'Feature'],
        version: 'v3.4.0',
        date: 'October 20, 2025',
        comments: 0,
        priority: { name: 'High Priority - Feature', color: 'red' }
      }
    ]
  });

  const [draggedTask, setDraggedTask] = useState(null);
  const [draggedFrom, setDraggedFrom] = useState(null);

  const columns = [
    { 
      id: 'edge-case-in-progress', 
      title: 'Edge Case - In Progress', 
      count: 2,
      color: 'purple',
      bgColor: 'bg-purple-50'
    },
    { 
      id: 'old-edge-cases', 
      title: 'Old Edge Cases', 
      count: 3,
      color: 'purple',
      bgColor: 'bg-gray-50'
    },
    { 
      id: 'low-priority-feature', 
      title: 'Low Priority - Feature', 
      count: 35,
      color: 'yellow',
      bgColor: 'bg-yellow-50'
    },
    { 
      id: 'low-priority-bug', 
      title: 'Low Priority - BUG', 
      count: 15,
      color: 'yellow',
      bgColor: 'bg-yellow-50'
    },
    { 
      id: 'high-priority', 
      title: 'High Priority - Feature', 
      count: 1,
      color: 'red',
      bgColor: 'bg-red-50'
    }
  ];

  const getColorClasses = (color) => {
    const colors = {
      purple: 'bg-purple-100 text-purple-700',
      yellow: 'bg-yellow-100 text-yellow-700',
      red: 'bg-red-100 text-red-700'
    };
    return colors[color] || 'bg-gray-100 text-gray-700';
  };

  const getTagColor = (tag) => {
    if (tag.includes('Review')) return 'bg-green-100 text-green-700';
    if (tag.includes('No Dev')) return 'bg-red-100 text-red-700';
    if (tag.includes('Bug')) return 'bg-red-100 text-red-700';
    if (tag.includes('Dev Updated')) return 'bg-green-100 text-green-700';
    if (tag.includes('Text Only')) return 'bg-blue-100 text-blue-700';
    if (tag.includes('Improvement')) return 'bg-orange-100 text-orange-700';
    if (tag.includes('Feature')) return 'bg-green-100 text-green-700';
    return 'bg-gray-100 text-gray-700';
  };

  const handleDragStart = (task, columnId) => {
    setDraggedTask(task);
    setDraggedFrom(columnId);
  };

  const handleDragOver = (e) => {
    e.preventDefault();
  };

  const handleDrop = (columnId) => {
    if (draggedTask && draggedFrom !== columnId) {
      setTasks(prev => {
        const newTasks = { ...prev };
        newTasks[draggedFrom] = newTasks[draggedFrom].filter(t => t.id !== draggedTask.id);
        newTasks[columnId] = [...newTasks[columnId], draggedTask];
        return newTasks;
      });
    }
    setDraggedTask(null);
    setDraggedFrom(null);
  };

  const TaskCard = ({ task, columnId }) => (
    <div
      draggable
      onDragStart={() => handleDragStart(task, columnId)}
      className="bg-white rounded-md p-3 mb-2 shadow-sm hover:shadow-md transition-all cursor-grab active:cursor-grabbing border border-gray-200 group"
    >
      <div className="flex items-start gap-2 mb-2">
        <svg className="w-4 h-4 text-gray-400 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
        </svg>
        <h3 className="text-sm text-gray-900 flex-1 leading-tight">{task.title}</h3>
      </div>
      
      {task.assignees && task.assignees.length > 0 && (
        <div className="flex items-center gap-1 mb-2 ml-6">
          {task.assignees.map((assignee, index) => (
            <div
              key={index}
              className="w-5 h-5 rounded-full bg-gray-300 flex items-center justify-center text-xs font-medium text-gray-700"
              title={assignee.name}
            >
              {assignee.initial}
            </div>
          ))}
          <span className="text-xs text-gray-600 ml-1">{task.assignees[0]?.name}</span>
        </div>
      )}
      
      {task.status && (
        <div className="ml-6 mb-2">
          <span className={`text-xs px-2 py-0.5 rounded ${getTagColor(task.status)}`}>
            {task.status}
          </span>
        </div>
      )}
      
      {task.tags && task.tags.length > 0 && (
        <div className="flex flex-wrap gap-1 mb-2 ml-6">
          {task.tags.map((tag, index) => (
            <span
              key={index}
              className={`text-xs px-2 py-0.5 rounded ${getTagColor(tag)}`}
            >
              {tag}
            </span>
          ))}
        </div>
      )}
      
      {task.date && (
        <div className="text-xs text-gray-600 mb-1 ml-6">{task.date}</div>
      )}
      
      {task.subDate && (
        <div className="text-xs text-gray-600 mb-1 ml-6">{task.subDate}</div>
      )}
      
      {task.version && (
        <div className="text-xs text-gray-600 mb-1 ml-6">{task.version}</div>
      )}
      
      <div className="flex items-center justify-between mt-2 ml-6">
        {(task.category || task.priority) && (
          <span className={`text-xs px-2 py-0.5 rounded ${getColorClasses((task.category || task.priority).color)}`}>
            ● {(task.category || task.priority).name}
          </span>
        )}
        
        {task.comments > 0 && (
          <div className="flex items-center text-gray-500">
            <MessageSquare className="w-3 h-3 mr-1" />
            <span className="text-xs">{task.comments}</span>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-white">
      {/* Header */}
      <div className="border-b border-gray-200 px-6 py-3">
        <div className="flex items-center justify-between">
          <h1 className="text-lg font-semibold text-gray-900">The Scrum Board</h1>
          <div className="flex items-center gap-2">
            <button className="px-3 py-1.5 text-sm text-gray-700 hover:bg-gray-100 rounded flex items-center gap-1">
              <span>Stats</span>
            </button>
            <button className="px-3 py-1.5 text-sm text-gray-700 hover:bg-gray-100 rounded flex items-center gap-1">
              <span>Board view</span>
            </button>
            <button className="px-3 py-1.5 text-sm text-gray-700 hover:bg-gray-100 rounded flex items-center gap-1">
              <span>List</span>
            </button>
            <button className="px-3 py-1.5 text-sm text-gray-700 hover:bg-gray-100 rounded flex items-center gap-1">
              <span>Table</span>
            </button>
            <button className="px-3 py-1.5 text-sm text-gray-700 hover:bg-gray-100 rounded flex items-center gap-1">
              <span>Form builder</span>
            </button>
            <button className="px-3 py-1.5 text-sm text-gray-700 hover:bg-gray-100 rounded flex items-center gap-1">
              <span>Feed</span>
            </button>
            <div className="border-l border-gray-300 h-6 mx-2"></div>
            <button className="px-4 py-1.5 text-sm text-white bg-blue-600 hover:bg-blue-700 rounded flex items-center gap-1">
              <span>New</span>
              <ChevronDown className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Board */}
      <div className="p-6">
        <div className="flex gap-4 overflow-x-auto pb-4">
          {columns.map(column => (
            <div
              key={column.id}
              onDragOver={handleDragOver}
              onDrop={() => handleDrop(column.id)}
              className="flex-shrink-0 w-80"
            >
              <div className="mb-3 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className={`w-2 h-2 rounded-full ${column.color === 'purple' ? 'bg-purple-500' : column.color === 'yellow' ? 'bg-yellow-500' : 'bg-red-500'}`}></span>
                  <h2 className="text-sm font-medium text-gray-700">{column.title}</h2>
                  <span className="text-sm text-gray-500">{column.count}</span>
                  <button className="text-gray-400 hover:text-gray-600">
                    <MoreHorizontal className="w-4 h-4" />
                  </button>
                  <button className="text-gray-400 hover:text-gray-600">
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              </div>
              
              <div className={`${column.bgColor} rounded-lg p-3 min-h-screen`}>
                {tasks[column.id].map(task => (
                  <TaskCard key={task.id} task={task} columnId={column.id} />
                ))}
                
                <button className="w-full text-left text-sm text-gray-500 hover:text-gray-700 py-2 px-3 rounded hover:bg-white flex items-center gap-2">
                  <Plus className="w-4 h-4" />
                  New page
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default NotionScrumBoard;