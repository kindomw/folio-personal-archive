import { useEffect, useRef, useState } from 'react';
import {
  Download,
  HardDrive,
  RotateCcw,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { CreativeProject, SPRING_TRANSITION, TaskItem } from '../types';
import { BorderGlow } from './BorderGlow';
import HoldButton from './micro/HoldButton';
import {
  PersistedWorkspace,
  exportWorkspaceBackupJson,
  getBlobStoreCount,
  parseWorkspaceBackupJson,
} from '../utils/storage';
import { getTodayISO } from '../utils/dateUtils';

interface DataBackupModalProps {
  isOpen: boolean;
  projects: CreativeProject[];
  tasks: TaskItem[];
  activeModuleByProject: Record<string, string>;
  isDemoMode: boolean;
  onClose: () => void;
  onImportWorkspace: (workspace: PersistedWorkspace) => void;
  onClearToEmpty: () => void;
  onResetToDemo: () => void;
  onNotify: (msg: string) => void;
}

export function DataBackupModal({
  isOpen,
  projects,
  tasks,
  activeModuleByProject,
  isDemoMode,
  onClose,
  onImportWorkspace,
  onClearToEmpty,
  onResetToDemo,
  onNotify,
}: DataBackupModalProps) {
  const [blobCount, setBlobCount] = useState(0);
  const [isExporting, setIsExporting] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    setImportError(null);
    getBlobStoreCount().then(setBlobCount);

    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [isOpen, onClose]);

  const totalVersions = projects.reduce((sum, p) => sum + p.versions.length, 0);

  const handleExport = async () => {
    setIsExporting(true);
    try {
      const json = await exportWorkspaceBackupJson({
        projects,
        tasks,
        activeModuleByProject,
        isDemoMode,
      });
      const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `个人归档室_备份_${getTodayISO()}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      onNotify('已导出本地 JSON 备份文件');
    } catch {
      setImportError('导出备份失败，请重试');
    } finally {
      setIsExporting(false);
    }
  };

  const handleImportFile = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setImportError(null);
    try {
      const text = await fileList[0].text();
      const parsed = parseWorkspaceBackupJson(text);
      onImportWorkspace(parsed);
      onClose();
    } catch (err) {
      setImportError(
        err instanceof Error ? err.message : '导入失败，请检查文件格式'
      );
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="backup-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/18 backdrop-blur-[3px]"
        >
          <motion.div
            key="backup-card"
            onClick={(e) => e.stopPropagation()}
            initial={{ opacity: 0, scale: 0.98, y: 6 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.98, y: 6 }}
            transition={SPRING_TRANSITION}
            className="w-full max-w-[480px]"
          >
            <BorderGlow
              surface="modal"
              borderRadius={16}
              innerClassName="overflow-hidden"
            >
            {/* 头部 */}
            <div
              className="px-5 py-4 flex items-center justify-between"
              style={{ borderBottom: '1px solid rgba(0, 0, 0, 0.06)' }}
            >
              <div className="flex items-center gap-2">
                <HardDrive size={16} strokeWidth={1.75} className="text-[#0071E3]" />
                <span className="text-[14px] font-semibold text-[#1D1D1F]">
                  本地存储与数据备份
                </span>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="关闭"
                className="w-7 h-7 rounded-lg flex items-center justify-center text-[#86868B] hover:text-[#1D1D1F] hover:bg-black/[0.05] transition-colors cursor-pointer"
              >
                <X size={16} strokeWidth={1.75} />
              </button>
            </div>

            <div className="p-5 space-y-5">
              {/* 存储概览 */}
              <div className="grid grid-cols-4 gap-2 text-center">
                <BorderGlow
                  borderRadius={12}
                  backgroundColor="#F5F5F7"
                  glowRadius={12}
                  innerClassName="py-3 px-2"
                >
                  <div className="text-[18px] font-semibold text-[#1D1D1F] tabular-nums">
                    {projects.length}
                  </div>
                  <div className="text-[11px] text-[#86868B] mt-0.5">项目</div>
                </BorderGlow>
                <BorderGlow
                  borderRadius={12}
                  backgroundColor="#F5F5F7"
                  glowRadius={12}
                  innerClassName="py-3 px-2"
                >
                  <div className="text-[18px] font-semibold text-[#1D1D1F] tabular-nums">
                    {totalVersions}
                  </div>
                  <div className="text-[11px] text-[#86868B] mt-0.5">版本</div>
                </BorderGlow>
                <BorderGlow
                  borderRadius={12}
                  backgroundColor="#F5F5F7"
                  glowRadius={12}
                  innerClassName="py-3 px-2"
                >
                  <div className="text-[18px] font-semibold text-[#1D1D1F] tabular-nums">
                    {tasks.length}
                  </div>
                  <div className="text-[11px] text-[#86868B] mt-0.5">任务</div>
                </BorderGlow>
                <BorderGlow
                  borderRadius={12}
                  backgroundColor="#F5F5F7"
                  glowRadius={12}
                  innerClassName="py-3 px-2"
                >
                  <div className="text-[18px] font-semibold text-[#1D1D1F] tabular-nums">
                    {blobCount}
                  </div>
                  <div className="text-[11px] text-[#86868B] mt-0.5">本地媒体</div>
                </BorderGlow>
              </div>

              <p className="text-[12.5px] leading-[1.6] text-[#86868B]">
                你的所有项目、版本记录与上传的参考图/视频均自动持久化保存在当前浏览器的本地数据库（IndexedDB）中，不经过任何外部服务器。建议定期导出备份文件以防清理浏览器缓存。
              </p>

              {/* 导出 / 导入按钮组 */}
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  disabled={isExporting}
                  onClick={handleExport}
                  className="h-10 rounded-xl bg-[#0071E3] hover:bg-[#0077ED] disabled:opacity-50 text-white text-[13px] font-medium inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Download size={15} strokeWidth={1.75} />
                  <span>{isExporting ? '正在打包…' : '导出 JSON 备份'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="h-10 rounded-xl bg-white hover:bg-[#F5F5F7] text-[#1D1D1F] text-[13px] font-medium hairline-border inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Upload size={15} strokeWidth={1.75} />
                  <span>从备份文件恢复</span>
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".json,application/json"
                  onChange={(e) => {
                    handleImportFile(e.target.files);
                    e.target.value = '';
                  }}
                  className="hidden"
                />
              </div>

              {importError && (
                <div className="rounded-lg bg-[#FDECEC] text-[#D93025] px-3 py-2 text-[12px] font-medium">
                  {importError}
                </div>
              )}

              {/* 清空示例 / 重置演示区 */}
              <div
                className="pt-4 flex flex-wrap items-center justify-between gap-2"
                style={{ borderTop: '1px solid rgba(0, 0, 0, 0.06)' }}
              >
                <HoldButton
                  backgroundColor="#FDECEC"
                  textColor="#D93025"
                  fillColor="#D93025"
                  fillTextColor="#FFFFFF"
                  size="sm"
                  radius={10}
                  holdTime={1400}
                  glow={false}
                  icon={<Trash2 size={13.5} strokeWidth={1.75} />}
                  doneLabel="已清空"
                  onTap={() => onNotify('高危操作：请长按 1.4 秒确认清空全部本地数据')}
                  onHold={() => {
                    onClose();
                    onClearToEmpty();
                  }}
                >
                  按住清空数据
                </HoldButton>

                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onResetToDemo();
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12.5px] font-medium text-[#86868B] hover:text-[#1D1D1F] hover:bg-black/[0.04] transition-colors cursor-pointer"
                >
                  <RotateCcw size={13.5} strokeWidth={1.75} />
                  <span>载入示例数据</span>
                </button>
              </div>
            </div>
            </BorderGlow>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
