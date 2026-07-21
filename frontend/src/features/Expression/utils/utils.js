// utils.js
import {
  FaceLandmarker,
  FilesetResolver,
} from "@mediapipe/tasks-vision";

let faceLandmarkerSingleton = null;

async function createFaceLandmarker() {
  if (faceLandmarkerSingleton) return faceLandmarkerSingleton;

  const filesetResolver = await FilesetResolver.forVisionTasks(
    "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm"
  );

  faceLandmarkerSingleton = await FaceLandmarker.createFromOptions(
    filesetResolver,
    {
      baseOptions: {
        modelAssetPath:
          "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task",
        delegate: "GPU",
      },
      outputFaceBlendshapes: true,
      runningMode: "VIDEO",
      numFaces: 1,
    }
  );

  return faceLandmarkerSingleton;
}

// Call this once when the component mounts.
export async function init({ landmarkerRef, videoRef, streamRef, cancelledRef }) {
  try {
    const landmarker = await createFaceLandmarker();
    const stream = await navigator.mediaDevices.getUserMedia({ video: true });

    // Effect was cleaned up (Strict Mode double-invoke, or unmount) while we
    // were awaiting above — don't touch a stale/null video element.
    if (cancelledRef?.current || !videoRef.current) {
      stream.getTracks().forEach((track) => track.stop());
      return;
    }

    landmarkerRef.current = landmarker;
    streamRef.current = stream;
    videoRef.current.srcObject = stream;

    // Wait for the video to actually be ready before anyone calls detect()
    await new Promise((resolve) => {
      videoRef.current.onloadedmetadata = () => {
        videoRef.current.play();
        resolve();
      };
    });
  } catch (err) {
    console.error("FaceLandmarker init failed:", err);
  }
}

// Call this on button click (or on a rAF loop) to get the current expression.
export function detect({ landmarkerRef, videoRef, setExpression }) {
  if (!landmarkerRef.current || !videoRef.current) {
    setExpression("Not ready");
    return null;
  }

  const video = videoRef.current;
  if (video.readyState < 2) {
    setExpression("Camera not ready");
    return null;
  }

  const result = landmarkerRef.current.detectForVideo(video, performance.now());

  if (!result.faceBlendshapes || result.faceBlendshapes.length === 0) {
    setExpression("No face detected");
    return null;
  }

  const categories = result.faceBlendshapes[0].categories;

  // Pick the strongest blendshape as a rough "expression"
  const top = categories.reduce((max, c) =>
    c.score > max.score ? c : max
  );

  const label = mapBlendshapeToExpression(top.categoryName);
  setExpression(label);
  return label;
}

function mapBlendshapeToExpression(categoryName) {
  const map = {
    mouthSmileLeft: "Happy",
    mouthSmileRight: "Happy",
    browDownLeft: "Angry",
    browDownRight: "Angry",
    jawOpen: "Surprised",
    eyeSquintLeft: "Squinting",
    eyeSquintRight: "Squinting",
    mouthFrownLeft: "Sad",
    mouthFrownRight: "Sad",
  };
  return map[categoryName] || "Neutral";
}