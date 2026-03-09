// this obj will store conversations for all users.
// Key = sessionId
// Value = array of msgs

const sessions = {};

// Maximum no of messages we will allow in memory
// this prevents context window overflow
const MAX_HISTORY = 10;

function getSession(sessionId) {
  // if session doesn't exist, create it
  if (!sessions[sessionId]) {
    sessions[sessionId] = [];
  }
  return sessions[sessionId];
}

function addMessage(sessionId, message) {
  const history = getSession(sessionId);
  history.push(message);

  // Sliding window  memory
  // if messages exceed MAX_HISTORY, remove the oldest one
  if (history.length > MAX_HISTORY) {
    history.shift();
  }
}
module.exports = {
  getSession,
  addMessage,
};
