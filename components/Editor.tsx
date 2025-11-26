import React, { useState, useRef, useEffect, useLayoutEffect, useCallback } from 'react';
import { Note, Stack, SharedNotePayload } from '../types';
import { 
  Clock, Bold, Italic, List, CheckSquare, Layers, Undo, Redo, 
  Image as ImageIcon, Check, X, UploadCloud, Wand2, Loader2, Underline, Strikethrough, AlignLeft, AlignCenter, AlignRight,
  Trash2, MoveHorizontal, Heading1, Heading2, Heading3, Book, Pin, Tag, Plus, Code, Link as LinkIcon, Cloud,
  Type, CaseUpper, Share2
} from 'lucide-react';
import { fixGrammar } from '../services/geminiService';

interface EditorProps {
  note: Note | null;
  stacks: Stack[];
  onUpdate: (updatedNote: Note) => void;
  saveStatus: 'saved' | 'saving' | 'unsaved';
  onManualSave?: () => void;
}

interface TocItem {
  id: string;
  text: string;
  level: number;
  index: number;
}

const AUTO_CORRECT_MAP: Record<string, string> = {
  'teh': 'the',
  'adn': 'and',
  'dont': "don't",
  'cant': "can't",
  'wont': "won't",
  'didnt': "didn't",
  'hasnt': "hasn't",
  'im': "I'm",
  'ive': "I've",
  'ill': "I'll",
  'id': "I'd",
  'hes': "he's",
  'shes': "she's",
  'its': "it's", // Context dependent, but usually users want it's for 'it is'.
  'recieve': 'receive',
  'seperate': 'separate',
  'occurr': 'occur',
  'occured': 'occurred',
  'alot': 'a lot',
  'doesnt': "doesn't",
  'isnt': "isn't",
  'arent': "aren't",
  'werent': "weren't",
  'havent': "haven't",
  'couldnt': "couldn't",
  'shouldnt': "shouldn't",
  'wouldnt': "wouldn't",
};

