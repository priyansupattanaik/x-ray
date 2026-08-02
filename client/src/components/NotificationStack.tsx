interface NotificationStackProps {
  messages: string[];
}

export function NotificationStack({ messages }: NotificationStackProps) {
  return (
    <div className="notification-stack" aria-live="polite">
      {messages.map((message, index) => <div key={`${message}-${index}`} className="toast"><i className="led amber" />{message}</div>)}
    </div>
  );
}
