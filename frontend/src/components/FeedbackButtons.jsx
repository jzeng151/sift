import { ThumbsDown, ThumbsUp } from 'lucide-react';
import { useState } from 'react';

export function FeedbackButtons({ messageId, onFeedback }) {
  const [selected, setSelected] = useState(null);

  async function vote(value) {
    setSelected(value);
    await onFeedback(messageId, value);
  }

  return (
    <div className="feedback" aria-label="Classification feedback">
      <button
        className={selected === 'up' ? 'iconButton selected' : 'iconButton'}
        type="button"
        aria-label="Classification is correct"
        title="Classification is correct"
        onClick={() => vote('up')}
      >
        <ThumbsUp size={16} />
      </button>
      <button
        className={selected === 'down' ? 'iconButton selected' : 'iconButton'}
        type="button"
        aria-label="Classification is wrong"
        title="Classification is wrong"
        onClick={() => vote('down')}
      >
        <ThumbsDown size={16} />
      </button>
    </div>
  );
}

