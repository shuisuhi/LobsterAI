import React, { useCallback, useEffect, useState } from 'react';
import { XMarkIcon, ArrowDownTrayIcon, TrashIcon, PlusIcon } from '@heroicons/react/24/outline';
import type { AgentProfile } from '../../types/cowork';
import { coworkService } from '../../services/cowork';
import { i18nService } from '../../services/i18n';
import { PRESET_AGENTS } from '../../data/presetAgents';
import { SaveAgentForm } from './SaveAgentForm';
import { useSelector } from 'react-redux';
import type { RootState } from '../../store';

interface AgentMarketProps {
  onClose: () => void;
}

const showToast = (msg: string) => {
  window.dispatchEvent(new CustomEvent('app:showToast', { detail: msg }));
};

const AgentCard: React.FC<{
  agent: AgentProfile;
  onLoad: (agent: AgentProfile) => void;
  onDelete?: (agent: AgentProfile) => void;
}> = ({ agent, onLoad, onDelete }) => {
  const t = (key: string) => i18nService.t(key);
  return (
    <div className="flex items-start gap-3 p-3 rounded-lg border border-gray-100 dark:border-gray-700 bg-white dark:bg-gray-800 hover:border-blue-300 dark:hover:border-blue-600 transition-colors group">
      <div className="w-9 h-9 flex-shrink-0 flex items-center justify-center text-xl rounded-lg bg-gray-50 dark:bg-gray-700">
        {agent.icon ?? '🤖'}
      </div>
      <div className="flex-1 min-w-0">
        <div className="font-medium text-sm text-gray-900 dark:text-gray-100 truncate">{agent.name}</div>
        {agent.description && (
          <div className="text-xs text-gray-500 dark:text-gray-400 mt-0.5 line-clamp-2">{agent.description}</div>
        )}
      </div>
      <div className="flex items-center gap-1 flex-shrink-0">
        <button
          onClick={() => onLoad(agent)}
          className="flex items-center gap-1 px-2 py-1 text-xs text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/30 rounded-md transition-colors"
          title={t('agentMarketLoadAgent')}
        >
          <ArrowDownTrayIcon className="w-3.5 h-3.5" />
          {t('agentMarketLoadAgent')}
        </button>
        {onDelete && (
          <button
            onClick={() => onDelete(agent)}
            className="p-1 text-gray-400 hover:text-red-500 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-md transition-colors opacity-0 group-hover:opacity-100"
            title={t('agentMarketDeleteAgent')}
          >
            <TrashIcon className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
    </div>
  );
};

export const AgentMarket: React.FC<AgentMarketProps> = ({ onClose }) => {
  const t = (key: string) => i18nService.t(key);
  const [userAgents, setUserAgents] = useState<AgentProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [showSaveForm, setShowSaveForm] = useState(false);

  // Current cowork config for "save current" feature
  const coworkConfig = useSelector((state: RootState) => state.cowork.config);
  const activeSkillIds = useSelector((state: RootState) => state.skill?.activeSkillIds ?? []);

  const loadAgents = useCallback(async () => {
    setLoading(true);
    try {
      const agents = await coworkService.listAgentProfiles();
      setUserAgents(agents);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAgents();
  }, [loadAgents]);

  const handleLoad = useCallback(async (agent: AgentProfile) => {
    await coworkService.updateConfig({
      systemPrompt: agent.systemPrompt,
      workingDirectory: agent.workingDirectory || coworkConfig.workingDirectory,
      executionMode: agent.executionMode,
      agentEngine: agent.agentEngine,
    } as Parameters<typeof coworkService.updateConfig>[0]);

    const msg = t('agentMarketLoaded').replace('{{name}}', agent.name);
    showToast(msg);

    if (agent.source === 'preset' && !agent.workingDirectory) {
      setTimeout(() => showToast(t('agentWorkingDirHint')), 1200);
    }

    onClose();
  }, [coworkConfig.workingDirectory, onClose, t]);

  const handleDelete = useCallback(async (agent: AgentProfile) => {
    if (!window.confirm(t('agentMarketDeleteConfirm'))) return;
    const ok = await coworkService.deleteAgentProfile(agent.id);
    if (ok) {
      setUserAgents((prev) => prev.filter((a) => a.id !== agent.id));
    }
  }, [t]);

  const handleSave = useCallback(async (data: { name: string; description?: string; icon: string }) => {
    if (userAgents.length >= 50) {
      showToast(t('agentMarketLimitReached'));
      return;
    }
    const created = await coworkService.createAgentProfile({
      name: data.name,
      description: data.description,
      icon: data.icon,
      systemPrompt: coworkConfig.systemPrompt,
      workingDirectory: coworkConfig.workingDirectory,
      executionMode: coworkConfig.executionMode,
      agentEngine: coworkConfig.agentEngine,
      activeSkillIds,
    });
    if (created) {
      setUserAgents((prev) => [...prev, created]);
      setShowSaveForm(false);
      showToast(t('agentMarketSaveSuccess'));
    }
  }, [userAgents.length, coworkConfig, activeSkillIds, t]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm" onClick={onClose}>
      <div
        className="relative w-full max-w-lg bg-white dark:bg-gray-900 rounded-xl shadow-2xl border border-gray-200 dark:border-gray-700 flex flex-col max-h-[80vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100 dark:border-gray-700 flex-shrink-0">
          <h2 className="font-semibold text-base text-gray-900 dark:text-gray-100">{t('agentMarket')}</h2>
          <button
            onClick={onClose}
            className="p-1.5 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 rounded-md hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
          >
            <XMarkIcon className="w-4 h-4" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto px-4 py-3 space-y-4">
          {/* Save current config section */}
          <div>
            {!showSaveForm ? (
              <button
                onClick={() => setShowSaveForm(true)}
                className="w-full flex items-center justify-center gap-2 py-2 text-sm text-blue-600 dark:text-blue-400 border border-dashed border-blue-300 dark:border-blue-700 rounded-lg hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-colors"
              >
                <PlusIcon className="w-4 h-4" />
                {t('agentMarketSaveCurrentConfig')}
              </button>
            ) : (
              <SaveAgentForm
                onSave={handleSave}
                onCancel={() => setShowSaveForm(false)}
              />
            )}
          </div>

          {/* Built-in presets */}
          <div>
            <div className="text-xs font-medium text-gray-400 dark:text-gray-500 uppercase tracking-wider mb-2">
              {t('agentMarketPresets')}
            </div>
            <div className="space-y-2">
              {PRESET_AGENTS.map((agent) => (
                <AgentCard key={agent.id} agent={agent} onLoad={handleLoad} />
              ))}
            </div>
          </div>

          {/* My agents */}
          <div>
            <div className="text-xs font-medium text-gray-400 dark:text-gray-500 uppercase tracking-wider mb-2">
              {t('agentMarketMyAgents')}
            </div>
            {loading ? (
              <div className="py-6 text-center text-sm text-gray-400 dark:text-gray-500">...</div>
            ) : userAgents.length === 0 ? (
              <div className="py-6 text-center text-sm text-gray-400 dark:text-gray-500">
                {t('agentMarketEmptyHint')}
              </div>
            ) : (
              <div className="space-y-2">
                {userAgents.map((agent) => (
                  <AgentCard
                    key={agent.id}
                    agent={agent}
                    onLoad={handleLoad}
                    onDelete={handleDelete}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};