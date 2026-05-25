import { toast } from 'sonner';

let faceapiInst: any = null;

const getFaceApi = async () => {
  if (faceapiInst) return faceapiInst;
  if (typeof window !== 'undefined') {
    faceapiInst = await import('face-api.js');
    return faceapiInst;
  }
  return null;
};

let modelsLoaded = false;

export const loadModels = async () => {
  if (modelsLoaded) return;
  try {
    const faceapi = await getFaceApi();
    if (!faceapi) return;
    // Load local lightweight TinyFaceDetector and Landmark models
    const MODEL_URL = '/models';
    await faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_URL);
    await faceapi.nets.faceLandmark68Net.loadFromUri(MODEL_URL);
    modelsLoaded = true;
    console.log("AIHireX Proctoring: Face detection and landmark models loaded successfully.");
  } catch (error) {
    console.error('AIHireX Proctoring: Failed to load face detection models:', error);
    toast.error("Failed to load local facial proctoring models.");
  }
};

// Premium visual HUD overlay style helper
const drawHUD = (
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string,
  label: string,
  noseTip?: { x: number; y: number },
  horizRatio?: number,
  vertRatio?: number,
  isCalibrated?: boolean
) => {
  ctx.strokeStyle = color;
  ctx.lineWidth = 3;
  
  // 1. Draw corner brackets
  const len = Math.min(20, w * 0.2);
  
  // Top-Left
  ctx.beginPath();
  ctx.moveTo(x + len, y);
  ctx.lineTo(x, y);
  ctx.lineTo(x, y + len);
  ctx.stroke();
  
  // Top-Right
  ctx.beginPath();
  ctx.moveTo(x + w - len, y);
  ctx.lineTo(x + w, y);
  ctx.lineTo(x + w, y + len);
  ctx.stroke();
  
  // Bottom-Left
  ctx.beginPath();
  ctx.moveTo(x + len, y + h);
  ctx.lineTo(x, y + h);
  ctx.lineTo(x, y + h - len);
  ctx.stroke();
  
  // Bottom-Right
  ctx.beginPath();
  ctx.moveTo(x + w - len, y + h);
  ctx.lineTo(x + w, y + h);
  ctx.lineTo(x + w, y + h - len);
  ctx.stroke();

  // 2. Translucent fill
  ctx.fillStyle = color + '0a'; // ~4% opacity
  ctx.fillRect(x, y, w, h);

  // 3. Label text
  ctx.fillStyle = color;
  ctx.font = 'bold 11px monospace';
  
  // HUD text boxes
  const textWidth = label.length * 7 + 12;
  ctx.fillRect(x, y - 22, textWidth, 18);
  ctx.fillStyle = '#000000';
  ctx.fillText(label, x + 6, y - 9);

  // 4. Face mesh dots / crosshair
  if (noseTip) {
    ctx.strokeStyle = color + '22'; // ~13% opacity
    ctx.lineWidth = 1;
    // Horizontal tracking line
    ctx.beginPath();
    ctx.moveTo(x, noseTip.y);
    ctx.lineTo(x + w, noseTip.y);
    ctx.stroke();
    // Vertical tracking line
    ctx.beginPath();
    ctx.moveTo(noseTip.x, y);
    ctx.lineTo(noseTip.x, y + h);
    ctx.stroke();

    // Center tracking target
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(noseTip.x, noseTip.y, 4, 0, 2 * Math.PI);
    ctx.fill();
    ctx.strokeStyle = color;
    ctx.beginPath();
    ctx.arc(noseTip.x, noseTip.y, 10, 0, 2 * Math.PI);
    ctx.stroke();

    // Render coordinates and ratios in HUD style
    if (horizRatio !== undefined && vertRatio !== undefined) {
      ctx.fillStyle = color;
      ctx.font = '9px monospace';
      ctx.fillText(`H-DIFF: ${(horizRatio - 0.5).toFixed(3)}`, x + 6, y + h - 22);
      ctx.fillText(`V-DIFF: ${(vertRatio - 0.55).toFixed(3)}`, x + 6, y + h - 10);
      if (isCalibrated) {
        ctx.fillText("GAZE VECTOR: STABLE", x + w - 120, y + h - 10);
      } else {
        ctx.fillStyle = '#3b82f6';
        ctx.fillText("GAZE VECTOR: CALIBRATING...", x + w - 155, y + h - 10);
      }
    }
  }
};

