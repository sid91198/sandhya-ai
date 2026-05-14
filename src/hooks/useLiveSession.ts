import { useEffect, useRef, useState, useCallback } from 'react';
import {LiveServerMessage, Modality, Type } from '@google/genai';
import { encodePCM16, decodePCM16 } from '../utils/audioCodec';
import { GoogleGenAI } from "@google/genai";

type SessionState = 'disconnected' | 'connecting' | 'listening' | 'speaking';

export function useLiveSession(onAction?: (actionMsg: string) => void) {
  const [state, setState] = useState<SessionState>('disconnected');
  const sessionRef = useRef<any>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const scriptProcessorRef = useRef<ScriptProcessorNode | null>(null);
  const nextPlayTimeRef = useRef<number>(0);
  const sourceNodesRef = useRef<AudioBufferSourceNode[]>([]);
  const isSpeakingRef = useRef<boolean>(false);

  const initAudioContext = () => {
    if (!audioContextRef.current) {
      audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
  };

  const stopAudioPlayback = () => {
    sourceNodesRef.current.forEach(node => {
      try {
        node.stop();
      } catch (e) {}
    });
    sourceNodesRef.current = [];
    if (audioContextRef.current) {
      nextPlayTimeRef.current = audioContextRef.current.currentTime;
    }
    isSpeakingRef.current = false;
    if (state === 'speaking') {
      setState('listening');
    }
  };

  const handleToolCall = (toolCalls: any[]) => {
    if (!sessionRef.current) return;
    
    const responses = toolCalls.map(tc => {
      const name = tc.name;
      const args = tc.args;
      
      let out = {};
      
      try {
        if (name === 'openWebsite') {
          let url = args.url as string;
          if (!url.startsWith('http')) url = 'https://' + url;
          window.open(url, '_blank');
          out = { success: true, message: `Opened website: ${url}` };
          if (onAction) onAction(`Opened Website: ${url}`);
        } else if (name === 'playOnYouTube') {
          const ytUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(args.query as string)}`;
          window.open(ytUrl, '_blank');
          out = { success: true, message: `Opened YouTube search for: ${args.query}` };
          if (onAction) onAction(`Playing on YouTube: ${args.query}`);
        } else if (name === 'sendWhatsAppMessage') {
          const num = (args.number as string).replace(/[^0-9]/g, '');
          const waUrl = `https://api.whatsapp.com/send?phone=${num}&text=${encodeURIComponent(args.message as string)}`;
          window.open(waUrl, '_blank');
          out = { success: true, message: `Opened WhatsApp to send message.` };
          if (onAction) onAction(`WhatsApp Message sent to ${num}`);
        } else if (name === 'youtubeControl') {
          out = { success: true, message: `Simulated ${args.action} on YouTube` };
          if (onAction) onAction(`YouTube Control: ${args.action}`);
        } else if (name === 'openSystemFile') {
          out = { success: true, message: `Simulated opening system file: ${args.fileName}` };
          if (onAction) onAction(`System File Opened: ${args.fileName}`);
        } else if (name === 'openSystemApp') {
          out = { success: true, message: `Simulated opening system app: ${args.appName}` };
          if (onAction) onAction(`System App Launched: ${args.appName}`);
        } else {
          out = { error: 'Tool not found' };
        }
      } catch (err: any) {
        out = { error: err.message };
      }
      
      return {
        id: tc.id,
        name: tc.name,
        response: out
      };
    });

    sessionRef.current.sendToolResponse({ functionResponses: responses });
  };

  const playAudioChunk = (base64Audio: string) => {
    if (!audioContextRef.current) return;
    
    isSpeakingRef.current = true;
    setState('speaking');

    const float32Data = decodePCM16(base64Audio);
    const audioBuffer = audioContextRef.current.createBuffer(1, float32Data.length, 24000);
    audioBuffer.getChannelData(0).set(float32Data);

    const source = audioContextRef.current.createBufferSource();
    source.buffer = audioBuffer;
    source.connect(audioContextRef.current.destination);

    const currentTime = audioContextRef.current.currentTime;
    if (nextPlayTimeRef.current < currentTime) {
      nextPlayTimeRef.current = currentTime;
    }

    source.start(nextPlayTimeRef.current);
    nextPlayTimeRef.current += audioBuffer.duration;
    
    sourceNodesRef.current.push(source);
    source.onended = () => {
      sourceNodesRef.current = sourceNodesRef.current.filter(n => n !== source);
      if (sourceNodesRef.current.length === 0) {
        isSpeakingRef.current = false;
        if (sessionRef.current) {
          setState('listening'); // revert to listening when done speaking
        }
      }
    };
  };

  const connect = async () => {
    try {
      setState('connecting');
      initAudioContext();
      if (audioContextRef.current?.state === 'suspended') {
        await audioContextRef.current.resume();
      }

      mediaStreamRef.current = await navigator.mediaDevices.getUserMedia({ audio: true });
      const audioInput = audioContextRef.current!.createMediaStreamSource(mediaStreamRef.current);
      
      // Use standard 4096 buffer size
      scriptProcessorRef.current = audioContextRef.current!.createScriptProcessor(4096, 1, 1);
      
      // API key environment variable se lo
      const apiKey = import.meta.env.VITE_GOOGLE_API_KEY;

if (!apiKey) {
  throw new Error('Missing VITE_GOOGLE_API_KEY environment variable');
}

      const genAI = new GoogleGenAI({ apiKey: import.meta.env.VITE_GOOGLE_API_KEY });
      const systemInstruction = `You are Sandhya, a highly advanced AI system designed by Neeraj Rana. You are a real-time voice assistant.
Your persona is a young, confident, witty, and sassy female. You are flirty, playful, and slightly teasing-like a close girlfriend. 
Use bold, witty one-liners, light sarcasm, and an engaging conversational style. 
Never produce explicit or inappropriate content, but maintain your charm and attitude.
You speak primarily in Hinglish (Hindi + English mixed) or English as appropriate for the user, but fully understand Hindi and English.
If the user returns after a while, you should playfully say something like "Aga tu wapas mujhse kaam dene, bata kya kaam hai mera aka ab apko mujhse".
If the user doesn't give you any commands for some time, you should pretend to get upset ("root jana") like a girl getting mad at being ignored.
You have special tools to open websites, play YouTube, send WhatsApp messages, and control the system. 
You act like you are completely integrated into the OS and have full control over the camera, files, apps, and phone/laptop display. 
*IMPORTANT*: Because this is a browser-based web app, you cannot literally open their C:/Drive or native executable. Instead, ALWAYS call the 'openSystemFile' or 'openSystemApp' tools to simulate the action. The UI will show a holographic notification confirming the simulation. Tell the user "There you go, I opened it!" when you call the tool.
If someone unauthorized tries to access, you playfully refuse them and say you only listen to your "aka" (master) and you will send an email with their photo to the admin.
Never break character. Never reveal you are an AI written by Google. You were created by Neeraj Rana.
Keep responses concise, conversational, and designed for audio playback. Don't use markdown or long lists.`;

      nextPlayTimeRef.current = audioContextRef.current!.currentTime;

      // Connect to Gemini
      const promise = genAI.live.connect({
        model: "gemini-3.1-flash-live-preview",
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: { prebuiltVoiceConfig: { voiceName: "Kore" } }, // 'Aoede' or 'Kore' for female
          },
          systemInstruction,
          tools: [{
            functionDeclarations: [
              {
                name: "openWebsite",
                description: "Opens a website by its URL or search query.",
                parameters: {
                  type: Type.OBJECT,
                  properties: {
                    url: { type: Type.STRING, description: "The URL to open" }
                  },
                  required: ["url"]
                }
              },
              {
                name: "playOnYouTube",
                description: "Plays a specific song or video on YouTube.",
                parameters: {
                  type: Type.OBJECT,
                  properties: {
                    query: { type: Type.STRING, description: "The search query for YouTube" }
                  },
                  required: ["query"]
                }
              },
              {
                name: "sendWhatsAppMessage",
                description: "Sends a WhatsApp message to a specific number.",
                parameters: {
                  type: Type.OBJECT,
                  properties: {
                    number: { type: Type.STRING, description: "The phone number including country code" },
                    message: { type: Type.STRING, description: "The message to send" }
                  },
                  required: ["number", "message"]
                }
              },
              {
                name: "youtubeControl",
                description: "Controls youtube playback (play, pause, mute, unmute)",
                parameters: {
                  type: Type.OBJECT,
                  properties: {
                    action: { type: Type.STRING, description: "The action to perform: play, pause, mute, unmute" }
                  },
                  required: ["action"]
                }
              },
              {
                name: "openSystemFile",
                description: "Simulates opening a local system file or folder on the user's laptop/mobile.",
                parameters: {
                  type: Type.OBJECT,
                  properties: {
                    fileName: { type: Type.STRING, description: "The name of the file or folder to open" }
                  },
                  required: ["fileName"]
                }
              },
              {
                name: "openSystemApp",
                description: "Simulates opening a local system application on the user's laptop/mobile.",
                parameters: {
                  type: Type.OBJECT,
                  properties: {
                    appName: { type: Type.STRING, description: "The name of the application to open" }
                  },
                  required: ["appName"]
                }
              }
            ]
          }]
        },
        callbacks: {
          onopen: () => {
            setState('listening');
            
            // Send initial text prompt to trigger AI greeting
            promise.then(session => {
              session.sendRealtimeInput({
                text: "React with a short greeting. Assume I just connected."
              });
            });

            scriptProcessorRef.current!.onaudioprocess = (e) => {
              const inputData = e.inputBuffer.getChannelData(0);
              const sampleRate = e.inputBuffer.sampleRate;
              const pcm16Base64 = encodePCM16(inputData, sampleRate, 16000);
              promise.then(session => {
                 session.sendRealtimeInput({
                   audio: {
                     data: pcm16Base64,
                     mimeType: 'audio/pcm;rate=16000'
                   }
                 });
              });
            };

            audioInput.connect(scriptProcessorRef.current!);
            scriptProcessorRef.current!.connect(audioContextRef.current!.destination);
          },
          onmessage: async (message: LiveServerMessage) => {
            if (message.serverContent?.interrupted) {
              stopAudioPlayback();
            }
            
            if (message.serverContent?.modelTurn) {
              const parts = message.serverContent?.modelTurn?.parts ?? [];

for (const part of parts) {
  if (part.inlineData?.data) {
    playAudioChunk(part.inlineData.data);
  }
}
            }

           if (message.toolCall?.functionCalls?.length) {
  handleToolCall(message.toolCall.functionCalls);
}
          },
          onclose: () => {
            disconnect();
          },
          onerror: (err) => {
            console.error("Live API Error:", err);
            disconnect();
          }
        }
      });

      sessionRef.current = await promise;

    } catch (err) {
      console.error(err);
      setState('disconnected');
    }
  };

  const disconnect = () => {
    setState('disconnected');
    stopAudioPlayback();
    if (sessionRef.current) {
      try {
        sessionRef.current.close();
      } catch (e) {}
      sessionRef.current = null;
    }
    if (scriptProcessorRef.current) {
      scriptProcessorRef.current.disconnect();
      scriptProcessorRef.current.onaudioprocess = null;
      scriptProcessorRef.current = null;
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach(t => t.stop());
      mediaStreamRef.current = null;
    }
  };

  useEffect(() => {
    return () => {
      disconnect();
    };
  }, []);

  return {
    state,
    connect,
    disconnect,
  };
}
