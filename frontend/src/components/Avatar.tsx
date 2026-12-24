import { initials } from '../format';

export function Avatar({ name, src }: { name: string; src?: string | null }) {
  return (
    <span className="avatar">
      {src ? <img src={src} alt="" /> : <span aria-hidden="true">{initials(name)}</span>}
    </span>
  );
}

export default Avatar;
