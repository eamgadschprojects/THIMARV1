/**
 * HydroBot AI service.
 * Wire up your preferred LLM API in the sendMessage function below.
 */

export const WELCOME_MESSAGE = {
  id: 'welcome',
  role: 'bot',
  text: "Hi! I'm HydroBot. Ask me anything about your hydroponic system.",
  timestamp: new Date().toISOString(),
};

/**
 * Send a message to the AI and receive a response string.
 *
 * @param {string} userText - The user's latest message
 * @param {Array<{role: string, text: string}>} conversationHistory - Full prior history
 * @returns {Promise<string>} - The bot's response text
 */
export const sendMessage = async (userText, conversationHistory) => {
  // TODO: Replace with provided AI API call
  // Example integration points:
  //   - OpenAI: POST https://api.openai.com/v1/chat/completions
  //   - Anthropic Claude: POST https://api.anthropic.com/v1/messages
  //   - Custom endpoint: POST https://your-api.example.com/chat
  //
  // Expected shape to build the request body:
  //   messages = conversationHistory.map(m => ({ role: m.role === 'bot' ? 'assistant' : 'user', content: m.text }))
  //   messages.push({ role: 'user', content: userText })
  //
  // System prompt suggestion:
  //   "You are HydroBot, an expert assistant for ESP32-based hydroponic systems.
  //    You help users interpret pH, TDS, and water level sensor data and
  //    troubleshoot nutrient dosing issues."
  //
  // TODO: inject API_KEY from env or secure storage before calling
  throw new Error('AI API not configured. See services/chatbot.js TODO.');
};

export const formatTimestamp = (isoString) => {
  const date = new Date(isoString);
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
};