export const startFaceMonitoring = (
  video: HTMLVideoElement,
  canvas: HTMLCanvasElement | null,
  onViolation: (type: 'no_face' | 'multiple_faces' | 'look_away_left' | 'look_away_right' | 'look_away_up' | 'look_away_down' | 'excessive_motion') => void,
  onCalibrationProgress?: (progress: number) => void,
  onCalibrated?: (baseline: { horizontal: number; vertical: number }) => void
): (() => void) => {
  
  let isStopped = false;
  let intervalId: any = null;
  
  // Track consecutive violation counts to avoid noisy reports
  let consecutiveNoFace = 0;
  let consecutiveMultipleFaces = 0;
  let consecutiveLookAway = 0;

  // Keep track of the last face position to detect sudden jerky motions
  let lastFaceCenter: { x: number; y: number } | null = null;

  // Gaze Calibration State
  let isCalibrated = false;
  let baselineHorizontal = 0.5;
  let baselineVertical = 0.55;
  const calibrationHorizontals: number[] = [];
  const calibrationVerticals: number[] = [];
  const CALIBRATION_REQUIRED_FRAMES = 10;

  async function startMonitoring() {
    const faceapi = await getFaceApi();
    if (!faceapi) return;

    console.log("AIHireX Proctoring: Face detection & landmark monitoring loop active.");

    intervalId = setInterval(async () => {
      if (isStopped || !video || video.paused || video.ended) return;

      try {
        // Run lightweight TinyFaceDetector with Landmarks
        const detections = await faceapi.detectAllFaces(
          video,
          new faceapi.TinyFaceDetectorOptions({ inputSize: 224, scoreThreshold: 0.5 })
        ).withFaceLandmarks();

        const faceCount = detections.length;
        const displaySize = { width: video.videoWidth || 640, height: video.videoHeight || 480 };

        // Handle Canvas Drawing
        if (canvas) {
          faceapi.matchDimensions(canvas, displaySize);
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.clearRect(0, 0, canvas.width, canvas.height);

            // Resize the detections
            const resizedDetections = faceapi.resizeResults(detections, displaySize);

            if (faceCount === 1) {
              const detectionObj = resizedDetections[0];
              const detection = detectionObj.detection;
              const landmarks = detectionObj.landmarks;
              const { x, y, width, height } = detection.box;
              
              // Key Landmark extraction
              const nose = landmarks.getNose();
              const jaw = landmarks.getJawOutline();
              const noseTip = nose[6]; 
              const noseBridgeTop = nose[0]; 
              const chin = jaw[8]; 
              const leftJaw = jaw[0]; 
              const rightJaw = jaw[16]; 

              // Calculate horizontal ratio (Yaw): Nose tip relative to jaw edges
              const faceWidth = rightJaw.x - leftJaw.x;
              const distLeft = noseTip.x - leftJaw.x;
              const horizontalRatio = faceWidth > 0 ? distLeft / faceWidth : 0.5;

              // Calculate vertical ratio (Pitch): Nose bridge to chin
              const faceHeight = chin.y - noseBridgeTop.y;
              const distNoseToChin = chin.y - noseTip.y;
              const verticalRatio = faceHeight > 0 ? distNoseToChin / faceHeight : 0.55;

              // Gaze Calibration phase
              if (!isCalibrated) {
                calibrationHorizontals.push(horizontalRatio);
                calibrationVerticals.push(verticalRatio);
                
                const progress = Math.round((calibrationHorizontals.length / CALIBRATION_REQUIRED_FRAMES) * 100);
                if (onCalibrationProgress) {
                  onCalibrationProgress(progress);
                }

                if (calibrationHorizontals.length >= CALIBRATION_REQUIRED_FRAMES) {
                  const sumHoriz = calibrationHorizontals.reduce((a, b) => a + b, 0);
                  const sumVert = calibrationVerticals.reduce((a, b) => a + b, 0);
                  baselineHorizontal = sumHoriz / calibrationHorizontals.length;
                  baselineVertical = sumVert / calibrationVerticals.length;
                  isCalibrated = true;
                  
                  if (onCalibrated) {
                    onCalibrated({ horizontal: baselineHorizontal, vertical: baselineVertical });
                  }
                  console.log(`AIHireX Calibration Completed. Baseline H: ${baselineHorizontal.toFixed(3)}, V: ${baselineVertical.toFixed(3)}`);
                }

                // Render Calibration HUD (Pulse blue border)
                drawHUD(ctx, x, y, width, height, '#3b82f6', `CALIBRATING FACE: ${progress}%`, noseTip, horizontalRatio, verticalRatio, false);
                return;
              }

              // Check if candidate is looking away (head/gaze turned too far relative to calibrated neutral baseline)
              let lookingAway = false;
              let lookAwayType: 'look_away_left' | 'look_away_right' | 'look_away_up' | 'look_away_down' | null = null;

              // 1. Look Left (nose moves towards left jaw)
              if (horizontalRatio - baselineHorizontal < -0.12) {
                lookingAway = true;
                lookAwayType = 'look_away_left';
              }
              // 2. Look Right (nose moves towards right jaw)
              else if (horizontalRatio - baselineHorizontal > 0.12) {
                lookingAway = true;
                lookAwayType = 'look_away_right';
              }
              // 3. Look Up (nose bridge extends upward away from chin)
              else if (verticalRatio - baselineVertical > 0.08) {
                lookingAway = true;
                lookAwayType = 'look_away_up';
              }
              // 4. Look Down (nose tip tucks downward close to chin)
              else if (verticalRatio - baselineVertical < -0.09) {
                lookingAway = true;
                lookAwayType = 'look_away_down';
              }

              // Check for sudden excessive motion
              const centerX = x + width / 2;
              const centerY = y + height / 2;
              let excessiveMotion = false;
              if (lastFaceCenter) {
                const distance = Math.sqrt(
                  Math.pow(centerX - lastFaceCenter.x, 2) + Math.pow(centerY - lastFaceCenter.y, 2)
                );
                if (distance > displaySize.width * 0.12) {
                  excessiveMotion = true;
                }
              }
              lastFaceCenter = { x: centerX, y: centerY };

              if (lookingAway && lookAwayType) {
                consecutiveLookAway++;
                
                let warningLabel = 'WARNING: LOOKING LEFT';
                if (lookAwayType === 'look_away_right') warningLabel = 'WARNING: LOOKING RIGHT';
                if (lookAwayType === 'look_away_up') warningLabel = 'WARNING: LOOKING UP';
                if (lookAwayType === 'look_away_down') warningLabel = 'WARNING: LOOKING DOWN';

                drawHUD(ctx, x, y, width, height, '#ef4444', warningLabel, noseTip, horizontalRatio, verticalRatio, true);

                if (consecutiveLookAway >= 3) {
                  onViolation(lookAwayType);
                  consecutiveLookAway = 0;
                }
              } else if (excessiveMotion) {
                drawHUD(ctx, x, y, width, height, '#eab308', 'WARNING: EXCESSIVE MOTION', noseTip, horizontalRatio, verticalRatio, true);
                onViolation('excessive_motion');
              } else {
                // Reset violation counters
                consecutiveNoFace = 0;
                consecutiveMultipleFaces = 0;
                consecutiveLookAway = 0;

                // Green Box - Stable HUD Tracked!
                drawHUD(ctx, x, y, width, height, '#22c55e', 'FACE ACTIVE & SECURE', noseTip, horizontalRatio, verticalRatio, true);
              }

            } else if (faceCount === 0) {
              consecutiveNoFace++;
              consecutiveMultipleFaces = 0;
              consecutiveLookAway = 0;
              lastFaceCenter = null;

              // Draw full screen warning border
              ctx.strokeStyle = '#ef4444';
              ctx.lineWidth = 6;
              ctx.strokeRect(10, 10, displaySize.width - 20, displaySize.height - 20);

              ctx.fillStyle = '#ef4444';
              ctx.font = 'bold 16px monospace';
              ctx.fillText('WARNING: NO FACE DETECTED', 30, 45);

              if (consecutiveNoFace >= 4) {
                onViolation('no_face');
                consecutiveNoFace = 0;
              }

            } else if (faceCount > 1) {
              consecutiveMultipleFaces++;
              consecutiveNoFace = 0;
              consecutiveLookAway = 0;

              const secsLeft = Math.max(1, Math.ceil((10 - consecutiveMultipleFaces) * 0.3));

              resizedDetections.forEach((detectionObj: any) => {
                const { x, y, width, height } = detectionObj.detection.box;
                ctx.strokeStyle = '#ef4444'; 
                ctx.lineWidth = 3;
                ctx.strokeRect(x, y, width, height);

                ctx.fillStyle = '#ef4444';
                ctx.font = 'bold 11px monospace';
                ctx.fillText(`WARNING: MULTIPLE FACES (Warning in ${secsLeft}s)`, x + 5, y - 10);
              });

              if (consecutiveMultipleFaces >= 10) {
                onViolation('multiple_faces');
                consecutiveMultipleFaces = 0;
              }
            }
          }
        } else {
          // Fallback logic
          if (faceCount === 0) {
            consecutiveNoFace++;
            if (consecutiveNoFace >= 4) {
              onViolation('no_face');
              consecutiveNoFace = 0;
            }
          } else if (faceCount > 1) {
            consecutiveMultipleFaces++;
            if (consecutiveMultipleFaces >= 10) {
              onViolation('multiple_faces');
              consecutiveMultipleFaces = 0;
            }
          } else {
            consecutiveNoFace = 0;
            consecutiveMultipleFaces = 0;
          }
        }

      } catch (e) {
        console.error("Proctoring face-api error:", e);
      }
    }, 300);
  }

  if (!modelsLoaded) {
    loadModels().then(() => {
      if (!isStopped) {
        startMonitoring();
      }
    });
  } else {
    startMonitoring();
  }

  return () => {
    isStopped = true;
    if (intervalId) {
      clearInterval(intervalId);
    }
  };
};

