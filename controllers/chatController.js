const axios = require('axios');
const { v4: uuidv4 } = require('uuid');

// Import memory store
const { getSession, addMessage } = require('../memory/conversationStore');

// Main chat controller
async function chatController(req, res) {

  // Extract user message and sessionId from request body
  let { message, sessionId } = req.body;

  // If sessionId is not provided, create a new one
  if (!sessionId) {
    sessionId = uuidv4();
  }

  // Get conversation history for the session
  const history = getSession(sessionId);

  // Add user message to history
  addMessage(sessionId, { role: 'user', content: message });

  // Construct messages array for LLM
  const messages = [
    { role: "system", content: "You are a helpful AI assistant." },
    ...history
  ];

  // SSE headers
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");

  // IMPORTANT: force headers flush so streaming starts immediately
  res.flushHeaders();   // ✅ added

  // Send sessionId to client so frontend can store it
  res.write(`data: SESSION:${sessionId}\n\n`);   // ✅ added

  try {

    const response = await axios.post(

      "https://api.groq.com/openai/v1/chat/completions",

      {
        model: "moonshotai/kimi-k2-instruct-0905",
        messages,
        temperature: 0.7,
        max_tokens: 200,
        stream: true
      },

      {
        headers: {
          Authorization: `Bearer ${process.env.GROQ_API_KEY}`,
          "Content-Type": "application/json"
        },
        responseType: "stream"
      }

    );

    let aiMessage = "";

    response.data.on("data", chunk => {

      const lines = chunk.toString().split("\n");

      for (let line of lines) {

        if (line.startsWith("data: ")) {

          const data = line.replace("data: ", "");

          if (data === "[DONE]") {

            // Save AI response to memory
            addMessage(sessionId, { role: "assistant", content: aiMessage });

            res.write(`data: [DONE]\n\n`);
            res.end();

            return;
          }

          try {

            const parsed = JSON.parse(data);

            const token = parsed.choices[0].delta?.content || "";

            // DEBUG: print tokens in terminal
            console.log(token);  // ✅ added

            aiMessage += token;

            // Stream token to client
            res.write(`data: ${token}\n\n`);

          } catch (error) {}

        }

      }

    });

  } catch (error) {

    console.error(error.message);

    res.write(`data: Error generating response\n\n`);
    res.end();

  }

}

module.exports = chatController;