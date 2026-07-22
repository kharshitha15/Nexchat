import React, { useState, useEffect } from 'react';
import { useChat } from '../context/ChatContext';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import { X, Users, FolderOpen, Download, UserPlus, UserMinus, ShieldAlert, LogOut, Check } from 'lucide-react';

const DetailPanel = ({ onClose }) => {
  const { user } = useAuth();
  const { activeChat, messages, selectChat, fetchChats } = useChat();

  const [addingMember, setAddingMember] = useState(false);
  const [memberSearchQuery, setMemberSearchQuery] = useState('');
  const [memberSearchResults, setMemberSearchResults] = useState([]);

  const isGroup = activeChat?.isGroup;
  
  // Find current user's membership role
  const currentUserRole = isGroup
    ? activeChat.members.find((m) => m.user.id === user?.id)?.role
    : 'MEMBER';
  const isAdmin = currentUserRole === 'ADMIN';

  // Search users to add as group members
  useEffect(() => {
    if (!addingMember || memberSearchQuery.trim().length < 1) {
      setMemberSearchResults([]);
      return;
    }

    const delay = setTimeout(async () => {
      try {
        const res = await api.get(`/users/search?q=${memberSearchQuery}`);
        // Filter out users who are already group members
        const currentMemberIds = activeChat.members.map((m) => m.user.id);
        const filtered = res.data.filter((u) => !currentMemberIds.includes(u.id));
        setMemberSearchResults(filtered);
      } catch (err) {
        console.error(err);
      }
    }, 200);

    return () => clearTimeout(delay);
  }, [memberSearchQuery, addingMember, activeChat]);

  // Extract shared files from loaded message history
  const sharedFiles = messages.filter((msg) => msg.fileUrl && !msg.isDeleted);

  const handleAddMember = async (targetUser) => {
    try {
      const res = await api.post(`/chats/${activeChat.id}/members`, null, {
        params: { memberIds: [targetUser.id].join(',') }
      });
      // Refresh current active chat details
      const refreshRes = await api.get(`/chats/${activeChat.id}`);
      selectChat(refreshRes.data);
      setMemberSearchQuery('');
      setMemberSearchResults([]);
      setAddingMember(false);
      fetchChats(); // Refresh sidebar chat list
    } catch (err) {
      console.error(err);
    }
  };

  const handleRemoveMember = async (memberId) => {
    if (!window.confirm('Are you sure you want to remove this participant?')) return;
    try {
      await api.delete(`/chats/${activeChat.id}/members/${memberId}`);
      const refreshRes = await api.get(`/chats/${activeChat.id}`);
      selectChat(refreshRes.data);
      fetchChats();
    } catch (err) {
      console.error(err);
    }
  };

  const handleLeaveGroup = async () => {
    if (!window.confirm('Are you sure you want to leave this group?')) return;
    try {
      await api.delete(`/chats/${activeChat.id}/members/${user.id}`);
      selectChat(null);
      fetchChats();
    } catch (err) {
      console.error(err);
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

  const renderAvatar = (url, name, size = 'w-16 h-16') => {
    if (url) {
      return (
        <img
          src={`http://localhost:8080${url}`}
          alt={name}
          className={`${size} rounded-2xl object-cover border border-slate-700/50 shadow-md`}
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
      <div className={`${size} rounded-2xl bg-gradient-to-tr ${gradient} flex items-center justify-center font-bold text-white shadow-md uppercase border border-slate-700/50`}>
        {name.substring(0, 1)}
      </div>
    );
  };

  const getPartnerBio = () => {
    if (isGroup) return '';
    const otherMember = activeChat.members.find((m) => m.user.id !== user?.id);
    return otherMember?.user.bio || 'Available';
  };

  const getPartnerEmail = () => {
    if (isGroup) return '';
    const otherMember = activeChat.members.find((m) => m.user.id !== user?.id);
    return otherMember?.user.email || '';
  };

  return (
    <div className="w-80 h-full border-l border-slate-800 bg-slate-900 text-slate-100 flex flex-col select-none relative animate-fade-in">
      {/* Detail Header */}
      <div className="h-16 px-4 border-b border-slate-800 flex items-center justify-between bg-slate-950/40">
        <h3 className="font-heading font-semibold text-sm text-slate-200">
          Details
        </h3>
        <button
          onClick={onClose}
          className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white transition-colors cursor-pointer outline-none"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-6">
        {/* Entity Card Info */}
        <div className="flex flex-col items-center text-center space-y-3">
          {renderAvatar(activeChat.groupIcon, activeChat.name, 'w-24 h-24')}
          <div>
            <h4 className="font-heading font-bold text-base text-slate-100 truncate max-w-[240px]">
              {activeChat.name}
            </h4>
            <p className="text-xs text-slate-400 mt-1">
              {isGroup ? 'Group Conversation' : 'Direct Conversation'}
            </p>
          </div>
        </div>

        {/* Bio / Description Details */}
        <div className="p-3.5 rounded-2xl bg-slate-950/40 border border-slate-800/80">
          <h5 className="text-[10px] uppercase font-bold tracking-wider text-slate-500 mb-2 font-heading">
            {isGroup ? 'Group Information' : 'User Information'}
          </h5>
          <p className="text-xs text-slate-300 leading-relaxed">
            {isGroup ? 'A secure channel to collaborate and chat.' : getPartnerBio()}
          </p>
          {!isGroup && getPartnerEmail() && (
            <p className="text-[10px] text-slate-500 mt-2 truncate">
              {getPartnerEmail()}
            </p>
          )}
        </div>

        {/* Group Members Section */}
        {isGroup && (
          <div className="space-y-3">
            <div className="flex justify-between items-center">
              <h5 className="text-[10px] uppercase font-bold tracking-wider text-slate-500 font-heading flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5" />
                Group Participants ({activeChat.members.length})
              </h5>
              {isAdmin && (
                <button
                  onClick={() => setAddingMember(!addingMember)}
                  className={`p-1 rounded-lg transition-colors cursor-pointer outline-none ${
                    addingMember ? 'text-indigo-400 bg-indigo-500/10' : 'text-slate-400 hover:text-indigo-400 hover:bg-slate-800'
                  }`}
                  title="Add Member"
                >
                  <UserPlus className="w-4 h-4" />
                </button>
              )}
            </div>

            {/* Dynamic Add Member Input panel */}
            {addingMember && (
              <div className="p-2.5 rounded-xl border border-indigo-500/20 bg-indigo-950/10 space-y-2">
                <input
                  type="text"
                  value={memberSearchQuery}
                  onChange={(e) => setMemberSearchQuery(e.target.value)}
                  placeholder="Type username..."
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-800 bg-slate-950/80 focus:border-indigo-500 text-[11px] outline-none text-slate-200"
                />
                {memberSearchResults.length > 0 && (
                  <div className="max-h-28 overflow-y-auto space-y-1.5">
                    {memberSearchResults.map((u) => (
                      <button
                        key={u.id}
                        onClick={() => handleAddMember(u)}
                        className="w-full flex items-center gap-2 p-1.5 rounded-lg hover:bg-slate-800 text-left text-[10px] text-slate-300 hover:text-white transition-colors outline-none cursor-pointer"
                      >
                        <Check className="w-3 h-3 text-indigo-400" />
                        {u.username}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Members List */}
            <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
              {activeChat.members.map((member) => (
                <div
                  key={member.user.id}
                  className="flex items-center justify-between p-2 rounded-xl bg-slate-950/20 border border-slate-800/40"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    {renderAvatar(member.user.profilePicture, member.user.username, 'w-8 h-8')}
                    <div className="text-left min-w-0">
                      <span className="text-xs font-semibold text-slate-200 truncate block">
                        {member.user.username}
                      </span>
                      {member.role === 'ADMIN' && (
                        <span className="inline-flex items-center gap-0.5 text-[8px] font-bold text-amber-500 uppercase tracking-wide">
                          <ShieldAlert className="w-2.5 h-2.5" /> Admin
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Remove Button for Admins */}
                  {isAdmin && member.user.id !== user?.id && (
                    <button
                      onClick={() => handleRemoveMember(member.user.id)}
                      className="p-1 rounded-lg text-slate-500 hover:text-red-400 hover:bg-red-500/10 transition-colors cursor-pointer outline-none"
                      title="Remove participant"
                    >
                      <UserMinus className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Shared Files List */}
        <div className="space-y-3">
          <h5 className="text-[10px] uppercase font-bold tracking-wider text-slate-500 font-heading flex items-center gap-1.5">
            <FolderOpen className="w-3.5 h-3.5" />
            Shared Files ({sharedFiles.length})
          </h5>
          {sharedFiles.length === 0 ? (
            <p className="text-xs text-slate-500 italic text-center py-4">No shared files found</p>
          ) : (
            <div className="space-y-2 max-h-44 overflow-y-auto pr-1">
              {sharedFiles.map((file) => (
                <div
                  key={file.id}
                  className="flex items-center justify-between p-2 rounded-xl bg-slate-950/20 border border-slate-800/40"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <div className="p-1.5 rounded-lg bg-indigo-500/10 text-indigo-400 flex-shrink-0">
                      <FolderOpen className="w-4 h-4" />
                    </div>
                    <div className="text-left min-w-0">
                      <span className="text-xs text-slate-200 truncate block max-w-[150px]">
                        {file.fileName}
                      </span>
                      <span className="text-[8px] text-slate-500 block">
                        {new Date(file.timestamp).toLocaleDateString()}
                      </span>
                    </div>
                  </div>
                  <button
                    onClick={() => handleDownload(file.fileUrl, file.fileName)}
                    className="p-1 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white transition-colors cursor-pointer outline-none"
                    title="Download file"
                  >
                    <Download className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Group Actions (Leave group) */}
        {isGroup && (
          <button
            onClick={handleLeaveGroup}
            className="w-full flex items-center justify-center gap-2.5 py-3 rounded-xl border border-red-500/25 bg-red-500/5 hover:bg-red-500/10 text-red-400 font-semibold text-xs transition-colors cursor-pointer outline-none"
          >
            <LogOut className="w-4 h-4" />
            Leave Group Channel
          </button>
        )}
      </div>
    </div>
  );
};

export default DetailPanel;
