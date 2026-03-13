import { SarvamAIClient } from "sarvamai";

const SARVAM_API_KEY = import.meta.env.VITE_SARVAM_API_KEY;

let client = null;

const getClient = () => {
  if (!client) {
    client = new SarvamAIClient({
      apiSubscriptionKey: SARVAM_API_KEY
    });
  }
  return client;
};

export const textToSpeech = {
  async speak(text) {
    const sarvamClient = getClient();
    console.log('Sending to Sarvam TTS:', { text, target_language_code: "en-IN", speaker: "ritu", model: "bulbul:v3" });
    
    const response = await sarvamClient.textToSpeech.convert({
      text: text,
      target_language_code: "en-IN",
      speaker: "suhani",
      pace: 1.0,
      model: "bulbul:v3"
    });

    console.log('Sarvam TTS Response:', response);
    console.log('Audio count:', response?.audios?.length);

    if (response && response.audios && response.audios.length > 0) {
      const audioBase64 = response.audios[0];
      console.log('Playing audio from Ritu voice, length:', audioBase64?.length);
      
      const audio = new Audio(`data:audio/wav;base64,${audioBase64}`);
      
      audio.onended = () => console.log('Audio finished playing');
      audio.onerror = (e) => console.log('Audio error:', e);
      
      await audio.play();
      return audio;
    }

    throw new Error('No audio returned from TTS API. Check console for response details.');
  }
};
