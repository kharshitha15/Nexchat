import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useChat } from '../context/ChatContext';
import api from '../services/api';
import { Search, Plus, Settings, LogOut, MessageSquare, Shield, Users, Check, CheckCheck } from 'lucide-react';

const Sidebar = ({ onOpenProfileModal, onOpenGroupModal, onOpenSettingsModal }) => {
  const { user, logout } = useAuth();
  const { chats, activeChat, selectChat, createDirectChat } = useChat();

  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [searching, setSearching] = useState(false);

  // Search users on query change
  useEffect(() => {
    if (searchQuery.trim().length < 1) {
      setSearchResults([]);
      setSearching(false);
      return;
    }

    setSearching(true);
    const delayDebounce = setTimeout(async () => {
      try {
        const res = await api.get(`/users/search?q=${searchQuery}`);
        setSearchResults(res.data);
      } catch (err) {
        console.error(err);
      } finally {
        setSearching(false);
      }
    }, 300);

    return () => clearTimeout(delayDebounce);
  }, [searchQuery]);

  const handleSelectUser = async (targetUser) => {
    try {
      await createDirectChat(targetUser.id);
      setSearchQuery('');
      setSearchResults([]);
    } catch (err) {
      console.error(err);
    }
  };

  // Helper: Renders user avatar fallback gradient
  const renderAvatar = (url, name, size = 'w-11 h-11') => {
    if (url) {
      return (
        <img
          src={`http://localhost:8080${url}`}
          alt={name}
          className={`${size} rounded-2xl object-cover border border-slate-700/50 shadow`}
          onError={(e) => {
            e.target.onerror = null;
            e.target.src = '/default-avatar.png';
          }}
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
    // Simple hash to consistently pick colors
    const charCodeSum = name.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
    const gradient = colors[charCodeSum % colors.length];

    return (
      <div className={`${size} rounded-2xl bg-gradient-to-tr ${gradient} flex items-center justify-center font-bold text-white shadow uppercase border border-slate-700/50`}>
        {name.substring(0, 1)}
      </div>
    );
  };

  return (
    <div className="w-80 h-full flex flex-col border-r border-slate-800 bg-slate-900 text-slate-100 select-none">
      {/* Current User Header */}
      <div className="p-4 flex items-center justify-between bg-slate-950/40 border-b border-slate-800">
        <div
          onClick={onOpenProfileModal}
          className="flex items-center gap-3 cursor-pointer hover:opacity-90 group transition-all"
        >
          <div className="relative">
            {renderAvatar(user?.profilePicture, user?.username || 'User')}
            <span className="absolute bottom-[-1px] right-[-1px] w-3.5 h-3.5 bg-emerald-500 border-[2.5px] border-slate-900 rounded-full"></span>
          </div>
          <div className="text-left max-w-[120px]">
            <h3 className="font-heading font-semibold text-sm text-slate-200 truncate group-hover:text-indigo-400 transition-colors">
              {user?.username}
            </h3>
            <p className="text-[10px] text-slate-500 truncate mt-0.5">
              {user?.bio || 'Active now'}
            </p>
          </div>
        </div>

        {/* Header Toolbar */}
        <div className="flex items-center gap-1.5">
          <button
            onClick={onOpenGroupModal}
            title="Create Group"
            className="p-2 rounded-xl text-slate-400 hover:text-indigo-400 hover:bg-slate-800 transition-all outline-none cursor-pointer"
          >
            <Plus className="w-5 h-5" />
          </button>
          <button
            onClick={onOpenSettingsModal}
            title="Settings"
            className="p-2 rounded-xl text-slate-400 hover:text-indigo-400 hover:bg-slate-800 transition-all outline-none cursor-pointer"
          >
            <Settings className="w-5 h-5" />
          </button>
          <button
            onClick={logout}
            title="Log Out"
            className="p-2 rounded-xl text-slate-400 hover:text-red-400 hover:bg-red-500/10 transition-all outline-none cursor-pointer"
          >
            <LogOut className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Search Bar */}
      <div className="p-3">
        <div className="relative">
          <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-500 pointer-events-none">
            <Search className="w-4 h-4" />
          </span>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search users or start chat..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-800 bg-slate-950/60 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/10 text-slate-200 placeholder-slate-600 outline-none transition-all text-xs"
          />
        </div>
      </div>

      {/* Main Sidebar Area */}
      <div className="flex-1 overflow-y-auto">
        {/* Search Results */}
        {searchQuery.trim().length > 0 ? (
          <div className="px-2">
            <h4 className="text-[10px] uppercase font-bold tracking-wider text-slate-500 px-3 py-2">
              Users Search Results
            </h4>
            {searching ? (
              <div className="flex items-center gap-3 px-3 py-2.5 rounded-2xl mb-1">
                <div className="w-9 h-9 rounded-xl skeleton"></div>
                <div className="flex-1 space-y-1.5">
                  <div className="h-3 w-20 rounded skeleton"></div>
                  <div className="h-2 w-32 rounded skeleton"></div>
                </div>
              </div>
            ) : searchResults.length === 0 ? (
              <p className="text-xs text-slate-500 text-center py-4">No users found</p>
            ) : (
              searchResults.map((targetUser) => (
                <button
                  key={targetUser.id}
                  onClick={() => handleSelectUser(targetUser)}
                  className="w-full flex items-center gap-3 px-3 py-2.5 rounded-2xl hover:bg-slate-800/60 text-left transition-all mb-1 cursor-pointer outline-none border border-transparent focus:border-indigo-500"
                >
                  {renderAvatar(targetUser.profilePicture, targetUser.username, 'w-9 h-9')}
                  <div>
                    <h4 className="font-heading font-medium text-xs text-slate-200">
                      {targetUser.username}
                    </h4>
                    <p className="text-[10px] text-slate-500 mt-0.5 truncate max-w-[170px]">
                      {targetUser.bio || 'Available'}
                    </p>
                  </div>
                </button>
              ))
            )}
            <hr className="border-slate-800/80 my-2 mx-2" />
          </div>
        ) : null}

        {/* Chats List */}
        <div className="px-2 pb-4">
          <h4 className="text-[10px] uppercase font-bold tracking-wider text-slate-500 px-3 py-2">
            Recent Conversations
          </h4>
          {chats.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-slate-500 px-4">
              <MessageSquare className="w-8 h-8 text-slate-600 mb-2" />
              <p className="text-xs text-center">No active chats. Search users above to start a conversation!</p>
            </div>
          ) : (
            chats.map((chat) => {
              const isSelected = activeChat?.id === chat.id;
              const hasUnread = chat.unreadCount > 0;
              const otherMember = !chat.isGroup
                ? chat.members.find((m) => m.user.id !== user?.id)
                : null;
              const isOnline = !chat.isGroup && otherMember?.user.status === 'ONLINE';

              return (
                <button
                  key={chat.id}
                  onClick={() => selectChat(chat)}
                  className={`w-full flex items-center gap-3.5 px-3 py-3 rounded-2xl text-left transition-all mb-1.5 cursor-pointer outline-none border ${
                    isSelected
                      ? 'bg-gradient-premium text-white border-transparent shadow shadow-indigo-500/10'
                      : 'hover:bg-slate-800/60 border-transparent text-slate-300'
                  }`}
                >
                  {/* Avatar Section */}
                  <div className="relative flex-shrink-0">
                    {renderAvatar(chat.groupIcon, chat.name)}
                    {isOnline && (
                      <span className="absolute bottom-[-1px] right-[-1px] w-3.5 h-3.5 bg-emerald-500 border-[2.5px] border-slate-900 rounded-full"></span>
                    )}
                  </div>

                  {/* Body Info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex justify-between items-baseline mb-0.5">
                      <h4 className={`font-heading font-semibold text-xs truncate ${
                        isSelected ? 'text-white' : 'text-slate-200'
                      }`}>
                        {chat.name}
                      </h4>
                      {chat.latestMessage && (
                        <span className={`text-[10px] ${
                          isSelected ? 'text-indigo-200' : 'text-slate-500'
                        }`}>
                          {new Date(chat.latestMessage.timestamp).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      )}
                    </div>

                    <div className="flex justify-between items-center">
                      <p className={`text-[11px] truncate max-w-[150px] ${
                        isSelected ? 'text-indigo-100/90' : 'text-slate-400'
                      }`}>
                        {chat.latestMessage ? (
                          <>
                            {chat.latestMessage.sender.id === user?.id && (
                              <span className="mr-1">
                                {chat.latestMessage.isDeleted ? null : <CheckCheck className="inline w-3 h-3 text-emerald-400" />}
                              </span>
                            )}
                            {chat.latestMessage.content || 'Sent an attachment'}
                          </>
                        ) : (
                          'No messages yet'
                        )}
                      </p>

                      {/* Unread Counter Badge */}
                      {hasUnread && (
                        <span className={`flex-shrink-0 px-2 py-0.5 rounded-full text-[9px] font-bold ${
                          isSelected
                            ? 'bg-white text-indigo-600'
                            : 'bg-indigo-600 text-white'
                        }`}>
                          {chat.unreadCount}
                        </span>
                      )}
                    </div>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};

export default Sidebar;
