import React, { useEffect, useRef, useState } from 'react'
import { useParams } from 'react-router-dom'
import { io } from 'socket.io-client'
import { API_BASE } from '../api'

const ICE_SERVERS = {
  iceServers: [
    { urls: ['stun:stun.l.google.com:19302'] }
    // For production, add TURN here for reliability behind strict NATs.
  ]
}

export default function Room() {
  const { roomId } = useParams()
  const localVideo = useRef(null)
  const remoteVideo = useRef(null)
  const pcRef = useRef(null)
  const socketRef = useRef(null)
  const [joined, setJoined] = useState(false)

  useEffect(() => {
    socketRef.current = io(API_BASE, { transports: ['websocket'] })
    let pc
    let localStream

    async function setup() {
      pc = new RTCPeerConnection(ICE_SERVERS)
      pcRef.current = pc

      pc.onicecandidate = (e) => {
        if (e.candidate) socketRef.current.emit('ice-candidate', { roomId, candidate: e.candidate })
      }
      pc.ontrack = (e) => {
        remoteVideo.current.srcObject = e.streams[0]
      }

      localStream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true })
      localVideo.current.srcObject = localStream
      localStream.getTracks().forEach(t => pc.addTrack(t, localStream))

      socketRef.current.emit('join', { roomId, user: 'hr-or-candidate' })
      setJoined(true)
    }

    setup()

    socketRef.current.on('peer-joined', async () => {
      // Initiator creates offer
      const offer = await pcRef.current.createOffer()
      await pcRef.current.setLocalDescription(offer)
      socketRef.current.emit('offer', { roomId, sdp: offer })
    })

    socketRef.current.on('offer', async ({ sdp }) => {
      await pcRef.current.setRemoteDescription(new RTCSessionDescription(sdp))
      const answer = await pcRef.current.createAnswer()
      await pcRef.current.setLocalDescription(answer)
      socketRef.current.emit('answer', { roomId, sdp: answer })
    })

    socketRef.current.on('answer', async ({ sdp }) => {
      await pcRef.current.setRemoteDescription(new RTCSessionDescription(sdp))
    })

    socketRef.current.on('ice-candidate', async ({ candidate }) => {
      try { await pcRef.current.addIceCandidate(new RTCIceCandidate(candidate)) } catch (e) { console.error(e) }
    })

    return () => {
      socketRef.current.emit('leave', { roomId })
      socketRef.current.disconnect()
      if (pcRef.current) {
        pcRef.current.getSenders().forEach(s => s.track && s.track.stop())
        pcRef.current.close()
      }
    }
  }, [roomId])

  async function toggleMic() {
    const stream = localVideo.current.srcObject
    stream.getAudioTracks().forEach(t => t.enabled = !t.enabled)
  }
  async function toggleCam() {
    const stream = localVideo.current.srcObject
    stream.getVideoTracks().forEach(t => t.enabled = !t.enabled)
  }
  async function shareScreen() {
    const display = await navigator.mediaDevices.getDisplayMedia({ video: true })
    const sender = pcRef.current.getSenders().find(s => s.track && s.track.kind === 'video')
    sender.replaceTrack(display.getTracks()[0])
  }

  return (
    <div className="grid">
      <div className="card">
        <h3>Room: {roomId}</h3>
        <div className="video-grid">
          <video ref={localVideo} autoPlay playsInline muted></video>
          <video ref={remoteVideo} autoPlay playsInline></video>
        </div>
        <div className="flex" style={{marginTop:12}}>
          <button className="btn" onClick={toggleMic}>Toggle Mic</button>
          <button className="btn" onClick={toggleCam}>Toggle Cam</button>
          <button className="btn" onClick={shareScreen}>Share Screen</button>
        </div>
        {!joined && <div className="badge" style={{marginTop:10}}>Connecting…</div>}
      </div>
      <div className="card">
        <strong>Tip:</strong> For best reliability, add a TURN server in <code>ICE_SERVERS</code> and run behind HTTPS.
      </div>
    </div>
  )
}
