import { useEffect, useRef, useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { api, errMsg } from '@/lib/api';
import { useToast } from '@/lib/toast';
import { Modal } from './Modal';

/** Invite by a copyable link only. The link is created as soon as the modal opens. */
export function InviteModal({ circleId, onClose }: { circleId: string; onClose: () => void }) {
  const toast = useToast();
  const [link, setLink] = useState('');
  const started = useRef(false);

  const create = useMutation({
    mutationFn: () => api<{ invitations: { email: string | null; url: string }[] }>(`/circles/${circleId}/invitations`, { json: { link: true } }),
    onSuccess: (r) => { const l = r.invitations.find((i) => !i.email); if (l) setLink(l.url); },
  });

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    create.mutate();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const copy = async () => { await navigator.clipboard?.writeText(link).catch(() => undefined); toast('Invite link copied!', '🔗'); };

  return (
    <Modal title="Invite your people" onClose={onClose}>
      {create.isError && (
        <div role="alert">
          <p className="help err">{errMsg(create.error)}</p>
          <button className="btn light mt-3" onClick={() => create.mutate()}>Try again</button>
        </div>
      )}
      {create.isPending && <p className="help">Wrapping up your invite link…</p>}
      {link && (
        <div className="p-4 rounded-md2 bg-mint border-2 border-secondary/20">
          <p className="label">Share this link</p>
          <div className="flex gap-2"><input className="input" readOnly value={link} onFocus={(e) => e.currentTarget.select()} aria-label="Invite link" /><button className="btn green sm !h-[52px]" onClick={copy}>🔗 Copy link</button></div>
          <p className="help">Anyone with the link can join for 14 days.</p>
        </div>
      )}
    </Modal>
  );
}
