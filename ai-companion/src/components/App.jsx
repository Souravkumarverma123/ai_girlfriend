import React, { useState, useRef, useEffect, useCallback } from 'react';
import { speechRecognition } from '../services/speechRecognition';
import { llm } from '../services/llm';
import { textToSpeech } from '../services/textToSpeech';
import './App.css';

function App() {
  const [isStarted, setIsStarted] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [messages, setMessages] = useState([]);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [error, setError] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [showTextInput, setShowTextInput] = useState(false);
  const [textInput, setTextInput] = useState('');
  const [retryCount, setRetryCount] = useState(0);
  
  const messagesEndRef = useRef(null);
  const isTTSPlaying = useRef(false);
  const isRecognitionRunning = useRef(false);
  const abortControllerRef = useRef(null);

  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages, scrollToBottom]);

  useEffect(() => {
    const savedMessages = localStorage.getItem('ritu_conversation');
    if (savedMessages) {
      try {
        setMessages(JSON.parse(savedMessages));
      } catch (e) {
        console.error('Failed to load saved conversation:', e);
      }
    }
  }, []);

  useEffect(() => {
    if (messages.length > 0) {
      localStorage.setItem('ritu_conversation', JSON.stringify(messages));
    }
  }, [messages]);

  useEffect(() => {
    return () => {
      speechRecognition.stop();
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, []);

  const startConversation = () => {
    setIsStarted(true);
    handleStartListening();
  };

  const handleStartListening = useCallback(() => {
    if (isRecognitionRunning.current || isTTSPlaying.current || isProcessing) return;
    
    setTranscript('');
    setError(null);
    isRecognitionRunning.current = true;
    
    speechRecognition.start(
      (text) => setTranscript(text),
      (finalText) => {
        setTranscript(finalText);
        isRecognitionRunning.current = false;
        if (finalText.trim()) {
          handleSendMessage(finalText);
        } else if (!isTTSPlaying.current) {
          handleStartListening();
        }
      },
      () => {
        setIsListening(false);
        isRecognitionRunning.current = false;
        if (!isProcessing && !isTTSPlaying.current) {
          handleStartListening();
        }
      },
      (err) => {
        isRecognitionRunning.current = false;
        setIsListening(false);
        
        if (err === 'no-speech') {
          if (!isProcessing && !isTTSPlaying.current) {
            handleStartListening();
          }
        } else if (err === 'not-allowed') {
          setError('Microphone access denied. Please allow microphone access.');
        } else if (err === 'network') {
          setError('Network error. Check your connection.');
        } else {
          console.error('Speech recognition error:', err);
        }
      }
    );
    setIsListening(true);
  }, [isProcessing]);

  const handleStopListening = useCallback(() => {
    speechRecognition.stop();
    isRecognitionRunning.current = false;
    setIsListening(false);
  }, []);

  const handleSendMessage = async (text = transcript) => {
    if (!text.trim() || isProcessing || isTTSPlaying.current) return;

    setIsProcessing(true);
    setIsLoading(true);
    setError(null);
    setRetryCount(0);
    setMessages(prev => [...prev, { id: Date.now(), role: 'user', content: text }]);

    try {
      abortControllerRef.current = new AbortController();
      const timeoutId = setTimeout(() => {
        abortControllerRef.current?.abort();
      }, 30000);

      const aiResponse = await llm.sendMessage(text, abortControllerRef.current.signal);
      clearTimeout(timeoutId);
      abortControllerRef.current = null;

      setMessages(prev => [...prev, { id: Date.now(), role: 'assistant', content: aiResponse }]);
      
      setIsLoading(false);
      setIsSpeaking(true);
      isTTSPlaying.current = true;
      
      await textToSpeech.speak(aiResponse);
      
      isTTSPlaying.current = false;
      setIsSpeaking(false);
      setTranscript('');
      
      handleStartListening();
    } catch (err) {
      console.error('Error:', err);
      isTTSPlaying.current = false;
      setIsSpeaking(false);
      setIsLoading(false);
      
      if (err.name === 'AbortError') {
        setError('Request timed out. Please try again.');
      } else {
        setError('Something went wrong. Tap to retry.');
      }
    } finally {
      setIsProcessing(false);
      abortControllerRef.current = null;
    }
  };

  const handleRetry = () => {
    const lastUserMessage = messages.filter(m => m.role === 'user').pop();
    if (lastUserMessage && retryCount < 3) {
      setRetryCount(r => r + 1);
      handleSendMessage(lastUserMessage.content);
    } else {
      setError('Too many retries. Please try again later.');
    }
  };

  const handleTextSubmit = (e) => {
    e.preventDefault();
    if (textInput.trim()) {
      setShowTextInput(false);
      handleSendMessage(textInput);
      setTextInput('');
    }
  };

  const handleReset = () => {
    speechRecognition.stop();
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
      llm.resetConversation();
    setMessages([]);
    setTranscript('');
    setError(null);
    setIsStarted(false);
    setRetryCount(0);
    localStorage.removeItem('ritu_conversation');
  };

  if (!isStarted) {
    return (
      <div className="app">
        <ErrorBoundary>
          <div className="start-screen">
            <div className="avatar-circle">
              <svg className="avatar-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                <circle cx="12" cy="7" r="4" />
              </svg>
            </div>
            
            <div className="title-section">
              <h1 className="title">Ritu</h1>
              <p className="subtitle">Your AI Companion</p>
            </div>
            
            <button className="start-button" onClick={startConversation} aria-label="Start Conversation">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <path d="M12 14c1.66 0 3-1.34 3-3V5c0-1.66-1.34-3-3-3S9 3.34 9 5v6c0 1.66 1.34 3 3 3z"/>
                <path d="M17 11c0 2.76-2.24 5-5 5s-5-2.24-5-5H5c0 3.53 2.61 6.43 6 6.92V21h2v-3.08c3.39-.49 6-3.39 6-6.92h-2z"/>
              </svg>
              Start Conversation
            </button>
          </div>
        </ErrorBoundary>
      </div>
    );
  }

  return (
    <div className="app">
      <ErrorBoundary>
        <div className="chat-view">
          <div className="header">
            <button className="back-button" onClick={handleReset} aria-label="Go Back">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <path d="M19 12H5M12 19l-7-7 7-7"/>
              </svg>
            </button>
            
            <div className="header-title">
              <div className="header-avatar">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
                  <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                  <circle cx="12" cy="7" r="4" />
                </svg>
              </div>
              <span className="header-name">Ritu</span>
            </div>
            
            <div className="status-indicator" role="status" aria-live="polite">
              <span 
                className={`status-dot ${isListening ? 'listening' : ''} ${isSpeaking ? 'speaking' : ''}`}
                aria-hidden="true"
              ></span>
              <span>{isLoading ? 'Loading' : isListening ? 'Listening' : isSpeaking ? 'Speaking' : isProcessing ? 'Thinking' : 'Online'}</span>
            </div>
          </div>

          {error && (
            <div className="error-banner" role="alert">
              <span>{error}</span>
              <button onClick={error.includes('retry') ? handleRetry : handleStartListening} className="retry-button">
                {error.includes('retry') ? 'Retry' : 'Try Again'}
              </button>
            </div>
          )}

          <div className="messages-container" role="log" aria-live="polite">
            {messages.length === 0 ? (
              <div className="empty-state">
                <p>Start talking to Ritu</p>
                <button 
                  className="text-input-toggle"
                  onClick={() => setShowTextInput(true)}
                >
                  Or type a message
                </button>
              </div>
            ) : (
              <div className="messages">
                {messages.map((msg) => (
                  <div key={msg.id} className={`message ${msg.role}`}>
                    {msg.content}
                  </div>
                ))}
                {transcript && (
                  <div className="transcript-preview" aria-live="polite">
                    <span className="transcript-label">You:</span> {transcript}
                  </div>
                )}
                {isLoading && (
                  <div className="loading-indicator">
                    <span className="loading-dots">
                      <span></span>
                      <span></span>
                      <span></span>
                    </span>
                  </div>
                )}
                <div ref={messagesEndRef} />
              </div>
            )}
          </div>

          {showTextInput && (
            <form onSubmit={handleTextSubmit} className="text-input-form">
              <input
                type="text"
                value={textInput}
                onChange={(e) => setTextInput(e.target.value)}
                placeholder="Type a message..."
                className="text-input"
                aria-label="Type a message"
                autoFocus
              />
              <button type="submit" className="send-button" disabled={!textInput.trim()}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <path d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z"/>
                </svg>
              </button>
              <button type="button" className="cancel-button" onClick={() => setShowTextInput(false)}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <path d="M18 6L6 18M6 6l12 12"/>
                </svg>
              </button>
            </form>
          )}

          <div className="controls">
            {isListening ? (
              <button className="mic-button active" onClick={handleStopListening} aria-label="Stop Listening">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <rect x="6" y="6" width="12" height="12" rx="2" />
                </svg>
              </button>
            ) : (
              <button 
                className="mic-button" 
                onClick={handleStartListening}
                disabled={isProcessing}
                aria-label={isProcessing ? 'Processing...' : 'Start Listening'}
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <path d="M12 14c1.66 0 3-1.34 3-3V5c0-1.66-1.34-3-3-3S9 3.34 9 5v6c0 1.66 1.34 3 3 3z"/>
                  <path d="M17 11c0 2.76-2.24 5-5 5s-5-2.24-5-5H5c0 3.53 2.61 6.43 6 6.92V21h2v-3.08c3.39-.49 6-3.39 6-6.92h-2z"/>
                </svg>
              </button>
            )}
            
            {!showTextInput && !isListening && (
              <button 
                className="text-input-toggle-button"
                onClick={() => setShowTextInput(true)}
                aria-label="Type instead"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
                </svg>
              </button>
            )}
          </div>
        </div>
      </ErrorBoundary>
    </div>
  );
}

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error('ErrorBoundary caught:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="error-screen">
          <h2>Something went wrong</h2>
          <p>Please refresh the page to continue.</p>
          <button onClick={() => window.location.reload()}>Refresh</button>
        </div>
      );
    }

    return this.props.children;
  }
}

export default App;
