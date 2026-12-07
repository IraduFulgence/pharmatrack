import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useOutletContext, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, Loader2, MessageCircle, Send, Store } from 'lucide-react';
import { patientService } from '../../services/patientService';
import { PATIENT_DASHBOARD, chatSeen, formatChatTime } from '../../utils/patient';

const LIST_POLL_MS = 30000;
const CHAT_POLL_MS = 8000;
const MAX_LENGTH = 5000;

const Messages = () => {
  const { t } = useTranslation();
  const { chatId } = useParams();
  const navigate = useNavigate();
  const { refreshMessages } = useOutletContext();

  const [chats, setChats] = useState(null);
  const [listError, setListError] = useState('');
  const [messages, setMessages] = useState(null);
  const [conversation, setConversation] = useState(null);
  const [chatError, setChatError] = useState('');
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const bottomRef = useRef(null);
  const [, setSeenVersion] = useState(0); // re-render after marking a chat as read

  const loadChats = useCallback(async () => {
    try {
      const res = await patientService.getChats();
      setChats(res.data || []);
      setListError('');
    } catch (err) {
      setListError(err.message || t('patient.messages.listError', 'Could not load your conversations.'));
    }
  }, [t]);

  const loadMessages = useCallback(async () => {
    if (!chatId) return;
    try {
      const res = await patientService.getChatMessages(chatId);
      const list = res.data || [];
      setMessages(list);
      setConversation(res.conversation || null);
      setChatError('');
      // Everything up to the newest message is now read.
      chatSeen.mark(chatId, list.length ? list[list.length - 1].created_at : undefined);
      setSeenVersion((v) => v + 1);
      refreshMessages?.();
    } catch (err) {
      setChatError(err.message || t('patient.messages.chatError', 'Could not load this conversation.'));
    }
  }, [chatId, refreshMessages, t]);

  // Conversations list, refreshed now and then.
  useEffect(() => {
    loadChats();
    const timer = setInterval(loadChats, LIST_POLL_MS);
    return () => clearInterval(timer);
  }, [loadChats]);

  // The open conversation, checked for new messages every few seconds.
  useEffect(() => {
    setMessages(null);
    setConversation(null);
    setChatError('');
    if (!chatId) return undefined;
    loadMessages();
    const timer = setInterval(loadMessages, CHAT_POLL_MS);
    return () => clearInterval(timer);
  }, [chatId, loadMessages]);

  // Keep the newest message in view.
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ block: 'end' });
  }, [messages?.length]);

  const send = async (e) => {
    e.preventDefault();
    const text = draft.trim();
    if (!text || sending) return;
    setSending(true);
    try {
      await patientService.sendChatMessage(chatId, text);
      setDraft('');
      await Promise.all([loadMessages(), loadChats()]);
    } catch (err) {
      setChatError(err.message || t('patient.messages.sendError', 'Could not send your message.'));
    } finally {
      setSending(false);
    }
  };

  const seen = chatSeen.all();
  const current = (chats || []).find((c) => String(c.chat_id) === String(chatId));
  const title = conversation?.pharmacy_name || current?.pharmacy_name || t('patient.common.pharmacy', 'Pharmacy');

  return (
    <div className="max-w-6xl mx-auto">
      <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-5">{t('patient.menu.messages', 'Messages')}</h1>

      <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl overflow-hidden grid md:grid-cols-3 h-[calc(100vh-14rem)] min-h-[480px]">
        {/* Conversations */}
        <aside className={`border-r border-gray-100 dark:border-gray-800 overflow-y-auto ${chatId ? 'hidden md:block' : ''}`}>
          {chats === null && !listError && <div className="py-10 flex justify-center"><Loader2 className="animate-spin text-[#007a55]" /></div>}
          {listError && <p className="p-4 text-sm text-red-600">{listError}</p>}
          {chats && chats.length === 0 && (
            <div className="p-6 text-center text-sm text-gray-500">
              <MessageCircle size={36} className="mx-auto text-gray-300 mb-2" />
              {t('patient.messages.none', 'No conversations yet. Open a pharmacy and choose "Message the pharmacy".')}{' '}
              <Link to={`${PATIENT_DASHBOARD}/pharmacies`} className="text-[#007a55] font-medium">{t('patient.messages.findPharmacy', 'Find a pharmacy')}</Link>
            </div>
          )}
          <ul className="divide-y divide-gray-100 dark:divide-gray-800">
            {(chats || []).map((c) => {
              const unread = chatSeen.isUnread(c, seen);
              const active = String(c.chat_id) === String(chatId);
              return (
                <li key={c.chat_id}>
                  <Link
                    to={`${PATIENT_DASHBOARD}/messages/${c.chat_id}`}
                    className={`block px-4 py-3 hover:bg-gray-50 dark:hover:bg-gray-800/50 ${active ? 'bg-[#e6f4ef]/70 dark:bg-[#007a55]/10' : ''}`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className={`text-sm truncate ${unread ? 'font-bold text-gray-900 dark:text-white' : 'font-semibold text-gray-800 dark:text-gray-200'}`}>{c.pharmacy_name}</p>
                      <span className="text-[11px] text-gray-500 whitespace-nowrap">{formatChatTime(c.last_message_at || c.updated_at)}</span>
                    </div>
                    <div className="flex items-center justify-between gap-2 mt-0.5">
                      <p className={`text-xs truncate ${unread ? 'text-gray-800 dark:text-gray-200 font-medium' : 'text-gray-500'}`}>
                        {c.last_message
                          ? `${c.last_sender_role === 'PATIENT' ? `${t('patient.messages.you', 'You:')} ` : ''}${c.last_message}`
                          : t('patient.messages.noMessages', 'No messages yet')}
                      </p>
                      {unread && <span className="w-2.5 h-2.5 rounded-full bg-[#007a55] shrink-0" aria-label={t('patient.messages.unread', 'Unread')} />}
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        </aside>

        {/* Conversation */}
        <section className={`md:col-span-2 flex flex-col min-h-0 ${chatId ? '' : 'hidden md:flex'}`}>
          {!chatId ? (
            <div className="flex-grow flex flex-col items-center justify-center text-center p-6 text-sm text-gray-500">
              <MessageCircle size={44} className="text-gray-300 mb-2" />
              {t('patient.messages.choose', 'Choose a conversation to read it.')}
            </div>
          ) : (
            <>
              <header className="flex items-center gap-3 px-4 py-3 border-b border-gray-100 dark:border-gray-800">
                <button onClick={() => navigate(`${PATIENT_DASHBOARD}/messages`)} className="md:hidden text-gray-500" aria-label={t('patient.messages.back', 'Back to conversations')}>
                  <ArrowLeft size={20} />
                </button>
                <div className="w-9 h-9 rounded-full bg-[#e6f4ef] text-[#007a55] flex items-center justify-center"><Store size={18} /></div>
                <div className="min-w-0">
                  <p className="font-semibold text-gray-900 dark:text-white truncate">{title}</p>
                  {(conversation?.phone_number || current?.phone_number) && (
                    <p className="text-xs text-gray-500">{conversation?.phone_number || current?.phone_number}</p>
                  )}
                </div>
                {(conversation?.pharmacy_id || current?.pharmacy_id) && (
                  <Link
                    to={`${PATIENT_DASHBOARD}/pharmacies/${conversation?.pharmacy_id || current?.pharmacy_id}`}
                    className="ml-auto text-xs font-semibold text-[#007a55]"
                  >
                    {t('patient.messages.viewPharmacy', 'View pharmacy')}
                  </Link>
                )}
              </header>

              <div className="flex-grow overflow-y-auto p-4 space-y-3 bg-gray-50/60 dark:bg-gray-950/40">
                {messages === null && !chatError && <div className="py-10 flex justify-center"><Loader2 className="animate-spin text-[#007a55]" /></div>}
                {messages && messages.length === 0 && (
                  <p className="text-center text-sm text-gray-500 py-10">{t('patient.messages.empty', 'Ask the pharmacy about a medicine, stock or your order.')}</p>
                )}
                {(messages || []).map((m) => {
                  const mine = m.sender_role === 'PATIENT';
                  return (
                    <div key={m.message_id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
                      <div className={`max-w-[80%] rounded-2xl px-4 py-2.5 text-sm whitespace-pre-wrap break-words ${
                        mine
                          ? 'bg-[#007a55] text-white rounded-br-md'
                          : 'bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 border border-gray-200 dark:border-gray-700 rounded-bl-md'
                      }`}>
                        {!mine && m.sender_name && <p className="text-[11px] font-semibold text-[#007a55] dark:text-[#34d399] mb-0.5">{m.sender_name}</p>}
                        {m.message}
                        <p className={`mt-1 text-[10px] ${mine ? 'text-white/70' : 'text-gray-400'}`}>
                          {formatChatTime(m.created_at)}{m.edited_at ? ` · ${t('patient.messages.edited', 'edited')}` : ''}
                        </p>
                      </div>
                    </div>
                  );
                })}
                <div ref={bottomRef} />
              </div>

              {chatError && <p className="px-4 py-2 text-sm text-red-600" role="alert">{chatError}</p>}
              <form onSubmit={send} className="flex items-end gap-2 p-3 border-t border-gray-100 dark:border-gray-800">
                <textarea
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  onKeyDown={(e) => {
                    // Enter sends; Shift+Enter adds a new line.
                    if (e.key === 'Enter' && !e.shiftKey) send(e);
                  }}
                  rows={1}
                  maxLength={MAX_LENGTH}
                  placeholder={t('patient.messages.placeholder', 'Write a message…')}
                  aria-label={t('patient.messages.message', 'Message')}
                  className="flex-grow resize-none max-h-32 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl px-3 py-2.5 text-sm text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#007a55]"
                />
                <button
                  type="submit"
                  disabled={sending || !draft.trim()}
                  className="w-11 h-11 rounded-full bg-[#007a55] text-white flex items-center justify-center hover:bg-[#006646] disabled:opacity-50 shrink-0"
                  aria-label={t('patient.messages.send', 'Send')}

                >
                  {sending ? <Loader2 size={18} className="animate-spin" /> : <Send size={18} />}
                </button>
              </form>
            </>
          )}
        </section>
      </div>
    </div>
  );
};

export default Messages;
