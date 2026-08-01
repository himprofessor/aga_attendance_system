/**
 * Camera access + frame capture for the Scan Attendant page.
 * Owns the MediaStream lifecycle; the caller binds `videoRef` to a <video>.
 */
export function useFaceCamera() {
  const videoRef = ref<HTMLVideoElement | null>(null)
  const active = ref(false)
  const error = ref('')

  let stream: MediaStream | null = null

  async function start() {
    error.value = ''
    // Browsers only expose the camera API on secure origins (localhost or HTTPS).
    if (!navigator.mediaDevices?.getUserMedia) {
      error.value =
        'Camera is blocked on insecure origins - open the app at http://localhost:3000 (or over HTTPS) and try again'
      active.value = false
      return
    }
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 640 }, height: { ideal: 480 }, facingMode: 'user' },
        audio: false,
      })
      if (videoRef.value) {
        videoRef.value.srcObject = stream
        await videoRef.value.play()
      }
      active.value = true
    } catch (e) {
      const err = e as Error
      error.value =
        err.name === 'NotAllowedError'
          ? 'Camera access was denied - allow camera permission and try again'
          : `Could not start the camera: ${err.message}`
      active.value = false
    }
  }

  function stop() {
    stream?.getTracks().forEach((track) => track.stop())
    stream = null
    if (videoRef.value) {
      videoRef.value.srcObject = null
    }
    active.value = false
  }

  /** Grabs the current video frame as a JPEG blob for upload. */
  function captureFrame(): Promise<Blob | null> {
    const video = videoRef.value
    if (!video || !active.value || video.videoWidth === 0) {
      return Promise.resolve(null)
    }

    const canvas = document.createElement('canvas')
    canvas.width = video.videoWidth
    canvas.height = video.videoHeight
    canvas.getContext('2d')!.drawImage(video, 0, 0)

    return new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.85))
  }

  onUnmounted(stop)

  return { videoRef, active, error, start, stop, captureFrame }
}
