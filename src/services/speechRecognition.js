class SpeechService {
  constructor() {
    this.recognition = null;
    this.isListening = false;
  }

  init() {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    
    if (!SpeechRecognition) {
      throw new Error('Speech recognition not supported in this browser');
    }

    this.recognition = new SpeechRecognition();
    this.recognition.continuous = false;
    this.recognition.interimResults = true;
    this.recognition.lang = 'en-US';
  }

  start(onResult, onFinal, onEnd, onError) {
    if (!this.recognition) {
      this.init();
    }

    if (this.isListening) {
      this.stop();
    }

    this.recognition.onresult = (event) => {
      const results = Array.from(event.results);
      
      for (let i = 0; i < results.length; i++) {
        const result = results[i];
        if (result.isFinal) {
          const transcript = result[0].transcript;
          onFinal(transcript);
        } else {
          const interim = results.slice(0, i).map(r => r[0].transcript).join('') + result[0].transcript;
          onResult(interim);
        }
      }
    };

    this.recognition.onend = () => {
      this.isListening = false;
      onEnd();
    };

    this.recognition.onerror = (event) => {
      this.isListening = false;
      if (event.error !== 'no-speech') {
        onError(event.error);
      }
      onEnd();
    };

    this.recognition.start();
    this.isListening = true;
  }

  stop() {
    if (this.recognition && this.isListening) {
      this.recognition.stop();
      this.isListening = false;
    }
  }
}

export const speechRecognition = new SpeechService();