export const Editor: React.FC<EditorProps> = ({ note, stacks, onUpdate, saveStatus, onManualSave }) => {
  const contentRef = useRef<HTMLDivElement>(null);
  
  // Image Modal State (for insertion)
  const [showImageModal, setShowImageModal] = useState(false);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imageSize, setImageSize] = useState<string>('100%');
  const [imageAlign, setImageAlign] = useState<'left' | 'center' | 'right'>('center');
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  
  // Image Editing State (for existing images)
  const [selectedImage, setSelectedImage] = useState<HTMLImageElement | null>(null);
  const [resizeValue, setResizeValue] = useState(100);
  
  // AI Fix State
  const [isFixingGrammar, setIsFixingGrammar] = useState(false);

  // Table of Contents State
  const [showToc, setShowToc] = useState(false);
  const [tocItems, setTocItems] = useState<TocItem[]>([]);

  // Tag Input State
  const [tagInput, setTagInput] = useState('');
  const [showTagInput, setShowTagInput] = useState(false);

  // Generate Table of Contents
  const updateToc = useCallback(() => {
    if (!contentRef.current) return;
    const headers = contentRef.current.querySelectorAll('h1, h2, h3');
    const items: TocItem[] = Array.from(headers).map((header: Element, index) => ({
      id: `toc-${index}`, // We use index for scrolling reference
      text: header.textContent || 'Untitled Section',
      level: parseInt(header.tagName.substring(1)),
      index: index
    }));
    setTocItems(items);
  }, []);

  const scrollToHeader = (index: number) => {
    if (!contentRef.current) return;
    const headers = contentRef.current.querySelectorAll('h1, h2, h3');
    if (headers[index]) {
      headers[index].scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  // Use useLayoutEffect to initialize content. 
  // We use useLayoutEffect instead of useEffect to avoid a visual flash of empty content.
  useLayoutEffect(() => {
    if (contentRef.current && note) {
      if (contentRef.current.innerHTML !== note.content) {
        contentRef.current.innerHTML = note.content || '';
        updateToc(); // Generate TOC on load
      }
    }
  }, [note?.id]);

  // Deselect image if note changes
  useEffect(() => {
    setSelectedImage(null);
    setShowTagInput(false);
  }, [note?.id]);

  // Sync resize value when image is selected
  useEffect(() => {
    if (selectedImage) {
      const wStr = selectedImage.style.width;
      let val = 100;
      if (wStr && wStr.endsWith('%')) {
        val = parseInt(wStr);
      }
      setResizeValue(val);
    }
  }, [selectedImage]);

  const handleInput = () => {
    if (note?.isDeleted) return; // Read only
    if (contentRef.current && note) {
      const html = contentRef.current.innerHTML;
      if (html !== note.content) {
        onUpdate({
          ...note,
          content: html,
          updatedAt: Date.now(),
        });
        updateToc(); // Update TOC on input
      }
    }
  };

  const handleChange = (field: keyof Note, value: any) => {
    if (!note || note.isDeleted) return; // Read only
    onUpdate({
      ...note,
      [field]: value,
      updatedAt: Date.now(),
    });
  };

  const handleAddTag = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && tagInput.trim() && note) {
      e.preventDefault();
      const newTag = tagInput.trim();
      const currentTags = note.tags || [];
      if (!currentTags.includes(newTag)) {
        handleChange('tags', [...currentTags, newTag]);
      }
      setTagInput('');
    }
  };

  const handleRemoveTag = (tagToRemove: string) => {
    if (!note) return;
    const currentTags = note.tags || [];
    handleChange('tags', currentTags.filter(t => t !== tagToRemove));
  };

  // Rich Text Commands
  const execCmd = (command: string, value: string | undefined = undefined) => {
    if (note?.isDeleted) return;
    document.execCommand(command, false, value);
    contentRef.current?.focus();
    handleInput(); 
  };

  // Format Block (H1, H2, H3, PRE)
  const formatBlock = (tag: string) => {
    if (note?.isDeleted) return;
    execCmd('formatBlock', tag);
  };

  const changeFont = (fontName: string) => {
    if (note?.isDeleted) return;
    execCmd('fontName', fontName);
  };

  const changeFontSize = (size: string) => {
    if (note?.isDeleted) return;
    execCmd('fontSize', size);
  };

  const handleCreateLink = () => {
    if (note?.isDeleted) return;
    const url = prompt("Enter Link URL:");
    if (url) {
      execCmd('createLink', url);
    }
  };

  // --- Sharing Logic ---
  const handleShare = () => {
    if (!note) return;
    
    // Create payload
    const payload: SharedNotePayload = {
      title: note.title,
      content: note.content,
      tags: note.tags,
      date: Date.now()
    };

    // Serialize and Encode
    // We use btoa(unescape(encodeURIComponent(jsonStr))) to handle UTF-8 chars correctly in base64
    try {
      const jsonStr = JSON.stringify(payload);
      const encoded = btoa(unescape(encodeURIComponent(jsonStr)));
      
      const shareUrl = `${window.location.origin}${window.location.pathname}?share=${encoded}`;
      
      navigator.clipboard.writeText(shareUrl).then(() => {
        alert("Share link copied to clipboard!");
      }).catch(() => {
        prompt("Copy this link to share:", shareUrl);
      });
      
    } catch (e) {
      console.error("Failed to generate share link", e);
      alert("Note is too large to share via URL link.");
    }
  };


  // --- Keyboard Handling (Shortcuts & Autocorrect) ---
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (note?.isDeleted) return;

    // 1. Image deletion handling
    if (selectedImage && (e.key === 'Delete' || e.key === 'Backspace')) {
      e.preventDefault();
      deleteSelectedImage();
      return;
    }

    // 2. Common Formatting Shortcuts (Ctrl/Cmd + Key)
    if (e.ctrlKey || e.metaKey) {
        // Headers (Ctrl+Alt+1, etc)
        if (e.altKey) {
            if (e.key === '1') { e.preventDefault(); formatBlock('H1'); return; }
            if (e.key === '2') { e.preventDefault(); formatBlock('H2'); return; }
            if (e.key === '3') { e.preventDefault(); formatBlock('H3'); return; }
            if (e.key === '0') { e.preventDefault(); formatBlock('P'); return; }
        }

        const key = e.key.toLowerCase();
        if (key === 'b') { e.preventDefault(); execCmd('bold'); return; }
        if (key === 'i') { e.preventDefault(); execCmd('italic'); return; }
        if (key === 'u') { e.preventDefault(); execCmd('underline'); return; }
        if (key === 'k') { e.preventDefault(); handleCreateLink(); return; }
        if (key === 's') { e.preventDefault(); onManualSave && onManualSave(); return; } // Ctrl+S
    }

    // 3. Autocorrect & Slash Commands handling on Space OR Enter
    if (e.key === ' ' || e.key === 'Enter') {
      const selection = window.getSelection();
      if (!selection || !selection.isCollapsed) return;
      const { anchorNode, anchorOffset } = selection;

      if (anchorNode?.nodeType === Node.TEXT_NODE && anchorNode.textContent) {
        const text = anchorNode.textContent;
        const textBefore = text.slice(0, anchorOffset);

        // --- SLASH COMMANDS (/h1, /h2, etc) ---
        // Matches patterns like /h1, /h2, /ul, /code at the end of the text
        const slashMatch = textBefore.match(/(\/(h[1-3]|p|ul|ol|code))$/i);
        
        if (slashMatch) {
            const fullCmd = slashMatch[1];
            const cmdType = slashMatch[2].toLowerCase();
            
            // Select the command text (e.g., "/h1")
            const range = document.createRange();
            range.setStart(anchorNode, anchorOffset - fullCmd.length);
            range.setEnd(anchorNode, anchorOffset);
            selection.removeAllRanges();
            selection.addRange(range);
            
            // Delete the command text
            document.execCommand('delete');
            
            e.preventDefault(); // Prevent the space/enter char

            // Execute the format
            switch(cmdType) {
                case 'h1': formatBlock('H1'); break;
                case 'h2': formatBlock('H2'); break;
                case 'h3': formatBlock('H3'); break;
                case 'p': formatBlock('P'); break;
                case 'ul': execCmd('insertUnorderedList'); break;
                case 'ol': execCmd('insertOrderedList'); break;
                case 'code': formatBlock('PRE'); break;
            }
            return;
        }

        // --- TYPO AUTOCORRECT (Space only) ---
        if (e.key === ' ') {
            // Match last word (letters and apostrophes)
            const match = textBefore.match(/([a-zA-Z']+)$/);
            if (match) {
            const word = match[1];
            const lowerWord = word.toLowerCase();
            const correction = AUTO_CORRECT_MAP[lowerWord];
            const isLittleI = word === 'i';

            if (correction || isLittleI) {
                const replaceWith = isLittleI ? 'I' : correction;

                if (replaceWith && replaceWith !== word) {
                // Create range to select the typo
                const range = document.createRange();
                range.setStart(anchorNode, anchorOffset - word.length);
                range.setEnd(anchorNode, anchorOffset);

                selection.removeAllRanges();
                selection.addRange(range);

                // Replace with correction (preserves undo history)
                document.execCommand('insertText', false, replaceWith);
                
                // Allow the space to proceed naturally
                }
            }
            }
        }
      }
    }
  };

  // --- Image Handling Logic ---

  const handleEditorClick = (e: React.MouseEvent) => {
    const target = e.target as HTMLElement;
    
    // Handle Link Clicks - Force open in new tab
    if (target.tagName === 'A') {
        const href = (target as HTMLAnchorElement).getAttribute('href');
        if (href) {
            window.open(href, '_blank');
        }
    }

    if (target.tagName === 'IMG') {
      const img = target as HTMLImageElement;
      setSelectedImage(img);
    } else {
      // If we clicked something that ISN'T the slider or toolbar, deselect
      if (!target.closest('.image-toolbar-ui')) {
        setSelectedImage(null);
      }
    }
  };

  const handleImageResize = (widthPercent: number) => {
    if (!selectedImage || note?.isDeleted) return;
    setResizeValue(widthPercent);
    selectedImage.style.width = `${widthPercent}%`;
  };

  const applyImageAlign = (align: 'left' | 'center' | 'right') => {
    if (!selectedImage || note?.isDeleted) return;
    selectedImage.style.display = '';
    selectedImage.style.float = '';
    selectedImage.style.margin = '';
    selectedImage.style.marginRight = '';
    selectedImage.style.marginLeft = '';
    selectedImage.style.marginBottom = '1em'; // Default spacing

    if (align === 'center') {
      selectedImage.style.display = 'block';
      selectedImage.style.margin = '0 auto 1em auto';
    } else if (align === 'left') {
      selectedImage.style.float = 'left';
      selectedImage.style.marginRight = '1em';
    } else if (align === 'right') {
      selectedImage.style.float = 'right';
      selectedImage.style.marginLeft = '1em';
    }
    handleInput();
  };

  const deleteSelectedImage = () => {
    if (selectedImage && !note?.isDeleted) {
      selectedImage.remove();
      setSelectedImage(null);
      handleInput();
    }
  };

  // --- Image Insertion ---

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setImageFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const insertImage = () => {
    if (!imagePreview || !note || note.isDeleted) return;

    const alignmentStyles = {
      left: 'float: left; margin-right: 1em; margin-bottom: 0.5em;',
      center: 'display: block; margin: 0 auto; margin-bottom: 1em;',
      right: 'float: right; margin-left: 1em; margin-bottom: 0.5em;'
    };

    const style = `${alignmentStyles[imageAlign]} width: ${imageSize}; max-width: 100%; border-radius: 8px; box-shadow: 0 4px 6px -1px rgb(0 0 0 / 0.1);`;
    const html = `<img src="${imagePreview}" style="${style}" alt="Note Image" /><br/>`;

    contentRef.current?.focus();
    document.execCommand('insertHTML', false, html);
    handleInput();

    setShowImageModal(false);
    setImageFile(null);
    setImagePreview(null);
    setImageSize('100%');
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLDivElement>) => {
    if (note?.isDeleted) {
        e.preventDefault();
        return;
    }

    const items = e.clipboardData.items;
    let handled = false;

    // 1. Handle Images
    for (const item of items) {
      if (item.type.startsWith('image/')) {
        e.preventDefault();
        handled = true;
        const file = item.getAsFile();
        if (file) {
          const reader = new FileReader();
          reader.onload = (evt) => {
            const base64 = evt.target?.result as string;
            const html = `<img src="${base64}" style="display: block; margin: 0 auto; margin-bottom: 1em; width: 100%; max-width: 100%; border-radius: 8px; box-shadow: 0 4px 6px -1px rgb(0 0 0 / 0.1);" /><br/>`;
            document.execCommand('insertHTML', false, html);
            handleInput();
          };
          reader.readAsDataURL(file);
        }
        break; 
      }
    }

    if (handled) return;

    // 2. Handle Smart Link Pasting
    const text = e.clipboardData.getData('text/plain');
    const urlRegex = /^(https?:\/\/[^\s]+)$/i;

    if (text && urlRegex.test(text.trim())) {
        e.preventDefault();
        const url = text.trim();
        const selection = window.getSelection();
        if (selection && !selection.isCollapsed && selection.rangeCount > 0) {
            document.execCommand('createLink', false, url);
        } else {
            const linkHtml = `<a href="${url}" target="_blank" rel="noopener noreferrer" class="text-t-primary hover:underline break-all">${url}</a>`;
            document.execCommand('insertHTML', false, linkHtml);
        }
        handleInput();
    }
  };

  // --- AI Grammar ---

  const handleAiFix = async () => {
    if (note?.isDeleted) return;
    const selection = window.getSelection();
    if (!selection || selection.isCollapsed) {
      alert("Please select the text you want to proofread first.");
      return;
    }
    const text = selection.toString();
    setIsFixingGrammar(true);
    const fixedText = await fixGrammar(text);
    setIsFixingGrammar(false);

    if (fixedText && fixedText !== text) {
       document.execCommand('insertText', false, fixedText);
       handleInput();
    }
  };

  if (!note) {
    return (
      <div className="flex-1 h-full bg-gray-50 dark:bg-gray-900 flex items-center justify-center text-gray-400 dark:text-gray-500 font-app">
        <div className="text-center">
          <Layers size={48} className="mx-auto mb-4 opacity-20" />
          <p className="text-xl font-medium mb-2 text-gray-600 dark:text-gray-300">No Note Selected</p>
          <p className="text-sm">Select a note from the list or create a new one.</p>
        </div>
      </div>
    );
  }

  const ToolbarButton = ({ onClick, icon: Icon, title, active = false, disabled = false }: { onClick: () => void, icon: React.ElementType, title: string, active?: boolean, disabled?: boolean }) => (
    <button
      onClick={(e) => { e.preventDefault(); onClick(); }}
      onMouseDown={(e) => e.preventDefault()} 
      disabled={disabled || note.isDeleted}
      className={`p-2 rounded transition-colors flex-shrink-0 ${
        (disabled || note.isDeleted)
          ? 'text-gray-300 dark:text-gray-600 cursor-not-allowed' 
          : active 
            ? 'bg-t-primary-light text-t-primary dark:bg-gray-700'
            : 'text-gray-500 hover:bg-gray-100 hover:text-gray-700 dark:text-gray-400 dark:hover:bg-gray-700 dark:hover:text-gray-200'
      }`}
      title={title}
    >
      <Icon size={18} />
    </button>
  );

  return (
    <div className="flex-1 h-full flex flex-col bg-white dark:bg-gray-900 min-w-0 relative transition-colors duration-200 font-app">
      {/* TRASH BANNER */}
      {note.isDeleted && (
          <div className="bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 text-sm font-medium py-2 px-6 flex items-center justify-center gap-2 border-b border-red-100 dark:border-red-900/30">
             <Trash2 size={16} />
             This note is in the Trash. Restore it to edit.
          </div>
      )}

      <div className="px-6 md:px-8 pt-8 pb-4 border-b border-gray-100 dark:border-gray-700 flex-shrink-0">
        {/* Header Metadata */}
        <div className="flex items-center justify-between mb-4">
           <div className="flex items-center gap-3">
             <div className="relative group">
                <div className="flex items-center gap-1.5 text-xs font-medium px-2 py-1 rounded-full bg-gray-100 dark:bg-gray-700 text-gray-500 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600 cursor-pointer transition-colors">
                   <Layers size={12} />
                   <span>
                      {stacks.find(s => s.id === note.stackId)?.name || "Uncategorized"}
                   </span>
                   <select 
                      disabled={note.isDeleted}
                      value={note.stackId || ""}
                      onChange={(e) => handleChange('stackId', e.target.value || undefined)}
                      className="absolute inset-0 opacity-0 cursor-pointer w-full h-full disabled:cursor-not-allowed"
                   >
                      <option value="">Uncategorized</option>
                      {stacks.map(s => (
                         <option key={s.id} value={s.id}>{s.name}</option>
                      ))}
                   </select>
                </div>
             </div>
             
             {/* Pin Button */}
             <button
               disabled={note.isDeleted}
               onClick={() => handleChange('isPinned', !note.isPinned)}
               className={`p-1 rounded-full transition-colors ${
                 note.isPinned ? 'text-orange-500 bg-orange-50 dark:bg-orange-900/20' : 'text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 hover:text-gray-500 dark:hover:text-gray-300'
               }`}
               title={note.isPinned ? "Unpin Note" : "Pin Note"}
             >
               <Pin size={14} className={note.isPinned ? "fill-current" : ""} />
             </button>

             <div className="w-px h-4 bg-gray-200 dark:bg-gray-700"></div>
             <div className="flex items-center gap-2 text-xs text-gray-400 dark:text-gray-500">
               <Clock size={12} />
               <span>Last edited {new Date(note.updatedAt).toLocaleString()}</span>
             </div>
           </div>

           <div className="flex items-center gap-2">
              <button 
                onClick={handleShare}
                className="p-1.5 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-full text-t-primary hover:text-t-primary-hover transition-colors"
                title="Share Note"
              >
                 <Share2 size={16} />
              </button>

              <button 
                onClick={onManualSave}
                className="p-1.5 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-full text-gray-400 hover:text-t-primary transition-colors"
                title="Save Now"
              >
                 <Cloud size={16} />
              </button>
              <div className={`text-xs font-medium transition-colors duration-300 ${
                saveStatus === 'saving' ? 'text-t-primary' : saveStatus === 'saved' ? 'text-gray-400 dark:text-gray-600' : 'text-gray-400'
              }`}>
                {saveStatus === 'saving' ? 'Saving...' : saveStatus === 'saved' ? 'Saved' : ''}
              </div>
           </div>
        </div>

        {/* Title Input */}
        <div className="flex flex-col gap-2">
          <input
            type="text"
            disabled={note.isDeleted}
            value={note.title}
            onChange={(e) => handleChange('title', e.target.value)}
            placeholder="Note Title"
            className="w-full text-3xl md:text-4xl font-bold text-gray-800 dark:text-gray-100 placeholder-gray-300 dark:placeholder-gray-600 border-none outline-none bg-transparent min-w-0 disabled:text-gray-400"
          />
          
          {/* Tags Section */}
          <div className="flex items-center flex-wrap gap-2">
             {note.tags && note.tags.map(tag => (
               <span key={tag} className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300">
                 <Tag size={10} className="mr-1" />
                 {tag}
                 {!note.isDeleted && (
                    <button onClick={() => handleRemoveTag(tag)} className="ml-1.5 hover:text-red-500">
                    <X size={10} />
                    </button>
                 )}
               </span>
             ))}
             
             {!note.isDeleted && (
               showTagInput ? (
                <div className="flex items-center">
                    <input
                        autoFocus
                        type="text"
                        value={tagInput}
                        onChange={(e) => setTagInput(e.target.value)}
                        onKeyDown={handleAddTag}
                        onBlur={() => { if(!tagInput) setShowTagInput(false); }}
                        placeholder="Type tag & enter..."
                        className="text-xs bg-transparent border-b border-gray-300 dark:border-gray-600 focus:border-t-primary outline-none w-32 px-1 pb-0.5 text-gray-600 dark:text-gray-300"
                    />
                </div>
                ) : (
                <button 
                    onClick={() => setShowTagInput(true)}
                    className="text-xs text-gray-400 hover:text-t-primary flex items-center gap-1 px-1 py-0.5 rounded hover:bg-t-primary-light dark:hover:bg-gray-700 transition-colors"
                >
                    <Plus size={10} />
                    Add Tag
                </button>
                )
             )}
          </div>
        </div>
      </div>
      
      {/* WYSIWYG Toolbar */}
      <div className={`px-6 md:px-8 py-2 border-b border-gray-100 dark:border-gray-700 flex items-center gap-1 overflow-x-auto scrollbar-none flex-shrink-0 transition-opacity ${note.isDeleted ? 'opacity-50 pointer-events-none' : ''} bg-white dark:bg-gray-900`}>
        <ToolbarButton onClick={() => execCmd('undo')} icon={Undo} title="Undo" />
        <ToolbarButton onClick={() => execCmd('redo')} icon={Redo} title="Redo" />
        
        <div className="w-px h-6 bg-gray-200 dark:bg-gray-700 mx-1 flex-shrink-0"></div>

        {/* Font Family Selector */}
        <div className="relative flex items-center mr-1">
           <Type size={16} className="absolute left-2 text-gray-400 pointer-events-none" />
           <select
             onChange={(e) => changeFont(e.target.value)}
             className="pl-8 pr-2 py-1.5 text-xs bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded text-gray-700 dark:text-gray-300 focus:outline-none focus:border-t-primary cursor-pointer appearance-none hover:bg-gray-100 dark:hover:bg-gray-700"
             defaultValue=""
             title="Font Family"
           >
             <option value="" disabled>Font</option>
             <option value="Inter, sans-serif">Default</option>
             <option value="Arial, sans-serif">Arial</option>
             <option value="Georgia, serif">Georgia</option>
             <option value="Courier New, monospace">Monospace</option>
             <option value="Times New Roman, serif">Times New Roman</option>
             <option value="Verdana, sans-serif">Verdana</option>
           </select>
        </div>

        {/* Font Size Selector */}
        <div className="relative flex items-center mr-1">
           <CaseUpper size={16} className="absolute left-2 text-gray-400 pointer-events-none" />
           <select
             onChange={(e) => changeFontSize(e.target.value)}
             className="pl-8 pr-2 py-1.5 text-xs bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded text-gray-700 dark:text-gray-300 focus:outline-none focus:border-t-primary cursor-pointer appearance-none hover:bg-gray-100 dark:hover:bg-gray-700 w-20"
             defaultValue="3"
             title="Font Size"
           >
             <option value="1">Small</option>
             <option value="2">Normal</option>
             <option value="3">Default</option>
             <option value="4">Medium</option>
             <option value="5">Large</option>
             <option value="6">X-Large</option>
             <option value="7">Huge</option>
           </select>
        </div>

        <div className="w-px h-6 bg-gray-200 dark:bg-gray-700 mx-1 flex-shrink-0"></div>

        <ToolbarButton onClick={() => formatBlock('H1')} icon={Heading1} title="Heading 1 (/h1)" />
        <ToolbarButton onClick={() => formatBlock('H2')} icon={Heading2} title="Heading 2 (/h2)" />
        <ToolbarButton onClick={() => formatBlock('H3')} icon={Heading3} title="Heading 3 (/h3)" />
        <ToolbarButton onClick={() => formatBlock('PRE')} icon={Code} title="Code Block (/code)" />

        <div className="w-px h-6 bg-gray-200 dark:bg-gray-700 mx-1 flex-shrink-0"></div>

        <ToolbarButton onClick={() => execCmd('bold')} icon={Bold} title="Bold (Ctrl+B)" />
        <ToolbarButton onClick={() => execCmd('italic')} icon={Italic} title="Italic (Ctrl+I)" />
        <ToolbarButton onClick={() => execCmd('underline')} icon={Underline} title="Underline (Ctrl+U)" />
        <ToolbarButton onClick={() => execCmd('strikeThrough')} icon={Strikethrough} title="Strikethrough" />
        <ToolbarButton onClick={handleCreateLink} icon={LinkIcon} title="Insert Link (Ctrl+K)" />
        
        <div className="w-px h-6 bg-gray-200 dark:bg-gray-700 mx-1 flex-shrink-0"></div>

        <ToolbarButton onClick={() => execCmd('justifyLeft')} icon={AlignLeft} title="Align Left" />
        <ToolbarButton onClick={() => execCmd('justifyCenter')} icon={AlignCenter} title="Align Center" />
        <ToolbarButton onClick={() => execCmd('justifyRight')} icon={AlignRight} title="Align Right" />

        <div className="w-px h-6 bg-gray-200 dark:bg-gray-700 mx-1 flex-shrink-0"></div>
        
        <ToolbarButton onClick={() => execCmd('insertUnorderedList')} icon={List} title="Bullet List (/ul)" />
        <ToolbarButton onClick={() => execCmd('insertOrderedList')} icon={CheckSquare} title="Numbered List (/ol)" />
        
        <div className="w-px h-6 bg-gray-200 dark:bg-gray-700 mx-1 flex-shrink-0"></div>
        
        <ToolbarButton onClick={() => setShowImageModal(true)} icon={ImageIcon} title="Insert Image" />

        <div className="w-px h-6 bg-gray-200 dark:bg-gray-700 mx-1 flex-shrink-0"></div>

        <ToolbarButton 
          onClick={handleAiFix} 
          icon={isFixingGrammar ? Loader2 : Wand2} 
          title="AI Proofread & Fix (Select Text)" 
          disabled={isFixingGrammar}
          active={isFixingGrammar}
        />

        <div className="flex-1"></div>
        <ToolbarButton 
          onClick={() => setShowToc(!showToc)} 
          icon={Book} 
          title="Toggle Table of Contents" 
          active={showToc}
        />
      </div>

      <div className="flex-1 flex overflow-hidden relative">
        {/* Editor Content Area */}
        <div className="flex-1 overflow-y-auto bg-white dark:bg-gray-900 cursor-text relative" onClick={(e) => {
           // Focus editor if clicking background and not deleted
           if (e.target === e.currentTarget && !note.isDeleted) contentRef.current?.focus();
        }}>
          
          {/* Floating Image Context Toolbar */}
          {selectedImage && !note.isDeleted && (
            <div 
              className="image-toolbar-ui sticky top-4 left-0 right-0 z-50 flex justify-center pointer-events-none animate-in fade-in slide-in-from-top-2"
            >
              <div className="bg-slate-900/95 backdrop-blur-sm text-white rounded-full shadow-2xl px-5 py-2.5 flex items-center gap-4 pointer-events-auto border border-white/10 ring-1 ring-black/20">
                <div className="flex items-center gap-3">
                  <MoveHorizontal size={16} className="text-slate-400" />
                  <div className="flex items-center gap-2">
                    <input 
                      type="range" 
                      min="10" 
                      max="100" 
                      value={resizeValue}
                      onChange={(e) => handleImageResize(parseInt(e.target.value))}
                      onMouseUp={handleInput}
                      onTouchEnd={handleInput}
                      className="w-24 h-1.5 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-t-primary hover:accent-t-primary-hover transition-colors"
                      title="Resize Image"
                    />
                    <span className="text-xs font-mono text-t-primary w-9 text-right font-medium">{resizeValue}%</span>
                  </div>
                </div>

                <div className="w-px h-5 bg-slate-700"></div>

                <div className="flex items-center gap-1">
                  <button onClick={() => applyImageAlign('left')} className="p-1.5 hover:bg-slate-700 rounded-full transition-colors text-slate-300 hover:text-white" title="Align Left">
                    <AlignLeft size={16} />
                  </button>
                  <button onClick={() => applyImageAlign('center')} className="p-1.5 hover:bg-slate-700 rounded-full transition-colors text-slate-300 hover:text-white" title="Align Center">
                    <AlignCenter size={16} />
                  </button>
                  <button onClick={() => applyImageAlign('right')} className="p-1.5 hover:bg-slate-700 rounded-full transition-colors text-slate-300 hover:text-white" title="Align Right">
                    <AlignRight size={16} />
                  </button>
                </div>

                <div className="w-px h-5 bg-slate-700"></div>

                <button onClick={deleteSelectedImage} className="p-1.5 hover:bg-red-500/20 hover:text-red-400 text-slate-400 rounded-full transition-colors" title="Remove Image">
                  <Trash2 size={16} />
                </button>
                
                <button onClick={() => setSelectedImage(null)} className="p-1.5 hover:bg-slate-700 rounded-full transition-colors text-slate-500 ml-1" title="Close">
                  <X size={14} />
                </button>
              </div>
            </div>
          )}

          <div 
            key={note.id} 
            ref={contentRef}
            contentEditable={!note.isDeleted}
            suppressContentEditableWarning
            onInput={handleInput}
            onPaste={handlePaste}
            onKeyDown={handleKeyDown}
            onClick={handleEditorClick}
            spellCheck={true}
            autoCorrect="on"
            autoCapitalize="sentences"
            className={`max-w-none prose prose-slate dark:prose-invert prose-lg focus:outline-none p-6 md:p-8 min-h-full pb-32 ${note.isDeleted ? 'opacity-70' : ''}`}
            style={{ minHeight: '100%' }}
          />
        </div>

        {/* Table of Contents Sidebar */}
        {showToc && (
          <div className="w-64 border-l border-gray-100 dark:border-gray-700 bg-gray-50/50 dark:bg-gray-800/50 p-4 overflow-y-auto hidden lg:block animate-in slide-in-from-right duration-200">
             <h3 className="font-semibold text-xs text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-4 flex items-center gap-2">
               <Book size={14} />
               Table of Contents
             </h3>
             {tocItems.length === 0 ? (
               <p className="text-sm text-gray-400 dark:text-gray-500 italic">No headers found.</p>
             ) : (
               <div className="flex flex-col gap-1">
                 {tocItems.map((item) => (
                   <button
                     key={item.id}
                     onClick={() => scrollToHeader(item.index)}
                     className={`text-left text-sm py-1.5 px-2 rounded hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white transition-colors truncate
                       ${item.level === 1 ? 'font-medium' : ''}
                       ${item.level === 2 ? 'pl-4' : ''}
                       ${item.level === 3 ? 'pl-8 text-xs' : ''}
                     `}
                   >
                     {item.text}
                   </button>
                 ))}
               </div>
             )}
          </div>
        )}
      </div>

      {/* Insert Image Modal */}
      {showImageModal && (
        <div className="absolute inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-2xl w-full max-w-md p-6 animate-in fade-in zoom-in duration-200 border border-gray-100 dark:border-gray-700">
            <h3 className="text-lg font-bold text-gray-800 dark:text-white mb-4 flex items-center gap-2">
              <ImageIcon className="text-t-primary" size={20} />
              Insert Image
            </h3>
            
            {!imagePreview ? (
              <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors mb-4">
                <div className="flex flex-col items-center justify-center pt-5 pb-6">
                  <UploadCloud className="w-8 h-8 text-gray-400 mb-2" />
                  <p className="text-sm text-gray-500 dark:text-gray-400">Click to upload image</p>
                </div>
                <input type="file" className="hidden" accept="image/*" onChange={handleImageUpload} />
              </label>
            ) : (
              <div className="mb-4">
                <div className="relative w-full h-40 bg-gray-100 dark:bg-gray-900 rounded-lg overflow-hidden flex items-center justify-center mb-4 border border-gray-200 dark:border-gray-700">
                   <img src={imagePreview} alt="Preview" className="max-w-full max-h-full object-contain" />
                   <button 
                    onClick={() => { setImagePreview(null); setImageFile(null); }}
                    className="absolute top-2 right-2 p-1 bg-white/80 dark:bg-gray-800/80 rounded-full hover:bg-red-100 dark:hover:bg-red-900/50 text-gray-600 dark:text-gray-300 hover:text-red-500 dark:hover:text-red-400"
                   >
                     <X size={16} />
                   </button>
                </div>
                
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">Width</label>
                    <select 
                      value={imageSize} 
                      onChange={(e) => setImageSize(e.target.value)}
                      className="w-full p-2 border border-gray-200 dark:border-gray-600 rounded-lg text-sm bg-white dark:bg-gray-700 text-gray-800 dark:text-gray-100"
                    >
                      <option value="100%">Full Width (100%)</option>
                      <option value="75%">Large (75%)</option>
                      <option value="50%">Medium (50%)</option>
                      <option value="25%">Small (25%)</option>
                      <option value="200px">Fixed 200px</option>
                      <option value="100px">Fixed 100px</option>
                    </select>
                  </div>
                  
                  <div>
                    <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">Alignment</label>
                    <div className="flex bg-gray-100 dark:bg-gray-700 rounded-lg p-1">
                      {['left', 'center', 'right'].map((align) => (
                        <button
                          key={align}
                          onClick={() => setImageAlign(align as any)}
                          className={`flex-1 py-1 text-xs capitalize rounded-md transition-all ${
                            imageAlign === align 
                            ? 'bg-white dark:bg-gray-600 shadow-sm font-medium text-t-primary' 
                            : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200'
                          }`}
                        >
                          {align}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            <div className="flex items-center justify-end gap-2 mt-6">
              <button 
                onClick={() => { setShowImageModal(false); setImagePreview(null); }}
                className="px-4 py-2 text-sm text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button 
                onClick={insertImage}
                disabled={!imagePreview}
                className="px-4 py-2 text-sm bg-t-primary text-white rounded-lg hover:bg-t-primary-hover disabled:opacity-50 transition-colors flex items-center gap-2"
              >
                <Check size={16} />
                Insert Image
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};