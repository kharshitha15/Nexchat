import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useChat } from '../context/ChatContext';
import api from '../services/api';
import Sidebar from '../components/Sidebar';
import ChatWindow from '../components/ChatWindow';
import DetailPanel from '../components/DetailPanel';
import { X, User, Image, Plus, Check, Settings, Shield, Bell, Moon, Sun, Info } from 'lucide-react';

const ChatDashboard = () => {
  const { user, updateProfile, theme, toggleTheme } = useAuth();
  const { activeChat, createGroupChat } = useChat();

  const [rightPanelOpen, setRightPanelOpen] = useState(false);

  // Modals state
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [groupModalOpen, setGroupModalOpen] = useState(false);
  const [settingsModalOpen, setSettingsModalOpen] = useState(false);

  // Profile Edit fields
  const [bio, setBio] = useState(user?.bio || '');
  const [avatarFile, setAvatarFile] = useState(null);
  const [avatarPreview, setAvatarPreview] = useState(null);
  const [updatingProfile, setUpdatingProfile] = useState(false);

  // Group Create fields
  const [groupName, setGroupName] = useState('');
  const [groupIconFile, setGroupIconFile] = useState(null);
  const [groupIconPreview, setGroupIconPreview] = useState(null);
  const [groupSearchQuery, setGroupSearchQuery] = useState('');
  const [groupSearchResults, setGroupSearchResults] = useState([]);
  const [selectedUserIds, setSelectedUserIds] = useState([]);
  const [creatingGroup, setCreatingGroup] = useState(false);

  // Settings fields
  const [soundEnabled, setSoundEnabled] = useState(localStorage.getItem('soundEnabled') !== 'false');
  const [backgroundTheme, setBackgroundTheme] = useState(localStorage.getItem('chatBackground') || 'bg-slate-950');

  useEffect(() => {
    setBio(user?.bio || '');
  }, [user]);

  // Sync settings parameters
  useEffect(() => {
    localStorage.setItem('soundEnabled', soundEnabled.toString());
  }, [soundEnabled]);

  useEffect(() => {
    localStorage.setItem('chatBackground', backgroundTheme);
  }, [backgroundTheme]);

  // Fetch users for group creation search
  useEffect(() => {
    if (!groupModalOpen) return;
    
    // If empty search query, show some default users or empty list
    const fetchUsers = async () => {
      try {
        const res = await api.get(`/users/search?q=${groupSearchQuery}`);
        setGroupSearchResults(res.data);
      } catch (err) {
        console.error(err);
      }
    };
    
    const timeout = setTimeout(fetchUsers, 200);
    return () => clearTimeout(timeout);
  }, [groupSearchQuery, groupModalOpen]);

  const handleProfileSubmit = async (e) => {
    e.preventDefault();
    setUpdatingProfile(true);
    try {
      await updateProfile(bio, avatarFile);
      setProfileModalOpen(false);
      setAvatarFile(null);
      setAvatarPreview(null);
    } catch (err) {
      alert(err);
    } finally {
      setUpdatingProfile(false);
    }
  };

  const handleGroupSubmit = async (e) => {
    e.preventDefault();
    if (!groupName.trim()) return;
    if (selectedUserIds.length === 0) {
      alert('Please select at least one member to add.');
      return;
    }
    
    setCreatingGroup(true);
    try {
      await createGroupChat(groupName, groupIconFile, selectedUserIds);
      setGroupName('');
      setSelectedUserIds([]);
      setGroupIconFile(null);
      setGroupIconPreview(null);
      setGroupModalOpen(false);
    } catch (err) {
      alert('Failed to create group');
    } finally {
      setCreatingGroup(false);
    }
  };

  const toggleSelectUser = (id) => {
    setSelectedUserIds((prev) =>
      prev.includes(id) ? prev.filter((userId) => userId !== id) : [...prev, id]
    );
  };

  const handleAvatarFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setAvatarFile(file);
      setAvatarPreview(URL.createObjectURL(file));
    }
  };

  const handleGroupIconFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setGroupIconFile(file);
      setGroupIconPreview(URL.createObjectURL(file));
    }
  };

  return (
    <div className="h-screen w-screen flex bg-slate-950 overflow-hidden font-sans relative">
      
      {/* 1. Left Sidebar */}
      <Sidebar
        onOpenProfileModal={() => setProfileModalOpen(true)}
        onOpenGroupModal={() => setGroupModalOpen(true)}
        onOpenSettingsModal={() => setSettingsModalOpen(true)}
      />

      {/* 2. Center Chat window */}
      <div className={`flex-1 h-full flex flex-col transition-all duration-300 ${backgroundTheme}`}>
        <ChatWindow
          rightPanelOpen={rightPanelOpen}
          onToggleRightPanel={() => setRightPanelOpen(!rightPanelOpen)}
        />
      </div>

      {/* 3. Right Information panel */}
      {rightPanelOpen && activeChat && (
        <DetailPanel onClose={() => setRightPanelOpen(false)} />
      )}

      {/* MODAL 1: Profile Customization Modal */}
      {profileModalOpen && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-sm animate-fade-in">
          <div className="w-full max-w-sm mx-4 bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-2xl relative">
            <button
              onClick={() => setProfileModalOpen(false)}
              className="absolute top-4 right-4 p-1.5 rounded-lg bg-slate-950/40 hover:bg-slate-800 text-slate-400 hover:text-white transition-colors cursor-pointer outline-none"
            >
              <X className="w-4.5 h-4.5" />
            </button>
            <h3 className="font-heading font-bold text-lg text-slate-100 mb-5">
              Edit Profile
            </h3>
            
            <form onSubmit={handleProfileSubmit} className="space-y-5">
              {/* Avatar Uploader */}
              <div className="flex flex-col items-center gap-3">
                <div className="relative group cursor-pointer" onClick={() => document.getElementById('avatar-input').click()}>
                  {avatarPreview ? (
                    <img src={avatarPreview} alt="Preview" className="w-20 h-20 rounded-2xl object-cover border border-slate-700 shadow" />
                  ) : user?.profilePicture ? (
                    <img src={`http://localhost:8080${user.profilePicture}`} alt="Avatar" className="w-20 h-20 rounded-2xl object-cover border border-slate-700 shadow" />
                  ) : (
                    <div className="w-20 h-20 rounded-2xl bg-indigo-600/10 text-indigo-400 flex items-center justify-center border border-dashed border-indigo-500/50">
                      <Image className="w-8 h-8" />
                    </div>
                  )}
                  <div className="absolute inset-0 bg-slate-950/60 rounded-2xl opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                    <span className="text-[10px] text-white font-semibold uppercase tracking-wider">Change</span>
                  </div>
                </div>
                <input
                  type="file"
                  id="avatar-input"
                  onChange={handleAvatarFileChange}
                  accept="image/*"
                  className="hidden"
                />
                <span className="text-[10px] text-slate-500">Suggested size: square PNG/JPEG (max 5MB)</span>
              </div>

              {/* Bio Field */}
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">
                  Personal Biography (Bio)
                </label>
                <textarea
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder="Hey there! I am using ChatApp."
                  maxLength={120}
                  className="w-full px-3.5 py-3 rounded-xl border border-slate-800 bg-slate-950/60 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/10 text-slate-200 placeholder-slate-700 outline-none transition-all text-xs resize-none h-20"
                />
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={updatingProfile}
                className="w-full py-3 rounded-xl bg-gradient-premium hover:opacity-95 text-white font-semibold text-xs transition-all shadow-md shadow-indigo-500/15 cursor-pointer outline-none flex items-center justify-center gap-2"
              >
                {updatingProfile ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    Saving Changes...
                  </>
                ) : (
                  'Save Profile'
                )}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: Create Group Modal */}
      {groupModalOpen && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-sm animate-fade-in">
          <div className="w-full max-w-sm mx-4 bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-2xl relative max-h-[90vh] flex flex-col">
            <button
              onClick={() => setGroupModalOpen(false)}
              className="absolute top-4 right-4 p-1.5 rounded-lg bg-slate-950/40 hover:bg-slate-800 text-slate-400 hover:text-white transition-colors cursor-pointer outline-none"
            >
              <X className="w-4.5 h-4.5" />
            </button>
            <h3 className="font-heading font-bold text-lg text-slate-100 mb-4 flex-shrink-0">
              Create New Group
            </h3>

            <form onSubmit={handleGroupSubmit} className="space-y-4 overflow-y-auto flex-1 pr-1">
              {/* Group Icon Uploader */}
              <div className="flex flex-col items-center gap-2">
                <div className="relative group cursor-pointer" onClick={() => document.getElementById('group-icon-input').click()}>
                  {groupIconPreview ? (
                    <img src={groupIconPreview} alt="Preview" className="w-16 h-16 rounded-2xl object-cover border border-slate-700 shadow" />
                  ) : (
                    <div className="w-16 h-16 rounded-2xl bg-indigo-600/10 text-indigo-400 flex items-center justify-center border border-dashed border-indigo-500/50">
                      <Image className="w-6 h-6" />
                    </div>
                  )}
                  <div className="absolute inset-0 bg-slate-950/60 rounded-2xl opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                    <span className="text-[9px] text-white font-semibold uppercase tracking-wider">Upload</span>
                  </div>
                </div>
                <input
                  type="file"
                  id="group-icon-input"
                  onChange={handleGroupIconFileChange}
                  accept="image/*"
                  className="hidden"
                />
              </div>

              {/* Group Name */}
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">
                  Group Name
                </label>
                <input
                  type="text"
                  value={groupName}
                  onChange={(e) => setGroupName(e.target.value)}
                  placeholder="E.g., Team Alpha"
                  required
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-800 bg-slate-950/60 focus:border-indigo-500 text-xs text-slate-200"
                />
              </div>

              {/* Search members */}
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">
                  Select Members ({selectedUserIds.length} selected)
                </label>
                <input
                  type="text"
                  value={groupSearchQuery}
                  onChange={(e) => setGroupSearchQuery(e.target.value)}
                  placeholder="Search participants by username..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-800 bg-slate-950/60 focus:border-indigo-500 text-xs text-slate-200 mb-2"
                />
                
                {/* Search Results list with checkboxes */}
                <div className="space-y-1 max-h-36 overflow-y-auto pr-1">
                  {groupSearchResults.length === 0 ? (
                    <p className="text-[10px] text-slate-500 italic text-center py-2">No users found</p>
                  ) : (
                    groupSearchResults.map((u) => {
                      const isSelected = selectedUserIds.includes(u.id);
                      return (
                        <div
                          key={u.id}
                          onClick={() => toggleSelectUser(u.id)}
                          className={`flex items-center justify-between p-2 rounded-xl border text-[11px] font-medium cursor-pointer transition-all ${
                            isSelected
                              ? 'border-indigo-500/40 bg-indigo-500/5 text-white'
                              : 'border-slate-800/40 hover:bg-slate-800 text-slate-400 hover:text-slate-200'
                          }`}
                        >
                          <span>{u.username}</span>
                          <div className={`w-4.5 h-4.5 rounded-md border flex items-center justify-center transition-all ${
                            isSelected
                              ? 'border-indigo-500 bg-indigo-500 text-white'
                              : 'border-slate-700 bg-slate-950'
                          }`}>
                            {isSelected && <Check className="w-3 h-3" />}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>

              {/* Submit Group */}
              <button
                type="submit"
                disabled={creatingGroup}
                className="w-full py-3 rounded-xl bg-gradient-premium hover:opacity-95 text-white font-semibold text-xs transition-all shadow-md shadow-indigo-500/15 cursor-pointer outline-none flex items-center justify-center gap-2 flex-shrink-0"
              >
                {creatingGroup ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    Creating Group...
                  </>
                ) : (
                  'Create Group Channel'
                )}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 3: Settings Modal */}
      {settingsModalOpen && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-sm animate-fade-in">
          <div className="w-full max-w-sm mx-4 bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-2xl relative">
            <button
              onClick={() => setSettingsModalOpen(false)}
              className="absolute top-4 right-4 p-1.5 rounded-lg bg-slate-950/40 hover:bg-slate-800 text-slate-400 hover:text-white transition-colors cursor-pointer outline-none"
            >
              <X className="w-4.5 h-4.5" />
            </button>
            <h3 className="font-heading font-bold text-lg text-slate-100 mb-5 flex items-center gap-2.5">
              <Settings className="w-5 h-5 text-indigo-400" />
              Settings
            </h3>

            <div className="space-y-6">
              {/* Theme Settings */}
              <div className="flex justify-between items-center pb-4 border-b border-slate-800">
                <div>
                  <h4 className="text-xs font-semibold text-slate-200">Interface Theme</h4>
                  <p className="text-[10px] text-slate-500 mt-0.5">Toggle between Dark and Light mode</p>
                </div>
                <button
                  onClick={toggleTheme}
                  className="p-2 rounded-xl border border-slate-800 bg-slate-950 hover:bg-slate-800 text-indigo-400 transition-colors cursor-pointer"
                >
                  {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
                </button>
              </div>

              {/* Sound Notifications Settings */}
              <div className="flex justify-between items-center pb-4 border-b border-slate-800">
                <div>
                  <h4 className="text-xs font-semibold text-slate-200">Alert Sound</h4>
                  <p className="text-[10px] text-slate-500 mt-0.5">Play dynamic sound on new messages</p>
                </div>
                <button
                  onClick={() => setSoundEnabled(!soundEnabled)}
                  className={`w-11 h-6 rounded-full transition-colors relative cursor-pointer outline-none ${
                    soundEnabled ? 'bg-indigo-600' : 'bg-slate-850'
                  }`}
                >
                  <span className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-transform ${
                    soundEnabled ? 'right-1' : 'left-1'
                  }`} />
                </button>
              </div>

              {/* Background Theme Settings */}
              <div className="space-y-2.5">
                <div>
                  <h4 className="text-xs font-semibold text-slate-200">Chat Background</h4>
                  <p className="text-[10px] text-slate-500 mt-0.5">Select your messaging backdrop theme</p>
                </div>
                <div className="grid grid-cols-4 gap-2">
                  {[
                    { id: 'bg-slate-950', name: 'Dark Slate' },
                    { id: 'bg-indigo-950/90', name: 'Indigo' },
                    { id: 'bg-slate-900', name: 'Charcoal' },
                    { id: 'bg-teal-950/70', name: 'Muted Teal' },
                  ].map((color) => (
                    <button
                      key={color.id}
                      onClick={() => setBackgroundTheme(color.id)}
                      className={`h-9 rounded-xl border flex items-center justify-center text-[9px] font-bold select-none cursor-pointer transition-all ${
                        backgroundTheme === color.id
                          ? 'border-indigo-500 bg-indigo-500/10 text-indigo-400 font-bold'
                          : 'border-slate-800 bg-slate-950 text-slate-500 hover:text-slate-300'
                      }`}
                    >
                      {color.name}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ChatDashboard;
