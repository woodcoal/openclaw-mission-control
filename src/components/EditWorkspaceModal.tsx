/**
 * EditWorkspaceModal 组件
 * 
 * 用于编辑工作区的名称、图标、Slug、描述等属性
 */

'use client';

import { useState, useEffect } from 'react';
import { X, Copy, Check, RefreshCw } from 'lucide-react';
import { useTranslation } from '@/hooks/useTranslation';
import type { Workspace, WorkspaceStats } from '@/lib/types';

type WorkspaceInput = Workspace | WorkspaceStats;

interface EditWorkspaceModalProps {
  workspace: WorkspaceInput;
  onClose: () => void;
  onUpdated: (workspace: WorkspaceInput) => void;
}

export function EditWorkspaceModal({ workspace, onClose, onUpdated }: EditWorkspaceModalProps) {
  const { t } = useTranslation();
  const [name, setName] = useState(workspace.name);
  const [slug, setSlug] = useState(workspace.slug);
  const [icon, setIcon] = useState(workspace.icon);
  const [description, setDescription] = useState(workspace.description || '');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [showAllIcons, setShowAllIcons] = useState(false);

  const icons = [
    '📁', '💼', '🏢', '🚀', '💡', '🎯', '📊', '🔧', '🌟', '🏠',
    '🌍', '🎨', '💻', '📱', '🎮', '🎵', '🌈', '🔥', '⚡', '💎',
    '🎪', '🎭', '🎬', '📚', '🧪', '🎓', '🏆', '🎖️', '🌱', '🍀',
    '🌸', '🌺', '🦁', '🐼', '🦊', '🐉', '🌊', '⛰️', '🛸', '🪐',
    '💰', '📈', '🛒', '💳', '🔐', '🗄️', '📅', '⏰'
  ];

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    setIsSubmitting(true);
    setError(null);

    try {
      const res = await fetch(`/api/workspaces/${workspace.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          name: name.trim(), 
          slug: slug.trim(), 
          icon, 
          description: description.trim() || undefined 
        }),
      });

      if (res.ok) {
        const updated = await res.json();
        onUpdated(updated);
        onClose();
      } else {
        const data = await res.json();
        setError(data.error || t('errors.saveFailed'));
      }
    } catch {
      setError(t('errors.saveFailed'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCopySlug = async () => {
    const url = `${window.location.origin}/workspace/${slug}`;
    await navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleRegenerateSlug = () => {
    const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
    let newSlug = '';
    for (let i = 0; i < 8; i++) {
      newSlug += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    setSlug(newSlug);
  };

  const displayedIcons = showAllIcons ? icons : icons.slice(0, 16);

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4" onClick={onClose}>
      <div 
        className="bg-mc-bg-secondary border border-mc-border rounded-xl w-full max-w-md" 
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-mc-border">
          <h2 className="text-lg font-semibold">{t('workspace.editWorkspace')}</h2>
          <button
            onClick={onClose}
            className="p-1.5 rounded hover:bg-mc-bg-tertiary text-mc-text-secondary"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-4 space-y-4">
          {/* Icon selector */}
          <div>
            <label className="block text-sm font-medium text-mc-text mb-2">{t('workspace.icon')}</label>
            <div className="flex flex-wrap gap-2">
              {displayedIcons.map((i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => setIcon(i)}
                  className={`w-10 h-10 rounded-lg text-xl flex items-center justify-center transition-colors ${
                    icon === i 
                      ? 'bg-mc-accent/20 border-2 border-mc-accent' 
                      : 'bg-mc-bg border border-mc-border hover:border-mc-accent/50'
                  }`}
                >
                  {i}
                </button>
              ))}
            </div>
            {icons.length > 16 && (
              <button
                type="button"
                onClick={() => setShowAllIcons(!showAllIcons)}
                className="mt-2 text-sm text-mc-text-secondary hover:text-mc-accent"
              >
                {showAllIcons ? '收起' : `显示更多 (${icons.length - 16})`}
              </button>
            )}
          </div>

          {/* Name input */}
          <div>
            <label className="block text-sm font-medium text-mc-text mb-2">{t('workspace.workspaceName')}</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full bg-mc-bg border border-mc-border rounded-lg px-4 py-2 text-mc-text focus:outline-none focus:border-mc-accent"
              autoFocus
            />
          </div>

          {/* Slug input */}
          <div>
            <label className="block text-sm font-medium text-mc-text mb-2">Slug (URL)</label>
            <div className="flex items-center gap-2">
              <span className="text-mc-text-secondary text-sm whitespace-nowrap">/workspace/</span>
              <div className="flex-1 relative">
                <input
                  type="text"
                  value={slug}
                  onChange={(e) => setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''))}
                  className="w-full bg-mc-bg border border-mc-border rounded-lg px-4 py-2 text-mc-text focus:outline-none focus:border-mc-accent pr-20"
                />
                <div className="absolute right-1 top-1 bottom-1 flex items-center gap-1">
                  <button
                    type="button"
                    onClick={handleCopySlug}
                    className="p-1.5 rounded hover:bg-mc-bg-tertiary text-mc-text-secondary"
                    title="复制链接"
                  >
                    {copied ? <Check className="w-4 h-4 text-green-500" /> : <Copy className="w-4 h-4" />}
                  </button>
                  <button
                    type="button"
                    onClick={handleRegenerateSlug}
                    className="p-1.5 rounded hover:bg-mc-bg-tertiary text-mc-text-secondary"
                    title="重新生成"
                  >
                    <RefreshCw className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Description input */}
          <div>
            <label className="block text-sm font-medium text-mc-text mb-2">{t('workspace.description')}</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              className="w-full bg-mc-bg border border-mc-border rounded-lg px-4 py-2 text-mc-text focus:outline-none focus:border-mc-accent resize-none"
              placeholder={t('workspace.descriptionPlaceholder')}
            />
          </div>

          {error && (
            <div className="text-mc-accent-red text-sm">{error}</div>
          )}

          {/* Actions */}
          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-mc-text-secondary hover:text-mc-text"
            >
              {t('common.cancel')}
            </button>
            <button
              type="submit"
              disabled={!name.trim() || isSubmitting}
              className="px-6 py-2 bg-mc-accent text-mc-bg rounded-lg font-medium hover:bg-mc-accent/90 disabled:opacity-50"
            >
              {isSubmitting ? t('common.loading') : t('common.save')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
