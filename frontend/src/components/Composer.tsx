import { useRef, useState } from 'react';
import { api } from '../api';
import { Notice } from './States';

const MAX_LENGTH = 1000;

export function Composer({ receiverId, receiverName }: { receiverId: string; receiverName: string }) {
  const [content, setContent] = useState('');
  const [image, setImage] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent'>('idle');
  const [error, setError] = useState<string | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  const pickImage = (file: File | null) => {
    setImage(file);
    if (preview) URL.revokeObjectURL(preview);
    setPreview(file ? URL.createObjectURL(file) : null);
  };

  const reset = () => {
    setContent('');
    pickImage(null);
    if (fileInput.current) fileInput.current.value = '';
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);

    if (!content.trim() && !image) {
      setError('Write something or attach an image first.');
      return;
    }

    setStatus('sending');
    try {
      await api.sendMessage(receiverId, content.trim(), image);
      setStatus('sent');
      reset();
    } catch (problem) {
      setStatus('idle');
      setError(problem instanceof Error ? problem.message : 'The message did not go through.');
    }
  };

  if (status === 'sent') {
    return (
      <div className="card stack">
        <h3>Message sent</h3>
        <p className="copy">
          {receiverName} will see it in their inbox without knowing it came from you.
        </p>
        <div>
          <button className="button" type="button" onClick={() => setStatus('idle')}>
            Send another
          </button>
        </div>
      </div>
    );
  }

  return (
    <form className="card form" onSubmit={submit}>
      <div className="field">
        <label className="label" htmlFor="message">
          Write to {receiverName}
        </label>
        <textarea
          id="message"
          className="textarea"
          placeholder="Say the thing you would never say with your name on it."
          value={content}
          maxLength={MAX_LENGTH}
          onChange={(event) => setContent(event.target.value)}
        />
      </div>

      {preview && (
        <div className="preview">
          <img src={preview} alt="Selected attachment preview" />
          <div className="stack" style={{ gap: 4 }}>
            <span className="small">{image?.name}</span>
            <button type="button" className="link-button small" onClick={() => pickImage(null)}>
              Remove image
            </button>
          </div>
        </div>
      )}

      {error && <Notice tone="error">{error}</Notice>}

      <div className="form-foot">
        <label className="attach">
          <input
            ref={fileInput}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={(event) => pickImage(event.target.files?.[0] ?? null)}
          />
          <span className="attach-pill">Attach an image</span>
        </label>

        <div className="form-foot" style={{ gap: 14 }}>
          <span className="counter">
            {content.length}/{MAX_LENGTH}
          </span>
          <button className="button button-primary" type="submit" disabled={status === 'sending'}>
            {status === 'sending' ? 'Sending…' : 'Send anonymously'}
          </button>
        </div>
      </div>
    </form>
  );
}

export default Composer;
