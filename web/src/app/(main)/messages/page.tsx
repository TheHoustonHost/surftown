'use client';

import { useState, useEffect, useRef, FormEvent } from 'react';
import { useAuthStore } from '@/stores/authStore';
import { api } from '@/lib/api';
import { Send, ArrowLeft, MessageCircle as MsgIcon } from 'lucide-react';
import { ErrorBoundary } from '@/components/ui/ErrorBoundary';

interface Buddy {
  id: string;
  username: string;
  displayName: string;
  avatarUrl: string | null;
  status: string;
}

interface LastMessage {
  id: string;
  content: string;
  createdAt: string;
  senderId: string;
}

interface Conversation {
  buddy: Buddy;
  lastMessage: LastMessage | null;
  unreadCount: number;
}

interface Message {
  id: string;
  content: string;
  senderId: string;
  createdAt: string;
}

function MessagesContent() {
  const { user, token } = useAuthStore();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeChat, setActiveChat] = useState<Buddy | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [newMessage, setNewMessage] = useState('');
  const [sending, setSending] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!token) return;
    api.get<Conversation[]>('/messages/conversations')
      .then(setConversations)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [token]);

  useEffect(() => {
    if (activeChat) {
      setLoadingMessages(true);
      api.get<{ messages: Message[] }>(`/messages/${activeChat.id}`)
        .then(data => setMessages(data.messages || []))
        .catch(console.error)
        .finally(() => setLoadingMessages(false));
    }
  }, [activeChat]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loadingMessages]);

  const handleSend = async (e: FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || !activeChat || sending) return;
    setSending(true);
    try {
      const message = await api.post<Message>('/messages/', {
        receiverId: activeChat.id,
        content: newMessage.trim(),
      });
      setMessages(prev => [...prev, message]);
      setNewMessage('');
      inputRef.current?.focus();
      // Update conversation list
      setConversations(prev => prev.map(c =>
        c.buddy.id === activeChat.id
          ? { ...c, lastMessage: { id: message.id, content: message.content, createdAt: message.createdAt, senderId: message.senderId } }
          : c
      ).sort((a, b) => {
        const aTime = a.lastMessage?.createdAt || '';
        const bTime = b.lastMessage?.createdAt || '';
        return bTime.localeCompare(aTime);
      }));
    } catch (err) {
      console.error(err);
    } finally {
      setSending(false);
    }
  };

  const formatTime = (date: string) => {
    const d = new Date(date);
    const now = new Date();
    const diff = now.getTime() - d.getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return 'now';
    if (mins < 60) return `${mins}m`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `${hours}h`;
    return d.toLocaleDateString();
  };

  const formatMsgTime = (date: string) => {
    const d = new Date(date);
    if (d.toDateString() === new Date().toDateString()) {
      return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    }
    return d.toLocaleDateString([], { month: 'short', day: 'numeric' });
  };

  const getInitials = (name: string) => name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);

  if (activeChat) {
    return (
      <div className="chat-view">
        <div className="chat-header">
          <button className="btn btn-ghost" onClick={() => setActiveChat(null)}>
            <ArrowLeft size={20} />
          </button>
          <div className="chat-header-info">
            <div className="avatar-sm">
              {activeChat.avatarUrl ? (
                <img src={activeChat.avatarUrl} alt={activeChat.displayName} />
              ) : (
                getInitials(activeChat.displayName)
              )}
            </div>
            <div>
              <span className="chat-name">{activeChat.displayName}</span>
              <span className="chat-status">{activeChat.status === 'online' ? '🟢 Online' : '⚫ Offline'}</span>
            </div>
          </div>
        </div>

        <div className="chat-messages">
          {loadingMessages ? (
            <div className="loading-messages">Loading messages...</div>
          ) : messages.length === 0 ? (
            <div className="empty-chat">
              <MsgIcon size={40} />
              <p>No messages yet. Say hello!</p>
            </div>
          ) : (
            messages.map(msg => {
              const isOwn = msg.senderId === user?.id;
              return (
                <div key={msg.id} className={`message ${isOwn ? 'own' : 'other'}`}>
                  <div className="message-bubble">
                    <p>{msg.content}</p>
                    <span className="message-time">{formatMsgTime(msg.createdAt)}</span>
                  </div>
                </div>
              );
            })
          )}
          <div ref={messagesEndRef} />
        </div>

        <form className="chat-input-bar" onSubmit={handleSend}>
          <input
            ref={inputRef}
            className="input"
            value={newMessage}
            onChange={e => setNewMessage(e.target.value)}
            placeholder="Type a message..."
            disabled={sending}
          />
          <button type="submit" className="btn btn-primary" disabled={sending || !newMessage.trim()}>
            <Send size={18} />
          </button>
        </form>

        <style jsx>{`
          .chat-view {
            display: flex;
            flex-direction: column;
            height: calc(100vh - 56px - 72px);
          }
          .chat-header {
            display: flex;
            align-items: center;
            gap: 8px;
            padding: 12px 16px;
            border-bottom: 1px solid var(--border);
            background: var(--surface);
          }
          .chat-header-info {
            display: flex;
            align-items: center;
            gap: 10px;
          }
          .avatar-sm {
            width: 36px;
            height: 36px;
            border-radius: 50%;
            background: var(--primary);
            color: white;
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 13px;
            font-weight: 600;
            overflow: hidden;
          }
          .avatar-sm img {
            width: 100%;
            height: 100%;
            object-fit: cover;
          }
          .chat-name {
            display: block;
            font-weight: 600;
            font-size: 15px;
          }
          .chat-status {
            font-size: 12px;
            color: var(--text-muted);
          }
          .chat-messages {
            flex: 1;
            overflow-y: auto;
            padding: 16px;
            display: flex;
            flex-direction: column;
            gap: 8px;
          }
          .loading-messages, .empty-chat {
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            height: 100%;
            gap: 12px;
            color: var(--text-muted);
          }
          .message {
            display: flex;
          }
          .message.own {
            justify-content: flex-end;
          }
          .message.other {
            justify-content: flex-start;
          }
          .message-bubble {
            max-width: 75%;
            padding: 10px 14px;
            border-radius: 18px;
            position: relative;
          }
          .message.own .message-bubble {
            background: var(--primary);
            color: white;
            border-bottom-right-radius: 4px;
          }
          .message.other .message-bubble {
            background: var(--surface);
            border: 1px solid var(--border);
            border-bottom-left-radius: 4px;
          }
          .message-bubble p {
            font-size: 14px;
            line-height: 1.4;
            margin-bottom: 4px;
          }
          .message-time {
            font-size: 10px;
            opacity: 0.7;
            float: right;
            margin-left: 8px;
          }
          .chat-input-bar {
            display: flex;
            gap: 8px;
            padding: 12px 16px;
            border-top: 1px solid var(--border);
            background: var(--surface);
          }
          .chat-input-bar .input {
            flex: 1;
          }
        `}</style>
      </div>
    );
  }

  return (
    <div className="messages-page">
      <div className="page-header">
        <h1>💬 Messages</h1>
        <p>{conversations.length > 0 ? `${conversations.length} conversations` : 'No messages yet'}</p>
      </div>

      {loading ? (
        <div className="loading">Loading conversations...</div>
      ) : conversations.length === 0 ? (
        <div className="empty-state">
          <MsgIcon size={48} />
          <h3>No conversations yet</h3>
          <p>Add buddies and start chatting!</p>
        </div>
      ) : (
        <div className="conversations-list">
          {conversations.map(convo => (
            <div
              key={convo.buddy.id}
              className="conversation-item"
              onClick={() => setActiveChat(convo.buddy)}
            >
              <div className="avatar-md">
                {convo.buddy.avatarUrl ? (
                  <img src={convo.buddy.avatarUrl} alt={convo.buddy.displayName} />
                ) : (
                  getInitials(convo.buddy.displayName)
                )}
              </div>
              <div className="convo-info">
                <div className="convo-header">
                  <span className="convo-name">{convo.buddy.displayName}</span>
                  <span className="convo-time">
                    {convo.lastMessage ? formatTime(convo.lastMessage.createdAt) : ''}
                  </span>
                </div>
                <div className="convo-preview">
                  <p>
                    {convo.lastMessage
                      ? (convo.lastMessage.senderId === user?.id ? 'You: ' : '') + convo.lastMessage.content
                      : 'No messages yet'}
                  </p>
                  {convo.unreadCount > 0 && (
                    <span className="unread-badge">{convo.unreadCount}</span>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <style jsx>{`
        .messages-page {
          max-width: 680px;
          margin: 0 auto;
          padding: 0 16px;
        }
        .page-header {
          padding: 24px 0 16px;
        }
        .page-header h1 {
          font-size: 28px;
          margin-bottom: 4px;
        }
        .page-header p {
          color: var(--text-muted);
          font-size: 14px;
        }
        .loading {
          text-align: center;
          padding: 60px 20px;
          color: var(--text-muted);
        }
        .empty-state {
          text-align: center;
          padding: 60px 20px;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 12px;
          color: var(--text-muted);
        }
        .empty-state h3 {
          font-size: 18px;
          color: var(--text-primary);
        }
        .conversations-list {
          display: flex;
          flex-direction: column;
        }
        .conversation-item {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 14px 0;
          border-bottom: 1px solid var(--border);
          cursor: pointer;
          transition: background 0.15s;
        }
        .conversation-item:hover {
          background: var(--background);
          margin: 0 -16px;
          padding: 14px 16px;
        }
        .avatar-md {
          width: 50px;
          height: 50px;
          border-radius: 50%;
          background: var(--primary);
          color: white;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 16px;
          font-weight: 600;
          flex-shrink: 0;
          overflow: hidden;
        }
        .avatar-md img {
          width: 100%;
          height: 100%;
          object-fit: cover;
        }
        .convo-info {
          flex: 1;
          min-width: 0;
        }
        .convo-header {
          display: flex;
          justify-content: space-between;
          align-items: baseline;
          margin-bottom: 4px;
        }
        .convo-name {
          font-weight: 600;
          font-size: 15px;
        }
        .convo-time {
          font-size: 11px;
          color: var(--text-muted);
        }
        .convo-preview {
          display: flex;
          align-items: center;
          gap: 8px;
        }
        .convo-preview p {
          font-size: 13px;
          color: var(--text-muted);
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
          flex: 1;
        }
        .unread-badge {
          background: var(--primary);
          color: white;
          font-size: 11px;
          font-weight: 600;
          padding: 2px 7px;
          border-radius: 10px;
          flex-shrink: 0;
        }
      `}</style>
    </div>
  );
}

export default function MessagesPage() {
  return (
    <ErrorBoundary>
      <MessagesContent />
    </ErrorBoundary>
  );
}
