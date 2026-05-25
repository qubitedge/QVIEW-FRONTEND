import { api } from './api';
import { startFaceMonitoring } from './faceDetection';

export const startProctoring = (
  interviewId: string,
  videoElement: HTMLVideoElement | null,
  canvasElement: HTMLCanvasElement | null,
  onViolationLogged: (count: number, reason: string) => void,
  onTerminated: (reason: string) => void,
  onCalibrationProgress?: (progress: number) => void,
  onCalibrated?: (baseline: { horizontal: number; vertical: number }) => void
): { stopAll: () => void } => {
  
  let stopFaceMonitoring: (() => void) | null = null;
  let isTerminated = false;

  const logViolation = async (type: string) => {
    if (isTerminated) return;
    
    try {
      const response = await api.post('/proctor/violation', {
        interview_id: interviewId,
        type
      });

      if (response.violations_count !== undefined) {
        onViolationLogged(response.violations_count, type);
      }

      if (response.failed) {
        isTerminated = true;
        onTerminated(response.reason || type);
      }
    } catch (error) {
      console.error('Failed to log violation:', error);
    }
  };

  // 1. Tab Switch (Visibility)
  const handleVisibilityChange = () => {
    if (document.hidden) {
      logViolation('tab_switch');
    }
  };
  document.addEventListener('visibilitychange', handleVisibilityChange);

  // 2. Fullscreen Exit
  const handleFullscreenChange = () => {
    if (!document.fullscreenElement) {
      logViolation('fullscreen_exit');
    }
  };
  document.addEventListener('fullscreenchange', handleFullscreenChange);

  // 3. Copy/Paste
  const handlePaste = () => {
    logViolation('copy_paste');
  };
  document.addEventListener('paste', handlePaste);

  // 4. Face Monitoring
  if (videoElement) {
    stopFaceMonitoring = startFaceMonitoring(
      videoElement,
      canvasElement,
      (type) => {
        logViolation(type);
      },
      onCalibrationProgress,
      onCalibrated
    );
  }

  // Return cleanup function
  return {
    stopAll: () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      document.removeEventListener('paste', handlePaste);
      if (stopFaceMonitoring) {
        stopFaceMonitoring();
      }
    }
  };
};


