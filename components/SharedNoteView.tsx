import React from 'react';
import { SharedNotePayload } from '../types';
import { Download, AlertCircle, Notebook, ArrowLeft } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';

interface SharedNoteViewProps {
  payload: SharedNotePayload;
  onImport: () => void;
  onCancel: () => void;
}

export const SharedNoteView: React.FC<SharedNoteViewProps> = ({ payload, onImport, onCancel }) => {
  return (
    <div className="h-screen w-screen bg-gray-50 dark:bg-gray-900 flex flex-col font-app transition-colors duration-200">
      
      {/* Header */}
      <div className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 p-4 shadow-sm flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="bg-t-primary p-2 rounded-lg">
             <Notebook size={20} className="text-white" />
          </div>
          <div>
            <h1 className="font-bold text-gray-800 dark:text-white text-lg leading-none">EdgeNote</h1>
            <span className="text-xs text-t-primary dark:text-gray-400">Shared Note</span>
          </div>
        </div>

        <div className="flex items-center gap-2">
           <button 
             onClick={onCancel} 
             className="px-4 py-2 text-sm text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors flex items-center gap-2"
           >
             <ArrowLeft size={16} />
             Back to App
           </button>
           <button 
             onClick={onImport} 
             className="px-4 py-2 text-sm bg-t-primary text-white hover:bg-t-primary-hover rounded-lg transition-colors shadow-md flex items-center gap-2"
           >
             <Download size={16} />
             Import Copy
           </button>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-4 md:p-8">
        <div className="max-w-4xl mx-auto bg-white dark:bg-gray-800 rounded-2xl shadow-xl border border-gray-100 dark:border-gray-700 overflow-hidden min-h-[600px] flex flex-col">
          
          {/* Note Metadata */}
          <div className="p-8 pb-4 border-b border-gray-50 dark:border-gray-700/50">
             <div className="flex items-center gap-2 mb-4">
               <span className="bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-300 px-2 py-0.5 rounded-full text-xs font-medium border border-blue-200 dark:border-blue-800/50">
                 Read Only
               </span>
               <span className="text-xs text-gray-400">
                 Shared {formatDistanceToNow(payload.date, { addSuffix: true })}
               </span>
             </div>
             
             <h1 className="text-4xl font-bold text-gray-900 dark:text-white mb-4">
               {payload.title || 'Untitled Note'}
             </h1>

             {payload.tags && payload.tags.length > 0 && (
               <div className="flex gap-2">
                 {payload.tags.map(tag => (
                   <span key={tag} className="text-xs bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 px-2 py-1 rounded-full">
                     #{tag}
                   </span>
                 ))}
               </div>
             )}
          </div>

          {/* Note Body */}
          <div 
            className="p-8 prose prose-slate dark:prose-invert prose-lg max-w-none flex-1"
            dangerouslySetInnerHTML={{ __html: payload.content }}
          />

        </div>
        
        <div className="max-w-4xl mx-auto mt-6 text-center">
           <p className="text-sm text-gray-400 flex items-center justify-center gap-2">
             <AlertCircle size={14} />
             This is a shared preview. Import the note to edit it in your library.
           </p>
        </div>
      </div>
    </div>
  );
};