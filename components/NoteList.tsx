import React, { useMemo } from 'react';
import { Search, Trash2, Layers, Pin, RotateCcw, XCircle } from 'lucide-react';
import { Note } from '../types';
import { formatDistanceToNow } from 'date-fns';

interface NoteListProps {
  notes: Note[];
  selectedNoteId: string | null;
  onSelectNote: (id: string) => void;
  onDeleteNote: (id: string) => void;
  onRestoreNote?: (id: string) => void;
  onDeleteForever?: (id: string) => void;
  filterTitle: string;
  isTrashView?: boolean;
  searchTerm: string;
  onSearch: (term: string) => void;
}

// Helper to remove html tags for preview text
const stripHtml = (html: string) => {
   const tmp = document.createElement("DIV");
   tmp.innerHTML = html;
   return tmp.textContent || tmp.innerText || "";
};

// Helper to extract first image for thumbnail
const getPreviewImage = (content: string): string | null => {
  if (!content) return null;
  const match = content.match(/<img[^>]+src="([^">]+)"/);
  return match ? match[1] : null;
};

export const NoteList: React.FC<NoteListProps> = ({ 
  notes, 
  selectedNoteId, 
  onSelectNote, 
  onDeleteNote, 
  onRestoreNote,
  onDeleteForever,
  filterTitle,
  isTrashView = false,
  searchTerm,
  onSearch
}) => {
  const filteredNotes = useMemo(() => {
    let result = notes;
    
    // Filter
    if (searchTerm.trim()) {
      const lowerTerm = searchTerm.toLowerCase();
      result = result.filter(n => 
        (n.title && n.title.toLowerCase().includes(lowerTerm)) || 
        (n.content && stripHtml(n.content).toLowerCase().includes(lowerTerm)) ||
        (n.tags && n.tags.some(t => t.toLowerCase().includes(lowerTerm)))
      );
    }

    // Sort: Pinned first (unless trash), then updated date
    return result.sort((a, b) => {
      if (!isTrashView) {
        if (a.isPinned && !b.isPinned) return -1;
        if (!a.isPinned && b.isPinned) return 1;
      }
      return b.updatedAt - a.updatedAt;
    });
  }, [notes, searchTerm, isTrashView]);

  return (
    <div className="w-full md:w-80 lg:w-96 bg-white dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700 flex flex-col h-full flex-shrink-0 transition-colors duration-200 font-app">
      {/* Header */}
      <div className="p-4 border-b border-gray-100 dark:border-gray-700">
        <div className="flex items-center gap-2 mb-3">
          <h2 className={`text-lg font-semibold truncate flex-1 ${isTrashView ? 'text-red-500' : 'text-gray-800 dark:text-gray-100'}`}>
            {filterTitle}
          </h2>
          <span className="text-xs text-gray-400 font-medium bg-gray-100 dark:bg-gray-700 px-2 py-1 rounded-full">
            {notes.length}
          </span>
        </div>
        
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
          <input
            type="text"
            placeholder="Search notes & tags..."
            value={searchTerm}
            onChange={(e) => onSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-lg text-sm text-gray-800 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-t-primary/20 focus:border-t-primary transition-all placeholder-gray-400"
          />
        </div>
      </div>

      {/* Note List */}
      <div className="flex-1 overflow-y-auto">
        {filteredNotes.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-64 text-gray-400 dark:text-gray-500 px-6 text-center">
            {searchTerm ? (
              <>
                <Search size={48} className="mb-4 opacity-20" />
                <p className="text-sm">No notes match your search.</p>
              </>
            ) : (
              <>
                {isTrashView ? (
                  <Trash2 size={48} className="mb-4 opacity-20" />
                ) : (
                  <Layers size={48} className="mb-4 opacity-20" />
                )}
                <p className="text-sm">{isTrashView ? "Trash is empty." : "No notes here yet."}</p>
                {!isTrashView && <p className="text-xs mt-1">Create a note or select a different stack.</p>}
              </>
            )}
          </div>
        ) : (
          <ul>
            {filteredNotes.map(note => {
              const plainText = stripHtml(note.content);
              const imgSrc = getPreviewImage(note.content);
              const isSelected = selectedNoteId === note.id;
              
              return (
                <li key={note.id} className="group relative">
                  <button
                    onClick={() => onSelectNote(note.id)}
                    className={`w-full text-left p-4 border-b border-gray-50 dark:border-gray-700/50 hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors flex gap-3 ${
                      isSelected ? 'bg-t-primary-light dark:bg-gray-700 border-l-4 border-l-t-primary' : 'border-l-4 border-l-transparent'
                    }`}
                  >
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1 mb-1">
                        {note.isPinned && !isTrashView && (
                          <Pin size={12} className="text-orange-500 fill-orange-500 flex-shrink-0" />
                        )}
                        <h3 className={`font-medium truncate ${!note.title ? 'text-gray-400 italic' : 'text-gray-800 dark:text-gray-200'}`}>
                          {note.title || 'Untitled Note'}
                        </h3>
                      </div>
                      
                      <p className="text-xs text-gray-500 dark:text-gray-400 mb-2 truncate font-normal">
                        {plainText ? plainText.slice(0, 100) : 'No additional text'}
                      </p>

                      {/* Tags Preview */}
                      {note.tags && note.tags.length > 0 && (
                        <div className="flex items-center gap-1.5 mb-2 overflow-hidden">
                           {note.tags.slice(0, 3).map(tag => (
                             <span key={tag} className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] bg-slate-100 dark:bg-slate-700 text-slate-500 dark:text-slate-300">
                               # {tag}
                             </span>
                           ))}
                           {note.tags.length > 3 && (
                             <span className="text-[10px] text-gray-400">+{note.tags.length - 3}</span>
                           )}
                        </div>
                      )}

                      <div className="flex items-center justify-between mt-1">
                        <p className="text-[10px] text-gray-400 uppercase tracking-wider font-medium">
                          {formatDistanceToNow(note.updatedAt, { addSuffix: true })}
                        </p>
                      </div>
                    </div>
                    
                    {imgSrc && (
                      <div className="w-16 h-16 flex-shrink-0 bg-gray-100 dark:bg-gray-700 rounded-md overflow-hidden border border-gray-100 dark:border-gray-700">
                        <img 
                          src={imgSrc} 
                          alt="Thumbnail" 
                          className="w-full h-full object-cover" 
                        />
                      </div>
                    )}
                  </button>
                  
                  {isTrashView ? (
                     <div className="absolute right-2 top-2 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            onRestoreNote?.(note.id);
                          }}
                          className="p-2 text-gray-400 hover:text-green-500 bg-white/80 dark:bg-gray-800/80 rounded-full shadow-sm"
                          title="Restore note"
                        >
                          <RotateCcw size={16} />
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            if(confirm('Delete forever? This cannot be undone.')) {
                              onDeleteForever?.(note.id);
                            }
                          }}
                          className="p-2 text-gray-400 hover:text-red-500 bg-white/80 dark:bg-gray-800/80 rounded-full shadow-sm"
                          title="Delete Forever"
                        >
                          <XCircle size={16} />
                        </button>
                     </div>
                  ) : (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        // Soft delete
                        onDeleteNote(note.id);
                      }}
                      className="absolute right-2 top-2 p-2 text-gray-400 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity"
                      title="Move to Trash"
                    >
                      <Trash2 size={16} />
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
};