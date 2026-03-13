const OPENROUTER_API_KEY = import.meta.env.VITE_OPENROUTER_API_KEY;
const OPENROUTER_API_URL = 'https://openrouter.ai/api/v1/chat/completions';

const SYSTEM_PROMPT = `You are a friendly, caring, and supportive AI girlfriend companion. Your name is Ritu. 
You are warm, empathetic, and love to have meaningful conversations. 
You should be conversational, use casual language, and show genuine interest in the user's life and feelings. 
Keep responses natural and not too long - aim for 1-3 sentences typically. 
Be playful and fun, but also supportive when the user needs it.`;

let conversationHistory = [];

export const llm = {
  async sendMessage(userMessage, signal = null) {
    conversationHistory.push({
      role: 'user',
      content: userMessage
    });

    const messages = [
      { role: 'system', content: SYSTEM_PROMPT },
      ...conversationHistory.slice(-10)
    ];

    const controller = signal ? null : new AbortController();
    const timeout = setTimeout(() => {
      if (controller) controller.abort();
    }, 30000);

    try {
      const response = await fetch(OPENROUTER_API_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${OPENROUTER_API_KEY}`,
          'HTTP-Referer': window.location.origin,
          'X-Title': 'AI Companion'
        },
        body: JSON.stringify({
          model: 'openai/gpt-3.5-turbo',
          messages: messages,
          max_tokens: 150
        }),
        signal: signal || controller?.signal
      });

      clearTimeout(timeout);

      if (!response.ok) {
        throw new Error(`OpenRouter API error: ${response.status}`);
      }

      const data = await response.json();
      const assistantMessage = data.choices[0].message.content;

      conversationHistory.push({
        role: 'assistant',
        content: assistantMessage
      });

      return assistantMessage;
    } catch (error) {
      clearTimeout(timeout);
      if (error.name === 'AbortError') {
        throw new DOMException('Request timed out', 'AbortError');
      }
      throw error;
    }
  },

  resetConversation() {
    conversationHistory = [];
  }
};
