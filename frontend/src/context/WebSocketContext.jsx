import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { Client } from '@stomp/stompjs';
import { useAuth } from './AuthContext';

const WebSocketContext = createContext();

export const WebSocketProvider = ({ children }) => {
  const { user } = useAuth();
  const [connected, setConnected] = useState(false);
  const stompClientRef = useRef(null);
  const subscriptionsRef = useRef(new Map());
  const listenersRef = useRef(new Map());

  // Connect/Disconnect based on auth state
  useEffect(() => {
    if (user) {
      connect();
    } else {
      disconnect();
    }
    return () => disconnect();
  }, [user]);

  const connect = () => {
    if (stompClientRef.current) return;

    const token = localStorage.getItem('token');
    if (!token) return;

    const client = new Client({
      brokerURL: 'ws://localhost:8080/ws',
      connectHeaders: {
        Authorization: `Bearer ${token}`,
      },
      debug: (str) => {
        console.log('STOMP: ' + str);
      },
      reconnectDelay: 5000,
      heartbeatIncoming: 4000,
      heartbeatOutgoing: 4000,
    });

    client.onConnect = (frame) => {
      console.log('STOMP connected');
      setConnected(true);
      
      // Resubscribe to active subscriptions on reconnect
      subscriptionsRef.current.forEach((sub, dest) => {
        const callback = listenersRef.current.get(dest);
        if (callback) {
          const newSub = client.subscribe(dest, (message) => {
            callback(JSON.parse(message.body));
          });
          subscriptionsRef.current.set(dest, newSub);
        }
      });

      // Subscribe to global presence channels
      subscribe('/topic/presence', (presence) => {
        // Trigger listeners registered for presence
        const callback = listenersRef.current.get('/topic/presence');
        if (callback) callback(presence);
      });
    };

    client.onDisconnect = () => {
      console.log('STOMP disconnected');
      setConnected(false);
    };

    client.onStompError = (frame) => {
      console.error('STOMP error', frame);
    };

    stompClientRef.current = client;
    client.activate();
  };

  const disconnect = () => {
    if (stompClientRef.current) {
      subscriptionsRef.current.forEach((sub) => sub.unsubscribe());
      subscriptionsRef.current.clear();
      listenersRef.current.clear();
      stompClientRef.current.deactivate();
      stompClientRef.current = null;
      setConnected(false);
    }
  };

  const subscribe = (destination, callback) => {
    listenersRef.current.set(destination, callback);

    if (stompClientRef.current && connected) {
      // Unsubscribe existing first if any
      if (subscriptionsRef.current.has(destination)) {
        subscriptionsRef.current.get(destination).unsubscribe();
      }

      const subscription = stompClientRef.current.subscribe(destination, (message) => {
        callback(JSON.parse(message.body));
      });
      subscriptionsRef.current.set(destination, subscription);
      return subscription;
    }
    return null;
  };

  const unsubscribe = (destination) => {
    listenersRef.current.delete(destination);
    if (subscriptionsRef.current.has(destination)) {
      subscriptionsRef.current.get(destination).unsubscribe();
      subscriptionsRef.current.delete(destination);
    }
  };

  const publish = (destination, body) => {
    if (stompClientRef.current && connected) {
      stompClientRef.current.publish({
        destination,
        body: JSON.stringify(body),
      });
    } else {
      console.warn('STOMP client not connected, message cached/dropped');
    }
  };

  const sendTyping = (chatId, username, isTyping) => {
    publish(`/app/chat/${chatId}/typing`, { chatId, username, isTyping });
  };

  return (
    <WebSocketContext.Provider
      value={{
        connected,
        subscribe,
        unsubscribe,
        publish,
        sendTyping,
      }}
    >
      {children}
    </WebSocketContext.Provider>
  );
};

export const useWebSocket = () => useContext(WebSocketContext);
