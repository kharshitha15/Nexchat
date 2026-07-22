import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import api from '../services/api';
import { useAuth } from './AuthContext';
import { useWebSocket } from './WebSocketContext';

const ChatContext = createContext();

export const ChatProvider = ({ children }) => {
  const { user } = useAuth();
  const { subscribe, unsubscribe, sendTyping: emitTypingStatus } = useWebSocket();
  const [chats, setChats] = useState([]);
  const [activeChat, setActiveChat] = useState(null);
  const [messages, setMessages] = useState([]);
  const [hasMoreMessages, setHasMoreMessages] = useState(false);
  const [page, setPage] = useState(0);
  const [typingUsers, setTypingUsers] = useState({});
  const [loadingChats, setLoadingChats] = useState(false);
  const [loadingMessages, setLoadingMessages] = useState(false);

  const activeChatRef = useRef(activeChat);

  // Sync ref to avoid closure issues in WebSocket callbacks
  useEffect(() => {
    activeChatRef.current = activeChat;
  }, [activeChat]);

  // Fetch Chats
  const fetchChats = useCallback(async () => {
    if (!user) return;
    setLoadingChats(true);
    try {
      const res = await api.get('/chats');
      setChats(res.data);
    } catch (err) {
      console.error('Failed to fetch chats', err);
    } finally {
      setLoadingChats(false);
    }
  }, [user]);

  useEffect(() => {
    fetchChats();
  }, [fetchChats]);

  // Handle new message (from WebSockets or REST response)
  const handleIncomingMessage = useCallback((msg) => {
    const active = activeChatRef.current;
    
    // Check if message belongs to active chat
    if (active && msg.chatId === active.id) {
      setMessages((prev) => {
        // Prevent duplicate appending
        if (prev.some((m) => m.id === msg.id)) return prev;
        return [...prev, msg];
      });
      // Mark as read on backend
      api.post(`/chats/${active.id}/read`).catch(console.error);
    } else {
      // Update unread count for other chats & update latest message
      setChats((prevChats) =>
        prevChats.map((c) => {
          if (c.id === msg.chatId) {
            return {
              ...c,
              unreadCount: c.unreadCount + 1,
              latestMessage: msg,
            };
          }
          return c;
        })
      );
    }

    // Put this chat to top of the sidebar list
    setChats((prevChats) => {
      const chatIndex = prevChats.findIndex((c) => c.id === msg.chatId);
      if (chatIndex <= 0) return prevChats;
      const updatedChats = [...prevChats];
      const [chatToMove] = updatedChats.splice(chatIndex, 1);
      
      // Update latest message inside moved chat
      if (chatToMove.id === msg.chatId) {
        chatToMove.latestMessage = msg;
      }
      
      return [chatToMove, ...updatedChats];
    });

    // Play notification sound if not sent by self
    if (user && msg.sender.id !== user.id) {
      const isSoundEnabled = localStorage.getItem('soundEnabled') !== 'false';
      if (isSoundEnabled) {
        try {
          const ctx = new (window.AudioContext || window.webkitAudioContext)();
          const osc1 = ctx.createOscillator();
          const osc2 = ctx.createOscillator();
          const gain = ctx.createGain();

          osc1.type = 'sine';
          osc1.frequency.setValueAtTime(587.33, ctx.currentTime); // D5
          osc1.frequency.exponentialRampToValueAtTime(880.00, ctx.currentTime + 0.15); // A5

          osc2.type = 'sine';
          osc2.frequency.setValueAtTime(880.00, ctx.currentTime); // A5
          osc2.frequency.exponentialRampToValueAtTime(1174.66, ctx.currentTime + 0.15); // D6

          gain.gain.setValueAtTime(0.12, ctx.currentTime);
          gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);

          osc1.connect(gain);
          osc2.connect(gain);
          gain.connect(ctx.destination);

          osc1.start();
          osc2.start();
          osc1.stop(ctx.currentTime + 0.35);
          osc2.stop(ctx.currentTime + 0.35);
        } catch (e) {
          console.warn('Notification sound synthesis failed', e);
        }
      }

      // Browser push notification
      if (Notification.permission === 'granted') {
        new Notification(msg.sender.username, {
          body: msg.content || 'Sent an attachment',
          icon: msg.sender.profilePicture || '/default-avatar.png',
        });
      }
    }
  }, [user]);

  // Handle edit event
  const handleMessageEdit = useCallback((editedMsg) => {
    setMessages((prev) =>
      prev.map((m) => (m.id === editedMsg.id ? editedMsg : m))
    );
  }, []);

  // Handle delete event
  const handleMessageDelete = useCallback((deletedMsg) => {
    setMessages((prev) =>
      prev.map((m) => (m.id === deletedMsg.id ? deletedMsg : m))
    );
  }, []);

  // Handle read receipt event
  const handleReadReceipt = useCallback((receipt) => {
    // If the active chat is the one marked read, we can trigger re-fetch of read statuses if needed,
    // or visually set all double checkmarks to read.
    // For simplicity, we can reload or update active message visual status.
  }, []);

  // Handle typing event
  const handleTypingEvent = useCallback((typing) => {
    const active = activeChatRef.current;
    if (active && typing.chatId === active.id && user && typing.username !== user.username) {
      setTypingUsers((prev) => ({
        ...prev,
        [typing.username]: typing.isTyping,
      }));
    }
  }, [user]);

  // Handle global presence status changes
  const handlePresenceEvent = useCallback((event) => {
    // Update offline/online statuses on active chat and sidebar chat list
    setChats((prevChats) =>
      prevChats.map((c) => {
        if (!c.isGroup) {
          const updatedMembers = c.members.map((m) => {
            if (m.user.username === event.username) {
              return {
                ...m,
                user: {
                  ...m.user,
                  status: event.status,
                  lastSeen: event.lastSeen || m.user.lastSeen,
                },
              };
            }
            return m;
          });
          return { ...c, members: updatedMembers };
        }
        return c;
      })
    );

    setActiveChat((prevActive) => {
      if (prevActive && !prevActive.isGroup) {
        const updatedMembers = prevActive.members.map((m) => {
          if (m.user.username === event.username) {
            return {
              ...m,
              user: {
                ...m.user,
                status: event.status,
                lastSeen: event.lastSeen || m.user.lastSeen,
              },
            };
          }
          return m;
        });
        return { ...prevActive, members: updatedMembers };
      }
      return prevActive;
    });
  }, []);

  // WebSocket subscriptions manager on Active Chat change
  useEffect(() => {
    if (!activeChat) return;

    const chatId = activeChat.id;

    // Subscribe to chat message topics
    subscribe(`/topic/chat/${chatId}`, handleIncomingMessage);
    subscribe(`/topic/chat/${chatId}/typing`, handleTypingEvent);
    subscribe(`/topic/chat/${chatId}/edit`, handleMessageEdit);
    subscribe(`/topic/chat/${chatId}/delete`, handleMessageDelete);
    subscribe(`/topic/chat/${chatId}/read`, handleReadReceipt);
    subscribe('/topic/presence', handlePresenceEvent);

    return () => {
      unsubscribe(`/topic/chat/${chatId}`);
      unsubscribe(`/topic/chat/${chatId}/typing`);
      unsubscribe(`/topic/chat/${chatId}/edit`);
      unsubscribe(`/topic/chat/${chatId}/delete`);
      unsubscribe(`/topic/chat/${chatId}/read`);
      unsubscribe('/topic/presence');
      setTypingUsers({});
    };
  }, [activeChat, subscribe, unsubscribe, handleIncomingMessage, handleTypingEvent, handleMessageEdit, handleMessageDelete, handleReadReceipt, handlePresenceEvent]);

  // Select Chat
  const selectChat = async (chat) => {
    setActiveChat(chat);
    setMessages([]);
    setPage(0);
    setHasMoreMessages(false);
    setLoadingMessages(true);

    try {
      const res = await api.get(`/chats/${chat.id}/messages?page=0&size=25`);
      setMessages(res.data.content.reverse()); // Show chronological order
      setHasMoreMessages(!res.data.last);

      // Clear unread count locally
      setChats((prev) =>
        prev.map((c) => (c.id === chat.id ? { ...c, unreadCount: 0 } : c))
      );
      
      // Clear unread count on server
      await api.post(`/chats/${chat.id}/read`);
    } catch (err) {
      console.error('Failed to load chat messages', err);
    } finally {
      setLoadingMessages(false);
    }
  };

  // Fetch older messages (Infinite Scroll)
  const fetchMoreMessages = async () => {
    if (!activeChat || !hasMoreMessages || loadingMessages) return;

    const nextPage = page + 1;
    try {
      const res = await api.get(`/chats/${activeChat.id}/messages?page=${nextPage}&size=25`);
      const olderMessages = res.data.content.reverse();
      setMessages((prev) => [...olderMessages, ...prev]);
      setPage(nextPage);
      setHasMoreMessages(!res.data.last);
    } catch (err) {
      console.error('Failed to fetch older messages', err);
    }
  };

  // Create Direct Chat
  const createDirectChat = async (targetUserId) => {
    try {
      const res = await api.post(`/chats/direct/${targetUserId}`);
      const newChat = res.data;
      
      setChats((prev) => {
        if (prev.some((c) => c.id === newChat.id)) return prev;
        return [newChat, ...prev];
      });
      
      await selectChat(newChat);
      return newChat;
    } catch (err) {
      console.error('Failed to create direct chat', err);
      throw err;
    }
  };

  // Create Group Chat
  const createGroupChat = async (name, iconFile, memberIds) => {
    try {
      const formData = new FormData();
      formData.append('name', name);
      memberIds.forEach((id) => formData.append('memberIds', id));
      if (iconFile) {
        formData.append('icon', iconFile);
      }

      const res = await api.post('/chats/group', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      const newGroup = res.data;
      setChats((prev) => [newGroup, ...prev]);
      await selectChat(newGroup);
      return newGroup;
    } catch (err) {
      console.error('Failed to create group chat', err);
      throw err;
    }
  };

  // Send message
  const sendChatMessage = async (content, replyToMessageId = null) => {
    if (!activeChat) return;
    try {
      const formData = new FormData();
      formData.append('content', content);
      formData.append('messageType', 'TEXT');
      if (replyToMessageId) {
        formData.append('replyToMessageId', replyToMessageId);
      }

      await api.post(`/chats/${activeChat.id}/messages`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      // The HTTP response sends the saved message, but we also receive it on the websocket,
      // so we don't manually append it to prevent duplicate renders.
    } catch (err) {
      console.error('Failed to send text message', err);
    }
  };

  // Upload file attachment
  const sendMediaMessage = async (file, replyToMessageId = null) => {
    if (!activeChat) return;
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('messageType', 'FILE');
      if (replyToMessageId) {
        formData.append('replyToMessageId', replyToMessageId);
      }

      await api.post(`/chats/${activeChat.id}/messages`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
    } catch (err) {
      console.error('Failed to send attachment', err);
      throw err;
    }
  };

  // Edit message
  const editChatMessage = async (messageId, newContent) => {
    try {
      const formData = new FormData();
      formData.append('content', newContent);
      await api.put(`/chats/messages/${messageId}`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
    } catch (err) {
      console.error('Failed to edit message', err);
    }
  };

  // Delete message
  const deleteChatMessage = async (messageId) => {
    try {
      await api.delete(`/chats/messages/${messageId}`);
    } catch (err) {
      console.error('Failed to delete message', err);
    }
  };

  // Emit typing indicator to WebSocket
  const sendTypingStatus = (isTyping) => {
    if (activeChat && user) {
      emitTypingStatus(activeChat.id, user.username, isTyping);
    }
  };

  return (
    <ChatContext.Provider
      value={{
        chats,
        activeChat,
        messages,
        hasMoreMessages,
        typingUsers,
        loadingChats,
        loadingMessages,
        page,
        selectChat,
        fetchChats,
        fetchMoreMessages,
        createDirectChat,
        createGroupChat,
        sendChatMessage,
        sendMediaMessage,
        editChatMessage,
        deleteChatMessage,
        sendTypingStatus,
        setActiveChat,
      }}
    >
      {children}
    </ChatContext.Provider>
  );
};

export const useChat = () => useContext(ChatContext);
