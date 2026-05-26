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

  // Only Face Monitoring is active — tab switching and screenshot detection are disabled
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

  // Return cleanup function and manual logger
  return {
    stopAll: () => {
      if (stopFaceMonitoring) {
        stopFaceMonitoring();
      }
    },
    logViolation
  };
};



