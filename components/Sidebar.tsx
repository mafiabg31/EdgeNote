import React, { useState, useRef } from 'react';
import { Notebook, Sparkles, Plus, Layers, FolderPlus, ChevronRight, ChevronDown, Trash2, FileText, Download, Upload, Moon, Sun, Library, Search, Palette, LogOut } from 'lucide-react';
import { ViewMode, Stack, Note, Theme } from '../types';

interface SidebarProps {
  currentView: ViewMode;
  onChangeView: (view: ViewMode) => void;
  onCreateNote: () => void;
  
  stacks: Stack[];
  notes: Note[];
  selectedStackId: string | null;
  onSelectStack: (id: string | null) => void;
  onCreateStack: (name: string) => void;
  onDeleteStack: (id: string) => void;
  onSelectNote: (id: string) => void;
  
  onExport: () => void;
  onImport: (file: File) => void;
  
  darkMode: boolean;
  toggleDarkMode: () => void;
  theme: Theme;
  setTheme: (theme: Theme) => void;
  
  searchTerm: string;
  onSearch: (term: string) => void;
  
  username?: string;
  onLogout?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ 
  currentView, 
  onChangeView, 
  onCreateNote,
  stacks,
  notes,
  selectedStackId,
  onSelectStack,
  onCreateStack,
  onDeleteStack,
  onSelectNote,
  onExport,
  onImport,
  darkMode,
  toggleDarkMode,
  theme,
  setTheme,
  searchTerm,
  onSearch,
  username,
  onLogout
}) => {
  const [expandedStacks, setExpandedStacks] = useState<Set<string>>(new Set());
  const [isCreatingStack, setIsCreatingStack] = useState(false);
  const [newStackName, setNewStackName] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const trashCount = notes.filter(n => n.isDeleted).length;

  const toggleStack = (stackId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const newExpanded = new Set(expandedStacks);
    if (newExpanded.has(stackId)) {
      newExpanded.delete(stackId);
    } else {
      newExpanded.add(stackId);
    }
    setExpandedStacks(newExpanded);
  };

  const handleCreateStackSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (newStackName.trim()) {
      onCreateStack(newStackName.trim());
      setNewStackName('');
      setIsCreatingStack(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      onImport(e.target.files[0]);
      if (fileInputRef.current) {
         fileInputRef.current.value = '';
      }
    }
  };

  // Group notes by stack for the tree view (only non-deleted)
  const getNotesForStack = (stackId: string) => {
    return notes.filter(n => n.stackId === stackId && !n.isDeleted);
  };

  return (
    <div className="w-20 md:w-64 bg-t-sidebar text-white flex flex-col h-full flex-shrink-0 transition-all duration-300 border-r border-t-sidebar-border font-app">
      {/* Header */}
      <div className="p-4 md:p-6 flex items-center justify-center md:justify-start gap-3 border-b border-t-sidebar-border flex-shrink-0">
        <div className="w-8 h-8 bg-t-primary rounded-lg flex items-center justify-center flex-shrink-0 shadow-lg shadow-black/20">
          <Notebook size={20} className="text-white" />
        </div>
        <div className="hidden md:flex flex-col min-w-0">
           <h1 className="text-xl font-bold tracking-tight text-white leading-none mb-1">EdgeNote</h1>
           {username && <span className="text-xs text-t-sidebar-text truncate">@{username}</span>}
        </div>
      </div>

      {/* Main Content Area - Scrollable */}
      <div className="flex-1 overflow-y-auto px-4 py-4 scrollbar-thin scrollbar-thumb-slate-700 scrollbar-track-transparent flex flex-col">
        
        {/* Primary Actions */}
        <button
          onClick={onCreateNote}
          className="w-full bg-t-primary hover:bg-t-primary-hover text-white rounded-full py-3 px-2 md:px-4 flex items-center justify-center gap-2 shadow-lg transition-all active:scale-95 mb-4 group flex-shrink-0"
        >
          <Plus size={24} className="group-hover:rotate-90 transition-transform" />
          <span className="hidden md:inline font-medium">New Note</span>
        </button>

        {/* Global Search Bar (Sidebar) */}
        <div className="mb-6 px-1 hidden md:block">
            <div className="relative group">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-t-sidebar-text group-focus-within:text-t-sidebar-active-text transition-colors" size={16} />
                <input 
                    type="text" 
                    placeholder="Search notes..." 
                    value={searchTerm}
                    onChange={(e) => onSearch(e.target.value)}
                    className="w-full bg-t-sidebar-active-bg text-t-sidebar-text-hover placeholder-t-sidebar-text rounded-lg pl-10 pr-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-t-sidebar-active-text border border-t-sidebar-border transition-all"
                />
            </div>
        </div>

        {/* Navigation Links */}
        <nav className="flex flex-col gap-1 mb-8 flex-shrink-0">
          <button
            onClick={() => {
              onChangeView(ViewMode.NOTES);
              onSelectStack(null);
            }}
            className={`flex items-center gap-3 p-2.5 rounded-lg transition-colors text-sm font-medium ${
              currentView === ViewMode.NOTES && selectedStackId === null
                ? 'bg-t-sidebar-active-bg text-t-sidebar-active-text'
                : 'text-t-sidebar-text hover:bg-t-sidebar-active-bg/50 hover:text-t-sidebar-text-hover'
            }`}
          >
            <Library size={18} />
            <span className="hidden md:inline">All Notes</span>
          </button>

          <button
            onClick={() => onChangeView(ViewMode.AI_SEARCH)}
            className={`flex items-center gap-3 p-2.5 rounded-lg transition-colors text-sm font-medium ${
              currentView === ViewMode.AI_SEARCH
                ? 'bg-t-sidebar-active-bg text-t-sidebar-active-text'
                : 'text-t-sidebar-text hover:bg-t-sidebar-active-bg/50 hover:text-t-sidebar-text-hover'
            }`}
          >
            <Sparkles size={18} />
            <span className="hidden md:inline">AI Assistant</span>
          </button>
        </nav>

        {/* Stacks Section */}
        <div className="mb-2 flex-1">
          <div className="flex items-center justify-between px-2 mb-2 group">
            <h3 className="hidden md:block text-xs font-semibold text-t-sidebar-text uppercase tracking-wider">Stacks</h3>
            <button 
              onClick={() => setIsCreatingStack(true)}
              className="text-t-sidebar-text hover:text-t-sidebar-active-text transition-colors p-1"
              title="Create Stack"
            >
              <FolderPlus size={16} />
            </button>
          </div>

          {/* New Stack Input */}
          {isCreatingStack && (
            <form onSubmit={handleCreateStackSubmit} className="mb-3 px-1 hidden md:block">
              <input
                autoFocus
                type="text"
                value={newStackName}
                onChange={(e) => setNewStackName(e.target.value)}
                onBlur={() => { if (!newStackName) setIsCreatingStack(false); }}
                placeholder="Stack Name..."
                className="w-full bg-t-sidebar-active-bg text-white text-sm rounded px-2 py-1.5 border border-t-sidebar-border focus:border-t-primary focus:outline-none placeholder-t-sidebar-text"
              />
            </form>
          )}

          {/* Stacks List */}
          <div className="flex flex-col gap-1">
            {stacks.map(stack => {
              const isExpanded = expandedStacks.has(stack.id);
              const isSelected = selectedStackId === stack.id && currentView === ViewMode.NOTES;
              const stackNotes = getNotesForStack(stack.id);

              return (
                <div key={stack.id} className="flex flex-col">
                  {/* Stack Header */}
                  <div 
                    className={`group flex items-center justify-between p-2 rounded-lg cursor-pointer transition-colors ${
                      isSelected ? 'bg-t-sidebar-active-bg text-t-sidebar-active-text' : 'text-t-sidebar-text hover:bg-t-sidebar-active-bg/30 hover:text-t-sidebar-text-hover'
                    }`}
                    onClick={() => {
                      onChangeView(ViewMode.NOTES);
                      onSelectStack(stack.id);
                    }}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                       <button
                        onClick={(e) => toggleStack(stack.id, e)}
                        className="p-0.5 hover:bg-t-sidebar-active-bg/50 rounded text-t-sidebar-text hover:text-white"
                      >
                         {isExpanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                      </button>
                      <Layers size={16} className="flex-shrink-0" />
                      <span className="hidden md:inline truncate text-sm font-medium">{stack.name}</span>
                    </div>
                    
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        if (confirm(`Delete stack "${stack.name}"? Notes will be moved to Uncategorized.`)) {
                          onDeleteStack(stack.id);
                        }
                      }}
                      className="opacity-0 group-hover:opacity-100 p-1 text-t-sidebar-text hover:text-red-400 transition-opacity hidden md:block"
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>

                  {/* Stack Notes Dropdown (Accordion) */}
                  {isExpanded && (
                    <div className="ml-4 pl-3 border-l border-t-sidebar-border mt-1 flex flex-col gap-0.5 hidden md:flex">
                      {stackNotes.length === 0 ? (
                        <span className="text-xs text-t-sidebar-text px-2 py-1 italic">Empty stack</span>
                      ) : (
                        stackNotes.map(note => (
                          <button
                            key={note.id}
                            onClick={() => {
                              onSelectStack(stack.id);
                              onSelectNote(note.id);
                              onChangeView(ViewMode.NOTES);
                            }}
                            className="text-left px-2 py-1.5 text-xs text-t-sidebar-text hover:text-white hover:bg-t-sidebar-active-bg/30 rounded truncate flex items-center gap-2"
                          >
                            <FileText size={12} />
                            <span className="truncate">{note.title || 'Untitled'}</span>
                          </button>
                        ))
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Trash & Settings (Bottom of Scroll Area) */}
        <div className="mt-4 pt-4 border-t border-t-sidebar-border flex flex-col gap-1">
           <button
            onClick={() => onChangeView(ViewMode.TRASH)}
            className={`flex items-center gap-3 p-2.5 rounded-lg transition-colors text-sm font-medium ${
              currentView === ViewMode.TRASH
                ? 'bg-t-sidebar-active-bg text-red-400'
                : 'text-t-sidebar-text hover:bg-t-sidebar-active-bg/50 hover:text-t-sidebar-text-hover'
            }`}
          >
            <Trash2 size={18} />
            <span className="hidden md:inline flex-1 text-left">Trash</span>
            {trashCount > 0 && (
              <span className="hidden md:flex bg-t-sidebar-active-bg text-xs font-bold px-1.5 py-0.5 rounded text-white">
                {trashCount}
              </span>
            )}
          </button>

          <button
            onClick={toggleDarkMode}
            className="flex items-center gap-3 p-2.5 rounded-lg transition-colors text-sm font-medium text-t-sidebar-text hover:bg-t-sidebar-active-bg/50 hover:text-t-sidebar-text-hover"
          >
             {darkMode ? <Sun size={18} /> : <Moon size={18} />}
             <span className="hidden md:inline">{darkMode ? 'Light Mode' : 'Dark Mode'}</span>
          </button>

          {/* Theme Selector */}
          <div className="relative group flex items-center gap-3 p-2.5 rounded-lg transition-colors text-sm font-medium text-t-sidebar-text hover:bg-t-sidebar-active-bg/50 hover:text-t-sidebar-text-hover cursor-pointer">
             <Palette size={18} className="pointer-events-none" />
             <span className="hidden md:inline">Theme</span>
             <select 
               value={theme}
               onChange={(e) => setTheme(e.target.value as Theme)}
               className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
               title="Select Theme"
             >
               <option value="classic">Classic</option>
               <option value="modern">Modern</option>
               <option value="minimalist">Minimalist</option>
             </select>
             <div className="hidden md:flex ml-auto text-xs opacity-50 capitalize pointer-events-none">
               {theme}
             </div>
          </div>
        </div>

      </div>

      {/* Footer / User Profile & Logout */}
      <div className="p-4 border-t border-t-sidebar-border flex-shrink-0 flex flex-col gap-2 bg-t-sidebar z-10">
        
        {onLogout && (
          <button 
            onClick={onLogout}
            className="flex items-center gap-3 text-red-400 hover:text-red-300 cursor-pointer p-2 rounded-lg hover:bg-t-sidebar-active-bg/50 transition-colors w-full mb-2"
          >
             <LogOut size={18} />
             <span className="hidden md:inline text-sm font-medium">Log Out</span>
          </button>
        )}

        <div className="flex gap-2">
            <button 
            onClick={onExport}
            className="flex-1 flex items-center justify-center gap-2 text-t-sidebar-text hover:text-t-sidebar-text-hover cursor-pointer p-2 rounded-lg hover:bg-t-sidebar-active-bg/50 transition-colors"
            title="Export JSON"
            >
            <Download size={18} />
            </button>
            <button 
            onClick={() => fileInputRef.current?.click()}
            className="flex-1 flex items-center justify-center gap-2 text-t-sidebar-text hover:text-t-sidebar-text-hover cursor-pointer p-2 rounded-lg hover:bg-t-sidebar-active-bg/50 transition-colors"
            title="Import JSON, HTML, PDF"
            >
            <Upload size={18} />
            <input 
                type="file" 
                ref={fileInputRef}
                onChange={handleFileChange}
                accept=".json,.html,.htm,.pdf"
                className="hidden"
            />
            </button>
        </div>
      </div>
    </div>
  );
};