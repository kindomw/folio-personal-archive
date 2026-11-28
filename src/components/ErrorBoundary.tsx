import { Component, ErrorInfo, ReactNode } from 'react';
import { RefreshCw, Trash2 } from 'lucide-react';
import { clearAllPersistedData } from '../utils/storage';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = {
    hasError: false,
    errorMessage: '',
  };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error.message || '发生了未知渲染异常',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('个人归档室捕获异常：', error, info);
  }

  handleResetCache = async () => {
    await clearAllPersistedData();
    window.location.reload();
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div className="h-screen w-screen bg-[#F5F5F7] flex items-center justify-center p-6">
        <div className="bg-white rounded-2xl hairline-border max-w-[420px] w-full p-7 text-center">
          <h1 className="text-[18px] font-semibold text-[#1D1D1F]">
            页面遇到了一点小问题
          </h1>
          <p className="mt-2 text-[13px] leading-[1.6] text-[#86868B]">
            已自动保护当前视图，你可以先尝试刷新恢复；若因异常本地数据导致，可重置本地缓存。
          </p>
          {this.state.errorMessage && (
            <div className="mt-3 rounded-lg bg-[#F5F5F7] px-3 py-2 text-[11.5px] font-mono text-[#86868B] break-all">
              {this.state.errorMessage}
            </div>
          )}
          <div className="mt-6 flex items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0071E3] hover:bg-[#0077ED] text-white text-[13px] font-medium transition-colors cursor-pointer"
            >
              <RefreshCw size={14} strokeWidth={1.75} />
              <span>刷新页面</span>
            </button>
            <button
              type="button"
              onClick={this.handleResetCache}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-[#D93025] hover:bg-[#FDECEC] text-[13px] font-medium transition-colors cursor-pointer"
            >
              <Trash2 size={14} strokeWidth={1.75} />
              <span>重置本地缓存</span>
            </button>
          </div>
        </div>
      </div>
    );
  }
}
