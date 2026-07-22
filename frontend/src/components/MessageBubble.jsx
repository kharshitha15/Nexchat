import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { Reply, Edit2, Trash2, Copy, FileText, Download, Check, CheckCheck, ChevronDown } from 'lucide-react';

const MessageBubble = ({ message, onReply, onStartEdit, onDelete }) => {
  const { user } = useAuth();
  const [showMenu, setShowMenu] = useState(false);

  const ownMessage = message.sender.id === user?.id;
  const isDeleted = message.isDeleted;

  const handleCopy = () => {
    if (message.content) {
      navigator.clipboard.writeText(message.content);
      setShowMenu(false);
    }
  };

  const handleDownload = (url, name) => {
    const link = document.createElement('a');
    link.href = `http://localhost:8080${url}`;
    link.download = name || 'file';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Helper: Renders user avatar fallback gradient
  const renderAvatar = (url, name, size = 'w-7 h-7') => {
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
      <div className={`${size} rounded-xl bg-gradient-to-tr ${gradient} flex items-center justify-center font-bold text-[10px] text-white uppercase border border-slate-700/50`}>
        {name.substring(0, 1)}
      </div>
    );
  };

  return (
    <div
      className={`flex items-end gap-2.5 mb-3.5 max-w-[80%] ${
        ownMessage ? 'ml-auto flex-row-reverse' : 'mr-auto'
      } message-bubble-in`}
    >
      {/* Sender Avatar for others */}
      {!ownMessage && renderAvatar(message.sender.profilePicture, message.sender.username)}

      {/* Bubble Box */}
      <div className="relative group flex flex-col">
        {/* Sender Name (for group chats, only for others) */}
        {!ownMessage && (
          <span className="text-[10px] font-semibold text-slate-500 mb-1 ml-1.5 font-heading">
            {message.sender.username}
          </span>
        )}

        {/* Reply Message Preview banner inside the bubble */}
        {message.replyToMessageId && !isDeleted && (
          <div className={`text-[10px] p-2 rounded-t-xl mb-[-4px] border-l-4 border-indigo-400 bg-slate-900/40 text-slate-400 flex flex-col gap-0.5 truncate max-w-xs ${
            ownMessage ? 'border-indigo-400 bg-indigo-950/20' : 'border-slate-500 bg-slate-800/30'
          }`}>
            <span className="font-bold text-[9px] text-indigo-400">
              Replying to @{message.replyToMessageSenderUsername}
            </span>
            <span className="truncate">{message.replyToMessageContent}</span>
          </div>
        )}

        {/* Main Content Bubble */}
        <div
          className={`px-4 py-3 rounded-2xl relative shadow-sm border border-slate-800/10 ${
            ownMessage
              ? 'bg-gradient-premium text-white rounded-br-none'
              : 'bg-slate-800 text-slate-100 rounded-bl-none'
          }`}
        >
          {/* Dropdown Menu Trigger */}
          {!isDeleted && (
            <button
              onClick={() => setShowMenu(!showMenu)}
              className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 p-1 rounded-lg bg-slate-950/40 hover:bg-slate-950/60 text-slate-400 hover:text-white transition-opacity outline-none cursor-pointer"
            >
              <ChevronDown className="w-3.5 h-3.5" />
            </button>
          )}

          {/* Render content depending on message type */}
          {isDeleted ? (
            <p className="text-xs italic text-slate-400/80 pr-6">This message was deleted</p>
          ) : (
            <div className="space-y-2">
              {/* Media File Type */}
              {message.messageType === 'IMAGE' && message.fileUrl && (
                <div className="relative rounded-lg overflow-hidden border border-slate-700 max-w-xs">
                  <img
                    src={`http://localhost:8080${message.fileUrl}`}
                    alt={message.fileName || 'Attachment'}
                    className="max-h-60 object-cover cursor-pointer hover:opacity-95 transition-opacity"
                    onClick={() => window.open(`http://localhost:8080${message.fileUrl}`, '_blank')}
                  />
                </div>
              )}

              {message.messageType === 'PDF' && message.fileUrl && (
                <div className="flex items-center gap-3 p-2.5 rounded-xl bg-slate-950/20 border border-slate-800 max-w-xs">
                  <div className="p-2 rounded-lg bg-red-500/10 text-red-400">
                    <FileText className="w-6 h-6" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-semibold truncate text-slate-200">
                      {message.fileName}
                    </p>
                    <p className="text-[10px] text-slate-500">PDF Document</p>
                  </div>
                  <button
                    onClick={() => handleDownload(message.fileUrl, message.fileName)}
                    className="p-1.5 rounded-lg bg-slate-900/60 hover:bg-slate-800 text-slate-300 hover:text-white transition-colors cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                  </button>
                </div>
              )}

              {message.messageType === 'FILE' && message.fileUrl && (
                <div className="flex items-center gap-3 p-2.5 rounded-xl bg-slate-950/20 border border-slate-800 max-w-xs">
                  <div className="p-2 rounded-lg bg-indigo-500/10 text-indigo-400">
                    <FileText className="w-6 h-6" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-semibold truncate text-slate-200">
                      {message.fileName}
                    </p>
                    <p className="text-[10px] text-slate-500">Attachment</p>
                  </div>
                  <button
                    onClick={() => handleDownload(message.fileUrl, message.fileName)}
                    className="p-1.5 rounded-lg bg-slate-900/60 hover:bg-slate-800 text-slate-300 hover:text-white transition-colors cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                  </button>
                </div>
              )}

              {/* Text Body */}
              {message.content && (
                <p className="text-xs leading-relaxed font-sans pr-6 whitespace-pre-wrap select-text">
                  {message.content}
                </p>
              )}
            </div>
          )}

          {/* Metadata: timestamp, edit label, checkmarks */}
          <div className="flex items-center justify-end gap-1.5 mt-2.5 text-[9px] text-slate-400 select-none">
            {message.isEdited && !isDeleted && <span>edited</span>}
            <span>
              {new Date(message.timestamp).toLocaleTimeString([], {
                hour: '2-digit',
                minute: '2-digit',
              })}
            </span>
            {ownMessage && !isDeleted && (
              <span className="text-emerald-400">
                <CheckCheck className="w-3.5 h-3.5" />
              </span>
            )}
          </div>
        </div>

        {/* Dropdown Action Menu */}
        {showMenu && (
          <div className={`absolute z-30 mt-1 w-36 rounded-xl bg-slate-950 border border-slate-850 shadow-xl p-1 text-slate-300 font-sans text-xs ${
            ownMessage ? 'left-0' : 'right-0'
          }`}>
            <button
              onClick={() => {
                onReply(message);
                setShowMenu(false);
              }}
              className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg hover:bg-slate-800 text-left transition-colors cursor-pointer"
            >
              <Reply className="w-3.5 h-3.5 text-indigo-400" />
              Reply
            </button>
            {message.content && (
              <button
                onClick={handleCopy}
                className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg hover:bg-slate-800 text-left transition-colors cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5 text-indigo-400" />
                Copy Text
              </button>
            )}
            {ownMessage && message.messageType === 'TEXT' && (
              <button
                onClick={() => {
                  onStartEdit(message);
                  setShowMenu(false);
                }}
                className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg hover:bg-slate-800 text-left transition-colors cursor-pointer"
              >
                <Edit2 className="w-3.5 h-3.5 text-indigo-400" />
                Edit
              </button>
            )}
            {ownMessage && (
              <button
                onClick={() => {
                  onDelete(message.id);
                  setShowMenu(false);
                }}
                className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg hover:bg-red-500/10 hover:text-red-400 text-left transition-colors cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5 text-red-500" />
                Delete
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default MessageBubble;
