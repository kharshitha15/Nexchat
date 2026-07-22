import React, { useState, useEffect, useRef } from 'react';
import { Send, Smile, Paperclip, X, Image, FileText, File } from 'lucide-react';

const MessageInput = ({ replyingTo, onCancelReply, onSendMessage, onSendMedia, onTyping }) => {
  const [text, setText] = useState('');
  const [showEmoji, setShowEmoji] = useState(false);
  const [file, setFile] = useState(null);
  const [fileType, setFileType] = useState(null); // 'image', 'pdf', 'file'
  
  const fileInputRef = useRef(null);
  const typingTimeoutRef = useRef(null);
  const isTypingRef = useRef(false);

  const popularEmojis = [
    '😀', '😃', '😄', '😁', '😆', '😅', '😂', '🤣', '😊', '😇',
    '🙂', '🙃', '😉', '😌', '😍', '🥰', '😘', '😗', '😙', '😚',
    '😋', '😛', '😝', '😜', '🤪', '🤨', '🧐', '🤓', '😎', '🥸',
    '🥳', '😏', '😒', '😞', '😔', '😟', '😕', '🙁', '☹️', '😣',
    '😖', '😫', '😩', '🥺', '😢', '😭', '😤', '😠', '😡', '🤬',
    '🤯', '😳', '🥵', '🥶', '😱', '😨', '😰', '😥', '😓', '🫣',
    '🤗', '🤔', '🫣', '🤭', '🤫', '🤥', '😶', '😐', '😑', '😬',
    '❤️', '🧡', '💛', '💚', '💙', '💜', '🖤', '🤍', '🤎', '💖',
    '👍', '👎', '👌', '✌️', '🤞', '🤟', '🤘', '🤙', '✊', '👊',
    '🔥', '✨', '🎉', '🚀', '💯', '👏', '🙌', '🙏', '❌', '✅'
  ];

  // Handle typing triggers
  const handleInputChange = (e) => {
    setText(e.target.value);

    if (!isTypingRef.current) {
      isTypingRef.current = true;
      onTyping(true);
    }

    // Debounce: Reset typing status after 2 seconds of inactivity
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => {
      isTypingRef.current = false;
      onTyping(false);
    }, 2000);
  };

  useEffect(() => {
    return () => {
      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    };
  }, []);

  const handleSend = (e) => {
    e.preventDefault();

    if (file) {
      onSendMedia(file, replyingTo?.id);
      setFile(null);
      setFileType(null);
    } else if (text.trim()) {
      onSendMessage(text.trim(), replyingTo?.id);
      setText('');
      
      // Instantly trigger typing off
      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
      isTypingRef.current = false;
      onTyping(false);
    }

    if (replyingTo) {
      onCancelReply();
    }
  };

  const handleFileChange = (e) => {
    const selectedFile = e.target.files[0];
    if (!selectedFile) return;

    // Check size limit: 10MB
    if (selectedFile.size > 10 * 1024 * 1024) {
      alert('File size exceeds the 10MB limit.');
      return;
    }

    setFile(selectedFile);
    if (selectedFile.type.startsWith('image/')) {
      setFileType('image');
    } else if (selectedFile.name.toLowerCase().endsWith('.pdf')) {
      setFileType('pdf');
    } else {
      setFileType('file');
    }
    setShowEmoji(false);
  };

  const handleRemoveFile = () => {
    setFile(null);
    setFileType(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleEmojiClick = (emoji) => {
    setText((prev) => prev + emoji);
    setShowEmoji(false);
  };

  return (
    <div className="p-4 border-t border-slate-800 bg-slate-900 flex flex-col relative gap-2">
      {/* File Upload Attachment Preview Banner */}
      {file && (
        <div className="px-4 py-2.5 rounded-xl border border-slate-800 bg-slate-950/80 flex items-center justify-between gap-4 animate-slide-up max-w-sm">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-indigo-500/10 text-indigo-400">
              {fileType === 'image' && <Image className="w-5 h-5" />}
              {fileType === 'pdf' && <FileText className="w-5 h-5 text-rose-400" />}
              {fileType === 'file' && <File className="w-5 h-5" />}
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold truncate text-slate-200">{file.name}</p>
              <p className="text-[10px] text-slate-500">
                {(file.size / (1024 * 1024)).toFixed(2)} MB
              </p>
            </div>
          </div>
          <button
            onClick={handleRemoveFile}
            className="p-1 rounded-lg bg-slate-900/60 hover:bg-slate-800 text-slate-400 hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Replying Preview Banner */}
      {replyingTo && (
        <div className="px-4 py-2.5 rounded-xl border-l-4 border-indigo-500 bg-slate-950/80 flex items-center justify-between gap-4 animate-slide-up">
          <div className="text-left min-w-0">
            <p className="text-[10px] font-bold text-indigo-400 uppercase tracking-wide">
              Replying to @{replyingTo.sender.username}
            </p>
            <p className="text-xs text-slate-400 truncate mt-0.5 max-w-[50vw]">
              {replyingTo.content || 'Attachment'}
            </p>
          </div>
          <button
            onClick={onCancelReply}
            className="p-1 rounded-lg bg-slate-900/60 hover:bg-slate-800 text-slate-400 hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Main Input Controls bar */}
      <form onSubmit={handleSend} className="flex items-center gap-3 relative">
        {/* Attachment Button */}
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="p-3 rounded-xl text-slate-400 hover:text-indigo-400 hover:bg-slate-800 transition-all outline-none cursor-pointer"
          title="Attach file"
        >
          <Paperclip className="w-5 h-5" />
        </button>
        <input
          type="file"
          ref={fileInputRef}
          onChange={handleFileChange}
          className="hidden"
          accept="image/*,application/pdf,*/*"
        />

        {/* Input Text Box */}
        <input
          type="text"
          value={text}
          onChange={handleInputChange}
          disabled={!!file}
          placeholder={file ? "Press send to upload file..." : "Type a message..."}
          className="flex-1 px-4 py-3 rounded-xl border border-slate-800 bg-slate-950/60 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/10 text-slate-200 placeholder-slate-600 outline-none transition-all text-xs"
        />

        {/* Emoji Button */}
        <button
          type="button"
          onClick={() => setShowEmoji(!showEmoji)}
          disabled={!!file}
          className="p-3 rounded-xl text-slate-400 hover:text-indigo-400 hover:bg-slate-800 transition-all outline-none cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed"
          title="Add emoji"
        >
          <Smile className="w-5 h-5" />
        </button>

        {/* Send Button */}
        <button
          type="submit"
          className="p-3 rounded-xl bg-gradient-premium hover:opacity-95 text-white shadow shadow-indigo-500/15 cursor-pointer hover:scale-[1.03] active:scale-[0.97] transition-all outline-none"
        >
          <Send className="w-5 h-5" />
        </button>

        {/* Floating Emoji Picker Popover */}
        {showEmoji && (
          <div className="absolute bottom-16 right-4 z-40 w-64 p-3 rounded-2xl glass-panel border border-slate-800 bg-slate-950/95 max-h-56 overflow-y-auto grid grid-cols-8 gap-1.5 shadow-2xl animate-scale-in">
            {popularEmojis.map((emoji, index) => (
              <button
                key={index}
                type="button"
                onClick={() => handleEmojiClick(emoji)}
                className="text-base p-1 hover:bg-slate-800 rounded-lg transition-colors cursor-pointer text-center outline-none"
              >
                {emoji}
              </button>
            ))}
          </div>
        )}
      </form>
    </div>
  );
};

export default MessageInput;
