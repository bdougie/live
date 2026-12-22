import { useEffect, useRef, useState } from 'react';
import { platforms } from '../lib/twitch.mjs';

function updateFeed(messages, event) {
  const { id, type, user, payload } = event;
  if (type === 'delete' || type === 'delete_message') {
    const target = payload?.target_id ?? event.target_id ?? payload?.message_id;
    return messages.filter((message) => message.id !== target);
  }
  if (
    type !== 'chat' ||
    typeof id !== 'string' ||
    typeof user?.name !== 'string' ||
    typeof payload?.text !== 'string' ||
    !payload.text.trim()
  )
    return messages;
  const source = String(payload.source || user.provider).toLowerCase();
  const platform = platforms.find(
    ({ name }) => name.toLowerCase() === (source === 'twitter' ? 'x' : source),
  );
  if (!platform || messages.some((message) => message.id === id)) return messages;
  return [
    ...messages.slice(-99),
    { id, platform: platform.name, author: user.name, text: payload.text },
  ];
}

export default function Chat({ room, preview }) {
  const [messages, setMessages] = useState(() => preview?.reduce(updateFeed, []) ?? []);
  const [status, setStatus] = useState('Connecting…');
  const log = useRef(null);
  const follow = useRef(true);
  useEffect(() => {
    if (!room || preview) return;
    let socket,
      timer,
      delay = 1000;
    function connect() {
      socket = new WebSocket(
        'wss://api.ninjachatter.com/stream/' + encodeURIComponent(room),
      );
      socket.onopen = () => {
        setStatus('Connected');
        delay = 1000;
      };
      socket.onmessage = ({ data }) => {
        let event;
        try {
          event = JSON.parse(data);
        } catch {
          return;
        }
        if (event && typeof event === 'object')
          setMessages((items) => updateFeed(items, event));
      };
      socket.onclose = () => {
        setStatus('Reconnecting…');
        timer = setTimeout(connect, delay + Math.random() * 500);
        delay = Math.min(delay * 2, 30000);
      };
    }
    connect();
    return () => {
      clearTimeout(timer);
      socket.onclose = null;
      socket.close();
    };
  }, [room, preview]);
  useEffect(() => {
    if (follow.current) log.current.scrollTop = log.current.scrollHeight;
  }, [messages]);
  return (
    <div className="chat">
      <div className="chatHeader">
        <h2>Live chat</h2>
        <small>{preview ? 'Preview' : room ? status : 'On platform'}</small>
      </div>
      <div
        role="log"
        aria-label="Live chat"
        ref={log}
        tabIndex={0}
        onScroll={({ currentTarget: el }) => {
          follow.current = el.scrollHeight - el.scrollTop - el.clientHeight < 30;
        }}
      >
        {!messages.length && (
          <p>
            {room ? 'Waiting for messages…' : 'Open a stream to chat with other viewers.'}
          </p>
        )}
        {messages.map(({ id, platform, author, text }) => (
          <div className="message" key={id}>
            <span data-platform={platform}>{platform}</span> <strong>{author}</strong>
            <div>{text}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
