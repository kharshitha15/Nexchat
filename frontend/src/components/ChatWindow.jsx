import React, { useEffect, useRef, useState } from 'react';
import { useChat } from '../context/ChatContext';
import { useAuth } from '../context/AuthContext';
import MessageBubble from './MessageBubble';
import MessageInput from './MessageInput';
import { SidebarOpen, SidebarClose, Info, Phone, Video, Search, MessageSquare, Edit2, X } from 'lucide-react';

const ChatWindow = ({ rightPanelOpen, onToggleRightPanel }) => {
  const { user } = useAuth();
  const {
    activeChat,
    messages,
    hasMoreMessages,
    typingUsers,
    loadingMessages,
    page,
    fetchMoreMessages,
    sendChatMessage,
    sendMediaMessage,
    editChatMessage,
    deleteChatMessage,
    sendTypingStatus,
  } = useChat();

  const [replyingTo, setReplyingTo] = useState(null);
  const [editingMessage, setEditingMessage] = useState(null);
  const [editText, setEditText] = useState('');

  const messageEndRef = useRef(null);
  const containerRef = useRef(null);
  const prevScrollHeightRef = useRef(0);

  // Auto-scroll to bottom on first load and new messages
  useEffect(() => {
    if (!loadingMessages && messageEndRef.current) {
      messageEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, loadingMessages]);

  // Adjust scroll position after loading older messages (Restores scroll anchoring)
  useEffect(() => {
    if (containerRef.current && prevScrollHeightRef.current > 0) {
      const container = containerRef.current;
      const heightDifference = container.scrollHeight - prevScrollHeightRef.current;
      container.scrollTop = heightDifference;
      prevScrollHeightRef.current = 0; // reset
    }
  }, [messages]);

  const handleScroll = () => {
    if (!containerRef.current || !hasMoreMessages || loadingMessages) return;
    const container = containerRef.current;

    // Trigger loading older messages when user scrolls near the top
    if (container.scrollTop <= 30) {
      prevScrollHeightRef.current = container.scrollHeight;
      fetchMoreMessages();
    }
  };

  const handleSendMessage = (content, replyId) => {
    sendChatMessage(content, replyId);
    setReplyingTo(null);
  };

  const handleSendMedia = (file, replyId) => {
    sendMediaMessage(file, replyId);
    setReplyingTo(null);
  };

  const handleStartEdit = (message) => {
    setEditingMessage(message);
    setEditText(message.content);
    setReplyingTo(null);
  };

  const handleCancelEdit = () => {
    setEditingMessage(null);
    setEditText('');
  };

  const handleSaveEdit = (e) => {
    e.preventDefault();
    if (editingMessage && editText.trim()) {
      editChatMessage(editingMessage.id, editText.trim());
      handleCancelEdit();
    }
  };

  // Helper: Renders user avatar fallback gradient
  const renderAvatar = (url, name, size = 'w-10 h-10') => {
    if (url) {
      return (
        <img
          src={`http://localhost:8080${url}`}
          alt={name}
          className={`${size} rounded-xl object-cover border border-slate-700/50 shadow-sm`}
        />
      );
    }
    const colors = [
      'from-pink-500 to-rose-500',
      'from-purple-500 to-indigo-500',
      'from-blue-500 to-cyan-500',
      'from-teal-500 to-emerald-500',
      'from-amber-500 to-orange-500',
    ];
    const charCodeSum = name.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
    const gradient = colors[charCodeSum % colors.length];

    return (
      <div className={`${size} rounded-xl bg-gradient-to-tr ${gradient} flex items-center justify-center font-bold text-sm text-white uppercase border border-slate-700/50 shadow-sm`}>
        {name.substring(0, 1)}
      </div>
    );
  };

  // Format typing description
  const getTypingString = () => {
    const list = Object.keys(typingUsers).filter((key) => typingUsers[key]);
    if (list.length === 0) return null;
    if (list.length === 1) return `${list[0]} is typing...`;
    return `${list.join(', ')} are typing...`;
  };

  // Render Status detail in header
  const getHeaderStatus = () => {
    if (activeChat.isGroup) {
      return `${activeChat.members.length} members`;
    }
    const otherMember = activeChat.members.find((m) => m.user.id !== user?.id);
    if (!otherMember) return '';
    if (otherMember.user.status === 'ONLINE') return 'Online';
    if (otherMember.user.lastSeen) {
      const date = new Date(otherMember.user.lastSeen);
      return `Last seen ${date.toLocaleDateString()} at ${date.toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      })}`;
    }
    return 'Offline';
  };

  if (!activeChat) {
    return (
      <div className="flex-1 h-full flex flex-col items-center justify-center bg-slate-950 text-slate-500 p-8 select-none">
        <div className="w-20 h-20 rounded-3xl bg-slate-900/80 flex items-center justify-center border border-slate-800 shadow-xl mb-6">
          <MessageSquare className="w-10 h-10 text-indigo-500" />
        </div>
        <h2 className="text-2xl font-heading font-bold text-slate-200">
          No Selected Conversation
        </h2>
        <p className="text-sm text-slate-400 mt-2 max-w-sm text-center">
          Choose a conversation from the sidebar or search users to start chatting instantly.
        </p>
      </div>
    );
  }

  const typingString = getTypingString();

  return (
    <div className="flex-1 h-full flex flex-col bg-slate-950 relative overflow-hidden select-none">
      
      {/* Header Panel */}
      <div className="h-16 border-b border-slate-800 bg-slate-900 px-4 flex items-center justify-between relative z-10">
        <div className="flex items-center gap-3.5 min-w-0">
          {renderAvatar(activeChat.groupIcon, activeChat.name)}
          <div className="text-left min-w-0">
            <h3 className="font-heading font-semibold text-xs text-slate-200 truncate">
              {activeChat.name}
            </h3>
            <p className={`text-[10px] truncate ${
              getHeaderStatus() === 'Online' ? 'text-emerald-400' : 'text-slate-500'
            }`}>
              {typingString || getHeaderStatus()}
            </p>
          </div>
        </div>

        {/* Toolbar Buttons */}
        <div className="flex items-center gap-2 text-slate-400">
          <button className="p-2 rounded-xl hover:text-indigo-400 hover:bg-slate-800 transition-colors cursor-pointer outline-none">
            <Phone className="w-4.5 h-4.5" />
          </button>
          <button className="p-2 rounded-xl hover:text-indigo-400 hover:bg-slate-800 transition-colors cursor-pointer outline-none">
            <Video className="w-4.5 h-4.5" />
          </button>
          <hr className="border-slate-800 h-6 w-px mx-1" />
          <button
            onClick={onToggleRightPanel}
            className={`p-2 rounded-xl transition-colors cursor-pointer outline-none ${
              rightPanelOpen ? 'text-indigo-400 bg-indigo-500/10' : 'hover:text-indigo-400 hover:bg-slate-800'
            }`}
            title="Conversation Info"
          >
            <Info className="w-4.5 h-4.5" />
          </button>
        </div>
      </div>

      {/* Messages Scroll Box */}
      <div
        ref={containerRef}
        onScroll={handleScroll}
        className="flex-1 overflow-y-auto px-6 py-4 bg-gradient-glass select-text"
      >
        {loadingMessages && page === 0 ? (
          <div className="h-full w-full flex flex-col items-center justify-center gap-4">
            <div className="w-8 h-8 border-3 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
            <p className="text-[11px] text-slate-500 font-heading">Loading history...</p>
          </div>
        ) : (
          <>
            {hasMoreMessages && (
              <div className="flex justify-center mb-4">
                <span className="text-[9px] px-3 py-1 rounded-full border border-slate-800 bg-slate-900/50 text-slate-500 font-medium">
                  Scroll up to load older messages
                </span>
              </div>
            )}
            
            {messages.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-slate-600 gap-2">
                <MessageSquare className="w-8 h-8 opacity-40" />
                <p className="text-xs">No messages yet. Send a message to get started!</p>
              </div>
            ) : (
              messages.map((msg) => (
                <MessageBubble
                  key={msg.id}
                  message={msg}
                  onReply={setReplyingTo}
                  onStartEdit={handleStartEdit}
                  onDelete={deleteChatMessage}
                />
              ))
            )}
            <div ref={messageEndRef} />
          </>
        )}
      </div>

      {/* Interactive Typing Status Indicator */}
      {typingString && (
        <div className="absolute bottom-16 left-6 px-3 py-1.5 rounded-full border border-slate-800 bg-slate-900/80 shadow-lg text-[10px] text-indigo-400 flex items-center gap-2 animate-slide-up">
          <div className="flex gap-0.5">
            <span className="w-1.5 h-1.5 bg-indigo-400 rounded-full animate-typing"></span>
            <span className="w-1.5 h-1.5 bg-indigo-400 rounded-full animate-typing [animation-delay:0.2s]"></span>
            <span className="w-1.5 h-1.5 bg-indigo-400 rounded-full animate-typing [animation-delay:0.4s]"></span>
          </div>
          <span className="font-heading font-medium">{typingString}</span>
        </div>
      )}

      {/* Edit Message Modal Banner */}
      {editingMessage && (
        <div className="px-4 py-3 border-t border-slate-800 bg-slate-900 flex items-center justify-between gap-4 animate-slide-up relative z-20">
          <form onSubmit={handleSaveEdit} className="flex-1 flex items-center gap-3">
            <div className="p-2 rounded-lg bg-indigo-500/10 text-indigo-400 flex-shrink-0">
              <Edit2 className="w-4.5 h-4.5" />
            </div>
            <input
              type="text"
              value={editText}
              onChange={(e) => setEditText(e.target.value)}
              className="flex-1 px-3 py-2 rounded-xl border border-slate-800 bg-slate-950/60 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/10 text-slate-200 outline-none text-xs"
            />
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-gradient-premium hover:opacity-95 text-white font-semibold text-[10px] transition-all cursor-pointer outline-none"
            >
              Save Changes
            </button>
            <button
              type="button"
              onClick={handleCancelEdit}
              className="p-2 rounded-xl border border-slate-850 hover:bg-slate-850 text-slate-400 hover:text-white transition-colors cursor-pointer outline-none"
            >
              <X className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}

      {/* Message Input Box */}
      {!editingMessage && (
        <MessageInput
          replyingTo={replyingTo}
          onCancelReply={() => setReplyingTo(null)}
          onSendMessage={handleSendMessage}
          onSendMedia={handleSendMedia}
          onTyping={sendTypingStatus}
        />
      )}
    </div>
  );
};

export default ChatWindow;
