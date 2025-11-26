
import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Sidebar } from './components/Sidebar';
import { NoteList } from './components/NoteList';
import { Editor } from './components/Editor';
import { AISearchView } from './components/AISearchView';
import { AuthScreen } from './components/AuthScreen';
import { SharedNoteView } from './components/SharedNoteView';
import { Note, ViewMode, Stack, Theme, User, SharedNotePayload } from './types';
import { getNotes, saveNotes, createNote, getStacks, saveStacks, createStack, loginUser, registerUser } from './services/storage';

const App: React.FC = () => {
  // Auth State
  const [user, setUser] = useState<User | null>(() => {
    const saved = localStorage.getItem('edgenote_session_user');
    return saved ? JSON.parse(saved) : null;
  });
  const [authError, setAuthError] = useState<string | undefined>();

  const [notes, setNotes] = useState<Note[]>([]);
  const [stacks, setStacks] = useState<Stack[]>([]);
  const [currentView, setCurrentView] = useState<ViewMode>(ViewMode.NOTES);
  const [selectedNoteId, setSelectedNoteId] = useState<string | null>(null);
  
  // Incoming Shared Note State
  const [incomingSharedNote, setIncomingSharedNote] = useState<SharedNotePayload | null>(null);

  // Theme State
  const [darkMode, setDarkMode] = useState(() => {
    return localStorage.getItem('edgenote_mode') === 'dark';
  });
  const [theme, setTheme] = useState<Theme>(() => {
    return (localStorage.getItem('edgenote_theme') as Theme) || 'minimalist';
  });
  
  // Search State (Global)
  const [searchTerm, setSearchTerm] = useState('');
  
  // Save Status for Auto-save feature
  const [saveStatus, setSaveStatus] = useState<'saved' | 'saving' | 'unsaved'>('saved');
  const saveTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isFirstLoad = useRef(true);

  // Navigation state
  const [selectedStackId, setSelectedStackId] = useState<string | null>(null);

  // --- Initial Load & Share Detection ---
  useEffect(() => {
    // Check URL for shared note payload
    const params = new URLSearchParams(window.location.search);
    const shareData = params.get('share');
    if (shareData) {
      try {
        // Decode: Base64 -> URI encoded string -> JSON
        const jsonStr = decodeURIComponent(escape(atob(shareData)));
        const payload = JSON.parse(jsonStr) as SharedNotePayload;
        setIncomingSharedNote(payload);
        
        // Clean URL without reloading
        const cleanUrl = window.location.protocol + "//" + window.location.host + window.location.pathname;
        window.history.replaceState({ path: cleanUrl }, '', cleanUrl);
      } catch (e) {
        console.error("Failed to parse shared note", e);
        alert("Invalid or corrupted share link.");
      }
    }
  }, []);

  // --- Auth Handlers ---

  const handleLogin = (username: string) => {
    const loggedInUser = loginUser(username);
    if (loggedInUser) {
      setUser(loggedInUser);
      localStorage.setItem('edgenote_session_user', JSON.stringify(loggedInUser));
      setAuthError(undefined);
    } else {
      setAuthError("User not found. Please sign up.");
    }
  };

  const handleRegister = (username: string) => {
    const newUser = registerUser(username);
    if (newUser) {
      setUser(newUser);
      localStorage.setItem('edgenote_session_user', JSON.stringify(newUser));
      setAuthError(undefined);
    } else {
      setAuthError("Username already taken.");
    }
  };

  const handleLogout = () => {
    setUser(null);
    localStorage.removeItem('edgenote_session_user');
    setNotes([]);
    setStacks([]);
    setSelectedNoteId(null);
  };

  // --- Data Loading ---

  // Load data ONLY when user changes
  useEffect(() => {
    if (user) {
      const loadedNotes = getNotes(user.id);
      const loadedStacks = getStacks(user.id);
      setNotes(loadedNotes);
      setStacks(loadedStacks);
      
      const firstNote = loadedNotes.find(n => !n.isDeleted);
      if (firstNote) {
        setSelectedNoteId(firstNote.id);
      } else {
        setSelectedNoteId(null);
      }
      isFirstLoad.current = true; // Reset first load trigger
    }
  }, [user]);

  // Mode Handling (Global)
  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('edgenote_mode', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('edgenote_mode', 'light');
    }
  }, [darkMode]);

  // Theme Handling (Global)
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('edgenote_theme', theme);
  }, [theme]);

  // Debounced Auto-save for Notes
  useEffect(() => {
    if (!user) return;
    
    // Skip the save on initial load to prevent overwriting with empty state if timing is off
    if (isFirstLoad.current) {
      isFirstLoad.current = false;
      return;
    }

    setSaveStatus('saving');
    
    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current);
    }

    saveTimeoutRef.current = setTimeout(() => {
      saveNotes(user.id, notes);
      setSaveStatus('saved');
    }, 1000);

    return () => {
      if (saveTimeoutRef.current) {
        clearTimeout(saveTimeoutRef.current);
      }
    };
  }, [notes, user]);

  // Ensure data is saved before window unload
  useEffect(() => {
    const handleBeforeUnload = () => {
      if (user) {
        saveNotes(user.id, notes);
      }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, [notes, user]);

  // Immediate save for Stacks
  useEffect(() => {
    if (user) {
      saveStacks(user.id, stacks);
    }
  }, [stacks, user]);

  // --- App Actions ---

  const handleSearch = (term: string) => {
    setSearchTerm(term);
    if (term && currentView !== ViewMode.NOTES) {
      setCurrentView(ViewMode.NOTES);
    }
  };

  const handleCreateNote = () => {
    if (!user) return;
    const newNote = createNote(selectedStackId || undefined);
    setNotes(prev => [newNote, ...prev]);
    setSelectedNoteId(newNote.id);
    setCurrentView(ViewMode.NOTES);
    setSearchTerm(''); 
    saveNotes(user.id, [newNote, ...notes]);
  };

  const handleCreateStack = (name: string) => {
    const newStack = createStack(name);
    setStacks(prev => [...prev, newStack]);
    setSelectedStackId(newStack.id);
  };

  const handleDeleteStack = (stackId: string) => {
    setStacks(prev => prev.filter(s => s.id !== stackId));
    setNotes(prev => prev.map(n => n.stackId === stackId ? { ...n, stackId: undefined } : n));
    if (selectedStackId === stackId) {
      setSelectedStackId(null);
    }
  };

  const handleDeleteNote = (id: string) => {
    const updatedNotes = notes.map(n => n.id === id ? { ...n, isDeleted: true, updatedAt: Date.now() } : n);
    setNotes(updatedNotes);
    if (selectedNoteId === id) {
      const remainingNotes = updatedNotes.filter(n => !n.isDeleted && (!selectedStackId || n.stackId === selectedStackId));
      setSelectedNoteId(remainingNotes.length > 0 ? remainingNotes[0].id : null);
    }
  };

  const handleRestoreNote = (id: string) => {
     setNotes(prev => prev.map(n => n.id === id ? { ...n, isDeleted: false, updatedAt: Date.now() } : n));
  };

  const handleDeleteForever = (id: string) => {
     const newNotes = notes.filter(n => n.id !== id);
     setNotes(newNotes);
     if (user) saveNotes(user.id, newNotes);
     if (selectedNoteId === id) setSelectedNoteId(null);
  };

  const handleUpdateNote = (updatedNote: Note) => {
    setNotes(prev => prev.map(n => n.id === updatedNote.id ? updatedNote : n));
  };

  const handleManualSave = () => {
    if (user) {
      saveNotes(user.id, notes);
      setSaveStatus('saved');
    }
  };

  const handleExport = () => {
    if (!user) return;
    const data = {
      user: { username: user.username },
      notes,
      stacks,
      exportDate: new Date().toISOString(),
      version: '1.0'
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `edgenote-${user.username}-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleImport = async (file: File) => {
    if (!user) return;
    try {
      if (file.type === 'application/json') {
        const reader = new FileReader();
        reader.onload = (e) => {
          try {
            const json = JSON.parse(e.target?.result as string);
            if (json.notes && Array.isArray(json.notes)) {
              if (confirm(`Importing backup: This will replace your current library with ${json.notes.length} notes. Continue?`)) {
                 setNotes(json.notes);
                 setStacks(json.stacks || []);
                 saveNotes(user.id, json.notes);
                 saveStacks(user.id, json.stacks || []);
                 alert('Backup imported successfully!');
              }
            } else {
              alert('Invalid backup JSON format.');
            }
          } catch (err) {
             console.error(err);
             alert('Failed to parse JSON file.');
          }
        };
        reader.readAsText(file);
      } 
      else if (file.type === 'text/html' || file.name.endsWith('.html')) {
        const reader = new FileReader();
        reader.onload = (e) => {
           const content = e.target?.result as string;
           const newNote = createNote(selectedStackId || undefined);
           newNote.title = file.name.replace('.html', '');
           newNote.content = content;
           setNotes(prev => [newNote, ...prev]);
           saveNotes(user.id, [newNote, ...notes]);
           setSelectedNoteId(newNote.id);
           alert(`Imported "${file.name}"`);
        };
        reader.readAsText(file);
      }
      else if (file.type === 'application/pdf' || file.name.endsWith('.pdf')) {
         alert("Processing PDF...");
         try {
            const arrayBuffer = await file.arrayBuffer();
            const pdfjs = (window as any).pdfjsLib;
            if (!pdfjs) throw new Error("PDF Library not loaded");

            const pdf = await pdfjs.getDocument({ data: arrayBuffer }).promise;
            let fullText = '';
            for (let i = 1; i <= pdf.numPages; i++) {
               const page = await pdf.getPage(i);
               const textContent = await page.getTextContent();
               const pageText = textContent.items.map((item: any) => item.str).join(' ');
               fullText += `<p>${pageText}</p><hr/>`;
            }
            const newNote = createNote(selectedStackId || undefined);
            newNote.title = file.name.replace('.pdf', '');
            newNote.content = fullText;
            setNotes(prev => [newNote, ...prev]);
            saveNotes(user.id, [newNote, ...notes]);
            setSelectedNoteId(newNote.id);
            alert(`Imported PDF "${file.name}"`);
         } catch (pdfErr) {
            console.error(pdfErr);
            alert("Failed to parse PDF.");
         }
      } 
    } catch (err) {
      console.error(err);
      alert('Import failed.');
    }
  };

  const handleImportSharedNote = () => {
    if (!incomingSharedNote) return;

    // Check if user is logged in
    if (!user) {
      alert("Please log in or sign up to save this note to your library.");
      setIncomingSharedNote(null); // Clear incoming note to show auth screen
      return; 
    }

    const newNote = createNote();
    newNote.title = incomingSharedNote.title;
    newNote.content = incomingSharedNote.content;
    newNote.tags = incomingSharedNote.tags || [];
    
    setNotes(prev => [newNote, ...prev]);
    saveNotes(user.id, [newNote, ...notes]);
    setSelectedNoteId(newNote.id);
    
    setIncomingSharedNote(null);
    alert("Note imported successfully!");
  };

  // Filter notes
  const visibleNotes = useMemo(() => {
    if (currentView === ViewMode.TRASH) {
      return notes.filter(n => n.isDeleted);
    }
    let filtered = notes.filter(n => !n.isDeleted);
    if (selectedStackId) {
      filtered = filtered.filter(n => n.stackId === selectedStackId);
    }
    return filtered;
  }, [notes, selectedStackId, currentView]);

  const selectedNote = notes.find(n => n.id === selectedNoteId) || null;
  const selectedStackName = selectedStackId ? stacks.find(s => s.id === selectedStackId)?.name : undefined;

  // --- RENDER ---
  
  // 1. If there is a shared note via URL, show that first
  if (incomingSharedNote) {
    return (
      <SharedNoteView 
        payload={incomingSharedNote} 
        onImport={handleImportSharedNote}
        onCancel={() => setIncomingSharedNote(null)}
      />
    );
  }

  // 2. If no user, show Auth
  if (!user) {
    return (
      <AuthScreen 
        onLogin={handleLogin} 
        onRegister={handleRegister} 
        error={authError} 
      />
    );
  }

  // 3. Main App
  return (
    <div className="flex h-screen w-screen bg-white dark:bg-gray-900 overflow-hidden transition-colors duration-200">
      <Sidebar 
        currentView={currentView} 
        onChangeView={setCurrentView}
        onCreateNote={handleCreateNote}
        stacks={stacks}
        notes={notes}
        selectedStackId={selectedStackId}
        onSelectStack={setSelectedStackId}
        onCreateStack={handleCreateStack}
        onDeleteStack={handleDeleteStack}
        onSelectNote={(noteId) => {
          setSelectedNoteId(noteId);
          setCurrentView(ViewMode.NOTES);
        }}
        onExport={handleExport}
        onImport={handleImport}
        darkMode={darkMode}
        toggleDarkMode={() => setDarkMode(!darkMode)}
        theme={theme}
        setTheme={setTheme}
        searchTerm={searchTerm}
        onSearch={handleSearch}
        username={user.username}
        onLogout={handleLogout}
      />
      
      {(currentView === ViewMode.NOTES || currentView === ViewMode.TRASH) && (
        <>
          <NoteList 
            notes={visibleNotes}
            selectedNoteId={selectedNoteId}
            onSelectNote={setSelectedNoteId}
            onDeleteNote={handleDeleteNote}
            onRestoreNote={handleRestoreNote}
            onDeleteForever={handleDeleteForever}
            filterTitle={currentView === ViewMode.TRASH ? "Trash" : (selectedStackName || "All Notes")}
            isTrashView={currentView === ViewMode.TRASH}
            searchTerm={searchTerm}
            onSearch={handleSearch}
          />
          <Editor 
            note={selectedNote}
            stacks={stacks}
            onUpdate={handleUpdateNote}
            saveStatus={saveStatus}
            onManualSave={handleManualSave}
          />
        </>
      )}

      {currentView === ViewMode.AI_SEARCH && (
        <AISearchView notes={notes.filter(n => !n.isDeleted)} />
      )}
    </div>
  );
};

export default App;
